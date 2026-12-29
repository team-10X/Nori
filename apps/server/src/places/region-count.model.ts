import { Field, Int, ObjectType } from '@nestjs/graphql';
import { FilterOption } from './item.model.js';

@ObjectType()
export class RegionCount extends FilterOption {
  @Field(() => Int, { description: '조건에 맞는 아이템의 수. 없으면 0' })
  count: number;
}
