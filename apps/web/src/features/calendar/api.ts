import { graphqlClient } from '@/lib/graphql';
import type { Lang } from '@/lib/i18n/core';
import { toLanguage } from '@/lib/i18n/language';
import { FestivalCalendarDocument } from './queries';

export type FestivalDay = { date: string; count: number };

// 한 달의 날짜마다 열리는 축제의 수. 지난 날짜와 축제가 없는 날짜는 없다.
export async function fetchFestivalCalendar(
  month: string,
  lang: Lang,
): Promise<{ ongoingCount: number; days: FestivalDay[] }> {
  const { festivalCalendar } = await graphqlClient.request(
    FestivalCalendarDocument,
    { month, language: toLanguage(lang) },
  );
  return festivalCalendar;
}
