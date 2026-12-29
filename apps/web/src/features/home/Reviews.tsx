import Link from 'next/link';
import { Suspense } from 'react';
import { fetchRecentComments } from '@/features/comments/api';
import { CommentAvatar } from '@/features/comments/CommentAvatar';
import { contentPath } from '@/lib/content-path';
import { getT } from '@/lib/i18n/server';
import { ReviewCarousel } from './ReviewCarousel';
import * as styles from './Reviews.css';

// 메인의 리뷰 목록: 여러 축제·여행지에 달린 최근 댓글. 누르면 그 상세로 간다.
export function Reviews() {
  return (
    <Suspense fallback={<div className={styles.placeholder} aria-hidden />}>
      <ReviewList />
    </Suspense>
  );
}

// 불러오지 못했거나 댓글이 없으면 섹션을 통째로 숨긴다.
async function ReviewList() {
  const t = await getT();
  const reviews = await fetchRecentComments(t.lang).catch(() => []);
  if (reviews.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="reviews">
      <h2 id="reviews" className={styles.title}>
        {t('여행자들이 남긴 생생 리뷰')}
      </h2>
      <p className={styles.sub}>
        {t('축제와 여행지에 달린 최근 댓글을 모았어요.')}
      </p>
      <ReviewCarousel>
        {reviews.map(({ id, authorName, content, target }) => (
          <Link
            key={id}
            href={contentPath(target.category, target.id)}
            className={styles.card}
          >
            <span className={styles.avatar}>
              <CommentAvatar name={authorName} />
            </span>
            <span className={styles.body}>{content}</span>
            <span className={styles.content}>{target.title}</span>
            <span className={styles.author}>{authorName}</span>
          </Link>
        ))}
      </ReviewCarousel>
    </section>
  );
}
