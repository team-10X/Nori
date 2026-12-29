'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as styles from './Toast.css';

const DEFAULT_DURATION = 2200;

// 링크처럼 누를 것을 함께 넣을 때는 duration을 길게 준다.
type ShowToast = (message: ReactNode, options?: { duration?: number }) => void;

const ToastContext = createContext<ShowToast | null>(null);

// 화면 아래 가운데에 잠깐 뜨는 안내. 한 번에 하나만 보이고 새 안내가 앞의 것을 바꾼다.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: ReactNode } | null>(
    null,
  );
  const lastId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show: ShowToast = (message, { duration = DEFAULT_DURATION } = {}) => {
    lastId.current += 1;
    setToast({ id: lastId.current, message });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), duration);
  };

  return (
    <ToastContext value={show}>
      {children}
      {/* 낭독기가 새 안내를 읽도록 자리는 늘 두고 안의 글만 바꾼다. */}
      <output aria-live="polite">
        {toast && (
          <span key={toast.id} className={styles.toast}>
            {toast.message}
          </span>
        )}
      </output>
    </ToastContext>
  );
}

// const toast = useToast(); toast(t('저장했습니다'));
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast는 ToastProvider 안에서만 쓸 수 있다.');
  return show;
}
