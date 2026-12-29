import type { ContentCategory } from '@/interfaces/content';

export type StampData = {
  contentId: number;
  category: ContentCategory;
  titleKo: string;
  titleEn: string | null;
  regionKo: string | null;
  // 콘텐츠가 사라졌으면 링크를 걸지 않는다.
  isPublic: boolean;
  createdAt: string;
};

// API에 방문 도장이 없다. 기능을 끈 동안(constants/features.ts)에는 부르지 않는다.
// API가 생기면 이 두 함수만 바꾸면 화면이 다시 동작한다.
const stampsAreNotReady = () => new Error('방문 도장은 API에 없습니다.');

export async function fetchMyStamps(_contentId?: number): Promise<StampData[]> {
  throw stampsAreNotReady();
}

export async function createStamp(
  _contentId: number,
  _here?: { latitude: number; longitude: number },
): Promise<void> {
  throw stampsAreNotReady();
}
