import type { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import { connection } from 'next/server';
import { FEATURES } from '@/constants/features';
import { fetchContentIds } from '@/features/contents/api';
import { SITE_URL } from '@/lib/site';

const CONCURRENCY = 6;
const MAX_URLS = 40_000; // sitemap 한 파일의 상한(50,000)보다 작게

// 검색 로봇은 언어 쿠키가 없어 영어 화면을 본다. 영어로 볼 수 있는 콘텐츠만 담는다.
async function fetchAllIds(category: 'EVENT' | 'PLACE'): Promise<number[]> {
  const first = await fetchContentIds(category, 1, 'en');
  const ids = [...first.ids];

  // 여러 쪽을 조금씩 나눠 동시에 가져온다.
  for (let page = 2; page <= first.totalPages; page += CONCURRENCY) {
    const length = Math.min(CONCURRENCY, first.totalPages - page + 1);
    // oxlint-disable-next-line no-await-in-loop -- 한꺼번에 너무 많이 부르지 않는다.
    const pages = await Promise.all(
      Array.from({ length }, (_, i) =>
        fetchContentIds(category, page + i, 'en'),
      ),
    );
    ids.push(...pages.flatMap((result) => result.ids));
  }
  return ids;
}

// 기본 목록(종료되지 않은 행사 + 모든 여행지)의 상세 주소. 몇 시간 동안 기억해 둔다.
// 조회에 실패하면 예외를 던진다(실패 결과가 기억되지 않게 잡는 것은 부르는 쪽에서 한다).
async function loadDetails(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');

  const [events, places] = await Promise.all([
    fetchAllIds('EVENT'),
    fetchAllIds('PLACE'),
  ]);
  const detail = (path: string, ids: number[], priority: number) =>
    ids.map((id) => ({
      url: `${SITE_URL}/${path}/${id}`,
      changeFrequency: 'weekly' as const,
      priority,
    }));
  return [...detail('events', events, 0.8), ...detail('places', places, 0.6)];
}

const FIXED: MetadataRoute.Sitemap = [
  { url: `${SITE_URL}/events`, changeFrequency: 'daily', priority: 1 },
  {
    url: `${SITE_URL}/events/calendar`,
    changeFrequency: 'daily',
    priority: 0.7,
  },
  { url: `${SITE_URL}/places`, changeFrequency: 'daily', priority: 0.9 },
  ...(FEATURES.food
    ? [
        {
          url: `${SITE_URL}/food`,
          changeFrequency: 'daily' as const,
          priority: 0.8,
        },
      ]
    : []),
  { url: `${SITE_URL}/guide`, changeFrequency: 'monthly', priority: 0.5 },
  { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.1 },
];

// API에 닿지 못하면 이번 응답에는 고정 주소만 담는다.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 빌드할 때는 API가 없을 수 있다. 그때의 결과가 파일로 굳지 않게 요청이 올 때 만든다.
  await connection();
  try {
    return [...FIXED, ...(await loadDetails())].slice(0, MAX_URLS);
  } catch {
    return FIXED;
  }
}
