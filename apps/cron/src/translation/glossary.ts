import {
  type EnglishAddress,
  type KoreanAddress,
  readEnglishAddress,
  readKoreanAddress,
} from './address-word.js';
import { splitTitle, toNameKey } from './english-title.js';

export type KoreanPlace = {
  id: number;
  type: string;
  nameKo: string;
  addressKo: string | null;
  latitude: number | null;
  longitude: number | null;
  regionCode: string | null;
};
export type EnglishPlace = {
  id: number;
  type: string | null;
  title: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  regionCode: string | null;
  modifiedAt: Date;
};
type NamedPlace = EnglishPlace & { name: string };

const HANGUL = /[가-힣]/;
const MAX_DISTANCE_KM = 2;
// 가게 이름은 흔한 낱말과 같을 수 있어 번역문에는 쓰지 않는다.
const TEXT_NAME_TYPES: ReadonlySet<string | null> = new Set([
  'ATTRACTION',
  'CULTURE',
  'LEISURE',
  'FESTIVAL',
]);
// 낱말 뒤에 붙는 조사. 관음도량에서 관음도를 고르지 않게 이 밖의 글자가 오면 다른 말로 본다.
const WORD_END =
  /^(?:에서는|에서|에는|에도|에게|으로|까지|부터|처럼|보다|이나|이며|이다|이란|이라|은|는|이|가|을|를|의|에|와|과|도|로|나|란|라|인|만)?(?![가-힣])/;

// 같은 말을 여러 철자로 썼으면 가장 많이 쓴 것을, 횟수가 같으면 최근 것을 고른다.
class SpellingCounter {
  private readonly counts = new Map<
    string,
    Map<string, { count: number; latest: number }>
  >();

  add(key: string, spelling: string, modifiedAt: Date) {
    const spellings = this.counts.get(key) ?? new Map();
    this.counts.set(key, spellings);
    const { count = 0, latest = 0 } = spellings.get(spelling) ?? {};
    spellings.set(spelling, {
      count: count + 1,
      latest: Math.max(latest, modifiedAt.getTime()),
    });
  }

  pick(key: string): string | undefined {
    return [...(this.counts.get(key) ?? [])]
      .toSorted(([, a], [, b]) => b.count - a.count || b.latest - a.latest)
      .at(0)?.[0];
  }

  // 뜻이 다른 곳일 수 있을 때, 철자가 하나뿐인 것만 고른다.
  pickOnly(key: string): string | undefined {
    return this.counts.get(key)?.size === 1 ? this.pick(key) : undefined;
  }
}

// 영문 관광정보 서비스의 이름과 지명으로 만든 번역 사전
export class Glossary {
  private readonly matches = new Map<number, { id: number; name: string }>();
  private readonly regionCodes = new Map<number, string | null>();
  private readonly addressWords = new SpellingCounter();
  private readonly names = new SpellingCounter();
  private readonly nameList: string[];

  constructor(
    places: readonly KoreanPlace[],
    englishPlaces: readonly EnglishPlace[],
  ) {
    const byName = new Map<string, NamedPlace[]>();
    const names = new Set<string>();
    for (const place of englishPlaces) {
      const title = splitTitle(place.title);
      if (!title) continue;
      const named = { ...place, name: title.english };
      for (const korean of nameVariants(title.korean)) {
        const key = toNameKey(korean);
        if (key) byName.set(key, [...(byName.get(key) ?? []), named]);
        if (
          !TEXT_NAME_TYPES.has(place.type) ||
          !/^[가-힣][가-힣\d ]+$/.test(korean)
        ) {
          continue;
        }
        names.add(korean);
        this.names.add(korean, title.english, place.modifiedAt);
        this.names.add(
          `${place.regionCode} ${korean}`,
          title.english,
          place.modifiedAt,
        );
      }
    }
    // 긴 이름부터 찾아야 짧은 이름이 먼저 걸리지 않는다.
    this.nameList = [...names].toSorted((a, b) => b.length - a.length);

    for (const place of places) {
      this.regionCodes.set(place.id, place.regionCode);
      const candidates = nameVariants(place.nameKo).flatMap(
        (name) => byName.get(toNameKey(name)) ?? [],
      );
      const match = findSamePlace(place, candidates);
      if (!match) continue;
      this.matches.set(place.id, { id: match.id, name: match.name });
      if (place.addressKo && match.address) {
        this.addAddress(
          readKoreanAddress(place.addressKo),
          readEnglishAddress(match.address),
          match.modifiedAt,
        );
      }
    }
  }

  get matchedCount(): number {
    return this.matches.size;
  }

  // 영문 서비스에 있는 장소의 이름
  findOfficialName(id: number): string | undefined {
    return this.matches.get(id)?.name;
  }

  // 같은 장소의 영문 서비스 번호
  findEnglishId(id: number): number | undefined {
    return this.matches.get(id)?.id;
  }

