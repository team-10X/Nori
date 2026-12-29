import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { Language } from '#src/common/language.js';
import { FestivalStatus } from '#src/places/festival-status.js';
import { ItemsService } from '#src/places/items.service.js';
import type { RegionCount } from '#src/places/region-count.model.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation } = db.orm.public;

const TODAY = '2026-12-24';
const FIRST_PAGE = { page: 1, pageSize: 24 };

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };

async function savePlace(
  { id, ...values }: PlaceInput,
  { isTranslated = true } = {},
) {
  await Place.create({
    id,
    type: 'ATTRACTION',
    nameKo: `장소 ${id}`,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  if (isTranslated) {
    await PlaceTranslation.create({
      placeId: id,
      language: 'en',
      name: `Place ${id}`,
      sourceHash: 'a1b2',
    });
  }
}

const ids = ({ items }: { items: { id: number }[] }) =>
  items.map(({ id }) => id);

// 0이 아닌 지역만 남긴다.
const counted = (counts: RegionCount[]) =>
  Object.fromEntries(
    counts.filter(({ count }) => count > 0).map((row) => [row.code, row.count]),
  );

describe('지역', () => {
  const service = new ItemsService();
  const festival = {
    type: 'FESTIVAL',
    startDate: '2026-12-20',
    endDate: '2026-12-28',
  } as const;

  beforeEach(resetDb);
  afterAll(() => db.close());

  describe('여러 지역 고르기', () => {
    beforeEach(async () => {
      for (const [index, regionCode] of ['11', '26', '50', null].entries()) {
        await savePlace({ id: index + 1, regionCode });
        await savePlace({ id: index + 11, regionCode, ...festival });
      }
    });

    test.each([
      [{ regions: ['11', '50'] }, [1, 3]],
      [{ regions: ['26'] }, [2]],
      [{ regions: [] }, [1, 2, 3, 4]],
      [{ regions: null }, [1, 2, 3, 4]],
      // region과 함께 넣으면 둘 다 맞아야 한다.
      [{ region: '11', regions: ['11', '26'] }, [1]],
      [{ region: '50', regions: ['11', '26'] }, []],
    ])('하나라도 맞는 아이템이 나온다: %o', async (args, expected) => {
      const attractions = await service.listAttractions({
        ...FIRST_PAGE,
        ...args,
      });
      expect(ids(attractions)).toEqual(expected);
      expect(attractions.totalCount).toBe(expected.length);
      const festivals = await service.listFestivals(
        { ...FIRST_PAGE, ...args },
        TODAY,
      );
      expect(ids(festivals)).toEqual(expected.map((id) => id + 10));
    });
  });

  describe('지역별 개수', () => {
    test('고를 지역을 모두 정해진 순서로 돌려주고, 없으면 0이다', async () => {
      await savePlace({ id: 1, regionCode: '26' });
      await savePlace({ id: 2, regionCode: '99' });
      await savePlace({ id: 3 });

      const counts = await service.countAttractionsByRegion({});
      expect(counts).toHaveLength(16);
      expect(counts.slice(0, 2)).toEqual([
        { code: '11', name: 'Seoul', count: 0 },
        { code: '26', name: 'Busan', count: 1 },
      ]);
      expect(counted(counts)).toEqual({ '26': 1 });
    });

    test('축제의 조건마다 목록에 그 지역을 넣은 건수와 같다', async () => {
      const values = [
        { nameKo: '바다', regionCode: '11' },
        { nameKo: '바다', regionCode: '26' },
        { nameKo: '산', regionCode: '26' },
        { regionCode: '26', startDate: '2026-12-26' },
        { regionCode: '26', endDate: '2026-12-23' },
        { regionCode: '50', isHidden: true },
      ];
      for (const [index, value] of values.entries()) {
        await savePlace({ id: index + 1, ...festival, ...value });
      }
      await savePlace(
        { id: 20, ...festival, regionCode: '11' },
        { isTranslated: false },
      );
      await savePlace({ id: 21, regionCode: '11' });

      const cases = [
        [{}, { '11': 1, '26': 3 }],
        [{ language: Language.KO }, { '11': 2, '26': 3 }],
        [{ search: '바다' }, { '11': 1, '26': 1 }],
        [{ status: FestivalStatus.ENDED }, { '26': 1 }],
        [{ status: FestivalStatus.UPCOMING }, { '26': 1 }],
        [{ to: '2026-12-25' }, { '11': 1, '26': 2 }],
      ] as const;
      for (const [args, expected] of cases) {
        const counts = await service.countFestivalsByRegion(args, TODAY);
        expect(counted(counts)).toEqual(expected);
        for (const { code, count } of counts) {
          const { totalCount } = await service.listFestivals(
            { ...FIRST_PAGE, ...args, region: code },
            TODAY,
          );
          expect([code, count]).toEqual([code, totalCount]);
        }
      }
    });

    test('관광지는 검색어, 분류, 언어를 따른다', async () => {
      await savePlace({ id: 1, regionCode: '11', category1: 'HS' });
      await savePlace({ id: 2, regionCode: '11', category1: 'NA' });
      await savePlace({ id: 3, regionCode: '26', nameKo: '바다' });
      await savePlace(
        { id: 4, regionCode: '26', category1: 'HS' },
        { isTranslated: false },
      );
      const count = async (
        args: Parameters<typeof service.countAttractionsByRegion>[0],
      ) => counted(await service.countAttractionsByRegion(args));

      expect(await count({})).toEqual({ '11': 2, '26': 1 });
      expect(await count({ category: 'HS' })).toEqual({ '11': 1 });
      expect(await count({ search: '바다' })).toEqual({ '26': 1 });
      expect(await count({ category: 'HS', language: Language.KO })).toEqual({
        '11': 1,
        '26': 1,
      });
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

    async function send(query: string) {
      const res = await request(app.getHttpServer())
        .post('/api/graphql')
        .send({ query });
      return res.body;
    }

    test('regionCode는 언어와 상관없이 같고, 표에 없는 지역이면 null이다', async () => {
      await savePlace({ id: 1, regionCode: '36110' });
      await savePlace({ id: 2, regionCode: '99' });
      const { data } = await send(`{
        en: attractions { items { region regionCode } }
        ko: attractions(language: KO) { items { region regionCode } }
      }`);
      const unknown = { region: null, regionCode: null };
      expect(data.en.items).toEqual([
        { region: 'Sejong', regionCode: '36110' },
        unknown,
      ]);
      expect(data.ko.items).toEqual([
        { region: '세종', regionCode: '36110' },
        unknown,
      ]);
    });

    test('받은 코드를 여러 개 보내고 지역별 개수를 받는다', async () => {
      const dates = { startDate: '2020-01-01', endDate: '2999-12-31' };
      await savePlace({ id: 1, regionCode: '11' });
      await savePlace({ id: 2, regionCode: '26' });
      await savePlace({ id: 3, type: 'FESTIVAL', regionCode: '26', ...dates });

      const { data } = await send(`{
        attractions(regions: ["11", "26"]) { items { id } }
        festivals(regions: ["11"]) { items { id } }
        festivalRegionCounts(status: ONGOING, language: KO) { code name count }
        attractionRegionCounts { code name count }
      }`);
      expect(data.attractions.items).toEqual([{ id: 1 }, { id: 2 }]);
      expect(data.festivals.items).toEqual([]);
      expect(data.festivalRegionCounts[1]).toEqual({
        code: '26',
        name: '부산',
        count: 1,
      });
      expect(data.attractionRegionCounts[0]).toEqual({
        code: '11',
        name: 'Seoul',
        count: 1,
      });
    });

    test.each([
      ['festivals(regions: ["11", "99"]) { page }', 'regions'],
      ['attractions(regions: ["Seoul"]) { page }', 'regions'],
      [
        'festivalRegionCounts(from: "2026-12-25", to: "2026-12-24") { code }',
        'to',
      ],
      ['attractionRegionCounts(category: "SH") { code }', 'category'],
    ])('잘못된 값에는 문제가 된 항목을 알린다: %s', async (field, name) => {
      const { errors } = await send(`{ ${field} }`);
      expect(errors).toHaveLength(1);
      expect(errors[0].extensions).toEqual({
        code: 'BAD_USER_INPUT',
        details: { [name]: [expect.any(String)] },
      });
    });
  });
});
