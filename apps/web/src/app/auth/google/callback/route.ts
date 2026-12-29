import { NextResponse, type NextRequest } from 'next/server';
import { toErrorCode } from '@/lib/api-error';
import {
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  SESSION_COOKIE,
  type SessionCookie,
} from '@/lib/auth-cookie';
import { loginPageUrl, safeReturnTo } from '@/lib/return-to';
import { loginWithGoogleCode } from '@/features/auth/api';

function readOauthCookie(
  raw: string | undefined,
): { state: string; returnTo: string } | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { state, returnTo } = value as Record<string, unknown>;
    if (typeof state !== 'string' || typeof returnTo !== 'string') return null;
    return { state, returnTo: safeReturnTo(returnTo) };
  } catch {
    return null;
  }
}

// Google이 돌려보낸 곳. state를 확인하고 API에 코드를 보내 로그인한 뒤,
// API가 준 세션 쿠키를 브라우저에 옮겨 심고 원래 화면으로 돌려보낸다.
export async function GET(request: NextRequest) {
  const origin = process.env.APP_ORIGIN ?? request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const stored = readOauthCookie(request.cookies.get(OAUTH_COOKIE)?.value);
  const returnTo = stored?.returnTo ?? '/';

  const done = (path: string) => {
    const response = NextResponse.redirect(new URL(path, origin));
    response.cookies.set(OAUTH_COOKIE, '', {
      path: OAUTH_COOKIE_PATH,
      maxAge: 0,
    });
    return response;
  };

  // 사용자가 동의 화면에서 취소한 경우는 오류 표시 없이 돌려보낸다.
  if (params.get('error')) return done(returnTo);

  // 까닭만 남긴다. 인가 코드와 state 값은 남기지 않는다.
  const code = params.get('code');
  if (!stored || !code || params.get('state') !== stored.state) {
    const reason = !stored
      ? '저장된 state 없음'
      : !code
        ? '인가 코드 없음'
        : 'state 불일치';
    console.error(`Google 로그인 실패: ${reason}`);
    return done(loginPageUrl(returnTo, 'failed'));
  }

  let session: SessionCookie;
  try {
    session = await loginWithGoogleCode(code, `${origin}/auth/google/callback`);
  } catch (error) {
    // 에러 객체에는 인가 코드가 들어 있어 코드만 남긴다.
    const errorCode = toErrorCode(error);
    console.error(`Google 로그인 실패: ${errorCode}`);
    const status =
      errorCode === 'SERVICE_UNAVAILABLE' ? 'unavailable' : 'failed';
    return done(loginPageUrl(returnTo, status));
  }

  const response = done(returnTo);
  response.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: session.secure || process.env.NODE_ENV === 'production',
    path: '/',
    ...(session.expires && { expires: session.expires }),
  });
  return response;
}
