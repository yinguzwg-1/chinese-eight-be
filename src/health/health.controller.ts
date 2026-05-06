import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async check() {
    await this.db.query('select 1');
    return {
      ok: true,
      service: 'rocketorange-server',
      time: new Date().toISOString(),
    };
  }
}
