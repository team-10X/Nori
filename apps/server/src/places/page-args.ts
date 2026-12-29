import { ArgsType, Field, Int } from '@nestjs/graphql';
import { z } from 'zod';
import { Language, LanguageArgs } from '../common/language.js';

const MAX_PAGE_SIZE = 24;

@ArgsType()
export class PageArgs extends LanguageArgs {
  @Field(() => Int, { defaultValue: 1, description: '1 이상' })
  page: number;

  @Field(() => Int, {
    defaultValue: MAX_PAGE_SIZE,
    description: `1부터 ${MAX_PAGE_SIZE}까지`,
  })
  pageSize: number;
}

export const pageArgsSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(MAX_PAGE_SIZE),
  language: z.enum(Language).nullish(),
});
