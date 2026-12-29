import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { Likes } from '../common/likes.model.js';
import { ItemType } from '../places/item.model.js';

@ObjectType()
export class Comment extends Likes {
  @Field(() => Int)
  id: number;

  @Field(() => String, { description: '쓴 회원의 지금 이름' })
  authorName: string;

  @Field(() => Int, { description: '별점. 1부터 5까지' })
  rating: number;

  @Field(() => String, {
    description: '회원이 쓴 그대로의 글. HTML로 다루지 않는다.',
  })
  content: string;

  @Field(() => GraphQLISODateTime)
  createdAt: Date;

  @Field(() => GraphQLISODateTime, {
    description: '마지막으로 고친 때. 고친 적이 없으면 쓴 때',
  })
  updatedAt: Date;

  @Field(() => Boolean, { description: '고친 적이 있는지' })
  isEdited: boolean;
}

@ObjectType()
export class CommentPage {
  @Field(() => [Comment], {
    description: '최신순. 로그인한 회원 자신의 댓글은 넣지 않는다.',
  })
  comments: Comment[];

  @Field(() => String, {
    nullable: true,
    description: '다음 댓글을 받을 때 after로 보낼 값. 더 없으면 null',
  })
  nextCursor: string | null;
}

@ObjectType({ description: '댓글을 쓴 아이템. 상세로 가는 링크에 쓴다.' })
export class CommentItem {
  @Field(() => Int)
  id: number;

  @Field(() => ItemType)
  type: ItemType;

  @Field(() => String, { description: '고른 언어의 이름' })
  name: string;

  @Field(() => String, { description: '한글 이름' })
  nameKo: string;
}

@ObjectType()
export class CommentWithItem extends Comment {
  @Field(() => CommentItem)
  item: CommentItem;
}

@ObjectType()
export class MyCommentPage {
  @Field(() => [CommentWithItem], { description: '최신순' })
  comments: CommentWithItem[];

  @Field(() => String, {
    nullable: true,
    description: '다음 댓글을 받을 때 after로 보낼 값. 더 없으면 null',
  })
  nextCursor: string | null;

  @Field(() => Int, { description: '전체 건수' })
  totalCount: number;
}
