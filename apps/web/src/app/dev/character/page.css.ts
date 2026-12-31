import { style } from '@vanilla-extract/css';

export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  gap: 16,
  padding: 24,
});
export const cell = style({
  display: 'grid',
  justifyItems: 'center',
  gap: 44,
  margin: 0,
  padding: '80px 16px 24px',
  borderRadius: 20,
  background: '#e4ecf4',
});
