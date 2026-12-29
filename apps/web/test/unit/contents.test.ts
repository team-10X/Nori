import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  toDate,
  toPeriod,
  toRegionCodes,
  toSearch,
} from '@/features/contents/filters';
import {
  formatDateRange,
  formatDistance,
  regionByCode,
  REGION_OPTIONS,
} from '@/features/contents/format';
import {
  appendItems,
  photosFirst,
  toContentDetail,
  toContentPage,
  toContentSummary,
  toExcerpt,
  toImageUrl,
  toKogl,
  toNearbyContent,
} from '@/features/contents/mapper';
import { kstToday } from '@/features/contents/quick-periods';
import type { ItemWithLikesFragment } from '@/gql/graphql';

const festival: ItemWithLikesFragment = {
  id: 1,
  type: 'FESTIVAL',
  name: 'Winter Light Festival',
  nameKo: '겨울빛 축제',
  region: 'Jeonnam-Gwangju',
  regionCode: '12',
  description: 'Lights\n\neverywhere.',
  imageUrl: null,
  startDate: '2026-12-01',
  endDate: '2027-01-31',
  status: 'ONGOING',
  isLiked: true,
  likeCount: 3,
};

describe('toContentSummary', () => {
  it('축제의 상태와 날짜를 그대로 옮기고 지역 코드로 국문 지역을 찾는다', () => {
    expect(toContentSummary(festival, 'en')).toEqual({
      id: 1,
      category: 'EVENT',
      titleKo: '겨울빛 축제',
      titleEn: 'Winter Light Festival',
      regionKo: '전남광주통합특별시',
      regionEn: 'Jeonnam-Gwangju',
      summary: 'Lights everywhere.',
      imageUrl: null,
      startDate: '2026-12-01',
      endDate: '2027-01-31',
      status: 'ONGOING',
    });
  });

  it('한국어로 받으면 영어 칸을 비운다', () => {
    const summary = toContentSummary(
      { ...festival, name: '겨울빛 축제', region: '전남광주' },
      'ko',
    );
    expect(summary.titleEn).toBeNull();
    expect(summary.regionEn).toBeNull();
    expect(summary.regionKo).toBe('전남광주통합특별시');
  });

  it('관광지는 여행지가 되고 상태와 날짜가 없다', () => {
    const summary = toContentSummary(
      {
        ...festival,
        type: 'ATTRACTION',
        status: null,
        startDate: null,
        endDate: null,
      },
      'en',
    );
    expect(summary).toMatchObject({
      category: 'PLACE',
      status: null,
      startDate: null,
      endDate: null,
    });
  });

  it('지역을 모르면 비워 둔다', () => {
    const summary = toContentSummary(
      { ...festival, region: null, regionCode: null },
      'ko',
    );
    expect(summary.regionKo).toBeNull();
  });
});

describe('지역', () => {
  it('API와 같은 시·도 코드 16개를 순서대로 쓴다', () => {
    expect(REGION_OPTIONS.map(({ code }) => code)).toEqual(
      '11 26 27 28 30 31 36110 41 51 43 44 52 12 47 48 50'.split(' '),
    );
  });

  it('광주와 전남은 한 지역이고 주소에는 영문 이름을 쓴다', () => {
    expect(regionByCode('12')).toMatchObject({
      key: 'Jeonnam-Gwangju',
      label: '전남광주',
    });
    expect(regionByCode('29')).toBeUndefined();
  });

  it('모르는 코드는 버린다', () => {
    expect(toRegionCodes(['26', '99', 11, '11'])).toEqual(['11', '26']);
    expect(toRegionCodes('11')).toEqual([]);
  });
});

describe('공공누리', () => {
  it.each([
    ['Type1', 1],
    ['Type3', 3],
    [' type 4 ', 4],
    ['Type5', null],
    ['', null],
    [null, null],
  ])('%s → %s', (copyright, expected) => {
    expect(toKogl(copyright)).toBe(expected);
  });
});

