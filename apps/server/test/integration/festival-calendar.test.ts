import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { parseFestivalCalendarArgs } from '#src/places/calendar-args.js';
import { ItemsService } from '#src/places/items.service.js';
import { datesBetween, koreanDate } from '#src/common/korean-date.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation } = db.orm.public;

const TODAY = '2026-12-24';

async function saveFestival(
  id: number,
  startDate: string | null,
  endDate: string | null,
  {
    isTranslated = true,
    ...values
  }: { isTranslated?: boolean; isHidden?: boolean; type?: 'ATTRACTION' } = {},
) {
  await Place.create({
    id,
    type: 'FESTIVAL',
    nameKo: `축제 ${id}`,
    startDate,
    endDate,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  if (isTranslated) {
    await PlaceTranslation.create({
      placeId: id,
      language: 'en',
      name: `Festival ${id}`,
      sourceHash: 'a1b2',
    });
  }
}

describe('축제 달력', () => {
  const service = new ItemsService();
  const calendar = (month: string) =>
    service.getFestivalCalendar({ month }, TODAY);

  beforeEach(resetDb);
  afterAll(() => db.close());

  test('여러 날 열리는 축제는 열리는 날마다 세고, 없는 날짜는 넣지 않는다', async () => {
    await saveFestival(1, '2027-01-05', '2027-01-07');
    await saveFestival(2, '2027-01-07', '2027-01-07');
    await saveFestival(3, '2027-01-20', '2027-01-20');

    expect((await calendar('2027-01')).days).toEqual([
      { date: '2027-01-05', count: 1 },
      { date: '2027-01-06', count: 1 },
      { date: '2027-01-07', count: 2 },
      { date: '2027-01-20', count: 1 },
    ]);
  });

  test('달을 넘겨 열리는 축제는 달마다 그 달의 날짜만 센다', async () => {
    await saveFestival(1, '2027-01-30', '2027-03-02');

    const datesOf = async (month: string) =>
      (await calendar(month)).days.map(({ date }) => date);
    expect(await datesOf('2027-01')).toEqual(['2027-01-30', '2027-01-31']);
    expect(await datesOf('2027-02')).toEqual(
      datesBetween('2027-02-01', '2027-02-28'),
    );
    expect(await datesOf('2027-03')).toEqual(['2027-03-01', '2027-03-02']);
    expect(await datesOf('2027-04')).toEqual([]);
  });

  test('이번 달의 지난 날짜는 넣지 않고 오늘부터 센다', async () => {
    await saveFestival(1, '2026-12-01', '2026-12-25');
    await saveFestival(2, '2026-12-01', '2026-12-23');

    expect((await calendar('2026-12')).days).toEqual([
      { date: TODAY, count: 1 },
      { date: '2026-12-25', count: 1 },
    ]);
  });

  test('오늘 진행 중인 축제의 수는 어느 달을 보아도 같다', async () => {
    await saveFestival(1, '2026-12-01', TODAY);
    await saveFestival(2, TODAY, '2027-01-02');
    await saveFestival(3, '2026-12-01', '2026-12-23');
    await saveFestival(4, '2026-12-25', '2027-01-02');

    expect(await calendar('2026-12')).toMatchObject({ ongoingCount: 2 });
    expect(await calendar('2027-01')).toMatchObject({ ongoingCount: 2 });
    expect(await calendar('2027-06')).toEqual({ ongoingCount: 2, days: [] });
  });

  test('숨겼거나, 번역 전이거나, 날짜가 비었거나, 축제가 아니면 세지 않는다', async () => {
    await saveFestival(1, TODAY, TODAY);
    await saveFestival(2, TODAY, TODAY, { isHidden: true });
    await saveFestival(3, TODAY, TODAY, { isTranslated: false });
    await saveFestival(4, null, null);
    await saveFestival(5, TODAY, null);
    await saveFestival(6, null, TODAY);
    await saveFestival(7, TODAY, TODAY, { type: 'ATTRACTION' });

    expect(await calendar('2026-12')).toEqual({
      ongoingCount: 1,
      days: [{ date: TODAY, count: 1 }],
    });
  });

  test('날짜마다 센 수가 festivals에 from과 to를 그날로 넣은 건수와 같다', async () => {
    await saveFestival(1, '2022-11-01', '2026-12-31');
    await saveFestival(2, '2026-12-01', '2026-12-23');
    await saveFestival(3, '2026-12-20', TODAY);
    await saveFestival(4, '2026-12-30', '2027-01-02');
    await saveFestival(5, '2027-01-02', '2027-01-15');
    await saveFestival(6, '2027-01-31', '2027-02-01');
    await saveFestival(7, '2026-12-26', '2027-01-10', { isHidden: true });
    await saveFestival(8, '2026-12-26', '2027-01-10', { isTranslated: false });
    await saveFestival(9, '2026-12-26', null);

    for (const [month, from, to] of [
      ['2026-12', TODAY, '2026-12-31'],
      ['2027-01', '2027-01-01', '2027-01-31'],
    ] as const) {
      const { days } = await calendar(month);
      const counts = new Map(days.map(({ date, count }) => [date, count]));
      for (const date of datesBetween(from, to)) {
        const { totalCount } = await service.listFestivals(
          { page: 1, pageSize: 1, from: date, to: date },
          TODAY,
        );
        expect([date, counts.get(date) ?? 0]).toEqual([date, totalCount]);
      }
    }
  });

  describe('볼 수 있는 달', () => {
    test.each(['2026-12', '2027-01', '2027-12'])(
      '이번 달부터 12개월 뒤까지 받는다: %s',
      (month) => {
        expect(parseFestivalCalendarArgs({ month }, TODAY)).toEqual({ month });
      },
    );

    test.each([
      ['지난달', '2026-11'],
      ['13개월 뒤', '2028-01'],
      ['없는 달', '2027-13'],
      ['0월', '2027-00'],
      ['날짜까지 적은 값', '2027-01-01'],
      ['0을 뺀 값', '2027-1'],
      ['빈 값', ''],
    ])('그 밖의 값은 받지 않는다: %s', (_name, month) => {
      expect(() => parseFestivalCalendarArgs({ month }, TODAY)).toThrow(
        expect.objectContaining({
          code: 'BAD_USER_INPUT',
          details: { month: expect.any(Array) },
        }),
      );
    });
  });

  describe('GraphQL', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const module = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = module.createNestApplication();
      configureApp(app);
      await app.init();
    });
    afterAll(() => app.close());

    async function send(month: string) {
      const res = await request(app.getHttpServer()).post('/api/graphql').send({
        query:
          'query ($month: String!) { festivalCalendar(month: $month) { ongoingCount days { date count } } }',
        variables: { month },
      });
      return res.body;
    }

    test('한국 날짜로 오늘과 이번 달을 정한다', async () => {
      // 한국은 2027년 1월 1일 0시 30분이고, 세계 표준시로는 아직 12월이다.
      vi.useFakeTimers({
        now: new Date('2026-12-31T15:30:00Z'),
        toFake: ['Date'],
      });
      try {
        await saveFestival(1, '2026-12-31', '2026-12-31');
        await saveFestival(2, '2026-12-31', '2027-01-01');

        expect(await send('2027-01')).toEqual({
          data: {
            festivalCalendar: {
              ongoingCount: 1,
              days: [{ date: '2027-01-01', count: 1 }],
            },
          },
        });
        expect((await send('2028-01')).errors).toBeUndefined();
        expect((await send('2026-12')).errors).toHaveLength(1);
      } finally {
        vi.useRealTimers();
      }
    });

    test('볼 수 없는 달에는 문제가 된 항목을 알린다', async () => {
      const [year, month] = koreanDate().split('-');
      for (const value of [`${Number(year) - 1}-${month}`, '2027-13']) {
        const { errors } = await send(value);
        expect(errors).toHaveLength(1);
        expect(errors[0].extensions).toEqual({
          code: 'BAD_USER_INPUT',
          details: { month: [expect.any(String)] },
        });
      }
    });
  });
});
