import { db, resetDb } from './test-db.js';

const UNIQUE_VIOLATION = { sqlState: '23505' };
const FOREIGN_KEY_VIOLATION = { sqlState: '23503' };

const { User, Session } = db.orm.public;

const user = { googleSub: 'google-1', name: 'Emma', email: 'emma@example.com' };
const session = { tokenHash: 'hash-1', expiresAt: new Date('2027-01-01') };

describe('회원 테이블', () => {
  beforeEach(resetDb);
  afterAll(() => db.close());

  test('같은 Google 계정의 회원을 두 번 저장하지 못한다', async () => {
    await User.create(user);
    await expect(User.create(user)).rejects.toMatchObject(UNIQUE_VIOLATION);
  });

  test('이메일은 겹쳐도 저장한다', async () => {
    await User.create(user);
    await User.create({ ...user, googleSub: 'google-2' });
    expect(await User.all()).toHaveLength(2);
  });

  test('같은 토큰의 세션을 두 번 저장하지 못한다', async () => {
    const { id: userId } = await User.create(user);
    await Session.create({ ...session, userId });
    await expect(Session.create({ ...session, userId })).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
  });

  test('없는 회원의 세션은 저장하지 못한다', async () => {
    await expect(
      Session.create({ ...session, userId: 0 }),
    ).rejects.toMatchObject(FOREIGN_KEY_VIOLATION);
  });

  test('회원을 지우면 세션도 지워진다', async () => {
    const { id: userId } = await User.create(user);
    await Session.create({ ...session, userId });

    await User.where({ id: userId }).delete();

    expect(await Session.all()).toEqual([]);
  });
});
