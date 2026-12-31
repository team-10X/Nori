import { keyframes, style } from '@vanilla-extract/css';

// 눌렸다가 늘어나며 콩 뛴다.
const hop = keyframes({
  '0%, 55%, 100%': { transform: 'translateY(0) scale(1, 1)' },
  '62%': { transform: 'translateY(0) scale(1.1, 0.88)' },
  '76%': { transform: 'translateY(-16%) scale(0.95, 1.06)' },
  '90%': { transform: 'translateY(0) scale(1.07, 0.92)' },
});

export const mascot = style({
  display: 'block',
  width: '100%',
  transformOrigin: '50% 100%',
  animation: `${hop} 2.6s ease-in-out infinite`,
});
