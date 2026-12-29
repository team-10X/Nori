import { db, resetDb } from './test-db.js';

const UNIQUE_VIOLATION = { sqlState: '23505' };
const FOREIGN_KEY_VIOLATION = { sqlState: '23503' };
const CHECK_VIOLATION = { sqlState: '23514' };

const { Place, PlaceTranslation, PlaceImage, SyncRun } = db.orm.public;

const place = {
  id: 126508,
  type: 'ATTRACTION' as const,
  nameKo: '경복궁',
  sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
  sourceHash: 'a1b2',
};
const translation = {
  placeId: place.id,
  language: 'en',
  name: 'Gyeongbokgung Palace',
  sourceHash: 'a1b2',
};
const image = {
  placeId: place.id,
  url: 'https://example.com/1.jpg',
  sortOrder: 0,
};

describe('장소 테이블', () => {
  beforeEach(resetDb);
  afterAll(() => db.close());

  test('한글 원문과 영어 번역, 사진을 함께 저장하고 읽는다', async () => {
    await Place.create({
      ...place,
      visitInfoKo: { closedDays: '매주 화요일' },
      latitude: 37.5788,
      longitude: 126.977,
    });
    await PlaceTranslation.create({
      ...translation,
      visitInfo: { closedDays: 'Every Tuesday' },
    });
    await PlaceImage.create({ ...image, copyright: 'Type1' });

    const saved = await Place.include('translations')
      .include('images')
      .first({ id: place.id });

    expect(saved).toMatchObject({
      nameKo: '경복궁',
      visitInfoKo: { closedDays: '매주 화요일' },
      latitude: 37.5788,
      isHidden: false,
      translationFailures: 0,
      addressKo: null,
      translations: [
        {
          name: 'Gyeongbokgung Palace',
          visitInfo: { closedDays: 'Every Tuesday' },
        },
      ],
      images: [{ copyright: 'Type1', sortOrder: 0 }],
    });
  });

  test('축제 기간은 날짜 그대로 저장한다', async () => {
    await Place.create({
      ...place,
      type: 'FESTIVAL',
      startDate: '2026-12-24',
      endDate: '2027-01-03',
    });

    expect(await Place.first({ id: place.id })).toMatchObject({
      startDate: '2026-12-24',
      endDate: '2027-01-03',
    });
  });

  test('같은 콘텐츠 ID의 장소를 두 번 저장하지 못한다', async () => {
    await Place.create(place);
    await expect(Place.create(place)).rejects.toMatchObject(UNIQUE_VIOLATION);
  });

  test('같은 장소와 언어의 번역을 두 번 저장하지 못한다', async () => {
    await Place.create(place);
    await PlaceTranslation.create(translation);

    await expect(PlaceTranslation.create(translation)).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
    await PlaceTranslation.create({ ...translation, language: 'ja' });
  });

  test('한 장소의 사진 순서가 겹치지 못한다', async () => {
    await Place.create(place);
    await PlaceImage.create(image);
    await expect(PlaceImage.create(image)).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
  });

  test('없는 장소의 번역은 저장하지 못한다', async () => {
    await expect(PlaceTranslation.create(translation)).rejects.toMatchObject(
      FOREIGN_KEY_VIOLATION,
    );
  });

  test('정해지지 않은 종류는 저장하지 못한다', async () => {
    await expect(
      Place.create({ ...place, type: 'UNKNOWN' as 'FESTIVAL' }),
    ).rejects.toMatchObject(CHECK_VIOLATION);
  });

  test('장소를 지우면 번역과 사진도 지워진다', async () => {
    await Place.create(place);
    await PlaceTranslation.create(translation);
    await PlaceImage.create(image);

    await Place.where({ id: place.id }).delete();

    expect(await PlaceTranslation.first({ placeId: place.id })).toBeNull();
    expect(await PlaceImage.first({ placeId: place.id })).toBeNull();
  });

  test('갱신 기록은 건수가 0인 채로 시작한다', async () => {
    const run = await SyncRun.create({
      kind: 'INITIAL',
      status: 'RUNNING',
      syncedDate: '2026-12-24',
    });
    expect(run).toMatchObject({
      syncedDate: '2026-12-24',
      savedCount: 0,
      translatedCount: 0,
      failedCount: 0,
      finishedAt: null,
    });
  });
});
