import { Logger } from '@nestjs/common';
import { hashSource } from '#src/sync/source-hash.js';
import type { GlossaryLoadService } from '#src/sync/glossary-load.service.js';
import { TranslationLoadService } from '#src/sync/translation-load.service.js';
import {
  TourApiError,
  TourApiLimitError,
} from '#src/tour-api/tour-api.error.js';
import { Glossary } from '#src/translation/glossary.js';
import {
  TranslationError,
  TranslationLimitError,
} from '#src/translation/translation.error.js';
import {
  ITEM_BATCH_SIZE,
  type PlaceSource,
  type Translation,
  type TranslationService,
} from '#src/translation/translation.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation } = db.orm.public;
const MODIFIED_AT = new Date('2026-12-01T00:00:00Z');

const gemini = {
  translateItems: vi.fn<TranslationService['translateItems']>(),
  translatePlaces: vi.fn<TranslationService['translatePlaces']>(),
};
const glossary = new Glossary([], []);
const glossaryLoad = {
  load: vi.fn<GlossaryLoadService['load']>(),
  loadDescription: vi.fn<GlossaryLoadService['loadDescription']>(),
};
const waits: number[] = [];
class TestService extends TranslationLoadService {
  protected override wait(ms: number) {
    waits.push(ms);
    return Promise.resolve();
  }
}
const service = new TestService(
  gemini as unknown as TranslationService,
  glossaryLoad as unknown as GlossaryLoadService,
);

const english = (id: number): Translation => ({
  name: `Place ${id}`,
  address: `Address ${id}`,
  description: null,
  visitInfo: null,
});
// 넣은 번호를 빼고 모두 번역한다.
const translateExcept =
  (...failedIds: number[]) =>
  (sources: readonly PlaceSource[]) =>
    Promise.resolve(
      new Map(
        sources
          .filter(({ id }) => !failedIds.includes(id))
          .map(({ id }) => [id, english(id)]),
      ),
    );

type Columns = Parameters<typeof Place.createAndCount>[0][number];

function columns(id: number, change: Partial<Columns> = {}): Columns {
  const values = {
    nameKo: `장소 ${id}`,
    addressKo: `주소 ${id}`,
    descriptionKo: null,
    visitInfoKo: null,
    ...change,
  };
  return {
    id,
    type: 'RESTAURANT',
    sourceModifiedAt: MODIFIED_AT,
    ...values,
    sourceHash: hashSource(values),
  };
}
const createPlace = (id: number, change?: Partial<Columns>) =>
  Place.create(columns(id, change));
const createItem = (id: number, change?: Partial<Columns>) =>
  createPlace(id, {
    type: 'ATTRACTION',
    detailModifiedAt: MODIFIED_AT,
    ...change,
  });
const createPlaces = (count: number) =>
  Place.createAndCount(
    Array.from({ length: count }, (_, index) => columns(index + 1)),
  );

const find = async (id: number) => (await Place.first({ id }))!;
const findTranslation = (placeId: number) =>
  PlaceTranslation.first({ placeId });
const sentIds = (mock: {
  mock: { calls: [readonly PlaceSource[], ...unknown[]][] };
}) =>
  mock.mock.calls.map(([sources]) =>
    sources.map(({ id }) => id).toSorted((a, b) => a - b),
  );

async function changeName(id: number, nameKo: string) {
  const sourceHash = hashSource({ ...(await find(id)), nameKo });
  await Place.where({ id }).update({
    nameKo,
    sourceHash,
    translationFailures: 0,
  });
}

