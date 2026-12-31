import { keyframes, style } from '@vanilla-extract/css';

const sway = keyframes({
  '0%, 100%': { transform: 'rotate(0deg)' },
  '50%': { transform: 'rotate(10deg)' },
});

// 천천히 깜빡인다. 눈을 누르면 노려보는 것처럼 보여서, 뜬 눈과 감은 눈을 바꿔 보여 준다.
const eyesOpen = keyframes({
  '0%, 77.9%, 90%, 100%': { opacity: 1 },
  '78%, 89.9%': { opacity: 0 },
});
const eyesClosed = keyframes({
  '0%, 77.9%, 90%, 100%': { opacity: 0 },
  '78%, 89.9%': { opacity: 1 },
});

const stillWhenReduced = {
  '(prefers-reduced-motion: reduce)': { animation: 'none' },
} as const;

// 몸에 붙은 쪽(오른쪽 아래)을 축으로 살랑인다.
export const tail = style({
  transformBox: 'fill-box',
  transformOrigin: 'right bottom',
  animation: `${sway} 2.4s ease-in-out infinite`,
  '@media': stillWhenReduced,
});

export const eyes = style({
  animation: `${eyesOpen} 4s linear infinite`,
  '@media': stillWhenReduced,
});

export const closedEyes = style({
  opacity: 0,
  animation: `${eyesClosed} 4s linear infinite`,
  '@media': stillWhenReduced,
});