describe('페이지', () => {
  const page = { items: [festival], totalCount: 25, totalPages: 3 };

  it('마지막 쪽이 아니면 더 있다', () => {
    expect(toContentPage({ ...page, page: 2 }, 'en', 5).hasMore).toBe(true);
    expect(toContentPage({ ...page, page: 3 }, 'en', 5).hasMore).toBe(false);
  });

  it('아이템마다 좋아요를 함께 담는다', () => {
    const [item] = toContentPage({ ...page, page: 1 }, 'en', 5).items;
    expect(item?.likes).toEqual({ isLiked: true, likeCount: 3, at: 5 });
  });

  it('결과가 없으면 더 없다', () => {
    const empty = { items: [], totalCount: 0, totalPages: 0, page: 1 };
    expect(toContentPage(empty, 'en', 5).hasMore).toBe(false);
  });

  it('이어 붙일 때 이미 있는 것은 뺀다', () => {
    const ids = appendItems([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }]);
    expect(ids).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
  });
});

describe('상세', () => {
  const item = {
    ...festival,
    address: ' ',
    homepageUrl: null,
    latitude: 35.1,
    longitude: 126.9,
    averageRating: 4.5,
    commentCount: 2,
    visitInfo: [{ label: 'Hours', text: '10:00' }],
    photos: [{ url: '/a.jpg', copyright: 'Type3' }],
  };

  it('사진의 저작권을 유형 번호로 바꾸고 원문을 함께 담는다', () => {
    const detail = toContentDetail(
      { item, original: { description: '빛' } },
      'en',
      5,
    );
    expect(detail.photos).toEqual([{ url: '/a.jpg', kogl: 3 }]);
    expect(detail.overviewOriginal).toBe('빛');
    expect(detail.address).toBeNull();
  });

  it('원문을 받지 않았으면 비워 둔다', () => {
    expect(toContentDetail({ item }, 'ko', 5).overviewOriginal).toBeNull();
  });

  it('한국어 화면에서 설명과 방문 정보가 없어도 바꾼다', () => {
    const detail = toContentDetail(
      {
        item: {
          ...item,
          name: '겨울빛 축제',
          region: '전남광주',
          description: null,
          visitInfo: [],
        },
      },
      'ko',
      5,
    );
    expect(detail).toMatchObject({
      titleKo: '겨울빛 축제',
      titleEn: null,
      summary: null,
      overview: null,
      overviewOriginal: null,
      visitInfo: [],
    });
  });
});

describe('사진 주소', () => {
  const http = 'http://tong.visitkorea.or.kr/cms/a.jpg';
  const https = 'https://tong.visitkorea.or.kr/cms/a.jpg';

  it('TourAPI 사진만 https로 바꾼다', () => {
    expect(toImageUrl(http)).toBe(https);
    for (const url of [
      https,
      '/images/a.jpg',
      'http://example.com/a.jpg',
      'http://tong.visitkorea.or.kr.example.com/a.jpg',
    ]) {
      expect(toImageUrl(url)).toBe(url);
    }
  });

  it('목록, 상세, 주변 장소의 사진에 모두 쓴다', () => {
    expect(
      toContentSummary({ ...festival, imageUrl: http }, 'en').imageUrl,
    ).toBe(https);
    const place = { id: 7, name: 'A', nameKo: '가', distance: 1 };
    expect(
      toNearbyContent({ ...place, type: 'SHOPPING', imageUrl: http }, 'en')
        .content.imageUrl,
    ).toBe(https);
    const detail = toContentDetail(
      {
        item: {
          ...festival,
          address: null,
          homepageUrl: null,
          latitude: null,
          longitude: null,
          averageRating: null,
          commentCount: 0,
          visitInfo: [],
          photos: [{ url: http, copyright: null }],
        },
      },
      'ko',
      5,
    );
    expect(detail.photos).toEqual([{ url: https, kogl: null }]);
  });
});

describe('주변 장소', () => {
  const place = {
    id: 7,
    name: 'Noodles',
    nameKo: '국수',
    imageUrl: null,
    distance: 239,
  };

  it('관광지만 상세 화면이 있다', () => {
    expect(
      toNearbyContent({ ...place, type: 'ATTRACTION' }, 'en').hasPage,
    ).toBe(true);
    expect(
      toNearbyContent({ ...place, type: 'RESTAURANT' }, 'en').hasPage,
    ).toBe(false);
  });

  it.each([
    [3, '10m'],
    [239, '240m'],
    [994, '990m'],
    [996, '1.0km'],
    [1250, '1.3km'],
  ])('%i미터는 %s', (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });
});

