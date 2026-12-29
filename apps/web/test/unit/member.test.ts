import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteMyAccount, updateMyName } from '@/features/auth/actions';
import * as authApi from '@/features/auth/api';
import { firstLetter, validateName } from '@/features/auth/rules';
import { fetchLikedContents } from '@/features/contents/api';
import { setCommentLike, setItemLike } from '@/features/likes/actions';
import * as likesApi from '@/features/likes/api';
import { loadMoreSaved } from '@/features/mypage/actions';
import { nextSavedPage, savedTotal } from '@/features/mypage/saved-page';
import type { Lang } from '@/lib/i18n/core';

const deleteCookie = vi.hoisted(() => vi.fn());
vi.mock('next/cache');
vi.mock('next/headers', () => ({
  cookies: async () => ({ delete: deleteCookie }),
}));
vi.mock('@/features/auth/api');
vi.mock('@/features/contents/api');
vi.mock('@/features/likes/api');

const INVALID = { ok: false, code: 'BAD_USER_INPUT' };
const loggedOut = {
  response: { errors: [{ extensions: { code: 'UNAUTHENTICATED' } }] },
};

beforeEach(() => vi.clearAllMocks());

describe('좋아요 액션', () => {
  it('누른 뒤의 상태와 화면의 언어를 넘긴다', async () => {
    await setItemLike(7, true, 'ko');
    expect(likesApi.saveItemLike).toHaveBeenCalledWith(7, true, 'ko');
    await setCommentLike(8, false);
    expect(likesApi.saveCommentLike).toHaveBeenCalledWith(8, false);
  });

  it.each([
    [0, true, 'ko'],
    [1.5, true, 'ko'],
    ['1', true, 'ko'],
    [1, 'true', 'ko'],
    [1, true, 'fr'],
    [1, true, undefined],
  ])('잘못된 값은 거절한다: %j %j %j', async (id, liked, lang) => {
    await expect(
      setItemLike(id as number, liked as boolean, lang as Lang),
    ).resolves.toEqual(INVALID);
    expect(likesApi.saveItemLike).not.toHaveBeenCalled();
  });

  it('댓글 좋아요도 잘못된 값은 거절한다', async () => {
    await expect(setCommentLike(-1, true)).resolves.toEqual(INVALID);
    await expect(setCommentLike(1, null as never)).resolves.toEqual(INVALID);
    expect(likesApi.saveCommentLike).not.toHaveBeenCalled();
  });
});

describe('이름', () => {
  it.each([
    ['a', null],
    ['가'.repeat(30), null],
    [` ${'가'.repeat(30)} `, null],
    ['가'.repeat(31), '30자 이하로 입력해 주세요.'],
    ['', '이름을 입력해 주세요.'],
    [' \0 ', '이름을 입력해 주세요.'],
    // 폭 없는 공백, 한글 채움 문자, 빈 점자
    ['\u200B', '이름을 입력해 주세요.'],
    ['\u3164\u3164', '이름을 입력해 주세요.'],
    ['\u2800', '이름을 입력해 주세요.'],
    ['\u200B민', null],
    ['🎉', null],
  ])('%j → %s', (name, expected) => {
    expect(validateName(name)).toBe(expected);
  });

  it.each([
    ['nori', 'N'],
    [' 노리', '노'],
    ['🎉party', '🎉'],
    ['👨‍👩‍👧 가족', '👨‍👩‍👧'],
    ['🇰🇷', '🇰🇷'],
    ['e\u0301cole', 'E\u0301'],
    ['\u200B\u3164민', '민'],
    ['\u200B', ''],
  ])('%j의 첫 글자는 %j', (name, expected) => {
    expect(firstLetter(name)).toBe(expected);
  });

  it('다듬은 이름을 저장하고 화면을 다시 받는다', async () => {
    await expect(updateMyName('  새 이름 ')).resolves.toMatchObject({
      ok: true,
    });
    expect(authApi.updateName).toHaveBeenCalledWith('새 이름');
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('잘못된 이름은 API에 보내지 않는다', async () => {
    await expect(updateMyName('  ')).resolves.toEqual(INVALID);
    await expect(updateMyName(1 as never)).resolves.toEqual(INVALID);
    expect(authApi.updateName).not.toHaveBeenCalled();
  });

  it('저장하지 못하면 화면을 다시 받지 않는다', async () => {
    vi.mocked(authApi.updateName).mockRejectedValueOnce(loggedOut);
    await expect(updateMyName('이름')).resolves.toEqual({
      ok: false,
      code: 'UNAUTHENTICATED',
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('탈퇴', () => {
  it('회원을 지운 뒤에만 쿠키를 지운다', async () => {
    vi.mocked(authApi.deleteAccount).mockRejectedValueOnce(new Error());
    await expect(deleteMyAccount()).resolves.toMatchObject({ ok: false });
    expect(deleteCookie).not.toHaveBeenCalled();

    await expect(deleteMyAccount()).resolves.toMatchObject({ ok: true });
    expect(deleteCookie).toHaveBeenCalledWith('nori_session');
  });

  it('이미 로그인이 풀려 있으면 쓸 수 없는 쿠키도 지운다', async () => {
    vi.mocked(authApi.deleteAccount).mockRejectedValueOnce(loggedOut);
    await expect(deleteMyAccount()).resolves.toEqual({
      ok: false,
      code: 'UNAUTHENTICATED',
    });
    expect(deleteCookie).toHaveBeenCalledWith('nori_session');
  });
});

describe('저장한 곳', () => {
  it('잘못된 값은 거절한다', async () => {
    await expect(loadMoreSaved('FOOD' as never, 2, 'ko')).resolves.toEqual(
      INVALID,
    );
    await expect(loadMoreSaved('EVENT', 0, 'ko')).resolves.toEqual(INVALID);
    await expect(loadMoreSaved('EVENT', 2, 'fr' as Lang)).resolves.toEqual(
      INVALID,
    );
    expect(fetchLikedContents).not.toHaveBeenCalled();
  });

  // 24개씩 받는다. 첫 쪽에서 하나라도 끄면 뒤의 것이 첫 쪽으로 당겨진다.
  it.each([
    [24, 2],
    [23, 1],
    [48, 3],
    [47, 2],
    [0, 1],
  ])('아직 눌린 것이 %i개면 %i쪽을 받는다', (stillSaved, page) => {
    expect(nextSavedPage(stillSaved, 24)).toBe(page);
  });

  it('축제와 여행지를 더하고, 모르는 것이 있으면 세지 않는다', () => {
    expect(savedTotal({ totalCount: 30 }, { totalCount: 2 })).toBe(32);
    expect(savedTotal({ totalCount: 30 }, null)).toBeNull();
  });
});
