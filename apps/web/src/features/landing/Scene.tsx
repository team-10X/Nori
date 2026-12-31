'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';

// 스크롤한 만큼을 --p(0~1)로 넘겨 주는 구역. 움직임은 모두 CSS가 --p로 계산한다.
// 구역이 화면보다 길고 안쪽 무대가 sticky라, --p는 무대가 붙어 있는 동안 0에서 1로 간다.
// 휠이 뚝뚝 끊겨도 부드럽게 보이도록 목표값을 조금씩 따라간다.
const FOLLOW = 0.16;
const NEAR = 0.0004;

export function Scene({
  children,
  className,
  lateAt = 2,
  as: Tag = 'section',
  ...rest
}: {
  children: ReactNode;
  className: string;
  // --p가 이 값을 넘으면 data-late를 붙인다. 아직 안 보이는 링크에 키보드가 가지 않게 할 때 쓴다.
  lateAt?: number;
  as?: ElementType;
  'aria-labelledby'?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // 동작 줄이기: --p를 쓰지 않는 멈춘 화면을 CSS가 따로 그린다.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current = -1;
    let frame = 0;
    let last = 0;

    const target = () => {
      const { top, height } = element.getBoundingClientRect();
      // 무대가 붙어 있는 거리. 휴대폰은 주소창에 따라 innerHeight가 바뀌어 무대의 높이를 쓴다.
      const stage = element.querySelector<HTMLElement>('[data-stage]');
      const distance = height - (stage?.offsetHeight ?? window.innerHeight);
      if (distance <= 0) return 0;
      return Math.min(Math.max(-top / distance, 0), 1);
    };

    const step = (time: number) => {
      const goal = target();
      const frames = last ? Math.min((time - last) / 16.7, 4) : 1;
      last = time;
      // 처음 그릴 때(새로 고침, 뒤로 가기)는 따라가지 않고 바로 맞춘다.
      current =
        current < 0
          ? goal
          : current + (goal - current) * (1 - (1 - FOLLOW) ** frames);
      if (Math.abs(goal - current) < NEAR) current = goal;
      element.style.setProperty('--p', current.toFixed(4));
      element.toggleAttribute('data-late', current >= lateAt);
      if (current === goal) {
        frame = 0;
        last = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
    };

    const wake = () => {
      if (still.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        element.style.removeProperty('--p');
        element.removeAttribute('data-late');
        return;
      }
      if (!frame) frame = requestAnimationFrame(step);
    };

    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    still.addEventListener('change', wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      still.removeEventListener('change', wake);
    };
  }, [lateAt]);

  return (
    <Tag
      ref={ref}
      className={className}
      style={{ '--p': 0 } as CSSProperties}
      {...rest}
    >
      {children}
    </Tag>
  );
}
