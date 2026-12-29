import { Logger } from '@nestjs/common';
import { InitialLoadService } from '#src/sync/initial-load.service.js';
import { PlaceStoreService } from '#src/sync/place-store.service.js';
import { TourApiLimitError } from '#src/tour-api/tour-api.error.js';
import type { TourFestival, TourPlace } from '#src/tour-api/tour-api.schema.js';
import type { TourApiService } from '#src/tour-api/tour-api.service.js';
import { db, resetDb } from './test-db.js';

const TODAY = '2026-12-24';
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

const OPEN_FESTIVAL = place(1, { type: 'FESTIVAL' });
const ENDED_FESTIVAL = place(2, { type: 'FESTIVAL' });

const listPlaces = vi.fn<TourApiService['listPlaces']>();
const listFestivals = vi.fn<TourApiService['listFestivals']>();
const service = new InitialLoadService(
  { listPlaces, listFestivals } as unknown as TourApiService,
  new PlaceStoreService(),
);

function serve(
  places: TourPlace[],
  totalCount = places.length,
  namesWithoutId: string[] = [],
) {
  listPlaces.mockImplementation(({ pageNo, numOfRows }) =>
    Promise.resolve({
      items: places.slice((pageNo - 1) * numOfRows, pageNo * numOfRows),
      namesWithoutId,
      totalCount,
    }),
  );
  const festivals: TourFestival[] = [
    { ...OPEN_FESTIVAL, startDate: '2026-12-20', endDate: '2026-12-31' },
  ];
  listFestivals.mockResolvedValue({
    items: festivals,
    namesWithoutId: [],
    totalCount: 1,
  });
}

const runs = () => SyncRun.orderBy((run) => run.id.asc()).all();

describe('전국 장소 저장', () => {
  beforeAll(() => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });
  beforeEach(resetDb);
  afterAll(() => db.close());

  test('여러 쪽을 모두 받아, 끝난 축제만 빼고 저장한다', async () => {
    const attractions = Array.from({ length: 3500 }, (_, i) => place(i + 10));
    serve([OPEN_FESTIVAL, ENDED_FESTIVAL, ...attractions]);

    expect(await service.loadPlaces(TODAY)).toEqual({
      created: 3501,
      updated: 0,
      unchanged: 0,
      skipped: 1,
      totalCount: 3502,
      namesWithoutId: [],
    });
    expect(listPlaces).toHaveBeenCalledTimes(2);
    expect(await Place.all()).toHaveLength(3501);
    expect(await Place.first({ id: 1 })).toMatchObject({
      startDate: '2026-12-20',
      endDate: '2026-12-31',
    });
    expect(await runs()).toMatchObject([
      {
        kind: 'INITIAL',
        status: 'SUCCEEDED',
        syncedDate: TODAY,
        savedCount: 3501,
        finishedAt: expect.any(Date),
      },
    ]);
  });

  test('다시 실행해도 늘지 않고, 기준 날짜는 처음 저장한 날로 남는다', async () => {
    serve([OPEN_FESTIVAL, ENDED_FESTIVAL, place(10)]);
    await service.loadPlaces(TODAY);

    expect(await service.loadPlaces('2026-12-26')).toMatchObject({
      created: 0,
      updated: 0,
      unchanged: 2,
      skipped: 1,
    });
    expect(await Place.all()).toHaveLength(2);
    expect((await runs()).map((run) => run.syncedDate)).toEqual([TODAY, TODAY]);
  });

  test('한도에 닿으면 받은 것까지 저장하고 실패로 남긴다', async () => {
    serve([place(10)], 3001);
    listPlaces.mockImplementationOnce(() =>
      Promise.resolve({
        items: [place(10)],
        namesWithoutId: [],
        totalCount: 3001,
      }),
    );
    listPlaces.mockImplementationOnce(() =>
      Promise.reject(new TourApiLimitError('areaBasedSyncList2')),
    );

    await expect(service.loadPlaces(TODAY)).rejects.toBeInstanceOf(
      TourApiLimitError,
    );
    expect(await Place.all()).toHaveLength(2);
    expect(await runs()).toMatchObject([
      { status: 'FAILED', errorMessage: expect.stringContaining('한도') },
    ]);
  });

  test('번호가 없는 장소는 이름을 알려 주고 건너뛴다', async () => {
    serve([place(10)], 2, ['번호 없는 장소']);
    expect(await service.loadPlaces(TODAY)).toMatchObject({
      // 장소 1곳과 축제 1건
      created: 2,
      namesWithoutId: ['번호 없는 장소'],
    });
    expect(await runs()).toMatchObject([{ status: 'SUCCEEDED' }]);
  });

  test('알려 준 수보다 적게 받으면 실패로 남긴다', async () => {
    serve([place(10), place(10)]);
    await expect(service.loadPlaces(TODAY)).rejects.toThrow('1곳만');
    expect(await runs()).toMatchObject([{ status: 'FAILED' }]);
  });
});
