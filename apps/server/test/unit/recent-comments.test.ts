import { pickRecentComments } from '#src/comments/recent-comments.js';

describe('메인에 보여줄 댓글 고르기', () => {
  const long = (n: number) => `리뷰로 읽을 만한 길이의 댓글 내용입니다 ${n}`;
  const comment = (content: string, itemId: number) => ({
    content,
    item: { id: itemId },
  });

  test('20자보다 짧은 댓글을 뺀다', () => {
    const rows = [comment('a'.repeat(19), 1), comment('a'.repeat(20), 1)];
    expect(pickRecentComments(rows, 5)).toEqual([rows[1]]);
  });

  test('같은 내용과 같은 아이템은 먼저 나온 하나만 남긴다', () => {
    const rows = [
      comment(long(1), 1),
      comment(long(1), 2),
      comment(long(2), 1),
      comment(long(3), 3),
    ];
    expect(pickRecentComments(rows, 5)).toEqual([rows[0], rows[3]]);
  });

  test('정한 개수까지만 고른다', () => {
    const rows = Array.from({ length: 30 }, (_, index) =>
      comment(long(index), index),
    );
    expect(pickRecentComments(rows, 1)).toEqual([rows[0]]);
    expect(pickRecentComments(rows, 12)).toEqual(rows.slice(0, 12));
  });
});
