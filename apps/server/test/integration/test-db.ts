import { config } from '#config';
import { db } from '#prisma/db.js';

// 실수로 개발용 DB를 비우지 않게 이름을 확인한다.
if (!new URL(config.DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error('통합 테스트는 이름이 _test로 끝나는 DB에서만 실행한다.');
}

export async function resetDb() {
  // User를 지우면 세션, 댓글, 좋아요도 함께 지워진다. 댓글이나 좋아요가 있는 Place는 지울 수 없어 먼저 지운다.
  await db.orm.public.User.where((user) => user.id.gte(0)).deleteAll();
  // Place를 지우면 번역과 사진도 함께 지워진다.
  await db.orm.public.Place.where((place) => place.id.gte(0)).deleteAll();
  await db.orm.public.SyncRun.where((run) => run.id.gte(0)).deleteAll();
}

export { db };
