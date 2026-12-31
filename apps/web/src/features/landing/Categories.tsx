import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { getT } from '@/lib/i18n/server';
import { Bowl, Cup, Lantern, Peak } from './Clay';
import { Scene } from './Scene';
import * as styles from './Categories.css';
import * as shared from './shared.css';

const PANELS: {
  key: keyof typeof styles.panel;
  name: string;
  line: string;
  action: string;
  href: string;
  art: ReactNode;
}[] = [
  {
    key: 'festival',
    name: '축제',
    line: '오늘 밤 불이 켜지는 곳부터, 다음 계절에 열리는 곳까지.',
    action: '축제 보러 가기',
    href: '/events',
    art: <Lantern />,
  },
  {
    key: 'travel',
    name: '여행지',
    line: '궁궐과 바다, 동네 골목까지. 떠날 이유가 되는 곳들.',
    action: '여행지 보러 가기',
    href: '/places',
    art: <Peak />,
  },
  {
    key: 'food',
    name: '음식점#panel',
    line: '메뉴 이름을 몰라도 괜찮아요. 끌리는 맛만 고르세요.',
    action: '음식점 추천받기',
    href: '/recommend',
    art: <Bowl />,
  },
  {
    key: 'cafe',
    name: '카페',
    line: '걷다가 쉬고 싶을 때, 지금 기분에 맞는 자리로.',
    action: '카페 추천받기',
    href: '/recommend',
    art: <Cup />,
  },
];

// 4. 오방색 판이 한 장씩 덮이며 네 분야를 소개하고 각 화면으로 보낸다.
export async function Categories() {
  const t = await getT();
  return (
    <Scene as="div" className={styles.scene}>
      {PANELS.map(({ key, name, line, action, href, art }, i) => (
        <section
          key={key}
          className={styles.panel[key]}
          style={{ '--i': i } as CSSProperties}
          aria-labelledby={`landing-${key}`}
          data-stage
        >
          <div className={styles.inner}>
            <div className={styles.copy}>
              <h2 id={`landing-${key}`} className={styles.name}>
                {t(name)}
              </h2>
              <p className={`${shared.lead} ${styles.line}`}>{t(line)}</p>
              <Link
                href={href}
                className={key === 'food' ? shared.ctaDark : shared.ctaLight}
              >
                {t(action)}
              </Link>
            </div>
            <div className={styles.art}>{art}</div>
          </div>
        </section>
      ))}
      <div className={styles.tail} />
    </Scene>
  );
}
