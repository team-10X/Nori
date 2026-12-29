// 좋아요(하트)의 수와, 지금 회원이 눌렀는지. 비회원에게는 isLiked가 항상 false다.
export type Likes = {
  isLiked: boolean;
  likeCount: number;
  // 웹 서버가 API에서 받은 시각(ms). 같은 것을 여러 화면이 따로 받으므로 어느 값이 새것인지 가린다.
  at: number;
};
