import { Logger } from '@nestjs/common';
import { DailySyncService } from '#src/sync/daily-sync.service.js';
import type { DetailLoadService } from '#src/sync/detail-load.service.js';
import { PlaceStoreService } from '#src/sync/place-store.service.js';
import type { TranslationLoadService } from '#src/sync/translation-load.service.js';
import { TourApiLimitError } from '#src/tour-api/tour-api.error.js';
import type { TourFestival, TourPlace } from '#src/tour-api/tour-api.schema.js';
import type { TourApiService } from '#src/tour-api/tour-api.service.js';
import { db, resetDb } from './test-db.js';

const { Place, SyncRun } = db.orm.public;

function place(id: number, change: Partial<TourPlace> = {}): TourPlace {
  return {
    id,
    type: 'ATTRACTION',
    name: `장소 ${id}`,
    address: null,
    latitude: null,
    longitude: null,
    regionCode: '11',
    sigunguCode: null,
    category1: null,
    category2: null,
    category3: null,
    imageUrl: null,
    imageCopyright: null,
    modifiedAt: new Date('2026-12-01T00:00:00Z'),
    isHidden: false,
    ...change,
  };
}

const listPlaces = vi.fn<TourApiService['listPlaces']>();
const listFestivals = vi.fn<TourApiService['listFestivals']>();
const loadDetails = vi.fn<DetailLoadService['loadDetails']>();
const translateItems = vi.fn<TranslationLoadService['translateItems']>();
const translatePlaces = vi.fn<TranslationLoadService['translatePlaces']>();
const service = new DailySyncService(
  { listPlaces, listFestivals } as unknown as TourApiService,
  new PlaceStoreService(),
  { loadDetails } as unknown as DetailLoadService,
  { translateItems, translatePlaces } as unknown as TranslationLoadService,
);

// 날짜마다 그날 바뀐 장소를 돌려준다.
function serve(
  changes: Record<string, TourPlace[]>,
  festivals: TourFestival[] = [],
) {
  listPlaces.mockImplementation(({ pageNo, numOfRows, modifiedDate }) => {
    const places = changes[modifiedDate ?? ''] ?? [];
    return Promise.resolve({
      items: places.slice((pageNo - 1) * numOfRows, pageNo * numOfRows),
      namesWithoutId: [],
      totalCount: places.length,
    });
  });
  listFestivals.mockResolvedValue({
    items: festivals,
    namesWithoutId: [],
    totalCount: festivals.length,
  });
}

const addRun = (syncedDate: string, status: 'SUCCEEDED' | 'FAILED') =>
  SyncRun.create({ kind: 'INITIAL', status, syncedDate });
const lastRun = () => SyncRun.orderBy((run) => run.id.desc()).first();
const requestedDates = () =>
  listPlaces.mock.calls.map(([{ modifiedDate }]) => modifiedDate);

const DETAILS = { targetCount: 0, saved: 0, failed: 0, stopReason: null };
const TRANSLATED = {
  targetCount: 0,
  translated: 0,
  failed: 0,
  excluded: 0,
  stopReason: null,
};

