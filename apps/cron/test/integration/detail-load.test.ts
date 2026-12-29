import { Logger } from '@nestjs/common';
import { DetailLoadService } from '#src/sync/detail-load.service.js';
import {
  TourApiError,
  TourApiLimitError,
} from '#src/tour-api/tour-api.error.js';
import type { TourApiService } from '#src/tour-api/tour-api.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceImage } = db.orm.public;
const MODIFIED_AT = new Date('2026-12-01T00:00:00Z');

const tourApi = {
  getCommon: vi.fn<TourApiService['getCommon']>(),
  getFestivalIntro: vi.fn<TourApiService['getFestivalIntro']>(),
  getAttractionIntro: vi.fn<TourApiService['getAttractionIntro']>(),
  listAttractionInfo: vi.fn<TourApiService['listAttractionInfo']>(),
  listImages: vi.fn<TourApiService['listImages']>(),
};
const service = new DetailLoadService(tourApi as unknown as TourApiService);

function createItem(
  id: number,
  change: Partial<Parameters<typeof Place.create>[0]> = {},
) {
  return Place.create({
    id,
    type: 'ATTRACTION',
    nameKo: `장소 ${id}`,
    regionCode: '11',
    sourceModifiedAt: MODIFIED_AT,
    sourceHash: 'before',
    ...change,
  });
}

const find = async (id: number) => (await Place.first({ id }))!;
const requestedIds = () => tourApi.getCommon.mock.calls.map(([id]) => id);

