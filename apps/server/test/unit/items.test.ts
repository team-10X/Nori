import { AppError } from '#errors';
import { FestivalStatus, festivalStatus } from '#src/places/festival-status.js';
import {
  categoryLabel,
  itemFilters,
  regionLabel,
} from '#src/places/item-labels.js';
import { ItemType } from '#src/places/item.model.js';
import {
  AttractionSort,
  FestivalSort,
  parseAttractionsArgs,
  parseFestivalsArgs,
} from '#src/places/list-args.js';
import { toVisitInfo } from '#src/places/visit-info.js';

const FIRST_PAGE = { page: 1, pageSize: 24 };

describe('축제의 진행 상태', () => {
  const status = (today: string) =>
    festivalStatus('2026-12-24', '2026-12-26', today);

  test.each([
    ['2026-12-23', 'UPCOMING'],
    ['2026-12-24', 'ONGOING'],
    ['2026-12-26', 'ONGOING'],
    ['2026-12-27', 'ENDED'],
  ])('%s에는 %s다', (today, expected) => {
    expect(status(today)).toBe(expected);
  });
});

describe('지역과 분류의 영어 이름', () => {
  test('코드를 영어 이름으로 바꾼다', () => {
    expect(regionLabel('36110')).toBe('Sejong');
    expect(categoryLabel('HS')).toBe('History');
  });

  test('코드가 없거나 표에 없으면 null이다', () => {
    expect(regionLabel(null)).toBeNull();
    expect(regionLabel('99')).toBeNull();
    expect(categoryLabel(null)).toBeNull();
    expect(categoryLabel('SH')).toBeNull();
  });

  test('필터에서 고를 항목은 표의 코드와 이름을 모두 담는다', () => {
    const { regions, categories } = itemFilters();
    expect(regions).toHaveLength(16);
    expect(regions[0]).toEqual({ code: '11', name: 'Seoul' });
    expect(categories).toEqual([
      { code: 'HS', name: 'History' },
      { code: 'NA', name: 'Nature' },
      { code: 'VE', name: 'Culture' },
      { code: 'EX', name: 'Experience' },
    ]);
  });
});

describe('방문 정보', () => {
  const visitInfo = {
    contact: 'contact',
    parking: 'parking',
    fee: 'fee',
    closedDays: 'closedDays',
    hours: 'hours',
    venue: 'venue',
  };

  test.each([
    [ItemType.FESTIVAL, ['venue', 'hours', 'fee', 'contact']],
    [ItemType.ATTRACTION, ['hours', 'closedDays', 'fee', 'parking', 'contact']],
  ])('%s의 항목만 정해진 순서로 보여준다', (type, expected) => {
    expect(toVisitInfo(type, visitInfo).map(({ text }) => text)).toEqual(
      expected,
    );
  });

  test('비어 있는 항목은 넣지 않는다', () => {
    expect(
      toVisitInfo(ItemType.ATTRACTION, {
        hours: ' 09:00–18:00 ',
        closedDays: null,
        fee: '',
        parking: '  ',
      }),
    ).toEqual([{ label: 'Hours', text: '09:00–18:00' }]);
    expect(toVisitInfo(ItemType.FESTIVAL, null)).toEqual([]);
  });
});

describe('페이지 값 검사', () => {
  test.each([
    { page: 1, pageSize: 1 },
    { page: 999, pageSize: 24 },
  ])('범위 안의 값은 그대로 쓴다: %o', (args) => {
    expect(parseAttractionsArgs(args)).toEqual(args);
  });

  test.each([
    [{ page: 0, pageSize: 24 }, ['page']],
    [{ page: -1, pageSize: 24 }, ['page']],
    [{ page: 1, pageSize: 0 }, ['pageSize']],
    [{ page: 1, pageSize: 25 }, ['pageSize']],
    [{ page: 0, pageSize: 25 }, ['page', 'pageSize']],
  ])('벗어나면 문제가 된 항목을 알린다: %o', (args, fields) => {
    expect(wrongFields(() => parseAttractionsArgs(args))).toEqual(fields);
  });
});

