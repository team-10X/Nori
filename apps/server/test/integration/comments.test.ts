import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { SessionService } from '#src/auth/session.service.js';
import { CommentsService } from '#src/comments/comments.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, Comment } = db.orm.public;

const ATTRACTION = 1;
const UPCOMING = 2;
const ONGOING = 3;
const ENDED = 4;
const RESTAURANT = 5;
const HIDDEN = 6;
const UNTRANSLATED = 7;
const MISSING = 99;

const FIELDS =
  'id authorName rating content createdAt updatedAt isEdited likeCount isLiked' as const;
const CREATE = `mutation ($itemId: Int!, $rating: Int!, $content: String!) {
  createComment(itemId: $itemId, rating: $rating, content: $content) { ${FIELDS} }
}`;
const UPDATE = `mutation ($id: Int!, $rating: Int!, $content: String!) {
  updateComment(id: $id, rating: $rating, content: $content) { ${FIELDS} }
}`;
const DELETE = 'mutation ($id: Int!) { deleteComment(id: $id) }';
const LIST = `query ($itemId: Int!, $after: String) {
  comments(itemId: $itemId, after: $after) {
    comments { ${FIELDS} }
    nextCursor
  }
}`;
const MINE = `query ($itemId: Int!) { myComment(itemId: $itemId) { ${FIELDS} } }`;

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };

