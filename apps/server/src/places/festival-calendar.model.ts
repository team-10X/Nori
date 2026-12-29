import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class FestivalDay {
  @Field(() => String, { description: 'YYYY-MM-DD' })
  date: string;

  @Field(() => Int, { description: '그날 열리는 축제의 수. 1 이상' })
  count: number;
}

@ObjectType()
export class FestivalCalendar {
  @Field(() => Int, {
    description: '오늘 진행 중인 축제의 수. 어느 달을 보내도 같다.',
  })
  ongoingCount: number;

  @Field(() => [FestivalDay], {
    description: '날짜순. 지난 날짜와 열리는 축제가 없는 날짜는 넣지 않는다.',
  })
  days: FestivalDay[];
}
