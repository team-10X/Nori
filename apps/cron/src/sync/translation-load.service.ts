import { setTimeout } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { TourApiError, TourApiLimitError } from '../tour-api/tour-api.error.js';
import type { Glossary } from '../translation/glossary.js';
import {
  TranslationError,
  TranslationLimitError,
} from '../translation/translation.error.js';
import {
  ITEM_BATCH_SIZE,
  type ItemSource,
  PLACE_BATCH_SIZE,
  type Translations,
  TranslationService,
} from '../translation/translation.service.js';
import { GlossaryLoadService } from './glossary-load.service.js';
import { sortByPriority } from './item-priority.js';

const LANGUAGE = 'en';

// 분당 한도를 넘지 않게 요청 사이에 쉰다.
const REQUEST_INTERVAL_MS = 5_000;
// 분당 한도나 서버 오류는 1분 쉬었다가 다시 보낸다.
const RETRY_INTERVAL_MS = 60_000;

// 같은 장소가 이만큼 실패하면 더 시도하지 않는다.
const MAX_FAILURES = 3;
// 잇달아 실패하면 장소가 아니라 Gemini나 코드의 문제이므로 멈춘다.
const MAX_CONSECUTIVE_ERRORS = 3;
const MAX_CONSECUTIVE_EMPTY_ANSWERS = 10;

export type TranslateResult = {
  // 이번에 번역할 장소의 수. 아래의 excluded는 들어 있지 않다.
  targetCount: number;
  translated: number;
  failed: number;
  // 이미 3번 실패해 번역하지 않은 장소의 수
  excluded: number;
  // 다 끝내지 못하고 멈춘 이유
  stopReason: string | null;
};

type Source = ItemSource & { sourceHash: string };

@Injectable()
export class TranslationLoadService {
  private readonly logger = new Logger(TranslationLoadService.name);

  constructor(
    @Inject(TranslationService)
    private readonly translation: TranslationService,
    @Inject(GlossaryLoadService)
    private readonly glossaryLoad: GlossaryLoadService,
  ) {}

  // 상세 정보를 받은 축제와 관광지의 이름, 주소, 설명, 방문 정보를 번역한다.
  async translateItems(): Promise<TranslateResult> {
    const items = await db.orm.public.Place.where({ isHidden: false })
      .where((place) => place.type.in(['FESTIVAL', 'ATTRACTION']))
      .select(
        'id',
        'type',
        'regionCode',
        'sourceHash',
        'translationFailures',
        'sourceModifiedAt',
        'detailModifiedAt',
      )
      .orderBy((place) => place.sourceModifiedAt.desc())
      .all();
    // 상세 정보를 다시 받아야 하는 아이템은 받은 뒤에 한 번에 번역한다.
    const ready = items.filter(
      (item) =>
        item.detailModifiedAt?.getTime() === item.sourceModifiedAt.getTime(),
    );
    // 다시 보낼 때 설명을 또 받지 않게 기억해 둔다.
    const descriptions = new Map<number, string | null>();
    return this.translate(
      sortByPriority(ready),
      ITEM_BATCH_SIZE,
      async (sources, glossary) => {
        for (const { id } of sources) {
          if (descriptions.has(id)) continue;
          descriptions.set(
            id,
            await this.glossaryLoad.loadDescription(id, glossary),
          );
        }
        return this.translation.translateItems(
          sources.map((source) => ({
            ...source,
            officialDescription: descriptions.get(source.id),
          })),
          glossary,
        );
      },
    );
  }

  // 축제와 관광지가 아닌 장소의 이름과 주소를 번역한다.
  async translatePlaces(): Promise<TranslateResult> {
    const places = await db.orm.public.Place.where({ isHidden: false })
      .where((place) => place.type.notIn(['FESTIVAL', 'ATTRACTION']))
      .select('id', 'sourceHash', 'translationFailures')
      .orderBy((place) => place.sourceModifiedAt.desc())
      .all();
    return this.translate(places, PLACE_BATCH_SIZE, (...args) =>
      this.translation.translatePlaces(...args),
    );
  }

