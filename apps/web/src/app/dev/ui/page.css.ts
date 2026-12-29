import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';
import { MOBILE_GUTTER, MOBILE_QUERY } from '@/styles/layout';

export const page = style({
  maxWidth: 1060,
  margin: '0 auto',
  padding: `${vars.space.xl} ${vars.space.md}`,
  '@media': {
    [MOBILE_QUERY]: { paddingLeft: MOBILE_GUTTER, paddingRight: MOBILE_GUTTER },
  },
});

export const title = style({
  fontSize: 30,
  fontWeight: 800,
  letterSpacing: '-0.03em',
});

export const section = style({
  marginTop: vars.space.xl,
  paddingTop: vars.space.lg,
  borderTop: `1px solid ${vars.color.divider}`,
});

export const sectionTitle = style({
  marginBottom: vars.space.md,
  fontSize: 20,
  fontWeight: 700,
  letterSpacing: '-0.02em',
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space.md,
});

export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: vars.space.lg,
  alignItems: 'start',
  '@media': {
    '(min-width: 768px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: vars.space.xl,
    },
  },
});

export const caption = style({
  marginBottom: vars.space.sm,
  fontSize: 14,
  color: vars.color.textMuted,
});

export const spaceBetween = style([row, { justifyContent: 'space-between' }]);

export const panel = style({ padding: `${vars.space.md} 0` });

const day = style({
  display: 'grid',
  placeItems: 'center',
  width: vars.size.control,
  height: vars.size.control,
  borderRadius: vars.radius.sm,
  fontVariantNumeric: 'tabular-nums',
});

export const calendarDay = styleVariants({
  low: [day, { background: vars.color.calendarLow }],
  mid: [day, { background: vars.color.calendarMid }],
  high: [day, { background: vars.color.calendarHigh }],
});
