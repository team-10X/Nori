import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { createT } from '@/lib/i18n/core';
import { EN } from '@/lib/i18n/en';

const SRC = join(import.meta.dirname, '../../src');

// t('…')와 t(조건 ? '…' : '…')처럼 글자를 그대로 넣은 문구만 찾는다.
// 변수로 넘긴 문구는 여기서 알 수 없다.
const CALL = /\bt\(\s*(?:[^'"`()]*\?\s*)?'([^'\n]+)'(?:\s*:\s*'([^'\n]+)')?/g;

const findKeys = (source: string) =>
  [...source.replace(/^\s*\/\/.*$/gm, '').matchAll(CALL)].flatMap(
    ([, first, second]) => (second ? [first!, second] : [first!]),
  );

it('문구를 찾는다', () => {
  const source = `
    // t('주석')
    t('가'); t(
      '나 {n}', { n: 1 });
    t(n === 1 ? '다#one' : '다', { n }); format('라'); t(label);`;
  expect(findKeys(source)).toEqual(['가', '나 {n}', '다#one', '다']);
});

it('화면의 모든 문구에 영어가 있다', () => {
  const keys = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('gql'))
    .flatMap((file) => findKeys(readFileSync(join(SRC, file), 'utf8')));
  // 찾는 방법이 깨져 거의 못 찾은 채 통과하지 않게 한다.
  expect(keys.length).toBeGreaterThan(200);

  const korean = createT('ko');
  const missing = keys.filter((key) => !(key in EN) && !(korean(key) in EN));
  expect([...new Set(missing)]).toEqual([]);
});
