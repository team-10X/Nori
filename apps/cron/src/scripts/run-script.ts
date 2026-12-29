import { type INestApplicationContext, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { db } from '#prisma/db.js';
import { SyncModule } from '../sync/sync.module.js';

// 서버를 켜지 않고 명령 하나를 실행한다.
export async function runScript(
  script: (app: INestApplicationContext, logger: Logger) => Promise<void>,
) {
  const logger = new Logger('Script');
  const app = await NestFactory.createApplicationContext(SyncModule);
  try {
    await script(app, logger);
  } catch (error) {
    logger.error(error);
    process.exitCode = 1;
  } finally {
    await app.close();
    await db.close();
  }
}
