const MIN_CONTENT_LENGTH = 20;

// 최신순 댓글에서 메인에 보여줄 것을 고른다.
// 너무 짧은 글은 빼고, 같은 내용이나 같은 아이템이 반복되지 않게 먼저 나온 하나만 남긴다.
export function pickRecentComments<
  T extends { content: string; item: { id: number } },
>(rows: readonly T[], limit: number): T[] {
  const contents = new Set<string>();
  const itemIds = new Set<number>();
  const picked: T[] = [];
  for (const row of rows) {
    if (picked.length === limit) break;
    const { content, item } = row;
    if (content.length < MIN_CONTENT_LENGTH) continue;
    if (contents.has(content) || itemIds.has(item.id)) continue;
    contents.add(content);
    itemIds.add(item.id);
    picked.push(row);
  }
  return picked;
}
