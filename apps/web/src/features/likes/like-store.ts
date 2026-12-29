import type { Likes } from '@/interfaces/likes';
import type { Result } from '@/interfaces/result';
import { noResponse, type ErrorCode } from '@/lib/api-error';

export type SaveLike = (liked: boolean) => Promise<Result<Likes>>;

type Entry = {
  // 서버가 마지막으로 알려 준 상태
  saved: Likes;
  // 마지막으로 누른 상태
  wanted: boolean;
  // 화면에 보여 줄 값. 바뀔 때만 새 객체로 만든다.
  shown: Likes;
  saving: Promise<ErrorCode | null> | null;
};

// 지금 회원. id는 비회원이면 null, 아직 모르거나 확인하지 못했으면 undefined다.
// since보다 먼저 받은 값의 isLiked는 앞의 회원 것이다.
export type LikeViewer = { id: number | null | undefined; since: number };

// 저장을 기다리는 동안 보여 줄 값. 내 것만큼만 더하거나 뺀다.
export function expectedLikes(saved: Likes, wanted: boolean): Likes {
  if (saved.isLiked === wanted) return saved;
  return {
    ...saved,
    isLiked: wanted,
    likeCount: Math.max(saved.likeCount + (wanted ? 1 : -1), 0),
  };
}

// 앞의 회원이 누른 것을 지금 회원에게 보여 주지 않는다.
export const ownLikes = (likes: Likes, { since }: LikeViewer): Likes =>
  likes.isLiked && likes.at < since ? { ...likes, isLiked: false } : likes;

export type LikeStore = ReturnType<typeof createLikeStore>;

// 이 탭에서 누른 좋아요. 목록에서 누른 것이 상세와 마이페이지에도 보이도록 모든 화면이 함께 쓴다.
export function createLikeStore() {
  let viewer: LikeViewer = { id: undefined, since: 0 };
  let entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };

  // 저장하고 있지 않고, 화면이 받은 값(initial)이 더 새것이면 그 값을 쓴다.
  const isOutdated = (entry: Entry, initial: Likes) =>
    entry.saving === null && initial.at > entry.saved.at;

  // 한 번에 하나만 보내고, 그동안 또 눌렀으면 마지막으로 누른 상태를 다시 보낸다.
  async function sync(
    entry: Entry,
    save: SaveLike,
    isCurrent: () => boolean,
  ): Promise<ErrorCode | null> {
    let sent: boolean;
    do {
      sent = entry.wanted;
      // oxlint-disable-next-line no-await-in-loop -- 앞의 저장이 끝난 뒤에 보내야 순서가 뒤바뀌지 않는다.
      const result = await save(sent).catch(noResponse);
      // 그사이 회원이 바뀌었으면 앞의 회원이 누른 것은 보여 주지도 보내지도 않는다.
      if (!isCurrent()) return null;
      if (!result.ok) {
        entry.wanted = entry.saved.isLiked;
        entry.shown = entry.saved;
        notify();
        return result.code;
      }
      entry.saved = result.data;
      entry.shown =
        entry.wanted === sent
          ? entry.saved
          : expectedLikes(entry.saved, entry.wanted);
      notify();
    } while (entry.wanted !== sent);
    entry.wanted = entry.saved.isLiked;
    return null;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getViewer: () => viewer,

    // 회원이 바뀌었으면 앞의 회원이 누른 것을 모두 잊고 true를 돌려준다.
    // at은 회원을 확인한 시각이다. 모르면(로그인이 풀렸을 때) 넣지 않는다.
    setViewer(id: number | null, at = 0): boolean {
      if (id === viewer.id) return false;
      const isChanged = viewer.id !== undefined;
      if (isChanged) entries = new Map();
      viewer = { id, since: isChanged ? Math.max(viewer.since, at) : 0 };
      notify();
      return isChanged;
    },

    // 화면에 보여 줄 값. 누른 적이 없으면 화면이 받은 값 그대로다.
    get(key: string, initial: Likes): Likes {
      const entry = entries.get(key);
      return !entry || isOutdated(entry, initial) ? initial : entry.shown;
    },

    // 화면이 더 새 값을 받았으면 기억해, 그보다 먼저 받은 다른 화면에도 보이게 한다.
    receive(key: string, initial: Likes) {
      const entry = entries.get(key);
      if (!entry || !isOutdated(entry, initial)) return;
      entry.saved = initial;
      entry.shown = initial;
      entry.wanted = initial.isLiked;
      notify();
    },

    // 바로 바꿔 보여 주고 저장한다. 저장하지 못하면 되돌리고 까닭을 돌려준다.
    toggle(key: string, initial: Likes, save: SaveLike) {
      this.receive(key, initial);
      const current = entries;
      const entry: Entry = current.get(key) ?? {
        saved: initial,
        wanted: initial.isLiked,
        shown: initial,
        saving: null,
      };
      current.set(key, entry);
      entry.wanted = !entry.wanted;
      entry.shown = expectedLikes(entry.saved, entry.wanted);
      entry.saving ??= sync(entry, save, () => entries === current).finally(
        () => {
          entry.saving = null;
          notify();
        },
      );
      notify();
      return entry.saving;
    },
  };
}
