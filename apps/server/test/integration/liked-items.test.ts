import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { SessionService } from '#src/auth/session.service.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceTranslation, User, ItemLike } = db.orm.public;

type PlaceInput = Partial<Parameters<typeof Place.create>[0]> & { id: number };
type Member = { id: number; token: string };

async function savePlace(values: PlaceInput) {
  await Place.create({
    type: 'ATTRACTION',
    nameKo: `장소 ${values.id}`,
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'a1b2',
    ...values,
  });
  await PlaceTranslation.create({
    placeId: values.id,
    language: 'en',
    name: `Place ${values.id}`,
    sourceHash: 'a1b2',
  });
}

const saveFestival = (id: number, startDate: string, endDate: string) =>
  savePlace({ id, type: 'FESTIVAL', startDate, endDate });

async function saveMember(name: string): Promise<Member> {
  const { id } = await User.create({
    googleSub: `google-${name}`,
    name,
    email: `${name}@example.com`,
  });
  const { token } = await new SessionService().create(id);
  return { id, token };
}

// minute이 클수록 나중에 누른 것이다.
const like = ({ id: userId }: Member, placeId: number, minute: number) =>
  ItemLike.create({
    userId,
    placeId,
    createdAt: new Date(Date.UTC(2026, 11, 25, 0, minute)),
  });

describe('좋아요를 누른 아이템', () => {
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

  async function send(args: string, member?: Member) {
    const req = request(app.getHttpServer()).post('/api/graphql');
    if (member) req.set('Cookie', `nori_session=${member.token}`);
    const query = `{ likedItems(${args}) {
      items { id type status likeCount isLiked } page totalPages totalCount
    } }`;
    return (await req.send({ query })).body;
  }

  async function likedItems(args: string, member = emma) {
    const { items, ...page } = (await send(args, member)).data.likedItems;
    return {
      ...page,
      items,
      ids: items.map(({ id }: { id: number }) => id),
    };
  }

  test('최근에 누른 순으로 보여주고, 누르지 않은 것은 뺀다', async () => {
    for (const id of [1, 2, 3, 4]) await savePlace({ id });
    await like(emma, 2, 1);
    await like(emma, 3, 3);
    await like(emma, 1, 2);

    expect(await likedItems('type: ATTRACTION')).toMatchObject({
      ids: [3, 1, 2],
      page: 1,
      totalPages: 1,
      totalCount: 3,
    });
  });

  test('다른 회원의 좋아요는 목록과 순서에 섞이지 않는다', async () => {
    for (const id of [1, 2, 3]) await savePlace({ id });
    await like(emma, 1, 1);
    await like(emma, 2, 2);
    await like(liam, 1, 3);
    await like(liam, 3, 4);

    const { ids, items, totalCount } = await likedItems('type: ATTRACTION');
    expect(ids).toEqual([2, 1]);
    expect(totalCount).toBe(2);
    expect(items[1]).toMatchObject({ likeCount: 2, isLiked: true });
    expect((await likedItems('type: ATTRACTION', liam)).ids).toEqual([3, 1]);
  });

  test('축제와 관광지를 나누고, 끝난 축제도 보여준다', async () => {
    await savePlace({ id: 1 });
    await saveFestival(2, '2000-01-01', '2000-01-02');
    await saveFestival(3, '2000-01-01', '2999-01-01');
    await saveFestival(4, '2999-01-01', '2999-01-02');
    for (const id of [1, 2, 3, 4]) await like(emma, id, id);

    expect((await likedItems('type: ATTRACTION')).ids).toEqual([1]);
    expect((await likedItems('type: FESTIVAL')).items).toMatchObject([
      { id: 4, type: 'FESTIVAL', status: 'UPCOMING' },
      { id: 3, type: 'FESTIVAL', status: 'ONGOING' },
      { id: 2, type: 'FESTIVAL', status: 'ENDED' },
    ]);
  });

  test('숨김 처리된 아이템은 빼고, 다시 보이면 목록에도 나온다', async () => {
    for (const id of [1, 2]) {
      await savePlace({ id });
      await like(emma, id, id);
    }

    await Place.where({ id: 2 }).update({ isHidden: true });
    expect(await likedItems('type: ATTRACTION')).toMatchObject({
      ids: [1],
      totalCount: 1,
    });

    await Place.where({ id: 2 }).update({ isHidden: false });
    expect((await likedItems('type: ATTRACTION')).ids).toEqual([2, 1]);
  });

  test('24개면 한 페이지이고, 25개면 겹치거나 빠지지 않게 나눈다', async () => {
    for (let id = 1; id <= 24; id += 1) {
      await savePlace({ id });
      // 누른 때가 같아도 페이지마다 순서가 바뀌지 않아야 한다.
      await like(emma, id, 0);
    }
    expect(await likedItems('type: ATTRACTION')).toMatchObject({
      totalPages: 1,
      totalCount: 24,
    });

    await savePlace({ id: 25 });
    await like(emma, 25, 0);
    const first = await likedItems('type: ATTRACTION');
    const second = await likedItems('type: ATTRACTION, page: 2');

    expect(first).toMatchObject({ page: 1, totalPages: 2, totalCount: 25 });
    expect(first.ids).toHaveLength(24);
    expect(second).toMatchObject({ page: 2, totalPages: 2 });
    expect([...first.ids, ...second.ids]).toEqual(
      Array.from({ length: 25 }, (_, index) => index + 1),
    );
  });

  test('취소하면 빠지고, 누른 것이 없으면 빈 목록이다', async () => {
    await savePlace({ id: 1 });
    await like(emma, 1, 0);
    await ItemLike.where({ userId: emma.id, placeId: 1 }).delete();
    expect(await likedItems('type: ATTRACTION')).toMatchObject({
      ids: [],
      totalPages: 0,
      totalCount: 0,
    });
  });

  test('비회원은 UNAUTHENTICATED다', async () => {
    const { data, errors } = await send('type: FESTIVAL');
    expect(data).toBeNull();
    expect(errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  test.each([
    ['0쪽', 'type: FESTIVAL, page: 0'],
    ['한 페이지에 25개', 'type: FESTIVAL, pageSize: 25'],
    ['아이템이 아닌 종류', 'type: RESTAURANT'],
    ['종류를 넣지 않은 요청', 'page: 1'],
  ])('%s는 BAD_USER_INPUT이다', async (_name, args) => {
    const { errors } = await send(args, emma);
    expect(errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });
});
