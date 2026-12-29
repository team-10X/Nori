import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL이 없습니다. .env.example을 .env로 복사하세요.');
}

// 개발용 DB와 같은 서버의 테스트용 DB를 쓴다. `pnpm db:test:prepare`로 만든다.
const testDatabaseUrl = new URL(process.env.DATABASE_URL);
testDatabaseUrl.pathname = '/nori_server_test';

// .env의 실제 값이 테스트에 섞이지 않게 모두 정해 둔다.
export const testEnv = {
  NODE_ENV: 'test',
  PORT: '4000',
  DATABASE_URL: testDatabaseUrl.href,
  CORS_ORIGINS: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
};

const src = fileURLToPath(new URL('./src/', import.meta.url));

// package.json의 imports는 빌드 결과(dist)를 가리킨다.
// 테스트는 빌드하지 않아도 지금의 소스를 읽게 한다.
export const srcAlias = [
  { find: /^#src\/(.*)\.js$/, replacement: `${src}$1.ts` },
  { find: /^#prisma\/(.*)\.js$/, replacement: `${src}prisma/$1.ts` },
  { find: '#config', replacement: `${src}config/index.ts` },
  {
    find: /^#(constants|errors|filters|guards)$/,
    replacement: `${src}common/$1/index.ts`,
  },
];

export default defineConfig({
  resolve: { alias: srcAlias },
  test: {
    globals: true,
    root: './',
    env: testEnv,
    include: ['test/unit/**/*.test.ts', 'test/integration/**/*.test.ts'],
    // 통합 테스트는 같은 DB를 쓰므로 파일을 차례로 실행한다.
    fileParallelism: false,
  },
});
