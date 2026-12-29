import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { SessionService } from '#src/auth/session.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, Comment } = db.orm.public;

const LONG = 'A long enough review of the place';

type Member = { id: number; cookie: string };

async function savePlace(
  id: number,
  { isTranslated = true, isHidden = false, isFestival = false } = {},
) {
  await Place.create({
    id,
    type: isFestival ? 'FESTIVAL' : 'ATTRACTION',
    nameKo: `장소 ${id}`,
    isHidden,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
  });
  if (isTranslated) {
    await PlaceTranslation.create({
      placeId: id,
      language: 'en',
      name: `Place ${id}`,
      sourceHash: 'a1b2',
    });
  }
}

async function saveMember(name: string): Promise<Member> {
  const { id } = await User.create({
    googleSub: `google-${name}`,
    name,
    email: `${name}@example.com`,
  });
  const { token } = await new SessionService().create(id);
  return { id, cookie: `nori_session=${token}` };
}

describe('아이템과 함께 보는 댓글', () => {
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
    emma = await saveMember('Emma');
    liam = await saveMember('Liam');
  });
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  async function send(query: string, member?: Member) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (member) req.set('Cookie', member.cookie);
    return (await req.send({ query })).body;
  }

  // 나중에 저장한 댓글일수록 최근에 쓴 것이 되게 한다.
  let minute = 0;
  const write = (member: Member, placeId: number, content: string) =>
    Comment.create({
      userId: member.id,
      placeId,
      rating: 4,
      content,
      createdAt: new Date(Date.UTC(2026, 11, 1, 0, minute++)),
    });

  describe('최근 댓글', () => {
    const recent = async (args = '', member?: Member) => {
      const { data, errors } = await send(
        `{ recentComments${args} { content item { id } } }`,
        member,
      );
      expect(errors).toBeUndefined();
      return data.recentComments.map(
        ({ content, item }: { content: string; item: { id: number } }) => [
          item.id,
          content,
        ],
      );
    };

    test('비회원에게 작성자, 별점, 글과 아이템을 돌려준다', async () => {
      await savePlace(1, { isFestival: true });
      const { createdAt } = await write(emma, 1, LONG);
      const query = (language: string) =>
        `{ recentComments(language: ${language}) { authorName rating content createdAt isLiked item { id type name nameKo } } }`;
      const comment = {
        authorName: 'Emma',
        rating: 4,
        content: LONG,
        createdAt: createdAt.toISOString(),
        isLiked: false,
      };
      const item = { id: 1, type: 'FESTIVAL', nameKo: '장소 1' };

      expect(await send(query('EN'))).toEqual({
        data: {
          recentComments: [{ ...comment, item: { ...item, name: 'Place 1' } }],
        },
      });
      expect(await send(query('KO'))).toEqual({
        data: {
          recentComments: [{ ...comment, item: { ...item, name: '장소 1' } }],
        },
      });
    });

    test('최신순으로, 짧은 글과 같은 내용, 같은 아이템을 빼고 보여준다', async () => {
      for (const id of [1, 2, 3, 4]) await savePlace(id);
      await write(emma, 1, `${LONG} 1`);
      await write(emma, 2, `${LONG} 2`);
      await write(liam, 2, `${LONG} 2-1`);
      await write(emma, 3, `${LONG} 3`);
      await write(liam, 4, `${LONG} 3`);
      await write(emma, 4, 'Too short');

      const expected = [
        [4, `${LONG} 3`],
        [2, `${LONG} 2-1`],
        [1, `${LONG} 1`],
      ];
      expect(await recent()).toEqual(expected);
      expect(await recent('(limit: 2)')).toEqual(expected.slice(0, 2));
      // 자신의 댓글도 뺄 까닭이 없다.
      expect(await recent('', liam)).toEqual(expected);
    });

    test('고른 언어에서 볼 수 있는 아이템의 댓글만 나온다', async () => {
      await savePlace(1);
      await savePlace(2, { isTranslated: false });
      await savePlace(3, { isHidden: true });
      for (const id of [1, 2, 3]) await write(emma, id, `${LONG} ${id}`);

      expect(await recent()).toEqual([[1, `${LONG} 1`]]);
      expect(await recent('(language: KO)')).toEqual([
        [2, `${LONG} 2`],
        [1, `${LONG} 1`],
      ]);
    });

    test('넣지 않으면 8개까지 나온다', async () => {
      for (let id = 1; id <= 9; id += 1) {
        await savePlace(id);
        await write(emma, id, `${LONG} ${id}`);
      }
      expect(await recent()).toHaveLength(8);
      expect(await recent('(limit: 12)')).toHaveLength(9);
    });

    test.each([0, 13])('개수가 %i이면 BAD_USER_INPUT이다', async (limit) => {
      const { errors } = await send(
        `{ recentComments(limit: ${limit}) { id } }`,
      );
      expect(errors[0].extensions).toEqual({
        code: 'BAD_USER_INPUT',
        details: { limit: [expect.any(String)] },
      });
    });
  });

  describe('내 댓글', () => {
    async function mine(args = '', member = emma) {
      const { data, errors } = await send(
        `{ myComments${args} { totalCount nextCursor comments { content item { id type name nameKo } } } }`,
        member,
      );
      expect(errors).toBeUndefined();
      return data.myComments;
    }

    test('비회원은 UNAUTHENTICATED다', async () => {
      const { data, errors } = await send('{ myComments { totalCount } }');
      expect(data).toBeNull();
      expect(errors[0].extensions).toEqual({ code: 'UNAUTHENTICATED' });
    });

    test('자신의 댓글만 최신순으로 아이템과 함께 보여준다', async () => {
      await savePlace(1);
      await savePlace(2, { isFestival: true });
      await write(emma, 1, 'first');
      await write(liam, 1, 'other');
      await write(emma, 2, 'second');

      expect(await mine()).toEqual({
        totalCount: 2,
        nextCursor: null,
        comments: [
          {
            content: 'second',
            item: {
              id: 2,
              type: 'FESTIVAL',
              name: 'Place 2',
              nameKo: '장소 2',
            },
          },
          {
            content: 'first',
            item: {
              id: 1,
              type: 'ATTRACTION',
              name: 'Place 1',
              nameKo: '장소 1',
            },
          },
        ],
      });
    });

    test('10개씩 겹치거나 빠지지 않게 잇고, 총 개수는 늘 같다', async () => {
      for (let id = 1; id <= 12; id += 1) {
        await savePlace(id);
        await write(emma, id, `${id}`);
      }
      const first = await mine();
      const second = await mine(`(after: "${first.nextCursor}")`);
      expect(first.comments).toHaveLength(10);
      expect(
        [...first.comments, ...second.comments].map(({ item }) => item.id),
      ).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
      expect(second.nextCursor).toBeNull();
      expect([first.totalCount, second.totalCount]).toEqual([12, 12]);
    });

    test('번역 전인 아이템의 댓글은 한국어에서만, 숨긴 아이템의 댓글은 어디에도 없다', async () => {
      await savePlace(1);
      await savePlace(2, { isTranslated: false });
      await savePlace(3, { isHidden: true });
      for (const id of [1, 2, 3]) await write(emma, id, `${id}`);

      expect(await mine()).toMatchObject({
        totalCount: 1,
        comments: [{ content: '1' }],
      });
      expect(await mine('(language: KO)')).toMatchObject({
        totalCount: 2,
        comments: [
          { content: '2', item: { name: '장소 2' } },
          { content: '1' },
        ],
      });
    });

    test('댓글이 없으면 빈 목록이다', async () => {
      expect(await mine()).toEqual({
        totalCount: 0,
        nextCursor: null,
        comments: [],
      });
    });

    test('잘못된 위치는 BAD_USER_INPUT이다', async () => {
      const { errors } = await send(
        '{ myComments(after: "abc") { totalCount } }',
        emma,
      );
      expect(errors[0].extensions).toEqual({
        code: 'BAD_USER_INPUT',
        details: { after: [expect.any(String)] },
      });
    });
  });
});
