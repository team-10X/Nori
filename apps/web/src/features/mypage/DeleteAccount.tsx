'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { deleteMyAccount } from '@/features/auth/actions';
import { clearAllDrafts } from '@/features/comments/draft-storage';
import { errorMessage, noResponse, type ErrorCode } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import * as styles from './MyPage.css';

// Google 계정에 남은 Nori와의 연결은 회원이 직접 끊어야 한다.
const GOOGLE_CONNECTIONS_URL = 'https://myaccount.google.com/permissions';
// 안내 속의 링크를 누를 시간을 준다.
const NOTICE_DURATION = 15_000;

// 마이페이지 맨 아래의 탈퇴하기. 지워지는 것을 알리고 한 번 더 묻는다.
export function DeleteAccount() {
  const t = useT();
  const toast = useToast();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState<ErrorCode | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    setFailure(null);
    startTransition(async () => {
      const result = await deleteMyAccount().catch(noResponse);
      // 로그인이 풀려 있으면 이 화면에 더 있을 수 없다. 앞의 탈퇴가 끝났는데 응답만 받지 못했을 수도 있다.
      const isLoggedOut = !result.ok && result.code === 'UNAUTHENTICATED';
      if (!result.ok && !isLoggedOut) return setFailure(result.code);
      clearAllDrafts();
      router.replace('/');
      if (!result.ok) {
        toast(t(errorMessage(result.code, 'deleteAccount')), {
          duration: NOTICE_DURATION,
        });
        return;
      }
      toast(
        <>
          {t('탈퇴했습니다. Google 계정에는 Nori와의 연결이 남을 수 있습니다.')}{' '}
          <a
            href={GOOGLE_CONNECTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.toastLink}
          >
            {t('연결 끊기')}
          </a>
        </>,
        { duration: NOTICE_DURATION },
      );
    });
  };

  return (
    <div className={styles.deleteAccount}>
      <button
        type="button"
        className={styles.deleteButton}
        onClick={() => {
          setFailure(null);
          setAsking(true);
        }}
      >
        {t('탈퇴하기')}
      </button>
      <ConfirmDialog
        open={asking}
        tone="danger"
        title={t('정말 탈퇴할까요?')}
        confirmLabel={pending ? t('탈퇴하는 중…') : t('탈퇴하기')}
        pending={pending}
        error={failure && t(errorMessage(failure, 'deleteAccount'))}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      >
        <p>{t('탈퇴하면 아래 내용이 모두 지워지고 되돌릴 수 없습니다.')}</p>
        <ul>
          <li>{t('이름과 이메일')}</li>
          <li>{t('댓글과 별점')}</li>
          <li>{t('하트를 누른 축제와 여행지')}</li>
          <li>{t('다른 사람의 댓글에 누른 좋아요')}</li>
        </ul>
      </ConfirmDialog>
    </div>
  );
}
