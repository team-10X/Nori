import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { expiredClaims, fakeGoogle, googleToken } from './fake-google.js';
import { db, resetDb } from './test-db.js';

const { User, Session } = db.orm.public;

const DAY = 24 * 60 * 60 * 1000;

describe('로그인', () => {
  let app: INestApplication;
  const google = fakeGoogle();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  beforeEach(resetDb);
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  const login = (idToken: string) =>
    request(app.getHttpServer())
      .post('/api/graphql')
      .send({
        query: 'mutation ($t: String!) { login(idToken: $t) { id name } }',
        variables: { t: idToken },
      });

  async function expectFailure(idToken: string, code: string) {
    const res = await login(idToken);
    expect(res.body.data).toBeNull();
    expect(res.body.errors[0].extensions.code).toBe(code);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(await User.all()).toEqual([]);
    expect(await Session.all()).toEqual([]);
    return res;
  }

  test('처음 온 사람은 회원으로 저장하고 7일짜리 쿠키를 보낸다', async () => {
    const res = await login(googleToken());

    const [user] = await User.all();
    expect(user).toMatchObject({
      googleSub: 'google-1',
      name: 'Emma',
      email: 'emma@example.com',
    });
    expect(res.body).toEqual({
      data: { login: { id: user.id, name: 'Emma' } },
    });

    const [cookie] = res.headers['set-cookie'];
    expect(cookie).toMatch(/^nori_session=[\w-]{43}; Path=\/; Expires=/);
    expect(cookie).toContain('; HttpOnly');
    expect(cookie).toContain('; SameSite=Lax');
    const expires = Date.parse(/Expires=([^;]+)/.exec(cookie)![1]);
    expect(Math.abs(expires - Date.now() - 7 * DAY)).toBeLessThan(60_000);
  });

  test('DB에 세션 토큰의 원본과 Google 토큰을 남기지 않는다', async () => {
    const idToken = googleToken();
    const res = await login(idToken);
    const token = /nori_session=([^;]+)/.exec(res.headers['set-cookie'][0])![1];

    const saved = JSON.stringify([await User.all(), await Session.all()]);
    expect(saved).toContain('google-1');
    expect(saved).not.toContain(token);
    expect(saved).not.toContain(idToken);
    expect((await Session.all())[0].tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('다시 온 회원은 새로 만들지 않고 이메일만 맞춘다', async () => {
    const first = await login(googleToken());
    const [before] = await User.all();
    const second = await login(
      googleToken({ email: 'new@example.com', given_name: 'Emily' }),
    );

    const users = await User.all();
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ email: 'new@example.com', name: 'Emma' });
    expect(users[0].createdAt).toEqual(before.createdAt);
    expect(users[0].updatedAt.getTime()).toBeGreaterThan(
      before.updatedAt.getTime(),
    );
    expect(second.body.data.login).toEqual(first.body.data.login);
    expect(await Session.all()).toHaveLength(2);
  });

  test('이메일이 같아도 Google 계정이 다르면 다른 회원이다', async () => {
    await login(googleToken());
    await login(googleToken({ sub: 'google-2' }));
    expect(await User.all()).toHaveLength(2);
  });

  test('처음 온 사람이 동시에 두 번 로그인해도 회원은 하나다', async () => {
    await Promise.all([login(googleToken()), login(googleToken())]);
    expect(await User.all()).toHaveLength(1);
    expect(await Session.all()).toHaveLength(2);
  });

  test.each([
    ['성이 없는 계정', { family_name: undefined }, 'Emma'],
    ['나뉘어 있지 않은 이름', { given_name: undefined }, 'Emma Smith'],
  ])('%s의 이름을 저장한다', async (_name, claims, expected) => {
    const res = await login(googleToken(claims));
    expect(res.body.data.login.name).toBe(expected);
  });

  test.each<[string, () => string]>([
    ['토큰이 아닌 글자', () => 'not-a-token'],
    ['다른 키로 서명한 토큰', () => googleToken({}, { isForged: true })],
    ['만료된 토큰', () => googleToken(expiredClaims())],
    ['다른 서비스용 토큰', () => googleToken({ aud: 'other-client' })],
    ['다른 곳에서 발급한 토큰', () => googleToken({ iss: 'https://evil.com' })],
    ['이메일이 없는 토큰', () => googleToken({ email: undefined })],
    [
      '이름이 없는 토큰',
      () => googleToken({ name: undefined, given_name: undefined }),
    ],
  ])('%s은 UNAUTHENTICATED로 거절한다', async (_name, token) => {
    const idToken = token();
    const res = await expectFailure(idToken, 'UNAUTHENTICATED');
    expect(res.text).not.toContain(idToken);
  });

  test('빈 토큰은 BAD_USER_INPUT으로 거절한다', async () => {
    const res = await expectFailure('', 'BAD_USER_INPUT');
    expect(res.body.errors[0].extensions.details).toHaveProperty('idToken');
  });

  test('Google에 연결하지 못하면 EXTERNAL_SERVICE_ERROR다', async () => {
    google.mockRejectedValueOnce(new Error('ENOTFOUND secret-detail'));
    const res = await expectFailure(googleToken(), 'EXTERNAL_SERVICE_ERROR');
    expect(res.text).not.toContain('secret-detail');
  });
});
