import Image from 'next/image';
import Link from 'next/link';
import { Snow } from '@/features/home/Snow';
import { getT } from '@/lib/i18n/server';
import { Mascot } from './Mascot';
import { Scene } from './Scene';
import * as styles from './Doorway.css';
import * as shared from './shared.css';

// 1. 눈 덮인 한옥의 불 켜진 문으로 다가가면 창호문이 열리고 노리가 맞이한다.
export async function Doorway() {
  const t = await getT();
  return (
    <Scene className={styles.scene} aria-labelledby="landing-title">
      {/* 투명 헤더는 문 안쪽이 밝아지기 전까지만 둔다(components/Header.tsx). */}
      <span className={styles.headerOver} data-header-over />
      <div className={`${shared.stage} ${styles.stage}`} data-stage>
        <div className={styles.camera}>
          <Image
            src="/images/hero-3.jpg"
            alt=""
            fill
            preload
            sizes="100vw"
            className={styles.photo}
          />
          <div className={styles.room} />
          <div className={styles.doors} aria-hidden>
            <span className={styles.leafLeft} />
            <span className={styles.leafRight} />
          </div>
        </div>
        <div className={styles.shade} />
        <div className={styles.snow}>
          <Snow />
        </div>

        <div className={styles.copy}>
          <h1 id="landing-title" className={shared.headline}>
            {t('한국,')}
            <br />
            {t('찾지 말고 만나세요')}
          </h1>
          <p className={`${shared.lead} ${styles.lead}`}>
            {t(
              '축제, 여행지, 음식점, 카페. 노리가 취향에 맞는 곳을 골라 드려요.',
            )}
          </p>
        </div>
        <div className={styles.foot}>
          <Link href="/recommend" className={shared.ctaLight}>
            {t('바로 추천받기')}
          </Link>
          <span className={styles.hint} aria-hidden>
            {t('스크롤해서 들어오세요')}
            <span className={styles.arrow} />
          </span>
        </div>

        <div className={styles.welcome}>
          <p className={shared.headline}>{t('어서 오세요')}</p>
          <div className={styles.mascot}>
            <Mascot mood="hello" />
          </div>
        </div>
      </div>
    </Scene>
  );
}
