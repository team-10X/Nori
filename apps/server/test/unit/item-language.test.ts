import { Language } from '#src/common/language.js';
import {
  categoryLabel,
  itemFilters,
  regionLabel,
} from '#src/places/item-labels.js';
import { ItemType } from '#src/places/item.model.js';
import { toVisitInfo } from '#src/places/visit-info.js';

describe('한국어 이름', () => {
  test('지역과 분류의 코드를 한국어 이름으로 바꾼다', () => {
    expect(regionLabel('12', Language.KO)).toBe('전남광주');
    expect(categoryLabel('HS', Language.KO)).toBe('역사');
    expect(regionLabel('99', Language.KO)).toBeNull();
    expect(categoryLabel(null, Language.KO)).toBeNull();
  });

  test('언어가 달라도 고를 항목의 코드와 순서는 같다', () => {
    const codes = (language: Language) => {
      const { regions, categories } = itemFilters(language);
      return [...regions, ...categories].map(({ code }) => code);
    };
    expect(codes(Language.KO)).toEqual(codes(Language.EN));
    expect(itemFilters(Language.KO).regions[0]).toEqual({
      code: '11',
      name: '서울',
    });
  });

  test('방문 정보의 항목 이름도 한국어다', () => {
    const visitInfo = { hours: '종일', closedDays: '월요일', fee: '무료' };
    expect(toVisitInfo(ItemType.ATTRACTION, visitInfo, Language.KO)).toEqual([
      { label: '이용 시간', text: '종일' },
      { label: '쉬는 날', text: '월요일' },
      { label: '요금', text: '무료' },
    ]);
  });
});
