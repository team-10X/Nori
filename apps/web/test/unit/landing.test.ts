import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { scatter } from '@/features/landing/scatter';
import { EN } from '@/lib/i18n/en';

const LANDING = join(import.meta.dirname, '../../src/features/landing');

it('조각이 가운데 글자 자리를 비운다', () => {
  for (const { x, y } of scatter(44)) {
    expect(Math.hypot(x, y)).toBeGreaterThan(29);
  }
});

// i18n.test.ts는 t('…')만 찾는다. 랜딩은 상수에 담은 문구가 많아 따로 본다.
it('상수에 담은 문구에도 영어가 있다', () => {
  const texts = readdirSync(LANDING)
    .filter((file) => file.endsWith('.tsx'))
    .flatMap((file) => {
      const source = readFileSync(join(LANDING, file), 'utf8');
      const code = source.replace(/\{?\/\*[\s\S]*?\*\/\}?|\/\/.*$/gm, '');
      return [...code.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map((m) => m[1]!);
    });
  expect(texts.length).toBeGreaterThan(40);
  expect(texts.filter((text) => !EN[text])).toEqual([]);
});
