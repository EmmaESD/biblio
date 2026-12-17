import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Book, BookWithAvailability } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';
import { apiError, isPrismaError, PrismaErrorCode } from '../common/api-error';
import { ACTIVE_LOAN, BOOK_SELECT, toBook } from '../common/loans';
import { PrismaService } from '../prisma/prisma.service';
import { BookFiltersDto } from './dto/book-filters.dto';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

/** Sélection d'un livre + nombre d'emprunts actifs (pour calculer `available`). */
const BOOK_WITH_ACTIVE_COUNT = {
  ...BOOK_SELECT,
  _count: { select: { loans: { where: ACTIVE_LOAN } } },
} satisfies Prisma.BookSelect;

type BookWithCountRow = Prisma.BookGetPayload<{
  select: typeof BOOK_WITH_ACTIVE_COUNT;
}>;

/**
 * Logique métier du catalogue de livres.
 *
 * @remarks
 * Règles portées par ce service :
 * - un livre est **disponible** s'il n'a aucun emprunt actif (cf. `ACTIVE_LOAN`) ;
 * - l'ISBN est facultatif mais **unique** quand il est renseigné ;
 * - un livre actuellement emprunté ne peut pas être supprimé.
 *
 * Les erreurs Prisma connues sont traduites en exceptions HTTP portant un
 * corps `ApiError` ; toute autre erreur est relancée telle quelle (→ 500).
 */
