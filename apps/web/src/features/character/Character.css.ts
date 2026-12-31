import { globalStyle, keyframes, style } from '@vanilla-extract/css';

export const root = style({
  position: 'relative',
  display: 'block',
  aspectRatio: '120 / 124',
});

// 손과 술이 잘리지 않게 자리보다 크게 그린다. 몸의 크기와 발끝은 평면 그림과 같다.
export const canvas = style({
  position: 'absolute',
  left: '-25%',
  bottom: '-17.4%',
  width: '150%',
  height: 'auto',
  aspectRatio: '1',
  maxWidth: 'none',
  pointerEvents: 'none',
  opacity: 0,
  selectors: { '&[data-ready="true"]': { opacity: 1 } },
});

const appear = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

// 3D가 준비되면 숨긴다. 곧 3D로 바뀔 때 번쩍이지 않게 조금 기다렸다 나오고,
// 3D를 쓸 수 없다고 정해지면 바로 나온다.
export const flat = style({
  position: 'absolute',
  inset: 0,
  animation: `${appear} 0.15s 0.6s backwards`,
  selectors: {
    [`${canvas}[data-flat="true"] + &`]: { animation: 'none' },
    [`${canvas}[data-ready="true"] + &`]: { visibility: 'hidden' },
  },
});

globalStyle(`${flat} > svg`, { width: '100%', height: '100%' });
