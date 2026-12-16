import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@projet/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHealth(): Promise<HealthResponse> {
    return this.appService.getHealth();
  }
}
