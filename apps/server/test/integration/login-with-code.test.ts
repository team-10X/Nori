import { type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { gaxios, OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import { config, corsOrigins } from '#config';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { fakeGoogle, googleToken } from './fake-google.js';
import { db, resetDb } from './test-db.js';

const { User, Session } = db.orm.public;

const SECRET = 'nori-test-secret';
const CODE = 'google-code';
const REDIRECT_URI = 'https://nori.test/auth/google/callback';

// Google이 토큰 주소에서 돌려주는 에러. 요청에 비밀값과 코드가 들어 있다.
function googleError(status: number, error: string) {
  const options = {
    url: new URL('https://oauth2.googleapis.com/token'),
    headers: new Headers(),
    data: { client_secret: SECRET, code: CODE },
  };
  const response = Object.assign(new Response(null, { status }), {
    config: options,
    data: undefined as unknown,
  });
  const failure = new gaxios.GaxiosError(error, options, response);
  // 본문을 읽은 응답에서만 값이 남아 있어, 만든 뒤에 넣는다.
  failure.response!.data = { error };
  return failure;
}

describe('인가 코드로 로그인', () => {
  let app: INestApplication;
  fakeGoogle();
  const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  const getToken = vi.spyOn(OAuth2Client.prototype, 'getToken');
  const answer = (tokens: { id_token?: string }) =>
    getToken.mockImplementation(async () => ({ tokens, res: null }));

  beforeAll(async () => {
    corsOrigins.push('https://nori.test');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  beforeEach(async () => {
    await resetDb();
    config.GOOGLE_CLIENT_SECRET = SECRET;
    log.mockClear();
    getToken.mockReset();
  });
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  const login = (code = CODE, redirectUri = REDIRECT_URI) =>
    request(app.getHttpServer())
      .post('/api/graphql')
      .send({
        query:
          'mutation ($code: String!, $uri: String!) { loginWithGoogleCode(code: $code, redirectUri: $uri) { id name } }',
        variables: { code, uri: redirectUri },
      });

  async function expectFailure(
    code: string,
    ...args: Parameters<typeof login>
  ) {
    const res = await login(...args);
    expect(res.body.data).toBeNull();
    expect(res.body.errors[0].extensions.code).toBe(code);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.text).not.toContain(SECRET);
    expect(await User.all()).toEqual([]);
    expect(await Session.all()).toEqual([]);
    return res;
  }

  test('코드를 ID 토큰으로 바꿔 login과 같은 회원과 쿠키를 돌려준다', async () => {
    answer({ id_token: googleToken() });
    const res = await login();

    const [user] = await User.all();
    expect(user).toMatchObject({ googleSub: 'google-1', name: 'Emma' });
    expect(res.body).toEqual({
      data: { loginWithGoogleCode: { id: user.id, name: 'Emma' } },
    });
    expect(getToken).toHaveBeenCalledExactlyOnceWith({
      code: CODE,
      redirect_uri: REDIRECT_URI,
    });

    const [cookie] = res.headers['set-cookie'];
    expect(cookie).toMatch(/^nori_session=[\w-]{43}; Path=\/; Expires=/);
    expect(cookie).toContain('; HttpOnly');
    expect(cookie).toContain('; SameSite=Lax');
    const me = await request(app.getHttpServer())
      .post('/api/graphql')
      .set('Cookie', cookie.split(';')[0])
      .send({ query: '{ me { id } }' });
    expect(me.body).toEqual({ data: { me: { id: user.id } } });
  });

  test('ID 토큰으로 로그인한 회원과 같은 회원이다', async () => {
    const byToken = await request(app.getHttpServer())
      .post('/api/graphql')
      .send({
        query: `mutation { login(idToken: "${googleToken()}") { id } }`,
      });
    answer({ id_token: googleToken() });
    const { body } = await login();
    expect(body.data.loginWithGoogleCode.id).toBe(byToken.body.data.login.id);
    expect(await User.all()).toHaveLength(1);
  });

  test('바꾼 ID 토큰도 검사한다', async () => {
    answer({ id_token: googleToken({}, { isForged: true }) });
    await expectFailure('UNAUTHENTICATED');
  });

  test('ID 토큰이 없으면 UNAUTHENTICATED다', async () => {
    answer({});
    await expectFailure('UNAUTHENTICATED');
  });

  test('틀렸거나 이미 쓴 코드는 UNAUTHENTICATED다', async () => {
    getToken.mockImplementation(async () => {
      throw googleError(400, 'invalid_grant');
    });
    await expectFailure('UNAUTHENTICATED');
    expect(log).not.toHaveBeenCalled();
  });

  test.each([
    ['설정이 틀림', () => googleError(401, 'invalid_client'), 'invalid_client'],
    ['연결하지 못함', () => new Error(`ENOTFOUND ${SECRET}`), 'unknown'],
  ])(
    'Google에서 바꾸지 못하면 EXTERNAL_SERVICE_ERROR이고 비밀값을 남기지 않는다: %s',
    async (_name, error, reason) => {
      getToken.mockImplementation(async () => {
        throw error();
      });
      await expectFailure('EXTERNAL_SERVICE_ERROR');
      expect(log).toHaveBeenCalledTimes(1);
      const logged = JSON.stringify(log.mock.calls);
      expect(logged).toContain(reason);
      expect(logged).not.toContain(SECRET);
    },
  );

  test.each([
    'https://evil.test/auth/google/callback',
    'https://nori.test/other',
    'https://nori.test/auth/google/callback?next=/',
    'https://nori.test.evil.test/auth/google/callback',
    '/auth/google/callback',
    '',
  ])('허용하지 않은 redirectUri는 Google에 보내지 않는다: %s', async (uri) => {
    const res = await expectFailure('BAD_USER_INPUT', CODE, uri);
    expect(Object.keys(res.body.errors[0].extensions.details)).toEqual([
      'redirectUri',
    ]);
    expect(getToken).not.toHaveBeenCalled();
  });

  test('빈 코드는 BAD_USER_INPUT이다', async () => {
    await expectFailure('BAD_USER_INPUT', '');
    expect(getToken).not.toHaveBeenCalled();
  });

  test('비밀값이 없으면 이 뮤테이션만 SERVICE_UNAVAILABLE이다', async () => {
    config.GOOGLE_CLIENT_SECRET = '';
    await expectFailure('SERVICE_UNAVAILABLE');
    expect(getToken).not.toHaveBeenCalled();

    const res = await request(app.getHttpServer())
      .post('/api/graphql')
      .send({
        query: `mutation { login(idToken: "${googleToken()}") { name } }`,
      });
    expect(res.body).toEqual({ data: { login: { name: 'Emma' } } });
  });
});