@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste les livres, filtrés et triés par titre (ordre alphabétique).
   *
   * @param filters - Critères optionnels, cumulés en ET logique :
   * - `search` : sous-chaîne recherchée dans le titre **ou** l'auteur, insensible à la casse ;
   * - `genre` : genre exact ;
   * - `available` : `true` = livres sans emprunt actif, `false` = livres actuellement empruntés.
   * @returns Les livres correspondants, chacun enrichi de son booléen `available`.
   * Tableau vide si aucun résultat (jamais d'erreur 404).
   *
   * @remarks
   * Un `search` vide (`''`) est ignoré, comme un filtre absent.
   * La recherche est un simple `contains` : pas de gestion des accents
   * (« Eugene » ne trouve pas « Eugène »).
   *
   * @example
   * ```ts
   * // GET /api/books?search=hugo&available=true
   * await booksService.findAll({ search: 'hugo', available: true });
   * ```
   */
  async findAll(filters: BookFiltersDto): Promise<BookWithAvailability[]> {
    const where: Prisma.BookWhereInput = {};

    if (filters.search) {
      const search = { contains: filters.search, mode: 'insensitive' } as const;
      where.OR = [{ title: search }, { author: search }];
    }
    if (filters.genre) {
      where.genre = filters.genre;
    }
    if (filters.available !== undefined) {
      where.loans = filters.available
        ? { none: ACTIVE_LOAN }
        : { some: ACTIVE_LOAN };
    }

    const books = await this.prisma.book.findMany({
      where,
      orderBy: { title: 'asc' },
      select: BOOK_WITH_ACTIVE_COUNT,
    });
    return books.map(withAvailability);
  }

  /**
   * Récupère un livre par son identifiant, avec sa disponibilité.
   *
   * @param id - UUID du livre (déjà validé par `ParseUUIDPipe` dans le contrôleur).
   * @returns Le livre et son booléen `available`.
   * @throws {@link NotFoundException} `BOOK_NOT_FOUND` (404) si aucun livre n'a cet id.
   */
  async findOne(id: string): Promise<BookWithAvailability> {
    const book = await this.prisma.book.findUnique({
      where: { id },
      select: BOOK_WITH_ACTIVE_COUNT,
    });
    if (!book) throw bookNotFound(id);
    return withAvailability(book);
  }

  /**
   * Ajoute un livre au catalogue.
   *
   * @param dto - Données validées et normalisées par `CreateBookDto`
   * (titre / auteur sans espaces superflus, ISBN sans tirets ni espaces).
   * @returns Le livre créé, avec son identifiant généré.
   * @throws {@link ConflictException} `ISBN_ALREADY_EXISTS` (409) si l'ISBN est déjà
   * utilisé par un autre livre.
   *
   * @remarks
   * Effet de bord : insertion d'une ligne en base. L'unicité de l'ISBN est
   * garantie par la contrainte `@unique` de la base, pas par une vérification
   * préalable : il n'y a donc pas de risque de doublon en cas de requêtes
   * concurrentes. Plusieurs livres peuvent en revanche ne pas avoir d'ISBN.
   *
   * @example
   * ```ts
   * await booksService.create({
   *   title: 'Les Misérables',
   *   author: 'Victor Hugo',
   *   genre: 'roman',
   *   publishedYear: 1862,
   *   isbn: '9782070409228',
   * });
   * ```
   */
  async create(dto: CreateBookDto): Promise<Book> {
    try {
      const book = await this.prisma.book.create({
        data: dto,
        select: BOOK_SELECT,
      });
      return toBook(book);
    } catch (e) {
      throw mapPrismaError(e, '');
    }
  }

  /**
   * Modifie partiellement un livre (sémantique PATCH).
   *
   * @param id - UUID du livre à modifier.
   * @param dto - Champs à modifier ; les champs absents sont laissés inchangés.
   * @returns Le livre après modification.
   * @throws {@link NotFoundException} `BOOK_NOT_FOUND` (404) si le livre n'existe pas.
   * @throws {@link ConflictException} `ISBN_ALREADY_EXISTS` (409) si le nouvel ISBN
   * appartient déjà à un autre livre.
   *
   * @remarks
   * Cas limites :
   * - un body vide `{}` est accepté : rien n'est modifié et le livre est renvoyé ;
   * - envoyer `isbn: ''` ne **supprime pas** l'ISBN : la normalisation du DTO
   *   le transforme en `undefined`, que Prisma interprète comme « ne pas toucher ».
   *   Il n'est donc pas possible, en l'état, de retirer l'ISBN d'un livre.
   */
  async update(id: string, dto: UpdateBookDto): Promise<Book> {
    try {
      const book = await this.prisma.book.update({
        where: { id },
        data: dto,
        select: BOOK_SELECT,
      });
      return toBook(book);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }

  /**
   * Supprime un livre ainsi que tout son historique d'emprunts.
   *
   * @param id - UUID du livre à supprimer.
   * @throws {@link ConflictException} `HAS_ACTIVE_LOAN` (409) si le livre est
   * actuellement emprunté (emprunt sans date de retour, en retard compris).
   * @throws {@link NotFoundException} `BOOK_NOT_FOUND` (404) si le livre n'existe pas.
   *
   * @remarks
   * Effets de bord : suppression **définitive** du livre et de ses emprunts
   * terminés, dans une même transaction (tout ou rien). L'historique d'emprunt
   * des membres concernés perd donc ces lignes.
   *
   * La vérification des emprunts actifs est faite avant la transaction : un
   * emprunt créé entre les deux (requêtes concurrentes) serait supprimé avec
   * le livre. Risque accepté vu l'usage de l'application.
   */
  async remove(id: string): Promise<void> {
    const activeLoans = await this.prisma.loan.count({
      where: { bookId: id, ...ACTIVE_LOAN },
    });
    if (activeLoans > 0) {
      throw new ConflictException(
        apiError(
          409,
          'HAS_ACTIVE_LOAN',
          'Ce livre est actuellement emprunté : il ne peut pas être supprimé.',
        ),
      );
    }

    try {
      // Les emprunts terminés sont supprimés avec le livre (historique).
      await this.prisma.$transaction([
        this.prisma.loan.deleteMany({ where: { bookId: id } }),
        this.prisma.book.delete({ where: { id } }),
      ]);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────

/** Remplace le compteur `_count.loans` (emprunts actifs) par le booléen `available`. */
function withAvailability({
  _count,
  ...book
}: BookWithCountRow): BookWithAvailability {
  return { ...toBook(book), available: _count.loans === 0 };
}

function bookNotFound(id: string) {
  return new NotFoundException(
    apiError(404, 'BOOK_NOT_FOUND', `Livre introuvable (id : ${id})`),
  );
}

/**
 * Traduit une erreur Prisma en exception HTTP métier.
 *
 * @param e - Erreur attrapée.
 * @param id - Id du livre visé, utilisé dans le message 404 (vide pour une création).
 * @returns L'exception à lever : 404 pour `P2025`, 409 `ISBN_ALREADY_EXISTS` pour
 * `P2002`, sinon l'erreur d'origine inchangée.
 *
 * @remarks
 * Toute violation d'unicité est considérée comme un doublon d'ISBN : c'est
 * vrai tant que l'ISBN est le seul champ `@unique` (hors id) du modèle `Book`.
 */
function mapPrismaError(e: unknown, id: string) {
  if (isPrismaError(e, PrismaErrorCode.NotFound)) return bookNotFound(id);
  if (isPrismaError(e, PrismaErrorCode.UniqueConstraint)) {
    return new ConflictException(
      apiError(
        409,
        'ISBN_ALREADY_EXISTS',
        'Un livre avec cet ISBN existe déjà.',
      ),
    );
  }
  return e;
}
