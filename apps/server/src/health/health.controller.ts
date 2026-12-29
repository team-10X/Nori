import { Controller, Get, HttpStatus, Logger, Res } from '@nestjs/common';
import type { Response } from 'express';
import { db } from '#prisma/db.js';

// 컨테이너와 로드밸런서가 서버와 DB의 상태를 확인하는 주소
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  @Get()
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ status: 'ok' | 'error' }> {
    try {
      await db.query(
        db.raw.sql`SELECT 1 AS "ok"`.returnsRow({ ok: 'pg/int4@1' }).build(),
      );
      return { status: 'ok' };
    } catch (error) {
      this.logger.error(error);
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { status: 'error' };
    }
  }
}
