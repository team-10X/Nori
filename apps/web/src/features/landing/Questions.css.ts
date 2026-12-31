import { style, styleVariants } from '@vanilla-extract/css';
import { during, ramp, STILL } from './progress';
import { BAR, INK } from './shared.css';

const TWO_COLUMNS = '(min-width: 900px)';

// 넓은 화면의 캐릭터 너비. 창이 낮으면 함께 작아진다.
const CAT = 'clamp(92px, 17svh, 136px)';
// 카드 위에 비워 두는 자리. 콩 뛰어도 귀가 위쪽 메뉴에 가려지지 않는 높이다.
const HEADROOM = `0.85 * ${CAT}`;

export const scene = style({
  height: '420lvh',
  background: '#ffffff',
  '@media': { [STILL]: { height: 'auto' } },
});

export const stage = style({
  display: 'grid',
  gridTemplateRows: 'auto 1fr',
  gap: '3svh',
  maxWidth: 1240,
  margin: '0 auto',
  padding: `88px 24px calc(56px + ${BAR})`,
  color: INK,
  '@media': {
    [TWO_COLUMNS]: {
      gridTemplateRows: 'none',
      gridTemplateColumns: '1fr 1fr',
      alignItems: 'center',
      gap: 72,
      padding: '64px 40px 0',
    },
    [STILL]: { height: 'auto', paddingBottom: 96 },
  },
});

export const text = style({});

export const title = style({
  '@media': { [TWO_COLUMNS]: { fontSize: 'clamp(44px, 4.8vw, 72px)' } },
});

// 좁은 화면에서는 한 자리에 겹쳐 두고 지금 단계만 보여 준다.
export const steps = style({
  display: 'grid',
  margin: '16px 0 0',
  padding: 0,
  listStyle: 'none',
  '@media': { [TWO_COLUMNS]: { gap: 28, marginTop: 48 } },
});

const stepBase = style({
  gridArea: '1 / 1',
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  '@media': {
    [TWO_COLUMNS]: {
      gridArea: 'auto',
      paddingLeft: 22,
      borderLeft: `4px solid ${INK}`,
    },
    [STILL]: { gridArea: 'auto' },
  },
});

// 앞 글이 다 사라진 뒤에 다음 글이 나온다. 겹쳐 있는 좁은 화면에서 글자가 섞이지 않는다.
const ACTIVE = [
  during(-0.2, -0.1, 0.3, 0.325),
  during(0.335, 0.36, 0.62, 0.645),
  ramp(0.655, 0.68),
];

export const step = styleVariants({ 0: [0], 1: [1], 2: [2] }, ([i]) => [
  stepBase,
  {
    opacity: ACTIVE[i!],
    '@media': {
      [TWO_COLUMNS]: { opacity: `calc(0.45 + 0.55 * ${ACTIVE[i!]})` },
      [STILL]: { opacity: 1 },
    },
  },
]) as Record<number, string>;

export const stepTitle = style({
  fontSize: 20,
  letterSpacing: '-0.02em',
  '@media': { [TWO_COLUMNS]: { fontSize: 27 } },
});

export const stepBody = style({
  // 좁은 화면에서는 오른쪽에 캐릭터가 선다.
  maxWidth: 'calc(100% - 84px)',
  fontSize: 16,
  color: '#596273',
  '@media': { [TWO_COLUMNS]: { maxWidth: 'none' } },
});

export const deck = style({
  position: 'relative',
  display: 'grid',
  alignSelf: 'center',
  justifySelf: 'center',
  width: 'min(100%, 500px)',
  height: 'min(100%, 580px)',
  minHeight: 380,
  perspective: 1400,
  '@media': {
    [TWO_COLUMNS]: {
      // 64px은 메뉴, 48px은 카드 아래 '예시 화면' 글자의 자리
      height: `min(74svh, 620px, 100svh - 64px - 48px - ${HEADROOM})`,
      minHeight: 0,
      margin: `calc(${HEADROOM}) 0 48px`,
    },
    [STILL]: { height: 'auto', gap: 24 },
  },
});

const cardBase = style({
  gridArea: '1 / 1',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 24,
  minHeight: 0,
  padding: '24px 20px',
  borderRadius: 32,
  transformOrigin: '50% 100%',
  '@media': {
    [TWO_COLUMNS]: { gap: 'min(24px, 3svh)', padding: 'min(44px, 5svh) 44px' },
    [STILL]: { gridArea: 'auto', transform: 'none !important' },
  },
});

const COLORS = ['#ffe2a6', '#dfeafb', '#fde3df'];
const START = [0, 0.32, 0.64];

