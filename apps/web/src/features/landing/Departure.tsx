import Image from 'next/image';
import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { Mascot } from './Mascot';
import { Scene } from './Scene';
import * as styles from './Departure.css';
import * as shared from './shared.css';

// 5. 작은 창에 담긴 일출이 화면 가득 넓어지며 추천으로 보낸다.
export async function Departure() {
  const t = await getT();
  return (
    <Scene className={styles.scene} aria-labelledby="landing-go">
      <div className={`${shared.stage} ${styles.stage}`} data-stage>
        <div className={styles.window}>
          <Image
            src="/images/coast-band.jpg"
            alt=""
            fill
            sizes="100vw"
            className={styles.photo}
          />
          <div className={styles.shade} />
        </div>
        <div className={styles.copy}>
          <h2 id="landing-go" className={shared.headline}>
            {t('이제 떠나기만 하세요')}
          </h2>
          <div className={styles.actions}>
            <Link href="/recommend" className={shared.ctaLight}>
              {t('바로 추천받기')}
            </Link>
          </div>
        </div>
        <div className={styles.mascot}>
          <Mascot mood="happy" />
        </div>
      </div>
    </Scene>
  );
}
