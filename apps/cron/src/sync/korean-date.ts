// 한국 날짜를 YYYY-MM-DD로 돌려준다.
export function koreanDate(at = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(
    at,
  );
}

// from부터 to까지의 날짜. 두 날짜도 들어 있다.
export function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  const date = new Date(`${from}T00:00:00Z`);
  for (;;) {
    const text = date.toISOString().slice(0, 10);
    if (text > to) return dates;
    dates.push(text);
    date.setUTCDate(date.getUTCDate() + 1);
  }
}
