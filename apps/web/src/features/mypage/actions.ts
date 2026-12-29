'use server';

import { fetchLikedContents } from '@/features/contents/api';
import type { ContentPage } from '@/interfaces/content';
import type { Result } from '@/interfaces/result';
import { INVALID, isId, run } from '@/lib/action';
import { isLang, type Lang } from '@/lib/i18n/core';

// 저장한 곳의 "더 보기". 언어는 쿠키가 아니라 화면이 보여 주던 것을 받는다.
export async function loadMoreSaved(
  category: 'EVENT' | 'PLACE',
  page: number,
  lang: Lang,
): Promise<Result<ContentPage>> {
  const known = category === 'EVENT' || category === 'PLACE';
  if (!known || !isId(page) || !isLang(lang)) return INVALID;
  return run(() => fetchLikedContents(category, lang, page));
}
