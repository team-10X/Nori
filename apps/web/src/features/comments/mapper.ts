import type {
  CommentFieldsFragment,
  CommentWithItemFieldsFragment,
  CommentWithLikesFragment,
} from '@/gql/graphql';
import { toCategory } from '@/features/contents/mapper';
import type {
  CommentData,
  CommentWithTarget,
  LikableComment,
} from '@/interfaces/comment';
import { isScore } from './rules';

export const toComment = (comment: CommentFieldsFragment): CommentData => ({
  id: comment.id,
  authorName: comment.authorName,
  content: comment.content,
  // API가 1~5만 저장한다. 타입은 정수라서 여기서 좁힌다.
  rating: isScore(comment.rating) ? comment.rating : 1,
  createdAt: comment.createdAt,
  isEdited: comment.isEdited,
});

export const toLikableComment = (
  comment: CommentWithLikesFragment,
  // 이 값을 받은 시각
  at: number,
): LikableComment => ({
  ...toComment(comment),
  likes: { isLiked: comment.isLiked, likeCount: comment.likeCount, at },
});

export const toCommentWithTarget = (
  comment: CommentWithItemFieldsFragment,
): CommentWithTarget => ({
  ...toComment(comment),
  target: {
    id: comment.item.id,
    category: toCategory(comment.item.type),
    title: comment.item.name,
  },
});
