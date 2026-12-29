const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, name: string) => {
    if (!name.startsWith('#')) return ENTITIES[name.toLowerCase()] ?? entity;
    const isHex = name[1].toLowerCase() === 'x';
    const code = Number.parseInt(name.slice(isHex ? 2 : 1), isHex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

// 글에 섞인 HTML을 지운다. <서울>처럼 한글을 감싼 괄호는 태그가 아니므로 남긴다.
export function cleanText(text: string): string | null {
  const plain = decodeEntities(
    text
      .replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n')
      .replace(/<\/?[a-z][^>]*>/gi, ''),
  );
  return (
    plain
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim() || null
  );
}

// 홈페이지 칸에는 주소만 있거나, <a> 태그나 설명이 섞여 있다. 첫 주소만 쓴다.
export function extractUrl(text: string): string | null {
  const source = decodeEntities(text);
  const found =
    source.match(/href\s*=\s*["']?([^"'\s>]+)/i)?.[1] ??
    source.match(/https?:\/\/[^\s<>"']+/i)?.[0] ??
    source.match(/(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/i)?.[0];
  if (!found) return null;

  const url = /^[a-z]+:/i.test(found)
    ? found
    : `http://${found.replace(/^\/+/, '')}`;
  return /^https?:\/\//i.test(url) && URL.canParse(url) ? url : null;
}
