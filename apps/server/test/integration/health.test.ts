import { type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { db } from './test-db.js';

describe('서버의 상태', () => {
  let app: INestApplication;
  const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(() => app.close());

  const health = () => request(app.getHttpServer()).get('/api/health');

  test('DB를 조회할 수 있으면 200이다', async () => {
    const res = await health();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('DB를 조회하지 못하면 503이고 까닭은 로그에만 남긴다', async () => {
    const query = vi
      .spyOn(db, 'query')
      .mockRejectedValueOnce(new Error('secret-db-password'));
    const res = await health();
    query.mockRestore();
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error' });
    expect(log).toHaveBeenCalledTimes(1);
  });

  // 연결을 닫으므로 마지막에 둔다.
  test('서버가 꺼지면 DB 연결을 닫는다', async () => {
    await app.close();
    await expect(db.orm.public.User.first()).rejects.toThrow('closed');
  });
});
