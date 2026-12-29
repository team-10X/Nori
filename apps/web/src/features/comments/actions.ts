'use server';

import type { CommentPage, MyCommentPage } from '@/interfaces/comment';
import type { Result } from '@/interfaces/result';
import { INVALID, isId, run } from '@/lib/action';
import { isLang, type Lang } from '@/lib/i18n/core';
import {
  createComment,
  deleteComment,
  fetchComments,
  fetchMyComments,
  updateComment,
} from './api';
import {
  cleanContent,
  isScore,
  validateComment,
  type CommentInput,
} from './rules';

const isCursor = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 200;

function toInput(input: CommentInput): CommentInput | null {
  if (!isScore(input?.rating) || typeof input.content !== 'string') return null;
  const cleaned = {
    rating: input.rating,
    content: cleanContent(input.content),
  };
  return Object.keys(validateComment(cleaned)).length === 0 ? cleaned : null;
}

// Server Action은 누구나 호출할 수 있으므로 입력값을 다시 검증한다.
// 권한(로그인·작성자)은 API가 최종 판단한다. 언어는 쿠키가 아니라 화면이 보여 주던 것을 받는다.
export async function loadMoreComments(
  itemId: number,
  after: string,
  lang: Lang,
): Promise<Result<CommentPage>> {
  if (!isId(itemId) || !isCursor(after) || !isLang(lang)) return INVALID;
  return run(() => fetchComments(itemId, lang, after));
}

export async function loadMoreMyComments(
  after: string,
  lang: Lang,
): Promise<Result<MyCommentPage>> {
  if (!isCursor(after) || !isLang(lang)) return INVALID;
  return run(() => fetchMyComments(lang, after));
}

export async function submitComment(
  itemId: number,
  input: CommentInput,
  lang: Lang,
): Promise<Result<void>> {
  const cleaned = toInput(input);
  if (!isId(itemId) || !cleaned || !isLang(lang)) return INVALID;
  return run(() => createComment(itemId, cleaned, lang));
}

export async function editComment(
  id: number,
  input: CommentInput,
): Promise<Result<void>> {
  const cleaned = toInput(input);
  if (!isId(id) || !cleaned) return INVALID;
  return run(() => updateComment(id, cleaned));
}

export async function removeComment(id: number): Promise<Result<void>> {
  if (!isId(id)) return INVALID;
  return run(() => deleteComment(id));
}
