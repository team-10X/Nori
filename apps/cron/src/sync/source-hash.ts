import { createHash } from 'node:crypto';

type Source = {
  nameKo: string;
  addressKo: string | null;
  descriptionKo: string | null;
  visitInfoKo: unknown;
};

// 번역할 한글 원문의 지문. 원문이 같으면 항상 같은 값이 나온다.
export function hashSource(source: Source): string {
  const visitInfo = Object.entries(source.visitInfoKo ?? {}).toSorted(
    ([a], [b]) => (a < b ? -1 : 1),
  );
  return createHash('sha256')
    .update(
      JSON.stringify([
        source.nameKo,
        source.addressKo,
        source.descriptionKo,
        visitInfo,
      ]),
    )
    .digest('hex');
}
