import { ATTRACTION_ID, FESTIVAL_ID } from './sample-ids.js';

// 가짜 회원. 실제 Google 식별값은 숫자라 겹치지 않는다.
export const SAMPLE_USERS = [1, 2, 3, 4].map((number) => ({
  googleSub: `sample-user-${number}`,
  name: `Sample User ${number}`,
  email: `sample-user-${number}@example.com`,
}));

// 축제는 적은 순번(1부터)의 번호를 쓴다.
const festival = (order: number) => FESTIVAL_ID + order - 1;
const attraction = (order: number) => ATTRACTION_ID + order - 1;

export type SampleComment = readonly [
  user: number,
  placeId: number,
  rating: number,
  daysAgo: number,
  content: string,
];

// 진행 중이거나 끝난 축제의 댓글은 그 축제가 열린 동안에 쓴 것이다.
// prettier-ignore
export const SAMPLE_COMMENTS: readonly SampleComment[] = [
  [0, festival(1), 5, 1, 'The light tunnel was stunning. Go after sunset for the best photos.'],
  [1, festival(1), 4, 3, '조명이 정말 예뻤어요. 주말에는 사람이 많으니 평일을 추천합니다.'],
  [2, festival(1), 5, 6, 'Friendly volunteers gave us a map in English. Very easy to enjoy.'],
  [3, festival(1), 3, 8, 'Pretty, but the queue for the main plaza took almost an hour.'],
  [0, festival(2), 4, 2, 'Sand sculptures were bigger than expected. Dress warmly by the sea.'],
  [1, festival(2), 5, 4, '아이들과 함께 갔는데 모래 작품을 보고 무척 좋아했습니다.'],
  [2, festival(3), 5, 1, 'We picked a whole basket of tangerines and the market food was great.'],
  [3, festival(3), 4, 5, '귤 따기 체험이 재미있었고 마을 분들이 친절하게 알려 주셨어요.'],
  [0, festival(4), 5, 10, 'Walking the wall at night was the highlight of our trip to Suwon.'],
  [1, festival(5), 4, 2, 'Lots of small roasters to try. Bring your own cup if you can.'],
  [2, festival(8), 5, 1, '바다 위로 터지는 불꽃이 가까이에서 보여 감동이었습니다.'],
  [3, festival(31), 4, 36, 'The riverside concert was relaxing, though the seats filled up fast.'],
  [0, festival(32), 5, 5, '골목에 스크린을 걸고 영화를 보는 분위기가 정말 좋았어요.'],
  [1, festival(33), 3, 20, 'Nice music, but the shuttle bus schedule was hard to find in English.'],
  [2, attraction(1), 5, 3, 'A quiet and beautiful path. Early morning has almost no crowds.'],
  [3, attraction(1), 4, 12, '담장을 따라 천천히 걷기 좋고 근처에 쉴 곳도 많았습니다.'],
  [0, attraction(1), 5, 30, 'Loved the old walls and the signboards explaining the history.'],
  [1, attraction(2), 4, 7, 'Great ocean view from the top. The stairs are a bit steep.'],
  [2, attraction(2), 5, 15, '해 질 무렵 전망이 최고였어요. 바람이 세니 겉옷을 챙기세요.'],
  [3, attraction(3), 5, 9, 'The stone walls and tangerine trees make a lovely slow walk.'],
  [0, attraction(5), 4, 18, 'I carved my name in Korean on a stamp. A nice souvenir to take home.'],
  [1, attraction(17), 3, 40, '쉼터는 아담하지만 성곽을 보며 잠시 앉아 있기에 괜찮았습니다.'],
  [2, attraction(24), 5, 22, 'The sunset from the rampart was worth the climb. Highly recommended.'],
  [3, attraction(26), 4, 11, '한옥 골목이 예뻐서 사진을 많이 찍었어요. 간식 가게도 가까워요.'],
  [0, attraction(30), 5, 50, 'Flat fields and ancient sites all around. Rent a bike if you can.'],
];

export const SAMPLE_ITEM_LIKES: readonly (readonly [number, number])[] = [
  [0, festival(1)],
  [1, festival(1)],
  [2, festival(1)],
  [3, festival(1)],
  [0, festival(2)],
  [1, festival(2)],
  [2, festival(3)],
  [3, festival(15)],
  [0, festival(19)],
  [1, festival(31)],
  [0, attraction(1)],
  [1, attraction(1)],
  [2, attraction(2)],
  [3, attraction(3)],
  [0, attraction(24)],
];

// 앞의 회원이 SAMPLE_COMMENTS의 그 순번 댓글을 좋아한다. 자신의 댓글에는 누를 수 없다.
export const SAMPLE_COMMENT_LIKES: readonly (readonly [number, number])[] = [
  [1, 0],
  [2, 0],
  [3, 0],
  [0, 1],
  [2, 1],
  [3, 4],
  [0, 6],
  [1, 6],
  [2, 8],
  [0, 14],
  [1, 14],
  [3, 18],
];
