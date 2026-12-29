export enum FestivalStatus {
  ONGOING = 'ONGOING',
  UPCOMING = 'UPCOMING',
  ENDED = 'ENDED',
}

// 날짜는 모두 YYYY-MM-DD다. today에는 한국 날짜를 넣는다.
export function festivalStatus(
  startDate: string,
  endDate: string,
  today: string,
): FestivalStatus {
  if (endDate < today) return FestivalStatus.ENDED;
  if (startDate > today) return FestivalStatus.UPCOMING;
  return FestivalStatus.ONGOING;
}
