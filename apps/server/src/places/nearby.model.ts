import {
  Field,
  Float,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

// 근처 장소로 보여주는 종류. 화면의 탭과 같은 순서로 적는다.
export enum NearbyPlaceType {
  RESTAURANT = 'RESTAURANT',
  SHOPPING = 'SHOPPING',
  ACCOMMODATION = 'ACCOMMODATION',
  ATTRACTION = 'ATTRACTION',
  CULTURE = 'CULTURE',
  LEISURE = 'LEISURE',
}

registerEnumType(NearbyPlaceType, { name: 'NearbyPlaceType' });

@ObjectType()
export class NearbyPlace {
  @Field(() => Int, { description: 'TourAPI 콘텐츠 ID' })
  id: number;

  @Field(() => NearbyPlaceType)
  type: NearbyPlaceType;

  @Field(() => String, { description: '고른 언어의 이름' })
  name: string;

  @Field(() => String, { description: '한글 이름' })
  nameKo: string;

  @Field(() => String, { nullable: true, description: '대표 사진의 주소' })
  imageUrl: string | null;

  @Field(() => Int, { description: '아이템까지의 직선거리. 미터' })
  distance: number;

  @Field(() => Float, { description: '위도' })
  latitude: number;

  @Field(() => Float, { description: '경도' })
  longitude: number;
}

@ObjectType()
export class NearbyPlaces {
  @Field(() => [NearbyPlaceType], {
    description:
      '5km 안에 한 곳이라도 있는 종류. 고른 종류와 상관없이 모두 담는다.',
  })
  types: NearbyPlaceType[];

  @Field(() => [NearbyPlace], { description: '가까운 순으로 12곳까지' })
  places: NearbyPlace[];
}
