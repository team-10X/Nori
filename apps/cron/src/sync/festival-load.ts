import type { TourApiService } from '../tour-api/tour-api.service.js';
import type { PlaceStoreService, SaveResult } from './place-store.service.js';

const PAGE_SIZE = 3_000;

// 진행 중이거나 예정인 축제를 기간과 함께 모두 받아 저장한다.
export async function loadFestivals(
  tourApi: TourApiService,
  placeStore: PlaceStoreService,
  today: string,
): Promise<{ ids: Set<number>; saved: SaveResult }> {
  const ids = new Set<number>();
  const saved = { created: 0, updated: 0, unchanged: 0, skipped: 0 };
  for (let pageNo = 1; ; pageNo += 1) {
    const { items, totalCount } = await tourApi.listFestivals({
      pageNo,
      numOfRows: PAGE_SIZE,
      startDate: today,
    });
    addSaved(saved, await placeStore.save(items, today));
    for (const { id } of items) ids.add(id);
    if (pageNo * PAGE_SIZE >= totalCount) return { ids, saved };
  }
}

export function addSaved(total: SaveResult, saved: SaveResult) {
  total.created += saved.created;
  total.updated += saved.updated;
  total.unchanged += saved.unchanged;
  total.skipped += saved.skipped;
}
