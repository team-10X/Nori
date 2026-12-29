import { describe, expect, it, vi } from 'vitest';
import {
  createLikeStore,
  expectedLikes,
  ownLikes,
} from '@/features/likes/like-store';
import type { Likes } from '@/interfaces/likes';
import type { Result } from '@/interfaces/result';

const off: Likes = { isLiked: false, likeCount: 4, at: 100 };
const on: Likes = { isLiked: true, likeCount: 5, at: 200 };

// 응답을 원하는 때에 돌려주는 가짜 API
function fakeSave() {
  const calls: {
    liked: boolean;
    reply: (result: Result<Likes>) => void;
    fail: () => void;
  }[] = [];
  const save = (liked: boolean) =>
    new Promise<Result<Likes>>((resolve, reject) => {
      calls.push({ liked, reply: resolve, fail: () => reject(new Error()) });
    });
  return { calls, save };
}

describe('기다리는 동안 보여 줄 값', () => {
  it('내 것만 더하거나 뺀다', () => {
    expect(expectedLikes(off, true)).toEqual({ ...on, at: 100 });
    expect(expectedLikes(on, false)).toEqual({ ...off, at: 200 });
    expect(expectedLikes(on, true)).toEqual(on);
  });

  it('0보다 작아지지 않는다', () => {
    expect(expectedLikes({ ...on, likeCount: 0 }, false)).toEqual({
      ...on,
      isLiked: false,
      likeCount: 0,
    });
  });
});

describe('좋아요 누르기', () => {
  it('바로 바뀌고, 저장하면 API가 센 수로 맞춘다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: true,
      likeCount: 5,
    });
    calls[0]!.reply({
      ok: true,
      data: { isLiked: true, likeCount: 9, at: 200 },
    });
    await expect(done).resolves.toBeNull();
    expect(store.get('item-1', off)).toEqual({
      isLiked: true,
      likeCount: 9,
      at: 200,
    });
  });

  it('저장하지 못하면 되돌리고 까닭을 돌려준다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    calls[0]!.reply({ ok: false, code: 'NOT_FOUND' });
    await expect(done).resolves.toBe('NOT_FOUND');
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: false,
      likeCount: 4,
    });
  });

  it('서버에 닿지 못해도 되돌린다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', on, save);
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: false,
      likeCount: 4,
    });
    calls[0]!.fail();
    await expect(done).resolves.toBe('UNKNOWN');
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: true,
      likeCount: 5,
    });
  });

  it('세 번 빠르게 누르면 마지막 상태와 같고 겹쳐 보내지 않는다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    void store.toggle('item-1', off, save);
    void store.toggle('item-1', off, save);
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: true,
      likeCount: 5,
    });
    expect(calls).toHaveLength(1);
    calls[0]!.reply({ ok: true, data: on });
    await done;
    expect(calls).toHaveLength(1);
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: true,
      likeCount: 5,
    });
  });

  it('두 번 누르면 마지막 상태를 이어서 보낸다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    void store.toggle('item-1', off, save);
    calls[0]!.reply({ ok: true, data: on });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls.map(({ liked }) => liked)).toEqual([true, false]);
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: false,
      likeCount: 4,
    });
    calls[1]!.reply({ ok: true, data: off });
    await done;
    expect(store.get('item-1', off)).toMatchObject({
      isLiked: false,
      likeCount: 4,
    });
  });

  it('두 번째 저장이 실패하면 처음 값이 아니라 첫 저장 뒤의 값으로 되돌린다', async () => {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    void store.toggle('item-1', off, save);
    const saved = { isLiked: true, likeCount: 12, at: 200 };
    calls[0]!.reply({ ok: true, data: saved });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    calls[1]!.reply({ ok: false, code: 'INTERNAL_SERVER_ERROR' });
    await expect(done).resolves.toBe('INTERNAL_SERVER_ERROR');
    expect(store.get('item-1', off)).toEqual(saved);
  });

  it('아이템과 댓글은 번호가 같아도 따로 센다', () => {
    const store = createLikeStore();
    void store.toggle('item-1', off, fakeSave().save);
    expect(store.get('comment-1', off)).toBe(off);
  });
});

