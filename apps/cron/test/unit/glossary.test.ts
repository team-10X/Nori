import { splitTitle } from '#src/translation/english-title.js';
import {
  type EnglishPlace,
  Glossary,
  type KoreanPlace,
} from '#src/translation/glossary.js';

const place = (id: number, change: Partial<KoreanPlace> = {}): KoreanPlace => ({
  id,
  type: 'ATTRACTION',
  nameKo: `장소${id}`,
  addressKo: null,
  latitude: 35.1,
  longitude: 129.0,
  regionCode: '26',
  ...change,
});
const english = (
  title: string,
  change: Partial<EnglishPlace> = {},
): EnglishPlace => ({
  id: 1,
  type: 'ATTRACTION',
  title,
  address: null,
  latitude: 35.1,
  longitude: 129.0,
  regionCode: '26',
  modifiedAt: new Date('2026-01-01'),
  ...change,
});

describe('영문 서비스의 이름 나누기', () => {
  test.each([
    ['Gyeongbokgung Palace (경복궁)', '경복궁', 'Gyeongbokgung Palace'],
    [
      '추암조각공원 (Chuam Sculpture Park)',
      '추암조각공원',
      'Chuam Sculpture Park',
    ],
    ['Lime Hotel / 라임호텔', '라임호텔', 'Lime Hotel'],
    [
      'Busan Beomeosa Temple (범어사(부산))',
      '범어사(부산)',
      'Busan Beomeosa Temple',
    ],
    [
      'Lynn - Incheon Branch [Tax Refund Shop]  (린 인천)(린 인천점)',
      '린 인천점',
      'Lynn - Incheon Branch',
    ],
    ['NOS7 [Tax Refund Shop](NOS7)', 'NOS7', 'NOS7'],
    [
      'Chodo Island (Yeosu) [National Geopark] (초도(여수))',
      '초도(여수)',
      'Chodo Island (Yeosu)',
    ],
  ])('%s', (title, korean, name) => {
    expect(splitTitle(title)).toEqual({ korean, english: name });
  });

  test('한글 이름을 알 수 없으면 쓰지 않는다', () => {
    expect(splitTitle('F1963')).toBeNull();
  });
});

describe('장소의 공식 이름', () => {
  const nameOf = (korean: KoreanPlace, ...list: EnglishPlace[]) =>
    new Glossary([korean], list).findOfficialName(korean.id);

  test('띄어쓰기가 달라도 이름이 같고 가까우면 같은 장소로 본다', () => {
    expect(
      nameOf(
        place(1, { nameKo: '우암동 도시숲' }),
        english('Uam-dong Urban Forest (우암동도시숲)', { latitude: 35.11 }),
      ),
    ).toBe('Uam-dong Urban Forest');
  });

  test('짝이 맞는 장소의 영문 서비스 번호를 찾는다', () => {
    const glossary = new Glossary(
      [place(1, { nameKo: '경복궁' }), place(2)],
      [english('Gyeongbokgung Palace (경복궁)', { id: 264337 })],
    );
    expect(glossary.findEnglishId(1)).toBe(264337);
    expect(glossary.findEnglishId(2)).toBeUndefined();
  });

  test('이름이 같아도 멀거나 위치를 모르면 다른 장소로 본다', () => {
    const korean = place(1, { nameKo: '백련사' });
    const temple = 'Baengnyeonsa Temple (백련사)';
    expect(nameOf(korean, english(temple, { latitude: 35.2 }))).toBeUndefined();
    expect(nameOf(korean, english(temple, { latitude: null }))).toBeUndefined();
  });

  test('축제는 이름만 보고, 축제가 아닌 장소와 섞지 않는다', () => {
    const festival = place(1, { type: 'FESTIVAL', nameKo: '빛축제' });
    const title = 'Light Festival (빛축제)';
    expect(
      nameOf(festival, english(title, { type: 'FESTIVAL', latitude: 37 })),
    ).toBe('Light Festival');
    expect(nameOf(festival, english(title))).toBeUndefined();
  });
});

