import type { Book, Loan } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';

/**
 * Filtre Prisma d'un emprunt « actif » : un emprunt sans date de retour.
 *
 * @remarks
 * Règle métier centrale : un livre est indisponible et un membre « a des
 * emprunts en cours » dès qu'il existe au moins un emprunt correspondant à ce
 * filtre. Les emprunts en retard sont aussi actifs (le retard n'est pas stocké,
 * il est calculé, cf. {@link toLoan}).
 *
 * @example
 * ```ts
 * // Nombre d'emprunts non rendus d'un livre
 * await prisma.loan.count({ where: { bookId, ...ACTIVE_LOAN } });
 * ```
 */
export const ACTIVE_LOAN = { returnedAt: null } satisfies Prisma.LoanWhereInput;

/** Champs d'un livre renvoyés au front (sans createdAt / updatedAt). */
export const BOOK_SELECT = {
  id: true,
  title: true,
  author: true,
  genre: true,
  publishedYear: true,
  isbn: true,
} satisfies Prisma.BookSelect;

type BookRow = Prisma.BookGetPayload<{ select: typeof BOOK_SELECT }>;

/**
 * Convertit une ligne Prisma en {@link Book} partagé.
 *
 * @param row - Livre lu avec {@link BOOK_SELECT} (`isbn: string | null`).
 * @returns Le livre au format du contrat partagé (`isbn?: string`).
 *
 * @remarks
 * Un ISBN `null` (ou chaîne vide) n'est pas renvoyé comme `isbn: null` : la
 * propriété est **absente** de l'objet, pour respecter le type optionnel
 * partagé avec le front.
 *
 * @example
 * ```ts
 * toBook({ id, title, author, genre, publishedYear, isbn: null });
 * // → { id, title, author, genre, publishedYear }   (pas de clé isbn)
 * ```
 */
export function toBook({ isbn, ...book }: BookRow): Book {
  return isbn ? { ...book, isbn } : book;
}

type LoanRow = Prisma.LoanGetPayload<object>;

/**
 * Convertit une ligne Prisma en {@link Loan} partagé (union discriminée sur `status`).
 *
 * @param loan - Emprunt tel que lu en base (dates en `Date`).
 * @param now - Instant de référence pour calculer le retard. Par défaut, l'instant
 * présent ; à passer explicitement pour qu'une liste d'emprunts soit évaluée
 * avec la même date, ou pour les tests.
 * @returns L'emprunt avec ses dates en ISO 8601 et un `status` calculé.
 *
 * @remarks
 * Le statut n'est pas stocké en base, il est déduit ainsi :
 * - `returnedAt` renseigné → `'rendu'` (prioritaire, même si rendu après l'échéance) ;
 * - sinon `dueDate` strictement antérieure à `now` → `'en_retard'` ;
 * - sinon → `'en_cours'` (un emprunt dont l'échéance est exactement `now` n'est pas encore en retard).
 *
 * La comparaison se fait à la milliseconde près, en UTC, sans notion de « jour » :
 * un emprunt dû aujourd'hui à 00:00 est en retard dès 00:00:00.001.
 *
 * @example
 * ```ts
 * const now = new Date('2026-12-17T12:00:00Z');
 * toLoan({ ...row, dueDate: new Date('2026-12-10'), returnedAt: null }, now).status;
 * // → 'en_retard'
 * ```
 */
export function toLoan(loan: LoanRow, now = new Date()): Loan {
  const base = {
    id: loan.id,
    bookId: loan.bookId,
    memberId: loan.memberId,
    borrowedAt: loan.borrowedAt.toISOString(),
    dueDate: loan.dueDate.toISOString(),
  };

  if (loan.returnedAt) {
    return {
      ...base,
      status: 'rendu',
      returnedAt: loan.returnedAt.toISOString(),
    };
  }
  return { ...base, status: loan.dueDate < now ? 'en_retard' : 'en_cours' };
}
