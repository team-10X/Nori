import { ArgsType, Field, OmitType, registerEnumType } from '@nestjs/graphql';
import { z } from 'zod';
import { FestivalStatus } from './festival-status.js';
import { categoryLabel, regionLabel } from './item-labels.js';
import { ItemType } from './item.model.js';
import { parseArgs } from '../common/parse-args.js';
import { PageArgs, pageArgsSchema } from './page-args.js';

const MAX_SEARCH_LENGTH = 100;

export enum FestivalSort {
  DEFAULT = 'DEFAULT',
  END_DATE = 'END_DATE',
  NAME = 'NAME',
}

export enum AttractionSort {
  RECENT = 'RECENT',
  NAME = 'NAME',
}

registerEnumType(FestivalSort, {
  name: 'FestivalSort',
  valuesMap: {
    DEFAULT: {
      description:
        '진행 중을 종료일순으로, 그다음 예정을 시작일순으로. 종료된 축제는 최근에 끝난 것부터',
    },
    END_DATE: {
      description: '종료일이 가까운 순. 종료된 축제는 최근에 끝난 것부터',
    },
    NAME: { description: '고른 언어의 이름순' },
  },
});
registerEnumType(AttractionSort, {
  name: 'AttractionSort',
  valuesMap: {
    RECENT: { description: '최근 수정순' },
    NAME: { description: '고른 언어의 이름순' },
  },
});

@ArgsType()
class ListArgs extends PageArgs {
  @Field(() => String, {
    nullable: true,
    description: `이름과 주소에서 찾을 검색어. ${MAX_SEARCH_LENGTH}자까지`,
  })
  search?: string | null;

  @Field(() => String, {
    nullable: true,
    description: '시·도의 코드. itemFilters의 regions에 있는 값',
  })
  region?: string | null;

  @Field(() => [String], {
    nullable: true,
    description:
      '시·도의 코드 여러 개. 하나라도 맞으면 넣는다. 비어 있으면 고르지 않은 것으로 본다.',
  })
  regions?: string[] | null;
}

@ArgsType()
export class FestivalsArgs extends ListArgs {
  @Field(() => FestivalStatus, {
    nullable: true,
    description: '넣지 않으면 진행 중과 예정',
  })
  status?: FestivalStatus | null;

  @Field(() => String, {
    nullable: true,
    description: '이날이나 그 뒤에 하루라도 열리는 축제. YYYY-MM-DD',
  })
  from?: string | null;

  @Field(() => String, {
    nullable: true,
    description: '이날이나 그 전에 하루라도 열리는 축제. YYYY-MM-DD',
  })
  to?: string | null;

  @Field(() => FestivalSort, {
    nullable: true,
    description: '넣지 않으면 DEFAULT',
  })
  sort?: FestivalSort | null;
}

@ArgsType()
export class AttractionsArgs extends ListArgs {
  @Field(() => String, {
    nullable: true,
    description: '분류의 코드. itemFilters의 categories에 있는 값',
  })
  category?: string | null;

  @Field(() => AttractionSort, {
    nullable: true,
    description: '넣지 않으면 RECENT',
  })
  sort?: AttractionSort | null;
}

// 지역별 개수는 목록의 조건에서 지역만 뺀 것으로 센다.
@ArgsType()
export class FestivalRegionCountsArgs extends OmitType(
  FestivalsArgs,
  ['page', 'pageSize', 'region', 'regions', 'sort'] as const,
  ArgsType,
) {}

@ArgsType()
export class AttractionRegionCountsArgs extends OmitType(
  AttractionsArgs,
  ['page', 'pageSize', 'region', 'regions', 'sort'] as const,
  ArgsType,
) {}

@ArgsType()
export class LikedItemsArgs extends PageArgs {
  @Field(() => ItemType)
  type: ItemType;
}

const regionSchema = z.string().refine((code) => regionLabel(code) !== null);

const listArgsSchema = pageArgsSchema.extend({
  search: z
    .string()
    .trim()
    // 글자를 자음과 모음으로 나누어 보내는 기기가 있어 저장한 모양으로 맞춘다.
    .normalize('NFC')
    .max(MAX_SEARCH_LENGTH)
    // DB의 글자 칸에 쓸 수 없는 문자라 넘기면 서버 오류가 난다.
    .refine((search) => !search.includes('\0'))
    .nullish(),
  region: regionSchema.nullish(),
  regions: z.array(regionSchema).nullish(),
});

const dateSchema = z.iso
  .date()
  // DB의 날짜에는 0년이 없어 넘기면 서버 오류가 난다.
  .refine((date) => date >= '0001-01-01')
  .nullish();

const festivalFields = listArgsSchema.extend({
  status: z.enum(FestivalStatus).nullish(),
  from: dateSchema,
  to: dateSchema,
  sort: z.enum(FestivalSort).nullish(),
});

const isPeriodInOrder = ({
  from,
  to,
}: Pick<FestivalsArgs, 'from' | 'to'>): boolean => !from || !to || from <= to;

const PERIOD_ERROR = {
  path: ['to'],
  message: '끝 날짜가 시작 날짜보다 빠릅니다.',
};

const NOT_FOR_REGION_COUNTS = {
  page: true,
  pageSize: true,
  region: true,
  regions: true,
  sort: true,
} as const;

const festivalsArgsSchema = festivalFields.refine(
  isPeriodInOrder,
  PERIOD_ERROR,
);

const festivalRegionCountsArgsSchema = festivalFields
  .omit(NOT_FOR_REGION_COUNTS)
  .refine(isPeriodInOrder, PERIOD_ERROR);

const attractionsArgsSchema = listArgsSchema.extend({
  category: z
    .string()
    .refine((code) => categoryLabel(code) !== null)
    .nullish(),
  sort: z.enum(AttractionSort).nullish(),
});

const attractionRegionCountsArgsSchema = attractionsArgsSchema.omit(
  NOT_FOR_REGION_COUNTS,
);

const likedItemsArgsSchema = pageArgsSchema.extend({
  type: z.enum(ItemType),
});

export function parseFestivalsArgs(args: FestivalsArgs): FestivalsArgs {
  return parseArgs(festivalsArgsSchema, args);
}

export function parseAttractionsArgs(args: AttractionsArgs): AttractionsArgs {
  return parseArgs(attractionsArgsSchema, args);
}

export function parseFestivalRegionCountsArgs(
  args: FestivalRegionCountsArgs,
): FestivalRegionCountsArgs {
  return parseArgs(festivalRegionCountsArgsSchema, args);
}

export function parseAttractionRegionCountsArgs(
  args: AttractionRegionCountsArgs,
): AttractionRegionCountsArgs {
  return parseArgs(attractionRegionCountsArgsSchema, args);
}

export function parseLikedItemsArgs(args: LikedItemsArgs): LikedItemsArgs {
  return parseArgs(likedItemsArgsSchema, args);
}
