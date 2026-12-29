import { io } from 'next/cache';
import Link from 'next/link';
import { Suspense } from 'react';
import { SkeletonBlock } from '@/components/Skeleton';
import { buttonPill } from '@/components/ui.css';
import { fetchContents, MAX_PAGE_SIZE } from '@/features/contents/api';
import { ContentList } from '@/features/contents/ContentList';
import type { SearchParams } from '@/features/contents/ListPage';
import { kstToday } from '@/features/contents/quick-periods';
import type { T } from '@/lib/i18n/core';
import { getT } from '@/lib/i18n/server';
import { fetchFestivalCalendar } from './api';
import * as styles from './FestivalCalendar.css';
import { LoadErrorBoundary } from './LoadErrorBoundary';
import { MonthGrid } from './MonthGrid';
import { DAY_SECTION_ID } from './scroll-to-day';
import {
  adjacentMonths,
  calendarHref,
  formatCalendarDate,
  readCalendarView,
} from './view';

const festivalCount = (t: T, n: number) =>
  t(n === 1 ? '축제 {n}개#one' : '축제 {n}개', {
    n: n.toLocaleString('en-US'),
  });

// 축제 달력: 날짜마다 열리는 축제의 수를 보여 주고, 고른 날의 축제를 아래에 늘어놓는다.
export async function FestivalCalendar({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const t = await getT();
  return (
    <main className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('축제 달력')}</h1>
        <Link href="/events" className={buttonPill}>
          {t('목록으로 보기')}
        </Link>
      </div>
      <LoadErrorBoundary
        message={t('달력을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
        retryLabel={t('다시 시도')}
      >
        <Suspense fallback={<SkeletonBlock height={520} />}>
          <CalendarContent searchParams={searchParams} />
        </Suspense>
      </LoadErrorBoundary>
    </main>
  );
}

async function CalendarContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const t = await getT();
  const params = await searchParams;
  // 미리 그려 둔 화면에 오늘이 굳지 않게 요청마다 새로 구한다.
  await io();
  const today = kstToday();
  const { month, day } = readCalendarView(params, today);
  const { ongoingCount, days } = await fetchFestivalCalendar(month, t.lang);
  const { previous, next } = adjacentMonths(month, today);

  return (
    <>
      <section className={styles.card} aria-labelledby="calendar-month">
        <p className={styles.ongoing}>
          {t('오늘 진행 중인 축제')} <strong>{ongoingCount}</strong>
        </p>
        <div className={styles.nav}>
          <MonthLink month={previous} label={t('이전 달')} arrow="‹" />
          <h2
            id="calendar-month"
            aria-live="polite"
            className={styles.monthTitle}
          >
            {formatCalendarDate(month, t.lang)}
          </h2>
          <MonthLink month={next} label={t('다음 달')} arrow="›" />
        </div>
        <MonthGrid
          // 달이 바뀌면 키보드로 옮겨 다니던 자리를 처음으로 돌린다.
          key={month}
          month={month}
          today={today}
          selectedDay={day}
          days={days}
        />
        <p className={styles.legend}>
          {days.length > 0
            ? t(
                '숫자는 그날 열리는 축제의 수입니다. 축제가 많은 날일수록 진합니다.',
              )
            : t('이 달에는 아직 보여 드릴 축제가 없습니다.')}
        </p>
      </section>

      {day ? (
        <section
          id={DAY_SECTION_ID}
          className={styles.daySection}
          aria-labelledby="day-title"
        >
          <h2 id="day-title" className={styles.dayTitle}>
            {formatCalendarDate(day, t.lang)}
          </h2>
          {/* key: 날짜를 바꾸면 앞의 오류를 지우고 새로 불러온다. */}
          <LoadErrorBoundary
            key={day}
            message={t(
              '이날의 축제를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
            )}
            retryLabel={t('다시 시도')}
          >
            <Suspense fallback={<SkeletonBlock height={360} />}>
              <DayFestivals day={day} />
            </Suspense>
          </LoadErrorBoundary>
        </section>
      ) : (
        <section id={DAY_SECTION_ID} className={styles.daySection}>
          <p className={styles.guide}>
            {t('날짜를 고르면 그날 열리는 축제를 볼 수 있습니다.')}
          </p>
        </section>
      )}
    </>
  );
}

// 볼 수 없는 달이면 자리만 남긴다.
function MonthLink({
  month,
  label,
  arrow,
}: {
  month: string | undefined;
  label: string;
  arrow: string;
}) {
  if (!month) return <span />;
  return (
    // 달을 여러 번 넘겨도 뒤로 가면 앞의 화면으로 돌아가게 주소를 바꿔 넣는다.
    <Link
      href={calendarHref({ month })}
      replace
      scroll={false}
      aria-label={label}
      className={styles.navButton}
    >
      {arrow}
    </Link>
  );
}

// 날짜 칸의 수와 같게, 하루라도 겹치는 축제를 상태로 거르지 않고 받는다.
async function DayFestivals({ day }: { day: string }) {
  const t = await getT();
  const { items, totalCount } = await fetchContents({
    category: 'EVENT',
    lang: t.lang,
    from: day,
    to: day,
    pageSize: MAX_PAGE_SIZE,
  });
  if (totalCount === 0) {
    return (
      <output className={styles.guide}>
        {t('이날 열리는 축제가 없습니다. 다른 날짜를 골라 보세요.')}
      </output>
    );
  }
  const total = festivalCount(t, totalCount);
  return (
    <>
      <div className={styles.summary}>
        <output>
          {items.length < totalCount
            ? t('{total} 가운데 {n}개를 보여 드립니다.', {
                total,
                n: items.length,
              })
            : total}
        </output>
        <Link
          href={`/events?from=${day}&to=${day}`}
          className={styles.moreLink}
        >
          {t('목록에서 더 보기')}
        </Link>
      </div>
      {/* 나머지는 "목록에서 더 보기"로 본다. */}
      <ContentList
        key={`${t.lang}|${day}`}
        initialItems={items}
        initialHasMore={false}
        category="EVENT"
      />
    </>
  );
}
