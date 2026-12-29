import { Language } from '#src/common/language.js';
import { itemFilters, regionCodeOf } from '#src/places/item-labels.js';

describe('지역의 이름을 코드로 되돌리기', () => {
  test('모든 지역의 영어와 한국어 이름이 원래 코드로 돌아온다', () => {
    for (const language of Object.values(Language)) {
      for (const { code, name } of itemFilters(language).regions) {
        expect(regionCodeOf(name)).toBe(code);
      }
    }
  });

  test('이름이 없거나 표에 없으면 null이다', () => {
    expect(regionCodeOf(null)).toBeNull();
    expect(regionCodeOf('Tokyo')).toBeNull();
  });
});
