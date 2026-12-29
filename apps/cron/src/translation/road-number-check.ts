const ROAD_NUMBER = /(\d+)(번길|길)(?![가-힣])/g;

// 13번길(13beon-gil)과 13길(13-gil)은 다른 길이다. 바뀌었거나 없는 것을 찾는다.
export function findWrongRoadNumbers(korean: string, english: string) {
  return [...korean.matchAll(ROAD_NUMBER)].flatMap(([word, number, unit]) => {
    const spelling = unit === '번길' ? '[- ]?beon-?gil' : '[- ]?gil';
    return new RegExp(`(?<!\\d)${number}${spelling}\\b`, 'i').test(english)
      ? []
      : [word];
  });
}