describe('한국의 오늘', () => {
  afterEach(() => vi.useRealTimers());

  // 한국은 UTC보다 9시간 빨라 UTC 15시에 날짜가 바뀐다.
  it.each([
    ['2026-12-31T14:59:59Z', '2026-12-31'],
    ['2026-12-31T15:00:00Z', '2027-01-01'],
  ])('%s → %s', (now, today) => {
    vi.useFakeTimers({ now: new Date(now) });
    expect(kstToday()).toBe(today);
  });
});

describe('조건', () => {
  it('없는 날짜와 모양이 다른 날짜는 버린다', () => {
    expect(toDate('2026-12-31')).toBe('2026-12-31');
    expect(toDate('2026-02-30')).toBeUndefined();
    expect(toDate('2026-13-01')).toBeUndefined();
    expect(toDate('0000-01-01')).toBeUndefined();
    expect(toDate('26-1-1')).toBeUndefined();
    expect(toDate(undefined)).toBeUndefined();
  });

  it('뒤집힌 기간은 바로잡는다', () => {
    expect(toPeriod('2027-01-05', '2027-01-01')).toEqual({
      from: '2027-01-01',
      to: '2027-01-05',
    });
    expect(toPeriod('2027-01-05', 'x')).toEqual({
      from: '2027-01-05',
      to: undefined,
    });
  });

  it('검색어를 다듬고 100자까지만 쓴다', () => {
    expect(toSearch('  빛\0 축제 ')).toBe('빛 축제');
    expect(toSearch('   ')).toBeUndefined();
    expect(toSearch('a'.repeat(150))).toHaveLength(100);
  });
});

describe('표시', () => {
  it('기간을 보여 준다', () => {
    expect(formatDateRange('2026-12-01', '2027-01-31')).toBe(
      '2026.12.01 ~ 2027.01.31',
    );
    expect(formatDateRange('2026-12-01', '2026-12-01')).toBe('2026.12.01');
    expect(formatDateRange('2026-12-01', null)).toBe('2026.12.01');
    expect(formatDateRange(null, null)).toBeNull();
  });

  it('긴 설명은 마지막 문장 끝에서 줄인다', () => {
    const first = `${'a'.repeat(50)} ${'b'.repeat(40)}`;
    const rest = 'word '.repeat(40);
    expect(toExcerpt(`${first}. ${rest}`)).toBe(`${first}…`);
    expect(toExcerpt(`${first}! ${rest}`)).toBe(`${first}!…`);
    expect(toExcerpt(`Hi. ${first}. Yes. ${rest}`)).toBe(`Hi. ${first}. Yes…`);
  });

  it('문장이 160번째 글자에서 끝나도 문장 끝으로 본다', () => {
    const sentence = `${'a'.repeat(100)} ${'b'.repeat(58)}.`;
    expect(sentence).toHaveLength(160);
    expect(toExcerpt(`${sentence} more words`)).toBe(
      `${sentence.slice(0, -1)}…`,
    );
  });

  it('문장 끝이 너무 앞이면 단어 끝에서 줄인다', () => {
    expect(toExcerpt(`Hello. ${'word '.repeat(60)}`)).toMatch(/word…$/);
  });

  it('띄어쓰기가 없으면 160자에서 줄인다', () => {
    expect(toExcerpt('가'.repeat(300))).toBe(`${'가'.repeat(160)}…`);
  });

  it('문장 끝이 없는 긴 설명은 단어 끝에서 줄인다', () => {
    const excerpt = toExcerpt('word '.repeat(60));
    expect(excerpt?.endsWith('word…')).toBe(true);
    expect(excerpt!.length).toBeLessThanOrEqual(161);
    expect(toExcerpt('  ')).toBeNull();
  });

  it('사진이 있는 것을 순서를 지키며 앞으로 옮긴다', () => {
    const items = [
      { id: 1, imageUrl: null },
      { id: 2, imageUrl: '/2.jpg' },
      { id: 3, imageUrl: '/3.jpg' },
    ];
    expect(photosFirst(items).map(({ id }) => id)).toEqual([2, 3, 1]);
  });
});
