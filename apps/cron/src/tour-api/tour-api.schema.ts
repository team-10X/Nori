import { z } from 'zod';
import { cleanText, extractUrl } from './clean-text.js';

const TYPE_BY_CONTENT_TYPE_ID = {
  '12': 'ATTRACTION',
  '14': 'CULTURE',
  '15': 'FESTIVAL',
  '25': 'TRAVEL_COURSE',
  '28': 'LEISURE',
  '32': 'ACCOMMODATION',
  '38': 'SHOPPING',
  '39': 'RESTAURANT',
} as const;

// 영문 서비스는 같은 종류에 다른 번호를 쓴다. 77은 교통이다.
const ENGLISH_TYPE_BY_ID: Readonly<Record<string, TourPlaceType | undefined>> =
  {
    '75': 'LEISURE',
    '76': 'ATTRACTION',
    '78': 'CULTURE',
    '79': 'SHOPPING',
    '80': 'ACCOMMODATION',
    '82': 'RESTAURANT',
    '85': 'FESTIVAL',
  };

export type TourPlaceType =
  (typeof TYPE_BY_CONTENT_TYPE_ID)[keyof typeof TYPE_BY_CONTENT_TYPE_ID];

export const CONTENT_TYPE_ID = { ATTRACTION: '12', FESTIVAL: '15' } as const;

const requiredText = z.coerce.string().trim().min(1);

// TourAPI는 정보가 없는 항목을 빈 글자로 준다.
const optionalText = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value) => String(value ?? '').trim() || null);

// 사람이 읽는 긴 글. HTML이 섞여 있을 수 있다.
const longText = optionalText.transform((value) =>
  value === null ? null : cleanText(value),
);

const url = optionalText.transform((value) =>
  value === null ? null : extractUrl(value),
);

const coordinate = optionalText.transform((value) => Number(value) || null);

// 20261224 -> 2026-12-24
const date = z.coerce
  .string()
  .regex(/^\d{8}$/)
  .transform((value) => value.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'));

// 한국 시간 20261224093000 -> Date
const dateTime = z.coerce
  .string()
  .regex(/^\d{14}$/)
  .transform(
    (value) =>
      new Date(
        value.replace(
          /(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/,
          '$1-$2-$3T$4:$5:$6+09:00',
        ),
      ),
  );

// 번호가 비어 있는 장소도 있다. 부르는 쪽에서 건너뛸 수 있게 null로 둔다.
const contentId = optionalText
  .transform((value) => (value === null ? null : Number(value)))
  .pipe(z.number().int().positive().nullable());

const placeItemSchema = z.object({
  contentid: contentId,
  contenttypeid: z.coerce
    .string()
    .pipe(z.enum(Object.keys(TYPE_BY_CONTENT_TYPE_ID) as ['12'])),
  title: requiredText,
  addr1: optionalText,
  addr2: optionalText,
  mapx: coordinate,
  mapy: coordinate,
  lDongRegnCd: optionalText,
  lDongSignguCd: optionalText,
  lclsSystm1: optionalText,
  lclsSystm2: optionalText,
  lclsSystm3: optionalText,
  firstimage: optionalText,
  cpyrhtDivCd: optionalText,
  modifiedtime: dateTime,
  showflag: optionalText,
});

export const englishPlaceSchema = z
  .object({
    contentid: z.coerce.number().int(),
    contenttypeid: z.coerce.string(),
    title: requiredText,
    addr1: optionalText,
    mapx: coordinate,
    mapy: coordinate,
    lDongRegnCd: optionalText,
    modifiedtime: dateTime,
  })
  .transform((item) => ({
    id: item.contentid,
    type: ENGLISH_TYPE_BY_ID[item.contenttypeid] ?? null,
    title: item.title,
    address: item.addr1,
    latitude: item.mapy,
    longitude: item.mapx,
    regionCode: item.lDongRegnCd,
    modifiedAt: item.modifiedtime,
  }));

function toPlace(item: z.output<typeof placeItemSchema>) {
  return {
    id: item.contentid,
    type: TYPE_BY_CONTENT_TYPE_ID[item.contenttypeid] as TourPlaceType,
    name: item.title,
    address: [item.addr1, item.addr2].filter(Boolean).join(' ') || null,
    latitude: item.mapy,
    longitude: item.mapx,
    regionCode: item.lDongRegnCd,
    sigunguCode: item.lDongSignguCd,
    category1: item.lclsSystm1,
    category2: item.lclsSystm2,
    category3: item.lclsSystm3,
    imageUrl: item.firstimage,
    imageCopyright: item.cpyrhtDivCd,
    modifiedAt: item.modifiedtime,
    isHidden: item.showflag === '0',
  };
}

export const placeSchema = placeItemSchema.transform(toPlace);

// 축제 조회는 화면에 보이는 축제만 주고, 장소 정보와 기간이 함께 들어 있다.
export const festivalSchema = placeItemSchema
  .extend({ eventstartdate: date, eventenddate: date })
  .transform((item) => ({
    ...toPlace(item),
    startDate: item.eventstartdate,
    endDate: item.eventenddate,
  }));

export const commonSchema = z
  .object({
    overview: longText,
    homepage: url,
    tel: longText,
  })
  .transform((item) => ({
    description: item.overview,
    homepageUrl: item.homepage,
    contact: item.tel,
  }));

export const attractionIntroSchema = z
  .object({
    usetime: longText,
    restdate: longText,
    parking: longText,
    infocenter: longText,
  })
  .transform((item) => ({
    hours: item.usetime,
    closedDays: item.restdate,
    parking: item.parking,
    contact: item.infocenter,
  }));

export const festivalIntroSchema = z
  .object({
    eventplace: longText,
    playtime: longText,
    usetimefestival: longText,
  })
  .transform((item) => ({
    venue: item.eventplace,
    hours: item.playtime,
    fee: item.usetimefestival,
  }));

export const infoSchema = z
  .object({ infoname: optionalText, infotext: longText })
  .transform((item) => ({ name: item.infoname, text: item.infotext }));

export const imageSchema = z
  .object({ originimgurl: requiredText, cpyrhtDivCd: optionalText })
  .transform((item) => ({
    url: item.originimgurl,
    copyright: item.cpyrhtDivCd,
  }));

type WithId<T> = Omit<T, 'id'> & { id: number };
export type TourPlace = WithId<z.output<typeof placeSchema>>;
export type TourFestival = WithId<z.output<typeof festivalSchema>>;

// 결과가 없으면 items가 목록이 아니라 빈 글자로 온다.
export const bodySchema = z.object({
  // 빈 글자와 null은 숫자로 바꾸면 0이 되므로 먼저 거른다.
  totalCount: z
    .union([z.number(), z.string().min(1)])
    .pipe(z.coerce.number<string | number>().int().nonnegative()),
  items: z.union([
    z.object({ item: z.array(z.unknown()) }).transform(({ item }) => item),
    z.literal('').transform((): unknown[] => []),
  ]),
});
