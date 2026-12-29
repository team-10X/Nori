import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

// server와 cron의 테스트가 서로의 데이터를 지우지 않게 DB를 나눈다.
const TEST_DATABASES = ['nori_server_test', 'nori_cron_test'];

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL이 없습니다. .env.example을 .env로 복사하세요.');
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  for (const name of TEST_DATABASES) {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if (!rowCount) await client.query(`CREATE DATABASE ${name}`);
  }
} finally {
  await client.end();
}

for (const name of TEST_DATABASES) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${name}`;
  execSync('pnpm exec prisma db migrate', {
    env: { ...process.env, DATABASE_URL: url.href },
    stdio: 'inherit',
  });
}
