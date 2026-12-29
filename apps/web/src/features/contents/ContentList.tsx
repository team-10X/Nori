'use client';

import { useState, useTransition } from 'react';
import { ContentRow } from '@/components/ContentRow';
import { useLikeViewer } from '@/features/likes/LikesProvider';
import type { LikableContent } from '@/interfaces/content';
import { useT } from '@/lib/i18n/client';
import { loadMoreContents } from './actions';
import * as styles from './ContentList.css';
import { pickText } from './format';
import { appendItems } from './mapper';
import { SaveHeart } from './SaveHeart';
import * as filterStyles from './FilterLayout.css';

type Props = {
  initialItems: LikableContent[];
  initialHasMore: boolean;
  category: string;
  q?: string | undefined;
  status?: string | undefined;
  // 시·도 코드
  regions?: string[] | undefined;
  from?: string | undefined;
  to?: string | undefined;
};

// 첫 페이지는 서버에서 받아 오고, "더 보기"는 Server Action으로 이어서 받는다.
// 검색어·필터·언어가 바뀌면 부모가 key를 바꿔서 이 컴포넌트가 새로 시작한다.
export function ContentList({
  initialItems,
  initialHasMore,
  category,
  q,
  status,
  regions,
  from,
  to,
}: Props) {
  const t = useT();
  const { since } = useLikeViewer();
  // 이어 받은 쪽. 화면을 다시 받아도 두고, 회원이 바뀌면 하트가 앞의 회원 것이라 버린다.
  const [more, setMore] = useState<{
    since: number;
    items: LikableContent[];
    page: number;
    hasMore: boolean;
  } | null>(null);
  const current =
    more?.since === since
      ? more
      : { since, items: [], page: 1, hasMore: initialHasMore };
  const items = appendItems(initialItems, current.items);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  if (items.length === 0) {
    return <p className={styles.empty}>{t('검색 결과가 없습니다.')}</p>;
  }

  const loadMore = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await loadMoreContents({
          category,
          lang: t.lang,
          q,
          status,
          regions,
          from,
          to,
          page: current.page + 1,
        });
        setMore({
          since,
          items: appendItems(current.items, next.items),
          page: next.page,
          hasMore: next.hasMore,
        });
      } catch {
        setFailed(true);
      }
    });
  };

  return (
    <>
      <ul className={styles.rows}>
        {items.map((item) => (
          <li key={item.id} className={styles.item}>
            <ContentRow item={item} />
            {/* 버튼은 링크 안에 넣을 수 없어 옆에 두고 사진 위에 겹친다. */}
            <SaveHeart
              contentId={item.id}
              likes={item.likes}
              title={pickText(item.titleEn, item.titleKo, t.lang) ?? ''}
              className={styles.itemHeart}
            />
          </li>
        ))}
      </ul>
      {(current.hasMore || failed) && (
        <div className={styles.footer}>
          {failed && (
            <p className={styles.error} role="alert">
              {t('더 불러오지 못했습니다. 다시 시도해 주세요.')}
            </p>
          )}
          <button
            type="button"
            className={styles.button}
            onClick={loadMore}
            disabled={pending}
          >
            {pending ? t('불러오는 중…') : t('더 보기')}
            <span className={filterStyles.moreArrow} aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}
