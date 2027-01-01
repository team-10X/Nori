import type { Metadata } from 'next';
import { StateMessage } from '@/components/StateMessage';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('영환'), robots: { index: false } };
}

// 임시 자리. 영환이 풀코스와 일정 편집 화면을 만들면 이 파일을 바꾼다(docs/01_planning/HANDOFF.md).
export default async function CoursePage() {
  const t = await getT();
  return (
    <main>
      <StateMessage
        kind="empty"
        size="page"
        title={t('여행 코스를 준비하고 있어요')}
        message={t(
          '고른 곳으로 1박 2일 코스를 짜고 지도에서 고치는 화면을 만들고 있어요.',
        )}
        action={{ label: t('추천 화면으로'), href: '/recommend' }}
      />
    </main>
  );
}
