import { hashSource } from '../sync/source-hash.js';
import { ATTRACTION_ID, FESTIVAL_ID, NEARBY_ID } from './sample-ids.js';
import {
  ATTRACTIONS,
  FESTIVALS,
  type SampleAttraction,
  type SampleFestival,
  type Variant,
} from './sample-items.js';
import { NEARBY_ANCHORS, NEARBY_NAMES, NEARBY_TYPES } from './sample-nearby.js';
import { REGIONS, type RegionCode } from './sample-regions.js';

// 웹 앱에 있는 고정 이미지. 서버는 주소를 바꾸지 않고 그대로 준다.
const PHOTOS = [
  '/images/hero-3.jpg',
  '/images/coast-band.jpg',
  '/images/list-hero.jpg',
  '/images/adieu-2026.jpg',
  '/images/adieu-2026-band.jpg',
];

// 샘플은 상세 정보와 번역을 이미 받은 것으로 두어, 수집 명령이 TourAPI와 Gemini를 부르지 않게 한다.
const MODIFIED_AT = Date.parse('2026-01-01T00:00:00+09:00');
// 번역하지 않는 샘플은 더 시도하지 않는 횟수로 둔다.
const GIVEN_UP_FAILURES = 3;
const DAY_MS = 86_400_000;

type PlaceType = 'FESTIVAL' | 'ATTRACTION' | (typeof NEARBY_TYPES)[number];

type Text = {
  name: string;
  address: string | null;
  description: string | null;
  visitInfo: Record<string, string> | null;
};

type PlaceInput = {
  id: number;
  type: PlaceType;
  regionCode: RegionCode;
  ko: Text;
  // null이면 영어 번역이 없다.
  en: Text | null;
  latitude: number;
  longitude: number;
  category1: string | null;
  startDate: string | null;
  endDate: string | null;
  variant?: Variant;
};

// today는 YYYY-MM-DD인 한국 날짜다. 축제 기간은 이날부터 센다.
export function buildSamplePlaces(today: string) {
  const items = [
    ...FESTIVALS.map((festival, index) =>
      toFestival(festival, FESTIVAL_ID + index, today),
    ),
    ...ATTRACTIONS.map((attraction, index) =>
      toAttraction(attraction, ATTRACTION_ID + index),
    ),
  ];
  // 근처 장소는 기준 아이템에서 2km 안에 놓는다.
  const nearby = NEARBY_ANCHORS.flatMap((anchorId, anchorIndex) => {
    const anchor = items.find(({ id }) => id === anchorId)!;
    return NEARBY_TYPES.map((type, typeIndex) =>
      toNearby(anchor, type, anchorIndex, typeIndex),
    );
  });
  return [...items, ...nearby].map(toRows);
}

function toFestival(
  [
    region,
    nameKo,
    nameEn,
    topicKo,
    topicEn,
    start,
    end,
    variant,
  ]: SampleFestival,
  id: number,
  today: string,
): PlaceInput {
  const phone = `000-0000-${String(id % 10_000).padStart(4, '0')}`;
  return {
    id,
    type: 'FESTIVAL',
    regionCode: region,
    ...spot(region, id),
    ...texts(id, variant, region, {
      nameKo,
      nameEn,
      descriptionKo: `${topicKo} 즐기는 가상의 축제입니다. 화면 확인용 샘플 데이터이며 실제로 열리지 않습니다.`,
      descriptionEn: `A made-up festival featuring ${topicEn}. This is sample data for checking the screens and does not take place.`,
      visitInfoKo: {
        venue: `${REGIONS[region][0]} 샘플 광장`,
        hours: '11:00 ~ 21:00',
        fee: id % 2 === 0 ? '무료' : '성인 5,000원',
        contact: phone,
      },
      visitInfoEn: {
        venue: `Sample Square, ${REGIONS[region][1]}`,
        hours: '11:00 - 21:00',
        fee: id % 2 === 0 ? 'Free' : 'Adults KRW 5,000',
        contact: phone,
      },
    }),
    category1: null,
    startDate: shiftDate(today, start),
    endDate: shiftDate(today, end),
    variant,
  };
}

function toAttraction(
  [
    region,
    nameKo,
    nameEn,
    topicKo,
    topicEn,
    category,
    variant,
  ]: SampleAttraction,
  id: number,
): PlaceInput {
  const phone = `000-0000-${String(id % 10_000).padStart(4, '0')}`;
  return {
    id,
    type: 'ATTRACTION',
    regionCode: region,
    ...spot(region, id),
    ...texts(id, variant, region, {
      nameKo,
      nameEn,
      descriptionKo: `${topicKo} 만날 수 있는 가상의 여행지입니다. 화면 확인용 샘플 데이터입니다.`,
      descriptionEn: `A made-up place known for ${topicEn}. This is sample data for checking the screens.`,
      visitInfoKo: {
        hours: '09:00 ~ 18:00',
        closedDays: '매주 월요일',
        fee: id % 2 === 0 ? '무료' : '성인 3,000원',
        parking: '주차 가능',
        contact: phone,
      },
      visitInfoEn: {
        hours: '09:00 - 18:00',
        closedDays: 'Mondays',
        fee: id % 2 === 0 ? 'Free' : 'Adults KRW 3,000',
        parking: 'Parking available',
        contact: phone,
      },
    }),
    category1: category,
    startDate: null,
    endDate: null,
    variant,
  };
}

