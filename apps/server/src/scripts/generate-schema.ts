import { createApp } from '../app.js';

// 포트를 열거나 DB에 접속하지 않고 packages/graphql/schema.graphql을 다시 만든다.
const app = await createApp();
await app.init();
await app.close();
