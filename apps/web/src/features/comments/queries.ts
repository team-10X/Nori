import { graphql } from '@/gql';

export const CommentFieldsFragment = graphql(`
  fragment CommentFields on Comment {
    id
    authorName
    content
    rating
    createdAt
    isEdited
  }
`);

// 상세의 댓글. isLiked는 로그인한 회원의 것이다.
export const CommentWithLikesFragment = graphql(`
  fragment CommentWithLikes on Comment {
    ...CommentFields
    isLiked
    likeCount
  }
`);

export const CommentWithItemFieldsFragment = graphql(`
  fragment CommentWithItemFields on CommentWithItem {
    id
    authorName
    content
    rating
    createdAt
    isEdited
    item {
      id
      type
      name
    }
  }
`);

// 본인 댓글은 들어 있지 않다. MyComment로 따로 받는다.
export const CommentsDocument = graphql(`
  query Comments($itemId: Int!, $after: String, $language: Language!) {
    comments(itemId: $itemId, after: $after, language: $language) {
      nextCursor
      comments {
        ...CommentWithLikes
      }
    }
  }
`);

export const MyCommentDocument = graphql(`
  query MyComment($itemId: Int!, $language: Language!) {
    myComment(itemId: $itemId, language: $language) {
      ...CommentWithLikes
    }
  }
`);

export const MyCommentsDocument = graphql(`
  query MyComments($after: String, $language: Language!) {
    myComments(after: $after, language: $language) {
      totalCount
      nextCursor
      comments {
        ...CommentWithItemFields
      }
    }
  }
`);

export const RecentCommentsDocument = graphql(`
  query RecentComments($language: Language!) {
    recentComments(language: $language) {
      ...CommentWithItemFields
    }
  }
`);

export const CreateCommentDocument = graphql(`
  mutation CreateComment(
    $itemId: Int!
    $rating: Int!
    $content: String!
    $language: Language!
  ) {
    createComment(
      itemId: $itemId
      rating: $rating
      content: $content
      language: $language
    ) {
      id
    }
  }
`);

export const UpdateCommentDocument = graphql(`
  mutation UpdateComment($id: Int!, $rating: Int!, $content: String!) {
    updateComment(id: $id, rating: $rating, content: $content) {
      id
    }
  }
`);

export const DeleteCommentDocument = graphql(`
  mutation DeleteComment($id: Int!) {
    deleteComment(id: $id)
  }
`);
