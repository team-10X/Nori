import type { ErrorCode } from '@/lib/api-error';

// Server Action의 결과. 실패하면 화면이 errorMessage(code)로 문구를 고른다.
export type Result<T> = { ok: true; data: T } | { ok: false; code: ErrorCode };
