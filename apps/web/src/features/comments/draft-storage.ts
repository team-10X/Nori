import { isScore, type CommentDraft } from './rules';

// 로그인이 풀려 저장하지 못한 글을 로그인하고 돌아올 때까지 이 탭(sessionStorage)에 둔다.
// 다른 회원으로 로그인하면 보여 주지 않도록 쓴 회원의 번호를 함께 담는다.
export type StoredDraft = {
  viewerId: number;
  // 이미 남긴 댓글을 고치던 중이었는지
  editing: boolean;
  draft: CommentDraft;
};

const PREFIX = 'nori:comment-draft:';
const keyOf = (contentId: number) => `${PREFIX}${contentId}`;

// 저장된 값을 읽는다. 모양이 다르거나 다른 회원의 글이면 null이다.
export function parseStoredDraft(
  raw: string | null,
  viewerId: number,
): StoredDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredDraft> | null;
    const draft = value?.draft;
    if (value?.viewerId !== viewerId || typeof draft?.content !== 'string') {
      return null;
    }
    return {
      viewerId,
      editing: value.editing === true,
      draft: {
        rating: isScore(draft.rating) ? draft.rating : null,
        content: draft.content,
      },
    };
  } catch {
    return null;
  }
}

// 저장이 막힌 브라우저에서는 조용히 넘어간다.
export function storeDraft(contentId: number, stored: StoredDraft) {
  try {
    sessionStorage.setItem(keyOf(contentId), JSON.stringify(stored));
  } catch {
    return;
  }
}

export function clearDraft(contentId: number) {
  try {
    sessionStorage.removeItem(keyOf(contentId));
  } catch {
    return;
  }
}

// 탈퇴한 회원이 쓰던 글을 모두 지운다.
export function clearAllDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(PREFIX)) sessionStorage.removeItem(key);
    }
  } catch {
    return;
  }
}

// 남겨 둔 글을 꺼내고 지운다.
export function takeDraft(
  contentId: number,
  viewerId: number,
): StoredDraft | null {
  try {
    const raw = sessionStorage.getItem(keyOf(contentId));
    clearDraft(contentId);
    return parseStoredDraft(raw, viewerId);
  } catch {
    return null;
  }
}
