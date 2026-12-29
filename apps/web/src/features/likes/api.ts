import type { Likes } from '@/interfaces/likes';
import { graphqlClient } from '@/lib/graphql';
import type { Lang } from '@/lib/i18n/core';
import { toLanguage } from '@/lib/i18n/language';
import { viewerHeaders } from '@/lib/viewer';
import { SetCommentLikeDocument, SetItemLikeDocument } from './queries';

export async function saveItemLike(
  itemId: number,
  liked: boolean,
  lang: Lang,
): Promise<Likes> {
  const { setItemLike } = await graphqlClient.request(
    SetItemLikeDocument,
    { itemId, liked, language: toLanguage(lang) },
    await viewerHeaders(),
  );
  return { ...setItemLike, at: Date.now() };
}

export async function saveCommentLike(
  commentId: number,
  liked: boolean,
): Promise<Likes> {
  const { setCommentLike } = await graphqlClient.request(
    SetCommentLikeDocument,
    { commentId, liked },
    await viewerHeaders(),
  );
  return { ...setCommentLike, at: Date.now() };
}
