import type { Result } from '@/interfaces/result';
import { toErrorCode } from './api-error';

// Server Action이 함께 쓰는 것. 'use server' 파일에서는 액션만 내보낼 수 있어 여기에 둔다.

export const INVALID = { ok: false, code: 'BAD_USER_INPUT' } as const;

export const isId = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 2 ** 31;

// API가 돌려준 에러를 코드로 바꿔 돌려준다.
export async function run<T>(task: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    return { ok: false, code: toErrorCode(error) };
  }
}
