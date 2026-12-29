import { REGION_NAMES } from './region-name.js';

// 주소에 나오는 지명의 종류와 영어 끝 글자
const UNITS = {
  시: 'si',
  군: 'gun',
  구: 'gu',
  읍: 'eup',
  면: 'myeon',
  동: 'dong',
  리: 'ri',
} as const;
type Unit = (typeof UNITS)[keyof typeof UNITS];

export type AddressWord = { unit: Unit | 'road'; word: string };
export type KoreanAddress = {
  // 시·도와 시·군·구. 예: 부산광역시 동구
  area: string;
  words: AddressWord[];
  // 초량로13번길. 초량로는 words에 들어 있다.
  fullRoad: string | null;
  // 건물 번호나 번지
  number: string | null;
};

const PARENTHESES = /\(([^()]*)\)/g;
const NUMBER = /^산?(\d+(?:-\d+)?)/;
const ROAD = /^([가-힣\d·]*?[가-힣\d·](?:대로|로|길))(\d[\d가-힣]*길)?$/;

export function readKoreanAddress(address: string): KoreanAddress {
  const [region = '', ...rest] = address
    .replace(PARENTHESES, ' ')
    .trim()
    .split(/\s+/);
  const result: KoreanAddress = {
    area: region,
    words: [],
    fullRoad: null,
    number: null,
  };
  const tokens = Object.hasOwn(REGION_NAMES, region) ? rest : [region, ...rest];
  for (const token of tokens) {
    const number = NUMBER.exec(token);
    if (number) {
      result.number = number[1];
      // 번호 뒤에는 건물 이름이 온다.
      break;
    }
    const unit = readUnit(token);
    if (unit) {
      result.words.push({ unit, word: token });
      if (unit === 'si' || unit === 'gun' || unit === 'gu') {
        result.area += ` ${token}`;
      }
      continue;
    }
    const road = ROAD.exec(token);
    if (road) {
      result.words.push({ unit: 'road', word: road[1] });
      if (road[2]) result.fullRoad = token;
    }
  }
  // 도로명 주소는 동 이름을 괄호 안에 쓴다. 예: (초량동)
  for (const [, text] of address.matchAll(PARENTHESES)) {
    const word = text.split(',')[0].trim();
    if (readUnit(word) === 'dong') result.words.push({ unit: 'dong', word });
  }
  return result;
}

function readUnit(token: string): Unit | null {
  if (!/^[가-힣]{2,}$/.test(token)) return null;
  return UNITS[token.at(-1) as keyof typeof UNITS] ?? null;
}

export type EnglishAddress = {
  units: Partial<Record<Unit, string>>;
  road: string | null;
  fullRoad: string | null;
  text: string;
};

const ENGLISH_UNIT =
  /^(?:.*\d\s+)?([A-Z][A-Za-z'’-]*-(si|gun|gu|eup|myeon|dong|ri))$/;
const ENGLISH_ROAD =
  /^(?:(?:San\s+)?B?\d[\w-]*\s+)?([A-Z][A-Za-z\d.'’ -]*?(?:daero|ro|gil))(?:\s+(\d[\w -]*gil))?$/;

export function readEnglishAddress(address: string): EnglishAddress {
  const result: EnglishAddress = {
    units: {},
    road: null,
    fullRoad: null,
    text: address,
  };
  for (const part of address.replace(/[()]/g, ',').split(',')) {
    const text = part.trim();
    const unit = ENGLISH_UNIT.exec(text);
    if (unit) {
      result.units[unit[2] as Unit] ??= unit[1];
      continue;
    }
    const road = ENGLISH_ROAD.exec(text);
    if (road && !result.road) {
      result.road = road[1];
      if (road[2]) result.fullRoad = `${road[1]} ${road[2]}`;
    }
  }
  return result;
}
