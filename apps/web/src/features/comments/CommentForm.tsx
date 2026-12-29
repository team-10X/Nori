'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { TextArea } from '@/components/Field';
import { RatingInput } from '@/components/Rating';
import { LoginLink } from '@/features/auth/LoginLink';
import { errorMessage, type ErrorCode, type ErrorTask } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import {
  MAX_COMMENT_LENGTH,
  validateComment,
  type CommentDraft,
  type CommentInput,
} from './rules';
import * as styles from './CommentSection.css';

// 저장에 실패한 까닭과 그때 하던 일(새로 쓰기, 고치기)
export type SaveFailure = { code: ErrorCode; task: ErrorTask };

type Props = {
  initial: CommentDraft;
  submitLabel: string;
  pending: boolean;
  // 저장에 실패했을 때. 쓰던 글은 그대로 둔다.
  failure: SaveFailure | null;
  onSubmit: (input: CommentInput) => void;
  // 로그인이 풀렸을 때 쓰던 글을 알린다. 로그인 화면에 다녀와도 이어 쓸 수 있게 부모가 남겨 둔다.
  onLoggedOut: (draft: CommentDraft) => void;
  // 있으면 취소 버튼을 보여 준다(수정할 때).
  onCancel?: () => void;
};

// 별점과 글을 받는 칸. 새 댓글과 수정이 함께 쓴다.
// 빠진 칸은 처음 제출한 뒤부터 알리고, 제출할 때 첫 번째 잘못된 칸으로 포커스를 옮긴다.
export function CommentForm({
  initial,
  submitLabel,
  pending,
  failure,
  onSubmit,
  onLoggedOut,
  onCancel,
}: Props) {
  const t = useT();
  const [rating, setRating] = useState(initial.rating);
  const [content, setContent] = useState(initial.content);
  const [submitted, setSubmitted] = useState(false);
  const ratingRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const errors = submitted ? validateComment({ rating, content }) : {};

  const loggedOut = failure?.code === 'UNAUTHENTICATED';
  const keepDraft = useEffectEvent(onLoggedOut);
  // 실패한 뒤에 더 고친 글도 남도록 바뀔 때마다 알린다.
  useEffect(() => {
    if (loggedOut) keepDraft({ rating, content });
  }, [loggedOut, rating, content]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    const found = validateComment({ rating, content });
    if (rating === null || found.rating) {
      ratingRef.current?.focus();
    } else if (found.content) {
      contentRef.current?.focus();
    } else {
      onSubmit({ rating, content });
    }
  };

  return (
    <form className={styles.fields} onSubmit={submit} noValidate>
      <RatingInput
        label={t('별점')}
        value={rating}
        onChange={setRating}
        error={errors.rating && t(errors.rating)}
        required
        disabled={pending}
        ref={ratingRef}
      />
      <TextArea
        label={onCancel ? t('내 댓글 수정') : t('댓글 작성')}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        limit={MAX_COMMENT_LENGTH}
        error={errors.content && t(errors.content)}
        placeholder={t('다녀온 느낌이나 도움이 될 이야기를 남겨 주세요.')}
        aria-required
        readOnly={pending}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- 수정을 시작한 직후 바로 입력할 수 있게 한다.
        autoFocus={onCancel !== undefined}
        ref={contentRef}
      />
      {failure && (
        <p className={styles.error} role="alert">
          {t(errorMessage(failure.code, failure.task))}{' '}
          {loggedOut && (
            <LoginLink className={styles.inlineLink}>{t('로그인')}</LoginLink>
          )}
        </p>
      )}
      <div className={styles.formButtons}>
        {onCancel && (
          <button
            type="button"
            className={styles.cancel}
            onClick={onCancel}
            disabled={pending}
          >
            {t('취소')}
          </button>
        )}
        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? t('저장하는 중…') : submitLabel}
        </button>
      </div>
    </form>
  );
}
