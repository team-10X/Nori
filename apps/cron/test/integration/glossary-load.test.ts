import { Logger } from '@nestjs/common';
import { GlossaryLoadService } from '#src/sync/glossary-load.service.js';
import type { TourApiService } from '#src/tour-api/tour-api.service.js';
import { db, resetDb } from './test-db.js';

const tourApi = {
  listEnglishPlaces: vi.fn<TourApiService['listEnglishPlaces']>(),
  getEnglishDescription: vi.fn<TourApiService['getEnglishDescription']>(),
};
const service = new GlossaryLoadService(tourApi as unknown as TourApiService);

const english = (id: number, title: string) => ({
  id,
  type: 'ATTRACTION' as const,
  title,
  address: null,
  latitude: 37.5,
  longitude: 127,
  regionCode: '11',
  modifiedAt: new Date('2026-01-01'),
});

describe('번역 사전 받기', () => {
  beforeEach(async () => {
    await resetDb();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });
  afterAll(() => db.close());

  test('영문 목록을 끝까지 받아 저장된 장소와 짝을 맞춘다', async () => {
    await db.orm.public.Place.create({
      id: 1,
      type: 'ATTRACTION',
      nameKo: '경복궁',
      latitude: 37.5,
      longitude: 127,
      regionCode: '11',
      sourceHash: 'hash',
      sourceModifiedAt: new Date('2026-01-01'),
    });
    tourApi.listEnglishPlaces
      .mockResolvedValueOnce({
        items: [english(900, 'Somewhere (어딘가)')],
        totalCount: 3_001,
      })
      .mockResolvedValueOnce({
        items: [english(901, 'Gyeongbokgung Palace (경복궁)')],
        totalCount: 3_001,
      });

    const glossary = await service.load();
    expect(
      tourApi.listEnglishPlaces.mock.calls.map(([page]) => page.pageNo),
    ).toEqual([1, 2]);
    expect(glossary.findOfficialName(1)).toBe('Gyeongbokgung Palace');

    // 설명은 영문 서비스의 번호로 받고, 짝이 없으면 부르지 않는다.
    tourApi.getEnglishDescription.mockResolvedValue('A palace.');
    expect(await service.loadDescription(1, glossary)).toBe('A palace.');
    expect(await service.loadDescription(2, glossary)).toBeNull();
    expect(tourApi.getEnglishDescription.mock.calls).toEqual([[901]]);
  });
});
