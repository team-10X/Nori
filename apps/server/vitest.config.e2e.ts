import { defineConfig } from 'vitest/config';
import { srcAlias, testEnv } from './vitest.config.js';

export default defineConfig({
  resolve: { alias: srcAlias },
  test: {
    globals: true,
    root: './',
    env: testEnv,
    include: ['test/e2e/**/*.test.ts'],
  },
});