describe('번역 저장', () => {
  const warn = vi.spyOn(Logger.prototype, 'warn');
  beforeEach(async () => {
    await resetDb();
    waits.length = 0;
    warn.mockReset().mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    glossaryLoad.load.mockReset().mockResolvedValue(glossary);
    glossaryLoad.loadDescription.mockReset().mockResolvedValue(null);
    gemini.translatePlaces.mockReset().mockImplementation(translateExcept());
    gemini.translateItems.mockReset().mockImplementation(translateExcept());
  });
  afterAll(() => db.close());

  test('이름과 주소를 번역해 저장하고 한글 원문은 그대로 둔다', async () => {
    const { sourceHash } = await createPlace(1);
    expect(await service.translatePlaces()).toEqual({
      targetCount: 1,
      translated: 1,
      failed: 0,
      excluded: 0,
      stopReason: null,
    });
    expect(await findTranslation(1)).toMatchObject({
      language: 'en',
      name: 'Place 1',
      address: 'Address 1',
      sourceHash,
    });
    expect(await find(1)).toMatchObject({
      nameKo: '장소 1',
      addressKo: '주소 1',
    });
  });

  test('번역할 때 사전을 한 번 받아 함께 넘긴다', async () => {
    await createPlaces(120);
    await service.translatePlaces();
    expect(glossaryLoad.load).toHaveBeenCalledTimes(1);
    for (const [, sent] of gemini.translatePlaces.mock.calls) {
      expect(sent).toBe(glossary);
    }

    // 번역할 것이 없으면 사전도 받지 않는다.
    await service.translatePlaces();
    expect(glossaryLoad.load).toHaveBeenCalledTimes(1);
  });

  test('사전을 받지 못하면 번역하지 않고, 실패 횟수도 늘리지 않는다', async () => {
    await createPlace(1);
    glossaryLoad.load.mockRejectedValue(
      new TourApiLimitError('areaBasedSyncList2'),
    );
    const { targetCount, translated, failed, stopReason } =
      await service.translatePlaces();
    expect({ targetCount, translated, failed }).toEqual({
      targetCount: 1,
      translated: 0,
      failed: 0,
    });
    expect(stopReason).toContain('번역 사전');
    expect(gemini.translatePlaces).not.toHaveBeenCalled();
    expect((await find(1)).translationFailures).toBe(0);
  });

  test('아이템은 설명과 방문 정보를 함께 보내고 저장한다', async () => {
    const source = {
      descriptionKo: '설명',
      visitInfoKo: { hours: '09:00', fee: '무료' },
    };
    await createItem(1, source);
    const translation = {
      ...english(1),
      description: 'Description',
      visitInfo: { hours: '09:00', fee: 'Free' },
    };
    gemini.translateItems.mockResolvedValue(new Map([[1, translation]]));
    await service.translateItems();
    expect(gemini.translateItems.mock.calls[0][0][0]).toMatchObject(source);
    expect(await findTranslation(1)).toMatchObject(translation);
  });

  test('공식 영어 설명을 함께 넘기고, 다시 보낼 때는 또 받지 않는다', async () => {
    await createItem(1);
    await createItem(2);
    glossaryLoad.loadDescription.mockImplementation((id) =>
      Promise.resolve(id === 1 ? 'Official' : null),
    );
    gemini.translateItems.mockRejectedValueOnce(
      new TranslationError('HTTP 503', undefined, true),
    );
    expect(await service.translateItems()).toMatchObject({ translated: 2 });
    const sent = gemini.translateItems.mock.calls[1][0];
    expect(
      sent
        .toSorted((a, b) => a.id - b.id)
        .map(({ officialDescription }) => officialDescription),
    ).toEqual(['Official', null]);
    expect(glossaryLoad.loadDescription).toHaveBeenCalledTimes(2);
  });

  test('공식 설명을 받다가 한도에 닿으면 저장한 것을 두고 멈춘다', async () => {
    for (let id = 1; id <= ITEM_BATCH_SIZE * 2; id += 1) await createItem(id);
    let calls = 0;
    glossaryLoad.loadDescription.mockImplementation(() => {
      calls += 1;
      return calls <= ITEM_BATCH_SIZE
        ? Promise.resolve(null)
        : Promise.reject(new TourApiLimitError('detailCommon2'));
    });
    expect(await service.translateItems()).toMatchObject({
      translated: ITEM_BATCH_SIZE,
      failed: 0,
      stopReason: expect.stringContaining('한도'),
    });
    expect(gemini.translateItems).toHaveBeenCalledTimes(1);
    expect(await Place.where({ translationFailures: 0 }).all()).toHaveLength(
      ITEM_BATCH_SIZE * 2,
    );
  });

  test('공식 설명을 잠깐 받지 못하면 쉬었다가 다시 받는다', async () => {
    await createItem(1);
    glossaryLoad.loadDescription.mockRejectedValueOnce(
      new TourApiError('detailCommon2', 'HTTP 500'),
    );
    expect(await service.translateItems()).toMatchObject({
      translated: 1,
      stopReason: null,
    });
    expect(waits).toEqual([0, 60_000]);
  });

  test('아이템은 상세 정보를 받은 것만 정한 순서로, 나머지는 따로 번역한다', async () => {
    const later = new Date('2026-12-05T00:00:00Z');
    // 순서를 볼 수 있게 한 묶음만큼씩 만든다.
    for (let n = 0; n < ITEM_BATCH_SIZE; n += 1) {
      await createItem(10 + n, { regionCode: '51' });
      await createItem(20 + n, { regionCode: '26' });
      await createItem(30 + n, { type: 'FESTIVAL', regionCode: '51' });
    }
    await createItem(1, { detailModifiedAt: null });
    await createItem(2, { sourceModifiedAt: later });
    await createItem(3, { isHidden: true });
    await createPlace(4);
    await createPlace(5, { type: 'TRAVEL_COURSE' });
    await createPlace(6, { isHidden: true });

    await service.translateItems();
    expect(sentIds(gemini.translateItems).map(([first]) => first)).toEqual([
      30, 20, 10,
    ]);
    expect(sentIds(gemini.translateItems).flat()).toHaveLength(
      ITEM_BATCH_SIZE * 3,
    );
    expect(gemini.translatePlaces).not.toHaveBeenCalled();

    await service.translatePlaces();
    expect(sentIds(gemini.translatePlaces)).toEqual([[4, 5]]);
  });

  test('50곳씩 보내고 요청 사이에 5초를 쉰다', async () => {
    await createPlaces(120);
    expect(await service.translatePlaces()).toMatchObject({ translated: 120 });
    expect(sentIds(gemini.translatePlaces).map((ids) => ids.length)).toEqual([
      50, 50, 20,
    ]);
    expect(waits).toEqual([0, 5_000, 5_000]);
  });

  test('다시 실행하면 원문이 바뀐 장소만 번역하고, 그 전까지 이전 번역을 둔다', async () => {
    await createPlaces(3);
    await service.translatePlaces();
    gemini.translatePlaces.mockClear();
    expect(await service.translatePlaces()).toMatchObject({ targetCount: 0 });
    expect(gemini.translatePlaces).not.toHaveBeenCalled();

    // 사진이나 수정일만 바뀐 것은 다시 번역하지 않는다.
    await Place.where({ id: 1 }).update({
      imageUrl: 'https://example.com/1.jpg',
      sourceModifiedAt: new Date('2026-12-10T00:00:00Z'),
    });
    await changeName(2, '새 이름');
    gemini.translatePlaces.mockImplementationOnce(translateExcept(2));
    await service.translatePlaces();
    expect(sentIds(gemini.translatePlaces)).toEqual([[2]]);
    const before = (await findTranslation(2))!;
    expect(before.name).toBe('Place 2');

    gemini.translatePlaces.mockResolvedValueOnce(
      new Map([[2, { ...english(2), name: 'New name' }]]),
    );
    await service.translatePlaces();
    const after = (await findTranslation(2))!;
    expect(after).toMatchObject({
      id: before.id,
      name: 'New name',
      sourceHash: (await find(2)).sourceHash,
    });
    expect(after.updatedAt.getTime()).toBeGreaterThan(
      before.updatedAt.getTime(),
    );
  });

  test('일부가 실패하면 성공한 것은 저장하고, 다음에는 실패한 곳만 번역한다', async () => {
    await createPlaces(3);
    gemini.translatePlaces.mockImplementationOnce(translateExcept(2));
    expect(await service.translatePlaces()).toMatchObject({
      targetCount: 3,
      translated: 2,
      failed: 1,
    });
    expect(await findTranslation(2)).toBeNull();
    expect((await find(2)).translationFailures).toBe(1);
    expect((await find(1)).translationFailures).toBe(0);

    gemini.translatePlaces.mockClear();
    expect(await service.translatePlaces()).toMatchObject({ translated: 1 });
    expect(sentIds(gemini.translatePlaces)).toEqual([[2]]);
  });

  test('3번 실패하면 기록에 남기고 멈추며, 원문이 바뀌면 다시 번역한다', async () => {
    await createPlaces(2);
    gemini.translatePlaces.mockImplementation(translateExcept(2));
    for (let run = 1; run <= 3; run += 1) await service.translatePlaces();
    expect((await find(2)).translationFailures).toBe(3);
    expect(warn).toHaveBeenLastCalledWith(
      '2 장소 2 번역이 3번 실패해 더 시도하지 않습니다.',
    );

    gemini.translatePlaces.mockClear();
    expect(await service.translatePlaces()).toMatchObject({
      targetCount: 0,
      excluded: 1,
    });
    expect(gemini.translatePlaces).not.toHaveBeenCalled();

    await changeName(2, '새 이름');
    gemini.translatePlaces.mockImplementation(translateExcept());
    expect(await service.translatePlaces()).toMatchObject({
      translated: 1,
      excluded: 0,
    });
  });

  test('한 곳 때문에 답이 오지 않으면 나누어 보내 그곳만 실패로 센다', async () => {
    await createPlaces(8);
    gemini.translatePlaces.mockImplementation((sources) =>
      sources.some(({ id }) => id === 3)
        ? Promise.resolve(new Map())
        : translateExcept()(sources),
    );
    expect(await service.translatePlaces()).toMatchObject({
      translated: 7,
      failed: 1,
      stopReason: null,
    });
    expect((await find(3)).translationFailures).toBe(1);
    expect((await find(4)).translationFailures).toBe(0);
  });

  test('번역이 없는 답만 계속 오면 멈춘다', async () => {
    await createPlaces(60);
    gemini.translatePlaces.mockResolvedValue(new Map());
    const { stopReason } = await service.translatePlaces();
    expect(stopReason).toContain('10번');
    expect(gemini.translatePlaces).toHaveBeenCalledTimes(10);
  });

  test('하루 한도에 닿으면 바로 멈추고, 실패로 세지 않고 이어서 한다', async () => {
    await createPlaces(120);
    gemini.translatePlaces
      .mockImplementationOnce(translateExcept())
      .mockRejectedValueOnce(new TranslationLimitError());
    expect(await service.translatePlaces()).toEqual({
      targetCount: 120,
      translated: 50,
      failed: 0,
      excluded: 0,
      stopReason: expect.stringContaining('한도'),
    });
    expect(gemini.translatePlaces).toHaveBeenCalledTimes(2);
    expect(await Place.where({ translationFailures: 0 }).all()).toHaveLength(
      120,
    );
    expect(await service.translatePlaces()).toMatchObject({
      targetCount: 70,
      translated: 70,
    });
  });

  test('처리하는 중에 갑자기 멈춰도 저장한 것은 남고 이어서 한다', async () => {
    await createPlaces(120);
    gemini.translatePlaces
      .mockImplementationOnce(translateExcept())
      .mockRejectedValueOnce(new Error('갑자기 멈춤'));
    await expect(service.translatePlaces()).rejects.toThrow('갑자기 멈춤');
    expect(await service.translatePlaces()).toMatchObject({ targetCount: 70 });
  });

  test('잠깐의 오류는 1분 쉬고 그 묶음을 나중에 다시 보낸다', async () => {
    await createPlaces(120);
    gemini.translatePlaces.mockRejectedValueOnce(
      new TranslationError('HTTP 503', undefined, true),
    );
    expect(await service.translatePlaces()).toMatchObject({
      translated: 120,
      failed: 0,
      stopReason: null,
    });
    const sent = sentIds(gemini.translatePlaces);
    expect(sent).toHaveLength(4);
    expect(sent[3]).toEqual(sent[0]);
    expect(waits).toEqual([0, 60_000, 5_000, 5_000]);
  });

  test.each([
    ['잠깐의 오류가 3번 이어지면', true, 3],
    ['키가 틀린 것처럼 다시 해도 안 되는 오류면', false, 1],
  ])('%s 멈춘다', async (_name, isTemporary, calls) => {
    await createPlaces(1);
    gemini.translatePlaces.mockRejectedValue(
      new TranslationError('오류', undefined, isTemporary),
    );
    expect(await service.translatePlaces()).toMatchObject({
      translated: 0,
      failed: 0,
      stopReason: expect.stringContaining('오류'),
    });
    expect(gemini.translatePlaces).toHaveBeenCalledTimes(calls);
    expect((await find(1)).translationFailures).toBe(0);
  });

  test('번역하는 사이에 원문이 바뀌면 다음에 다시 번역한다', async () => {
    await createPlaces(2);
    gemini.translatePlaces.mockImplementationOnce(async (sources) => {
      await changeName(1, '새 이름 1');
      await changeName(2, '새 이름 2');
      return translateExcept(2)(sources);
    });
    await service.translatePlaces();
    // 옛 원문의 실패는 새 원문의 실패로 세지 않는다.
    expect((await find(2)).translationFailures).toBe(0);
    expect(await service.translatePlaces()).toMatchObject({ targetCount: 2 });
  });
});
