import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

// 로컬에서는 저장소 루트의 .env를 읽는다. 이미 들어 있는 환경 변수가 있으면 그 값을 쓴다.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env.DATABASE_URL,
    },
  }),
  skills: {
    check: false,
  },
});
