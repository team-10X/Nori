import { Suspense } from 'react';
import { fetchOngoingFestivalSpots } from '@/features/contents/api';
import { toMapPoint } from '@/lib/korea-map';
import { getT } from '@/lib/i18n/server';
import { RegionExplorer } from './RegionExplorer';
import * as styles from './RecommendedRegions.css';

// 메인의 "추천 지역" 섹션: 왼쪽에 우리나라 지도 그림, 오른쪽에 시·도 버튼.
export async function RecommendedRegions() {
  const t = await getT();
  return (
    <section className={styles.section} aria-labelledby="recommended-regions">
      <div className={styles.head}>
        <h2 id="recommended-regions" className={styles.title}>
          {t('둘러볼 지역을 골라 보세요')}
        </h2>
      </div>
      <Suspense fallback={<RegionExplorer festivals={null} />}>
        <RegionsWithFestivals />
      </Suspense>
    </section>
  );
}

// 축제 위치를 못 가져와도 지도와 버튼은 그대로 쓸 수 있게 한다.
async function RegionsWithFestivals() {
  const t = await getT();
  const spots = await fetchOngoingFestivalSpots(t.lang).catch(() => null);
  const festivals =
    spots?.map(({ latitude, longitude, ...spot }) => ({
      ...spot,
      ...toMapPoint(latitude, longitude),
    })) ?? null;
  return <RegionExplorer festivals={festivals} />;
}
