import { describe, expect, it } from 'vitest';
import { parseStoredDraft } from '@/features/comments/draft-storage';
import { toCommentWithTarget } from '@/features/comments/mapper';
import {
  cleanContent,
  isScore,
  validateComment,
} from '@/features/comments/rules';

describe('댓글 규칙', () => {
  it('별점과 글이 있으면 문제가 없다', () => {
    expect(validateComment({ rating: 5, content: 'Great' })).toEqual({});
  });

  it('빠진 칸을 모두 알린다', () => {
    expect(validateComment({ rating: null, content: ' \n ' })).toEqual({
      rating: '별점을 골라 주세요.',
      content: '댓글 내용을 입력해 주세요.',
    });
  });

  it('앞뒤 공백을 빼고 1,000자까지 받는다', () => {
    const longest = ` ${'가'.repeat(1000)} `;
    expect(validateComment({ rating: 1, content: longest })).toEqual({});
    expect(
      validateComment({ rating: 1, content: `${longest.trim()}가` }).content,
    ).toBeDefined();
  });

  it('별점은 1부터 5까지의 정수다', () => {
    expect([0, 1, 5, 6, 2.5, '3', null].filter(isScore)).toEqual([1, 5]);
  });

  it('저장할 수 없는 문자와 앞뒤 공백을 뺀다', () => {
    expect(cleanContent(' a\0b ')).toBe('ab');
  });
});

it('댓글이 달린 곳을 화면의 분류로 바꾼다', () => {
  expect(
    toCommentWithTarget({
      id: 1,
      authorName: 'Kim',
      content: 'Nice',
      rating: 4,
      createdAt: '2026-12-01T00:00:00.000Z',
      isEdited: false,
      item: { id: 9, type: 'ATTRACTION', name: 'Palace' },
    }),
  ).toMatchObject({
    rating: 4,
    target: { id: 9, category: 'PLACE', title: 'Palace' },
  });
});

describe('로그인이 풀려 남겨 둔 글', () => {
  const stored = {
    viewerId: 3,
    editing: true,
    draft: { rating: 4, content: '좋아요' },
  };

  it('같은 회원의 글을 되살린다', () => {
    expect(parseStoredDraft(JSON.stringify(stored), 3)).toEqual(stored);
  });

  it('다른 회원의 글과 모양이 다른 값은 버린다', () => {
    expect(parseStoredDraft(JSON.stringify(stored), 4)).toBeNull();
    for (const raw of [null, '', '{', 'null', '1', '{"viewerId":3}']) {
      expect(parseStoredDraft(raw, 3)).toBeNull();
    }
  });

  it('별점이 잘못됐으면 글만 되살린다', () => {
    const raw = JSON.stringify({
      ...stored,
      draft: { rating: 9, content: 'a' },
    });
    expect(parseStoredDraft(raw, 3)?.draft).toEqual({
      rating: null,
      content: 'a',
    });
  });
});
