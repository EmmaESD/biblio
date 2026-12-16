import { Injectable } from '@nestjs/common';
import type { HealthResponse } from '@projet/shared';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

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
