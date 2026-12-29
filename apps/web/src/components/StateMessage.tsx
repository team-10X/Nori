import Link from 'next/link';
import * as styles from './StateMessage.css';
import { buttonPill, buttonPrimary } from './ui.css';

export type StateAction =
  | { label: string; href: string }
  | { label: string; onClick: () => void; pending?: boolean };

type Props = {
  // empty: 보여 줄 것이 없음, error: 불러오지 못함
  kind: 'empty' | 'error';
  message: string;
  title?: string | undefined;
  // 다음에 할 일(다시 시도 버튼 또는 링크)
  action?: StateAction | undefined;
  size?: 'page' | 'section' | undefined;
};

// 결과 없음과 오류를 알리는 공통 문장. 서버 컴포넌트에서는 href가 있는 action만 쓸 수 있다.
export function StateMessage({
  kind,
  message,
  title,
  action,
  size = 'section',
}: Props) {
  const Title = size === 'page' ? 'h1' : 'p';
  const buttonClass = size === 'page' ? buttonPrimary : buttonPill;

  return (
    <div className={styles.wrap[size]}>
      <div role={kind === 'error' ? 'alert' : 'status'}>
        {title && <Title className={styles.title[size]}>{title}</Title>}
        <p
          className={`${styles.text[size]} ${title ? styles.titleGap : ''}`.trim()}
        >
          {message}
        </p>
      </div>
      {action && (
        <div className={styles.action[size]}>
          {'href' in action ? (
            <Link href={action.href} className={buttonClass}>
              {action.label}
            </Link>
          ) : (
            <button
              type="button"
              className={buttonClass}
              onClick={action.onClick}
              disabled={action.pending}
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
