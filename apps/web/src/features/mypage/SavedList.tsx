'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { ContentCard } from '@/components/ContentCard';
import { pickText } from '@/features/contents/format';
import { appendItems } from '@/features/contents/mapper';
import { SaveHeart } from '@/features/contents/SaveHeart';
import { itemLikeKey, useIsLiked } from '@/features/likes/LikesProvider';
import type { ContentPage, LikableContent } from '@/interfaces/content';
import { errorMessage, noResponse, type ErrorCode } from '@/lib/api-error';
import { LIST_PATH } from '@/lib/content-path';
import { useT } from '@/lib/i18n/client';
import { loadMoreSaved } from './actions';
import { nextSavedPage } from './saved-page';
import * as styles from './MyPage.css';

type More = {
  firstPage: ContentPage;
  items: LikableContent[];
  hasMore: boolean;
  failure: ErrorCode | null;
};

// 하트를 누른 축제나 여행지. 여기서 하트를 꺼도 카드는 남아 있어 다시 누를 수 있고, 화면을 다시 열면 빠진다.
export function SavedList({
  category,
  firstPage,
  pageSize,
}: {
  category: 'EVENT' | 'PLACE';
  // 불러오지 못했으면 null
  firstPage: ContentPage | null;
  pageSize: number;
}) {
  const t = useT();
  const isLiked = useIsLiked();
  const [more, setMore] = useState<More | null>(null);
  const [pending, startTransition] = useTransition();

  if (!firstPage) {
    return (
      <p className={styles.empty} role="alert">
        {t('저장한 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
      </p>
    );
  }
  if (firstPage.items.length === 0) {
    return (
      <>
        <p className={styles.empty}>{t('하트를 누르면 여기에 모입니다.')}</p>
        <div className={styles.cardFoot}>
          <Link href={LIST_PATH[category]} className={styles.outlineButton}>
            {category === 'EVENT' ? t('축제 보기') : t('여행지 보기')}
          </Link>
        </div>
      </>
    );
  }

  // 화면을 다시 받아 첫 쪽이 바뀌면, 이어 받은 것은 옛 목록의 것이라 버린다.
  const current: More =
    more?.firstPage === firstPage
      ? more
      : { firstPage, items: [], hasMore: firstPage.hasMore, failure: null };
  const items = appendItems(firstPage.items, current.items);

  const loadMore = () => {
    if (pending) return;
    setMore({ ...current, failure: null });
    startTransition(async () => {
      const stillSaved = items.filter(({ id, likes }) =>
        isLiked(itemLikeKey(id), likes),
      ).length;
      const result = await loadMoreSaved(
        category,
        nextSavedPage(stillSaved, pageSize),
        t.lang,
      ).catch(noResponse);
      setMore(
        result.ok
          ? {
              firstPage,
              items: [...current.items, ...result.data.items],
              hasMore: result.data.hasMore,
              failure: null,
            }
          : { ...current, failure: result.code },
      );
    });
  };

  return (
    <>
      <ul className={styles.grid}>
        {items.map((item) => (
          <li key={item.id} className={styles.savedItem}>
            <ContentCard item={item} />
            {/* 버튼은 링크 안에 넣을 수 없어 옆에 두고 사진 위에 겹친다. */}
            <SaveHeart
              contentId={item.id}
              title={pickText(item.titleEn, item.titleKo, t.lang) ?? ''}
              likes={item.likes}
              className={styles.savedHeart}
            />
          </li>
        ))}
      </ul>
      {current.failure && (
        <p className={styles.empty} role="alert">
          {t(errorMessage(current.failure))}
        </p>
      )}
      {current.hasMore && (
        <div className={styles.cardFoot}>
          <button
            type="button"
            className={styles.outlineButton}
            onClick={loadMore}
            disabled={pending}
          >
            {pending ? t('불러오는 중…') : t('더 보기')}
          </button>
        </div>
      )}
    </>
  );
}
