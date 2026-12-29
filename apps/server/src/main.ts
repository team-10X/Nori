import { config } from '#config';
import { createApp } from './app.js';

async function bootstrap() {
  const app = await createApp();
  // 컨테이너가 종료 신호를 받으면 처리하던 요청을 마치고 DB 연결을 닫은 뒤 꺼진다.
  app.enableShutdownHooks();
  await app.listen(config.PORT);
  console.log(`서버가 ${config.PORT}번 포트에서 실행 중입니다.`);
}

bootstrap().catch((error: unknown) => {
  console.error('애플리케이션 시작 실패:', error);
  process.exitCode = 1;
});
