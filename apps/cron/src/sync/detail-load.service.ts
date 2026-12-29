import { Inject, Injectable, Logger } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { TourApiLimitError } from '../tour-api/tour-api.error.js';
import { TourApiService } from '../tour-api/tour-api.service.js';
import { sortByPriority } from './item-priority.js';
import { hashSource } from './source-hash.js';

// 잇달아 실패하면 TourAPI에 문제가 있는 것이므로 멈춘다.
const MAX_CONSECUTIVE_FAILURES = 10;
const PROGRESS_INTERVAL = 100;

export type LoadDetailsResult = {
  targetCount: number;
  saved: number;
  failed: number;
  // 다 끝내지 못하고 멈춘 이유
  stopReason: string | null;
};

type Item = {
  id: number;
  type: string;
  regionCode: string | null;
  sourceModifiedAt: Date;
  detailModifiedAt: Date | null;
};

@Injectable()
export class DetailLoadService {
  private readonly logger = new Logger(DetailLoadService.name);

  constructor(
    @Inject(TourApiService) private readonly tourApi: TourApiService,
  ) {}

  // ids를 넣으면 그 아이템 가운데 필요한 것만 받는다.
  async loadDetails(ids?: readonly number[]): Promise<LoadDetailsResult> {
    const targets = await this.findTargets(ids);
    const result: LoadDetailsResult = {
      targetCount: targets.length,
      saved: 0,
      failed: 0,
      stopReason: null,
    };
    let consecutiveFailures = 0;

    for (const item of targets) {
      try {
        await this.loadDetail(item);
        result.saved += 1;
        consecutiveFailures = 0;
        if (result.saved % PROGRESS_INTERVAL === 0) {
          this.logger.log(`상세 정보 ${result.saved} / ${targets.length}`);
        }
      } catch (error) {
        if (error instanceof TourApiLimitError) {
          result.stopReason = error.message;
          break;
        }
        // 이 아이템만 건너뛴다. 받은 때를 남기지 않아 다음 실행에서 다시 받는다.
        result.failed += 1;
        consecutiveFailures += 1;
        this.logger.warn(
          `${item.id} 실패: ${error instanceof Error ? error.message : String(error)}`,
        );
        if (consecutiveFailures === MAX_CONSECUTIVE_FAILURES) {
          result.stopReason = `${MAX_CONSECUTIVE_FAILURES}번 잇달아 실패했습니다.`;
          break;
        }
      }
    }
    return result;
  }

  private async findTargets(ids?: readonly number[]): Promise<Item[]> {
    const items = await db.orm.public.Place.where((place) =>
      place.type.in(['FESTIVAL', 'ATTRACTION']),
    )
      .where({ isHidden: false })
      .select(
        'id',
        'type',
        'regionCode',
        'sourceModifiedAt',
        'detailModifiedAt',
      )
      .orderBy((place) => place.sourceModifiedAt.desc())
      .all();

    return sortByPriority(
      items.filter(
        (item) =>
          item.detailModifiedAt?.getTime() !==
            item.sourceModifiedAt.getTime() &&
          (ids === undefined || ids.includes(item.id)),
      ),
    );
  }

  // 한도에 닿으면 바로 멈출 수 있게 차례로 부른다.
  private async loadDetail({ id, type, sourceModifiedAt }: Item) {
    const common = await this.tourApi.getCommon(id);
    const visitInfoKo =
      type === 'FESTIVAL'
        ? withoutEmpty({
            ...(await this.tourApi.getFestivalIntro(id)),
            contact: common?.contact ?? null,
          })
        : withoutEmpty({
            ...(await this.tourApi.getAttractionIntro(id)),
            fee: findFee(await this.tourApi.listAttractionInfo(id)),
          });
    const images = await this.tourApi.listImages(id);
    const descriptionKo = common?.description ?? null;

    await db.transaction(async (tx) => {
      const { Place, PlaceImage } = tx.orm.public;
      const current = await Place.where({ id }).forUpdate().first();
      if (!current) return;

      const sourceHash = hashSource({ ...current, descriptionKo, visitInfoKo });
      await Place.where({ id }).update({
        descriptionKo,
        visitInfoKo,
        homepageUrl: common?.homepageUrl ?? null,
        detailModifiedAt: sourceModifiedAt,
        ...(sourceHash === current.sourceHash
          ? {}
          : { sourceHash, translationFailures: 0 }),
      });

      await PlaceImage.where({ placeId: id }).deleteAndCount();
      if (images.length > 0) {
        await PlaceImage.createAndCount(
          images.map((image, sortOrder) => ({
            placeId: id,
            ...image,
            sortOrder,
          })),
        );
      }
    });
  }
}

function findFee(info: { name: string | null; text: string | null }[]) {
  return (
    info.find(({ name }) => name?.replace(/\s/g, '') === '입장료')?.text ?? null
  );
}

// 비어 있는 항목은 넣지 않는다. 모두 비어 있으면 null이다.
function withoutEmpty(info: Record<string, string | null>) {
  const entries = Object.entries(info).filter(
    (entry): entry is [string, string] => entry[1] !== null,
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}
