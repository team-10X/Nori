import { style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
  minWidth: 0,
});

export const label = style({ fontSize: 15, fontWeight: 700 });

// 댓글 입력칸과 같은 모양. 포커스 테두리는 전역 스타일을 그대로 쓴다.
const control = style({
  width: '100%',
  padding: `0 ${vars.space.md}`,
  border: '1px solid transparent',
  borderRadius: vars.radius.md,
  background: vars.color.field,
  color: 'inherit',
  fontFamily: 'inherit',
  fontSize: 16,
  lineHeight: 1.6,
  selectors: {
    '&::placeholder': { color: vars.color.textMuted, opacity: 1 },
    '&:focus': { borderColor: vars.color.ink },
    // 전역 포커스 스타일이 모서리를 4px로 바꾸지 않게 한다.
    '&:focus-visible': { borderRadius: vars.radius.md },
    '&[aria-invalid="true"]': { borderColor: vars.color.danger },
    '&:disabled': { opacity: 0.7 },
  },
});

export const input = style([control, { height: vars.size.control }]);

export const textarea = style([
  control,
  {
    display: 'block',
    minHeight: 96,
    paddingTop: vars.space.md,
    paddingBottom: vars.space.md,
    resize: 'vertical',
  },
]);

// 왼쪽은 도움말·오류, 오른쪽 끝은 글자 수
export const foot = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: vars.space.md,
  fontSize: 14,
  color: vars.color.textMuted,
});

export const messages = style({
  minWidth: 0,
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

export const error = style({ color: vars.color.danger });

export const count = style({
  flexShrink: 0,
  marginLeft: 'auto',
  fontVariantNumeric: 'tabular-nums',
});

export const countOver = style({ color: vars.color.danger, fontWeight: 700 });
