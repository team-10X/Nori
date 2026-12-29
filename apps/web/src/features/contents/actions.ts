'use server';

import type { ContentCategory, EventStatus } from '@/interfaces/content';
import { isLang, type Lang } from '@/lib/i18n/core';
import { fetchContents } from './api';
import { toPeriod, toRegionCodes, toSearch } from './filters';

// 맛집은 아직 API에 없어 받지 않는다.
const CATEGORIES: ContentCategory[] = ['EVENT', 'PLACE'];
const STATUSES: EventStatus[] = ['UPCOMING', 'ONGOING', 'ENDED'];
const MAX_PAGE = 100_000;

// "더 보기" 요청. 언어는 쿠키가 아니라 화면이 보여 주던 것을 받는다(다른 탭에서 바꿔도 섞이지 않게).
// Server Action은 누구나 호출할 수 있으므로 입력값을 다시 검증한다.
export async function loadMoreContents(input: {
  category: string;
  lang: Lang;
  q?: string | undefined;
  status?: string | undefined;
  regions?: string[] | undefined;
  from?: string | undefined;
  to?: string | undefined;
  page: number;
}) {
  const category = CATEGORIES.find((v) => v === input.category);
  if (!category) throw new Error('Invalid category');
  const { lang, page } = input;
  if (!isLang(lang)) throw new Error('Invalid language');
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    throw new Error('Invalid page');
  }

  return fetchContents({
    category,
    lang,
    q: toSearch(input.q),
    status: STATUSES.find((v) => v === input.status),
    regions: toRegionCodes(input.regions),
    ...toPeriod(input.from, input.to),
    page,
  });
}
