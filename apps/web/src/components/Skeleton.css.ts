import { keyframes, style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

const pulse = keyframes({ '50%': { opacity: 0.55 } });

// 움직임 줄이기를 켜면 전역 스타일이 애니메이션을 꺼서 멈춘 회색 면만 남는다.
export const block = style({
  borderRadius: vars.radius.lg,
  background: vars.color.surfaceMuted,
  animation: `${pulse} 1.6s ease-in-out infinite`,
});

export const text = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
});

export const line = style([
  block,
  {
    height: 16,
    borderRadius: 4,
    selectors: { '&:last-child:not(:first-child)': { width: '60%' } },
  },
]);

// ContentCard와 같은 테두리·사진 비율·안쪽 여백
export const card = style({
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.sm,
  overflow: 'hidden',
});

export const cardMedia = style([
  block,
  { aspectRatio: '1 / 1', borderRadius: 0 },
]);

export const cardBody = style({ padding: '20px 20px 24px' });
