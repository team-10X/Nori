'use client';

import { ItemLikeButton } from '@/features/likes/LikeButton';
import type { Likes } from '@/interfaces/likes';
import { useT } from '@/lib/i18n/client';
import * as styles from './SaveHeart.css';

// 사진 위의 하트(위치는 className으로). 카드에서는 수를 보여 주지 않는다.
export function SaveHeart({
  contentId,
  title,
  likes,
  className,
}: {
  contentId: number;
  title: string;
  likes: Likes;
  className: string;
}) {
  const t = useT();
  return (
    <div className={`${styles.place} ${className}`}>
      <ItemLikeButton
        itemId={contentId}
        initial={likes}
        label={t('{title} 저장', { title })}
        className={styles.heart}
      />
    </div>
  );
}
