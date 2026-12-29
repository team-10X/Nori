import type { ContentPage } from '@/interfaces/content';

// 다음에 받을 쪽. 이 화면에서 하트를 끈 것은 서버의 목록에서 빠져 뒤의 것이 앞으로 당겨진다.
// 받아 둔 것 가운데 아직 눌려 있는 수로 정해야 건너뛰는 것이 없다. 겹쳐 오는 것은 이어 붙일 때 뺀다.
export const nextSavedPage = (stillSaved: number, pageSize: number) =>
  Math.floor(stillSaved / pageSize) + 1;

// 저장한 곳의 개수. 한쪽이라도 불러오지 못했으면 null
export const savedTotal = (
  ...pages: (Pick<ContentPage, 'totalCount'> | null)[]
): number | null =>
  pages.reduce<number | null>(
    (sum, page) => (sum === null || !page ? null : sum + page.totalCount),
    0,
  );
