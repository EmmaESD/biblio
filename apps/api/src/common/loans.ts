import type { Book, Loan } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';

/** Un emprunt « actif » est un emprunt sans date de retour. */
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

/** Convertit une ligne Prisma (isbn: string | null) en Book partagé (isbn?: string). */
export function toBook({ isbn, ...book }: BookRow): Book {
  return isbn ? { ...book, isbn } : book;
}

type LoanRow = Prisma.LoanGetPayload<object>;

/**
 * Convertit une ligne Prisma en Loan partagé (union discriminée sur `status`).
 * Le statut n'est pas stocké en base : il est calculé ici.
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
