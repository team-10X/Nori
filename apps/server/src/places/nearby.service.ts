import { Inject, Injectable } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { koreanDate } from '../common/korean-date.js';
import { Language } from '../common/language.js';
import { ItemsService } from './items.service.js';
import { type NearbyPlaces, NearbyPlaceType } from './nearby.model.js';
import { TRANSLATION_LANGUAGE } from './visible-item.js';

const RADIUS_METERS = 5000;
const MAX_PLACES = 12;
const EARTH_RADIUS_METERS = 6_371_000;
// 실제(약 111,195m)보다 조금 짧게 잡아 5km 경계의 장소가 먼저 빠지지 않게 한다.
const METERS_PER_DEGREE = 111_000;

@Injectable()
export class NearbyService {
  constructor(
    @Inject(ItemsService) private readonly itemsService: ItemsService,
  ) {}

  // 아이템이 없으면 getItem이 NOT_FOUND를 던진다.
  async listNearbyPlaces(
    itemId: number,
    type?: NearbyPlaceType | null,
    language?: Language | null,
  ): Promise<NearbyPlaces> {
    const { latitude, longitude } = await this.itemsService.getItem(
      itemId,
      koreanDate(),
      undefined,
      language,
    );
    if (latitude === null || longitude === null) {
      return { types: [], places: [] };
    }

    const rows = await findClosestByType(itemId, latitude, longitude, language);
    const places = type ? rows.filter((row) => row.type === type) : rows;
    return {
      types: Object.values(NearbyPlaceType).filter((nearbyType) =>
        rows.some((row) => row.type === nearbyType),
      ),
      places: places.slice(0, MAX_PLACES),
    };
  }
}

// 종류마다 가까운 12곳씩 찾아 모두 가까운 순으로 돌려준다.
// 한 번만 읽어도 있는 종류와 전체의 가까운 12곳을 함께 알 수 있다.
async function findClosestByType(
  itemId: number,
  latitude: number,
  longitude: number,
  language?: Language | null,
) {
  const isKorean = language === Language.KO;
  // 거리를 모두 계산하지 않게 인덱스가 있는 위도와 경도로 먼저 좁힌다.
  const latitudeRange = RADIUS_METERS / METERS_PER_DEGREE;
  const longitudeRange = latitudeRange / Math.cos((latitude * Math.PI) / 180);

  const rows = await db.query(
    db.raw.sql`
      WITH nearby AS (
        SELECT p.*, d.distance,
          CASE WHEN ${isKorean}::boolean THEN p."nameKo" ELSE t."name" END
            AS "name"
        FROM "Place" p
        LEFT JOIN "PlaceTranslation" t
          ON t."placeId" = p."id" AND t."language" = ${TRANSLATION_LANGUAGE}
        CROSS JOIN LATERAL (
          SELECT 2 * ${EARTH_RADIUS_METERS}::float8 * asin(sqrt(
            sin(radians(p."latitude" - ${latitude}::float8) / 2) ^ 2
            + cos(radians(${latitude}::float8)) * cos(radians(p."latitude"))
              * sin(radians(p."longitude" - ${longitude}::float8) / 2) ^ 2
          )) AS distance
        ) d
        WHERE p."latitude" BETWEEN ${latitude - latitudeRange}::float8
            AND ${latitude + latitudeRange}::float8
          AND p."longitude" BETWEEN ${longitude - longitudeRange}::float8
            AND ${longitude + longitudeRange}::float8
          AND p."type" NOT IN ('FESTIVAL', 'TRAVEL_COURSE')
          AND NOT p."isHidden"
          AND (${isKorean}::boolean OR t."id" IS NOT NULL)
          AND p."id" <> ${itemId}
          AND d.distance <= ${RADIUS_METERS}::float8
      ), ranked AS (
        SELECT *, row_number() OVER (
          PARTITION BY "type" ORDER BY distance, "id"
        ) AS rank
        FROM nearby
      )
      SELECT "id", "type", "name", "nameKo", "imageUrl",
        "latitude", "longitude", round(distance)::int AS distance
      FROM ranked
      WHERE rank <= ${MAX_PLACES}
      ORDER BY ranked.distance, "id"
    `
      .returnsRow({
        id: 'pg/int4@1',
        type: 'pg/text@1',
        name: 'pg/text@1',
        nameKo: 'pg/text@1',
        imageUrl: { codecId: 'pg/text@1', nullable: true },
        latitude: 'pg/float8@1',
        longitude: 'pg/float8@1',
        distance: 'pg/int4@1',
      })
      .build(),
  );
  // 축제와 여행코스를 뺐으므로 남은 종류는 모두 NearbyPlaceType에 있다.
  return rows.map((row) => ({ ...row, type: row.type as NearbyPlaceType }));
}
