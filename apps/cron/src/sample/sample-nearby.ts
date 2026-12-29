import { ATTRACTION_ID, FESTIVAL_ID } from './sample-ids.js';

// 이 아이템마다 종류별로 한 곳씩 가까이에 놓는다. 서울, 부산, 제주의 축제와 관광지다.
export const NEARBY_ANCHORS: readonly number[] = [
  FESTIVAL_ID,
  FESTIVAL_ID + 1,
  FESTIVAL_ID + 2,
  ATTRACTION_ID,
  ATTRACTION_ID + 1,
  ATTRACTION_ID + 2,
];

export const NEARBY_TYPES = [
  'RESTAURANT',
  'SHOPPING',
  'ACCOMMODATION',
  'CULTURE',
  'LEISURE',
] as const;

type Name = readonly [nameKo: string, nameEn: string];

// NEARBY_ANCHORS와 NEARBY_TYPES의 순서대로 적는다. 영어 이름이 빈 곳은 번역이 없다.
// prettier-ignore
export const NEARBY_NAMES: readonly (readonly Name[])[] = [
  [['종로 손칼국수집', 'Jongno Hand-cut Noodle House'], ['청계 기념품 가게', 'Cheonggye Souvenir Shop'], ['종로 한옥 게스트하우스', 'Jongno Hanok Guesthouse'], ['광화 작은 전시관', 'Gwanghwa Little Exhibition Hall'], ['도심 스케이트 마당', 'Downtown Skating Yard']],
  [['해운대 밀면 식당', 'Haeundae Milmyeon Diner'], ['해변 소품 상점', 'Beachside Goods Store'], ['파도 소리 호텔', 'Wave Sound Hotel'], ['바다 미술 창고', 'Sea Art Warehouse'], ['해변 카약 체험장', 'Beach Kayak Center']],
  [['제주 고기국수 마루', 'Jeju Pork Noodle Table'], ['귤밭 직판장', 'Tangerine Farm Stand'], ['돌담 민박', 'Stone Wall Homestay'], ['탐라 소극장', 'Tamna Little Theater'], ['오름 승마장', 'Oreum Riding Ground']],
  [['궁담 비빔밥', 'Palace Wall Bibimbap'], ['한지 문구점', 'Hanji Stationery'], ['북촌 작은 여관', 'Bukchon Little Inn'], ['골목 공예관', 'Alley Craft House'], ['성곽 자전거 대여소', 'Fortress Bike Rental']],
  [['솔숲 회국수', 'Pine Grove Raw Fish Noodles'], ['등대 기념품점', 'Lighthouse Gift Shop'], ['솔바람 펜션', 'Pine Breeze Pension'], ['해안 사진관 전시실', 'Coastal Photo Gallery'], ['이름만 한글인 서핑 교실', '']],
  [['올레 해물뚝배기', 'Olle Seafood Hot Pot'], ['돌담 옹기 상점', 'Stone Wall Pottery Shop'], ['올레 게스트하우스', 'Olle Guesthouse'], ['번역 없는 마을 문고', ''], ['올레 낚시 체험장', 'Olle Fishing Center']],
];
