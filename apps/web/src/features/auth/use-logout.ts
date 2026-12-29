'use client';

import { useTransition } from 'react';
import { useToast } from '@/components/Toast';
import { noResponse } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import { logout } from './actions';

// 헤더 계정 메뉴와 마이페이지의 로그아웃. 응답을 받지 못하면 화면을 그대로 두고 알린다.
export function useLogout(onSuccess: () => void) {
  const t = useT();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      const failure = await logout().catch(noResponse);
      if (failure) {
        toast(t('로그아웃하지 못했습니다. 다시 시도해 주세요.'));
        return;
      }
      onSuccess();
    });

  return { logout: run, pending };
}
