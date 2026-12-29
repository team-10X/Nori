import { findMixedWords } from '#src/translation/mixed-word-check.js';
import { hasRegionName } from '#src/translation/region-name.js';
import { findWrongRoadNumbers } from '#src/translation/road-number-check.js';

describe('주소의 길 번호 검사', () => {
  test.each([
    ['초량로13번길 53', '53 Choryang-ro 13beon-gil', []],
    // 영문 서비스에서 띄어 쓴 표기
    ['덕이로154번길 28', '28 Deogi-ro 154 beon-gil', []],
    ['방포1길 40', '40 Bangpo 1-gil', []],
    ['해등로32가길 17', '17 Haedeung-ro 32ga-gil', []],
    ['정조로 13', '13 Jeongjo-ro', []],
    ['초량로13번길 53', '53 Choryang-ro 13-gil', ['13번길']],
    ['방포1길 40', '40 Bangpo 1beon-gil', ['1길']],
    ['초량로13번길 53', '53 Choryang-ro 113beon-gil', ['13번길']],
  ])('%s: %s', (korean, english, wrong) => {
    expect(findWrongRoadNumbers(korean, english)).toEqual(wrong);
  });
});

describe('주소의 시·도 이름 검사', () => {
  test.each([
    [
      '전남광주통합특별시 동구 서석로 89',
      '89 Seoseok-ro, Dong-gu, Jeonnam-Gwangju Special Metropolitan City',
    ],
    [
      '강원특별자치도 태백시 연화산길 155',
      '155 Yeonhwasan-gil, Taebaek-si, Gangwon-do',
    ],
    [
      '부산광역시 해운대구 센텀서로 20 앞',
      '20 Centumseo-ro, Haeundae-gu, Busan, in front of the park',
    ],
    // 줄여 쓴 시·도는 정해진 이름이 없다.
    ['경남 거제시 옥포로 1', '1 Okpo-ro, Geoje-si, Gyeongnam'],
    ['', ''],
  ])('맞는 이름은 통과한다: %s', (korean, english) => {
    expect(hasRegionName(korean, english)).toBe(true);
  });

  test.each([
    // 시험 번역에서 실제로 나온 오류
    [
      '전남광주통합특별시 동구 서석로 89',
      '89 Seoseok-ro, Dong-gu, Jennam-Gwangju',
    ],
    ['경상남도 거제시 옥포로 1', '1 Okpo-ro, Geoje-si, Gyeongsangbuk-do'],
    ['서울특별시 중구 장충단로 198', '198 Jangchungdan-ro, Jung-gu'],
    ['제주특별자치도 제주시 광산로 942', '942 Gwangsan-ro, Jeju-si'],
  ])('틀리거나 빠진 이름을 찾는다: %s', (korean, english) => {
    expect(hasRegionName(korean, english)).toBe(false);
  });
});

describe('영어와 한글이 섞인 말 검사', () => {
  test.each([
    ['경복궁은 궁궐이다.', 'Gyeongbokgung Palace (경복궁) is a palace.'],
    ['경복궁은 궁궐이다.', 'Gyeongbokgung(경복궁) is a palace.'],
    ['N서울타워에 오른다.', 'Go up N Seoul Tower (N서울타워).'],
  ])('괄호 안의 원문은 통과한다: %s', (source, english) => {
    expect(findMixedWords(source, english)).toEqual([]);
  });

  test.each([
    ['육조거리가 있다.', 'the wide Yukjo-g거리 street', ['Yukjo-g거리']],
    ['건청궁을 지었다.', 'Geoncheonggung (건청gung)', ['건청gung']],
    ['높이 30m의 탑', 'a tower 30m의 high', ['m의']],
  ])('섞인 말을 찾는다: %s', (source, english, words) => {
    expect(findMixedWords(source, english)).toEqual(words);
  });
});
