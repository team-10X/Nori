'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { TextField } from '@/components/Field';
import { useToast } from '@/components/Toast';
import { buttonInk, buttonPill, buttonSecondary } from '@/components/ui.css';
import { updateMyName } from '@/features/auth/actions';
import { LoginLink } from '@/features/auth/LoginLink';
import { MAX_NAME_LENGTH, validateName } from '@/features/auth/rules';
import { errorMessage, noResponse, type ErrorCode } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import * as styles from './MyPage.css';

// 프로필 카드의 이름. 그 자리에서 고친다. 저장하지 못하면 넣은 이름을 그대로 둔다.
export function ProfileName({ name }: { name: string }) {
  const t = useT();
  const toast = useToast();
  // 고치고 있는 이름. 고치지 않는 동안에는 null
  const [draft, setDraft] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<ErrorCode | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const isEditing = draft !== null;
  const wasEditing = useRef(false);

  // 누른 버튼이 사라져도 키보드 위치를 잃지 않게 한다.
  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
    else if (wasEditing.current) editRef.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);

  const close = () => {
    setDraft(null);
    setSubmitted(false);
    setFailure(null);
  };

  if (draft === null) {
    return (
      <>
        <p className={styles.name}>{name}</p>
        <p className={styles.sub}>{t('Google 계정으로 로그인')}</p>
        <button
          ref={editRef}
          type="button"
          className={`${buttonPill} ${styles.editName}`}
          onClick={() => setDraft(name)}
        >
          {t('이름 수정')}
        </button>
      </>
    );
  }

  const invalid = submitted ? validateName(draft) : null;

  const save = () => {
    setSubmitted(true);
    setFailure(null);
    if (validateName(draft)) {
      inputRef.current?.focus();
      return;
    }
    startTransition(async () => {
      const result = await updateMyName(draft).catch(noResponse);
      // 새 이름으로 다시 그린 화면과 함께 바꾼다.
      startTransition(() => {
        if (result.ok) {
          close();
          toast(t('저장했습니다.'));
        } else {
          setFailure(result.code);
        }
      });
    });
  };

  return (
    <form
      className={styles.nameForm}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) save();
      }}
    >
      <TextField
        ref={inputRef}
        label={t('이름#field')}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        limit={MAX_NAME_LENGTH}
        help={t('댓글에 이 이름이 보입니다.')}
        error={invalid && t(invalid)}
        autoComplete="off"
        aria-required
        readOnly={pending}
      />
      {failure && (
        <p className={styles.formError} role="alert">
          {t(errorMessage(failure, 'updateName'))}{' '}
          {failure === 'UNAUTHENTICATED' && (
            <LoginLink className={styles.formLink}>{t('로그인')}</LoginLink>
          )}
        </p>
      )}
      <div className={styles.formButtons}>
        <button
          type="button"
          className={buttonSecondary}
          onClick={close}
          disabled={pending}
        >
          {t('취소')}
        </button>
        <button type="submit" className={buttonInk} disabled={pending}>
          {pending ? t('저장하는 중…') : t('저장')}
        </button>
      </div>
    </form>
  );
}
