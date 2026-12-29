import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { fakeGoogle, googleToken } from './fake-google.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, Comment } = db.orm.public;

const PLACE = 1;

describe('이름 고치기', () => {
  let app: INestApplication;
  fakeGoogle();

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

  function send(
    query: string,
    { variables = {}, cookie }: { variables?: object; cookie?: string } = {},
  ) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (cookie) req.set('Cookie', cookie);
    return req.send({ query, variables });
  }

  // 로그인하고 브라우저가 다시 보낼 쿠키를 돌려준다.
  async function login(claims?: Record<string, unknown>): Promise<string> {
    const res = await send(
      `mutation { login(idToken: "${googleToken(claims)}") { id } }`,
    );
    return res.headers['set-cookie'][0].split(';')[0];
  }

  const rename = async (name: unknown, cookie?: string) =>
    (
      await send(
        'mutation ($name: String!) { updateMyName(name: $name) { id name } }',
        { variables: { name }, cookie },
      )
    ).body;

  const myName = async (cookie: string) =>
    (await send('{ me { name } }', { cookie })).body.data.me.name;

  test('고친 이름을 돌려주고, 로그인한 다른 기기에도 보인다', async () => {
    const phone = await login();
    const laptop = await login();
    const [{ id }] = await User.all();

    expect(await rename('Em', phone)).toEqual({
      data: { updateMyName: { id, name: 'Em' } },
    });
    expect(await myName(phone)).toBe('Em');
    expect(await myName(laptop)).toBe('Em');
  });

  test('자신의 이름만 바뀐다', async () => {
    const emma = await login();
    const liam = await login({ sub: 'google-2', given_name: 'Liam' });
    await rename('Em', emma);
    expect(await myName(liam)).toBe('Liam');
  });

  test('다시 로그인해도 고친 이름이 남고 이메일은 맞춰진다', async () => {
    await rename('Em', await login());

    const cookie = await login({
      email: 'new@example.com',
      given_name: 'Emily',
    });

    expect(await myName(cookie)).toBe('Em');
    expect(await User.all()).toMatchObject([
      { name: 'Em', email: 'new@example.com' },
    ]);
  });

  test('이미 쓴 댓글에도 새 이름이 보인다', async () => {
    const cookie = await login();
    const [{ id: userId }] = await User.all();
    await Place.create({
      id: PLACE,
      type: 'ATTRACTION',
      nameKo: '장소',
      sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
      sourceHash: 'a1b2',
    });
    await PlaceTranslation.create({
      placeId: PLACE,
      language: 'en',
      name: 'Place',
      sourceHash: 'a1b2',
    });
    await Comment.create({
      userId,
      placeId: PLACE,
      rating: 5,
      content: 'Great!',
    });

    await rename('Em', cookie);

    // 다른 사람에게 보이는 목록과 자신에게 보이는 댓글
    const all = await send(
      `{ comments(itemId: ${PLACE}) { comments { authorName } } }`,
    );
    expect(all.body.data.comments.comments).toEqual([{ authorName: 'Em' }]);
    const mine = await send(`{ myComment(itemId: ${PLACE}) { authorName } }`, {
      cookie,
    });
    expect(mine.body.data.myComment).toEqual({ authorName: 'Em' });
  });

  test('다른 회원이 쓰는 이름으로도 고칠 수 있다', async () => {
    await login({ sub: 'google-2', given_name: 'Liam' });
    const cookie = await login();
    expect((await rename('Liam', cookie)).data.updateMyName.name).toBe('Liam');
  });

  test.each([
    ['한 글자', 'E', 'E'],
    ['30자', 'a'.repeat(30), 'a'.repeat(30)],
    ['앞뒤 공백을 빼면 30자', `  ${'a'.repeat(30)}\n`, 'a'.repeat(30)],
    ['HTML 태그', '<b>Emma</b>', '<b>Emma</b>'],
  ])('%s인 이름을 저장한다', async (_name, name, saved) => {
    const cookie = await login();
    await rename(name, cookie);
    expect(await myName(cookie)).toBe(saved);
  });

  test.each([
    ['빈 이름', ''],
    ['공백만 있는 이름', ' \t\n '],
    ['31자', 'a'.repeat(31)],
    ['DB에 쓸 수 없는 문자', 'Em\0ma'],
  ])('%s은 BAD_USER_INPUT이고 바뀌지 않는다', async (_name, name) => {
    const cookie = await login();
    const { errors } = await rename(name, cookie);
    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(errors[0].extensions.details).toHaveProperty('name');
    expect(await myName(cookie)).toBe('Emma');
  });

  test('비회원은 UNAUTHENTICATED이고 바뀌지 않는다', async () => {
    await login();
    for (const cookie of [undefined, 'nori_session=wrong']) {
      const { errors } = await rename('Em', cookie);
      expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');
    }
    expect(await User.all()).toMatchObject([{ name: 'Emma' }]);
  });
});
