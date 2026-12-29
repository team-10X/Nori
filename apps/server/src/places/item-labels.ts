import { Language } from '../common/language.js';

// TourAPI의 코드와 화면에 보여줄 이름. 영어 이름은 임시로 정한 것이다.
// 코드와 이름은 docs/04_development/API_CONTRACT.md의 표를 따른다.

type Labels = ReadonlyMap<string, Readonly<Record<Language, string>>>;

const REGION_LABELS: Labels = new Map([
  ['11', { EN: 'Seoul', KO: '서울' }],
  ['26', { EN: 'Busan', KO: '부산' }],
  ['27', { EN: 'Daegu', KO: '대구' }],
  ['28', { EN: 'Incheon', KO: '인천' }],
  ['30', { EN: 'Daejeon', KO: '대전' }],
  ['31', { EN: 'Ulsan', KO: '울산' }],
  ['36110', { EN: 'Sejong', KO: '세종' }],
  ['41', { EN: 'Gyeonggi', KO: '경기' }],
  ['51', { EN: 'Gangwon', KO: '강원' }],
  ['43', { EN: 'Chungbuk', KO: '충북' }],
  ['44', { EN: 'Chungnam', KO: '충남' }],
  ['52', { EN: 'Jeonbuk', KO: '전북' }],
  ['12', { EN: 'Jeonnam-Gwangju', KO: '전남광주' }],
  ['47', { EN: 'Gyeongbuk', KO: '경북' }],
  ['48', { EN: 'Gyeongnam', KO: '경남' }],
  ['50', { EN: 'Jeju', KO: '제주' }],
]);

const CATEGORY_LABELS: Labels = new Map([
  ['HS', { EN: 'History', KO: '역사' }],
  ['NA', { EN: 'Nature', KO: '자연' }],
  ['VE', { EN: 'Culture', KO: '문화' }],
  ['EX', { EN: 'Experience', KO: '체험' }],
]);

// 필터에서 고를 항목. 표에 적은 순서대로 돌려준다.
export function itemFilters(language?: Language | null) {
  return {
    regions: toOptions(REGION_LABELS, language),
    categories: toOptions(CATEGORY_LABELS, language),
  };
}

function toOptions(labels: Labels, language?: Language | null) {
  return [...labels].map(([code, names]) => ({
    code,
    name: names[language ?? Language.EN],
  }));
}

// 코드가 없거나 표에 없으면 null을 돌려준다. 화면에서는 그 정보만 뺀다.
export function regionLabel(
  code: string | null,
  language?: Language | null,
): string | null {
  return REGION_LABELS.get(code ?? '')?.[language ?? Language.EN] ?? null;
}

// 이름마다 코드가 하나라, 어느 언어의 이름이든 코드로 되돌릴 수 있다.
export function regionCodeOf(label: string | null): string | null {
  const found = [...REGION_LABELS].find(
    ([, { EN, KO }]) => label === EN || label === KO,
  );
  return found?.[0] ?? null;
}

export function categoryLabel(
  code: string | null,
  language?: Language | null,
): string | null {
  return CATEGORY_LABELS.get(code ?? '')?.[language ?? Language.EN] ?? null;
}