  private async translate(
    places: readonly {
      id: number;
      sourceHash: string;
      translationFailures: number;
    }[],
    batchSize: number,
    request: (sources: Source[], glossary: Glossary) => Promise<Translations>,
  ): Promise<TranslateResult> {
    const translatedHashes = new Map(
      (
        await db.orm.public.PlaceTranslation.where({ language: LANGUAGE })
          .select('placeId', 'sourceHash')
          .all()
      ).map(({ placeId, sourceHash }) => [placeId, sourceHash]),
    );
    // 번역이 없거나, 번역한 뒤 원문이 바뀐 장소
    const outdated = places.filter(
      ({ id, sourceHash }) => translatedHashes.get(id) !== sourceHash,
    );
    const targetIds = outdated
      .filter(({ translationFailures }) => translationFailures < MAX_FAILURES)
      .map(({ id }) => id);

    const result: TranslateResult = {
      targetCount: targetIds.length,
      translated: 0,
      failed: 0,
      excluded: outdated.length - targetIds.length,
      stopReason: null,
    };
    if (targetIds.length === 0) return result;

    let glossary: Glossary;
    try {
      glossary = await this.glossaryLoad.load();
    } catch (error) {
      if (!(error instanceof TourApiError)) throw error;
      // 공식 철자를 모르고 번역하면 나중에 다시 해야 한다.
      result.stopReason = `번역 사전을 받지 못했습니다. ${error.message}`;
      return result;
    }

    const batches: number[][] = [];
    for (let start = 0; start < targetIds.length; start += batchSize) {
      batches.push(targetIds.slice(start, start + batchSize));
    }

    let interval = 0;
    let errors = 0;
    let emptyAnswers = 0;
    for (let ids = batches.shift(); ids; ids = batches.shift()) {
      await this.wait(interval);
      interval = REQUEST_INTERVAL_MS;

      const sources = await findSources(ids);
      let translations: Translations;
      try {
        translations = await request(sources, glossary);
        errors = 0;
      } catch (error) {
        // 보내지 못한 것은 장소의 잘못이 아니므로 실패 횟수에 넣지 않는다.
        const isTourApiError = error instanceof TourApiError;
        if (!isTourApiError && !(error instanceof TranslationError)) {
          throw error;
        }
        errors += 1;
        if (
          error instanceof TourApiLimitError ||
          error instanceof TranslationLimitError ||
          (!isTourApiError && !error.isTemporary) ||
          errors === MAX_CONSECUTIVE_ERRORS
        ) {
          result.stopReason = error.message;
          break;
        }
        // 한 묶음 때문에 나머지가 막히지 않게 맨 뒤로 보낸다.
        this.logger.warn(`${error.message} 잠시 쉬었다가 계속합니다.`);
        batches.push(ids);
        interval = RETRY_INTERVAL_MS;
        continue;
      }

      const isEmpty = translations.size === 0;
      emptyAnswers = isEmpty ? emptyAnswers + 1 : 0;
      if (isEmpty && ids.length > 1) {
        // 한 곳 때문에 묶음 전체의 답이 오지 않을 수 있다. 반으로 나누어 찾는다.
        const half = Math.ceil(ids.length / 2);
        batches.unshift(ids.slice(0, half), ids.slice(half));
      } else {
        const failed = sources.filter(({ id }) => !translations.has(id));
        await this.save(sources, translations);
        await this.recordFailures(failed);
        result.translated += translations.size;
        result.failed += failed.length;
        this.logger.log(
          `번역 ${result.translated + result.failed} / ${targetIds.length}`,
        );
      }

      if (emptyAnswers === MAX_CONSECUTIVE_EMPTY_ANSWERS) {
        result.stopReason = `번역이 하나도 없는 답을 ${MAX_CONSECUTIVE_EMPTY_ANSWERS}번 잇달아 받았습니다.`;
        break;
      }
    }
    return result;
  }

  // 다시 번역한 것이면 이전 번역을 이때 바꾼다. 그 전까지는 이전 번역이 남아 있다.
  private save(sources: readonly Source[], translations: Translations) {
    return db.transaction(async (tx) => {
      for (const { id, sourceHash } of sources) {
        const translation = translations.get(id);
        if (!translation) continue;
        // 보낸 원문의 지문을 남긴다. 그사이 원문이 바뀌었으면 다음에 다시 번역한다.
        const values = { ...translation, sourceHash };
        await tx.orm.public.PlaceTranslation.upsert({
          create: { placeId: id, language: LANGUAGE, ...values },
          update: values,
          conflictOn: { placeId: id, language: LANGUAGE },
        });
      }
    });
  }

  private async recordFailures(sources: readonly Source[]) {
    const { Place } = db.orm.public;
    for (const { id, sourceHash, nameKo } of sources) {
      const place = await Place.where({ id, sourceHash }).first();
      // 그사이 원문이 바뀌었으면 새 원문의 실패가 아니다.
      if (!place) continue;
      const translationFailures = place.translationFailures + 1;
      await Place.where({ id, sourceHash }).update({ translationFailures });
      this.logger.warn(
        translationFailures < MAX_FAILURES
          ? `${id} ${nameKo} 번역 실패 (${translationFailures}번째)`
          : `${id} ${nameKo} 번역이 ${MAX_FAILURES}번 실패해 더 시도하지 않습니다.`,
      );
    }
  }

  // 테스트에서 기다리지 않게 바꿀 수 있다.
  protected async wait(ms: number) {
    await setTimeout(ms);
  }
}

// 보내기 바로 전의 원문을 읽는다.
async function findSources(ids: readonly number[]): Promise<Source[]> {
  const places = await db.orm.public.Place.where((place) => place.id.in(ids))
    .select(
      'id',
      'nameKo',
      'addressKo',
      'descriptionKo',
      'visitInfoKo',
      'sourceHash',
    )
    .all();
  return places.map((place) => ({
    ...place,
    // 상세 정보를 저장할 때 항목 이름과 글로만 만든다.
    visitInfoKo: place.visitInfoKo as Record<string, string> | null,
  }));
}