async function savePlace(values: PlaceInput) {
  await Place.create({
    type: 'ATTRACTION',
    nameKo: `장소 ${values.id}`,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  if (values.id === UNTRANSLATED) return;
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

describe('댓글', () => {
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
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  async function send(
    query: string,
    variables: Record<string, unknown>,
    member?: Member,
  ) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (member) req.set('Cookie', `nori_session=${member.token}`);
    return (await req.send({ query, variables })).body;
  }

  async function expectError(
    code: string,
    query: string,
    variables: Record<string, unknown>,
    member?: Member,
  ) {
    const { errors } = await send(query, variables, member);
    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe(code);
    return errors[0].extensions;
  }

  const input = { itemId: ATTRACTION, rating: 4, content: 'Lovely place' };

  async function write(member: Member, values: Partial<typeof input> = {}) {
    const { data } = await send(CREATE, { ...input, ...values }, member);
    return data.createComment;
  }

  describe('쓰기', () => {
    test('관광지에 쓴 댓글을 저장하고 돌려준다', async () => {
      const comment = await write(emma, { content: '  Lovely\nplace  ' });

      const [saved] = await Comment.all();
      expect(saved).toMatchObject({
        userId: emma.id,
        placeId: ATTRACTION,
        rating: 4,
        content: 'Lovely\nplace',
        editedAt: null,
      });
      const createdAt = saved.createdAt.toISOString();
      expect(comment).toEqual({
        id: saved.id,
        authorName: 'Emma',
        rating: 4,
        content: 'Lovely\nplace',
        createdAt,
        updatedAt: createdAt,
        isEdited: false,
        likeCount: 0,
        isLiked: false,
      });
    });

    test('비회원은 UNAUTHENTICATED다', async () => {
      await expectError('UNAUTHENTICATED', CREATE, input);
      expect(await Comment.all()).toEqual([]);
    });

    test.each([
      ['별점 0', { rating: 0 }, 'rating'],
      ['별점 6', { rating: 6 }, 'rating'],
      ['빈 내용', { content: '' }, 'content'],
      ['공백뿐인 내용', { content: ' \n ' }, 'content'],
      ['1,001자', { content: 'a'.repeat(1001) }, 'content'],
      ['저장할 수 없는 문자', { content: 'a\0b' }, 'content'],
    ])('%s은 BAD_USER_INPUT이다', async (_name, values, field) => {
      const { details } = await expectError(
        'BAD_USER_INPUT',
        CREATE,
        { ...input, ...values },
        emma,
      );
      expect(Object.keys(details)).toEqual([field]);
      expect(await Comment.all()).toEqual([]);
    });

    // 자료형이 맞지 않으면 우리 코드보다 먼저 GraphQL이 거절한다.
    test.each([
      ['별점 4.5', { rating: 4.5 }],
      ['별점이 없음', { rating: undefined }],
      ['내용이 없음', { content: undefined }],
    ])('%s도 BAD_USER_INPUT이다', async (_name, values) => {
      await expectError(
        'BAD_USER_INPUT',
        CREATE,
        { ...input, ...values },
        emma,
      );
      expect(await Comment.all()).toEqual([]);
    });

    test('앞뒤 공백을 빼고 1,000자까지 저장한다', async () => {
      const content = 'a'.repeat(1000);
      expect(await write(emma, { content: ` ${content} ` })).toMatchObject({
        content,
      });
    });

    test.each([
      ['없는 아이템', MISSING],
      ['아이템이 아닌 음식점', RESTAURANT],
      ['숨김 처리된 아이템', HIDDEN],
      ['번역이 끝나지 않은 아이템', UNTRANSLATED],
    ])('%s은 NOT_FOUND다', async (_name, itemId) => {
      await savePlace({ id: RESTAURANT, type: 'RESTAURANT' });
      await savePlace({ id: HIDDEN, isHidden: true });
      await savePlace({ id: UNTRANSLATED });
      await expectError('NOT_FOUND', CREATE, { ...input, itemId }, emma);
      expect(await Comment.all()).toEqual([]);
    });

    test('시작하지 않은 축제에는 쓸 수 없고, 진행 중이거나 끝난 축제에는 쓴다', async () => {
      const save = (id: number, startDate: string, endDate: string) =>
        savePlace({ id, type: 'FESTIVAL', startDate, endDate });
      await save(UPCOMING, '2999-01-01', '2999-01-02');
      await save(ONGOING, '2000-01-01', '2999-01-02');
      await save(ENDED, '2000-01-01', '2000-01-02');

      await expectError(
        'BAD_USER_INPUT',
        CREATE,
        { ...input, itemId: UPCOMING },
        emma,
      );
      await write(emma, { itemId: ONGOING });
      await write(emma, { itemId: ENDED });

      const saved = await Comment.all();
      expect(saved.map(({ placeId }) => placeId).toSorted()).toEqual([
        ONGOING,
        ENDED,
      ]);
    });

    test('축제가 시작하는 날부터 쓸 수 있다', async () => {
      const service = app.get(CommentsService);
      const args = { ...input, itemId: UPCOMING };
      await savePlace({
        id: UPCOMING,
        type: 'FESTIVAL',
        startDate: '2027-01-02',
        endDate: '2027-01-03',
      });
      await expect(
        service.create(emma.id, args, '2027-01-01'),
      ).rejects.toMatchObject({ code: 'BAD_USER_INPUT' });
      await service.create(emma.id, args, '2027-01-02');
      expect(await Comment.all()).toHaveLength(1);
    });

    test('같은 아이템에 한 번 더 쓰면 CONFLICT이고 처음 댓글이 남는다', async () => {
      await write(emma);
      await expectError('CONFLICT', CREATE, { ...input, rating: 1 }, emma);
      expect(await Comment.all()).toMatchObject([{ rating: 4 }]);
    });

    test('동시에 두 번 보내도 하나만 저장한다', async () => {
      const results = await Promise.all([
        send(CREATE, input, emma),
        send(CREATE, input, emma),
      ]);
      const codes = results.map(({ errors }) => errors?.[0].extensions.code);
      expect(codes.toSorted()).toEqual(['CONFLICT', undefined]);
      expect(await Comment.all()).toHaveLength(1);
    });

    test('다른 회원은 같은 아이템에 쓸 수 있다', async () => {
      await write(emma);
      await write(liam);
      expect(await Comment.all()).toHaveLength(2);
    });
  });

  describe('고치기', () => {
    const change = { rating: 2, content: ' Too crowded ' };

    test('별점과 내용을 바꾸고 고쳤다고 표시한다', async () => {
      const before = await write(emma);
      const { data } = await send(UPDATE, { id: before.id, ...change }, emma);

      const [saved] = await Comment.all();
      expect(saved.editedAt).not.toBeNull();
      expect(data.updateComment).toEqual({
        ...before,
        rating: 2,
        content: 'Too crowded',
        updatedAt: saved.editedAt!.toISOString(),
        isEdited: true,
      });
    });

    test.each<[string, () => Member | undefined]>([
      ['UNAUTHENTICATED', () => undefined],
      ['FORBIDDEN', () => liam],
    ])('쓴 회원이 아니면 %s이고 바뀌지 않는다', async (code, member) => {
      const { id } = await write(emma);
      await expectError(code, UPDATE, { id, ...change }, member());
      expect(await Comment.all()).toMatchObject([
        { rating: 4, content: 'Lovely place', editedAt: null },
      ]);
    });

    test('잘못된 값은 BAD_USER_INPUT이고 바뀌지 않는다', async () => {
      const { id } = await write(emma);
      const { details } = await expectError(
        'BAD_USER_INPUT',
        UPDATE,
        { id, rating: 6, content: ' ' },
        emma,
      );
      expect(Object.keys(details).toSorted()).toEqual(['content', 'rating']);
      expect(await Comment.all()).toMatchObject([{ rating: 4 }]);
    });

    test('없는 댓글은 NOT_FOUND다', async () => {
      await expectError('NOT_FOUND', UPDATE, { id: MISSING, ...change }, emma);
    });
  });

  describe('지우기', () => {
    test('지운 댓글의 id를 돌려주고 다시 쓸 수 있다', async () => {
      const { id } = await write(emma);
      expect(await send(DELETE, { id }, emma)).toEqual({
        data: { deleteComment: id },
      });
      expect(await Comment.all()).toEqual([]);

      await write(emma);
      expect(await Comment.all()).toHaveLength(1);
    });

    test.each<[string, () => Member | undefined]>([
      ['UNAUTHENTICATED', () => undefined],
      ['FORBIDDEN', () => liam],
    ])('쓴 회원이 아니면 %s이고 남아 있다', async (code, member) => {
      const { id } = await write(emma);
      await expectError(code, DELETE, { id }, member());
      expect(await Comment.all()).toHaveLength(1);
    });

    test('이미 지운 댓글은 NOT_FOUND다', async () => {
      const { id } = await write(emma);
      await send(DELETE, { id }, emma);
      await expectError('NOT_FOUND', DELETE, { id }, emma);
    });
  });

  // 쓴 순서대로 1번부터 번호를 붙인 댓글을 저장한다.
  async function saveComments(
    count: number,
    createdAt = (index: number) => new Date(Date.UTC(2026, 11, 1, 0, index)),
  ) {
    for (let index = 1; index <= count; index += 1) {
      const { id } = await User.create({
        googleSub: `writer-${index}`,
        name: `Writer ${index}`,
        email: 'writer@example.com',
      });
      await Comment.create({
        userId: id,
        placeId: ATTRACTION,
        rating: 5,
        content: `${index}`,
        createdAt: createdAt(index),
      });
    }
  }

  async function list(after?: string | null, member?: Member) {
    const { data } = await send(LIST, { itemId: ATTRACTION, after }, member);
    const { comments, nextCursor } = data.comments as {
      comments: { content: string }[];
      nextCursor: string | null;
    };
    return { contents: comments.map(({ content }) => content), nextCursor };
  }

  const numbers = (from: number, to: number) =>
    Array.from({ length: from - to + 1 }, (_, index) => `${from - index}`);

  describe('목록', () => {
    test('비회원에게 최신순으로 보여준다', async () => {
      await saveComments(3);
      expect(await list()).toEqual({
        contents: ['3', '2', '1'],
        nextCursor: null,
      });
    });

    test('이름, 별점, 날짜, 고쳤는지를 돌려주고 이메일은 없다', async () => {
      const comment = await write(emma);
      const { data } = await send(LIST, { itemId: ATTRACTION });
      expect(data.comments.comments).toEqual([comment]);
    });

    test('댓글이 없으면 빈 목록이다', async () => {
      expect(await list()).toEqual({ contents: [], nextCursor: null });
    });

    test('10개씩 겹치거나 빠지지 않게 잇는다', async () => {
      await saveComments(25);
      const first = await list();
      const second = await list(first.nextCursor);
      const third = await list(second.nextCursor);

      expect(first.contents).toEqual(numbers(25, 16));
      expect(second.contents).toEqual(numbers(15, 6));
      expect(third).toEqual({ contents: numbers(5, 1), nextCursor: null });
    });

    test('딱 10개면 다음이 없다', async () => {
      await saveComments(10);
      const { contents, nextCursor } = await list();
      expect(contents).toHaveLength(10);
      expect(nextCursor).toBeNull();
    });

    test('같은 때에 쓴 댓글도 겹치거나 빠지지 않는다', async () => {
      await saveComments(12, () => new Date('2026-12-01T00:00:00Z'));
      const first = await list();
      const second = await list(first.nextCursor);
      expect([...first.contents, ...second.contents]).toEqual(numbers(12, 1));
    });

    test('보는 사이 새 댓글이 생기거나 지워져도 그대로 이어진다', async () => {
      await saveComments(15);
      const { nextCursor } = await list();
      await write(emma, { content: 'new' });
      // 이어서 볼 위치로 쓰는, 마지막으로 본 댓글을 지운다.
      await Comment.where({ content: '6' }).delete();

      expect(await list(nextCursor)).toEqual({
        contents: numbers(5, 1),
        nextCursor: null,
      });
    });

    test('로그인한 회원 자신의 댓글만 뺀다', async () => {
      await saveComments(11);
      await write(emma, { content: 'mine' });

      const first = await list(null, emma);
      const second = await list(first.nextCursor, emma);
      expect([...first.contents, ...second.contents]).toEqual(numbers(11, 1));
      expect((await list(null, liam)).contents[0]).toBe('mine');
      expect((await list()).contents[0]).toBe('mine');
    });

    test('고쳐도 순서가 바뀌지 않는다', async () => {
      const { id } = await write(emma, { content: 'first' });
      await write(liam, { content: 'second' });
      await send(UPDATE, { id, rating: 1, content: 'edited' }, emma);
      expect((await list()).contents).toEqual(['second', 'edited']);
    });

    test.each([
      '',
      'abc',
      '1',
      '1-2-3',
      '-1-1',
      '1-9999999999',
      '99999999999999-1',
    ])('잘못된 위치 "%s"는 BAD_USER_INPUT이다', async (after) => {
      const { details } = await expectError('BAD_USER_INPUT', LIST, {
        itemId: ATTRACTION,
        after,
      });
      expect(Object.keys(details)).toEqual(['after']);
    });

    test('없는 아이템은 NOT_FOUND다', async () => {
      await expectError('NOT_FOUND', LIST, { itemId: MISSING });
    });
  });

  describe('자신의 댓글', () => {
    const item = { itemId: ATTRACTION };

    test('자신이 쓴 것을 돌려준다', async () => {
      const comment = await write(emma);
      await write(liam);
      expect(await send(MINE, item, emma)).toEqual({
        data: { myComment: comment },
      });
    });

    test.each<[string, () => Member | undefined]>([
      ['비회원', () => undefined],
      ['아직 쓰지 않은 회원', () => liam],
    ])('%s이면 null이다', async (_name, member) => {
      await write(emma);
      expect(await send(MINE, item, member())).toEqual({
        data: { myComment: null },
      });
    });

    test('없는 아이템은 비회원에게도 NOT_FOUND다', async () => {
      await expectError('NOT_FOUND', MINE, { itemId: MISSING });
      await expectError('NOT_FOUND', MINE, { itemId: MISSING }, emma);
    });
  });

  describe('평균 별점과 댓글 수', () => {
    const SUMMARY = `{
      item(id: ${ATTRACTION}) { averageRating commentCount }
      attractions { items { id averageRating commentCount } }
    }`;

    test('댓글이 없으면 평균은 null이고 0개다', async () => {
      const { data } = await send(SUMMARY, {});
      const empty = { averageRating: null, commentCount: 0 };
      expect(data.item).toEqual(empty);
      expect(data.attractions.items).toEqual([{ id: ATTRACTION, ...empty }]);
    });

    test('상세와 목록에 아이템마다 따로 계산해 보여준다', async () => {
      const other = 8;
      await savePlace({ id: other });
      await write(emma, { rating: 5 });
      await write(liam, { rating: 4 });
      await write(emma, { itemId: other, rating: 1 });

      const { data } = await send(SUMMARY, {}, emma);
      const summary = { averageRating: 4.5, commentCount: 2 };
      expect(data.item).toEqual(summary);
      expect(data.attractions.items).toEqual([
        { id: ATTRACTION, ...summary },
        { id: other, averageRating: 1, commentCount: 1 },
      ]);
    });
  });
});
