import { ArgsType, Field } from '@nestjs/graphql';
import { z } from 'zod';
import { Language, LanguageArgs } from '../common/language.js';
import { parseArgs } from '../common/parse-args.js';

@ArgsType()
export class FestivalCalendarArgs extends LanguageArgs {
  @Field(() => String, {
    description: 'YYYY-MM. 한국 날짜로 이번 달부터 12개월 뒤까지',
  })
  month: string;
}

export function parseFestivalCalendarArgs(
  args: FestivalCalendarArgs,
  today: string,
): FestivalCalendarArgs {
  const [year, month] = today.split('-');
  const firstMonth = `${year}-${month}`;
  const lastMonth = `${Number(year) + 1}-${month}`;
  const schema = z.object({
    month: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { abort: true })
      .refine((value) => value >= firstMonth && value <= lastMonth, {
        message: '이번 달부터 12개월 뒤까지만 볼 수 있습니다.',
      }),
    language: z.enum(Language).nullish(),
  });
  return parseArgs(schema, args);
}
