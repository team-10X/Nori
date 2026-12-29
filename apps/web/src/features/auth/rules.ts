// API의 이름 규칙과 같은 값. 화면(제출 전)과 Server Action이 함께 쓴다.
export const MAX_NAME_LENGTH = 30;

// 화면에 보이지 않는 글자: 공백, 폭 없는 문자, 한글 채움 문자, 제어 문자, 홀로 쓰인 결합 문자, 빈 점자
const INVISIBLE =
  '\\p{Default_Ignorable_Code_Point}\\p{Z}\\p{Cc}\\p{Cf}\\p{Cs}\\p{M}\\u2800';
const VISIBLE = new RegExp(`[^${INVISIBLE}]`, 'u');
const LEADING_INVISIBLE = new RegExp(`^[${INVISIBLE}]+`, 'u');

// 이름 대신 원 안에 보여 줄 첫 글자. 이모지나 조합한 글자가 반으로 잘리지 않게 한 글자를 통째로 뽑는다.
export function firstLetter(name: string): string {
  const text = name.replace(LEADING_INVISIBLE, '');
  // 글자를 나누는 기능이 없는 옛 브라우저에서는 코드 포인트 하나를 쓴다.
  const [first] = Intl.Segmenter
    ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment)
    : text;
  return (first ?? '').toUpperCase();
}

// 앞뒤 공백과, DB에 저장할 수 없는 문자를 뺀다.
export const cleanName = (name: string) => name.replaceAll('\0', '').trim();

// 잘못된 점을 화면 문구(t에 넘길 한국어)로 돌려준다. 문제가 없으면 null이다.
export function validateName(name: string): string | null {
  const { length } = cleanName(name);
  if (!VISIBLE.test(name)) return '이름을 입력해 주세요.';
  return length > MAX_NAME_LENGTH ? '30자 이하로 입력해 주세요.' : null;
}
