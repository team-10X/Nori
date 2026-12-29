import { graphql } from '@/gql';

// liked는 뒤집기가 아니라 누른 뒤의 상태다. 여러 번 보내도 결과가 같다.
export const SetItemLikeDocument = graphql(`
  mutation SetItemLike($itemId: Int!, $liked: Boolean!, $language: Language!) {
    setItemLike(itemId: $itemId, liked: $liked, language: $language) {
      isLiked
      likeCount
    }
  }
`);

export const SetCommentLikeDocument = graphql(`
  mutation SetCommentLike($commentId: Int!, $liked: Boolean!) {
    setCommentLike(commentId: $commentId, liked: $liked) {
      isLiked
      likeCount
    }
  }
`);
