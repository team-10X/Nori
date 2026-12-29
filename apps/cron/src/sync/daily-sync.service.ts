import { Inject, Injectable, Logger } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { TourApiService } from '../tour-api/tour-api.service.js';
import { DetailLoadService } from './detail-load.service.js';
import { addSaved, loadFestivals } from './festival-load.js';
import { datesBetween, koreanDate } from './korean-date.js';
import { findLastSyncedDate } from './last-synced-date.js';
import { PlaceStoreService } from './place-store.service.js';
import { withSyncLock } from './sync-lock.js';
import { TranslationLoadService } from './translation-load.service.js';

const PAGE_SIZE = 3_000;

export type DailySyncResult = {
  // 새로 저장하거나 고친 장소의 수
  saved: number;
  // 상세 정보를 받은 아이템의 수
  details: number;
  translated: number;
  // 상세 정보를 받지 못했거나 번역하지 못한 수
  failed: number;
  // 상세 정보나 번역이 남은 이유. 다음 갱신에서 이어서 한다.
  stopReasons: string[];
};

@Injectable()
export class DailySyncService {
  private readonly logger = new Logger(DailySyncService.name);

  constructor(
    @Inject(TourApiService) private readonly tourApi: TourApiService,
    @Inject(PlaceStoreService) private readonly placeStore: PlaceStoreService,
    @Inject(DetailLoadService) private readonly detailLoad: DetailLoadService,
    @Inject(TranslationLoadService)
    private readonly translationLoad: TranslationLoadService,
  ) {}

  // 마지막으로 성공한 날짜부터 바뀐 것을 받아 저장하고 번역한다.
  // 갱신이 이미 실행 중이면 아무것도 하지 않고 null을 돌려준다.
  sync(today = koreanDate()): Promise<DailySyncResult | null> {
    return withSyncLock(() => this.run(today));
  }

  private async run(today: string): Promise<DailySyncResult> {
    const lastDate = await findLastSyncedDate();
    if (!lastDate) {
      throw new Error('전국 장소를 먼저 저장해 주세요. (sync:places)');
    }

    const { SyncRun } = db.orm.public;
    const { id } = await SyncRun.create({
      kind: 'DAILY',
      status: 'RUNNING',
      syncedDate: today,
    });
    const result: DailySyncResult = {
      saved: 0,
      details: 0,
      translated: 0,
      failed: 0,
      stopReasons: [],
    };
    const finish = (status: 'SUCCEEDED' | 'FAILED', errorMessage?: string) =>
      SyncRun.where({ id }).update({
        status,
        finishedAt: new Date(),
        savedCount: result.saved,
        translatedCount: result.translated,
        failedCount: result.failed,
        errorMessage: errorMessage || null,
      });

    try {
      for (const date of datesBetween(lastDate, today)) {
        result.saved += await this.saveChanges(date, today);
      }
      // 장소 목록에는 축제 기간이 없으므로 따로 받는다.
      const { ids, saved } = await loadFestivals(
        this.tourApi,
        this.placeStore,
        today,
      );
      result.saved += saved.created + saved.updated;
      this.logger.log(`축제 ${ids.size}건을 확인했습니다.`);

      await this.loadDetailsAndTranslate(result);
      await finish('SUCCEEDED', result.stopReasons.join(' '));
      return result;
    } catch (error) {
      await finish(
        'FAILED',
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  }

  // 그날 하루에 바뀐 장소를 받는다. 숨김 처리된 장소도 들어 있다.
  private async saveChanges(date: string, today: string): Promise<number> {
    const total = { created: 0, updated: 0, unchanged: 0, skipped: 0 };
    const receivedIds = new Set<number>();
    let withoutIdCount = 0;
    for (let pageNo = 1; ; pageNo += 1) {
      const { items, namesWithoutId, totalCount } =
        await this.tourApi.listPlaces({
          pageNo,
          numOfRows: PAGE_SIZE,
          modifiedDate: date,
        });
      for (const { id } of items) receivedIds.add(id);
      withoutIdCount += namesWithoutId.length;
      addSaved(total, await this.placeStore.save(items, today));
      if (namesWithoutId.length > 0) {
        this.logger.warn(
          `번호가 없어 저장하지 않은 장소: ${namesWithoutId.join(', ')}`,
        );
      }
      if (pageNo * PAGE_SIZE < totalCount) continue;

      const receivedCount = receivedIds.size + withoutIdCount;
      // 받는 동안 목록이 바뀌면 빠지는 장소가 생길 수 있다. 오늘 것은 다음에 다시 받는다.
      if (receivedCount !== totalCount && date !== today) {
        throw new Error(
          `${date}에 바뀐 장소 ${totalCount}곳 가운데 ${receivedCount}곳만 받았습니다.`,
        );
      }
      this.logger.log(
        `${date}에 바뀐 장소 ${receivedCount}곳: 새로 저장 ${total.created}, 고침 ${total.updated}`,
      );
      return total.created + total.updated;
    }
  }

  // TourAPI 한도에 닿아도 Gemini 한도는 남아 있을 수 있어 번역은 계속한다.
  private async loadDetailsAndTranslate(result: DailySyncResult) {
    const details = await this.detailLoad.loadDetails();
    result.details = details.saved;
    result.failed += details.failed;
    if (details.stopReason) result.stopReasons.push(details.stopReason);

    for (const translate of [
      () => this.translationLoad.translateItems(),
      () => this.translationLoad.translatePlaces(),
    ]) {
      const { translated, failed, stopReason } = await translate();
      result.translated += translated;
      result.failed += failed;
      if (stopReason) result.stopReasons.push(stopReason);
    }
  }
}
