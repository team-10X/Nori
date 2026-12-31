// 가운데 글자를 피해 둥글게 둘러싼 자리. 화면 크기의 %이고 가운데가 0이다.
// 매번 같은 자리가 나와야 서버와 브라우저의 화면이 같아서 끝자리를 자른다.
export function scatter(count: number) {
  const round = (n: number) => Math.round(n * 10) / 10;
  return Array.from({ length: count }, (_, i) => {
    const ring = 29 + 27 * Math.sqrt((i + 0.5) / count);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return {
      x: round(Math.cos(angle) * ring),
      y: round(Math.sin(angle) * ring * 1.2),
      tilt: ((i * 47) % 25) - 12,
    };
  });
}
