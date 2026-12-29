'use server';

import { refresh } from 'next/cache';
import { cookies } from 'next/headers';
import type { Result } from '@/interfaces/result';
import { INVALID, run } from '@/lib/action';
import { SESSION_COOKIE } from '@/lib/auth-cookie';
import {
  checkViewer,
  deleteAccount,
  endSession,
  updateName,
  type ViewerCheck,
} from './api';
import { cleanName, validateName } from './rules';

// 로그아웃: API의 세션을 끝내고 쿠키를 지운다. Server Action이 끝나면 현재 화면이 다시 그려진다.
export async function logout() {
  try {
    await endSession();
  } catch {
    // API에 닿지 못해도 이 브라우저에서는 로그아웃한다. 남은 세션은 기한이 지나면 끝난다.
  }
  (await cookies()).delete(SESSION_COOKIE);
}

// 다른 탭에서 로그인이나 로그아웃을 했는지 확인할 때 쓴다. 확인하지 못했으면 undefined
export async function currentViewer(): Promise<ViewerCheck | undefined> {
  return checkViewer();
}

// 이름 수정: 헤더와 내 댓글에도 새 이름이 보이게 화면을 다시 받는다. 누구의 이름인지는 API가 세션으로 정한다.
export async function updateMyName(name: string): Promise<Result<void>> {
  if (typeof name !== 'string' || validateName(name)) return INVALID;
  const result = await run(() => updateName(cleanName(name)));
  if (result.ok) refresh();
  return result;
}

// 탈퇴: API가 회원과 그 회원의 세션·댓글·좋아요를 지운 뒤 쿠키를 지운다.
// 앞의 탈퇴가 끝났는데 응답만 받지 못했으면 UNAUTHENTICATED가 온다. 그때도 쓸 수 없는 쿠키를 지운다.
export async function deleteMyAccount(): Promise<Result<void>> {
  const result = await run(deleteAccount);
  if (result.ok || result.code === 'UNAUTHENTICATED') {
    (await cookies()).delete(SESSION_COOKIE);
  }
  return result;
}
