import { toDate } from '@/features/contents/filters';
import { formatMonth } from '@/features/contents/format';
import { shiftMonth } from '@/features/mypage/calendar';
import type { Lang } from '@/lib/i18n/core';

// 축제 달력의 계산(순수 함수). 날짜는 YYYY-MM-DD, 달은 YYYY-MM이고 today에는 한국 날짜를 넣는다.

// API의 festivalCalendar가 받는 범위와 같다(이번 달부터 12개월 뒤까지).
const MAX_MONTHS_AHEAD = 12;

export type CalendarView = {
  month: string;
  // 날짜를 고르지 않고 다른 달을 보면 없다.
  day?: string | undefined;
};

function viewableMonths(today: string): string[] {
  const thisMonth = today.slice(0, 7);
  return Array.from({ length: MAX_MONTHS_AHEAD + 1 }, (_, i) =>
    shiftMonth(thisMonth, i),
  );
}

// 주소에서 보는 달과 고른 날짜를 읽는다. 잘못되었거나 볼 수 없는 때면 이번 달과 오늘이다.
export function readCalendarView(
  params: Record<string, string | string[] | undefined>,
  today: string,
): CalendarView {
  const thisMonth = today.slice(0, 7);
  const current = { month: thisMonth, day: today };
  const month = viewableMonths(today).find((value) => value === params.month);
  if (!month) return current;
  if (params.day === undefined) {
    return month === thisMonth ? current : { month };
  }
  const day = toDate(params.day);
  if (!day?.startsWith(month) || day < today) return current;
  return { month, day };
}

export function calendarHref({ month, day }: CalendarView): string {
  const params = new URLSearchParams({ month });
  if (day) params.set('day', day);
  return `/events/calendar?${params}`;
}

// 앞뒤의 달. 볼 수 없는 달이면 undefined
export function adjacentMonths(month: string, today: string) {
  const months = viewableMonths(today);
  const index = months.indexOf(month);
  return { previous: months[index - 1], next: months[index + 1] };
}

// "2027년 1월", 날짜면 "2027년 1월 6일"
export function formatCalendarDate(value: string, lang: Lang): string {
  const [year, month, day] = value.split('-').map(Number) as [
    number,
    number,
    number | undefined,
  ];
  return formatMonth(year, month, lang, day);
}

// 그 달에서 축제가 가장 많은 날을 기준으로 셋으로 나눈다.
export function shadeOf(count: number, maxCount: number) {
  if (count * 3 > maxCount * 2) return 'high';
  return count * 3 > maxCount ? 'mid' : 'low';
}

// 화살표 키로 갈 날짜. 축제가 없는 날짜는 건너뛰고, 갈 곳이 없으면 그대로 있는다.
// 화살표 키가 아니면 undefined
export function nextDate(
  dates: string[],
  current: string,
  key: string,
): string | undefined {
  const isSameWeekday = (date: string) =>
    (Number(date.slice(8)) - Number(current.slice(8))) % 7 === 0;
  switch (key) {
    case 'ArrowLeft':
      return dates.findLast((date) => date < current) ?? current;
    case 'ArrowRight':
      return dates.find((date) => date > current) ?? current;
    case 'ArrowUp':
      return (
        dates.findLast((date) => date < current && isSameWeekday(date)) ??
        current
      );
    case 'ArrowDown':
      return (
        dates.find((date) => date > current && isSameWeekday(date)) ?? current
      );
    default:
      return undefined;
  }
}
