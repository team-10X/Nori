import { Injectable } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { AppError } from '#errors';
import type { Likes } from '../common/likes.model.js';
import { datesBetween, koreanDate } from '../common/korean-date.js';
import { Language } from '../common/language.js';
import type { FestivalCalendarArgs } from './calendar-args.js';
import { koreanCoordinates } from './coordinates.js';
import type { FestivalCalendar } from './festival-calendar.model.js';
import { FestivalStatus, festivalStatus } from './festival-status.js';
import { categoryLabel, itemFilters, regionLabel } from './item-labels.js';
import {
  type Item,
  type ItemPage,
  type ItemPhoto,
  ItemType,
} from './item.model.js';
import {
  type AttractionRegionCountsArgs,
  type AttractionsArgs,
  AttractionSort,
  type FestivalRegionCountsArgs,
  type FestivalsArgs,
  FestivalSort,
  type LikedItemsArgs,
} from './list-args.js';
import type { PageArgs } from './page-args.js';
import type { RegionCount } from './region-count.model.js';
import { isVisible, TRANSLATION_LANGUAGE } from './visible-item.js';
import { toVisitInfo } from './visit-info.js';

@Injectable()
export class ItemsService {
  // userId는 isLiked를 정하는 데 쓴다. 비회원이면 넣지 않는다.
  listFestivals(
    args: FestivalsArgs,
    today = koreanDate(),
    userId?: number,
  ): Promise<ItemPage> {
    const { status, sort, language } = args;
    const festivals = whereRegion(findFestivals(args, today), args);
    return findPage(
      sortFestivals(festivals, sort, status, today, language),
      args,
      today,
      userId,
    );
  }

  // 지역마다 센 수는 listFestivals에 그 지역을 넣은 건수와 같다.
  countFestivalsByRegion(
    args: FestivalRegionCountsArgs,
    today = koreanDate(),
  ): Promise<RegionCount[]> {
    return countByRegion(findFestivals(args, today), args.language);
  }

  // 날짜마다 센 수는 listFestivals에 from과 to를 그날로 넣은 건수와 같다.
  async getFestivalCalendar(
    { month, language }: FestivalCalendarArgs,
    today = koreanDate(),
  ): Promise<FestivalCalendar> {
    const firstDate = `${month}-01`;
    const from = firstDate < today ? today : firstDate;
    const to = lastDateOf(month);
    const festivals = visibleItems([ItemType.FESTIVAL], language);
    const [rows, { ongoingCount }] = await Promise.all([
      wherePeriod(festivals, from, to).select('startDate', 'endDate').all(),
      whereStatus(festivals, FestivalStatus.ONGOING, today).aggregate(
        (aggregate) => ({ ongoingCount: aggregate.count() }),
      ),
    ]);
    const days = datesBetween(from, to)
      .map((date) => ({
        date,
        count: rows.filter(
          ({ startDate, endDate }) =>
            // 날짜가 빈 축제는 wherePeriod에서 이미 빠졌다.
            startDate! <= date && endDate! >= date,
        ).length,
      }))
      .filter(({ count }) => count > 0);
    return { ongoingCount, days };
  }

  listAttractions(
    args: AttractionsArgs,
    today = koreanDate(),
    userId?: number,
  ): Promise<ItemPage> {
    const { sort, language } = args;
    const attractions = whereRegion(findAttractions(args), args);
    const sorted =
      sort === AttractionSort.NAME
        ? sortByName(attractions, language)
        : attractions.orderBy([
            (place) => place.sourceModifiedAt.desc(),
            (place) => place.id.asc(),
          ]);
    return findPage(sorted, args, today, userId);
  }

  // 지역마다 센 수는 listAttractions에 그 지역을 넣은 건수와 같다.
  countAttractionsByRegion(
    args: AttractionRegionCountsArgs,
  ): Promise<RegionCount[]> {
    return countByRegion(findAttractions(args), args.language);
  }

