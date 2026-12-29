import { useState, useTransition } from 'react';
import { appendItems } from '@/features/contents/mapper';
import type { Result } from '@/interfaces/result';
import { noResponse, type ErrorCode } from '@/lib/api-error';

type Page<Item> = { comments: Item[]; nextCursor: string | null };

// 서버가 준 첫 쪽에 "더 보기"로 받은 댓글을 이어 붙인다.
// 화면을 다시 받아 첫 쪽이 바뀌면, 이어 받은 것은 옛 목록의 것이라 버리고 새 첫 쪽부터 시작한다.
export function useMoreComments<Item extends { id: number }>(
  firstPage: Page<Item>,
  load: (after: string) => Promise<Result<Page<Item>>>,
) {
  const [more, setMore] = useState<
    (Page<Item> & { firstPage: Page<Item>; failure: ErrorCode | null }) | null
  >(null);
  const [pending, startTransition] = useTransition();

  const current =
    more?.firstPage === firstPage
      ? more
      : {
          firstPage,
          comments: [],
          nextCursor: firstPage.nextCursor,
          failure: null,
        };
  const { nextCursor } = current;

  const loadMore = () => {
    if (!nextCursor || pending) return;
    setMore({ ...current, failure: null });
    startTransition(async () => {
      const result = await load(nextCursor).catch(noResponse);
      setMore(
        result.ok
          ? {
              firstPage,
              comments: [...current.comments, ...result.data.comments],
              nextCursor: result.data.nextCursor,
              failure: null,
            }
          : { ...current, failure: result.code },
      );
    });
  };

  return {
    comments: appendItems(firstPage.comments, current.comments),
    hasMore: nextCursor !== null,
    failure: current.failure,
    pending,
    loadMore,
  };
}
