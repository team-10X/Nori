import type { Metadata } from 'next';
import { StateMessage } from '@/components/StateMessage';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('하경'), robots: { index: false } };
}

// 임시 자리. 하경이 추천 결과 화면을 만들면 이 파일을 바꾼다(docs/01_planning/HANDOFF.md).
export default async function RecommendResultPage() {
  const t = await getT();
  return (
    <main>
      <StateMessage
        kind="empty"
        size="page"
        title={t('추천 결과를 준비하고 있어요')}
        message={t(
          '고른 취향에 맞는 곳과 추천하는 이유를 보여 주는 화면을 만들고 있어요.',
        )}
        action={{ label: t('추천 화면으로'), href: '/recommend' }}
      />
    </main>
  );
}
