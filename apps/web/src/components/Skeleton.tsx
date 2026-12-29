import * as styles from './Skeleton.css';

// 불러오는 동안 자리를 잡아 두는 회색 면. 화면 낭독기는 읽지 않는다.
export function SkeletonBlock({
  height = 180,
  width = '100%',
}: {
  height?: number | string | undefined;
  width?: number | string | undefined;
}) {
  return <div className={styles.block} style={{ height, width }} aria-hidden />;
}

// 글줄. 두 줄 이상이면 마지막 줄을 짧게 그린다.
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className={styles.text} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={styles.line} />
      ))}
    </div>
  );
}

// ContentCard 자리
export function SkeletonCard() {
  return (
    <div className={styles.card} aria-hidden>
      <div className={styles.cardMedia} />
      <div className={styles.cardBody}>
        <SkeletonText lines={2} />
      </div>
    </div>
  );
}
