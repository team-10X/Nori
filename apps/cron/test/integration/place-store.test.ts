import { PlaceStoreService } from '#src/sync/place-store.service.js';
import type { TourFestival, TourPlace } from '#src/tour-api/tour-api.schema.js';
import { db, resetDb } from './test-db.js';

const TODAY = '2026-12-24';
const { Place, PlaceTranslation } = db.orm.public;
const store = new PlaceStoreService();

const palace: TourPlace = {
  id: 1,
  type: 'ATTRACTION',
  name: '경복궁',
  address: '서울특별시 종로구 사직로 161',
  latitude: 37.5788,
  longitude: 126.977,
  regionCode: '11',
  sigunguCode: '110',
  category1: 'HS',
  category2: 'HS01',
  category3: 'HS010100',
  imageUrl: 'https://example.com/1.jpg',
  imageCopyright: 'Type3',
  modifiedAt: new Date('2026-12-01T00:00:00Z'),
  isHidden: false,
};
const festival: TourFestival = {
  ...palace,
  id: 2,
  type: 'FESTIVAL',
  name: '겨울축제',
  startDate: '2026-12-20',
  endDate: '2026-12-31',
};

// 장소 목록으로 받으면 기간이 없다.
function withoutPeriod(place: TourFestival): TourPlace {
  return { ...place, startDate: undefined, endDate: undefined } as TourPlace;
}

const find = async (id: number) => (await Place.first({ id }))!;
const count = async () => (await Place.all()).length;

