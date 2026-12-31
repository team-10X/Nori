import { Character } from '@/features/character/Character';
import type { CharacterMood } from '@/features/character/types';
import * as styles from './Mascot.css';

// 랜딩에 나오는 캐릭터. 콩콩 뛰는 움직임만 더하고 그림은 공용 캐릭터를 쓴다. 크기는 부모의 너비를 따른다.
export function Mascot({ mood }: { mood: CharacterMood }) {
  return (
    <div className={styles.mascot} aria-hidden>
      <Character mood={mood} />
    </div>
  );
}
