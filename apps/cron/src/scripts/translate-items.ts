import { TranslationLoadService } from '../sync/translation-load.service.js';
import { runScript } from './run-script.js';

// 상세 정보를 받은 축제와 관광지를 번역해 저장한다.
await runScript(async (app, logger) => {
  const result = await app.get(TranslationLoadService).translateItems();
  logger.log(
    `대상 ${result.targetCount}, 번역 ${result.translated}, 실패 ${result.failed}, ` +
      `남음 ${result.targetCount - result.translated}, ` +
      `3번 실패해 제외 ${result.excluded}`,
  );
  if (result.stopReason) {
    logger.warn(`멈춤: ${result.stopReason} 다시 실행하면 이어서 번역합니다.`);
  }
});
