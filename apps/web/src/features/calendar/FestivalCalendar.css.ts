import { style } from '@vanilla-extract/css';
import { MOBILE_GUTTER, MOBILE_QUERY } from '@/styles/layout';
import { vars } from '@/styles/tokens.css';

export const page = style({
  maxWidth: 960,
  margin: '0 auto',
  padding: `${vars.space.lg} ${vars.space.md} ${vars.space.xl}`,
  '@media': {
    [MOBILE_QUERY]: { paddingLeft: MOBILE_GUTTER, paddingRight: MOBILE_GUTTER },
  },
});

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.sm,
  marginBottom: vars.space.md,
});

export const title = style({ margin: 0, fontSize: 26, fontWeight: 700 });

// 휴대폰에서는 일곱 칸이 넓어지도록 카드의 안쪽 여백을 없앤다.
export const card = style({
  padding: vars.space.lg,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface,
  '@media': {
    [MOBILE_QUERY]: { padding: 0, border: 0, borderRadius: 0 },
  },
});

export const ongoing = style({
  margin: 0,
  color: vars.color.textMuted,
  fontSize: 14,
});

export const nav = style({
  display: 'grid',
  gridTemplateColumns: `${vars.size.touch} minmax(0, 1fr) ${vars.size.touch}`,
  alignItems: 'center',
  margin: `${vars.space.sm} 0 ${vars.space.md}`,
});

export const navButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: vars.size.touch,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.pill,
  background: vars.color.surface,
  color: 'inherit',
  fontSize: 20,
  textDecoration: 'none',
});

export const monthTitle = style({
  margin: 0,
  textAlign: 'center',
  fontSize: 18,
  fontWeight: 700,
});

export const legend = style({
  margin: `${vars.space.sm} 0 0`,
  color: vars.color.textMuted,
  fontSize: 13,
});

export const daySection = style({ marginTop: vars.space.xl });

export const dayTitle = style({ margin: 0, fontSize: 20, fontWeight: 700 });

export const summary = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  gap: vars.space.sm,
  marginTop: vars.space.sm,
  color: vars.color.textMuted,
  fontSize: 14,
});

export const moreLink = style({
  color: vars.color.text,
  fontWeight: 700,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
});

export const guide = style({
  display: 'block',
  margin: 0,
  padding: `${vars.space.lg} 0`,
  textAlign: 'center',
  color: vars.color.textMuted,
});
