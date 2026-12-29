import { cleanText, extractUrl } from '#src/tour-api/clean-text.js';

test.each([
  ['줄바꿈 태그', '09:00<br>18:00<br />끝', '09:00\n18:00\n끝'],
  ['그 밖의 태그', '<p><strong>무료</strong></p>입장', '무료\n입장'],
  ['특수 기호', 'A&nbsp;&amp;&nbsp;B &#39;C&#x27;', "A & B 'C'"],
  ['겹친 공백', ' 가  나 \r\n\r\n\r\n\r\n 다 ', '가 나\n\n다'],
  ['한글을 감싼 괄호', '<서울> 전시 <1부>', '<서울> 전시 <1부>'],
  ['내용이 없음', '<br>&nbsp;', null],
])('글 정리: %s', (_name, text, expected) => {
  expect(cleanText(text)).toBe(expected);
});

test.each([
  ['주소만', 'https://royal.khs.go.kr/', 'https://royal.khs.go.kr/'],
  ['http가 없음', 'www.visitbusan.net/kr', 'http://www.visitbusan.net/kr'],
  [
    '설명이 섞임',
    '비짓부산 https://www.visitbusan.net/kr',
    'https://www.visitbusan.net/kr',
  ],
  [
    '태그',
    '<a href="http://a.kr/?x=1&amp;y=2" target="_blank">www.b.kr</a>',
    'http://a.kr/?x=1&y=2',
  ],
  ['태그 안에 http가 없음', '<a href="www.a.kr">a</a>', 'http://www.a.kr'],
  ['위험한 주소', '<a href="javascript:alert(1)">a</a>', null],
  ['주소가 아님', '홈페이지 없음', null],
])('홈페이지: %s', (_name, text, expected) => {
  expect(extractUrl(text)).toBe(expected);
});
