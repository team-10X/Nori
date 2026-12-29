import { style, styleVariants } from '@vanilla-extract/css';
import { MOBILE_QUERY } from '@/styles/layout';
import { vars } from '@/styles/tokens.css';

export const grid = style({
  width: '100%',
  borderCollapse: 'separate',
  borderSpacing: 4,
  tableLayout: 'fixed',
  // 휴대폰에서는 한 칸이 누르기 좋은 너비(44px)가 되도록 화면 여백 쪽으로 조금 넓힌다.
  '@media': {
    [MOBILE_QUERY]: {
      width: 'calc(100% + 24px)',
      margin: '0 -12px',
      borderSpacing: 2,
    },
  },
});

export const weekday = style({
  paddingBottom: vars.space.xs,
  color: vars.color.textMuted,
  fontSize: 13,
  fontWeight: 400,
});

export const cell = style({ padding: 0 });

const box = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 2,
  minHeight: 64,
  borderRadius: vars.radius.sm,
  '@media': { [MOBILE_QUERY]: { minHeight: 52 } },
});

export const empty = style([box, { color: vars.color.textMuted }]);

export const past = style([box, { opacity: 0.35 }]);

const dayBase = style([
  box,
  {
    color: vars.color.ink,
    textDecoration: 'none',
    selectors: {
      '&:hover': { boxShadow: `inset 0 0 0 1px ${vars.color.ink}` },
      '&[aria-current]': { boxShadow: `inset 0 0 0 2px ${vars.color.ink}` },
    },
  },
]);

export const day = styleVariants({
  low: [dayBase, { background: vars.color.calendarLow }],
  mid: [dayBase, { background: vars.color.calendarMid }],
  high: [dayBase, { background: vars.color.calendarHigh }],
});

export const number = style({ fontSize: 13, lineHeight: '22px' });

// 내 일정 달력의 오늘과 같은 모양
export const today = style([
  number,
  {
    minWidth: 22,
    borderRadius: vars.radius.pill,
    background: vars.color.text,
    color: vars.color.surface,
    fontWeight: 700,
    textAlign: 'center',
  },
]);

export const count = style({
  fontSize: 15,
  fontWeight: 700,
  lineHeight: 1.3,
  fontVariantNumeric: 'tabular-nums',
});
