import { keyframes, style } from '@vanilla-extract/css';
import { ramp, STILL, WIDE } from './progress';
import { BAR, INK, LAMP } from './shared.css';

// 사진 속 불 켜진 가운데 문의 자리(사진 높이의 71%)로 다가간다.
const DOOR_Y = 71;
const ZOOM = 14;
const near = ramp(0, 0.6);
const zoom = `(1 + ${ZOOM} * ${near} * ${near} * ${near})`;
const open = ramp(0.62, 0.88);

export const scene = style({
  height: '420lvh',
  background: LAMP,
  '@media': { [STILL]: { height: 'auto' } },
});

// 스크롤 거리 320lvh의 0.57 지점에서 끝난다.
export const headerOver = style({
  position: 'absolute',
  top: 0,
  height: '188lvh',
  '@media': { [STILL]: { height: '100svh' } },
});

export const stage = style({ background: '#2a1a10', color: '#ffffff' });

// 문이 화면 가운데로 오도록 다가가는 만큼 위로 옮긴다.
export const camera = style({
  position: 'absolute',
  inset: 0,
  transform: `translateY(calc(${50 - DOOR_Y}% * ${near}))`,
  '@media': { [STILL]: { transform: 'none' } },
});

export const photo = style({
  objectFit: 'cover',
  objectPosition: `50% ${DOOR_Y}%`,
  transformOrigin: `50% ${DOOR_Y}%`,
  transform: `scale(calc${zoom})`,
  willChange: 'transform',
  '@media': { [STILL]: { transform: 'none' } },
});

// 문 안쪽. 문이 화면을 다 덮은 뒤에 사진을 가린다.
export const room = style({
  position: 'absolute',
  inset: '-30svh 0',
  background: `radial-gradient(closest-side at 50% 63%, #fffaf0 0%, ${LAMP} 100%)`,
  opacity: ramp(0.56, 0.6),
  '@media': { [STILL]: { display: 'none' } },
});

export const doors = style({
  position: 'absolute',
  left: 0,
  top: `${DOOR_Y - 50}%`,
  width: '100%',
  height: '100%',
  display: 'flex',
  perspective: 1500,
  opacity: ramp(0.3, 0.42),
  transform: `scale(calc${zoom.replace(/^\(/, '((')} / ${ZOOM + 1}))`,
  '@media': {
    // 세로 화면에서는 사진 속 문이 더 넓어 보여, 다 다가간 뒤에 겹친다.
    '(max-width: 767px)': { opacity: ramp(0.42, 0.5) },
    [STILL]: { display: 'none' },
  },
});

// 창호: 가는 살을 세로로 촘촘히, 가로로는 위·가운데·아래에 다섯 줄씩 짠 띠살문
const WOOD = '#4b2d19';
const slats = `repeating-linear-gradient(90deg, ${WOOD} 0 7px, transparent 7px 46px)`;
const band = `repeating-linear-gradient(0deg, ${WOOD} 0 7px, transparent 7px 34px)`;
const leaf = style({
  position: 'relative',
  width: '50%',
  height: '100%',
  border: `22px solid ${WOOD}`,
  background: [
    `${band} 0 7% / 100% 143px no-repeat`,
    `${band} 0 50% / 100% 143px no-repeat`,
    `${band} 0 93% / 100% 143px no-repeat`,
    slats,
    'radial-gradient(circle at var(--lamp) 50%, #fff3cf 0%, #ffcf73 55%, #d98b2e 100%)',
  ].join(', '),
  boxShadow: 'inset 0 0 0 3px #7a4c2c, inset 0 0 90px rgba(90, 45, 10, 0.45)',
  backfaceVisibility: 'visible',
  '@media': {
    '(max-width: 767px)': { borderWidth: 14 },
  },
  selectors: {
    // 둥근 문고리
    '&::after': {
      content: '""',
      position: 'absolute',
      top: '52%',
      width: 46,
      height: 46,
      borderRadius: '50%',
      border: '7px solid #2b2320',
      boxShadow: '0 3px 6px rgba(0, 0, 0, 0.35)',
    },
  },
});

