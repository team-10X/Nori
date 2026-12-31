// 표정과 동작
// idle 숨쉬며 대기, hop 콩콩, wonder 갸웃, hello 인사, think 생각,
// search 돋보기로 찾기, happy 기쁨, sad 시무룩, sleep 졸기,
// loaf 식빵 자세, stretch 기지개, groom 세수
export type CharacterMood =
  | 'idle'
  | 'hop'
  | 'wonder'
  | 'hello'
  | 'think'
  | 'search'
  | 'happy'
  | 'sad'
  | 'sleep'
  | 'loaf'
  | 'stretch'
  | 'groom';

// 바라보는 곳. pointer는 마우스를 따라 보고, 좌표는 -1(왼쪽·위)부터 1(오른쪽·아래)까지다.
export type CharacterLook = 'pointer' | { x: number; y: number };

// 고양이의 겉모습. fur는 짧은 털, jelly는 매끈한 젤리다.
export type CatCoat = 'fur' | 'jelly';

export type CharacterProps = {
  coat?: CatCoat;
  mood?: CharacterMood;
  look?: CharacterLook;
  // px. 없으면 부모의 너비를 채운다. 세로는 너비와 거의 같다.
  size?: number;
  className?: string;
};
