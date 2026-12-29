import { Field, Int, ObjectType } from '@nestjs/graphql';

// 이메일과 Google 계정 식별값은 응답에 넣지 않는다.
@ObjectType()
export class User {
  @Field(() => Int)
  id: number;

  @Field(() => String, {
    description: '처음에는 성을 뺀 Google의 이름. 회원이 고칠 수 있다.',
  })
  name: string;
}
