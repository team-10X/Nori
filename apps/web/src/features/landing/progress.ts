// Scene이 넘기는 --p(0~1)로 CSS 값을 만드는 도우미. *.css.ts에서만 쓴다.

// a에서 b로 가는 동안 0 → 1
export const ramp = (a: number, b: number) =>
  `clamp(0, (var(--p) - ${a}) / ${+(b - a).toFixed(4)}, 1)`;

// a~b에 나타나 c~d에 사라진다.
export const during = (a: number, b: number, c: number, d: number) =>
  `calc(${ramp(a, b)} - ${ramp(c, d)})`;

// 움직임 줄이기를 켠 기기
export const STILL = '(prefers-reduced-motion: reduce)';
export const WIDE = '(min-width: 768px)';
