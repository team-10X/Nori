const MONTHS = [
  /\bjan(uary)?\b/,
  /\bfeb(ruary)?\b/,
  /\bmar(ch)?\b/,
  /\bapr(il)?\b/,
  /\bmay\b/,
  /\bjun(e)?\b/,
  /\bjul(y)?\b/,
  /\baug(ust)?\b/,
  /\bsept?(ember)?\b/,
  /\boct(ober)?\b/,
  /\bnov(ember)?\b/,
  /\bdec(ember)?\b/,
];
const WORDS = [
  /\b(one|first|once|an?)\b/,
  /\b(two|second|twice)\b/,
  /\b(three|third)\b/,
  /\b(four|fourth)\b/,
  /\b(five|fifth)\b/,
  /\b(six|sixth)\b/,
  /\b(seven|seventh)\b/,
  /\b(eight|eighth)\b/,
  /\b(nine|ninth)\b/,
  /\b(ten|tenth)\b/,
  /\b(eleven|eleventh)\b/,
  /\b(twelve|twelfth)\b/,
];

// 전화번호 두 개가 붙어 있으면 이만큼 긴 숫자가 된다. 번역에서는 나누어 쓰기도 한다.
const JOINED_LENGTH = 5;
// 요금처럼 큰 숫자는 몇 번 나오는지도 센다.
const COUNTED_VALUE = 100;

const HALF_DAY = /오전|오후|\b[ap]\.?m\b|\d[ap]m\b/i;
const KOREAN_TIME =
  /(\d{1,2})(?::(\d{2})|\s*시(?!간)(?:\s*(\d{1,2})\s*분|\s*(반))?)/g;
const ENGLISH_TIME = /(\d{1,2})(?::(\d{2})|(?=\s*[ap]\.?m\b))/gi;
const KOREAN_NUMBER =
  /(\d+)(?:\s*(만)\s*(?:(\d+)\s*천)?|\s*(천)(?=\s*원)|\s*(월))?/g;

// 원문의 숫자 가운데 번역에 없는 것을 찾는다. 뜻이 같은 다른 표기는 있는 것으로 본다.
export function findMissingNumbers(source: string, english: string): string[] {
  const korean = normalize(source);
  const text = normalize(english)
    .toLowerCase()
    .replace(/\bmidnight\b/g, '00:00')
    .replace(/\bnoon\b/g, '12:00');
  return [
    ...findMissingTimes(korean, text),
    ...findMissingValues(korean.replace(KOREAN_TIME, ' '), text),
  ];
}

// 같은 시각이 여러 번 나오면 그 횟수도 센다. 하나만 다른 시각으로 바뀌어도 찾는다.
function findMissingTimes(korean: string, english: string): string[] {
  // 한쪽이라도 오전, 오후로 나누어 썼으면 17:00과 5 PM을 같은 시각으로 본다.
  const cycle = HALF_DAY.test(korean) || HALF_DAY.test(english) ? 12 : 24;
  const key = (hour: string, minute: number) =>
    `${Number(hour) % cycle}:${minute}`;
  const times = [...english.matchAll(ENGLISH_TIME)].map(([, hour, minute]) =>
    key(hour, Number(minute ?? 0)),
  );
  return [...korean.matchAll(KOREAN_TIME)].flatMap(
    ([written, hour, clock, minute, half]) =>
      takeOut(times, key(hour, half ? 30 : Number(clock ?? minute ?? 0)))
        ? []
        : [written.trim()],
  );
}

function findMissingValues(korean: string, english: string): string[] {
  const numbers = (english.match(/\d+/g) ?? []).map(Number);
  const written = new Set(numbers);
  const allDigits = english.replace(/\D/g, '');
  return [...korean.matchAll(KOREAN_NUMBER)].flatMap(
    ([original, digits, tenThousand, thousands, thousand, month]) => {
      let value = Number(digits);
      // 3월은 달 이름으로 옮겨야 한다.
      if (month) {
        return MONTHS[value - 1]?.test(english) ? [] : [original.trim()];
      }
      if (tenThousand) value = value * 10_000 + Number(thousands ?? 0) * 1_000;
      if (thousand) value *= 1_000;
      const isFound =
        (value >= COUNTED_VALUE
          ? takeOut(numbers, value)
          : numbers.includes(value)) ||
        (digits.length >= JOINED_LENGTH &&
          !written.has(value) &&
          allDigits.includes(digits)) ||
        // 12.24 -> December 24, 1시간 -> one hour
        (value >= 1 &&
          value <= 12 &&
          (MONTHS[value - 1].test(english) || WORDS[value - 1].test(english)));
      return isFound ? [] : [original.trim()];
    },
  );
}

function takeOut<T>(list: T[], value: T): boolean {
  const index = list.indexOf(value);
  if (index === -1) return false;
  list.splice(index, 1);
  return true;
}

// 12,000을 12000으로 바꾼다.
function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/(?<![\d,])\d{1,3}(?:,\d{3})+(?![\d,])/g, (number) =>
      number.replaceAll(',', ''),
    );
}
