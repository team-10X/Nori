import type { ReactNode } from 'react';
import { HeartIcon } from '@/components/icons';
import { RatingStars } from '@/components/Rating';
import { visuallyHidden } from '@/components/ui.css';
import { CommentLikeButton } from '@/features/likes/LikeButton';
import type { LikableComment } from '@/interfaces/comment';
import { useT } from '@/lib/i18n/client';
import { CommentAvatar } from './CommentAvatar';
import * as styles from './CommentSection.css';

// 서버와 브라우저가 같은 결과를 내도록 시간대를 고정한다.
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Seoul',
});

type Props = {
  comment: LikableComment;
  // 이름 옆의 뱃지("내 댓글")와 오른쪽 끝의 메뉴. 본인 댓글에만 있다.
  label?: string;
  menu?: ReactNode;
  // 본인 댓글에는 좋아요를 누를 수 없어 수만 보여 준다.
  isMine?: boolean;
};

export function CommentCard({ comment, label, menu, isMine = false }: Props) {
  const t = useT();
  const { likes } = comment;
  const likeCount = likes.likeCount.toLocaleString('en-US');
  return (
    <li className={styles.item}>
      <div className={styles.head}>
        <div className={styles.authorRow}>
          <CommentAvatar name={comment.authorName} />
          <span className={styles.author}>{comment.authorName}</span>
          {label && <span className={styles.mine}>{label}</span>}
        </div>
        {menu}
      </div>
      <div className={styles.rating}>
        <RatingStars value={comment.rating} />
      </div>
      <p className={styles.body}>{comment.content}</p>
      <div className={styles.foot}>
        {isMine ? (
          <span className={styles.likeCount}>
            <HeartIcon />
            <span aria-hidden>{likeCount}</span>
            <span className={visuallyHidden}>
              {t('좋아요 {n}개', { n: likeCount })}
            </span>
          </span>
        ) : (
          <CommentLikeButton
            commentId={comment.id}
            initial={likes}
            label={t('{name}님의 댓글에 좋아요', { name: comment.authorName })}
            className={styles.likeButton}
            showCount
            align="start"
          />
        )}
        <p>
          <time dateTime={comment.createdAt}>
            {dateFormatter
              .format(new Date(comment.createdAt))
              .replaceAll('-', '.')}
          </time>
          {comment.isEdited && (
            <span className={styles.edited}>{t('(수정됨)')}</span>
          )}
        </p>
      </div>
    </li>
  );
}
