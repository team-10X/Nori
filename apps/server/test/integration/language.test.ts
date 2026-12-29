import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { SessionService } from '#src/auth/session.service.js';
import { Language } from '#src/common/language.js';
import { ItemType } from '#src/places/item.model.js';
import { ItemsService } from '#src/places/items.service.js';
import { FestivalSort } from '#src/places/list-args.js';
import { NearbyService } from '#src/places/nearby.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, ItemLike } = db.orm.public;

const TODAY = '2026-12-24';
const FIRST_PAGE = { page: 1, pageSize: 24 };
const { EN, KO } = Language;

const TRANSLATED = 1;
const UNTRANSLATED = 2;
const HIDDEN = 3;

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };

async function savePlace(
  { id, ...values }: PlaceInput,
  translation?: { name: string; address?: string },
) {
  await Place.create({
    id,
    type: 'ATTRACTION',
    nameKo: `장소 ${id}`,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  if (translation) {
    await PlaceTranslation.create({
      placeId: id,
      language: 'en',
      sourceHash: 'a1b2',
      ...translation,
    });
  }
}

// 번역한 것, 번역 전인 것, 숨긴 것을 하나씩 저장한다.
async function saveThree(values: Partial<PlaceInput> = {}) {
  await savePlace({ ...values, id: TRANSLATED }, { name: 'Place 1' });
  await savePlace({ ...values, id: UNTRANSLATED });
  await savePlace(
    { ...values, id: HIDDEN, isHidden: true },
    { name: 'Place 3' },
  );
}

const ids = ({ items }: { items: { id: number }[] }) =>
  items.map(({ id }) => id);

describe('언어', () => {
  const service = new ItemsService();
  const festival = {
    type: 'FESTIVAL',
    startDate: TODAY,
    endDate: TODAY,
  } as const;

  beforeEach(resetDb);
  afterAll(() => db.close());

  test.each([
    [undefined, [TRANSLATED]],
    [null, [TRANSLATED]],
    [EN, [TRANSLATED]],
    [KO, [TRANSLATED, UNTRANSLATED]],
  ])(
    '번역 전인 아이템은 한국어에서만 목록과 건수에 들어간다: %s',
    async (language, expected) => {
      await saveThree();
      const attractions = await service.listAttractions({
        ...FIRST_PAGE,
        language,
      });
      expect(ids(attractions)).toEqual(expected);
      expect(attractions.totalCount).toBe(expected.length);

      await resetDb();
      await saveThree(festival);
      const festivals = await service.listFestivals(
        { ...FIRST_PAGE, language },
        TODAY,
      );
      expect(ids(festivals)).toEqual(expected);
      expect(festivals.totalCount).toBe(expected.length);
    },
  );

  test('페이지 수도 고른 언어에서 볼 수 있는 것만으로 계산한다', async () => {
    await saveThree();
    const list = (language: Language) =>
      service.listAttractions({ page: 2, pageSize: 1, language });

    expect(await list(EN)).toMatchObject({ items: [], totalPages: 1 });
    expect(await list(KO)).toMatchObject({
      items: [{ id: UNTRANSLATED }],
      totalPages: 2,
    });
  });

  test('한국어는 원문과 한국어 이름을, 영어는 번역을 담는다', async () => {
    await savePlace(
      {
        id: 1,
        nameKo: '경복궁',
        addressKo: '서울특별시 종로구',
        descriptionKo: '조선의 궁궐',
        visitInfoKo: { closedDays: '화요일', fee: '3,000원' },
        regionCode: '11',
        category1: 'HS',
      },
      { name: 'Gyeongbokgung', address: 'Jongno-gu, Seoul' },
    );

    expect(await service.getItem(1, TODAY, undefined, KO)).toMatchObject({
      name: '경복궁',
      nameKo: '경복궁',
      address: '서울특별시 종로구',
      region: '서울',
      category: '역사',
      description: '조선의 궁궐',
      visitInfo: [
        { label: '쉬는 날', text: '화요일' },
        { label: '요금', text: '3,000원' },
      ],
    });
    expect(await service.getItem(1, TODAY, undefined, EN)).toMatchObject({
      name: 'Gyeongbokgung',
      nameKo: '경복궁',
      address: 'Jongno-gu, Seoul',
      region: 'Seoul',
      category: 'History',
      description: null,
      visitInfo: [],
    });
  });

  test('상세 정보를 아직 받지 못한 아이템도 한국어에서는 볼 수 있다', async () => {
    await savePlace({ id: 1 });

    expect(await service.getItem(1, TODAY, undefined, KO)).toMatchObject({
      name: '장소 1',
      address: null,
      description: null,
      visitInfo: [],
    });
    await expect(service.getItem(1, TODAY)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  test('숨긴 아이템은 한국어에서도 NOT_FOUND다', async () => {
    await saveThree();
    await expect(
      service.getItem(HIDDEN, TODAY, undefined, KO),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test.each([
    ['한글 이름', '경복궁', [1, 2]],
    ['이름과 주소에 나뉘어 있는 단어', '경복궁 종로구', [2]],
    ['영어 이름', 'palace', [1]],
    ['영어와 한글을 섞은 검색어', '경복궁 palace', [1]],
    ['한 단어라도 없는 검색어', '경복궁 부산', []],
    ['기호', '%', []],
  ])(
    '한국어에서도 한글과 영어로 찾고 번역 전인 것도 찾는다: %s',
    async (_name, search, expected) => {
      await savePlace({ id: 1, nameKo: '경복궁' }, { name: 'Palace' });
      await savePlace({ id: 2, nameKo: '경복궁', addressKo: '종로구' });
      await savePlace({ id: 3, nameKo: '경복궁', isHidden: true });

      const found = await service.listAttractions({
        ...FIRST_PAGE,
        search,
        language: KO,
      });
      expect(ids(found)).toEqual(expected);
      expect(found.totalCount).toBe(expected.length);
    },
  );

  test('이름순은 고른 언어의 이름을 따른다', async () => {
    await savePlace({ id: 1, nameKo: '다', ...festival }, { name: 'A' });
    await savePlace({ id: 2, nameKo: '가', ...festival }, { name: 'C' });
    await savePlace({ id: 3, nameKo: '나', ...festival }, { name: 'B' });
    const sort = FestivalSort.NAME;
    const list = async (language: Language) =>
      ids(
        await service.listFestivals({ ...FIRST_PAGE, sort, language }, TODAY),
      );

    expect(await list(KO)).toEqual([2, 3, 1]);
    expect(await list(EN)).toEqual([1, 3, 2]);
  });

  test('달력도 고른 언어에서 볼 수 있는 축제만 센다', async () => {
    await saveThree(festival);
    const calendar = (language: Language) =>
      service.getFestivalCalendar({ month: '2026-12', language }, TODAY);

    expect(await calendar(EN)).toEqual({
      ongoingCount: 1,
      days: [{ date: TODAY, count: 1 }],
    });
    expect(await calendar(KO)).toEqual({
      ongoingCount: 2,
      days: [{ date: TODAY, count: 2 }],
    });
  });

  test('좋아요 목록도 고른 언어에서 볼 수 있는 것만 나온다', async () => {
    await saveThree();
    const { id: userId } = await User.create({
      googleSub: 'google-1',
      name: 'Emma',
      email: 'emma@example.com',
    });
    for (const placeId of [TRANSLATED, UNTRANSLATED, HIDDEN]) {
      await ItemLike.create({ userId, placeId });
    }
    const liked = (language: Language) =>
      service.listLiked(userId, {
        ...FIRST_PAGE,
        type: ItemType.ATTRACTION,
        language,
      });

    expect(await liked(EN)).toMatchObject({
      items: [{ id: TRANSLATED }],
      totalCount: 1,
    });
    expect(await liked(KO)).toMatchObject({
      items: [{ id: UNTRANSLATED }, { id: TRANSLATED }],
      totalCount: 2,
    });
  });

  test('근처 장소도 한국어에서는 번역 전인 것까지 한글 이름으로 나온다', async () => {
    const nearby = new NearbyService(service);
    const place = {
      type: 'RESTAURANT',
      latitude: 37.5,
      longitude: 127,
    } as const;
    await saveThree(place);
    await savePlace({ ...place, id: 10, type: 'ATTRACTION' }, { name: 'Item' });
    await savePlace({ ...place, id: 11, type: 'ATTRACTION' });
    const list = async (itemId: number, language?: Language) =>
      (await nearby.listNearbyPlaces(itemId, null, language)).places.map(
        ({ id, name }) => [id, name],
      );

    expect(await list(10)).toEqual([[1, 'Place 1']]);
    expect(await list(10, KO)).toEqual([
      [1, '장소 1'],
      [2, '장소 2'],
      [11, '장소 11'],
    ]);
    expect(await list(11, KO)).toHaveLength(3);
    await expect(list(11, EN)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  describe('GraphQL', () => {
    let app: INestApplication;
    let cookie: string;

    beforeAll(async () => {
      const module = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = module.createNestApplication();
      configureApp(app);
      await app.init();
    });
    beforeEach(async () => {
      const { id } = await User.create({
        googleSub: 'google-1',
        name: 'Emma',
        email: 'emma@example.com',
      });
      const { token } = await new SessionService().create(id);
      cookie = `nori_session=${token}`;
    });
    afterAll(() => app.close());

    async function send(query: string) {
      const res = await request(app.getHttpServer())
        .post('/api/graphql')
        .set('Cookie', cookie)
        .send({ query });
      return res.body;
    }

    test('넣지 않거나 null이면 영어다', async () => {
      await saveThree();
      const { data } = await send(`{
        none: attractions { totalCount }
        nothing: attractions(language: null) { totalCount }
        en: attractions(language: EN) { totalCount }
        ko: attractions(language: KO) { totalCount }
      }`);
      expect(data).toEqual({
        none: { totalCount: 1 },
        nothing: { totalCount: 1 },
        en: { totalCount: 1 },
        ko: { totalCount: 2 },
      });
    });

    test('필터의 이름은 언어를 따른다', async () => {
      const { data } = await send(
        '{ itemFilters(language: KO) { regions { code name } categories { code name } } }',
      );
      expect(data.itemFilters.regions[0]).toEqual({ code: '11', name: '서울' });
      expect(data.itemFilters.categories[0]).toEqual({
        code: 'HS',
        name: '역사',
      });
    });

    test('번역 전인 아이템에는 한국어로만 댓글을 쓰고 좋아요를 누른다', async () => {
      await saveThree();
      const item = `itemId: ${UNTRANSLATED}`;
      const calls = [
        (args: string) =>
          `mutation { createComment(${args}, rating: 5, content: "좋아요") { content } }`,
        (args: string) => `{ comments(${args}) { nextCursor } }`,
        (args: string) => `{ myComment(${args}) { content } }`,
        (args: string) =>
          `mutation { setItemLike(${args}, liked: true) { likeCount } }`,
      ];
      const results = [
        { createComment: { content: '좋아요' } },
        { comments: { nextCursor: null } },
        { myComment: { content: '좋아요' } },
        { setItemLike: { likeCount: 1 } },
      ];
      for (const [index, call] of calls.entries()) {
        const { errors } = await send(call(item));
        expect(errors[0].extensions.code).toBe('NOT_FOUND');
        expect(await send(call(`${item}, language: KO`))).toEqual({
          data: results[index],
        });
      }
    });

    test('없는 언어는 BAD_USER_INPUT이다', async () => {
      const { errors } = await send('{ attractions(language: JA) { page } }');
      expect(errors[0].extensions.code).toBe('BAD_USER_INPUT');
    });
  });
});
