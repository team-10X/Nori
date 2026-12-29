import type {
  ItemDetailQuery,
  ItemSummaryFragment,
  ItemType,
  ItemWithLikesFragment,
  NearbyPlacesQuery,
} from '@/gql/graphql';
import type {
  ContentCategory,
  ContentDetail,
  ContentPage,
  ContentSummary,
  LikableContent,
  NearbyContent,
} from '@/interfaces/content';
import type { Lang } from '@/lib/i18n/core';
import { regionByCode } from './format';

// API 응답을 화면이 쓰는 타입으로 바꾼다(순수 함수).

const CATEGORY_BY_TYPE: Record<ItemType, ContentCategory> = {
  FESTIVAL: 'EVENT',
  ATTRACTION: 'PLACE',
};

export const toCategory = (type: ItemType) => CATEGORY_BY_TYPE[type];

const EXCERPT_LENGTH = 160;
// 이보다 짧아지는 곳에서는 자르지 않는다.
const MIN_EXCERPT_LENGTH = 60;

// 짧은 소개: 줄바꿈을 공백으로 바꾸고 160자 안의 마지막 문장 끝에서 자른다. 문장 끝이 없으면 단어 끝에서 자른다.
// 목록의 한 줄 소개와, 검색 결과·공유 미리보기의 설명에 쓴다.
export function toExcerpt(text: string | null | undefined): string | null {
  const flat = text?.replace(/\s+/g, ' ').trim();
  if (!flat) return null;
  if (flat.length <= EXCERPT_LENGTH) return flat;
  // 160번째 글자에서 딱 끝나는지 보려고 다음 글자까지 본다.
  const head = flat.slice(0, EXCERPT_LENGTH + 1);
  const sentence =
    Math.max(...['. ', '! ', '? '].map((end) => head.lastIndexOf(end))) + 1;
  const stop =
    [sentence, head.lastIndexOf(' ')].find((at) => at > MIN_EXCERPT_LENGTH) ??
    EXCERPT_LENGTH;
  return `${head.slice(0, stop).replace(/[,.;:]$/, '')}…`;
}

// TourAPI 사진은 http 주소로 온다. https 화면에서 막히지 않게 같은 서버의 https 주소로 바꾼다.
export const toImageUrl = (url: string) =>
  url.replace(
    /^http:\/\/tong\.visitkorea\.or\.kr\//i,
    'https://tong.visitkorea.or.kr/',
  );

// TourAPI의 저작권 값('Type1' 등)에서 공공누리 유형 번호를 꺼낸다. 모르는 값이면 null이다.
export function toKogl(copyright: string | null): number | null {
  const type = copyright?.trim().match(/^type\s*([1-4])$/i)?.[1];
  return type ? Number(type) : null;
}

export function toContentSummary(
  item: ItemSummaryFragment,
  lang: Lang,
): ContentSummary {
  const region = item.regionCode ? regionByCode(item.regionCode) : undefined;
  return {
    id: item.id,
    category: toCategory(item.type),
    titleKo: item.nameKo,
    titleEn: lang === 'en' ? item.name : null,
    // 화면은 국문 시·도 이름으로 짧은 지역명과 지도 모양을 고른다.
    regionKo: region?.ko ?? (lang === 'ko' ? item.region : null),
    regionEn: lang === 'en' ? item.region : null,
    summary: toExcerpt(item.description),
    imageUrl: item.imageUrl && toImageUrl(item.imageUrl),
    startDate: item.startDate,
    endDate: item.endDate,
    status: item.status,
  };
}

export const toLikableContent = (
  item: ItemWithLikesFragment,
  lang: Lang,
  // 이 값을 받은 시각
  at: number,
): LikableContent => ({
  ...toContentSummary(item, lang),
  likes: { isLiked: item.isLiked, likeCount: item.likeCount, at },
});

export function toContentPage(
  page: {
    items: ItemWithLikesFragment[];
    totalCount: number;
    page: number;
    totalPages: number;
  },
  lang: Lang,
  at: number,
): ContentPage {
  return {
    items: page.items.map((item) => toLikableContent(item, lang, at)),
    totalCount: page.totalCount,
    page: page.page,
    hasMore: page.page < page.totalPages,
  };
}

// "더 보기"로 받은 쪽을 이어 붙인다. 그사이 목록이 바뀌어 앞 쪽의 것이 다시 오면 뺀다.
export function appendItems<Item extends { id: number }>(
  previous: Item[],
  next: Item[],
): Item[] {
  const seen = new Set(previous.map(({ id }) => id));
  return [...previous, ...next.filter(({ id }) => !seen.has(id))];
}

export function toContentDetail(
  { item, original }: ItemDetailQuery,
  lang: Lang,
  at: number,
): ContentDetail {
  return {
    ...toLikableContent(item, lang, at),
    overview: item.description?.trim() || null,
    overviewOriginal: original?.description?.trim() || null,
    address: item.address?.trim() || null,
    homepage: item.homepageUrl,
    visitInfo: item.visitInfo,
    latitude: item.latitude,
    longitude: item.longitude,
    photos: item.photos.map(({ url, copyright }) => ({
      url: toImageUrl(url),
      kogl: toKogl(copyright),
    })),
    averageRating: item.averageRating,
    commentCount: item.commentCount,
  };
}

export function toNearbyContent(
  place: NearbyPlacesQuery['nearbyPlaces']['places'][number],
  lang: Lang,
): NearbyContent {
  return {
    content: {
      id: place.id,
      category: 'PLACE',
      titleKo: place.nameKo,
      titleEn: lang === 'en' ? place.name : null,
      regionKo: null,
      regionEn: null,
      summary: null,
      imageUrl: place.imageUrl && toImageUrl(place.imageUrl),
      startDate: null,
      endDate: null,
      status: null,
    },
    type: place.type,
    distanceMeters: place.distance,
    hasPage: place.type === 'ATTRACTION',
  };
}

// 큰 사진으로 보여 주는 곳(메인)에서 쓴다. 사진이 있는 것을 앞으로 옮기고 나머지 순서는 그대로 둔다.
export const photosFirst = <Item extends { imageUrl: string | null }>(
  items: Item[],
): Item[] => [
  ...items.filter((item) => item.imageUrl),
  ...items.filter((item) => !item.imageUrl),
];
