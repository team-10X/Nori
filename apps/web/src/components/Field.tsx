import { useId, type ComponentProps, type ReactNode } from 'react';
import * as styles from './Field.css';

type FieldProps = {
  label: string;
  value: string;
  help?: string | undefined;
  error?: string | null | undefined;
  // 글자 수(현재/최대)를 보여 준다. 넘친 글을 잘라 버리지 않으므로, 넘쳤을 때의 오류는 error로 넘긴다.
  limit?: number | undefined;
};

type ControlProps<Tag extends 'input' | 'textarea'> = FieldProps &
  Omit<
    ComponentProps<Tag>,
    keyof FieldProps | 'aria-invalid' | 'aria-describedby' | 'className'
  >;

const number = (n: number) => n.toLocaleString('en-US');

function FieldFrame({
  id,
  label,
  value,
  help,
  error,
  limit,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  const over = limit !== undefined && value.length > limit;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children}
      {(help || error || limit !== undefined) && (
        <div className={styles.foot}>
          <div className={styles.messages}>
            {error && (
              <p id={`${id}-error`} className={styles.error} role="alert">
                {error}
              </p>
            )}
            {help && <p id={`${id}-help`}>{help}</p>}
          </div>
          {limit !== undefined && (
            <span
              id={`${id}-count`}
              className={`${styles.count} ${over ? styles.countOver : ''}`.trim()}
            >
              {number(value.length)}/{number(limit)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// 입력칸을 도움말·오류·글자 수와 이어 준다.
function describe(id: string, { help, error, limit }: FieldProps) {
  const ids = [
    error && `${id}-error`,
    help && `${id}-help`,
    limit !== undefined && `${id}-count`,
  ].filter(Boolean);
  return {
    'aria-invalid': Boolean(error),
    'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
  };
}

// 한 줄 입력칸(이름 등)
export function TextField({
  label,
  value,
  help,
  error,
  limit,
  id: givenId,
  ...rest
}: ControlProps<'input'>) {
  const autoId = useId();
  const id = givenId ?? autoId;
  const field = { label, value, help, error, limit };
  return (
    <FieldFrame id={id} {...field}>
      <input
        type="text"
        {...rest}
        {...describe(id, field)}
        id={id}
        value={value}
        className={styles.input}
      />
    </FieldFrame>
  );
}

// 여러 줄 입력칸(댓글 등)
export function TextArea({
  label,
  value,
  help,
  error,
  limit,
  id: givenId,
  ...rest
}: ControlProps<'textarea'>) {
  const autoId = useId();
  const id = givenId ?? autoId;
  const field = { label, value, help, error, limit };
  return (
    <FieldFrame id={id} {...field}>
      <textarea
        {...rest}
        {...describe(id, field)}
        id={id}
        value={value}
        className={styles.textarea}
      />
    </FieldFrame>
  );
}
