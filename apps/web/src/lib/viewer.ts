import { cookies } from 'next/headers';
import { isSessionToken, SESSION_COOKIE } from './auth-cookie';

// API 요청에 붙일 로그인 쿠키. 비회원이면 비어 있다. 유효한지는 API가 판단한다.
// 요청 시점 값(쿠키)을 읽으므로 <Suspense> 안쪽에서만 호출한다.
export async function viewerHeaders(): Promise<Record<string, string>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return isSessionToken(token) ? { cookie: `${SESSION_COOKIE}=${token}` } : {};
}