  // 회원이 좋아요를 누른 아이템. 끝난 축제도 넣는다.
  listLiked(
    userId: number,
    args: LikedItemsArgs,
    today = koreanDate(),
  ): Promise<ItemPage> {
    const liked = visibleItems([args.type], args.language).where((place) =>
      place.likes.some((like) => like.userId.eq(userId)),
    );
    return findPage(sortByLikedAt(liked, userId), args, today, userId);
  }

  // 끝난 축제도 주소로 열 수 있다.
  async getItem(
    id: number,
    today = koreanDate(),
    userId?: number,
    language?: Language | null,
  ): Promise<Item> {
    const row = await selectItem(
      visibleItems([ItemType.FESTIVAL, ItemType.ATTRACTION], language).where({
        id,
      }),
      userId,
    ).first();
    if (!row) throw new AppError('NOT_FOUND');
    return toItem(row, today, language);
  }

  // 대표 사진을 맨 앞에 놓고 추가 사진을 순서대로 잇는다. 같은 사진은 한 번만 넣는다.
  async listPhotos(itemId: number): Promise<ItemPhoto[]> {
    const place = await db.orm.public.Place.where({ id: itemId })
      .select('imageUrl', 'imageCopyright')
      .include('images', (images) =>
        images
          .select('url', 'copyright')
          .orderBy((image) => image.sortOrder.asc()),
      )
      .first();
    if (!place) return [];
    const { imageUrl, imageCopyright, images } = place;
    const extra = images
      .filter(({ url }) => url !== imageUrl)
      .map(({ url, copyright }) => ({ url, copyright }));
    return imageUrl
      ? [{ url: imageUrl, copyright: imageCopyright }, ...extra]
      : extra;
  }

  // 시작하지 않은 축제에도 누를 수 있다.
  async setLike(
    userId: number,
    itemId: number,
    liked: boolean,
    language?: Language | null,
  ): Promise<Likes> {
    // 아이템이 없으면 getItem이 NOT_FOUND를 던진다.
    await this.getItem(itemId, koreanDate(), userId, language);
    const like = { userId, placeId: itemId };
    if (liked) {
      // 이미 눌렀으면 처음 누른 때를 그대로 둔다.
      await db.orm.public.ItemLike.createAndCount([like], {
        onConflict: 'skip',
        conflictOn: ['userId', 'placeId'],
      });
    } else {
      await db.orm.public.ItemLike.where(like).delete();
    }
    const { likeCount, isLiked } = await this.getItem(
      itemId,
      koreanDate(),
      userId,
      language,
    );
    return { likeCount, isLiked };
  }
}

type Places = ReturnType<typeof visibleItems>;
type ItemRow = NonNullable<
  Awaited<ReturnType<ReturnType<typeof selectItem>['first']>>
>;

// 검색어가 있으면 띄어쓰기로 나눈 모든 단어가 이름이나 주소에 들어 있는 것만 남긴다.
function visibleItems(
  types: ItemType[],
  language?: Language | null,
  search?: string | null,
) {
  const patterns = (search?.split(/\s+/) ?? [])
    .filter(Boolean)
    .map(containsPattern);
  return db.orm.public.Place.where((place) => place.type.in(types)).where(
    (place) => isVisible(place, language, patterns),
  );
}

// 목록과 지역별 개수가 함께 쓰는, 지역을 뺀 축제의 조건
function findFestivals(args: FestivalRegionCountsArgs, today: string): Places {
  const { search, status, from, to, language } = args;
  const festivals = visibleItems([ItemType.FESTIVAL], language, search);
  return wherePeriod(whereStatus(festivals, status, today), from, to);
}

// 목록과 지역별 개수가 함께 쓰는, 지역을 뺀 관광지의 조건
function findAttractions(args: AttractionRegionCountsArgs): Places {
  const { search, category, language } = args;
  const attractions = visibleItems([ItemType.ATTRACTION], language, search);
  return category ? attractions.where({ category1: category }) : attractions;
}

function whereRegion(
  places: Places,
  { region, regions }: Pick<FestivalsArgs, 'region' | 'regions'>,
): Places {
  let result = places;
  if (region) result = result.where({ regionCode: region });
  if (regions?.length) {
    result = result.where((place) => place.regionCode.in(regions));
  }
  return result;
}

