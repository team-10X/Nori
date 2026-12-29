import { db } from '#prisma/db.js';

// 마지막으로 성공한 실행이 어느 날짜의 변경까지 받았는지
export async function findLastSyncedDate(): Promise<string | null> {
  const last = await db.orm.public.SyncRun.where({ status: 'SUCCEEDED' })
    .orderBy((run) => run.id.desc())
    .first();
  return last?.syncedDate ?? null;
}
