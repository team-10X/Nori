import { describe, expect, it } from 'vitest';
import { errorMessage, toErrorCode } from '@/lib/api-error';
import { isSessionToken, parseSessionCookie } from '@/lib/auth-cookie';
import { isClosedPath } from '@/lib/closed-path';
import { createT, isLang, toLang } from '@/lib/i18n/core';
import { toLanguage } from '@/lib/i18n/language';
import { loginPageUrl, safeReturnTo } from '@/lib/return-to';

const apiError = (code: unknown) => ({
  response: { errors: [{ message: '서버 문구', extensions: { code } }] },
});

describe('에러 코드', () => {
  it('API가 준 코드를 꺼낸다', () => {
    expect(toErrorCode(apiError('CONFLICT'))).toBe('CONFLICT');
  });

  it.each([
    apiError('SOMETHING_NEW'),
    { response: {} },
    { response: { errors: [] } },
    new Error('fetch failed'),
    null,
  ])('모르는 실패는 UNKNOWN이다', (error) => {
    expect(toErrorCode(error)).toBe('UNKNOWN');
  });

  it('하던 일에 맞는 문구를 먼저 쓰고 없으면 공통 문구를 쓴다', () => {
    expect(errorMessage('NOT_FOUND', 'createComment')).toBe(
      '지금은 이곳에 댓글을 남길 수 없습니다.',
    );
    expect(errorMessage('NOT_FOUND', 'changeComment')).toBe(
      '이미 삭제된 댓글입니다.',
    );
    expect(errorMessage('FORBIDDEN', 'createComment')).toBe(
      errorMessage('FORBIDDEN'),
    );
  });

  it('모든 문구에 영어가 있다', () => {
    const t = createT('en');
    const codes = [
      'BAD_USER_INPUT',
      'UNAUTHENTICATED',
      'FORBIDDEN',
      'NOT_FOUND',
      'CONFLICT',
      'EXTERNAL_SERVICE_ERROR',
      'SERVICE_UNAVAILABLE',
      'INTERNAL_SERVER_ERROR',
      'UNKNOWN',
    ] as const;
    const tasks = [
      'createComment',
      'changeComment',
      'likeItem',
      'likeComment',
      'updateName',
      'deleteAccount',
    ] as const;
    for (const code of codes) {
      expect(t(errorMessage(code))).not.toMatch(/[가-힣]/);
      for (const task of tasks) {
        expect(t(errorMessage(code, task))).not.toMatch(/[가-힣]/);
      }
    }
  });
});

describe('세션 쿠키', () => {
  it('API의 Set-Cookie에서 토큰과 만료 시각을 읽는다', () => {
    expect(
      parseSessionCookie([
        'other=1; Path=/',
        'nori_session=ab-C_9; Path=/; Expires=Mon, 04 Jan 2027 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax',
      ]),
    ).toEqual({
      token: 'ab-C_9',
      expires: new Date('2027-01-04T00:00:00Z'),
      secure: true,
    });
  });

  it('쿠키가 없거나 지우는 쿠키면 null이다', () => {
    expect(parseSessionCookie([])).toBeNull();
    expect(parseSessionCookie(['nori_session=; Path=/'])).toBeNull();
  });

  it('헤더에 끼워 넣을 수 있는 글자는 토큰으로 보지 않는다', () => {
    expect(isSessionToken('abc; admin=1')).toBe(false);
    expect(isSessionToken('a\r\nb')).toBe(false);
    expect(isSessionToken(undefined)).toBe(false);
  });
});

describe('닫힌 주소', () => {
  it('개발용 화면은 운영에서만 닫는다', () => {
    expect(isClosedPath('/dev/ui', { isProduction: true })).toBe(true);
    expect(isClosedPath('/dev/ui', { isProduction: false })).toBe(false);
  });

  it('맛집은 기능을 끈 동안 닫는다', () => {
    expect(isClosedPath('/food/1', { isProduction: false, food: false })).toBe(
      true,
    );
    expect(isClosedPath('/food', { isProduction: true, food: true })).toBe(
      false,
    );
    expect(isClosedPath('/foods', { isProduction: true, food: false })).toBe(
      false,
    );
  });
});

describe('언어', () => {
  it('기본은 영어다', () => {
    expect(toLang(undefined)).toBe('en');
    expect(toLang('fr')).toBe('en');
    expect(toLang('ko')).toBe('ko');
    expect(toLanguage('ko')).toBe('KO');
    expect(toLanguage('en')).toBe('EN');
  });

  it('화면 언어가 아닌 값을 가려낸다', () => {
    expect(['ko', 'en', 'KO', 'fr', '', null, 1].filter(isLang)).toEqual([
      'ko',
      'en',
    ]);
  });
});

describe('로그인 뒤 돌아갈 주소', () => {
  it.each([
    '/',
    '/events/990000001',
    '/events?region=Seoul&from=2026-12-31&q=%EB%B9%9B',
    '/mypage?tab=schedule#top',
    '/events?next=https://evil.com',
    '/%09/evil.com',
    '/%2F%2Fevil.com',
  ])('같은 사이트의 경로는 그대로 둔다: %s', (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each([
    null,
    undefined,
    '',
    'events',
    'https://evil.com',
    'javascript:alert(1)',
    '//evil.com',
    '///evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '\t//evil.com',
    '/\n/evil.com',
    '/\r/evil.com',
    '/\0/evil.com',
    '/\x7f/evil.com',
    '/.//evil.com',
    '/events/..//evil.com',
    '/%2e//evil.com',
    '//[',
  ])('다른 사이트로 갈 수 있는 값은 메인으로 바꾼다: %j', (value) => {
    expect(safeReturnTo(value)).toBe('/');
  });

  // 주소창의 값은 한 번 풀려서 들어온다.
  it.each(['/%09/evil.com', '/%0A/evil.com', '%2F%2Fevil.com', '/%5Cevil.com'])(
    '인코딩해서 숨긴 값도 막는다: %s',
    (encoded) => {
      const value = new URLSearchParams(`returnTo=${encoded}`).get('returnTo');
      expect(safeReturnTo(value)).toBe('/');
    },
  );

  it('로그인 화면 주소에 돌아갈 주소와 결과를 담는다', () => {
    expect(loginPageUrl('/events?q=a&page=2')).toBe(
      '/login?returnTo=%2Fevents%3Fq%3Da%26page%3D2',
    );
    expect(loginPageUrl('/mypage', 'failed')).toBe(
      '/login?returnTo=%2Fmypage&login=failed',
    );
    expect(loginPageUrl('/\t/evil.com')).toBe('/login?returnTo=%2F');
  });
});
