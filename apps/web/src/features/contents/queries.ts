import { graphql } from '@/gql';

// 목록과 카드에 필요한 값. 사진 목록(photos)은 아이템마다 DB를 따로 읽어서 넣지 않는다.
export const ItemSummaryFragment = graphql(`
  fragment ItemSummary on Item {
    id
    type
    name
    nameKo
    region
    regionCode
    description
    imageUrl
    startDate
    endDate
    status
  }
`);

// 하트를 함께 보여 주는 목록. isLiked는 로그인한 회원의 것이라 로그인 정보를 보내야 맞는다.
export const ItemWithLikesFragment = graphql(`
  fragment ItemWithLikes on Item {
    ...ItemSummary
    isLiked
    likeCount
  }
`);

export const FestivalsDocument = graphql(`
  query Festivals(
    $language: Language!
    $search: String
    $status: FestivalStatus
    $regions: [String!]
    $from: String
    $to: String
    $page: Int!
    $pageSize: Int!
  ) {
    festivals(
      language: $language
      search: $search
      status: $status
      regions: $regions
      from: $from
      to: $to
      page: $page
      pageSize: $pageSize
    ) {
      totalCount
      page
      totalPages
      items {
        ...ItemWithLikes
      }
    }
  }
`);

export const AttractionsDocument = graphql(`
  query Attractions(
    $language: Language!
    $search: String
    $regions: [String!]
    $page: Int!
    $pageSize: Int!
  ) {
    attractions(
      language: $language
      search: $search
      regions: $regions
      page: $page
      pageSize: $pageSize
    ) {
      totalCount
      page
      totalPages
      items {
        ...ItemWithLikes
      }
    }
  }
`);

// 로그인한 회원이 하트를 누른 것. 최근에 누른 순이고 끝난 축제도 들어 있다.
export const LikedItemsDocument = graphql(`
  query LikedItems(
    $type: ItemType!
    $language: Language!
    $page: Int!
    $pageSize: Int!
  ) {
    likedItems(
      type: $type
      language: $language
      page: $page
      pageSize: $pageSize
    ) {
      totalCount
      page
      totalPages
      items {
        ...ItemWithLikes
      }
    }
  }
`);

export const ItemDocument = graphql(`
  query Item($id: Int!, $language: Language!) {
    item(id: $id, language: $language) {
      ...ItemSummary
    }
  }
`);

// 상세 화면. 영어 화면에서는 국문 원문도 함께 받는다.
export const ItemDetailDocument = graphql(`
  query ItemDetail($id: Int!, $language: Language!, $withOriginal: Boolean!) {
    item(id: $id, language: $language) {
      ...ItemWithLikes
      address
      homepageUrl
      latitude
      longitude
      averageRating
      commentCount
      visitInfo {
        label
        text
      }
      photos {
        url
        copyright
      }
    }
    original: item(id: $id, language: KO) @include(if: $withOriginal) {
      description
    }
  }
`);

// 지역 필터 옆에 보여 줄 지역별 개수(지역 조건만 뺀 나머지 조건 기준)
export const FestivalRegionCountsDocument = graphql(`
  query FestivalRegionCounts(
    $language: Language!
    $search: String
    $status: FestivalStatus
    $from: String
    $to: String
  ) {
    festivalRegionCounts(
      language: $language
      search: $search
      status: $status
      from: $from
      to: $to
    ) {
      code
      count
    }
  }
`);

export const AttractionRegionCountsDocument = graphql(`
  query AttractionRegionCounts($language: Language!, $search: String) {
    attractionRegionCounts(language: $language, search: $search) {
      code
      count
    }
  }
`);

// 상세의 "주변 갈 만한 곳": 가까운 장소와 거리
export const NearbyPlacesDocument = graphql(`
  query NearbyPlaces($itemId: Int!, $language: Language!) {
    nearbyPlaces(itemId: $itemId, language: $language) {
      places {
        id
        type
        name
        nameKo
        imageUrl
        distance
      }
    }
  }
`);

// 메인의 지역 지도에 찍을 진행 중인 행사의 위치
export const OngoingFestivalSpotsDocument = graphql(`
  query OngoingFestivalSpots(
    $language: Language!
    $page: Int!
    $pageSize: Int!
  ) {
    festivals(
      language: $language
      status: ONGOING
      page: $page
      pageSize: $pageSize
    ) {
      totalPages
      items {
        id
        name
        regionCode
        latitude
        longitude
      }
    }
  }
`);

// sitemap에 담을 상세 주소
export const FestivalIdsDocument = graphql(`
  query FestivalIds($language: Language!, $page: Int!, $pageSize: Int!) {
    festivals(language: $language, page: $page, pageSize: $pageSize) {
      totalPages
      items {
        id
      }
    }
  }
`);

export const AttractionIdsDocument = graphql(`
  query AttractionIds($language: Language!, $page: Int!, $pageSize: Int!) {
    attractions(language: $language, page: $page, pageSize: $pageSize) {
      totalPages
      items {
        id
      }
    }
  }
`);
