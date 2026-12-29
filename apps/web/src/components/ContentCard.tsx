'use client';

import { contentPath } from '@/lib/content-path';
import Link from 'next/link';
import type { ContentSummary } from '@/interfaces/content';
import {
  STATUS_LABEL,
  formatDateRangeShort,
  pickRegionShort,
  pickText,
} from '@/features/contents/format';
import { useT } from '@/lib/i18n/client';
import * as styles from './ContentCard.css';

// distance를 주면 "주변 갈 만한 곳" 모양이 된다: 제목은 한 줄, 맨 아래 줄 왼쪽에 거리·오른쪽에 뱃지.
export function ContentCard({
  item,
  distance,
  badge,
  linked = true,
  oneLine = Boolean(distance),
}: {
  item: ContentSummary;
  distance?: string;
  // 뱃지에 지역 대신 쓸 말(장소의 종류)
  badge?: string;
  // 상세 화면이 없는 장소는 링크로 만들지 않는다.
  linked?: boolean;
  // 제목을 한 줄로(넘치면 …)
  oneLine?: boolean;
}) {
  const t = useT();
  const title = pickText(item.titleEn, item.titleKo, t.lang) ?? '';
  const region = badge ?? pickRegionShort(item.regionEn, item.regionKo, t.lang);
  const dates = formatDateRangeShort(item.startDate, item.endDate);

  const body = (
    <>
      <div className={styles.media}>
        {item.imageUrl ? (
          // 이미지 호스트가 확정되지 않아 next/image 대신 기본 img를 쓴다.
          // oxlint-disable-next-line nextjs/no-img-element
          <img
            src={item.imageUrl}
            alt={title}
            loading="lazy"
            className={styles.image}
          />
        ) : (
          <div className={styles.placeholder}>{t('이미지 없음')}</div>
        )}
        {item.status && (
          <span className={styles.statusBadge}>
            <span
              className={`${styles.dotBase} ${styles.dot[item.status]}`}
              aria-hidden
            />
            {t(STATUS_LABEL[item.status])}
          </span>
        )}
      </div>
      <div className={styles.body}>
        <h3
          className={oneLine ? styles.titleOneLine : styles.title}
          title={oneLine ? title : undefined}
        >
          {title}
        </h3>
        {dates && <p className={styles.meta}>{dates}</p>}
        {distance ? (
          <div className={styles.distanceRow}>
            <span className={styles.distance}>{distance}</span>
            {region && <span className={styles.regionBadge}>{region}</span>}
          </div>
        ) : (
          region && <span className={styles.regionBadge}>{region}</span>
        )}
      </div>
    </>
  );
  return linked ? (
    <Link href={contentPath(item.category, item.id)} className={styles.card}>
      {body}
    </Link>
  ) : (
    <div className={styles.cardStatic}>{body}</div>
  );
}
