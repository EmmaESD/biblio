import type { ApiError, ApiErrorCode } from '@projet/shared';
import { Prisma } from '../generated/prisma/client';

/** Construit le corps d'erreur métier renvoyé au front (type partagé ApiError). */
export function apiError(
  statusCode: number,
  code: ApiErrorCode,
  message: string,
): ApiError {
  return { statusCode, code, message };
}

/** Codes d'erreur Prisma utilisés dans l'application. */
export const PrismaErrorCode = {
  /** Contrainte d'unicité violée (ex. email ou ISBN déjà utilisé). */
  UniqueConstraint: 'P2002',
  /** Enregistrement introuvable (update / delete). */
  NotFound: 'P2025',
} as const;

type PrismaErrorCode = (typeof PrismaErrorCode)[keyof typeof PrismaErrorCode];

/** Type guard : `e` est une erreur Prisma connue avec ce code. */
export function isPrismaError(
  e: unknown,
  code: PrismaErrorCode,
): e is Prisma.PrismaClientKnownRequestError {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}
