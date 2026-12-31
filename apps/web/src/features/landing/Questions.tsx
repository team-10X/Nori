import type { ReactNode } from 'react';
import { getT } from '@/lib/i18n/server';
import { Bowl, Cup, Lantern } from './Clay';
import { Mascot } from './Mascot';
import { Scene } from './Scene';
import * as styles from './Questions.css';
import * as shared from './shared.css';

const STEPS = [
  {
    title: '누구와 가는지 고르고',
    body: '글을 쓰지 않아도 돼요. 눌러서 답하세요.',
  },
  { title: '지금 끌리는 걸 고르면', body: '날씨처럼 바뀌는 기분도 괜찮아요.' },
  { title: '갈 곳이 바로 나와요', body: '왜 골랐는지도 함께 알려 드려요.' },
];

const WHO = ['혼자', '친구와', '연인과', '가족과'];
const MOOD = ['북적이는 축제', '조용한 바다', '따끈한 국물', '창가 자리'];

const RESULTS: { art: ReactNode; title: string; why: string }[] = [
  { art: <Bowl />, title: '든든한 국밥 한 그릇', why: '따끈한 국물을 골라서' },
  { art: <Lantern />, title: '밤에 걷는 등불 축제', why: '친구와 걷기 좋아서' },
  { art: <Cup />, title: '몸을 녹일 한옥 카페', why: '식사 자리와 가까워서' },
];

// 3. 몇 번 고르면 추천이 나오는 과정을 스크롤로 미리 보여 준다. 고르는 모습은 예시이고 눌리지 않는다.
export async function Questions() {
  const t = await getT();
  const choices = (labels: string[], picked: number) => (
    <ul className={styles.choices}>
      {labels.map((label, i) => (
        <li
          key={label}
          className={i === picked ? styles.choicePicked : styles.choice}
        >
          {t(label)}
        </li>
      ))}
    </ul>
  );
  return (
    <Scene className={styles.scene} aria-labelledby="landing-how">
      <div className={`${shared.stage} ${styles.stage}`} data-stage>
        <div className={styles.text}>
          <h2 id="landing-how" className={`${shared.headline} ${styles.title}`}>
            {t('몇 번만 고르세요')}
          </h2>
          <ol className={styles.steps}>
            {STEPS.map(({ title, body }, i) => (
              <li key={title} className={styles.step[i]}>
                <strong className={styles.stepTitle}>{t(title)}</strong>
                <span className={styles.stepBody}>{t(body)}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.deck} aria-hidden>
          <div className={styles.card[0]}>
            <p className={styles.ask}>{t('누구와 떠나요?')}</p>
            {choices(WHO, 1)}
          </div>
          <div className={styles.card[1]}>
            <p className={styles.ask}>{t('지금 끌리는 건요?')}</p>
            {choices(MOOD, 2)}
          </div>
          <div className={styles.card[2]}>
            <p className={styles.ask}>{t('이런 곳은 어때요?')}</p>
            <ul className={styles.results}>
              {RESULTS.map(({ art, title, why }) => (
                <li key={title} className={styles.resultRow}>
                  <span className={styles.resultArt}>{art}</span>
                  <span>
                    <strong className={styles.resultTitle}>{t(title)}</strong>
                    <span className={styles.resultWhy}>{t(why)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.mascot}>
            <Mascot mood="wonder" />
          </div>
          <span className={styles.sample}>{t('예시 화면')}</span>
        </div>
      </div>
    </Scene>
  );
}
