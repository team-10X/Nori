const HANGUL = /[가-힣]/;
// 이름이 아니라 안내로 붙인 표시
const LABEL =
  /\[[^\]]*(?:Tax Refund Shop|Heritage|Geopark|Slow City|Taxchelin|Korea Quality|유네스코|슬로시티|택슐랭|백년가게|품질인증)[^\]]*\]/gi;

// 영문 서비스의 이름은 'Chuam Sculpture Park (추암조각공원)'처럼 두 이름이 함께 있다.
export function splitTitle(
  title: string,
): { korean: string; english: string } | null {
  const text = title.replace(LABEL, ' ').replace(/\s+/g, ' ').trim();
  // Lime Hotel / 라임호텔
  const [left, right] = text.split(' / ');
  if (right && !HANGUL.test(left) && HANGUL.test(right)) {
    return { korean: right.trim(), english: left.trim() };
  }

  const groups = findGroups(text);
  const last = groups.at(-1);
  if (!last) return null;
  const korean = groups.findLast(({ inner }) => HANGUL.test(inner));
  if (!korean) {
    // 추암조각공원 (Chuam Sculpture Park), NOS7 (NOS7)
    const outer = text.slice(0, last.start).trim();
    if (!outer) return null;
    return HANGUL.test(outer)
      ? { korean: outer, english: last.inner }
      : { korean: last.inner, english: outer };
  }

  // 한글 이름을 두 번 적은 것도 있어 한글이 든 괄호를 모두 뺀다.
  let english = text;
  for (const { start, end, inner } of groups.toReversed()) {
    if (HANGUL.test(inner)) {
      english = `${english.slice(0, start)} ${english.slice(end)}`;
    }
  }
  english = english.replace(/\s+/g, ' ').trim();
  return english && !HANGUL.test(english)
    ? { korean: korean.inner, english }
    : null;
}

// 띄어쓰기와 기호가 달라도 같은 이름으로 본다.
export function toNameKey(name: string): string {
  return name
    .normalize('NFKC')
    .replace(LABEL, '')
    .replace(/[^\dA-Za-z가-힣]/g, '')
    .toLowerCase();
}

// 가장 바깥 괄호를 찾는다. 예: Beomeosa Temple (범어사(부산))
function findGroups(text: string) {
  const groups: { start: number; end: number; inner: string }[] = [];
  let depth = 0;
  let start = 0;
  for (const [index, letter] of [...text].entries()) {
    if (letter === '(' || letter === '[') {
      if (depth === 0) start = index;
      depth += 1;
    } else if ((letter === ')' || letter === ']') && depth > 0) {
      depth -= 1;
      if (depth === 0) {
        const inner = text.slice(start + 1, index).trim();
        groups.push({ start, end: index + 1, inner });
      }
    }
  }
  return groups;
}
