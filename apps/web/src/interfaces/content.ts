import type { FestivalStatus, NearbyPlaceType } from '@/gql/graphql';
import type { Likes } from './likes';

// 화면이 쓰는 타입. API의 모양이 바뀌면 features/contents/mapper.ts에서 맞춘다.

export type ContentCategory = 'EVENT' | 'PLACE' | 'FOOD';
export type EventStatus = FestivalStatus;

// 목록과 카드에 쓰는 콘텐츠
export type ContentSummary = {
  id: number;
  category: ContentCategory;
  titleKo: string;
  // 영어 화면에서만 값이 있다. 지역도 같다.
  titleEn: string | null;
  regionKo: string | null;
  regionEn: string | null;
  // 고른 언어로 쓴 설명의 앞부분
  summary: string | null;
  imageUrl: string | null;
  // 행사만. YYYY-MM-DD
  startDate: string | null;
  endDate: string | null;
  status: EventStatus | null;
};

// 하트를 누를 수 있는 축제와 여행지. 회원마다 값이 달라 'use cache' 안에서는 쓰지 않는다.
export type LikableContent = ContentSummary & { likes: Likes };

export type ContentPage = {
  items: LikableContent[];
  totalCount: number;
  // 1부터
  page: number;
  hasMore: boolean;
};

// kogl: 공공누리 유형(1~4). 모르면 null
export type ContentPhoto = { url: string; kogl: number | null };

export type ContentDetail = LikableContent & {
  // 고른 언어의 설명과, 영어 화면에서 함께 보여 줄 국문 원문
  overview: string | null;
  overviewOriginal: string | null;
  address: string | null;
  homepage: string | null;
  // 이용 시간·요금 등. 이름과 내용 모두 고른 언어다.
  visitInfo: { label: string; text: string }[];
  latitude: number | null;
  longitude: number | null;
  photos: ContentPhoto[];
  averageRating: number | null;
  commentCount: number;
};

export type NearbyContent = {
  content: ContentSummary;
  type: NearbyPlaceType;
  distanceMeters: number;
  // 관광지만 상세 화면이 있다.
  hasPage: boolean;
};
