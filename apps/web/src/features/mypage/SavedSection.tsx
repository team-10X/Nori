'use client';

import { useState } from 'react';
import { PillTabPanel, PillTabs } from '@/components/PillTabs';
import type { ContentPage } from '@/interfaces/content';
import { useT } from '@/lib/i18n/client';
import { SavedList } from './SavedList';
import * as styles from './MyPage.css';

type Props = {
  // 하트를 누른 것의 첫 쪽. 불러오지 못했으면 null
  festivals: ContentPage | null;
  places: ContentPage | null;
  pageSize: number;
  commentCount: number | null;
};

// 맨 위의 활동 요약(숫자)과 저장한 곳 목록. 숫자는 왼쪽 메뉴와 같이 서버가 센 것을 쓴다.
export function SavedSection({
  festivals,
  places,
  pageSize,
  commentCount,
}: Props) {
  const t = useT();
  const [category, setCategory] = useState<'EVENT' | 'PLACE'>(
    festivals?.totalCount === 0 && places?.totalCount ? 'PLACE' : 'EVENT',
  );
  const stats = [
    { label: t('저장한 축제'), value: festivals?.totalCount },
    { label: t('저장한 여행지'), value: places?.totalCount },
    { label: t('댓글'), value: commentCount },
  ];

  return (
    <>
      <section className={styles.card} aria-labelledby="activity">
        <h2 id="activity" className={styles.cardTitle}>
          {t('내 활동')}
        </h2>
        <dl className={styles.stats}>
          {stats.map((s) => (
            <div key={s.label} className={styles.stat}>
              <dt className={styles.statLabel}>{s.label}</dt>
              <dd className={styles.statValue}>{s.value ?? '–'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="saved" className={styles.card} aria-labelledby="saved-title">
        <h2 id="saved-title" className={styles.cardTitle}>
          {t('저장한 곳')}
        </h2>
        <PillTabs
          id="saved-list"
          label={t('저장한 곳')}
          selected={category}
          tabs={[
            { key: 'EVENT', label: t('축제') },
            { key: 'PLACE', label: t('여행지') },
          ]}
          onChange={setCategory}
        />
        <PillTabPanel id="saved-list" selected={category}>
          <div className={styles.savedPanel}>
            {/* key: 종류를 바꾸면 이어 받은 목록을 새로 시작한다. */}
            <SavedList
              key={category}
              category={category}
              firstPage={category === 'EVENT' ? festivals : places}
              pageSize={pageSize}
            />
          </div>
        </PillTabPanel>
      </section>
    </>
  );
}
