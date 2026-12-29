import type { Score } from '@/components/Rating';

// API의 댓글 규칙과 같은 값. 화면(제출 전)과 Server Action이 함께 쓴다.
export const MAX_COMMENT_LENGTH = 1000;

export type CommentDraft = { rating: Score | null; content: string };
export type CommentInput = { rating: Score; content: string };

export type CommentErrors = { rating?: string; content?: string };

export const isScore = (value: unknown): value is Score =>
  value === 1 || value === 2 || value === 3 || value === 4 || value === 5;

// 칸마다 잘못된 점을 화면 문구(t에 넘길 한국어)로 돌려준다. 문제가 없으면 빈 객체다.
export function validateComment({
  rating,
  content,
}: CommentDraft): CommentErrors {
  const length = content.trim().length;
  return {
    ...(rating === null && { rating: '별점을 골라 주세요.' }),
    ...(length === 0 && { content: '댓글 내용을 입력해 주세요.' }),
    ...(length > MAX_COMMENT_LENGTH && {
      content: '댓글은 1,000자 이하로 입력해 주세요.',
    }),
  };
}

// 앞뒤 공백과, DB에 저장할 수 없는 문자를 뺀다.
export const cleanContent = (content: string) =>
  content.replaceAll('\0', '').trim();
