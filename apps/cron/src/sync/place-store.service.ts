import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { db } from '#prisma/db.js';
import type { TourFestival, TourPlace } from '../tour-api/tour-api.schema.js';
import { koreanDate } from './korean-date.js';
import { hashSource } from './source-hash.js';

const CHUNK_SIZE = 1000;

export type SaveResult = {
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
};

// TourAPI에서 받은 장소. 축제 조회로 받은 것에만 기간이 있다.
type ReceivedPlace = TourPlace &
  Partial<Pick<TourFestival, 'startDate' | 'endDate'>>;

@Injectable()
export class PlaceStoreService {
  // 1,000곳씩 나누어 저장한다. 중간에 멈춰도 앞의 묶음은 남는다.
  async save(
    places: readonly ReceivedPlace[],
    today = koreanDate(),
  ): Promise<SaveResult> {
    const result = { created: 0, updated: 0, unchanged: 0, skipped: 0 };
    // 같은 장소가 두 번 있으면 나중 것을 쓴다.
    const unique = [...new Map(places.map((p) => [p.id, p])).values()];

    for (let start = 0; start < unique.length; start += CHUNK_SIZE) {
      const saved = await this.saveChunk(
        unique.slice(start, start + CHUNK_SIZE),
        today,
      );
      result.created += saved.created;
      result.updated += saved.updated;
      result.unchanged += saved.unchanged;
      result.skipped += saved.skipped;
    }
    return result;
  }

  private saveChunk(places: ReceivedPlace[], today: string) {
    return db.transaction(async (tx) => {
      const { Place } = tx.orm.public;
      const existing = new Map(
        (
          await Place.where((place) =>
            place.id.in(places.map(({ id }) => id)),
          ).all()
        ).map((place) => [place.id, place]),
      );

      const created = [];
      let updated = 0;
      let skipped = 0;

      for (const received of places) {
        const values = toColumns(received);
        const current = existing.get(received.id);

        if (!current) {
          if (isWorthCreating(received, today)) {
            created.push({
              id: received.id,
              ...values,
              sourceHash: hashSource({
                ...values,
                descriptionKo: null,
                visitInfoKo: null,
              }),
            });
          } else {
            skipped += 1;
          }
          continue;
        }

        if (isDeepStrictEqual({ ...current, ...values }, { ...current })) {
          continue;
        }

        const sourceHash = hashSource({ ...current, ...values });
        await Place.where({ id: received.id }).update({
          ...values,
          // 원문이 바뀌면 다시 번역할 수 있게 실패 횟수도 되돌린다.
          ...(sourceHash === current.sourceHash
            ? {}
            : { sourceHash, translationFailures: 0 }),
        });
        updated += 1;
      }

      if (created.length > 0) {
        await Place.createAndCount(created);
      }

      return {
        created: created.length,
        updated,
        skipped,
        unchanged: places.length - created.length - updated - skipped,
      };
    });
  }
}

function toColumns(place: ReceivedPlace) {
  return {
    type: place.type,
    nameKo: place.name,
    addressKo: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    regionCode: place.regionCode,
    sigunguCode: place.sigunguCode,
    category1: place.category1,
    category2: place.category2,
    category3: place.category3,
    imageUrl: place.imageUrl,
    imageCopyright: place.imageCopyright,
    isHidden: place.isHidden,
    sourceModifiedAt: place.modifiedAt,
    // 장소 목록에는 기간이 없다. 이미 저장한 기간을 지우지 않게 뺀다.
    ...(place.startDate && place.endDate
      ? { startDate: place.startDate, endDate: place.endDate }
      : {}),
  };
}

// 처음부터 숨김 처리된 장소와 이미 끝난 축제는 새로 저장하지 않는다.
// 진행 중이거나 예정인 축제는 축제 조회로 받으므로, 기간이 없으면 끝난 축제다.
function isWorthCreating(place: ReceivedPlace, today: string): boolean {
  if (place.isHidden) return false;
  if (place.type !== 'FESTIVAL') return true;
  return place.endDate !== undefined && place.endDate >= today;
}
