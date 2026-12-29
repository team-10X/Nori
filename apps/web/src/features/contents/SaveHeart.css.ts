import { globalStyle, style } from '@vanilla-extract/css';

// 사진 위의 자리(위치는 쓰는 쪽에서 정한다). 사진보다 뒤에 놓여 z-index 없이도 위에 보인다.
// z-index를 주면 로그인 안내가 이 층에 갇혀 다음 카드의 하트 아래로 들어간다.
export const place = style({ position: 'absolute' });

// 하트: 사진 위의 반투명 흰 원
export const heart = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: 32,
  height: 32,
  padding: 0,
  border: 0,
  borderRadius: '50%',
  background: 'rgba(255, 255, 255, 0.85)',
  color: '#4e5968',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, transform 0.1s ease',
  selectors: {
    // 보이는 원보다 누르는 영역을 넓게(44px)
    '&::before': { content: '', position: 'absolute', inset: -6 },
    '&:hover': { background: '#ffffff' },
    '&:active': { transform: 'scale(0.92)' },
  },
});

globalStyle(`${heart} svg`, { width: 18, height: 18 });
