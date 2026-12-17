import { Injectable } from '@nestjs/common';
import type { HealthResponse } from '@projet/shared';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Vérifie l'état de l'API et de sa connexion à la base de données.
   *
   * @returns Un {@link HealthResponse} : `status` vaut toujours `'ok'` (l'API répond),
   * `database` vaut `'error'` si la base est injoignable.
   *
   * @remarks
   * Ne lève **jamais** d'erreur : une panne de base est absorbée et signalée via
   * `database: 'error'`, la réponse HTTP reste donc 200. Un outil de supervision
   * doit lire le champ `database`, pas seulement le code HTTP.
   * Effet de bord : exécute une requête `SELECT 1` à chaque appel.
   *
   * @example
   * ```json
   * { "status": "ok", "message": "API NestJS opérationnelle",
   *   "database": "ok", "timestamp": "2026-12-17T10:00:00.000Z" }
   * ```
   */
  async getHealth(): Promise<HealthResponse> {
    let database: HealthResponse['database'] = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'error';
    }

    return {
      status: 'ok',
      message: 'API NestJS opérationnelle',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
