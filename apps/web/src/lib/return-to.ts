// 실제로 쓰이지 않는 주소. 상대 경로가 다른 사이트를 가리키는지 볼 때 기준으로만 쓴다.
const BASE = 'http://nori.invalid';

// 로그인 뒤에 돌아갈 주소. 같은 사이트의 경로만 허용한다(열린 리다이렉트 방지).
export function safeReturnTo(value: string | null | undefined): string {
  // 브라우저는 주소의 탭과 줄바꿈을 지우고 `\`를 `/`로 읽는다. `/<탭>/host`가 `//host`가 되므로 모두 거절한다.
  // oxlint-disable-next-line no-control-regex -- 제어 문자를 찾는 것이 목적이다.
  if (!value?.startsWith('/') || /[\x00-\x1f\x7f\\]/.test(value)) return '/';
  if (!URL.canParse(value, BASE)) return '/';
  const url = new URL(value, BASE);
  // `/.//host`처럼 정리하면 `//host`가 되는 경로도 막는다.
  if (url.origin !== BASE || url.pathname.startsWith('//')) return '/';
  return value;
}

// 로그인 화면 주소. 결과(failed, unavailable)를 붙이고, 로그인 뒤 돌아갈 주소는 그대로 넘긴다.
export function loginPageUrl(returnTo: string, status?: string): string {
  const params = new URLSearchParams({ returnTo: safeReturnTo(returnTo) });
  if (status) params.set('login', status);
  return `/login?${params.toString()}`;
}
