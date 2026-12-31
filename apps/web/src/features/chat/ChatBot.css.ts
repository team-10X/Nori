import { style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

export const panel = style({
  position: 'fixed',
  right: 16,
  bottom: 116,
  zIndex: 55,
  display: 'flex',
  flexDirection: 'column',
  width: 'min(360px, calc(100vw - 32px))',
  height: 'min(520px, calc(100svh - 200px))',
  border: `1px solid ${vars.color.divider}`,
  borderRadius: 18,
  background: '#ffffff',
  color: '#191f28',
  boxShadow: '0 12px 40px rgba(0, 0, 0, 0.18)',
  overflow: 'hidden',
});

export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 16px',
  borderBottom: `1px solid ${vars.color.divider}`,
});

export const title = style({ margin: 0, fontSize: 16, fontWeight: 800 });

export const roam = style({
  marginLeft: 'auto',
  minHeight: 44,
  padding: '0 10px',
  border: 0,
  background: 'none',
  color: vars.color.textMuted,
  fontFamily: 'inherit',
  fontSize: 14,
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': { color: vars.color.ink, fontWeight: 700 },
  },
});

export const close = style({
  display: 'flex',
  padding: 4,
  border: 0,
  background: 'none',
  color: 'inherit',
  cursor: 'pointer',
});

export const log = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: 14,
  overflowY: 'auto',
});

const bubble = style({
  margin: 0,
  padding: '10px 12px',
  borderRadius: 14,
  fontSize: 14,
  lineHeight: 1.5,
  whiteSpace: 'pre-line',
});

export const mine = style([
  bubble,
  {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    background: '#191f28',
    color: '#ffffff',
  },
]);

export const bot = style({ display: 'flex', flexDirection: 'column', gap: 6 });

export const botText = style([
  bubble,
  { alignSelf: 'flex-start', maxWidth: '92%', background: '#f2f4f6' },
]);

export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: 8,
  border: `1px solid ${vars.color.divider}`,
  borderRadius: 12,
  color: 'inherit',
  textDecoration: 'none',
});

export const thumb = style({
  flex: 'none',
  width: 48,
  height: 48,
  borderRadius: 8,
  objectFit: 'cover',
  background: '#f2f4f6',
});

export const itemText = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});

export const itemTitle = style({
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  fontSize: 14,
  fontWeight: 700,
});

export const itemSub = style({ fontSize: 12, color: '#6b7684' });

export const more = style({
  alignSelf: 'flex-start',
  fontSize: 13,
  fontWeight: 700,
  color: 'inherit',
});

export const suggestions = style({
  display: 'flex',
  gap: 6,
  padding: '8px 12px 0',
  overflowX: 'auto',
});

export const chip = style({
  flex: 'none',
  padding: '6px 10px',
  border: `1px solid ${vars.color.divider}`,
  borderRadius: 999,
  background: '#ffffff',
  fontSize: 12,
  fontWeight: 600,
  color: 'inherit',
  cursor: 'pointer',
});

export const form = style({ display: 'flex', gap: 8, padding: 12 });

export const input = style({
  flex: 1,
  minWidth: 0,
  padding: '10px 12px',
  border: `1px solid ${vars.color.divider}`,
  borderRadius: 10,
  // 16px 미만이면 iOS에서 누를 때 화면이 확대된다.
  fontSize: 16,
  color: 'inherit',
  selectors: { '&:focus': { outline: '2px solid #191f28' } },
});

export const send = style({
  padding: '0 14px',
  border: 0,
  borderRadius: 10,
  background: '#191f28',
  color: '#ffffff',
  fontSize: 14,
  fontWeight: 700,
  cursor: 'pointer',
});
