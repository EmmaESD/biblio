// Types partagés entre le front (apps/web) et le back (apps/api).
// Import uniquement avec `import type { ... } from '@projet/shared'`.
// Les dates sont des chaînes ISO 8601 (ex. "2026-12-16T10:00:00.000Z"),
// car c'est ce qui transite en JSON entre l'API et le front.

// ─── Utilitaires ──────────────────────────────────────────────

/** Date au format ISO 8601. */
export type IsoDate = string;

/** Identifiant unique (UUID). */
export type Id = string;

// ─── Livres ───────────────────────────────────────────────────

export type Genre = 'roman' | 'bd' | 'science' | 'histoire' | 'jeunesse' | 'autre';

export interface Book {
  id: Id;
  title: string;
  author: string;
  genre: Genre;
  publishedYear: number;
  isbn?: string;
}

/** Livre enrichi de sa disponibilité (renvoyé par GET /books). */
export interface BookWithAvailability extends Book {
  available: boolean;
}

export type CreateBookDto = Omit<Book, 'id'>;
export type UpdateBookDto = Partial<CreateBookDto>;

export interface BookFilters {
  search?: string;
  genre?: Genre;
  available?: boolean;
}

// ─── Membres ──────────────────────────────────────────────────

export interface Member {
  id: Id;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: IsoDate;
}

export type CreateMemberDto = Omit<Member, 'id' | 'createdAt'>;
export type UpdateMemberDto = Partial<CreateMemberDto>;

export interface MemberFilters {
  search?: string;
}

/** Membre avec le nombre de ses emprunts en cours (renvoyé par GET /members). */
export interface MemberWithLoanCount extends Member {
  activeLoanCount: number;
  overdueLoanCount: number;
}

/** Membre avec son historique d'emprunts (renvoyé par GET /members/:id). */
export interface MemberWithLoans extends Member {
  loans: LoanWithBook[];
}

// ─── Emprunts ─────────────────────────────────────────────────

export type LoanStatus = 'en_cours' | 'rendu' | 'en_retard';

interface LoanBase {
  id: Id;
  bookId: Id;
  memberId: Id;
  borrowedAt: IsoDate;
  dueDate: IsoDate;
}

/** Emprunt en cours ou en retard : pas encore de date de retour. */
export interface ActiveLoan extends LoanBase {
  status: 'en_cours' | 'en_retard';
  returnedAt?: never;
}

/** Emprunt terminé : la date de retour est obligatoire. */
export interface ReturnedLoan extends LoanBase {
  status: 'rendu';
  returnedAt: IsoDate;
}

/**
 * Emprunt : union discriminée sur `status`.
 *
 * @remarks
 * Le statut n'est pas stocké en base, il est calculé par l'API à chaque lecture
 * (voir `toLoan` côté API) : un même emprunt peut passer de `'en_cours'` à
 * `'en_retard'` entre deux appels sans aucune écriture.
 *
 * @example
 * ```ts
 * if (loan.status === 'rendu') {
 *   formatDate(loan.returnedAt); // OK : TS sait que returnedAt existe
 * }
 * ```
 */
export type Loan = ActiveLoan | ReturnedLoan;

/** Emprunt avec le livre associé. */
export type LoanWithBook = Loan & { book: Book };

/** Emprunt avec le livre et le membre associés (renvoyé par GET /loans). */
export type LoanWithDetails = LoanWithBook & { member: Member };

export interface CreateLoanDto {
  bookId: Id;
  memberId: Id;
}

export interface LoanFilters {
  status?: LoanStatus;
  memberId?: Id;
}

// ─── Erreurs métier ───────────────────────────────────────────

export type ApiErrorCode =
  | 'BOOK_NOT_FOUND'
  | 'ISBN_ALREADY_EXISTS'
  | 'MEMBER_NOT_FOUND'
  | 'EMAIL_ALREADY_EXISTS'
  | 'LOAN_NOT_FOUND'
  | 'BOOK_ALREADY_BORROWED'
  | 'MAX_LOANS_REACHED'
  | 'MEMBER_HAS_OVERDUE_LOAN'
  | 'LOAN_ALREADY_RETURNED'
  | 'HAS_ACTIVE_LOAN';

/**
 * Corps JSON d'une erreur **métier** renvoyée par l'API (404, 409…).
 *
 * @remarks
 * Les erreurs de validation (400) renvoyées par le `ValidationPipe` de Nest
 * n'ont **pas** cette forme : elles ont `message: string[]` et pas de `code`.
 * Le front doit gérer les deux (voir `request` dans apps/web/src/api/client.ts).
 */
export interface ApiError {
  statusCode: number;
  code: ApiErrorCode;
  message: string;
}

// ─── Santé de l'API ───────────────────────────────────────────

export interface HealthResponse {
  status: 'ok';
  message: string;
  database: 'ok' | 'error';
  timestamp: IsoDate;
}
