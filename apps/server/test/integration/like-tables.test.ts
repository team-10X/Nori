import { db, resetDb } from './test-db.js';

const UNIQUE_VIOLATION = { sqlState: '23505' };
const FOREIGN_KEY_VIOLATION = { sqlState: '23503' };

const { Place, User, Comment, ItemLike, CommentLike } = db.orm.public;

const PLACE_ID = 1;

describe('좋아요 테이블', () => {
  let authorId: number;
  let readerId: number;
  let commentId: number;

  beforeEach(async () => {
    await resetDb();
    await Place.create({
      id: PLACE_ID,
      type: 'ATTRACTION',
      nameKo: '장소',
      sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
      sourceHash: 'a1b2',
    });
    authorId = await saveUser('Emma');
    readerId = await saveUser('Liam');
    const comment = await Comment.create({
      userId: authorId,
      placeId: PLACE_ID,
      rating: 5,
      content: 'Great!',
    });
    commentId = comment.id;
  });
  afterAll(() => db.close());

  async function saveUser(name: string): Promise<number> {
    const { id } = await User.create({
      googleSub: `google-${name}`,
      name,
      email: `${name}@example.com`,
    });
    return id;
  }

  const likeItem = () =>
    ItemLike.create({ userId: readerId, placeId: PLACE_ID });
  const likeComment = () => CommentLike.create({ userId: readerId, commentId });

  test.each([
    { name: '아이템', like: likeItem, saved: () => ItemLike.all() },
    { name: '댓글', like: likeComment, saved: () => CommentLike.all() },
  ])(
    '$name의 같은 좋아요를 동시에 두 번 저장하면 하나만 남는다',
    async ({ like, saved }) => {
      const results = await Promise.allSettled([like(), like()]);

      expect(results.map(({ status }) => status).sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      expect(results.find(({ status }) => status === 'rejected')).toMatchObject(
        { reason: UNIQUE_VIOLATION },
      );
      expect(await saved()).toHaveLength(1);
    },
  );

  test('댓글을 지우면 그 댓글의 좋아요만 지워진다', async () => {
    await likeItem();
    await likeComment();

    await Comment.where({ id: commentId }).delete();

    expect(await CommentLike.all()).toEqual([]);
    expect(await ItemLike.all()).toHaveLength(1);
  });

  test('회원을 지우면 누른 좋아요가 지워진다', async () => {
    await likeItem();
    await likeComment();

    await User.where({ id: readerId }).delete();

    expect(await ItemLike.all()).toEqual([]);
    expect(await CommentLike.all()).toEqual([]);
    expect(await Comment.all()).toHaveLength(1);
  });

  test('댓글을 쓴 회원을 지우면 다른 회원이 그 댓글에 누른 좋아요도 지워진다', async () => {
    await likeComment();
    await User.where({ id: authorId }).delete();
    expect(await CommentLike.all()).toEqual([]);
  });

  test('좋아요가 있는 장소는 지우지 못한다', async () => {
    await Comment.where({ id: commentId }).delete();
    await likeItem();

    await expect(Place.where({ id: PLACE_ID }).delete()).rejects.toMatchObject(
      FOREIGN_KEY_VIOLATION,
    );
    expect(await Place.all()).toHaveLength(1);
  });
});
