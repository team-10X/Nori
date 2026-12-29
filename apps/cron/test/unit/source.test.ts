import { koreanDate } from '#src/sync/korean-date.js';
import { hashSource } from '#src/sync/source-hash.js';

const source = {
  nameKo: '경복궁',
  addressKo: '서울특별시 종로구',
  descriptionKo: null,
  visitInfoKo: { hours: '09:00', parking: '가능' },
};

describe('원문의 지문', () => {
  test('방문 정보의 순서가 달라도 원문이 같으면 같다', () => {
    expect(
      hashSource({
        ...source,
        visitInfoKo: { parking: '가능', hours: '09:00' },
      }),
    ).toBe(hashSource(source));
  });

  test.each([
    ['이름', { nameKo: '경복궁 ' }],
    ['주소', { addressKo: null }],
    ['설명', { descriptionKo: '조선의 법궁' }],
    ['방문 정보', { visitInfoKo: { hours: '10:00', parking: '가능' } }],
  ])('%s이(가) 바뀌면 달라진다', (_name, change) => {
    expect(hashSource({ ...source, ...change })).not.toBe(hashSource(source));
  });
});

test('한국 날짜는 세계 표준시 15시에 바뀐다', () => {
  expect(koreanDate(new Date('2026-12-24T14:59:59Z'))).toBe('2026-12-24');
  expect(koreanDate(new Date('2026-12-24T15:00:00Z'))).toBe('2026-12-25');
});
