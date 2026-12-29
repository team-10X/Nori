// 영어와 한글이 붙어 있는 말. 예: Yukjo-g거리
const MIXED_WORD =
  /[A-Za-z가-힣-]*(?:[A-Za-z]-?[가-힣]|[가-힣]-?[A-Za-z])[A-Za-z가-힣-]*/g;
const PARENTHESES = /\(([^()]*)\)/g;

// 괄호 안에는 원문을 그대로 적으므로, N서울타워처럼 원문에 있는 말은 괜찮다.
export function findMixedWords(source: string, english: string): string[] {
  const inside = [...english.matchAll(PARENTHESES)]
    .flatMap(([, text]) => text.match(MIXED_WORD) ?? [])
    .filter((word) => !source.includes(word));
  const outside = english.replace(PARENTHESES, ' ').match(MIXED_WORD) ?? [];
  return [...outside, ...inside];
}
