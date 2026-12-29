import { describe, expect, it } from 'vitest';
import {
  adjacentMonths,
  calendarHref,
  formatCalendarDate,
  nextDate,
  readCalendarView,
  shadeOf,
} from '@/features/calendar/view';

const today = '2026-12-28';
const current = { month: '2026-12', day: '2026-12-28' };

describe('주소의 달과 날짜', () => {
  it('아무것도 없으면 이번 달과 오늘이다', () => {
    expect(readCalendarView({}, today)).toEqual(current);
    expect(readCalendarView({ month: '2026-12' }, today)).toEqual(current);
  });

  it('다른 달만 있으면 날짜를 고르지 않는다', () => {
    expect(readCalendarView({ month: '2027-01' }, today)).toEqual({
      month: '2027-01',
    });
  });

  it('고른 날짜를 읽는다', () => {
    const view = { month: '2027-02', day: '2027-02-28' };
    expect(readCalendarView(view, today)).toEqual(view);
  });

  it('이번 달부터 12개월 뒤까지만 본다', () => {
    expect(readCalendarView({ month: '2027-12' }, today).month).toBe('2027-12');
    expect(readCalendarView({ month: '2028-01' }, today)).toEqual(current);
    expect(readCalendarView({ month: '2026-11' }, today)).toEqual(current);
  });

  it.each([
    { month: '2027-13' },
    { month: 'x' },
    { month: ['2027-01', '2027-02'] },
    { month: '2027-02', day: '2027-02-29' },
    { month: '2027-02', day: '2027-03-01' },
    { month: '2027-02', day: '' },
    { month: '2026-12', day: '2026-12-27' },
    { day: '2027-01-05' },
  ])('잘못된 값이면 이번 달과 오늘이다: %j', (params) => {
    expect(readCalendarView(params, today)).toEqual(current);
  });

  it('주소를 만든다', () => {
    expect(calendarHref({ month: '2027-01' })).toBe(
      '/events/calendar?month=2027-01',
    );
    expect(calendarHref({ month: '2027-01', day: '2027-01-06' })).toBe(
      '/events/calendar?month=2027-01&day=2027-01-06',
    );
  });
});

it('볼 수 있는 달의 양쪽 끝에서는 더 넘길 수 없다', () => {
  expect(adjacentMonths('2026-12', today)).toEqual({ next: '2027-01' });
  expect(adjacentMonths('2027-01', today)).toEqual({
    previous: '2026-12',
    next: '2027-02',
  });
  expect(adjacentMonths('2027-12', today)).toEqual({ previous: '2027-11' });
});

it('화면 언어로 달과 날짜를 쓴다', () => {
  expect(formatCalendarDate('2027-01', 'ko')).toBe('2027년 1월');
  expect(formatCalendarDate('2027-01-06', 'ko')).toBe('2027년 1월 6일');
  expect(formatCalendarDate('2027-01', 'en')).toBe('January 2027');
  expect(formatCalendarDate('2027-01-06', 'en')).toBe('January 6, 2027');
});

// 가장 많은 날이 9개면 3개까지 옅고, 6개까지 중간, 그보다 많으면 진하다.
it.each([
  [1, 9, 'low'],
  [3, 9, 'low'],
  [4, 9, 'mid'],
  [6, 9, 'mid'],
  [7, 9, 'high'],
  [9, 9, 'high'],
  [1, 1, 'high'],
  [1, 2, 'mid'],
  [2, 2, 'high'],
  [1, 3, 'low'],
  [2, 3, 'mid'],
  [3, 3, 'high'],
])('%i개, 가장 많은 날 %i개: %s', (count, max, shade) => {
  expect(shadeOf(count, max)).toBe(shade);
});

describe('화살표 키', () => {
  // 2027년 1월 1·8·22일은 금요일, 2일은 토요일이다.
  const dates = ['2027-01-01', '2027-01-02', '2027-01-08', '2027-01-22'];

  it.each([
    ['ArrowRight', '2027-01-02', '2027-01-08'],
    ['ArrowLeft', '2027-01-08', '2027-01-02'],
    ['ArrowDown', '2027-01-08', '2027-01-22'],
    ['ArrowUp', '2027-01-08', '2027-01-01'],
    ['ArrowDown', '2027-01-02', '2027-01-02'],
    ['ArrowLeft', '2027-01-01', '2027-01-01'],
    ['ArrowRight', '2027-01-22', '2027-01-22'],
    ['Enter', '2027-01-08', undefined],
  ])('%s: %s → %s', (key, from, to) => {
    expect(nextDate(dates, from, key)).toBe(to);
  });
});
