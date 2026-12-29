'use client';

import Link from 'next/link';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { monthWeeks } from '@/features/mypage/calendar';
import { useT } from '@/lib/i18n/client';
import type { FestivalDay } from './api';
import * as styles from './MonthGrid.css';
import { scrollToDay } from './scroll-to-day';
import { calendarHref, formatCalendarDate, nextDate, shadeOf } from './view';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

type Props = {
  month: string;
  today: string;
  selectedDay: string | undefined;
  // 축제가 열리는 날짜만 날짜순으로 있다.
  days: FestivalDay[];
};

// 축제가 있는 날짜만 누를 수 있다. Tab 키로는 한 번에 지나가고, 날짜 사이는 화살표 키로 옮겨 다닌다.
export function MonthGrid({ month, today, selectedDay, days }: Props) {
  const t = useT();
  const grid = useRef<HTMLTableElement>(null);
  const [focusedDate, setFocusedDate] = useState<string>();
  const isDayPressed = useRef(false);

  // 누른 날짜의 목록 자리가 생긴 뒤에 옮긴다. 처음 열거나 뒤로 왔을 때는 옮기지 않는다.
  useEffect(() => {
    if (!isDayPressed.current) return;
    isDayPressed.current = false;
    scrollToDay();
  }, [selectedDay]);

  const counts = new Map(days.map(({ date, count }) => [date, count]));
  const maxCount = Math.max(...counts.values());
  // Tab 키를 누르면 가는 날짜
  const tabStop = [focusedDate, selectedDay, days[0]?.date].find(
    (date) => date && counts.has(date),
  );

  const pressDay = (date: string) => {
    // 이미 고른 날짜를 다시 누르면 바뀌는 것이 없어 바로 옮긴다.
    if (date === selectedDay) scrollToDay();
    else isDayPressed.current = true;
  };

  const moveFocus = (event: KeyboardEvent) => {
    const { key, altKey, ctrlKey, metaKey, shiftKey } = event;
    // 뒤로 가기 같은 브라우저의 단축키는 그대로 둔다.
    if (!tabStop || altKey || ctrlKey || metaKey || shiftKey) return;
    const target = nextDate([...counts.keys()], tabStop, key);
    if (!target) return;
    event.preventDefault();
    grid.current
      ?.querySelector<HTMLElement>(`[data-date="${target}"]`)
      ?.focus();
  };

  const cell = (date: string) => {
    const count = counts.get(date);
    const isToday = date === today;
    const number = (
      <span className={isToday ? styles.today : styles.number}>
        {Number(date.slice(8))}
      </span>
    );
    if (!count) {
      return (
        <div className={date < today ? styles.past : styles.empty}>
          {number}
        </div>
      );
    }
    const label = [
      isToday && t('오늘'),
      formatCalendarDate(date, t.lang),
      t(count === 1 ? '축제 {n}개#one' : '축제 {n}개', { n: count }),
    ];
    return (
      <Link
        href={calendarHref({ month, day: date })}
        // 날짜를 여러 번 눌러도 뒤로 가면 앞의 화면으로 돌아가게 주소를 바꿔 넣는다.
        replace
        scroll={false}
        onNavigate={() => pressDay(date)}
        data-date={date}
        tabIndex={date === tabStop ? 0 : -1}
        onFocus={() => setFocusedDate(date)}
        aria-current={date === selectedDay ? 'true' : undefined}
        aria-label={label.filter(Boolean).join(', ')}
        className={styles.day[shadeOf(count, maxCount)]}
      >
        {number}
        <span className={styles.count}>{count}</span>
      </Link>
    );
  };

  return (
    <table
      ref={grid}
      // 화살표 키로 옮겨 다니는 표는 role을 grid로 해야 화면 낭독기가 키를 넘겨준다.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
      role="grid"
      aria-labelledby="calendar-month"
      onKeyDown={moveFocus}
      className={styles.grid}
    >
      <thead>
        <tr>
          {WEEKDAYS.map((weekday) => (
            <th key={weekday} scope="col" className={styles.weekday}>
              {t(weekday)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(month).map((week) => (
          <tr key={week[0]}>
            {week.map((date) => (
              // 그 달이 아닌 칸은 비워 둔다.
              <td key={date} className={styles.cell}>
                {date.startsWith(month) && cell(date)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