// 필터에서 고를 시·도를 모두 같은 순서로 돌려준다.
async function countByRegion(
  places: Places,
  language?: Language | null,
): Promise<RegionCount[]> {
  const rows = await places
    .groupBy('regionCode')
    .aggregate((aggregate) => ({ count: aggregate.count() }));
  const counts = new Map(
    rows.map(({ regionCode, count }) => [regionCode, count]),
  );
  return itemFilters(language).regions.map((region) => ({
    ...region,
    count: counts.get(region.code) ?? 0,
  }));
}

// LIKE에서 특별한 뜻이 있는 기호를 글자 그대로 찾게 한다.
function containsPattern(word: string): string {
  return `%${word.replace(/[\\%_]/g, '\\$&')}%`;
}

// festivalStatus와 같은 기준이다. 고르지 않으면 진행 중과 예정을 남긴다.
function whereStatus(
  festivals: Places,
  status: FestivalStatus | null | undefined,
  today: string,
): Places {
  switch (status) {
    case FestivalStatus.ONGOING:
      return festivals
        .where((place) => place.startDate.lte(today))
        .where((place) => place.endDate.gte(today));
    case FestivalStatus.UPCOMING:
      return festivals.where((place) => place.startDate.gt(today));
    case FestivalStatus.ENDED:
      return festivals.where((place) => place.endDate.lt(today));
    default:
      return festivals.where((place) => place.endDate.gte(today));
  }
}

// 기간에 하루라도 열리는 축제를 남긴다.
function wherePeriod(
  festivals: Places,
  from?: string | null,
  to?: string | null,
): Places {
  let result = festivals;
  if (from) result = result.where((place) => place.endDate.gte(from));
  if (to) result = result.where((place) => place.startDate.lte(to));
  return result;
}

// month는 YYYY-MM이다.
function lastDateOf(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  // 다음 달의 0일은 이 달의 마지막 날이다.
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
}

function sortFestivals(
  festivals: Places,
  sort: FestivalSort | null | undefined,
  status: FestivalStatus | null | undefined,
  today: string,
  language?: Language | null,
) {
  if (sort === FestivalSort.NAME) return sortByName(festivals, language);
  // 종료된 축제는 최근에 끝난 것부터 보여준다.
  if (status === FestivalStatus.ENDED) {
    return festivals.orderBy([
      (place) => place.endDate.desc(),
      (place) => place.id.asc(),
    ]);
  }
  if (sort === FestivalSort.END_DATE) {
    return festivals.orderBy([
      (place) => place.endDate.asc(),
      (place) => place.id.asc(),
    ]);
  }
  // 진행 중인 축제를 종료일이 가까운 순으로, 그다음 예정된 축제를 시작일이 가까운 순으로 놓는다.
  return festivals.orderBy([
    (place, { fns }) =>
      fns.raw`CASE WHEN ${place.startDate} > ${today}::date THEN 1 ELSE 0 END`
        .returns('pg/int4@1')
        .asc(),
    (place, { fns }) =>
      fns.raw`CASE WHEN ${place.startDate} > ${today}::date THEN ${place.startDate} ELSE ${place.endDate} END`
        .returns('pg/date@1')
        .asc(),
    (place) => place.id.asc(),
  ]);
}

// Prisma는 여러 줄이 연결된 표의 칸으로 정렬하지 못해 영어 이름을 SQL로 읽는다.
function sortByName(places: Places, language?: Language | null) {
  if (language === Language.KO) {
    return places.orderBy([
      (place) => place.nameKo.asc(),
      (place) => place.id.asc(),
    ]);
  }
  return places.orderBy([
    (place, { fns }) =>
      fns.raw`(SELECT t."name" FROM "PlaceTranslation" t WHERE t."placeId" = ${place.id} AND t."language" = ${TRANSLATION_LANGUAGE})`
        .returns('pg/text@1')
        .asc(),
    (place) => place.id.asc(),
  ]);
}

