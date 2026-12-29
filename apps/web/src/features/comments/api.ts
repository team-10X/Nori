import type {
  CommentPage,
  CommentWithTarget,
  LikableComment,
  MyCommentPage,
} from '@/interfaces/comment';
import { graphqlClient } from '@/lib/graphql';
import type { Lang } from '@/lib/i18n/core';
import { toLanguage } from '@/lib/i18n/language';
import { requestedAt } from '@/lib/requested-at';
import { viewerHeaders } from '@/lib/viewer';
import { toCommentWithTarget, toLikableComment } from './mapper';
import {
  CommentsDocument,
  CreateCommentDocument,
  DeleteCommentDocument,
  MyCommentDocument,
  MyCommentsDocument,
  RecentCommentsDocument,
  UpdateCommentDocument,
} from './queries';
import type { CommentInput } from './rules';

// 다른 사람의 댓글(10개씩). 로그인했으면 본인 댓글은 빠진다.
export async function fetchComments(
  itemId: number,
  lang: Lang,
  after: string | null = null,
): Promise<CommentPage> {
  const at = await requestedAt();
  const { comments } = await graphqlClient.request(
    CommentsDocument,
    { itemId, after, language: toLanguage(lang) },
    await viewerHeaders(),
  );
  return {
    comments: comments.comments.map((comment) => toLikableComment(comment, at)),
    nextCursor: comments.nextCursor,
  };
}

// 로그인한 회원이 이곳에 남긴 댓글. 없으면 null이다.
export async function fetchMyComment(
  itemId: number,
  lang: Lang,
): Promise<LikableComment | null> {
  const at = await requestedAt();
  const { myComment } = await graphqlClient.request(
    MyCommentDocument,
    { itemId, language: toLanguage(lang) },
    await viewerHeaders(),
  );
  return myComment && toLikableComment(myComment, at);
}

// 로그인한 회원이 쓴 모든 댓글(10개씩)
export async function fetchMyComments(
  lang: Lang,
  after: string | null = null,
): Promise<MyCommentPage> {
  const { myComments } = await graphqlClient.request(
    MyCommentsDocument,
    { after, language: toLanguage(lang) },
    await viewerHeaders(),
  );
  return {
    comments: myComments.comments.map(toCommentWithTarget),
    nextCursor: myComments.nextCursor,
    totalCount: myComments.totalCount,
  };
}

// 메인의 리뷰 목록. 누구에게나 같은 공개 정보라 로그인 정보를 보내지 않는다.
export async function fetchRecentComments(
  lang: Lang,
): Promise<CommentWithTarget[]> {
  const { recentComments } = await graphqlClient.request(
    RecentCommentsDocument,
    { language: toLanguage(lang) },
  );
  return recentComments.map(toCommentWithTarget);
}

export async function createComment(
  itemId: number,
  input: CommentInput,
  lang: Lang,
) {
  await graphqlClient.request(
    CreateCommentDocument,
    { itemId, ...input, language: toLanguage(lang) },
    await viewerHeaders(),
  );
}

export async function updateComment(id: number, input: CommentInput) {
  await graphqlClient.request(
    UpdateCommentDocument,
    { id, ...input },
    await viewerHeaders(),
  );
}

export async function deleteComment(id: number) {
  await graphqlClient.request(
    DeleteCommentDocument,
    { id },
    await viewerHeaders(),
  );
}
