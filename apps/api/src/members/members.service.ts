import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Member,
  MemberWithLoanCount,
  MemberWithLoans,
} from '@projet/shared';
import { Prisma } from '../generated/prisma/client';
import { apiError, isPrismaError, PrismaErrorCode } from '../common/api-error';
import { ACTIVE_LOAN, BOOK_SELECT, toBook, toLoan } from '../common/loans';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { MemberFiltersDto } from './dto/member-filters.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

/** Champs d'un membre renvoyés au front (sans updatedAt). */
const MEMBER_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  createdAt: true,
} satisfies Prisma.MemberSelect;

type MemberRow = Prisma.MemberGetPayload<{ select: typeof MEMBER_SELECT }>;

/**
 * Logique métier des membres de la bibliothèque.
 *
 * @remarks
 * Règles portées par ce service :
 * - l'email est **unique** (et stocké en minuscules par le DTO, donc unique sans tenir compte de la casse) ;
 * - un membre qui a encore des livres non rendus ne peut pas être supprimé ;
 * - les compteurs et statuts d'emprunt sont calculés à la lecture, jamais stockés.
 */
@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste les membres, triés par nom puis prénom, avec leurs compteurs d'emprunts.
   *
   * @param filters - `search` : sous-chaîne recherchée dans le prénom, le nom
   * **ou** l'email, insensible à la casse. Ignoré s'il est absent ou vide.
   * @returns Les membres avec :
   * - `activeLoanCount` : nombre d'emprunts non rendus (retards inclus) ;
   * - `overdueLoanCount` : parmi eux, ceux dont l'échéance est dépassée.
   *
   * Tableau vide si aucun résultat.
   *
   * @remarks
   * Invariant : `overdueLoanCount <= activeLoanCount`. Le retard est évalué
   * avec une seule date `now` pour toute la liste, de sorte que tous les membres
   * sont jugés au même instant.
   *
   * @example
   * ```ts
   * // GET /api/members?search=dupont
   * const [m] = await membersService.findAll({ search: 'dupont' });
   * m.activeLoanCount; // 2
   * m.overdueLoanCount; // 1
   * ```
   */
  async findAll(filters: MemberFiltersDto): Promise<MemberWithLoanCount[]> {
    const where: Prisma.MemberWhereInput = {};

    if (filters.search) {
      const search = { contains: filters.search, mode: 'insensitive' } as const;
      where.OR = [
        { firstName: search },
        { lastName: search },
        { email: search },
      ];
    }

    const members = await this.prisma.member.findMany({
      where,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        ...MEMBER_SELECT,
        // Les emprunts actifs suffisent pour compter en cours / en retard
        loans: { where: ACTIVE_LOAN, select: { dueDate: true } },
      },
    });

    const now = new Date();
    return members.map(({ loans, ...member }) => ({
      ...toMember(member),
      activeLoanCount: loans.length,
      overdueLoanCount: loans.filter((l) => l.dueDate < now).length,
    }));
  }

  /**
   * Récupère un membre avec tout son historique d'emprunts.
   *
   * @param id - UUID du membre.
   * @returns Le membre et ses emprunts (rendus, en cours et en retard), du plus
   * récent au plus ancien, chacun avec le livre associé et son `status` calculé.
   * @throws {@link NotFoundException} `MEMBER_NOT_FOUND` (404) si aucun membre n'a cet id.
   *
   * @remarks
   * Un membre sans emprunt renvoie `loans: []`.
   */
  async findOne(id: string): Promise<MemberWithLoans> {
    const member = await this.prisma.member.findUnique({
      where: { id },
      select: {
        ...MEMBER_SELECT,
        loans: {
          orderBy: { borrowedAt: 'desc' },
          include: { book: { select: BOOK_SELECT } },
        },
      },
    });
    if (!member) throw memberNotFound(id);

    const now = new Date();
    const { loans, ...rest } = member;
    return {
      ...toMember(rest),
      loans: loans.map(({ book, ...loan }) => ({
        ...toLoan(loan, now),
        book: toBook(book),
      })),
    };
  }

  /**
   * Inscrit un nouveau membre.
   *
   * @param dto - Données validées par `CreateMemberDto` (noms sans espaces
   * superflus, email en minuscules).
   * @returns Le membre créé, avec son id et sa date d'inscription (`createdAt`).
   * @throws {@link ConflictException} `EMAIL_ALREADY_EXISTS` (409) si l'email est déjà utilisé.
   *
   * @remarks
   * Effet de bord : insertion en base. L'unicité repose sur la contrainte
   * `@unique` de la colonne `email` ; comme le DTO met l'email en minuscules,
   * `Jean@X.fr` et `jean@x.fr` sont bien considérés comme un doublon.
   *
   * @example
   * ```ts
   * await membersService.create({
   *   firstName: 'Jean',
   *   lastName: 'Dupont',
   *   email: 'jean.dupont@example.com',
   * });
   * ```
   */
  async create(dto: CreateMemberDto): Promise<Member> {
    try {
      const member = await this.prisma.member.create({
        data: dto,
        select: MEMBER_SELECT,
      });
      return toMember(member);
    } catch (e) {
      throw mapPrismaError(e, '');
    }
  }

  /**
   * Modifie partiellement un membre (sémantique PATCH).
   *
   * @param id - UUID du membre.
   * @param dto - Champs à modifier ; les champs absents restent inchangés.
   * @returns Le membre après modification.
   * @throws {@link NotFoundException} `MEMBER_NOT_FOUND` (404) si le membre n'existe pas.
   * @throws {@link ConflictException} `EMAIL_ALREADY_EXISTS` (409) si le nouvel email
   * appartient à un autre membre.
   *
   * @remarks
   * Renvoyer son propre email (même avec une casse différente) n'est pas un
   * conflit. `createdAt` n'est jamais modifiable.
   */
  async update(id: string, dto: UpdateMemberDto): Promise<Member> {
    try {
      const member = await this.prisma.member.update({
        where: { id },
        data: dto,
        select: MEMBER_SELECT,
      });
      return toMember(member);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }

  /**
   * Supprime un membre ainsi que son historique d'emprunts.
   *
   * @param id - UUID du membre.
   * @throws {@link ConflictException} `HAS_ACTIVE_LOAN` (409) si le membre a au moins
   * un emprunt non rendu (en cours ou en retard).
   * @throws {@link NotFoundException} `MEMBER_NOT_FOUND` (404) si le membre n'existe pas.
   *
   * @remarks
   * Effets de bord : suppression **définitive** du membre et de ses emprunts
   * terminés dans une même transaction (tout ou rien).
   *
   * Comme pour les livres, le contrôle des emprunts actifs précède la
   * transaction : il n'est pas protégé contre un emprunt créé au même moment.
   */
  async remove(id: string): Promise<void> {
    const activeLoans = await this.prisma.loan.count({
      where: { memberId: id, ...ACTIVE_LOAN },
    });
    if (activeLoans > 0) {
      throw new ConflictException(
        apiError(
          409,
          'HAS_ACTIVE_LOAN',
          "Ce membre a des emprunts en cours : il doit d'abord rendre ses livres.",
        ),
      );
    }

    try {
      // Les emprunts terminés sont supprimés avec le membre (historique).
      await this.prisma.$transaction([
        this.prisma.loan.deleteMany({ where: { memberId: id } }),
        this.prisma.member.delete({ where: { id } }),
      ]);
    } catch (e) {
      throw mapPrismaError(e, id);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────

/** Convertit une ligne Prisma (createdAt: Date) en Member partagé (createdAt: string ISO). */
function toMember({ createdAt, ...member }: MemberRow): Member {
  return { ...member, createdAt: createdAt.toISOString() };
}

function memberNotFound(id: string) {
  return new NotFoundException(
    apiError(404, 'MEMBER_NOT_FOUND', `Membre introuvable (id : ${id})`),
  );
}

/**
 * Traduit une erreur Prisma en exception HTTP métier.
 *
 * @param e - Erreur attrapée.
 * @param id - Id du membre visé, pour le message 404 (vide pour une création).
 * @returns 404 pour `P2025`, 409 `EMAIL_ALREADY_EXISTS` pour `P2002`, sinon
 * l'erreur d'origine (qui deviendra une 500).
 *
 * @remarks
 * Toute violation d'unicité est assimilée à un doublon d'email, seul champ
 * `@unique` (hors id) du modèle `Member`.
 */
function mapPrismaError(e: unknown, id: string) {
  if (isPrismaError(e, PrismaErrorCode.NotFound)) return memberNotFound(id);
  if (isPrismaError(e, PrismaErrorCode.UniqueConstraint)) {
    return new ConflictException(
      apiError(
        409,
        'EMAIL_ALREADY_EXISTS',
        'Un membre avec cet email existe déjà.',
      ),
    );
  }
  return e;
}