describe('검색어 검사', () => {
  const parse = (search?: string | null) =>
    parseAttractionsArgs({ ...FIRST_PAGE, search }).search;

  test('넣지 않아도 되고, 앞뒤 공백을 뺀다', () => {
    expect(parse()).toBeUndefined();
    expect(parse(null)).toBeNull();
    expect(parse('   ')).toBe('');
    expect(parse('  Seoul  Palace ')).toBe('Seoul  Palace');
  });

  test('자음과 모음으로 나뉜 한글을 합친다', () => {
    expect(parse('경복궁'.normalize('NFD'))).toBe('경복궁');
  });

  test('공백을 빼고 100자까지 받는다', () => {
    const longest = 'a'.repeat(100);
    expect(parse(` ${longest} `)).toBe(longest);
  });

  test.each([
    ['101자', 'a'.repeat(101)],
    ['DB에 넣을 수 없는 문자', 'a\0b'],
  ])('%s는 받지 않는다', (_name, search) => {
    expect(wrongFields(() => parse(search))).toEqual(['search']);
  });
});

describe('조건과 순서 검사', () => {
  test('올바른 값은 그대로 쓴다', () => {
    const festivals = {
      ...FIRST_PAGE,
      region: '36110',
      status: FestivalStatus.ENDED,
      from: '2026-12-24',
      to: '2026-12-24',
      sort: FestivalSort.NAME,
    };
    expect(parseFestivalsArgs(festivals)).toEqual(festivals);
    const attractions = {
      ...FIRST_PAGE,
      region: '11',
      category: 'HS',
      sort: AttractionSort.RECENT,
    };
    expect(parseAttractionsArgs(attractions)).toEqual(attractions);
  });

  test('null은 고르지 않은 것으로 본다', () => {
    const festivals = {
      ...FIRST_PAGE,
      search: null,
      region: null,
      status: null,
      from: null,
      to: null,
      sort: null,
    };
    expect(parseFestivalsArgs(festivals)).toEqual(festivals);
    const attractions = {
      ...FIRST_PAGE,
      search: null,
      region: null,
      category: null,
      sort: null,
    };
    expect(parseAttractionsArgs(attractions)).toEqual(attractions);
  });

  test('시작 날짜나 끝 날짜만 넣어도 된다', () => {
    for (const range of [{ from: '2026-12-24' }, { to: '2026-12-24' }]) {
      expect(parseFestivalsArgs({ ...FIRST_PAGE, ...range })).toMatchObject(
        range,
      );
    }
  });

  test.each([
    [{ region: '99' }, ['region']],
    [{ region: '' }, ['region']],
    [{ from: '2026-02-29' }, ['from']],
    [{ from: '2026/12/24' }, ['from']],
    [{ to: '0000-01-01' }, ['to']],
    [{ from: '', to: '24 Dec' }, ['from', 'to']],
    [{ from: '2026-12-25', to: '2026-12-24' }, ['to']],
  ])('축제의 잘못된 값을 알린다: %o', (args, fields) => {
    expect(
      wrongFields(() => parseFestivalsArgs({ ...FIRST_PAGE, ...args })),
    ).toEqual(fields);
  });

  test.each([
    [{ region: '99' }, ['region']],
    [{ category: 'SH' }, ['category']],
  ])('관광지의 잘못된 값을 알린다: %o', (args, fields) => {
    expect(
      wrongFields(() => parseAttractionsArgs({ ...FIRST_PAGE, ...args })),
    ).toEqual(fields);
  });
});

function wrongFields(parse: () => unknown): string[] {
  let error: unknown;
  try {
    parse();
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(AppError);
  const { code, details } = error as AppError;
  expect(code).toBe('BAD_USER_INPUT');
  return Object.keys(details as object);
}
