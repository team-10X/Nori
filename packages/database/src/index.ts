import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './prisma/contract.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

export { and, or } from '@prisma/orm-postgres/orm-client';

const contract = contractFromJson<Contract>(contractJson);

export type Database = PostgresClient<Contract>;

// DB 연결을 만든다. 실제 접속은 첫 조회 때 이루어지고, 앱이 꺼질 때 close()로 닫는다.
export function createDatabase(url: string): Database {
  return postgres({ contract, url });
}
