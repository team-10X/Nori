import type { Metadata } from 'next';
import { FestivalCalendar } from '@/features/calendar/FestivalCalendar';
import type { SearchParams } from '@/features/contents/ListPage';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t('축제 달력'),
    description: t('날짜마다 전국에서 열리는 축제를 달력으로 살펴보세요.'),
    alternates: { canonical: '/events/calendar' },
  };
}

export default function FestivalCalendarPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return <FestivalCalendar searchParams={searchParams} />;
}
