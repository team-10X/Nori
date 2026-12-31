import type { Metadata } from 'next';
import { StateMessage } from '@/components/StateMessage';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('추천'), robots: { index: false } };
}

// 임시 자리. 취향 고르기 화면이 나오면 이 파일을 바꾼다(docs/01_planning/HANDOFF.md).
export default async function RecommendPage() {
  const t = await getT();
  return (
    <main>
      <StateMessage
        kind="empty"
        size="page"
        title={t('추천을 준비하고 있어요')}
        message={t(
          '취향을 고르면 맞는 곳을 골라 주는 화면을 만들고 있어요. 그동안 축제와 여행지를 둘러보세요.',
        )}
        action={{ label: t('축제 보러 가기'), href: '/events' }}
      />
    </main>
  );
}
