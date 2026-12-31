import { style } from '@vanilla-extract/css';
import { STILL, WIDE } from './progress';

// 문풍지에 비친 등불 색. 첫 두 구역을 한 공간처럼 잇는다.
export const LAMP = '#ffe2a6';
export const INK = '#1a1d23';

// 주소창이 접힌 높이(lvh)와 펴진 높이(svh)의 차이. 아래에 붙는 요소를 이만큼 올려 가려지지 않게 한다.
export const BAR = '(100lvh - 100svh)';

// 화면에 붙어 있는 무대. 휴대폰에서 주소창이 접혀도 아래가 비지 않게 가장 큰 높이를 쓴다.
// 요소에 data-stage를 함께 붙인다(Scene.tsx).
export const stage = style({
  position: 'sticky',
  top: 0,
  height: '100lvh',
  overflow: 'hidden',
  '@media': { [STILL]: { position: 'relative' } },
});

export const headline = style({
  fontSize: 'clamp(34px, 9.4vw, 52px)',
  fontWeight: 800,
  lineHeight: 1.16,
  letterSpacing: '-0.035em',
  wordBreak: 'keep-all',
  textWrap: 'balance',
  '@media': { [WIDE]: { fontSize: 'clamp(52px, 6.4vw, 104px)' } },
});

export const lead = style({
  fontSize: 17,
  lineHeight: 1.55,
  wordBreak: 'keep-all',
  textWrap: 'pretty',
  '@media': { [WIDE]: { fontSize: 21 } },
});

// 큰 행동 버튼. 밝은 면에는 dark, 사진과 짙은 면에는 light
const cta = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 56,
  padding: '0 28px',
  borderRadius: 14,
  fontSize: 17,
  fontWeight: 700,
  transition: 'transform 0.15s ease',
  selectors: {
    '&:hover': { transform: 'translateY(-2px)' },
    '&:active': { transform: 'scale(0.97)' },
  },
});

export const ctaDark = style([cta, { background: INK, color: '#ffffff' }]);
export const ctaLight = style([cta, { background: '#ffffff', color: INK }]);
