'use server';

import type { Likes } from '@/interfaces/likes';
import type { Result } from '@/interfaces/result';
import { INVALID, isId, run } from '@/lib/action';
import { isLang, type Lang } from '@/lib/i18n/core';
import { saveCommentLike, saveItemLike } from './api';

// 화면은 다시 받지 않는다. 마이페이지에서 취소해도 카드가 바로 사라지지 않아 다시 누를 수 있다.
// 로그인했는지, 자신의 댓글인지는 API가 판단한다.
export async function setItemLike(
  itemId: number,
  liked: boolean,
  lang: Lang,
): Promise<Result<Likes>> {
  if (!isId(itemId) || typeof liked !== 'boolean' || !isLang(lang)) {
    return INVALID;
  }
  return run(() => saveItemLike(itemId, liked, lang));
}

export async function setCommentLike(
  commentId: number,
  liked: boolean,
): Promise<Result<Likes>> {
  if (!isId(commentId) || typeof liked !== 'boolean') return INVALID;
  return run(() => saveCommentLike(commentId, liked));
}
