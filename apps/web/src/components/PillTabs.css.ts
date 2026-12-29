import { style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

// 좁은 화면에서는 줄을 바꾸지 않고 옆으로 민다.
// 넘치는 부분을 자르면서 포커스 테두리까지 잘리지 않게 안쪽 여백을 두고 그만큼 당긴다.
export const list = style({
  position: 'relative',
  display: 'flex',
  gap: vars.space.sm,
  margin: -6,
  padding: 6,
  overflowX: 'auto',
  scrollbarWidth: 'none',
  selectors: { '&::-webkit-scrollbar': { display: 'none' } },
});

// 홈의 분류 선택(BestTabs)과 같은 알약 모양
export const tab = style({
  flexShrink: 0,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.touch,
  padding: '0 20px',
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.pill,
  background: vars.color.surface,
  color: vars.color.textMuted,
  fontFamily: 'inherit',
  fontSize: 15,
  fontWeight: 500,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, color 0.15s ease',
  selectors: {
    '&:hover': { color: vars.color.text },
    '&:focus-visible': { borderRadius: vars.radius.pill },
    '&[aria-selected="true"], &[aria-current="page"]': {
      borderColor: vars.color.ink,
      background: vars.color.ink,
      color: vars.color.primaryText,
      fontWeight: 700,
    },
  },
});
