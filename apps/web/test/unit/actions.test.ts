import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  editComment,
  loadMoreComments,
  loadMoreMyComments,
  removeComment,
  submitComment,
} from '@/features/comments/actions';
import * as commentsApi from '@/features/comments/api';
import type { CommentInput } from '@/features/comments/rules';
import { loadMoreContents } from '@/features/contents/actions';
import { fetchContents } from '@/features/contents/api';
import type { Lang } from '@/lib/i18n/core';

// Server Action은 누구나 아무 값으로나 부를 수 있다. 잘못된 값이 API까지 가지 않는지 본다.
vi.mock('@/features/comments/api');
vi.mock('@/features/contents/api');

const INVALID = { ok: false, code: 'BAD_USER_INPUT' };
const input: CommentInput = { rating: 5, content: ' 좋아요 ' };
const wrongLang = 'fr' as Lang;

beforeEach(() => vi.clearAllMocks());

describe('댓글 액션', () => {
  it('다듬은 글과 화면의 언어를 API에 넘긴다', async () => {
    await expect(submitComment(1, input, 'ko')).resolves.toMatchObject({
      ok: true,
    });
    expect(commentsApi.createComment).toHaveBeenCalledWith(
      1,
      { rating: 5, content: '좋아요' },
      'ko',
    );
  });

  it.each([
    ['별점 0', { rating: 0, content: 'a' }],
    ['별점 6', { rating: 6, content: 'a' }],
    ['별점 2.5', { rating: 2.5, content: 'a' }],
    ['글자로 된 별점', { rating: '5', content: 'a' }],
    ['빈 글', { rating: 5, content: ' \0 ' }],
    ['1,001자', { rating: 5, content: '가'.repeat(1001) }],
    ['글이 아닌 값', { rating: 5, content: 1 }],
    ['빈 값', null],
  ])('%s은 쓰기와 고치기 모두 거절한다', async (_name, value) => {
    const wrong = value as CommentInput;
    await expect(submitComment(1, wrong, 'en')).resolves.toEqual(INVALID);
    await expect(editComment(1, wrong)).resolves.toEqual(INVALID);
    expect(commentsApi.createComment).not.toHaveBeenCalled();
    expect(commentsApi.updateComment).not.toHaveBeenCalled();
  });

  it('1,000자까지 받는다', async () => {
    const longest = { ...input, content: '가'.repeat(1000) };
    await expect(editComment(1, longest)).resolves.toMatchObject({ ok: true });
  });

  it('화면 언어가 아닌 값은 거절한다', async () => {
    await expect(submitComment(1, input, wrongLang)).resolves.toEqual(INVALID);
    await expect(loadMoreComments(1, 'c', wrongLang)).resolves.toEqual(INVALID);
    await expect(loadMoreMyComments('c', wrongLang)).resolves.toEqual(INVALID);
    expect(commentsApi.fetchComments).not.toHaveBeenCalled();
    expect(commentsApi.fetchMyComments).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, 2 ** 31, Number.NaN])(
    '번호 %s은 거절한다',
    async (id) => {
      await expect(submitComment(id, input, 'en')).resolves.toEqual(INVALID);
      await expect(removeComment(id)).resolves.toEqual(INVALID);
      expect(commentsApi.deleteComment).not.toHaveBeenCalled();
    },
  );
});

describe('목록 더 보기 액션', () => {
  const query = { category: 'EVENT', lang: 'ko', page: 2 } as const;

  it('화면의 언어와 다듬은 조건을 API에 넘긴다', async () => {
    await loadMoreContents({ ...query, regions: ['11', 'x'], status: 'x' });
    expect(fetchContents).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'EVENT',
        lang: 'ko',
        page: 2,
        regions: ['11'],
        status: undefined,
      }),
    );
  });

  it.each([
    { ...query, lang: wrongLang },
    { ...query, category: 'FOOD' },
    { ...query, page: 0 },
    { ...query, page: 1.5 },
  ])('잘못된 값은 거절한다: %j', async (wrong) => {
    await expect(loadMoreContents(wrong)).rejects.toThrow('Invalid');
    expect(fetchContents).not.toHaveBeenCalled();
  });
});