// 최근에 누른 것부터 놓는다. 회원과 아이템의 조합마다 좋아요는 하나다.
function sortByLikedAt(places: Places, userId: number) {
  return places.orderBy([
    (place, { fns }) =>
      fns.raw`(SELECT l."createdAt" FROM "ItemLike" l WHERE l."placeId" = ${place.id} AND l."userId" = ${userId})`
        .returns('pg/timestamptz-date@1')
        .desc(),
    (place) => place.id.asc(),
  ]);
}

function selectItem(places: Places, userId?: number) {
  return places
    .select(
      'id',
      'type',
      'nameKo',
      'addressKo',
      'descriptionKo',
      'visitInfoKo',
      'latitude',
      'longitude',
      'regionCode',
      'category1',
      'imageUrl',
      'startDate',
      'endDate',
      'homepageUrl',
    )
    .include('translations', (translations) =>
      translations
        .where({ language: TRANSLATION_LANGUAGE })
        .select('name', 'address', 'description', 'visitInfo'),
    )
    .include('images', (images) =>
      images.select('url').orderBy((image) => image.sortOrder.asc()),
    )
    .include('comments', (comments) =>
      comments.combine({
        averageRating: comments.avg('rating'),
        commentCount: comments.count(),
      }),
    )
    .include('likes', (likes) =>
      likes.combine({
        likeCount: likes.count(),
        // 회원 번호는 1부터라, 비회원을 0으로 찾으면 세는 것이 없다.
        myLikeCount: likes.where({ userId: userId ?? 0 }).count(),
      }),
    );
}

async function findPage(
  places: Places,
  { page, pageSize, language }: PageArgs,
  today: string,
  userId?: number,
): Promise<ItemPage> {
  const [rows, { totalCount }] = await Promise.all([
    selectItem(
      places.limit(pageSize).offset((page - 1) * pageSize),
      userId,
    ).all(),
    places.aggregate((aggregate) => ({ totalCount: aggregate.count() })),
  ]);
  return {
    items: rows.map((row) => toItem(row, today, language)),
    page,
    totalPages: Math.ceil(totalCount / pageSize),
    totalCount,
  };
}

// 한국어는 원문을, 영어는 번역을 돌려준다.
function textOf(row: ItemRow, language?: Language | null) {
  if (language === Language.KO) {
    return {
      name: row.nameKo,
      address: row.addressKo,
      description: row.descriptionKo,
      visitInfo: row.visitInfoKo,
    };
  }
  // 번역이 있는 것은 visibleItems에서 확인했고, 언어마다 한 줄만 있다.
  return row.translations[0];
}

function toItem(row: ItemRow, today: string, language?: Language | null): Item {
  const { id, nameKo, imageUrl, startDate, endDate, homepageUrl } = row;
  const type =
    row.type === 'FESTIVAL' ? ItemType.FESTIVAL : ItemType.ATTRACTION;
  const { name, address, description, visitInfo } = textOf(row, language);
  const coordinates = koreanCoordinates(row.latitude, row.longitude);
  return {
    id,
    type,
    name,
    nameKo,
    address,
    region: regionLabel(row.regionCode, language),
    latitude: coordinates?.latitude ?? null,
    longitude: coordinates?.longitude ?? null,
    imageUrl,
    // 대표 사진이 추가 사진에도 들어 있으면 두 번 보이지 않게 뺀다.
    images: row.images.map(({ url }) => url).filter((url) => url !== imageUrl),
    startDate,
    endDate,
    status:
      startDate && endDate ? festivalStatus(startDate, endDate, today) : null,
    category:
      type === ItemType.ATTRACTION
        ? categoryLabel(row.category1, language)
        : null,
    description,
    // 번역할 때 항목 이름과 글로만 저장한다.
    visitInfo: toVisitInfo(
      type,
      visitInfo as Record<string, string | null> | null,
      language,
    ),
    homepageUrl,
    averageRating: row.comments.averageRating,
    commentCount: row.comments.commentCount,
    likeCount: row.likes.likeCount,
    isLiked: row.likes.myLikeCount > 0,
  };
}
