'use client';

import { useId, type Ref } from 'react';
import { useT } from '@/lib/i18n/client';
import * as styles from './Rating.css';

const SCORES = [1, 2, 3, 4, 5] as const;
export type Score = (typeof SCORES)[number];

// 채운 별과 빈 별은 색만이 아니라 모양(속을 채움)으로도 구분된다.
function Star({ filled, size }: { filled: boolean; size: number }) {
  return (
    <svg
      className={filled ? styles.starFilled : styles.starEmpty}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      strokeWidth={1.6}
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3.6l2.5 5.7 6.2.7-4.6 4.1 1.3 6.1-5.4-3.1-5.4 3.1 1.3-6.1L3.3 10l6.2-.7Z" />
    </svg>
  );
}

type RatingInputProps = {
  label: string;
  value: Score | null;
  onChange: (value: Score) => void;
  error?: string | null | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  // 제출할 때 별점이 빠졌으면 이 라디오로 포커스를 옮긴다.
  ref?: Ref<HTMLInputElement> | undefined;
};

// 별점 입력. 라디오 그룹이라 Tab으로 들어와 화살표 키로 고른다.
export function RatingInput({
  label,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  ref,
}: RatingInputProps) {
  const t = useT();
  const id = useId();

  return (
    <fieldset
      role="radiogroup"
      className={styles.field}
      disabled={disabled}
      aria-required={required}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.options}>
        {SCORES.map((score) => (
          <label key={score} className={styles.option}>
            <input
              ref={score === (value ?? 1) ? ref : undefined}
              type="radio"
              className={styles.radio}
              name={`${id}-rating`}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              aria-label={t('5점 중 {n}점', { n: score })}
            />
            <Star filled={value !== null && score <= value} size={28} />
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

// 댓글 하나에 매긴 별점(표시 전용)
export function RatingStars({
  value,
  size = 16,
}: {
  value: number;
  size?: number | undefined;
}) {
  const t = useT();
  return (
    <span className={styles.stars}>
      <span className={styles.hidden}>{t('5점 중 {n}점', { n: value })}</span>
      {SCORES.map((score) => (
        <Star key={score} filled={score <= value} size={size} />
      ))}
    </span>
  );
}

// "★ 4.3 · 댓글 12개". 댓글이 없으면 평균 대신 없다는 문장을 보여 준다.
export function RatingSummary({
  average,
  count,
}: {
  average: number | null;
  count: number;
}) {
  const t = useT();
  if (average === null || count === 0) {
    return <span className={styles.summary}>{t('아직 댓글이 없습니다.')}</span>;
  }

  const score = average.toFixed(1);
  return (
    <span className={styles.summary}>
      <span className={styles.average}>
        <span className={styles.hidden}>
          {t('평균 별점 5점 중 {n}점', { n: score })}
        </span>
        <Star filled size={16} />
        <span aria-hidden>{score}</span>
      </span>
      <span aria-hidden>·</span>
      <span>
        {t(count === 1 ? '댓글 {n}개#one' : '댓글 {n}개', {
          n: count.toLocaleString('en-US'),
        })}
      </span>
    </span>
  );
}
