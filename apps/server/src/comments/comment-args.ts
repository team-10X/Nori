import { ArgsType, Field, Int } from '@nestjs/graphql';
import { z } from 'zod';
import {
  Language,
  LANGUAGE_OPTIONS,
  LanguageArgs,
} from '../common/language.js';
import { parseArgs } from '../common/parse-args.js';

const MAX_CONTENT_LENGTH = 1000;
const DEFAULT_RECENT_COMMENTS = 8;
const MAX_RECENT_COMMENTS = 12;
// DB의 정수 칸이 담을 수 있는 가장 큰 수
const MAX_ID = 2_147_483_647;

// 이어서 볼 위치. 마지막으로 보여준 댓글을 가리킨다.
export type CommentCursor = { createdAt: Date; id: number };

@ArgsType()
class CommentValues {
  @Field(() => Int, { description: '1부터 5까지' })
  rating: number;

  @Field(() => String, {
    description: `앞뒤 공백을 빼고 1자부터 ${MAX_CONTENT_LENGTH}자까지`,
  })
  content: string;
}

@ArgsType()
export class CreateCommentArgs extends CommentValues {
  @Field(() => Int)
  itemId: number;

  @Field(() => Language, LANGUAGE_OPTIONS)
  language?: Language | null;
}

@ArgsType()
export class RecentCommentsArgs extends LanguageArgs {
  @Field(() => Int, {
    defaultValue: DEFAULT_RECENT_COMMENTS,
    description: `1부터 ${MAX_RECENT_COMMENTS}까지`,
  })
  limit: number;
}

@ArgsType()
export class UpdateCommentArgs extends CommentValues {
  @Field(() => Int)
  id: number;
}

const commentValuesSchema = z.object({
  rating: z.number().int().min(1).max(5),
  content: z
    .string()
    .trim()
    .min(1)
    .max(MAX_CONTENT_LENGTH)
    // DB의 글자 칸에 쓸 수 없는 문자라 넘기면 서버 오류가 난다.
    .refine((content) => !content.includes('\0')),
});

const createCommentArgsSchema = commentValuesSchema.extend({
  itemId: z.number().int(),
  language: z.enum(Language).nullish(),
});

const recentCommentsArgsSchema = z.object({
  limit: z.number().int().min(1).max(MAX_RECENT_COMMENTS),
  language: z.enum(Language).nullish(),
});

const updateCommentArgsSchema = commentValuesSchema.extend({
  id: z.number().int(),
});

// 쓴 때가 같은 댓글도 겹치거나 빠지지 않게 id를 함께 담는다.
export function toCursor({ createdAt, id }: CommentCursor): string {
  return `${createdAt.getTime()}-${id}`;
}

const commentsArgsSchema = z.object({
  after: z
    .string()
    .regex(/^\d{1,13}-\d{1,10}$/)
    .transform((cursor): CommentCursor => {
      const [time, id] = cursor.split('-').map(Number);
      return { createdAt: new Date(time), id };
    })
    .refine(({ id }) => id <= MAX_ID)
    .nullish(),
});

export function parseAfter(
  after: string | null | undefined,
): CommentCursor | null | undefined {
  return parseArgs(commentsArgsSchema, { after }).after;
}

export function parseRecentCommentsArgs(
  args: RecentCommentsArgs,
): RecentCommentsArgs {
  return parseArgs(recentCommentsArgsSchema, args);
}

export function parseCreateCommentArgs(
  args: CreateCommentArgs,
): CreateCommentArgs {
  return parseArgs(createCommentArgsSchema, args);
}

export function parseUpdateCommentArgs(
  args: UpdateCommentArgs,
): UpdateCommentArgs {
  return parseArgs(updateCommentArgsSchema, args);
}