function toNearby(
  anchor: PlaceInput,
  type: (typeof NEARBY_TYPES)[number],
  anchorIndex: number,
  typeIndex: number,
): PlaceInput {
  const index = anchorIndex * NEARBY_TYPES.length + typeIndex;
  const id = NEARBY_ID + index;
  const [nameKo, nameEn] = NEARBY_NAMES[anchorIndex][typeIndex];
  const [addressKo, addressEn] = REGIONS[anchor.regionCode];
  const text = { description: null, visitInfo: null };
  return {
    id,
    type,
    regionCode: anchor.regionCode,
    ko: {
      ...text,
      name: `[샘플] ${nameKo}`,
      address: `${addressKo} 샘플길 ${index + 1}`,
    },
    en: nameEn
      ? {
          ...text,
          name: `[Sample] ${nameEn}`,
          address: `${index + 1} Sample-gil, ${addressEn}`,
        }
      : null,
    latitude: anchor.latitude + 0.002 * (typeIndex + 1),
    longitude: anchor.longitude + 0.001 * (anchorIndex + 1),
    category1: null,
    startDate: null,
    endDate: null,
    // 여섯 곳마다 한 곳은 사진이 없다.
    variant: index % 6 === 5 ? 'noPhoto' : undefined,
  };
}

// 같은 시·도의 아이템이 지도에서 겹치지 않게 번호마다 조금씩 떨어뜨린다.
// 관광지는 축제보다 동쪽에 놓는다.
function spot(region: RegionCode, id: number) {
  const [, , latitude, longitude] = REGIONS[region];
  const step = id % 100;
  return {
    latitude: latitude + step * 0.0004,
    longitude:
      longitude + (step % 5) * 0.002 + (id >= ATTRACTION_ID ? 0.008 : 0),
  };
}

function texts(
  id: number,
  variant: Variant | undefined,
  region: RegionCode,
  source: {
    nameKo: string;
    nameEn: string;
    descriptionKo: string;
    descriptionEn: string;
    visitInfoKo: Record<string, string>;
    visitInfoEn: Record<string, string>;
  },
): Pick<PlaceInput, 'ko' | 'en'> {
  const isBlank = variant === 'blank';
  const [addressKo, addressEn] = REGIONS[region];
  const number = (id % 100) + 1;
  return {
    ko: {
      name: `[샘플] ${source.nameKo}`,
      address: isBlank ? null : `${addressKo} 샘플로 ${number}`,
      description: isBlank ? null : source.descriptionKo,
      visitInfo: isBlank ? null : source.visitInfoKo,
    },
    en:
      variant === 'untranslated'
        ? null
        : {
            name: `[Sample] ${source.nameEn}`,
            address: isBlank ? null : `${number} Sample-ro, ${addressEn}`,
            description: isBlank ? null : source.descriptionEn,
            visitInfo: isBlank ? null : source.visitInfoEn,
          },
  };
}

// DB의 Place, PlaceTranslation, PlaceImage에 넣을 값으로 바꾼다.
function toRows(input: PlaceInput) {
  const { id, variant, ko, en } = input;
  const order = id % PHOTOS.length;
  const photo = (offset: number) => ({
    url: PHOTOS[(order + offset) % PHOTOS.length],
    copyright: (id + offset) % 2 === 0 ? 'Type1' : 'Type3',
  });
  const cover = variant === 'noPhoto' || variant === 'blank' ? null : photo(0);
  const modifiedAt = new Date(MODIFIED_AT - (id % 1000) * DAY_MS);
  const source = {
    nameKo: ko.name,
    addressKo: ko.address,
    descriptionKo: ko.description,
    visitInfoKo: ko.visitInfo,
  };
  const sourceHash = hashSource(source);

  return {
    place: {
      id,
      type: input.type,
      ...source,
      homepageUrl: null,
      latitude: input.latitude,
      longitude: input.longitude,
      regionCode: input.regionCode,
      sigunguCode: null,
      category1: input.category1,
      category2: null,
      category3: null,
      imageUrl: cover?.url ?? null,
      imageCopyright: cover?.copyright ?? null,
      startDate: input.startDate,
      endDate: input.endDate,
      isHidden: variant === 'hidden',
      sourceModifiedAt: modifiedAt,
      detailModifiedAt: modifiedAt,
      sourceHash,
      translationFailures: en ? 0 : GIVEN_UP_FAILURES,
    },
    translation: en ? { ...en, sourceHash } : null,
    images:
      variant === 'manyPhotos'
        ? [1, 2, 3, 4].map((offset) => ({
            placeId: id,
            ...photo(offset),
            sortOrder: offset - 1,
          }))
        : [],
  };
}

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}
