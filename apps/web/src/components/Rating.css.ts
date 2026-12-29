import { style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

export const field = style({
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 0,
  selectors: { '&:disabled': { opacity: 0.45 } },
});

export const legend = style({ padding: 0, fontSize: 15, fontWeight: 700 });

// 별 그림이 라벨의 왼쪽 선에 맞도록 누르는 영역의 여백만큼 당긴다.
export const options = style({ display: 'flex', marginLeft: -8 });

export const option = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: vars.size.touch,
  height: vars.size.touch,
  borderRadius: '50%',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, transform 0.1s ease',
  selectors: {
    '&:hover': { background: vars.color.surfaceMuted },
    '&:active': { transform: 'scale(0.92)' },
    '&:has(:focus-visible)': {
      outline: `3px solid ${vars.color.focus}`,
      outlineOffset: -2,
    },
    [`${field}:disabled &`]: {
      background: 'none',
      cursor: 'default',
      transform: 'none',
    },
  },
});

// 라디오는 보이지 않게 두되 누르는 영역 전체를 덮는다.
export const radio = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  opacity: 0,
  cursor: 'inherit',
});

export const error = style({
  marginTop: vars.space.xs,
  color: vars.color.danger,
  fontSize: 14,
});

// 별 그림 대신 화면 낭독기가 읽을 글
export const hidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

export const stars = style({
  position: 'relative',
  display: 'inline-flex',
  gap: 2,
  verticalAlign: 'middle',
});

export const starFilled = style({
  flexShrink: 0,
  fill: vars.color.ink,
  stroke: vars.color.ink,
});

export const starEmpty = style({
  flexShrink: 0,
  fill: 'none',
  stroke: vars.color.textMuted,
});

export const summary = style({
  display: 'inline-flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  columnGap: 6,
  fontSize: 14,
  color: vars.color.textMuted,
  fontVariantNumeric: 'tabular-nums',
});

export const average = style({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  color: vars.color.text,
  fontWeight: 700,
});
