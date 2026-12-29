import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { db } from './db.js';

// 새 요청을 받지 않게 된 뒤에 DB 연결을 닫는다.
@Injectable()
export class DatabaseShutdown implements OnApplicationShutdown {
  async onApplicationShutdown(): Promise<void> {
    await db.close();
  }
}
