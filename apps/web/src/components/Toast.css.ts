import { style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

// 공유 버튼의 토스트와 같은 모양. 긴 문장은 화면 안에서 줄을 바꾼다.
export const toast = style({
  position: 'fixed',
  left: '50%',
  bottom: 32,
  zIndex: vars.zIndex.toast,
  transform: 'translateX(-50%)',
  width: 'max-content',
  maxWidth: 'min(480px, calc(100vw - 32px))',
  padding: '12px 20px',
  borderRadius: vars.radius.pill,
  background: vars.color.toast,
  color: vars.color.primaryText,
  fontSize: 14,
  fontWeight: 600,
  textAlign: 'center',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  boxShadow: vars.shadow.toast,
});