describe('장소 저장', () => {
  beforeEach(resetDb);
  afterAll(() => db.close());

  test('새 장소를 저장한다', async () => {
    expect(await store.save([palace, festival], TODAY)).toEqual({
      created: 2,
      updated: 0,
      unchanged: 0,
      skipped: 0,
    });
    expect(await find(1)).toMatchObject({
      nameKo: '경복궁',
      addressKo: '서울특별시 종로구 사직로 161',
      latitude: 37.5788,
      sourceModifiedAt: palace.modifiedAt,
      detailModifiedAt: null,
      startDate: null,
      isHidden: false,
    });
  });

  test('다시 저장해도 늘거나 바뀌지 않는다', async () => {
    await store.save([palace, festival], TODAY);
    const before = await find(1);

    expect(await store.save([palace, festival], TODAY)).toMatchObject({
      created: 0,
      updated: 0,
      unchanged: 2,
    });
    expect(await count()).toBe(2);
    expect(await find(1)).toEqual(before);
  });

  test('한 번에 받은 목록에 같은 장소가 두 번 있으면 나중 것을 쓴다', async () => {
    await store.save([palace, { ...palace, name: '경복궁 새 이름' }], TODAY);
    expect(await count()).toBe(1);
    expect((await find(1)).nameKo).toBe('경복궁 새 이름');
  });

  test.each([
    ['이름', { name: '경복궁(서울)' }],
    ['주소', { address: '서울특별시 종로구 사직로 1' }],
  ])('%s이(가) 바뀌면 다시 번역할 대상이 된다', async (_name, change) => {
    await store.save([palace], TODAY);
    const { sourceHash } = await find(1);
    await PlaceTranslation.create({
      placeId: 1,
      language: 'en',
      name: 'Gyeongbokgung Palace',
      sourceHash,
    });
    await Place.where({ id: 1 }).update({ translationFailures: 3 });

    expect(await store.save([{ ...palace, ...change }], TODAY)).toMatchObject({
      updated: 1,
    });

    const saved = await find(1);
    expect(saved.sourceHash).not.toBe(sourceHash);
    expect(saved.translationFailures).toBe(0);
    // 이전 번역은 새 번역이 끝날 때까지 남긴다.
    expect(await PlaceTranslation.first({ placeId: 1 })).toMatchObject({
      name: 'Gyeongbokgung Palace',
    });
  });

  test('사진이나 좌표만 바뀌면 다시 번역하지 않는다', async () => {
    await store.save([palace], TODAY);
    const before = await find(1);
    await Place.where({ id: 1 }).update({ translationFailures: 2 });

    const modifiedAt = new Date('2026-12-10T00:00:00Z');
    await store.save(
      [{ ...palace, imageUrl: null, latitude: 37.5, modifiedAt }],
      TODAY,
    );

    expect(await find(1)).toMatchObject({
      imageUrl: null,
      latitude: 37.5,
      sourceModifiedAt: modifiedAt,
      sourceHash: before.sourceHash,
      translationFailures: 2,
    });
  });

  test('저장해 둔 상세 정보를 지우지 않고 지문에 넣는다', async () => {
    await store.save([palace], TODAY);
    const detail = {
      descriptionKo: '조선의 법궁',
      visitInfoKo: { hours: '09:00' },
      detailModifiedAt: palace.modifiedAt,
    };
    await Place.where({ id: 1 }).update(detail);
    await store.save([{ ...palace, name: '경복궁(서울)' }], TODAY);
    const renamed = await find(1);
    expect(renamed).toMatchObject(detail);

    await store.save([palace], TODAY);
    await store.save([{ ...palace, name: '경복궁(서울)' }], TODAY);
    expect((await find(1)).sourceHash).toBe(renamed.sourceHash);
  });

  test('숨김 처리된 장소는 지우지 않고 숨기며, 풀리면 다시 보인다', async () => {
    await store.save([palace], TODAY);
    await store.save([{ ...palace, isHidden: true }], TODAY);
    expect((await find(1)).isHidden).toBe(true);
    await store.save([palace], TODAY);
    expect((await find(1)).isHidden).toBe(false);
  });

  test('처음부터 숨김 처리된 장소는 저장하지 않는다', async () => {
    expect(
      await store.save([{ ...palace, isHidden: true }], TODAY),
    ).toMatchObject({ created: 0, skipped: 1 });
    expect(await count()).toBe(0);
  });

  test('이미 끝난 축제는 저장하지 않고, 오늘 끝나는 축제는 저장한다', async () => {
    const result = await store.save(
      [
        { ...festival, id: 2, endDate: '2026-12-23' },
        { ...festival, id: 3, endDate: TODAY },
        // 장소 목록에만 있고 기간을 받지 못한 축제는 끝난 것이다.
        { ...withoutPeriod(festival), id: 4 },
      ],
      TODAY,
    );
    expect(result).toMatchObject({ created: 1, skipped: 2 });
    expect(await count()).toBe(1);
    expect(await find(3)).toMatchObject({
      startDate: '2026-12-20',
      endDate: TODAY,
    });
  });

  test('저장한 뒤에 끝난 축제는 기간과 함께 남기고 바뀐 내용을 고친다', async () => {
    await store.save([festival], TODAY);
    const changed = { ...withoutPeriod(festival), name: '겨울축제 종료' };

    expect(await store.save([changed], '2027-02-01')).toMatchObject({
      updated: 1,
      skipped: 0,
    });
    expect(await find(2)).toMatchObject({
      nameKo: '겨울축제 종료',
      startDate: '2026-12-20',
      endDate: '2026-12-31',
    });
  });

  test('축제가 다음 해 일정으로 바뀌면 기간만 고친다', async () => {
    await store.save([festival], TODAY);
    const { sourceHash } = await find(2);
    const next = { startDate: '2027-12-20', endDate: '2027-12-31' };
    await store.save([{ ...festival, ...next }], '2027-12-01');
    expect(await find(2)).toMatchObject({ ...next, sourceHash });
  });

  test('1,000곳이 넘어도 모두 저장한다', async () => {
    const many = Array.from({ length: 2500 }, (_, i) => ({
      ...palace,
      id: i + 1,
    }));
    expect(await store.save(many, TODAY)).toMatchObject({ created: 2500 });
    expect(await store.save(many, TODAY)).toMatchObject({ unchanged: 2500 });
    expect(await count()).toBe(2500);
  });
});