export const leafLeft = style([
  leaf,
  {
    vars: { '--lamp': '100%' },
    transformOrigin: '0 50%',
    transform: `rotateY(calc(-108deg * ${open}))`,
    selectors: { '&::after': { right: 10 } },
  },
]);

export const leafRight = style([
  leaf,
  {
    vars: { '--lamp': '0%' },
    transformOrigin: '100% 50%',
    transform: `rotateY(calc(108deg * ${open}))`,
    selectors: { '&::after': { left: 10 } },
  },
]);

// 글자가 놓이는 위쪽과 버튼이 있는 아래쪽만 어둡게 한다.
export const shade = style({
  position: 'absolute',
  inset: 0,
  background:
    'linear-gradient(180deg, rgba(16, 20, 32, 0.82) 0%, rgba(16, 20, 32, 0.66) 46%, rgba(16, 20, 32, 0) 62%, rgba(16, 20, 32, 0.5) 100%)',
  opacity: `calc(1 - ${ramp(0.06, 0.3)})`,
});

// 눈은 화면 전체에 고정되는 그림이라, transform으로 이 구역 안에 가둔다.
export const snow = style({
  position: 'absolute',
  inset: 0,
  transform: 'translateZ(0)',
  opacity: `calc(1 - ${ramp(0.3, 0.5)})`,
  pointerEvents: 'none',
});

export const copy = style({
  position: 'absolute',
  top: 'max(88px, 12svh)',
  left: 0,
  right: 0,
  zIndex: 16,
  padding: '0 24px',
  textAlign: 'center',
  opacity: `calc(1 - ${ramp(0.05, 0.22)})`,
  transform: `translateY(calc(-14svh * ${ramp(0, 0.25)}))`,
  '@media': { [STILL]: { opacity: 1, transform: 'none' } },
});

export const lead = style({
  maxWidth: 560,
  margin: '20px auto 0',
  fontWeight: 600,
  textShadow: '0 1px 14px rgba(16, 20, 32, 0.7)',
});

export const foot = style({
  position: 'absolute',
  bottom: `calc(max(28px, 5svh) + ${BAR})`,
  left: 0,
  right: 0,
  zIndex: 16,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 18,
  opacity: `calc(1 - ${ramp(0.03, 0.14)})`,
  // 사라진 뒤에는 눌리지 않게 화면 밖으로 내린다.
  transform: `translateY(calc(40svh * ${ramp(0.14, 0.15)}))`,
  '@media': { [STILL]: { opacity: 1, transform: 'none' } },
});

const nudge = keyframes({
  '0%, 100%': { transform: 'translateY(0) rotate(45deg)' },
  '50%': { transform: 'translateY(6px) rotate(45deg)' },
});

export const hint = style({
  display: 'inline-flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  fontSize: 15,
  fontWeight: 600,
  '@media': { [STILL]: { display: 'none' } },
});

export const arrow = style({
  width: 11,
  height: 11,
  borderRight: '2px solid currentColor',
  borderBottom: '2px solid currentColor',
  animation: `${nudge} 1.6s ease-in-out infinite`,
});

export const welcome = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '5svh',
  color: INK,
  textAlign: 'center',
  pointerEvents: 'none',
  opacity: ramp(0.7, 0.8),
  transform: `scale(calc(0.7 + 0.3 * ${ramp(0.68, 0.9)}))`,
  '@media': { [STILL]: { display: 'none' } },
});

export const mascot = style({
  // 문이 열리기 전에는 화면 밖에 둔다. 투명해도 화면 안에 있으면 3D 그림을 계속 그려 스크롤이 느려진다.
  transform: `translateX(calc(-100vw * (1 - ${ramp(0.66, 0.665)})))`,
  width: 'clamp(150px, 26vh, 260px)',
  '@media': { [WIDE]: { width: 'clamp(120px, 32vh, 320px)' } },
});
