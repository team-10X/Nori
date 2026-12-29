import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { fakeGoogle, googleToken } from '../integration/fake-google.js';
import { db, resetDb } from '../integration/test-db.js';

const ITEM_ID = 1;

describe('로그인부터 댓글까지', () => {
  let app: INestApplication;
  fakeGoogle();

  beforeAll(async () => {
    await resetDb();
    await db.orm.public.Place.create({
      id: ITEM_ID,
      type: 'ATTRACTION',
      nameKo: '경복궁',
      sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
      sourceHash: 'a1b2',
    });
    await db.orm.public.PlaceTranslation.create({
      placeId: ITEM_ID,
      language: 'en',
      name: 'Gyeongbokgung Palace',
      sourceHash: 'a1b2',
    });
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await resetDb();
    await app.close();
    await db.close();
  });

  // 브라우저처럼 로그인할 때 받은 쿠키를 다음 요청에 보낸다.
  function openBrowser() {
    const agent = request.agent(app.getHttpServer());
    const send = async (
      query: string,
      variables: Record<string, unknown> = {},
    ) => (await agent.post('/api/graphql').send({ query, variables })).body;

    return {
      login: (sub: string, name: string) =>
        send('mutation ($t: String!) { login(idToken: $t) { name } }', {
          t: googleToken({ sub, given_name: name }),
        }),
      logout: () => send('mutation { logout }'),
      write: (rating: number, content: string) =>
        send(
          `mutation ($rating: Int!, $content: String!) {
            createComment(itemId: ${ITEM_ID}, rating: $rating, content: $content) { id }
          }`,
          { rating, content },
        ),
      edit: (id: number, rating: number, content: string) =>
        send(
          `mutation ($id: Int!, $rating: Int!, $content: String!) {
            updateComment(id: $id, rating: $rating, content: $content) { id }
          }`,
          { id, rating, content },
        ),
      remove: (id: number) =>
        send('mutation ($id: Int!) { deleteComment(id: $id) }', { id }),
      // 상세 페이지를 열 때 보이는 것
      async open() {
        const { data } = await send(`{
          item(id: ${ITEM_ID}) { averageRating commentCount }
          myComment(itemId: ${ITEM_ID}) { authorName rating content isEdited }
          comments(itemId: ${ITEM_ID}) { comments { authorName content } }
        }`);
        return {
          ...data.item,
          mine: data.myComment,
          others: data.comments.comments,
        };
      },
    };
  }

  const codeOf = ({
    errors,
  }: {
    errors?: { extensions: { code: string } }[];
  }) => errors?.[0].extensions.code;

  test('로그인해서 쓰고, 고치고, 지운 것이 평균과 목록에 바로 반영된다', async () => {
    const emma = openBrowser();
    const liam = openBrowser();
    const visitor = openBrowser();

    // 로그인하기 전에는 쓸 수 없다.
    expect(codeOf(await emma.write(5, 'Hello'))).toBe('UNAUTHENTICATED');
    await emma.login('google-emma', 'Emma');
    await liam.login('google-liam', 'Liam');

    const { id } = (await emma.write(5, 'Beautiful')).data.createComment;
    expect(await emma.open()).toEqual({
      averageRating: 5,
      commentCount: 1,
      mine: {
        authorName: 'Emma',
        rating: 5,
        content: 'Beautiful',
        isEdited: false,
      },
      others: [],
    });

    await liam.write(2, 'Crowded');
    expect(await visitor.open()).toEqual({
      averageRating: 3.5,
      commentCount: 2,
      mine: null,
      others: [
        { authorName: 'Liam', content: 'Crowded' },
        { authorName: 'Emma', content: 'Beautiful' },
      ],
    });

    // 한 번 더 쓰거나 다른 회원의 댓글을 건드릴 수 없다.
    expect(codeOf(await emma.write(1, 'Again'))).toBe('CONFLICT');
    expect(codeOf(await liam.edit(id, 1, 'Hacked'))).toBe('FORBIDDEN');
    expect(codeOf(await liam.remove(id))).toBe('FORBIDDEN');

    await emma.edit(id, 4, 'Still beautiful');
    expect(await emma.open()).toEqual({
      averageRating: 3,
      commentCount: 2,
      mine: {
        authorName: 'Emma',
        rating: 4,
        content: 'Still beautiful',
        isEdited: true,
      },
      others: [{ authorName: 'Liam', content: 'Crowded' }],
    });

    await emma.remove(id);
    expect(await emma.open()).toEqual({
      averageRating: 2,
      commentCount: 1,
      mine: null,
      others: [{ authorName: 'Liam', content: 'Crowded' }],
    });
    // 지운 뒤에는 다시 쓸 수 있다.
    expect(codeOf(await emma.write(3, 'Second visit'))).toBeUndefined();

    // 로그아웃하면 자신의 댓글도 고칠 수 없다.
    await liam.logout();
    expect(codeOf(await liam.write(5, 'Hi'))).toBe('UNAUTHENTICATED');
    expect((await liam.open()).mine).toBeNull();
  });
});
