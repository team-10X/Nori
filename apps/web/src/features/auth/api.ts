import { print } from 'graphql';
import { unstable_rethrow } from 'next/navigation';
import { cache } from 'react';
import { toErrorCode } from '@/lib/api-error';
import { parseSessionCookie } from '@/lib/auth-cookie';
import { graphqlClient } from '@/lib/graphql';
import { requestedAt } from '@/lib/requested-at';
import { viewerHeaders } from '@/lib/viewer';
import {
  DeleteMyAccountDocument,
  LoginWithGoogleCodeDocument,
  LogoutDocument,
  MeDocument,
  UpdateMyNameDocument,
} from './queries';

export type Viewer = { id: number; displayName: string };

// 지금 로그인한 회원(없거나 세션이 끝났으면 null). 한 요청 안에서는 한 번만 묻는다.
// 조회에 실패하면 비회원으로 보지 않고 예외를 던진다. 어떻게 보여 줄지는 부르는 쪽이 정한다.
// 비로그인 방문자는 API를 부르지 않는다.
export const fetchMe = cache(async (): Promise<Viewer | null> => {
  const headers = await viewerHeaders();
  if (Object.keys(headers).length === 0) return null;
  try {
    const { me } = await graphqlClient.request(MeDocument, undefined, headers);
    return me && { id: me.id, displayName: me.name };
  } catch (error) {
    // Next는 화면을 미리 그리는 단계를 끝낼 때 기다리던 fetch를 일부러 거절한다. 조회 실패가 아니므로 기록하지 않고 돌려준다.
    unstable_rethrow(error);
    console.error(`회원 조회 실패: ${toErrorCode(error)}`);
    throw error;
  }
});

// 화면이 회원에 맞춰 쓰는 값. id는 비회원이면 null, at은 확인한 시각이다.
export type ViewerCheck = { id: number | null; at: number };

// 조회에 실패하면 모르는 것(undefined)으로 둔다.
export async function checkViewer(): Promise<ViewerCheck | undefined> {
  const at = await requestedAt();
  try {
    return { id: (await fetchMe())?.id ?? null, at };
  } catch {
    return undefined;
  }
}

// Google 인가 코드로 로그인하고, API가 발급한 세션 쿠키를 돌려준다.
export async function loginWithGoogleCode(code: string, redirectUri: string) {
  const { headers } = await graphqlClient.rawRequest(
    print(LoginWithGoogleCodeDocument),
    { code, redirectUri },
  );
  const session = parseSessionCookie(headers.getSetCookie());
  if (!session) throw new Error('로그인 응답에 세션 쿠키가 없습니다.');
  return session;
}

export async function endSession() {
  await graphqlClient.request(LogoutDocument, undefined, await viewerHeaders());
}

export async function updateName(name: string) {
  await graphqlClient.request(
    UpdateMyNameDocument,
    { name },
    await viewerHeaders(),
  );
}

export async function deleteAccount() {
  await graphqlClient.request(
    DeleteMyAccountDocument,
    undefined,
    await viewerHeaders(),
  );
}
