import { keyframes, style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

const fadeIn = keyframes({ from: { opacity: 0 } });

export const wrap = style({ display: 'inline-block' });

// 여는 버튼의 배치에 끼어들지 않는다.
export const trigger = style({ display: 'contents' });

// 계정 패널과 같은 흰 면·테두리·그림자. 자리는 Popover.tsx가 버튼에 맞춰 정한다.
export const box = style({
  position: 'fixed',
  zIndex: vars.zIndex.popover,
  inset: 'auto',
  margin: 0,
  width: 'min(300px, calc(100vw - 32px))',
  padding: vars.space.md,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.md,
  background: vars.color.surface,
  color: vars.color.text,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  boxShadow: vars.shadow.panel,
  fontSize: 15,
  fontWeight: 400,
  textAlign: 'left',
  whiteSpace: 'normal',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  animation: `${fadeIn} 0.15s ease`,
});

export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space.sm,
});
