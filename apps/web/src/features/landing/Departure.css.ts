import { style } from '@vanilla-extract/css';
import { ramp, STILL, WIDE } from './progress';
import { BAR, INK } from './shared.css';

const grow = ramp(0, 0.45);

// 네 분야의 마지막 판 위로 사진이 한 장 더 올라와 덮은 뒤 화면 가득 넓어진다.
const UNDER = '#20242c';
export const scene = style({
  position: 'relative',
  height: '280lvh',
  marginTop: '-100lvh',
  background: `linear-gradient(transparent 100lvh, ${UNDER} 100lvh)`,
  '@media': { [STILL]: { height: 'auto', marginTop: 0 } },
});

export const stage = style({ color: '#ffffff' });

export const window = style({
  position: 'absolute',
  inset: 0,
  clipPath: `inset(0 calc(12% * (1 - ${grow})) round calc(36px * (1 - ${grow})))`,
  background: INK,
  '@media': { [STILL]: { clipPath: 'none' } },
});

export const photo = style({
  objectFit: 'cover',
  objectPosition: '100% 50%',
  transform: `scale(calc(1.3 - 0.3 * ${grow}))`,
  '@media': {
    [WIDE]: { objectPosition: '50% 50%' },
    [STILL]: { transform: 'none' },
  },
});

export const shade = style({
  position: 'absolute',
  inset: 0,
  background:
    'linear-gradient(180deg, rgba(16, 20, 32, 0.62) 0%, rgba(16, 20, 32, 0.4) 55%, rgba(16, 20, 32, 0.12) 100%)',
  opacity: `calc(0.4 + 0.6 * ${grow})`,
});

export const copy = style({
  position: 'absolute',
  top: '24svh',
  left: 0,
  right: 0,
  padding: '0 24px',
  textAlign: 'center',
  opacity: ramp(0.25, 0.45),
  transform: `translateY(calc(60px * (1 - ${ramp(0.25, 0.5)})))`,
  '@media': { [STILL]: { opacity: 1, transform: 'none' } },
});

export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 12,
  marginTop: 32,
});

// 왼쪽에서 콩콩 뛰어 들어와 해를 바라보는 자리에 선다.
export const mascot = style({
  position: 'absolute',
  left: '50%',
  bottom: `calc(7svh + ${BAR})`,
  width: 'clamp(88px, 22svh, 220px)',
  transform: `translateX(calc(-50% - 80vw * (1 - ${ramp(0.42, 0.8)})))`,
  '@media': { [STILL]: { transform: 'translateX(-50%)' } },
});
