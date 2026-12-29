import { keyframes, style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

const fadeIn = keyframes({ from: { opacity: 0 } });

export const dialog = style({
  width: 'min(400px, calc(100vw - 32px))',
  maxHeight: 'calc(100svh - 32px)',
  padding: 0,
  border: 0,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
  color: vars.color.text,
  boxShadow: vars.shadow.panel,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  selectors: {
    '&[open]': { animation: `${fadeIn} 0.15s ease` },
    '&::backdrop': { background: vars.color.scrim },
  },
});

// 여백을 안쪽 상자에 두어, 대화상자 자신이 눌린 것은 곧 배경이 눌린 것이 되게 한다.
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
  padding: vars.space.lg,
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

export const title = style({
  fontSize: 20,
  fontWeight: 700,
  lineHeight: 1.35,
  letterSpacing: '-0.02em',
});

export const description = style({
  color: vars.color.textMuted,
  fontSize: 15,
  lineHeight: 1.6,
});

export const error = style({ color: vars.color.danger, fontSize: 14 });

// 두 버튼은 같은 너비로 나란히 두고, 글자가 길면 위아래로 쌓인다.
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space.sm,
  marginTop: vars.space.md,
});

export const action = style({
  flex: '1 1 140px',
  selectors: {
    '&[aria-disabled="true"]': {
      opacity: 0.45,
      cursor: 'default',
      transform: 'none',
    },
  },
});
