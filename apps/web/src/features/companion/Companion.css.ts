import { keyframes, style } from '@vanilla-extract/css';

export const SIZE = 92;
export const SIZE_SMALL = 66;

// 화면 위에 얹힌 자리. 자리를 차지하지 않고, 캐릭터 말고는 누르는 것을 막지 않는다.
// 왼쪽 위가 기준이고 위치는 Companion이 transform으로 넣는다(발끝의 가운데).
export const anchor = style({
  position: 'fixed',
  left: 0,
  top: 0,
  zIndex: 50,
  width: 0,
  height: 0,
  pointerEvents: 'none',
  visibility: 'hidden',
  vars: { '--size': `${SIZE}px` },
  '@media': { '(max-width: 767px)': { vars: { '--size': `${SIZE_SMALL}px` } } },
});

export const button = style({
  position: 'absolute',
  left: 'calc(var(--size) / -2)',
  bottom: 0,
  width: 'var(--size)',
  height: 'var(--size)',
  padding: 0,
  border: 0,
  borderRadius: 24,
  background: 'none',
  cursor: 'pointer',
  pointerEvents: 'auto',
  WebkitTapHighlightColor: 'transparent',
  selectors: {
    // 뛰는 중에 지나가는 버튼을 대신 누르지 않게 한다.
    '&[data-moving="true"]': { pointerEvents: 'none' },
  },
});

export const body = style({
  display: 'block',
  width: '100%',
  height: '100%',
  transformOrigin: '50% 100%',
});

export const shadow = style({
  position: 'absolute',
  left: 'calc(var(--size) * -0.36)',
  bottom: -5,
  width: 'calc(var(--size) * 0.72)',
  height: 'calc(var(--size) * 0.13)',
  borderRadius: '50%',
  background: 'rgba(43, 26, 18, 0.24)',
  filter: 'blur(3px)',
});

export const speech = style({
  position: 'absolute',
  left: 0,
  bottom: 'calc(var(--size) + 14px)',
  width: 'max-content',
  maxWidth: 'min(250px, calc(100vw - 32px))',
  padding: '11px 18px',
  borderRadius: 20,
  background: '#ffffff',
  color: '#1a1d23',
  fontSize: 15,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  lineHeight: 1.4,
  wordBreak: 'keep-all',
  filter: 'drop-shadow(0 4px 14px rgba(25, 31, 40, 0.2))',
  // --shift: 화면 끝에서 잘리지 않게 옆으로 민 거리
  transform: 'translateX(calc(-50% + var(--shift, 0px)))',
  selectors: {
    '&::after': {
      content: '""',
      position: 'absolute',
      top: 'calc(100% - 1px)',
      left: 'calc(50% - var(--shift, 0px) - 9px)',
      width: 18,
      height: 10,
      background: 'inherit',
      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
    },
  },
});

// 말은 단어마다 아래에서 떠오른다.
const rise = keyframes({
  from: { opacity: 0, transform: 'translateY(0.7em)' },
  to: { opacity: 1, transform: 'translateY(0)' },
});
export const word = style({
  display: 'inline-block',
  whiteSpace: 'pre',
  animation: `${rise} 0.3s cubic-bezier(0.2, 0.8, 0.3, 1.2) backwards`,
  '@media': { '(prefers-reduced-motion: reduce)': { animation: 'none' } },
});
