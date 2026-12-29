import { CardCarousel } from '@/components/CardCarousel';
import { ContentCard } from '@/components/ContentCard';
import type { NearbyContent } from '@/interfaces/content';
import { getT } from '@/lib/i18n/server';
import { fetchNearby } from './api';
import { formatDistance } from './format';
import * as styles from './NearbyPlaces.css';

const TYPE_LABEL: Record<NearbyContent['type'], string> = {
  RESTAURANT: '음식#one',
  SHOPPING: '쇼핑#one',
  ACCOMMODATION: '숙박#one',
  ATTRACTION: '관광지#one',
  CULTURE: '문화#one',
  LEISURE: '레포츠#one',
};

// 상세의 "주변 갈 만한 곳": 5km 안의 가까운 장소 12개까지. 상세 화면이 있는 관광지만 링크다. 덤 정보라 없거나 조회에 실패하면 칸을 숨긴다.
export async function NearbyPlaces({ contentId }: { contentId: number }) {
  const t = await getT();
  const items = await fetchNearby(contentId, t.lang).catch(() => []);
  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="nearby">
      <h2 id="nearby" className={styles.title}>
        {t('주변 갈 만한 곳')}
      </h2>
      <p className={styles.note}>{t('거리는 직선거리예요.')}</p>
      <CardCarousel itemLabel="장소">
        {items.map(({ content, type, distanceMeters, hasPage }) => (
          <ContentCard
            key={content.id}
            item={content}
            distance={formatDistance(distanceMeters)}
            badge={t(TYPE_LABEL[type])}
            linked={hasPage}
          />
        ))}
      </CardCarousel>
    </section>
  );
}
