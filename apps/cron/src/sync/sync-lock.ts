import { db } from '#prisma/db.js';

// 다른 기능의 잠금과 겹치지 않게 정한 번호
const SYNC_LOCK_ID = 20261224;

// 갱신을 한 번에 하나만 실행한다. 이미 실행 중이면 null을 돌려준다.
// 트랜잭션이 끝나거나 연결이 끊기면 잠금이 저절로 풀린다.
export function withSyncLock<T>(work: () => Promise<T>): Promise<T | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx.query(
      tx.raw.sql`SELECT pg_try_advisory_xact_lock(${SYNC_LOCK_ID}) AS locked`
        .returnsRow({ locked: 'pg/bool@1' })
        .build(),
    );
    // 저장은 work 안에서 따로 하므로 갱신이 실패해도 저장한 것은 남는다.
    return row.locked ? work() : null;
  });
}
