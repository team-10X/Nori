// API가 발급한 로그인 세션 쿠키. API의 auth/session-cookie.ts와 이름이 같다.
export const SESSION_COOKIE = 'nori_session';

// Google 로그인 중 잠깐만 쓰는 쿠키(CSRF 방지용 state와 돌아갈 주소)
export const OAUTH_COOKIE = 'nori_oauth';
export const OAUTH_COOKIE_PATH = '/auth/google';

// 토큰은 base64url이다. 다른 글자가 섞인 값은 헤더에 넣지 않는다.
export const isSessionToken = (value: string | undefined): value is string =>
  value !== undefined && /^[\w-]+$/.test(value);

export type SessionCookie = {
  token: string;
  // 없으면 브라우저를 닫을 때 사라진다.
  expires: Date | null;
  secure: boolean;
};

// API 응답의 Set-Cookie에서 세션 쿠키를 찾는다. 없거나 모양이 다르면 null이다.
export function parseSessionCookie(
  setCookies: readonly string[],
): SessionCookie | null {
  for (const line of setCookies) {
    const [pair = '', ...attributes] = line.split(';').map((v) => v.trim());
    const [name, token] = pair.split('=');
    if (name !== SESSION_COOKIE || !isSessionToken(token)) continue;

    const expiresText = attributes
      .find((v) => /^expires=/i.test(v))
      ?.slice('expires='.length);
    const expires = expiresText ? new Date(expiresText) : null;
    return {
      token,
      expires: expires && !Number.isNaN(expires.getTime()) ? expires : null,
      secure: attributes.some((v) => /^secure$/i.test(v)),
    };
  }
  return null;
}