  // 주소에 나오는 지명의 철자. 같은 시·군·구에서 쓴 철자를 먼저 찾는다.
  findAddressWords(addressKo: string): Record<string, string> {
    const { area, words, fullRoad } = readKoreanAddress(addressKo);
    const found: Record<string, string> = {};
    const officialRoad =
      fullRoad && this.addressWords.pick(`${area} ${fullRoad}`);
    for (const { unit, word } of words) {
      if (unit === 'road' && officialRoad) {
        found[fullRoad] = officialRoad;
        continue;
      }
      const spelling =
        this.addressWords.pick(`${area} ${word}`) ??
        this.addressWords.pick(word);
      if (spelling) found[word] = spelling;
    }
    return found;
  }

  // 글에 나오는 관광지 이름. 이름이 같은 다른 곳이 있으면 같은 시·도의 것만 쓴다.
  findNames(id: number, text: string): Record<string, string> {
    const regionCode = this.regionCodes.get(id);
    const found: Record<string, string> = {};
    let rest = text;
    for (const name of this.nameList) {
      if (!rest.includes(name)) continue;
      const pieces = rest.split(name);
      const isWord = pieces
        .slice(1)
        .some(
          (after, index) =>
            !HANGUL.test(pieces[index].at(-1) ?? '') && WORD_END.test(after),
        );
      if (!isWord) continue;
      const spelling =
        this.names.pick(`${regionCode} ${name}`) ?? this.names.pickOnly(name);
      if (!spelling) continue;
      found[name] = spelling;
      rest = pieces.join('|');
    }
    return found;
  }

  private addAddress(
    korean: KoreanAddress,
    english: EnglishAddress,
    modifiedAt: Date,
  ) {
    // 번호가 다르면 옮기기 전의 주소처럼 다른 주소일 수 있다.
    if (korean.number && !hasNumber(english.text, korean.number)) return;

    const add = (word: string, spelling: string | null | undefined) => {
      if (!spelling) return;
      this.addressWords.add(word, spelling, modifiedAt);
      this.addressWords.add(`${korean.area} ${word}`, spelling, modifiedAt);
    };
    for (const { unit, word } of korean.words) {
      if (unit !== 'road') {
        add(word, english.units[unit]);
      } else if (
        Boolean(korean.fullRoad) === Boolean(english.fullRoad) &&
        isSameRoad(word, english.road)
      ) {
        add(word, english.road);
        if (korean.fullRoad && isSameRoad(korean.fullRoad, english.fullRoad)) {
          add(korean.fullRoad, english.fullRoad);
        }
      }
    }
  }
}

export const EMPTY_GLOSSARY = new Glossary([], []);

// 반야사(수원)은 반야사로도 찾는다.
function nameVariants(name: string): string[] {
  return [...new Set([name.trim(), name.replace(/\([^()]*\)/g, '').trim()])];
}

function findSamePlace(
  place: KoreanPlace,
  candidates: readonly NamedPlace[],
): NamedPlace | undefined {
  // 축제는 여는 곳이 바뀌거나 여러 곳이어서 이름만 본다.
  if (place.type === 'FESTIVAL') {
    return candidates.find(({ type }) => type === 'FESTIVAL');
  }
  return candidates
    .filter(({ type }) => type !== 'FESTIVAL')
    .map((candidate) => ({ candidate, distance: distanceKm(place, candidate) }))
    .filter(({ distance }) => distance <= MAX_DISTANCE_KM)
    .toSorted(
      (a, b) =>
        Number(b.candidate.type === place.type) -
          Number(a.candidate.type === place.type) || a.distance - b.distance,
    )
    .at(0)?.candidate;
}

type Point = { latitude: number | null; longitude: number | null };

// 가까운 두 곳의 거리만 재므로 지구를 평평하게 보고 계산한다.
function distanceKm(a: Point, b: Point): number {
  if (!a.latitude || !a.longitude || !b.latitude || !b.longitude) {
    return Infinity;
  }
  const kmPerDegree = 111.2;
  const y = (a.latitude - b.latitude) * kmPerDegree;
  const x =
    (a.longitude - b.longitude) *
    kmPerDegree *
    Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(x, y);
}

function hasNumber(text: string, number: string): boolean {
  return new RegExp(`(?<![\\d-])${number}(?![\\d-])`).test(text);
}

// 대로, 로, 길이 같고 번호도 같은 도로인지 본다.
function isSameRoad(korean: string, english: string | null): boolean {
  if (!english) return false;
  // 해운대로는 Haeundae-ro, 강남대로는 Gangnam-daero처럼 붙임표의 자리가 다르다.
  const ending = korean.endsWith('대로')
    ? /dae-?ro$/
    : korean.endsWith('로')
      ? /ro$/
      : /gil$/;
  const numbers = (text: string) => (text.match(/\d+/g) ?? []).join(' ');
  return ending.test(english) && numbers(korean) === numbers(english);
}
