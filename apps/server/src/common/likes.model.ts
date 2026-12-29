import { Field, Int, ObjectType } from '@nestjs/graphql';

// 아이템과 댓글이 함께 쓴다.
@ObjectType({ description: '좋아요 수와 내가 눌렀는지' })
export class Likes {
  @Field(() => Int, { description: '좋아요 수' })
  likeCount: number;

  @Field(() => Boolean, {
    description: '로그인한 회원이 눌렀는지. 비회원이면 false',
  })
  isLiked: boolean;
}
