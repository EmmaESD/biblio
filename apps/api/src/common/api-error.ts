import type { ApiError, ApiErrorCode } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';

/**
 * Construit le corps d'erreur métier renvoyé au front (type partagé {@link ApiError}).
 *
 * @param statusCode - Code HTTP associé (doit correspondre à l'exception Nest qui l'enveloppe).
 * @param code - Code métier stable, exploitable par le front pour adapter son affichage.
 * @param message - Message lisible, en français, destiné à l'utilisateur final.
 * @returns Un objet {@link ApiError} prêt à être passé à une `HttpException`.
 *
 * @remarks
 * Fonction pure : elle ne lève rien elle-même. C'est l'appelant qui l'enveloppe
 * dans une exception Nest (`NotFoundException`, `ConflictException`…) ; Nest
 * sérialise alors cet objet tel quel comme corps de la réponse HTTP.
 * Rien ne vérifie que `statusCode` est cohérent avec l'exception choisie :
 * c'est à l'appelant de garder les deux alignés.
 *
 * @example
 * ```ts
 * throw new NotFoundException(
 *   apiError(404, 'BOOK_NOT_FOUND', `Livre introuvable (id : ${id})`),
 * );
 * // → HTTP 404 { "statusCode": 404, "code": "BOOK_NOT_FOUND", "message": "..." }
 * ```
 */
export function apiError(
  statusCode: number,
  code: ApiErrorCode,
  message: string,
): ApiError {
  return { statusCode, code, message };
}

/**
 * Codes d'erreur Prisma utilisés dans l'application.
 *
 * @remarks
 * Liste volontairement restreinte aux codes que l'on traduit en erreur métier.
 * Voir https://www.prisma.io/docs/orm/reference/error-reference pour la liste complète.
 */
export const PrismaErrorCode = {
  /** Contrainte d'unicité violée (ex. email ou ISBN déjà utilisé). */
  UniqueConstraint: 'P2002',
  /** Enregistrement introuvable (update / delete). */
  NotFound: 'P2025',
} as const;

type PrismaErrorCode = (typeof PrismaErrorCode)[keyof typeof PrismaErrorCode];

/**
 * Type guard : indique si `e` est une erreur Prisma connue portant le code `code`.
 *
 * @param e - Valeur attrapée dans un `catch` (type `unknown`).
 * @param code - Code Prisma attendu, pris dans {@link PrismaErrorCode}.
 * @returns `true` si `e` est une `PrismaClientKnownRequestError` avec ce code ;
 * TypeScript affine alors le type de `e`.
 *
 * @remarks
 * Renvoie `false` pour toute autre erreur (erreur de connexion, de validation
 * Prisma, erreur JS…) : ces erreurs doivent être relancées telles quelles
 * pour aboutir à une 500.
 *
 * @example
 * ```ts
 * try {
 *   await prisma.member.create({ data });
 * } catch (e) {
 *   if (isPrismaError(e, PrismaErrorCode.UniqueConstraint)) {
 *     console.log(e.meta); // `e` est typé PrismaClientKnownRequestError
 *   }
 *   throw e;
 * }
 * ```
 */
export function isPrismaError(
  e: unknown,
  code: PrismaErrorCode,
): e is Prisma.PrismaClientKnownRequestError {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}
