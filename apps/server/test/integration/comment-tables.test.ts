import { db, resetDb } from './test-db.js';

const UNIQUE_VIOLATION = { sqlState: '23505' };
const CHECK_VIOLATION = { sqlState: '23514' };
const FOREIGN_KEY_VIOLATION = { sqlState: '23503' };

const { Place, User, Comment } = db.orm.public;

const PLACE_ID = 1;

describe('댓글 테이블', () => {
  let userId: number;
  const comment = (rating = 5) => ({
    userId,
    placeId: PLACE_ID,
    rating,
    content: 'Great!',
  });

  beforeEach(async () => {
    await resetDb();
    await Place.create({
      id: PLACE_ID,
      type: 'ATTRACTION',
      nameKo: '장소',
      sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
      sourceHash: 'a1b2',
    });
    const user = await User.create({
      googleSub: 'google-1',
      name: 'Emma',
      email: 'emma@example.com',
    });
    userId = user.id;
  });
  afterAll(() => db.close());

  test('같은 회원이 같은 아이템에 댓글을 두 번 저장하지 못한다', async () => {
    await Comment.create(comment());
    await expect(Comment.create(comment())).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
    expect(await Comment.all()).toHaveLength(1);
  });

  test.each([1, 5])('별점 %i을 저장한다', async (rating) => {
    const saved = await Comment.create(comment(rating));
    expect(saved).toMatchObject({ rating, editedAt: null });
  });

  test.each([0, 6, -1])('별점 %i은 저장하지 못한다', async (rating) => {
    await expect(Comment.create(comment(rating))).rejects.toMatchObject(
      CHECK_VIOLATION,
    );
    expect(await Comment.all()).toEqual([]);
  });

  test('회원을 지우면 댓글도 지워진다', async () => {
    await Comment.create(comment());
    await User.where({ id: userId }).delete();
    expect(await Comment.all()).toEqual([]);
  });

  test('댓글이 있는 장소는 지우지 못한다', async () => {
    await Comment.create(comment());
    await expect(Place.where({ id: PLACE_ID }).delete()).rejects.toMatchObject(
      FOREIGN_KEY_VIOLATION,
    );
    expect(await Place.all()).toHaveLength(1);
  });
});
