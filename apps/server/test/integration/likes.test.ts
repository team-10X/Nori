import { createRequire, findPackageJSON } from 'node:module';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { SessionService } from '#src/auth/session.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, Comment, ItemLike, CommentLike } =
  db.orm.public;

const ATTRACTION = 1;
const OTHER = 2;
const FESTIVAL = 3;

const LIKES = 'likeCount isLiked' as const;
const NOT_LIKED = { likeCount: 0, isLiked: false };

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };

async function savePlace(values: PlaceInput, { isTranslated = true } = {}) {
  await Place.create({
    type: 'ATTRACTION',
    nameKo: `장소 ${values.id}`,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  if (!isTranslated) return;
  await PlaceTranslation.create({
    placeId: values.id,
    language: 'en',
    name: `Place ${values.id}`,
    sourceHash: 'a1b2',
  });
}

type Member = { id: number; token: string };

async function saveMember(name: string): Promise<Member> {
  const { id } = await User.create({
    googleSub: `google-${name}`,
    name,
    email: `${name}@example.com`,
  });
  const { token } = await new SessionService().create(id);
  return { id, token };
}

async function saveComment(userId: number, placeId = ATTRACTION) {
  const { id } = await Comment.create({
    userId,
    placeId,
    rating: 5,
    content: 'Great!',
  });
  return id;
}

// Prisma가 쓰는 pg에서 DB로 보낸 쿼리를 센다.
function countQueries() {
  const prisma = findPackageJSON(
    '@prisma/orm-postgres',
    import.meta.resolve('@nori/database'),
  );
  if (!prisma) throw new Error('@prisma/orm-postgres를 찾지 못했다.');
  const { Client } = createRequire(prisma)('pg') as {
    Client: { prototype: { query: (...args: unknown[]) => unknown } };
  };
  return vi.spyOn(Client.prototype, 'query');
}

describe('좋아요', () => {
  let app: INestApplication;
  let emma: Member;
  let liam: Member;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  beforeEach(async () => {
    await resetDb();
    await savePlace({ id: ATTRACTION });
    emma = await saveMember('Emma');
    liam = await saveMember('Liam');
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  async function send(
    query: string,
    variables: Record<string, unknown> = {},
    member?: Member,
  ) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (member) req.set('Cookie', `nori_session=${member.token}`);
    return (await req.send({ query, variables })).body;
  }

  describe('좋아요 수와 내가 눌렀는지', () => {
    const LISTS = `{
      item(id: ${ATTRACTION}) { ${LIKES} }
      attractions(sort: NAME) { items { id ${LIKES} } }
      festivals { items { id ${LIKES} } }
      comments(itemId: ${ATTRACTION}) { comments { id ${LIKES} } }
    }`;

    test.each<[string, () => Member | undefined, boolean]>([
      ['비회원', () => undefined, false],
      ['누른 회원', () => emma, true],
      ['누르지 않은 회원', () => liam, false],
    ])(
      '%s에게 아이템과 댓글마다 따로 돌려준다',
      async (_name, member, isLiked) => {
        await savePlace({ id: OTHER });
        await savePlace({
          id: FESTIVAL,
          type: 'FESTIVAL',
          startDate: '2000-01-01',
          endDate: '2999-01-01',
        });
        const noah = await saveMember('Noah');
        const olivia = await saveMember('Olivia');
        const first = await saveComment(noah.id);
        const second = await saveComment(olivia.id);
        for (const { id: userId } of [emma, noah]) {
          await ItemLike.create({ userId, placeId: ATTRACTION });
        }
        await ItemLike.create({ userId: emma.id, placeId: FESTIVAL });
        for (const { id: userId } of [emma, olivia]) {
          await CommentLike.create({ userId, commentId: first });
        }

        const { data } = await send(LISTS, {}, member());

        expect(data.item).toEqual({ likeCount: 2, isLiked });
        expect(data.attractions.items).toEqual([
          { id: ATTRACTION, likeCount: 2, isLiked },
          { id: OTHER, ...NOT_LIKED },
        ]);
        expect(data.festivals.items).toEqual([
          { id: FESTIVAL, likeCount: 1, isLiked },
        ]);
        expect(data.comments.comments).toEqual([
          { id: second, ...NOT_LIKED },
          { id: first, likeCount: 2, isLiked },
        ]);
      },
    );

    test('자신의 댓글을 보거나 고쳐도 받은 좋아요 수가 나온다', async () => {
      const commentId = await saveComment(emma.id);
      await CommentLike.create({ userId: liam.id, commentId });
      const likes = { likeCount: 1, isLiked: false };

      const mine = await send(
        `{ myComment(itemId: ${ATTRACTION}) { ${LIKES} } }`,
        {},
        emma,
      );
      expect(mine.data.myComment).toEqual(likes);
      const updated = await send(
        `mutation { updateComment(id: ${commentId}, rating: 1, content: "a") { ${LIKES} } }`,
        {},
        emma,
      );
      expect(updated.data.updateComment).toEqual(likes);
    });

    test('아이템과 댓글이 많아져도 쿼리 수가 늘지 않는다', async () => {
      const writer = await saveMember('Writer 0');
      await saveComment(writer.id);
      const queries = countQueries();
      await send(LISTS, {}, emma);
      const countForOne = queries.mock.calls.length;
      expect(countForOne).toBeGreaterThan(0);

      for (let index = 1; index < 10; index += 1) {
        await savePlace({ id: 100 + index });
        const { id } = await saveMember(`Writer ${index}`);
        await saveComment(id);
      }
      queries.mockClear();
      const { data } = await send(LISTS, {}, emma);

      expect(data.attractions.items).toHaveLength(10);
      expect(data.comments.comments).toHaveLength(10);
      expect(queries.mock.calls.length).toBe(countForOne);
    });
  });

  const SET_ITEM = `mutation ($id: Int!, $liked: Boolean!) {
    result: setItemLike(itemId: $id, liked: $liked) { ${LIKES} }
  }`;
  const SET_COMMENT = `mutation ($id: Int!, $liked: Boolean!) {
    result: setCommentLike(commentId: $id, liked: $liked) { ${LIKES} }
  }`;

  async function expectError(
    code: string,
    mutation: string,
    variables: { id: number; liked: boolean },
    member?: Member,
  ) {
    const { errors } = await send(mutation, variables, member);
    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe(code);
  }

  describe.each([
    {
      name: '아이템',
      mutation: SET_ITEM,
      findId: async () => ATTRACTION,
      saved: () => ItemLike.all(),
    },
    {
      name: '다른 회원의 댓글',
      mutation: SET_COMMENT,
      findId: async () => saveComment((await saveMember('Noah')).id),
      saved: () => CommentLike.all(),
    },
  ])('$name에 누르기', ({ mutation, findId, saved }) => {
    let id: number;
    beforeEach(async () => {
      id = await findId();
    });

    const set = async (liked: boolean, member: Member) =>
      (await send(mutation, { id, liked }, member)).data.result;

    test('누르면 1 늘고 취소하면 1 줄어든다', async () => {
      expect(await set(true, liam)).toEqual({ likeCount: 1, isLiked: true });
      expect(await set(true, emma)).toEqual({ likeCount: 2, isLiked: true });
      expect(await set(false, emma)).toEqual({ likeCount: 1, isLiked: false });
      expect(await saved()).toMatchObject([{ userId: liam.id }]);
    });

    test('같은 값을 두 번 보내도 결과가 같고 처음 누른 때가 남는다', async () => {
      await set(true, emma);
      const first = await saved();
      expect(await set(true, emma)).toEqual({ likeCount: 1, isLiked: true });
      expect(await saved()).toEqual(first);

      await set(false, emma);
      expect(await set(false, emma)).toEqual(NOT_LIKED);
      expect(await saved()).toEqual([]);
    });

    test('같은 요청을 동시에 보내도 에러 없이 하나만 저장한다', async () => {
      const results = await Promise.all(
        Array.from({ length: 5 }, () => set(true, emma)),
      );
      expect(results).toEqual(
        results.map(() => ({ likeCount: 1, isLiked: true })),
      );
      expect(await saved()).toHaveLength(1);
    });

    test('비회원은 UNAUTHENTICATED이고 바뀌지 않는다', async () => {
      await set(true, emma);
      await expectError('UNAUTHENTICATED', mutation, { id, liked: true });
      await expectError('UNAUTHENTICATED', mutation, { id, liked: false });
      expect(await saved()).toHaveLength(1);
    });

    test.each([true, false])(
      '없는 대상에 %s를 보내면 NOT_FOUND다',
      async (liked) => {
        await expectError('NOT_FOUND', mutation, { id: 999_999, liked }, emma);
      },
    );
  });

  describe('아이템', () => {
    test('시작하지 않은 축제에도 저장한다', async () => {
      await savePlace({
        id: FESTIVAL,
        type: 'FESTIVAL',
        startDate: '2999-01-01',
        endDate: '2999-01-02',
      });
      const { data } = await send(
        SET_ITEM,
        { id: FESTIVAL, liked: true },
        emma,
      );
      expect(data.result).toEqual({ likeCount: 1, isLiked: true });
      expect(await ItemLike.all()).toMatchObject([
        { userId: emma.id, placeId: FESTIVAL },
      ]);
    });

    test.each<[string, Partial<PlaceInput>, boolean]>([
      ['아이템이 아닌 음식점', { type: 'RESTAURANT' }, true],
      ['숨김 처리된 아이템', { isHidden: true }, true],
      ['번역이 끝나지 않은 아이템', {}, false],
    ])('%s은 NOT_FOUND다', async (_name, values, isTranslated) => {
      await savePlace({ id: OTHER, ...values }, { isTranslated });
      await expectError(
        'NOT_FOUND',
        SET_ITEM,
        { id: OTHER, liked: true },
        emma,
      );
      expect(await ItemLike.all()).toEqual([]);
    });
  });

  describe('댓글', () => {
    test.each([true, false])(
      '자신의 댓글에 %s를 보내면 FORBIDDEN이고 바뀌지 않는다',
      async (liked) => {
        const id = await saveComment(emma.id);
        await CommentLike.create({ userId: liam.id, commentId: id });
        await expectError('FORBIDDEN', SET_COMMENT, { id, liked }, emma);
        expect(await CommentLike.all()).toMatchObject([{ userId: liam.id }]);
      },
    );

    test('확인한 뒤 저장하기 전에 댓글이 지워지면 NOT_FOUND다', async () => {
      const id = await saveComment(liam.id);
      const like = await db.transaction(async (tx) => {
        await tx.orm.public.Comment.where({ id }).delete();
        // 아직 끝나지 않은 삭제는 보이지 않으므로, 확인을 지나 저장에서 기다린다.
        const waiting = send(SET_COMMENT, { id, liked: true }, emma);
        await vi.waitFor(
          async () => {
            const [row] = await db.query(
              db.raw
                .sql`SELECT count(*)::int4 AS count FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`
                .returnsRow({ count: 'pg/int4@1' })
                .build(),
            );
            expect(row.count).toBe(1);
          },
          { timeout: 3000 },
        );
        return { waiting };
      });

      const { errors } = await like.waiting;
      expect(errors[0].extensions.code).toBe('NOT_FOUND');
      expect(await CommentLike.all()).toEqual([]);
    });
  });
});
