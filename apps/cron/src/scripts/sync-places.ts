import { InitialLoadService } from '../sync/initial-load.service.js';
import { runScript } from './run-script.js';

await runScript(async (app, logger) => {
  const result = await app.get(InitialLoadService).loadPlaces();
  logger.log(
    `새로 저장 ${result.created}, 고침 ${result.updated}, 그대로 ${result.unchanged}, ` +
      `건너뜀(끝난 축제) ${result.skipped} / TourAPI 표시 ${result.totalCount}`,
  );
  if (result.namesWithoutId.length > 0) {
    logger.warn(
      `번호가 없어 저장하지 않은 장소 ${result.namesWithoutId.length}곳: ${result.namesWithoutId.join(', ')}`,
    );
  }
});
