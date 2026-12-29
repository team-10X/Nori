import { type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { fakeGoogle, googleToken } from './fake-google.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, Session } = db.orm.public;
const { Comment, ItemLike, CommentLike } = db.orm.public;

const PLACE = 1;
const DELETE = 'mutation { deleteMyAccount }';

const EMMA = { sub: 'google-emma', given_name: 'Emma' };
const LIAM = { sub: 'google-liam', given_name: 'Liam' };

describe('회원 탈퇴', () => {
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

  function send(query: string, cookie?: string) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (cookie) req.set('Cookie', cookie);
    return req.send({ query });
  }

  // 로그인하고 회원 번호와, 브라우저가 다시 보낼 쿠키를 돌려준다.
  async function login(claims: Record<string, unknown>) {
    const res = await send(
      `mutation { login(idToken: "${googleToken(claims)}") { id } }`,
    );
    return {
      id: res.body.data.login.id as number,
      cookie: res.headers['set-cookie'][0].split(';')[0],
    };
  }

  const me = async (cookie: string) =>
    (await send('{ me { name } }', cookie)).body.data.me;

  // 두 회원이 같은 장소에 댓글을 쓰고, 서로의 댓글과 장소에 좋아요를 누른다.
  async function saveActivity(emmaId: number, liamId: number) {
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
    const comment = { placeId: PLACE, content: 'Great!' };
    const emmas = await Comment.create({
      ...comment,
      userId: emmaId,
      rating: 1,
    });
    const liams = await Comment.create({
      ...comment,
      userId: liamId,
      rating: 5,
    });
    await ItemLike.create({ userId: emmaId, placeId: PLACE });
    await ItemLike.create({ userId: liamId, placeId: PLACE });
    await CommentLike.create({ userId: emmaId, commentId: liams.id });
    await CommentLike.create({ userId: liamId, commentId: emmas.id });
  }

  async function savedRows() {
    return {
      users: await User.all(),
      sessions: await Session.all(),
      comments: await Comment.all(),
      itemLikes: await ItemLike.all(),
      commentLikes: await CommentLike.all(),
    };
  }

  test('회원과 관련된 것만 모두 지워지고 다른 회원의 것은 남는다', async () => {
    const emma = await login(EMMA);
    const liam = await login(LIAM);
    await saveActivity(emma.id, liam.id);

    const res = await send(DELETE, emma.cookie);

    expect(res.body).toEqual({ data: { deleteMyAccount: true } });
    const rows = await savedRows();
    expect(rows).toMatchObject({
      users: [{ id: liam.id, googleSub: 'google-liam', name: 'Liam' }],
      sessions: [{ userId: liam.id }],
      comments: [{ userId: liam.id }],
      itemLikes: [{ userId: liam.id }],
      // 탈퇴한 회원이 누른 것도, 탈퇴한 회원의 댓글에 달린 것도 없다.
      commentLikes: [],
    });
    expect(JSON.stringify(rows)).not.toContain('google-emma');
    expect(await me(liam.cookie)).toEqual({ name: 'Liam' });
  });

  test('평균 별점과 댓글 수, 좋아요 수에서 빠진다', async () => {
    const emma = await login(EMMA);
    const liam = await login(LIAM);
    await saveActivity(emma.id, liam.id);
    const numbers = async () =>
      (
        await send(
          `{
            item(id: ${PLACE}) { averageRating commentCount likeCount }
            comments(itemId: ${PLACE}) { comments { authorName likeCount } }
          }`,
        )
      ).body.data;
    expect((await numbers()).item).toEqual({
      averageRating: 3,
      commentCount: 2,
      likeCount: 2,
    });

    await send(DELETE, emma.cookie);

    expect(await numbers()).toEqual({
      item: { averageRating: 5, commentCount: 1, likeCount: 1 },
      comments: { comments: [{ authorName: 'Liam', likeCount: 0 }] },
    });
  });

  test('쿠키를 지우고, 로그인한 모든 기기에서 로그아웃된다', async () => {
    const phone = await login(EMMA);
    const laptop = await login(EMMA);

    const res = await send(DELETE, phone.cookie);

    const [cookie] = res.headers['set-cookie'];
    expect(cookie).toMatch(/^nori_session=; Path=\/; Expires=Thu, 01 Jan 1970/);
    expect(await me(phone.cookie)).toBeNull();
    expect(await me(laptop.cookie)).toBeNull();
    const { errors } = (await send(DELETE, laptop.cookie)).body;
    expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  test('같은 Google 계정으로 다시 로그인하면 새 회원이다', async () => {
    const before = await login(EMMA);
    const liam = await login(LIAM);
    await saveActivity(before.id, liam.id);
    await send('mutation { updateMyName(name: "Em") { id } }', before.cookie);
    await send(DELETE, before.cookie);

    const after = await login(EMMA);

    expect(after.id).not.toBe(before.id);
    expect(await me(after.cookie)).toEqual({ name: 'Emma' });
    expect(await me(before.cookie)).toBeNull();
    const { comments, itemLikes } = await savedRows();
    expect(comments).toMatchObject([{ userId: liam.id }]);
    expect(itemLikes).toMatchObject([{ userId: liam.id }]);
  });

  test('비회원은 UNAUTHENTICATED이고 아무것도 지워지지 않는다', async () => {
    await login(EMMA);
    for (const cookie of [undefined, 'nori_session=wrong']) {
      const { data, errors } = (await send(DELETE, cookie)).body;
      expect(data).toBeNull();
      expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');
    }
    expect(await User.all()).toHaveLength(1);
  });

  test('동시에 두 번 보내도 한 번만 탈퇴되고 서버 오류가 나지 않는다', async () => {
    const emma = await login(EMMA);
    const liam = await login(LIAM);
    await saveActivity(emma.id, liam.id);

    const results = await Promise.all([
      send(DELETE, emma.cookie),
      send(DELETE, emma.cookie),
    ]);

    const codes = results.map(
      ({ body }) => body.errors?.[0].extensions.code ?? body.data,
    );
    expect(codes).toHaveLength(2);
    expect(codes).toContainEqual({ deleteMyAccount: true });
    expect(codes).toContain('UNAUTHENTICATED');
    expect(await User.all()).toMatchObject([{ id: liam.id }]);
  });

  test('지우는 도중에 실패하면 모두 그대로 남고 로그인도 유지된다', async () => {
    const emma = await login(EMMA);
    const liam = await login(LIAM);
    await saveActivity(emma.id, liam.id);
    const before = await savedRows();
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});

    // 좋아요를 잠가 탈퇴를 도중에 멈추게 한 뒤, 기다리는 요청을 DB에서 취소한다.
    const canceled = await db.transaction(async (tx) => {
      await tx.query(
        db.raw.sql`SELECT "id" FROM "ItemLike" FOR UPDATE`
          .returnsRow({ id: 'pg/int4@1' })
          .build(),
      );
      // then을 불러야 요청이 나간다.
      const waiting = send(DELETE, emma.cookie).then((res) => res);
      await vi.waitFor(
        async () => {
          const rows = await tx.query(
            db.raw
              .sql`SELECT count(*)::int4 AS count FROM (SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock') AS canceled`
              .returnsRow({ count: 'pg/int4@1' })
              .build(),
          );
          expect(rows[0].count).toBe(1);
        },
        { timeout: 3000 },
      );
      return { waiting };
    });

    const res = await canceled.waiting;
    log.mockRestore();
    expect(res.body.data).toBeNull();
    expect(res.body.errors[0].extensions).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
    });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(await savedRows()).toEqual(before);
    expect(await me(emma.cookie)).toEqual({ name: 'Emma' });
  });
});
