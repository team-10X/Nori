import { type INestApplication, UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { LoginGuard, LoginUser } from '#guards';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { AuthModule } from '#src/auth/auth.module.js';
import type { User as LoginUserModel } from '#src/users/user.model.js';
import { fakeGoogle, googleToken } from './fake-google.js';
import { db, resetDb } from './test-db.js';

const { User, Session } = db.orm.public;

@Resolver()
class GuardTestResolver {
  @Query(() => String)
  @UseGuards(LoginGuard)
  memberOnly(@LoginUser() user: LoginUserModel): string {
    return user.name;
  }
}

describe('세션', () => {
  let app: INestApplication;
  fakeGoogle();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
      providers: [GuardTestResolver],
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

  function send(query: string, cookie?: string) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (cookie) req.set('Cookie', cookie);
    return req.send({ query });
  }

  // 로그인하고 브라우저가 다시 보낼 쿠키를 돌려준다.
  async function login(claims?: Record<string, unknown>): Promise<string> {
    const res = await send(
      `mutation { login(idToken: "${googleToken(claims)}") { id } }`,
    );
    return res.headers['set-cookie'][0].split(';')[0];
  }

  const me = async (cookie?: string) =>
    (await send('{ me { id name } }', cookie)).body;

  test('로그인한 쿠키로 회원을 확인한다', async () => {
    const cookie = await login();
    const [{ id }] = await User.all();
    expect(await me(cookie)).toEqual({ data: { me: { id, name: 'Emma' } } });
    // 다른 쿠키가 함께 와도 찾는다.
    expect((await me(`a=1; ${cookie}; b=2`)).data.me.id).toBe(id);
  });

  test.each([
    ['쿠키가 없음', undefined],
    ['값이 빈 쿠키', 'nori_session='],
    ['없는 세션', 'nori_session=unknown'],
    ['이름이 비슷한 쿠키', 'x_nori_session=unknown'],
  ])('비회원의 me는 에러 없이 null이다: %s', async (_name, cookie) => {
    expect(await me(cookie)).toEqual({ data: { me: null } });
  });

  test('세션은 로그인한 때부터 7일 뒤에 끝나고, 끝나면 비회원이다', async () => {
    const cookie = await login();
    const [session] = await Session.all();
    const days =
      (session.expiresAt.getTime() - session.createdAt.getTime()) / 86_400_000;
    expect(days).toBeCloseTo(7, 3);

    const expireAt = (ms: number) =>
      Session.where({ id: session.id }).update({
        expiresAt: new Date(Date.now() + ms),
      });
    await expireAt(60_000);
    expect((await me(cookie)).data.me).not.toBeNull();
    await expireAt(-1000);
    expect(await me(cookie)).toEqual({ data: { me: null } });
    const res = await send('{ memberOnly }', cookie);
    expect(res.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  test('로그아웃하면 쿠키를 지우고, 전의 쿠키로도 로그인되지 않는다', async () => {
    const cookie = await login();
    const res = await send('mutation { logout }', cookie);

    expect(res.body).toEqual({ data: { logout: true } });
    expect(res.headers['set-cookie'][0]).toMatch(
      /^nori_session=; Path=\/; Expires=Thu, 01 Jan 1970/,
    );
    expect(await me(cookie)).toEqual({ data: { me: null } });
    expect(await Session.all()).toEqual([]);
  });

  test('한 기기에서 로그아웃해도 다른 기기의 로그인은 남는다', async () => {
    const phone = await login();
    const pc = await login();
    await send('mutation { logout }', phone);
    expect((await me(phone)).data.me).toBeNull();
    expect((await me(pc)).data.me.name).toBe('Emma');
  });

  test('비회원이 로그아웃해도 성공이다', async () => {
    expect((await send('mutation { logout }')).body).toEqual({
      data: { logout: true },
    });
  });

  test('가드는 회원만 지나가게 하고 회원을 알려준다', async () => {
    const guest = await send('{ memberOnly }');
    expect(guest.body.errors[0].extensions).toEqual({
      code: 'UNAUTHENTICATED',
    });

    await login();
    const other = await login({ sub: 'google-2', given_name: 'Liam' });
    expect((await send('{ memberOnly }', other)).body).toEqual({
      data: { memberOnly: 'Liam' },
    });
  });

  test('비회원도 목록을 본다', async () => {
    const { body } = await send(
      '{ festivals { totalCount } attractions { totalCount } }',
    );
    expect(body.errors).toBeUndefined();
  });

  test.each(['email', 'googleSub'])(
    '회원의 %s은 요청할 수 없다',
    async (field) => {
      const { body } = await send(`{ me { ${field} } }`, await login());
      expect(body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    },
  );

  test('REST 회원 예제가 없다', async () => {
    await request(app.getHttpServer()).get('/api/users').expect(404);
  });
});
