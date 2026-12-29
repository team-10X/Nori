import { and, or } from '@nori/database';
import { db } from '#prisma/db.js';
import { Language } from '../common/language.js';

// DB에 저장한 영어 번역의 언어 값
export const TRANSLATION_LANGUAGE = 'en';

// 조건을 적을 때 받는 Place의 칸과 관계. where는 모양이 여러 개라 orderBy에서 꺼낸다.
type PlaceFields = Parameters<
  Extract<
    Parameters<typeof db.orm.public.Place.orderBy>[0],
    (...args: never) => unknown
  >
>[0];

// 영어 화면에는 영어 번역이 있는 아이템만, 한국어 화면에는 숨기지 않은 아이템을 모두 보여준다.
// patterns가 있으면 모든 단어가 한글이나 영어의 이름 또는 주소에 들어 있는 것만 남긴다.
export function isVisible(
  place: PlaceFields,
  language?: Language | null,
  patterns: string[] = [],
) {
  const isShown = place.isHidden.eq(false);
  const matchesKorean = (pattern: string) =>
    or(place.nameKo.ilike(pattern), place.addressKo.ilike(pattern));
  // 단어마다 번역을 따로 찾으면 단어가 많을 때 느려서 한 번에 확인한다.
  const isTranslated = place.translations.some((translation) =>
    and(
      translation.language.eq(TRANSLATION_LANGUAGE),
      ...patterns.map((pattern) =>
        or(
          matchesKorean(pattern),
          translation.name.ilike(pattern),
          translation.address.ilike(pattern),
        ),
      ),
    ),
  );
  if (language !== Language.KO) return and(isShown, isTranslated);
  if (patterns.length === 0) return isShown;
  return and(isShown, or(and(...patterns.map(matchesKorean)), isTranslated));
}
