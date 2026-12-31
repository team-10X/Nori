// 캐릭터의 움직임과 자리를 정하는 계산. 화면을 만지지 않아 테스트할 수 있다.

export type Point = { x: number; y: number };
export type Spot = Point & { cost: number };

const HOP_LENGTH = 96;
const CROUCH = 0.2;
const LAND = 0.72;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

// 한 번 뛸 때의 모양. progress 0→1: 웅크리고, 늘어나며 뛰고, 납작하게 내려앉았다가 살짝 지나치게 펴지며 돌아온다.
// travel은 옮겨 간 비율, lift는 뜬 높이의 비율, stretch는 세로 배율이다.
export function hopPose(progress: number) {
  const p = Math.min(Math.max(progress, 0), 1);
  if (p < CROUCH) {
    return { travel: 0, lift: 0, stretch: mix(1, 0.76, ease(p / CROUCH)) };
  }
  if (p < LAND) {
    const t = (p - CROUCH) / (LAND - CROUCH);
    // 떠오르고 떨어질 때 길어지고 꼭대기에서 제 모양이 된다. 땅에 닿는 순간은 앞뒤 모양과 이어진다.
    const speed = Math.abs(1 - 2 * t);
    const inAir = 1 + 0.16 * speed;
    const edge = Math.min(t, 1 - t) / 0.12;
    return {
      travel: t,
      lift: 4 * t * (1 - t),
      stretch: edge < 1 ? mix(0.76, inAir, ease(edge)) : inAir,
    };
  }
  const t = (p - LAND) / (1 - LAND);
  // 눌린 용수철처럼 제 키를 한 번 넘었다가 돌아온다.
  const rebound = Math.cos(t * Math.PI * 1.5) * Math.exp(-1.6 * t);
  return { travel: 1, lift: 0, stretch: 1 - 0.24 * rebound };
}

export const SETTLE_SECONDS = 0.7;

// 다 뛰고 멈춘 뒤에 남는 작은 출렁임. 세로 배율이다.
export function settleStretch(seconds: number): number {
  if (seconds >= SETTLE_SECONDS) return 1;
  return 1 + 0.06 * Math.exp(-6 * seconds) * Math.sin(-seconds * 21);
}

// 먼 길은 여러 번에 나눠 뛴다.
export function hopPath(from: Point, to: Point): Point[] {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance < 12) return [];
  const count = Math.max(1, Math.round(distance / HOP_LENGTH));
  return Array.from({ length: count }, (_, i) => ({
    x: mix(from.x, to.x, (i + 1) / count),
    y: mix(from.y, to.y, (i + 1) / count),
  }));
}

// 서 있을 수 있는 자리의 후보. 좌표는 발끝의 가운데다.
export function standingPoints(
  view: { width: number; height: number },
  size: number,
  top: number,
): Point[] {
  const left = size * 0.62;
  const right = view.width - left;
  const bottom = view.height - 10;
  const columns = Math.max(3, Math.round(view.width / 70));
  const rows = Math.max(3, Math.round((bottom - top) / 36));
  const points: Point[] = [];
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= columns; c += 1) {
      points.push({
        x: mix(left, right, c / columns),
        y: mix(top, bottom, r / rows),
      });
    }
  }
  return points;
}

// 내용을 가리지 않는 것이 먼저고, 그다음이 보고 있는 곳과의 거리다.
// gap보다 가까우면 오히려 방해가 되므로 멀 때와 같이 깎는다.
export function pickSpot(
  spots: Spot[],
  attention: Point,
  gap: number,
): Spot | null {
  let best: Spot | null = null;
  let bestScore = Infinity;
  for (const spot of spots) {
    const distance = Math.hypot(spot.x - attention.x, spot.y - attention.y);
    const score = spot.cost * 400 + Math.abs(distance - gap);
    if (score < bestScore) {
      best = spot;
      bestScore = score;
    }
  }
  return best;
}
