import { notFound } from 'next/navigation';
import { Character } from '@/features/character/Character';
import type { CharacterMood } from '@/features/character/types';
import * as styles from './page.css';

const MOODS: [CharacterMood, string][] = [
  ['idle', '대기'],
  ['hop', '콩콩'],
  ['wonder', '갸웃'],
  ['hello', '인사'],
  ['think', '생각'],
  ['search', '찾기'],
  ['happy', '기쁨'],
  ['sad', '시무룩'],
  ['sleep', '졸기'],
  ['loaf', '식빵'],
  ['stretch', '기지개'],
  ['groom', '세수'],
];

// 캐릭터의 표정과 동작 모음. 개발 서버에서만 열린다.
export default function CharacterPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <main className={styles.grid} data-companion-stage>
      {MOODS.map(([mood, label]) => (
        <figure key={mood} className={styles.cell}>
          <Character mood={mood} size={190} />
          <figcaption>
            {label} <code>{mood}</code>
          </figcaption>
        </figure>
      ))}
    </main>
  );
}
