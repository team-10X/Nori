// 외국인이 많이 찾는 서울, 부산, 제주를 먼저 처리한다.
const PRIORITY_REGIONS: ReadonlySet<string | null> = new Set([
  '11',
  '26',
  '50',
]);

type Item = { type: string; regionCode: string | null };

// 축제, 서울·부산·제주의 관광지, 나머지 관광지 순서로 늘어놓는다.
export function sortByPriority<T extends Item>(items: readonly T[]): T[] {
  const priority = ({ type, regionCode }: Item) => {
    if (type === 'FESTIVAL') return 0;
    return PRIORITY_REGIONS.has(regionCode) ? 1 : 2;
  };
  return items.toSorted((a, b) => priority(a) - priority(b));
}