describe('서버의 새 값', () => {
  // 200에 저장을 마친 하트
  async function pressed() {
    const store = createLikeStore();
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    calls[0]!.reply({ ok: true, data: on });
    await done;
    return store;
  }

  it('저장한 뒤에 받은 값이면 그 값을 쓴다', async () => {
    const store = await pressed();
    const newer = { isLiked: false, likeCount: 7, at: 201 };
    expect(store.get('item-1', newer)).toBe(newer);
  });

  it('저장하기 전에 받은 값은 쓰지 않는다', async () => {
    const store = await pressed();
    expect(store.get('item-1', { ...off, at: 199 })).toEqual(on);
  });

  it('저장하는 동안에는 새 값이 와도 누른 상태를 보여 준다', () => {
    const store = createLikeStore();
    void store.toggle('item-1', off, fakeSave().save);
    const newer = { ...off, at: 999 };
    store.receive('item-1', newer);
    expect(store.get('item-1', newer).isLiked).toBe(true);
  });

  it('한 화면이 받은 새 값을 옛 값을 가진 화면에도 보여 준다', async () => {
    const store = await pressed();
    const newer = { isLiked: false, likeCount: 7, at: 201 };
    store.receive('item-1', newer);
    expect(store.get('item-1', off)).toBe(newer);
  });

  it('새 값에서 이어 누른다', async () => {
    const store = await pressed();
    const { calls, save } = fakeSave();
    void store.toggle(
      'item-1',
      { isLiked: false, likeCount: 7, at: 201 },
      save,
    );
    expect(calls[0]!.liked).toBe(true);
    expect(store.get('item-1', off).likeCount).toBe(8);
  });
});

describe('회원이 바뀔 때', () => {
  it('처음 알았을 때는 바뀐 것이 아니다', () => {
    const store = createLikeStore();
    void store.toggle('item-1', off, fakeSave().save);
    expect(store.setViewer(1, 300)).toBe(false);
    expect(store.getViewer()).toEqual({ id: 1, since: 0 });
    expect(store.get('item-1', off).isLiked).toBe(true);
  });

  it('같은 회원이면 그대로 둔다', () => {
    const store = createLikeStore();
    store.setViewer(1, 300);
    const viewer = store.getViewer();
    expect(store.setViewer(1, 400)).toBe(false);
    expect(store.getViewer()).toBe(viewer);
  });

  it.each([
    ['다른 회원', 1, 2],
    ['로그인', null, 2],
    ['로그아웃', 1, null],
  ])('%s: 앞에서 누른 것과 늦게 온 응답을 잊는다', async (_name, from, to) => {
    const store = createLikeStore();
    store.setViewer(from, 50);
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    expect(store.setViewer(to, 300)).toBe(true);
    expect(store.getViewer()).toEqual({ id: to, since: 300 });
    expect(store.get('item-1', off)).toBe(off);
    calls[0]!.reply({ ok: false, code: 'UNAUTHENTICATED' });
    await expect(done).resolves.toBeNull();
    expect(store.get('item-1', off)).toBe(off);
  });

  it('회원이 바뀌기 전에 받은 하트는 꺼서 보여 주고 수는 그대로 둔다', () => {
    const viewer = { id: 2, since: 200 };
    expect(ownLikes({ ...on, at: 199 }, viewer)).toEqual({
      isLiked: false,
      likeCount: 5,
      at: 199,
    });
    expect(ownLikes(on, viewer)).toBe(on);
  });

  it('로그인이 풀리면 누른 것을 되돌리고 비회원이 된다', async () => {
    const store = createLikeStore();
    store.setViewer(1, 50);
    const { calls, save } = fakeSave();
    const done = store.toggle('item-1', off, save);
    calls[0]!.reply({ ok: false, code: 'UNAUTHENTICATED' });
    await expect(done).resolves.toBe('UNAUTHENTICATED');
    expect(store.setViewer(null)).toBe(true);
    expect(store.getViewer().id).toBeNull();
    expect(store.get('item-1', off)).toBe(off);
  });
});
