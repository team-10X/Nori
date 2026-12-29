import { io } from 'next/cache';
import { cache } from 'react';

// 이번 요청을 처리하기 시작한 시각(ms). 한 화면의 값은 모두 같은 시각을 쓴다.
export const requestedAt = cache(async (): Promise<number> => {
  await io();
  return Date.now();
});
