import { Suspense } from 'react';
import { FEATURES } from '@/constants/features';
import { fetchContents } from '@/features/contents/api';
import type { ContentCategory } from '@/interfaces/content';
import { photosFirst } from '@/features/contents/mapper';
import { LIST_PATH } from '@/lib/content-path';
import { getT } from '@/lib/i18n/server';
import { BestCarousel } from './BestCarousel';
import { BestPanel } from './BestPanel';
import { skeleton } from './BestPanel.css';
import * as styles from './BestSection.css';
import { BestTabs } from './BestTabs';

// 오른쪽 목록에 보여 줄 개수
const COUNT = 3;

const TABS: {
  category: ContentCategory;
  label: string;
  title: string;
  emptyText: string;
}[] = [
  {
    category: 'EVENT',
    label: '축제',
    title: '일부러 찾아갈 만한 축제',
    emptyText: '지금 진행 중인 축제가 없습니다.',
  },
  {
    category: 'PLACE',
    label: '여행지',
    title: '가 볼 만한 여행지',
    emptyText: '아직 보여 줄 여행지가 없습니다.',
  },
  {
    category: 'FOOD',
    label: '맛집',
    title: '여행길에 들를 만한 맛집',
    emptyText: '아직 보여 줄 맛집이 없습니다.',
  },
];

const OPEN_TABS = TABS.filter(
  ({ category }) => category !== 'FOOD' || FEATURES.food,
);

// 메인의 "베스트" 섹션. 제목 아래에서 축제·여행지·맛집을 골라 본다.
// 인기·조회 데이터가 아직 없어서 지금은 목록 정렬 그대로 앞쪽을 보여 준다
// (행사는 진행 중인 것만, 사진이 있는 것 우선).
export async function BestSection() {
  const t = await getT();
  return (
    <section className={styles.section} aria-labelledby="best">
      <BestTabs
        id="best"
        tabs={OPEN_TABS.map(({ category, label, title, emptyText }) => ({
          key: category,
          label: t(label),
          title: t(title),
          href: LIST_PATH[category],
          panel: (
            <Suspense fallback={<div className={skeleton} aria-hidden />}>
              <BestList category={category} emptyText={t(emptyText)} />
            </Suspense>
          ),
        }))}
      />
    </section>
  );
}

async function BestList({
  category,
  emptyText,
}: {
  category: ContentCategory;
  emptyText: string;
}) {
  const t = await getT();
  let items;
  try {
    items = (
      await fetchContents({
        category,
        lang: t.lang,
        status: category === 'EVENT' ? 'ONGOING' : undefined,
      })
    ).items;
  } catch {
    return (
      <p className={styles.note} role="alert">
        {t('불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
      </p>
    );
  }
  if (items.length === 0) {
    return <p className={styles.note}>{emptyText}</p>;
  }
  // 큰 사진 1 + 목록 3씩 나눈다. 맨 앞(첫 화면의 큰 사진)에는 사진이 있는 것이 온다.
  // 꽉 차지 않는 묶음은 빈칸이 생겨 첫 묶음이 아니면 뺀다.
  const ordered = photosFirst(items);
  const pages = [];
  for (let i = 0; i < ordered.length; i += COUNT + 1) {
    const page = ordered.slice(i, i + COUNT + 1);
    if (i === 0 || page.length > COUNT) pages.push(page);
  }
  return (
    <BestCarousel>
      {pages.map(([first, ...rest]) => (
        <BestPanel key={first!.id} featured={first!} items={rest} />
      ))}
    </BestCarousel>
  );
}