// 다음 카드가 아래에서 넘어와 앞 카드를 뒤로 민다.
export const card = styleVariants({ 0: [0], 1: [1], 2: [2] }, ([i]) => {
  const start = START[i!]!;
  const enter = i === 0 ? '1' : ramp(start - 0.05, start + 0.06);
  const pushed = [1, 2]
    .filter((later) => later > i!)
    .map((later) => ramp(START[later]! - 0.05, START[later]! + 0.06))
    .join(' + ');
  const back = pushed ? `(${pushed})` : '0';
  return [
    cardBase,
    {
      background: COLORS[i!],
      transform: `translateY(calc(130% * (1 - ${enter}) - 26px * ${back})) rotateX(calc(-38deg * (1 - ${enter}))) scale(calc(1 - 0.06 * ${back}))`,
    },
  ];
}) as Record<number, string>;

export const ask = style({
  fontSize: 27,
  fontWeight: 800,
  letterSpacing: '-0.03em',
  wordBreak: 'keep-all',
  '@media': { [TWO_COLUMNS]: { fontSize: 36 } },
});

export const choices = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 12,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const choice = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 68,
  padding: '8px 12px',
  borderRadius: 18,
  background: '#ffffff',
  fontSize: 17,
  fontWeight: 700,
  textAlign: 'center',
  wordBreak: 'keep-all',
  '@media': { [TWO_COLUMNS]: { minHeight: 'min(96px, 15svh)', fontSize: 20 } },
});

const chosen = `calc(${ramp(0.14, 0.17)} - ${ramp(0.32, 0.33)} + ${ramp(0.48, 0.51)})`;

// 스크롤이 지나가면 골라진다. 색과 함께 테두리와 크기도 바뀐다.
export const choicePicked = style([
  choice,
  {
    transform: `scale(calc(1 + 0.05 * ${chosen}))`,
    boxShadow: `0 0 0 calc(4px * ${chosen}) ${INK}, 0 calc(14px * ${chosen}) 30px rgba(26, 29, 35, 0.2)`,
    selectors: {
      '&::after': {
        content: '"✓"',
        position: 'absolute',
        top: -10,
        right: -8,
        display: 'grid',
        placeItems: 'center',
        width: 32,
        height: 32,
        borderRadius: '50%',
        background: INK,
        color: '#ffffff',
        fontSize: 16,
        opacity: chosen,
        transform: `scale(${chosen})`,
      },
    },
  },
]);

export const results = style({
  display: 'grid',
  gap: 10,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const resultRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '8px 12px',
  borderRadius: 20,
  background: '#ffffff',
  selectors: {
    '&:nth-child(1)': {
      transform: `translateY(calc(60px * (1 - ${ramp(0.7, 0.78)})))`,
      opacity: ramp(0.7, 0.76),
    },
    '&:nth-child(2)': {
      transform: `translateY(calc(60px * (1 - ${ramp(0.75, 0.83)})))`,
      opacity: ramp(0.75, 0.81),
    },
    '&:nth-child(3)': {
      transform: `translateY(calc(60px * (1 - ${ramp(0.8, 0.88)})))`,
      opacity: ramp(0.8, 0.86),
    },
  },
  '@media': {
    [STILL]: { transform: 'none !important', opacity: '1 !important' },
  },
});

export const resultArt = style({
  flex: 'none',
  width: 50,
  height: 50,
  '@media': {
    [TWO_COLUMNS]: { width: 'min(68px, 10svh)', height: 'min(68px, 10svh)' },
  },
});

export const resultTitle = style({
  display: 'block',
  fontSize: 16,
  lineHeight: 1.35,
  letterSpacing: '-0.02em',
  '@media': { [TWO_COLUMNS]: { fontSize: 19 } },
  wordBreak: 'keep-all',
});

export const resultWhy = style({ fontSize: 14, color: '#596273' });

export const mascot = style({
  position: 'absolute',
  right: 4,
  top: -62,
  zIndex: 1,
  width: 76,
  // 앞 장면의 캐릭터가 화면을 벗어난 뒤에 튀어나온다. 둘이 함께 보이지 않게 한다.
  transform: `scale(${ramp(0, 0.05)})`,
  transformOrigin: '50% 100%',
  '@media': {
    [STILL]: { transform: 'none' },
    [TWO_COLUMNS]: { right: -34, top: `calc(-0.32 * ${CAT})`, width: CAT },
  },
});

export const sample = style({
  position: 'absolute',
  left: '50%',
  bottom: -32,
  // 넘어오는 카드가 위를 덮는다.
  zIndex: -1,
  transform: 'translateX(-50%)',
  fontSize: 14,
  color: '#596273',
});
