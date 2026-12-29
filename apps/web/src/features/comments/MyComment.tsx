'use client';

import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { LikableComment } from '@/interfaces/comment';
import { errorMessage, type ErrorCode } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import { CommentCard } from './CommentCard';
import { CommentForm, type SaveFailure } from './CommentForm';
import type { CommentDraft, CommentInput } from './rules';
import * as styles from './CommentSection.css';

type Props = {
  comment: LikableComment;
  // 저장하지 못하고 남은 글. 있으면 수정할 때 이 글부터 보여 준다.
  draft: CommentDraft | null;
  pending: boolean;
  failure: SaveFailure | null;
  removeFailure: ErrorCode | null;
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onSave: (input: CommentInput) => void;
  onLoggedOut: (draft: CommentDraft) => void;
  // 지울지 묻는 창을 열 때
  onAskDelete: () => void;
  onDelete: () => void;
};

// 목록 맨 앞의 내 댓글. 그 자리에서 고치고, 지울 때는 한 번 더 묻는다.
export function MyComment({
  comment,
  draft,
  pending,
  failure,
  removeFailure,
  editing,
  onEdit,
  onSave,
  onLoggedOut,
  onAskDelete,
  onDelete,
}: Props) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const menuRef = useRef<HTMLDetailsElement>(null);

  if (editing) {
    return (
      <li className={styles.item}>
        <CommentForm
          initial={draft ?? comment}
          submitLabel={t('저장')}
          pending={pending}
          failure={failure}
          onSubmit={onSave}
          onLoggedOut={onLoggedOut}
          onCancel={() => onEdit(false)}
        />
      </li>
    );
  }

  return (
    <>
      <CommentCard
        comment={comment}
        label={t('내 댓글#one')}
        isMine
        menu={
          <details ref={menuRef} className={styles.menu}>
            <summary className={styles.menuButton} aria-label={t('댓글 옵션')}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <circle cx="5" cy="12" r="1.8" fill="currentColor" />
                <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                <circle cx="19" cy="12" r="1.8" fill="currentColor" />
              </svg>
            </summary>
            <div className={styles.menuPanel}>
              <button
                type="button"
                className={styles.editButton}
                onClick={() => onEdit(true)}
              >
                {t('수정')}
              </button>
              <button
                type="button"
                className={styles.deleteButton}
                onClick={() => {
                  menuRef.current?.removeAttribute('open');
                  onAskDelete();
                  setAsking(true);
                }}
              >
                {t('삭제')}
              </button>
            </div>
          </details>
        }
      />
      <ConfirmDialog
        open={asking}
        title={t('이 댓글을 삭제할까요?')}
        confirmLabel={pending ? t('삭제하는 중…') : t('삭제')}
        tone="danger"
        pending={pending}
        error={removeFailure && t(errorMessage(removeFailure, 'changeComment'))}
        onConfirm={onDelete}
        onClose={() => setAsking(false)}
      >
        {t('되돌릴 수 없습니다.')}
      </ConfirmDialog>
    </>
  );
}
