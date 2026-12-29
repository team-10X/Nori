'use server';

import type { Result } from '@/interfaces/result';
import { toErrorCode } from '@/lib/api-error';
import { createStamp } from './api';

// Server Action은 누구나 호출할 수 있다. 로그인·거리·기간은 API가 최종 판단한다.
// 좌표는 확인에만 쓰고 저장하거나 기록하지 않는다.
export async function collectStamp(
  contentId: number,
  // 위치 확인을 켰을 때만 보낸다.
  here?: { latitude: number; longitude: number },
): Promise<Result<null>> {
  if (!Number.isInteger(contentId) || contentId <= 0) {
    return { ok: false, code: 'BAD_USER_INPUT' };
  }
  try {
    await createStamp(contentId, here);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, code: toErrorCode(error) };
  }
}
