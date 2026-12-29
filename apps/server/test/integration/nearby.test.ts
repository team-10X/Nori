import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { ItemsService } from '#src/places/items.service.js';
import { NearbyPlaceType } from '#src/places/nearby.model.js';
import { NearbyService } from '#src/places/nearby.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation } = db.orm.public;

const ITEM_ID = 1;
const ITEM = { latitude: 37.5, longitude: 127 };
const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180;

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };

async function savePlace(
  { id, ...values }: PlaceInput,
  { isTranslated = true } = {},
) {
  await Place.create({
    id,
    type: 'RESTAURANT',
    nameKo: `장소 ${id}`,
    ...ITEM,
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

const saveItem = (values?: Partial<PlaceInput>) =>
  savePlace({ id: ITEM_ID, type: 'ATTRACTION', ...values });

const north = (meters: number) => ({
  latitude: ITEM.latitude + meters / METERS_PER_DEGREE,
});

const east = (meters: number) => ({
  longitude:
    ITEM.longitude +
    meters / METERS_PER_DEGREE / Math.cos((ITEM.latitude * Math.PI) / 180),
});

describe('근처 장소', () => {
  const service = new NearbyService(new ItemsService());
  const nearbyIds = async (type?: NearbyPlaceType) =>
    (await service.listNearbyPlaces(ITEM_ID, type)).places.map(({ id }) => id);

  beforeEach(resetDb);
  afterAll(() => db.close());

  test('가까운 순으로 거리와 카드에 필요한 정보를 담는다', async () => {
    await saveItem();
    await savePlace({ id: 2, type: 'SHOPPING', ...north(2100) });
    await savePlace({ id: 3, imageUrl: 'https://a.test/3.jpg', ...east(350) });
    await savePlace({ id: 4, type: 'CULTURE', ...north(-1000) });

    const { places } = await service.listNearbyPlaces(ITEM_ID);

    expect(places.map(({ id, distance }) => [id, distance])).toEqual([
      [3, 350],
      [4, 1000],
      [2, 2100],
    ]);
    expect(places[0]).toEqual({
      id: 3,
      type: 'RESTAURANT',
      name: 'Place 3',
      nameKo: '장소 3',
      imageUrl: 'https://a.test/3.jpg',
      distance: 350,
      latitude: ITEM.latitude,
      longitude: expect.closeTo(east(350).longitude, 9),
    });
    expect(places[1].imageUrl).toBeNull();
  });

  test('알려진 두 곳의 거리와 맞는다', async () => {
    // 경복궁과 N서울타워. 같은 공식을 따로 계산한 값이다.
    await saveItem({ latitude: 37.5796, longitude: 126.977 });
    await savePlace({ id: 2, latitude: 37.5512, longitude: 126.9882 });

    const { places } = await service.listNearbyPlaces(ITEM_ID);

    expect(places[0].distance).toBeGreaterThan(3300);
    expect(places[0].distance).toBeLessThan(3320);
  });

  test.each([
    ['북쪽', north],
    ['동쪽', east],
  ])('%s으로 5km까지만 나온다', async (_, move) => {
    await saveItem();
    await savePlace({ id: 2, ...move(4999) });
    await savePlace({ id: 3, ...move(5001) });
    await savePlace({ id: 4, ...move(-4999) });
    await savePlace({ id: 5, ...move(-5001) });

    expect((await nearbyIds()).toSorted()).toEqual([2, 4]);
  });

  test('네모난 범위에는 들어도 5km보다 먼 모서리의 장소는 없다', async () => {
    await saveItem();
    await savePlace({ id: 2, ...north(4000), ...east(4000) });

    expect(await service.listNearbyPlaces(ITEM_ID)).toEqual({
      types: [],
      places: [],
    });
  });

  test('12곳까지만 나오고 거리가 같으면 콘텐츠 ID순이다', async () => {
    await saveItem();
    await savePlace({ id: 20, ...north(10) });
    for (let id = 14; id >= 2; id -= 1) {
      await savePlace({ id, ...north(100) });
    }

    expect(await nearbyIds()).toEqual([20, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  test('고른 종류만 12곳까지 나오고, 있는 종류는 정해진 순서로 모두 알려준다', async () => {
    await saveItem();
    await savePlace({ id: 100, type: 'LEISURE', ...north(4000) });
    await savePlace({ id: 101, type: 'ATTRACTION', ...north(3000) });
    // 가까운 음식점이 많아도 다른 종류를 가리지 않는다.
    for (let id = 2; id <= 15; id += 1) {
      await savePlace({ id, ...north(id * 10) });
    }
    const types = ['RESTAURANT', 'ATTRACTION', 'LEISURE'];

    const all = await service.listNearbyPlaces(ITEM_ID);
    expect(all.types).toEqual(types);
    expect(all.places).toHaveLength(12);

    const leisure = await service.listNearbyPlaces(
      ITEM_ID,
      NearbyPlaceType.LEISURE,
    );
    expect(leisure.types).toEqual(types);
    expect(leisure.places.map(({ id }) => id)).toEqual([100]);

    expect(await nearbyIds(NearbyPlaceType.RESTAURANT)).toEqual([
      2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
    ]);
    // 근처에 없는 종류를 골라도 에러가 아니다.
    expect(await nearbyIds(NearbyPlaceType.CULTURE)).toEqual([]);
  });

  test('자기 자신, 축제, 여행코스는 없다', async () => {
    await saveItem();
    await savePlace({
      id: 2,
      type: 'FESTIVAL',
      startDate: '2026-12-01',
      endDate: '2999-12-31',
    });
    await savePlace({ id: 3, type: 'TRAVEL_COURSE' });
    await savePlace({ id: 4, type: 'ATTRACTION' });

    expect(await service.listNearbyPlaces(ITEM_ID)).toMatchObject({
      types: ['ATTRACTION'],
      places: [{ id: 4, distance: 0 }],
    });
  });

  test('번역 전이거나, 다른 언어만 있거나, 숨겼거나, 좌표가 없는 장소는 없다', async () => {
    await saveItem();
    await savePlace({ id: 2 }, { isTranslated: false });
    await savePlace({ id: 3 }, { isTranslated: false });
    await PlaceTranslation.create({
      placeId: 3,
      language: 'ja',
      name: '場所 3',
      sourceHash: 'a1b2',
    });
    await savePlace({ id: 4, isHidden: true });
    await savePlace({ id: 5, latitude: null, longitude: null });

    expect(await service.listNearbyPlaces(ITEM_ID)).toEqual({
      types: [],
      places: [],
    });
  });

  test('축제의 근처 장소도 찾는다', async () => {
    await saveItem({
      type: 'FESTIVAL',
      startDate: '2026-12-01',
      endDate: '2999-12-31',
    });
    await savePlace({ id: 2 });

    expect(await nearbyIds()).toEqual([2]);
  });

  test.each([
    ['좌표가 없으면', { latitude: null, longitude: null }],
    ['좌표가 한국 밖이면', { latitude: 19.69447, longitude: 117.9926 }],
  ])('아이템의 %s 근처 장소가 비어 있다', async (_, coordinates) => {
    await saveItem(coordinates);
    // 같은 잘못된 좌표를 가진 장소와 0m 거리로 이어지지 않는다.
    await savePlace({ id: 2, ...coordinates });

    expect(await service.listNearbyPlaces(ITEM_ID)).toEqual({
      types: [],
      places: [],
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

    test('아이템의 좌표와 고른 종류의 근처 장소를 돌려준다', async () => {
      await saveItem();
      await savePlace({ id: 2, ...north(100) });
      await savePlace({ id: 3, type: 'SHOPPING', ...north(200) });

      expect(
        await send(
          '{ item(id: 1) { latitude longitude } nearbyPlaces(itemId: 1, type: SHOPPING) { types places { id type distance } } }',
        ),
      ).toEqual({
        data: {
          item: ITEM,
          nearbyPlaces: {
            types: ['RESTAURANT', 'SHOPPING'],
            places: [{ id: 3, type: 'SHOPPING', distance: 200 }],
          },
        },
      });
    });

    test('좌표가 한국 밖이면 아이템의 좌표는 null이다', async () => {
      await saveItem({ latitude: 19.69447, longitude: 117.9926 });

      expect(await send('{ item(id: 1) { latitude longitude } }')).toEqual({
        data: { item: { latitude: null, longitude: null } },
      });
    });

    test('없거나, 번역 전이거나, 숨겼거나, 아이템이 아니면 NOT_FOUND다', async () => {
      await saveItem({ isHidden: true });
      await savePlace({ id: 2, type: 'ATTRACTION' }, { isTranslated: false });
      await savePlace({ id: 3 });

      for (const id of [1, 2, 3, 999]) {
        const { errors } = await send(
          `{ nearbyPlaces(itemId: ${id}) { types } }`,
        );
        expect(errors).toHaveLength(1);
        expect(errors[0].extensions).toEqual({ code: 'NOT_FOUND' });
      }
    });

    test.each(['itemId: 1, type: FESTIVAL', 'itemId: 1.5', 'type: SHOPPING'])(
      '잘못된 값이면 BAD_USER_INPUT이다: %s',
      async (args) => {
        const { errors } = await send(`{ nearbyPlaces(${args}) { types } }`);
        expect(errors[0].extensions.code).toBe('BAD_USER_INPUT');
      },
    );
  });
});
