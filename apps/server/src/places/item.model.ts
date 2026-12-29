import {
  Field,
  Float,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { Likes } from '../common/likes.model.js';
import { FestivalStatus } from './festival-status.js';

export enum ItemType {
  FESTIVAL = 'FESTIVAL',
  ATTRACTION = 'ATTRACTION',
}

registerEnumType(ItemType, { name: 'ItemType' });
registerEnumType(FestivalStatus, { name: 'FestivalStatus' });

@ObjectType()
export class VisitInfoEntry {
  @Field(() => String, { description: '고른 언어로 쓴 항목의 이름' })
  label: string;

  @Field(() => String, { description: '고른 언어로 쓴 내용' })
  text: string;
}

@ObjectType()
export class ItemPhoto {
  @Field(() => String, { description: '사진의 주소' })
  url: string;

  @Field(() => String, {
    nullable: true,
    description:
      'TourAPI가 준 공공누리 유형 그대로의 값. 예: Type1, Type3. 모르면 null',
  })
  copyright: string | null;
}

@ObjectType()
export class Item extends Likes {
  @Field(() => Int, { description: 'TourAPI 콘텐츠 ID' })
  id: number;

  @Field(() => ItemType)
  type: ItemType;

  @Field(() => String, { description: '고른 언어의 이름' })
  name: string;

  @Field(() => String, { description: '한글 이름' })
  nameKo: string;

  @Field(() => String, { nullable: true, description: '고른 언어의 주소' })
  address: string | null;

  @Field(() => String, {
    nullable: true,
    description: '고른 언어로 쓴 시·도의 이름',
  })
  region: string | null;

  @Field(() => Float, {
    nullable: true,
    description: '위도. 좌표가 없거나 한국 밖이면 null',
  })
  latitude: number | null;

  @Field(() => Float, { nullable: true, description: '경도' })
  longitude: number | null;

  @Field(() => String, { nullable: true, description: '대표 사진의 주소' })
  imageUrl: string | null;

  @Field(() => [String], { description: '추가 사진의 주소' })
  images: string[];

  @Field(() => String, {
    nullable: true,
    description: '축제만. YYYY-MM-DD',
  })
  startDate: string | null;

  @Field(() => String, {
    nullable: true,
    description: '축제만. YYYY-MM-DD',
  })
  endDate: string | null;

  @Field(() => FestivalStatus, {
    nullable: true,
    description: '축제만. 한국 날짜로 계산한다.',
  })
  status: FestivalStatus | null;

  @Field(() => String, {
    nullable: true,
    description: '관광지만. 고른 언어로 쓴 분류의 이름',
  })
  category: string | null;

  @Field(() => String, {
    nullable: true,
    description: '고른 언어의 설명. 아직 받지 못했으면 null',
  })
  description: string | null;

  @Field(() => [VisitInfoEntry], {
    description: '방문 정보. 비어 있는 항목은 넣지 않는다.',
  })
  visitInfo: VisitInfoEntry[];

  @Field(() => String, { nullable: true, description: '홈페이지 주소' })
  homepageUrl: string | null;

  @Field(() => Float, {
    nullable: true,
    description: '평균 별점. 반올림하지 않은 값이고, 댓글이 없으면 null',
  })
  averageRating: number | null;

  @Field(() => Int, { description: '댓글 수' })
  commentCount: number;
}

@ObjectType()
export class ItemPage {
  @Field(() => [Item])
  items: Item[];

  @Field(() => Int, { description: '현재 페이지. 1부터 시작한다.' })
  page: number;

  @Field(() => Int, { description: '전체 페이지 수' })
  totalPages: number;

  @Field(() => Int, { description: '전체 건수' })
  totalCount: number;
}

@ObjectType()
export class FilterOption {
  @Field(() => String, { description: '조건으로 보낼 코드' })
  code: string;

  @Field(() => String, { description: '화면에 보여줄 이름' })
  name: string;
}

@ObjectType()
export class ItemFilters {
  @Field(() => [FilterOption], { description: '시·도' })
  regions: FilterOption[];

  @Field(() => [FilterOption], { description: '관광지의 분류' })
  categories: FilterOption[];
}
