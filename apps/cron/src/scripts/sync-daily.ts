import { DailySyncService } from '../sync/daily-sync.service.js';
import { runScript } from './run-script.js';

await runScript(async (app, logger) => {
  const result = await app.get(DailySyncService).sync();
  if (!result) {
    logger.warn('갱신이 이미 실행 중이라 아무것도 하지 않았습니다.');
    return;
  }
  logger.log(
    `장소 저장 ${result.saved}, 상세 정보 ${result.details}, ` +
      `번역 ${result.translated}, 실패 ${result.failed}`,
  );
  for (const reason of result.stopReasons) {
    logger.warn(`멈춤: ${reason} 다음 갱신에서 이어서 합니다.`);
  }
});