describe('매일 갱신', () => {
  beforeEach(async () => {
    await resetDb();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    listPlaces.mockReset();
    loadDetails.mockReset().mockResolvedValue(DETAILS);
    translateItems.mockReset().mockResolvedValue(TRANSLATED);
    translatePlaces.mockReset().mockResolvedValue(TRANSLATED);
    serve({});
  });
  afterAll(() => db.close());

  test('며칠을 건너뛰면 성공한 날짜부터 오늘까지 하루씩 받는다', async () => {
    await addRun('2026-12-29', 'SUCCEEDED');
    await addRun('2026-12-31', 'FAILED');
    serve({
      '2026-12-29': [place(1)],
      '2026-12-30': [place(2), place(3)],
      '2027-01-01': [place(2, { name: '새 이름' })],
    });

    expect(await service.sync('2027-01-01')).toMatchObject({ saved: 4 });
    expect(requestedDates()).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
    expect(await Place.all()).toHaveLength(3);
    expect((await Place.first({ id: 2 }))?.nameKo).toBe('새 이름');
    expect(await lastRun()).toMatchObject({
      kind: 'DAILY',
      status: 'SUCCEEDED',
      syncedDate: '2027-01-01',
      savedCount: 4,
      finishedAt: expect.any(Date),
      errorMessage: null,
    });

    // 다음에는 오늘부터 받는다.
    listPlaces.mockClear();
    expect(await service.sync('2027-01-01')).toMatchObject({ saved: 0 });
    expect(requestedDates()).toEqual(['2027-01-01']);
  });

  test('하루에 바뀐 장소가 많으면 여러 쪽을 받는다', async () => {
    await addRun('2026-12-25', 'SUCCEEDED');
    serve({
      '2026-12-25': Array.from({ length: 3_500 }, (_, index) =>
        place(index + 1),
      ),
    });
    expect(await service.sync('2026-12-25')).toMatchObject({ saved: 3_500 });
    expect(listPlaces).toHaveBeenCalledTimes(2);
  });

  test('숨김 처리된 장소는 지우지 않고 숨기며, 새 축제와 바뀐 기간을 저장한다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    const festival = place(2, { type: 'FESTIVAL' });
    serve({ '2026-12-24': [place(1)] }, [
      { ...festival, startDate: '2026-12-20', endDate: '2026-12-31' },
    ]);
    await service.sync('2026-12-24');

    const next = place(3, { type: 'FESTIVAL' });
    serve({ '2026-12-25': [place(1, { isHidden: true }), next] }, [
      { ...festival, startDate: '2026-12-20', endDate: '2027-01-10' },
      { ...next, startDate: '2027-01-01', endDate: '2027-01-02' },
    ]);
    await service.sync('2026-12-25');
    expect((await Place.first({ id: 1 }))?.isHidden).toBe(true);
    expect((await Place.first({ id: 2 }))?.endDate).toBe('2027-01-10');
    expect((await Place.first({ id: 3 }))?.startDate).toBe('2027-01-01');
  });

  test('장소를 저장한 뒤 상세 정보를 받고 번역하며, 건수를 남긴다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    serve({ '2026-12-24': [place(1)] });
    const order: string[] = [];
    loadDetails.mockImplementation(async () => {
      order.push(`상세 정보, 장소 ${(await Place.all()).length}곳`);
      return { ...DETAILS, saved: 5, failed: 1 };
    });
    translateItems.mockImplementation(() => {
      order.push('아이템');
      return Promise.resolve({ ...TRANSLATED, translated: 4, failed: 2 });
    });
    translatePlaces.mockImplementation(() => {
      order.push('나머지');
      return Promise.resolve({ ...TRANSLATED, translated: 30, failed: 3 });
    });

    expect(await service.sync('2026-12-24')).toEqual({
      saved: 1,
      details: 5,
      translated: 34,
      failed: 6,
      stopReasons: [],
    });
    expect(order).toEqual(['상세 정보, 장소 1곳', '아이템', '나머지']);
    expect(await lastRun()).toMatchObject({
      savedCount: 1,
      translatedCount: 34,
      failedCount: 6,
    });
  });

  test('이미 실행 중이면 두 번째 실행은 아무것도 바꾸지 않고 끝난다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    serve({ '2026-12-24': [place(1)] });
    let release = () => {};
    const started = new Promise<void>((resolve) => {
      loadDetails.mockImplementationOnce(async () => {
        resolve();
        await new Promise<void>((done) => (release = done));
        return DETAILS;
      });
    });

    const first = service.sync('2026-12-24');
    await started;
    const calls = listPlaces.mock.calls.length;
    expect(await service.sync('2026-12-24')).toBeNull();
    expect(listPlaces).toHaveBeenCalledTimes(calls);
    expect(await SyncRun.all()).toHaveLength(2);

    release();
    expect(await first).toMatchObject({ saved: 1 });
    // 끝나면 다시 실행할 수 있다.
    expect(await service.sync('2026-12-24')).not.toBeNull();
  });

  test('상세 정보가 한도에 닿아도 번역은 하고, 성공과 이유를 남긴다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    loadDetails.mockResolvedValue({ ...DETAILS, stopReason: 'TourAPI 한도' });
    translateItems.mockResolvedValue({
      ...TRANSLATED,
      translated: 3,
      stopReason: 'Gemini 한도',
    });
    expect(await service.sync('2026-12-25')).toMatchObject({
      translated: 3,
      stopReasons: ['TourAPI 한도', 'Gemini 한도'],
    });
    expect(await lastRun()).toMatchObject({
      status: 'SUCCEEDED',
      syncedDate: '2026-12-25',
      errorMessage: 'TourAPI 한도 Gemini 한도',
    });
  });

  test('바뀐 장소를 받다가 멈추면 실패로 남기고, 다음에 같은 날짜부터 받는다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    serve({ '2026-12-24': [place(1)] });
    listPlaces.mockResolvedValueOnce({
      items: [place(1)],
      namesWithoutId: [],
      totalCount: 1,
    });
    listPlaces.mockRejectedValueOnce(
      new TourApiLimitError('areaBasedSyncList2'),
    );
    await expect(service.sync('2026-12-25')).rejects.toThrow('한도');
    expect(loadDetails).not.toHaveBeenCalled();
    // 받은 것은 남는다.
    expect(await Place.all()).toHaveLength(1);
    expect(await lastRun()).toMatchObject({
      status: 'FAILED',
      errorMessage: expect.stringContaining('한도'),
    });

    listPlaces.mockClear();
    await service.sync('2026-12-25');
    expect(requestedDates()).toEqual(['2026-12-24', '2026-12-25']);
  });

  test('지난 날짜의 장소를 다 받지 못하면 실패하고, 오늘 것은 넘어간다', async () => {
    await addRun('2026-12-24', 'SUCCEEDED');
    const missing = { items: [place(1)], namesWithoutId: [], totalCount: 2 };
    listPlaces.mockResolvedValueOnce(missing);
    await expect(service.sync('2026-12-25')).rejects.toThrow('1곳만');

    listPlaces.mockResolvedValueOnce(missing);
    expect(await service.sync('2026-12-24')).not.toBeNull();
  });

  test('전국 장소를 저장한 적이 없으면 실행하지 않는다', async () => {
    await expect(service.sync('2026-12-25')).rejects.toThrow('전국 장소');
    expect(await SyncRun.all()).toHaveLength(0);
  });
});
