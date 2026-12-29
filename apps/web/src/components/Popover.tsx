'use client';

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useT } from '@/lib/i18n/client';
import * as styles from './Popover.css';
import { buttonPill } from './ui.css';

// 안내 상자와 화면 가장자리 사이에 남기는 여백
const SCREEN_MARGIN = 16;
// 고정 헤더의 높이. 버튼이 이 뒤로 들어가면 보이지 않는 것으로 본다.
const HEADER_HEIGHT = 64;
// 버튼과 안내 상자 사이의 간격
const GAP = 8;

const focusTrigger = (trigger: HTMLElement | null) =>
  trigger?.querySelector<HTMLElement>('button, a')?.focus();

type Props = {
  open: boolean;
  onClose: () => void;
  // 상자를 여는 버튼. 상자는 이 버튼 바로 아래에 뜬다.
  trigger: ReactNode;
  // 안내 문장
  children: ReactNode;
  // 닫기 앞에 놓는 행동(로그인 링크 등)
  action?: ReactNode | undefined;
  // 버튼의 어느 쪽 끝에 맞출지
  align?: 'start' | 'end' | undefined;
};

// 버튼 바로 아래에 떠 있는 안내. 화면을 막지 않으며 Esc·바깥 누르기·닫기로 닫는다.
// 화면을 움직여 버튼이 보이지 않게 되어도 닫는다.
export function Popover({
  open,
  onClose,
  trigger,
  children,
  action,
  align = 'start',
}: Props) {
  const t = useT();
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // 상자 안에 있던 포커스가 사라지지 않게 연 버튼으로 돌려보낸다.
      if (boxRef.current?.contains(document.activeElement)) {
        focusTrigger(triggerRef.current);
      }
      onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  // 캐러셀을 넘기거나 헤더 뒤로 들어가 버튼이 가려지면 닫는다. 자르는 칸까지 함께 봐 준다.
  const onHidden = useEffectEvent(onClose);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!open || !wrap) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) onHidden();
      },
      { rootMargin: `-${HEADER_HEIGHT}px 0px 0px 0px` },
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [open]);

  // 넘친 부분을 자르는 칸(메인의 추천 묶음 등) 안에서도 다 보이게 브라우저의 맨 위 층에 띄우고,
  // 버튼 아래에 맞춘다. 화면 밖으로 나가면 안쪽으로 밀고, 아래가 좁으면 버튼 위에 놓는다.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const wrap = wrapRef.current;
    if (!open || !box || !wrap) return;
    const place = () => {
      const button = wrap.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = box;
      const { clientWidth, clientHeight } = document.documentElement;
      const left = align === 'start' ? button.left : button.right - width;
      const maxLeft = clientWidth - SCREEN_MARGIN - width;
      const above = button.top - GAP - height;
      const below = button.bottom + GAP;
      box.style.left = `${Math.max(Math.min(left, maxLeft), SCREEN_MARGIN)}px`;
      box.style.top = `${below + height > clientHeight && above > 0 ? above : below}px`;
    };
    // 맨 위 층을 모르는 브라우저(iOS 16 등)에서는 z-index로 띄운다.
    box.showPopover?.();
    place();
    // 안쪽 칸이 움직여도 따라가도록 capture로 듣는다.
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('resize', place);
    };
  }, [open, align]);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <span className={styles.trigger} ref={triggerRef}>
        {trigger}
      </span>
      {open && (
        <div className={styles.box} popover="manual" ref={boxRef}>
          <div role="alert">{children}</div>
          <div className={styles.actions}>
            {action}
            <button
              type="button"
              className={buttonPill}
              onClick={() => {
                focusTrigger(triggerRef.current);
                onClose();
              }}
            >
              {t('닫기')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
