import { REGION_OPTIONS } from './format';

// 주소(?q=&region=&from=&to=)와 Server Action으로 들어온 조건을 API가 받는 값으로 다듬는다.
// API는 잘못된 값을 오류로 돌려주므로, 쓸 수 없는 값은 조건이 없는 것으로 본다.

const MAX_SEARCH_LENGTH = 100;

export const toSearch = (value: unknown): string | undefined =>
  typeof value === 'string'
    ? value.replaceAll('\0', '').trim().slice(0, MAX_SEARCH_LENGTH) || undefined
    : undefined;

// 달력에 있는 날짜(YYYY-MM-DD)만 받는다.
export function toDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  if (value < '0001-01-01') return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
    ? value
    : undefined;
}

// 시작일이 종료일보다 늦으면 서로 바꾼다.
export function toPeriod(from: unknown, to: unknown) {
  const start = toDate(from);
  const end = toDate(to);
  return start && end && start > end
    ? { from: end, to: start }
    : { from: start, to: end };
}

export const toRegionCodes = (value: unknown): string[] =>
  Array.isArray(value)
    ? REGION_OPTIONS.filter(({ code }) => value.includes(code)).map(
        ({ code }) => code,
      )
    : [];
