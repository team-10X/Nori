import { SampleSeedService } from '../sample/sample-seed.service.js';
import { runScript } from './run-script.js';

// 인자가 clear면 샘플을 지우고, 없으면 넣는다.
await runScript(async (app, logger) => {
  const service = app.get(SampleSeedService);
  if (process.argv[2] === 'clear') {
    const result = await service.clear();
    logger.log(
      `샘플 삭제: 장소 ${result.places}, 회원 ${result.users}, ` +
        `댓글 ${result.comments}, 아이템 좋아요 ${result.itemLikes}`,
    );
    return;
  }
  const result = await service.seed();
  logger.log(
    `샘플 저장: 장소 ${result.places}, 영어 번역 ${result.translations}, ` +
      `추가 사진 ${result.images}, 회원 ${result.users}, 댓글 ${result.comments}, ` +
      `아이템 좋아요 ${result.itemLikes}, 댓글 좋아요 ${result.commentLikes}`,
  );
});