describe('주소의 공식 철자', () => {
  const pair = (
    id: number,
    addressKo: string,
    address: string,
    modifiedAt = new Date('2026-01-01'),
  ) => ({
    korean: place(id, { addressKo }),
    english: english(`Place ${id} (장소${id})`, { address, modifiedAt }),
  });
  const wordsOf = (address: string, ...pairs: ReturnType<typeof pair>[]) =>
    new Glossary(
      pairs.map((each) => each.korean),
      pairs.map((each) => each.english),
    ).findAddressWords(address);

  test('시·군·구, 읍·면·동, 도로 이름을 뽑고 철자를 그대로 쓴다', () => {
    const haenam = pair(
      1,
      '전남광주통합특별시 해남군 문내면 관광레저로 12',
      '12, Gwangwang leisure-ro, Munnae-myeon, Haenam-gun, Jeonnam-Gwangju Special Metropolitan City',
    );
    expect(
      wordsOf('전남광주통합특별시 해남군 문내면 관광레저로 6', haenam),
    ).toEqual({
      해남군: 'Haenam-gun',
      문내면: 'Munnae-myeon',
      관광레저로: 'Gwangwang leisure-ro',
    });
  });

  test('번길까지 같으면 도로 전체를, 아니면 앞부분만 쓴다', () => {
    const choryang = pair(
      1,
      '부산광역시 동구 초량로13번길 5 (초량동)',
      '1F, 5 Choryang-ro 13beon-gil (Choryang-dong), Dong-gu, Busan',
    );
    expect(wordsOf('부산광역시 동구 초량로13번길 53', choryang)).toEqual({
      동구: 'Dong-gu',
      초량로13번길: 'Choryang-ro 13beon-gil',
    });
    expect(wordsOf('부산광역시 동구 초량로 7 (초량동)', choryang)).toEqual({
      동구: 'Dong-gu',
      초량로: 'Choryang-ro',
      초량동: 'Choryang-dong',
    });
  });

  test.each([
    [
      '부산광역시 해운대구 해운대로 8',
      '8 Haeundae-ro, Haeundae-gu',
      '해운대로',
      'Haeundae-ro',
    ],
    [
      '서울특별시 강남구 강남대로 8',
      '8 Gangnam-daero, Gangnam-gu',
      '강남대로',
      'Gangnam-daero',
    ],
  ])('대로로 끝나는 이름도 뽑는다: %s', (korean, address, word, spelling) => {
    expect(wordsOf(korean, pair(1, korean, address))).toHaveProperty(
      word,
      spelling,
    );
  });

  test('번호가 다른 주소에서는 뽑지 않는다', () => {
    const moved = pair(
      1,
      '부산광역시 남구 진남로 10',
      '99 Motgol-ro, Nam-gu, Busan',
    );
    expect(wordsOf('부산광역시 남구 진남로 3', moved)).toEqual({});
  });

  test('철자가 여러 개면 가장 많이 쓴 것을, 같으면 최근 것을 고른다', () => {
    const address = '서울특별시 종로구 사직로 1';
    const jongno = pair(1, address, '1 Sajik-ro, Jongno-gu, Seoul');
    const jongro = pair(
      2,
      address,
      '1 Sajik-ro, Jongro-gu, Seoul',
      new Date('2026-05-01'),
    );
    expect(wordsOf(address, jongno, jongro)).toMatchObject({
      종로구: 'Jongro-gu',
    });
    expect(
      wordsOf(address, jongno, jongro, {
        ...pair(3, address, '1 Sajik-ro, Jongno-gu, Seoul'),
      }),
    ).toMatchObject({ 종로구: 'Jongno-gu' });
  });

  test('같은 시·군·구의 철자를 먼저 쓰고, 없으면 다른 지역의 것을 쓴다', () => {
    const suwon = pair(1, '경기도 수원시 중앙로 1', '1 Jungang-ro, Suwon-si');
    const jeju = pair(
      2,
      '제주특별자치도 제주시 중앙로 1',
      '1 Joongang-ro, Jeju-si',
    );
    expect(
      wordsOf('제주특별자치도 제주시 중앙로 9', suwon, suwon, jeju),
    ).toMatchObject({ 중앙로: 'Joongang-ro' });
    expect(
      wordsOf(
        '경상남도 김해시 중앙로 9',
        suwon,
        { ...pair(3, '경기도 수원시 중앙로 1', '1 Jungang-ro, Suwon-si') },
        jeju,
      ),
    ).toEqual({ 중앙로: 'Jungang-ro' });
  });
});

describe('글에 나오는 공식 이름', () => {
  const glossary = new Glossary(
    [place(1), place(2, { regionCode: '11' })],
    [
      english('Gwaneumdo Island (관음도)'),
      english('Gwanghwamun Gate (광화문)'),
      english('Gwanghwamun Square (광화문 광장)'),
      english('Busan Yonggungsa Temple (용궁사)'),
      english('Incheon Yonggungsa Temple (용궁사)', { regionCode: '28' }),
      english('Sea Cafe (바다)', { type: 'RESTAURANT' }),
    ],
  );

  test('조사가 붙은 이름은 찾고, 다른 낱말의 일부는 고르지 않는다', () => {
    expect(glossary.findNames(1, '넓은 광화문을 지난다.')).toEqual({
      광화문: 'Gwanghwamun Gate',
    });
    expect(glossary.findNames(1, '관음도량으로 복원했다.')).toEqual({});
    expect(glossary.findNames(1, '신광화문에서 만난다.')).toEqual({});
  });

  test('긴 이름을 먼저 고른다', () => {
    expect(glossary.findNames(1, '광화문 광장에서 만난다.')).toEqual({
      '광화문 광장': 'Gwanghwamun Square',
    });
  });

  test('이름이 같은 곳이 여럿이면 같은 시·도의 것만 쓴다', () => {
    expect(glossary.findNames(1, '용궁사는 절이다.')).toEqual({
      용궁사: 'Busan Yonggungsa Temple',
    });
    expect(glossary.findNames(2, '용궁사는 절이다.')).toEqual({});
  });

  test('가게 이름은 흔한 낱말과 같을 수 있어 쓰지 않는다', () => {
    expect(glossary.findNames(1, '바다가 보인다.')).toEqual({});
  });
});
