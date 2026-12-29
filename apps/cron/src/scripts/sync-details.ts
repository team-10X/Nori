import { parseArgs } from 'node:util';
import { DetailLoadService } from '../sync/detail-load.service.js';
import { runScript } from './run-script.js';

// --ids 1,2,3을 넣으면 그 아이템만 받는다.
const { values } = parseArgs({ options: { ids: { type: 'string' } } });

await runScript(async (app, logger) => {
  const result = await app
    .get(DetailLoadService)
    .loadDetails(values.ids?.split(',').map(Number));
  logger.log(
    `대상 ${result.targetCount}, 저장 ${result.saved}, 실패 ${result.failed}, ` +
      `남음 ${result.targetCount - result.saved}`,
  );
  if (result.stopReason) {
    logger.warn(`멈춤: ${result.stopReason} 다시 실행하면 이어서 받습니다.`);
  }
});
