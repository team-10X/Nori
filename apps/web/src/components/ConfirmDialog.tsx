'use client';

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useT } from '@/lib/i18n/client';
import * as styles from './ConfirmDialog.css';
import { buttonDanger, buttonInk, buttonSecondary } from './ui.css';

type Props = {
  open: boolean;
  title: string;
  // 설명. 문장이나 목록을 넣는다.
  children?: ReactNode | undefined;
  confirmLabel: string;
  cancelLabel?: string | undefined;
  // danger: 삭제·탈퇴처럼 되돌릴 수 없는 일
  tone?: 'default' | 'danger' | undefined;
  // 진행 중에는 버튼·Esc·배경 누르기로 닫을 수 없다.
  pending?: boolean | undefined;
  // 실패했을 때 버튼 위에 보여 줄 문장
  error?: string | null | undefined;
  onConfirm: () => void;
  onClose: () => void;
};

// 되돌리기 어려운 일을 하기 전에 한 번 더 묻는 대화상자.
// 포커스 가두기와, 닫은 뒤 연 버튼으로 돌아가는 것은 브라우저의 showModal()이 맡는다.
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  pending = false,
  error,
  onConfirm,
  onClose,
}: Props) {
  const t = useT();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // 다른 화면으로 떠나도 이 화면은 숨은 채 남을 수 있다. 정리할 때 닫아야 그 화면이 막히지 않는다.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => dialog.close();
  }, [open]);

  const requestClose = () => {
    if (!pending) onClose();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- 배경 누르기의 키보드 대안은 Esc다.
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={children ? `${id}-description` : undefined}
      aria-busy={pending}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      onKeyDown={(event) => {
        // cancel만 막으면 Esc를 두 번 눌렀을 때 닫히는 브라우저가 있어 키 입력부터 막는다.
        if (pending && event.key === 'Escape') event.preventDefault();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={(event) => {
        // open이 바뀌어 닫힌 것이 아니라 브라우저가 닫은 경우에만 알린다.
        if (open && !event.currentTarget.open) onClose();
      }}
    >
      <div className={styles.content}>
        <h2 id={`${id}-title`} className={styles.title}>
          {title}
        </h2>
        {children && (
          <div id={`${id}-description`} className={styles.description}>
            {children}
          </div>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {/* disabled로 막으면 포커스가 사라지므로 aria-disabled로 알리고 동작만 막는다. */}
        <div className={styles.actions}>
          <button
            ref={cancelRef}
            type="button"
            className={`${buttonSecondary} ${styles.action}`}
            aria-disabled={pending}
            onClick={requestClose}
          >
            {cancelLabel ?? t('취소')}
          </button>
          <button
            type="button"
            className={`${tone === 'danger' ? buttonDanger : buttonInk} ${styles.action}`}
            aria-disabled={pending}
            onClick={() => {
              if (!pending) onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
