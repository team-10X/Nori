'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { currentViewer } from '@/features/auth/actions';
import type { ViewerCheck } from '@/features/auth/api';
import type { Likes } from '@/interfaces/likes';
import type { ErrorCode } from '@/lib/api-error';
import {
  createLikeStore,
  ownLikes,
  type LikeStore,
  type SaveLike,
} from './like-store';

type LikesContextValue = {
  store: LikeStore;
  viewer: Promise<ViewerCheck | undefined>;
};

const LikesContext = createContext<LikesContextValue | null>(null);

// 하트를 브라우저에 저장하던 때의 값. 서버로 옮기지 않고 지운다.
const OLD_FAVORITES_KEY = 'nori:favorites';

// 모든 화면을 감싸 이 탭에서 누른 좋아요와 지금 회원을 나눠 준다.
// 회원은 기다리지 않고 받는다(viewer). 기다리면 회원을 확인할 때까지 화면 전체가 늦어진다.
export function LikesProvider({
  viewer,
  children,
}: {
  viewer: Promise<ViewerCheck | undefined>;
  children: ReactNode;
}) {
  const [store] = useState(createLikeStore);
  const router = useRouter();

  // 로그인·로그아웃으로 화면을 다시 받으면 viewer도 새로 온다.
  useEffect(() => {
    let ignored = false;
    void viewer.then((check) => {
      if (!ignored && check) store.setViewer(check.id, check.at);
    });
    return () => {
      ignored = true;
    };
  }, [viewer, store]);

  // 다른 탭에서 로그인이나 로그아웃을 했을 수 있다. 이 탭으로 돌아오면 확인하고, 바뀌었으면 화면을 다시 받는다.
  useEffect(() => {
    const onVisible = async () => {
      if (document.visibilityState !== 'visible') return;
      const check = await currentViewer().catch(() => undefined);
      if (check && store.setViewer(check.id, check.at)) {
        startTransition(() => router.refresh());
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [store, router]);

  useEffect(() => {
    try {
      localStorage.removeItem(OLD_FAVORITES_KEY);
    } catch {
      // 저장이 막힌 브라우저에는 지울 것도 없다.
    }
  }, []);

  return <LikesContext value={{ store, viewer }}>{children}</LikesContext>;
}

function useLikesContext(): LikesContextValue {
  const context = useContext(LikesContext);
  if (!context) throw new Error('좋아요는 LikesProvider 안에서만 쓸 수 있다.');
  return context;
}

// 지금 회원. since는 회원이 바뀔 때마다 달라진다.
export function useLikeViewer() {
  const { store } = useLikesContext();
  return useSyncExternalStore(
    store.subscribe,
    store.getViewer,
    store.getViewer,
  );
}

// 누른 결과. login: 비회원이라 바뀌지 않았다. 그 밖에는 저장하지 못한 까닭, 저장했으면 null
export type PressResult = 'login' | ErrorCode | null;

// key는 무엇에 누른 좋아요인지 구분한다(예: item-126508). received는 서버에서 받은 값이다.
export function useLike(key: string, received: Likes, save: SaveLike) {
  const { store, viewer } = useLikesContext();
  const router = useRouter();
  const current = useLikeViewer();
  const initial = ownLikes(received, current);
  const likes = useSyncExternalStore(
    store.subscribe,
    () => store.get(key, initial),
    () => initial,
  );

  useEffect(() => store.receive(key, initial), [store, key, initial]);

  const press = async (): Promise<PressResult> => {
    // 화면이 뜨자마자 눌러 아직 모를 때만 기다린다. 확인하지 못했으면 API가 판단하게 보낸다.
    const id = current.id === undefined ? (await viewer)?.id : current.id;
    if (id === null) return 'login';
    const code = await store.toggle(key, initial, save);
    if (code === 'UNAUTHENTICATED') {
      store.setViewer(null);
      // 헤더의 회원 메뉴도 비회원으로 맞춘다.
      startTransition(() => router.refresh());
    }
    return code;
  };

  return {
    // 로그아웃한 직후에는 서버에서 받아 둔 값이 앞의 회원 것일 수 있다.
    isLiked: current.id !== null && likes.isLiked,
    likeCount: likes.likeCount,
    press,
  };
}

// 여러 아이템이 지금 눌려 있는지 한 번에 볼 때. 이 탭에서 누른 것을 먼저 본다.
export function useIsLiked() {
  const { store } = useLikesContext();
  return (key: string, initial: Likes) => store.get(key, initial).isLiked;
}

export const itemLikeKey = (id: number) => `item-${id}`;
export const commentLikeKey = (id: number) => `comment-${id}`;
