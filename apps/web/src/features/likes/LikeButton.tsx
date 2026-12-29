'use client';

import { useState } from 'react';
import { HeartIcon } from '@/components/icons';
import { Popover } from '@/components/Popover';
import { useToast } from '@/components/Toast';
import { buttonInk } from '@/components/ui.css';
import { LoginLink } from '@/features/auth/LoginLink';
import type { Likes } from '@/interfaces/likes';
import { errorMessage, type ErrorTask } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import { setCommentLike, setItemLike } from './actions';
import { commentLikeKey, itemLikeKey, useLike } from './LikesProvider';
import type { SaveLike } from './like-store';

type Look = {
  initial: Likes;
  // 화면 낭독기가 읽을 이름
  label: string;
  className: string;
  // 하트 옆에 수를 보여 줄지
  showCount?: boolean | undefined;
  // 로그인 안내를 버튼의 어느 쪽 끝에 맞출지
  align?: 'start' | 'end' | undefined;
};

type Props = Look & {
  likeKey: string;
  save: SaveLike;
  task: ErrorTask;
  // 비회원에게 보여 줄 안내
  loginText: string;
};

// 하트 버튼. 누르면 바로 바뀌고, 저장하지 못하면 되돌리고 알린다. 모양과 위치는 className으로 정한다.
function LikeButton({
  likeKey,
  initial,
  save,
  task,
  loginText,
  label,
  className,
  showCount = false,
  align = 'end',
}: Props) {
  const t = useT();
  const toast = useToast();
  const { isLiked, likeCount, press } = useLike(likeKey, initial, save);
  const [notice, setNotice] = useState<string | null>(null);
  const count = likeCount.toLocaleString('en-US');
  const close = () => setNotice(null);

  const onPress = async () => {
    close();
    const result = await press();
    if (result === null) return;
    if (result === 'login') return setNotice(loginText);
    const message = t(errorMessage(result, task));
    if (result === 'UNAUTHENTICATED') setNotice(message);
    else toast(message);
  };

  return (
    <Popover
      open={notice !== null}
      onClose={close}
      align={align}
      trigger={
        <button
          type="button"
          className={className}
          onClick={onPress}
          aria-pressed={isLiked}
          aria-label={
            showCount ? `${label}, ${t('좋아요 {n}개', { n: count })}` : label
          }
        >
          <HeartIcon filled={isLiked} />
          {showCount && <span>{count}</span>}
        </button>
      }
      action={
        <LoginLink className={buttonInk} onClick={close}>
          {t('로그인')}
        </LoginLink>
      }
    >
      {notice}
    </Popover>
  );
}

// 축제와 여행지의 하트. 언어는 화면이 보여 주는 것을 보낸다(그 언어로 볼 수 있는 곳에만 누를 수 있다).
export function ItemLikeButton({ itemId, ...look }: Look & { itemId: number }) {
  const t = useT();
  return (
    <LikeButton
      {...look}
      likeKey={itemLikeKey(itemId)}
      save={(liked) => setItemLike(itemId, liked, t.lang)}
      task="likeItem"
      loginText={t(
        '저장하면 로그인한 모든 기기에서 볼 수 있습니다. 하트를 누르려면 로그인해 주세요.',
      )}
    />
  );
}

// 다른 사람의 댓글에 누르는 좋아요
export function CommentLikeButton({
  commentId,
  ...look
}: Look & { commentId: number }) {
  const t = useT();
  return (
    <LikeButton
      {...look}
      likeKey={commentLikeKey(commentId)}
      save={(liked) => setCommentLike(commentId, liked)}
      task="likeComment"
      loginText={t('댓글에 좋아요를 누르려면 로그인해 주세요.')}
    />
  );
}