describe('상세 정보 저장', () => {
  beforeAll(() => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });
  beforeEach(async () => {
    await resetDb();
    tourApi.getCommon.mockReset().mockResolvedValue({
      description: '설명',
      homepageUrl: 'https://example.com',
      contact: '02-1',
    });
    tourApi.getFestivalIntro
      .mockReset()
      .mockResolvedValue({ venue: '광장', hours: '10:00', fee: '무료' });
    tourApi.getAttractionIntro.mockReset().mockResolvedValue({
      hours: '09:00',
      closedDays: '화요일',
      parking: '가능',
      contact: '02-2',
    });
    tourApi.listAttractionInfo.mockReset().mockResolvedValue([
      { name: '화장실', text: '있음' },
      { name: '입 장 료', text: '3,000원' },
    ]);
    tourApi.listImages.mockReset().mockResolvedValue([
      { url: 'https://example.com/1.jpg', copyright: 'Type1' },
      { url: 'https://example.com/2.jpg', copyright: null },
    ]);
  });
  afterAll(() => db.close());

  test('관광지의 설명, 방문 정보, 사진을 저장한다', async () => {
    await createItem(1);
    expect(await service.loadDetails()).toEqual({
      targetCount: 1,
      saved: 1,
      failed: 0,
      stopReason: null,
    });

    const saved = await find(1);
    expect(saved).toMatchObject({
      descriptionKo: '설명',
      homepageUrl: 'https://example.com',
      visitInfoKo: {
        hours: '09:00',
        closedDays: '화요일',
        fee: '3,000원',
        parking: '가능',
        contact: '02-2',
      },
      detailModifiedAt: MODIFIED_AT,
    });
    expect(saved.sourceHash).not.toBe('before');
    expect(
      await PlaceImage.orderBy((image) => image.sortOrder.asc()).all(),
    ).toMatchObject([
      { url: 'https://example.com/1.jpg', copyright: 'Type1', sortOrder: 0 },
      { url: 'https://example.com/2.jpg', copyright: null, sortOrder: 1 },
    ]);
  });

  test('축제는 요금을 소개정보에서, 문의처를 공통정보에서 받는다', async () => {
    await createItem(1, { type: 'FESTIVAL' });
    await service.loadDetails();
    expect((await find(1)).visitInfoKo).toEqual({
      venue: '광장',
      hours: '10:00',
      fee: '무료',
      contact: '02-1',
    });
    expect(tourApi.listAttractionInfo).not.toHaveBeenCalled();
  });

  test('비어 있는 항목은 빈 채로 저장하고 실패로 세지 않는다', async () => {
    await createItem(1);
    await createItem(2);
    tourApi.getCommon.mockResolvedValue(null);
    tourApi.getAttractionIntro
      .mockResolvedValueOnce({
        hours: '09:00',
        closedDays: null,
        parking: null,
        contact: null,
      })
      .mockResolvedValueOnce(null);
    tourApi.listAttractionInfo.mockResolvedValue([]);
    tourApi.listImages.mockResolvedValue([]);

    expect(await service.loadDetails()).toMatchObject({ saved: 2, failed: 0 });
    const rows = [await find(1), await find(2)];
    expect(rows.map(({ visitInfoKo }) => visitInfoKo)).toEqual(
      expect.arrayContaining([{ hours: '09:00' }, null]),
    );
    expect(rows[0]).toMatchObject({
      descriptionKo: null,
      homepageUrl: null,
      detailModifiedAt: MODIFIED_AT,
    });
  });

  test('축제, 서울·부산·제주, 나머지(최근 수정순) 순서로 받는다', async () => {
    await createItem(1, { regionCode: '51' });
    await createItem(2, {
      regionCode: '51',
      sourceModifiedAt: new Date('2026-12-05T00:00:00Z'),
    });
    await createItem(3, { regionCode: '50' });
    await createItem(4, { type: 'FESTIVAL', regionCode: '51' });
    await createItem(5, { type: 'RESTAURANT' });
    await createItem(6, { isHidden: true });

    await service.loadDetails();
    expect(requestedIds()).toEqual([4, 3, 2, 1]);
  });

  test('다시 실행하면 이미 받은 것은 부르지 않고, 수정일이 바뀐 것만 받는다', async () => {
    await createItem(1);
    await createItem(2);
    await service.loadDetails();
    const { sourceHash } = await find(1);
    tourApi.getCommon.mockClear();

    expect(await service.loadDetails()).toMatchObject({ targetCount: 0 });
    expect(requestedIds()).toEqual([]);

    const sourceModifiedAt = new Date('2026-12-10T00:00:00Z');
    await Place.where({ id: 1 }).update({
      sourceModifiedAt,
      translationFailures: 2,
    });
    tourApi.listImages.mockResolvedValue([
      { url: 'https://example.com/new.jpg', copyright: null },
    ]);
    await service.loadDetails();

    expect(requestedIds()).toEqual([1]);
    // 글은 그대로이므로 다시 번역할 대상이 아니다.
    expect(await find(1)).toMatchObject({
      detailModifiedAt: sourceModifiedAt,
      sourceHash,
      translationFailures: 2,
    });
    expect(await PlaceImage.where({ placeId: 1 }).all()).toMatchObject([
      { url: 'https://example.com/new.jpg', sortOrder: 0 },
    ]);
  });

  test('설명이 바뀌면 다시 번역할 대상이 된다', async () => {
    await createItem(1);
    await service.loadDetails();
    const { sourceHash } = await find(1);
    await Place.where({ id: 1 }).update({
      sourceModifiedAt: new Date('2026-12-10T00:00:00Z'),
      translationFailures: 2,
    });
    tourApi.getCommon.mockResolvedValue({
      description: '새 설명',
      homepageUrl: null,
      contact: null,
    });
    await service.loadDetails();
    const saved = await find(1);
    expect(saved.sourceHash).not.toBe(sourceHash);
    expect(saved.translationFailures).toBe(0);
  });

  test('한 곳이 실패해도 나머지를 저장하고, 다음에는 실패한 곳만 받는다', async () => {
    for (const id of [1, 2, 3]) await createItem(id);
    tourApi.listImages.mockImplementation((id) =>
      id === 2
        ? Promise.reject(new TourApiError('detailImage2', 'HTTP 500'))
        : Promise.resolve([]),
    );
    expect(await service.loadDetails()).toMatchObject({ saved: 2, failed: 1 });
    expect(await find(2)).toMatchObject({
      descriptionKo: null,
      detailModifiedAt: null,
    });

    tourApi.listImages.mockResolvedValue([]);
    tourApi.getCommon.mockClear();
    await service.loadDetails();
    expect(requestedIds()).toEqual([2]);
  });

  test('한도에 닿으면 바로 멈추고, 다음에 남은 것부터 이어서 받는다', async () => {
    for (const id of [1, 2, 3]) await createItem(id);
    tourApi.getAttractionIntro.mockImplementationOnce(() =>
      Promise.resolve(null),
    );
    tourApi.getAttractionIntro.mockImplementationOnce(() =>
      Promise.reject(new TourApiLimitError('detailIntro2')),
    );

    expect(await service.loadDetails()).toEqual({
      targetCount: 3,
      saved: 1,
      failed: 0,
      stopReason: expect.stringContaining('한도'),
    });
    expect(tourApi.getCommon).toHaveBeenCalledTimes(2);
    expect(await service.loadDetails()).toMatchObject({
      targetCount: 2,
      saved: 2,
    });
  });

  test('10번 잇달아 실패하면 멈춘다', async () => {
    for (let id = 1; id <= 12; id += 1) await createItem(id);
    tourApi.getCommon.mockRejectedValue(
      new TourApiError('detailCommon2', 'HTTP 500'),
    );
    expect(await service.loadDetails()).toMatchObject({
      saved: 0,
      failed: 10,
      stopReason: expect.any(String),
    });
  });

  test('번호를 넣으면 그 아이템만 받는다', async () => {
    for (const id of [1, 2, 3]) await createItem(id);
    expect(await service.loadDetails([3])).toMatchObject({ saved: 1 });
    expect(requestedIds()).toEqual([3]);
  });
});
