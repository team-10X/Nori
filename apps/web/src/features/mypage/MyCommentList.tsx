'use client';

import Link from 'next/link';
import { loadMoreMyComments } from '@/features/comments/actions';
import { useMoreComments } from '@/features/comments/use-more-comments';
import type { MyCommentPage } from '@/interfaces/comment';
import { errorMessage } from '@/lib/api-error';
import { contentPath } from '@/lib/content-path';
import { useT } from '@/lib/i18n/client';
import * as styles from './MyPage.css';

// 내가 쓴 댓글. 누르면 그 상세로 간다. 10개씩 받아 이어 붙인다.
export function MyCommentList({ firstPage }: { firstPage: MyCommentPage }) {
  const t = useT();
  const { comments, hasMore, failure, pending, loadMore } = useMoreComments(
    firstPage,
    (after) => loadMoreMyComments(after, t.lang),
  );

  return (
    <>
      <ul className={styles.commentList}>
        {comments.map(({ id, content, target }) => (
          <li key={id}>
            <Link
              href={contentPath(target.category, target.id)}
              className={styles.commentRow}
            >
              <span className={styles.commentTitle}>{target.title}</span>
              <span className={styles.commentBody}>{content}</span>
            </Link>
          </li>
        ))}
      </ul>
      {failure && (
        <p className={styles.empty} role="alert">
          {t(errorMessage(failure))}
        </p>
      )}
      {hasMore && (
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
