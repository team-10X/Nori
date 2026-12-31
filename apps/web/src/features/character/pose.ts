import { hopPose } from '@/features/companion/motion';
import type { CharacterMood } from './types';

// 한 순간의 표정과 자세. 셰이더에 그대로 넘긴다.
export type Pose = {
  yaw: number;
  pitch: number;
  roll: number;
  tall: number;
  lift: number;
  // 팔을 든 각도. 0은 옆, 음수는 아래, 양수는 위
  armL: number;
  armR: number;
  // 오른손을 몸 앞으로 모은 정도
  reach: number;
  glass: number;
  open: number;
  arc: number;
  smile: number;
  mouth: number;
  brow: number;
  worry: number;
  // 동작이 시선을 정할 때. free가 1이면 look을 따른다.
  free: number;
  gazeX: number;
  gazeY: number;
};

export const REST: Pose = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  tall: 1,
  lift: 0,
  armL: -0.75,
  armR: -0.75,
  reach: 0,
  glass: 0,
  open: 1,
  arc: 1,
  smile: 1,
  mouth: 0,
  brow: 0,
  worry: 0,
  free: 1,
  gazeX: 0,
  gazeY: 0,
};

const wave = (time: number, period: number) =>
  Math.sin((time / period) * Math.PI * 2);

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

// 한쪽으로 갸웃해 멈췄다가 반대쪽으로 갸웃한다. -1~1
export const tilting = (time: number) => {
  const t = (time % 4.4) / 4.4;
  return smooth(0.02, 0.14, t) - 2 * smooth(0.44, 0.58, t) + smooth(0.88, 1, t);
};

const hops = (time: number, period: number, height: number) => {
  const { lift, stretch } = hopPose((time % period) / period);
  return { lift: lift * height, tall: 1 + (stretch - 1) * 0.9 };
};

// time은 이 동작을 시작한 뒤의 초다.
export function poseOf(mood: CharacterMood, time: number): Pose {
  const breath = 1 + 0.016 * wave(time, 2.8);
  switch (mood) {
    case 'idle':
    case 'loaf':
    case 'stretch':
    case 'groom':
      return {
        ...REST,
        tall: breath,
        roll: 0.035 * wave(time, 5.2),
        armL: -0.75 + 0.06 * wave(time, 2.8),
        armR: -0.75 - 0.06 * wave(time, 2.8),
      };
    case 'hop':
      return {
        ...REST,
        ...hops(time, 0.72, 0.42),
        armL: -0.2 + 0.4 * wave(time, 0.72),
        armR: -0.2 + 0.4 * wave(time, 0.72),
        mouth: 0.55,
      };
    case 'wonder':
      return {
        ...REST,
        tall: breath,
        roll: 0.27 * tilting(time),
        yaw: 0.12 * tilting(time),
        open: 1.1,
        brow: 1,
        smile: 0,
        mouth: 0.42,
      };
    case 'hello':
      return {
        ...REST,
        tall: 1 + 0.03 * wave(time, 0.56),
        roll: -0.1 + 0.03 * wave(time, 1.1),
        armR: 0.95 + 0.38 * wave(time, 0.5),
        mouth: 0.9,
        brow: 0.7,
      };
    case 'think':
      return {
        ...REST,
        tall: breath,
        roll: 0.13 + 0.03 * wave(time, 3),
        armR: 0.1 + 0.05 * wave(time, 0.9),
        reach: 0.8,
        brow: 0.6,
        smile: -0.15,
        free: 0,
        gazeX: 0.65 + 0.25 * wave(time, 3.4),
        gazeY: 0.85,
      };
    case 'search':
      return {
        ...REST,
        tall: breath,
        yaw: 0.24 * wave(time, 2.6),
        roll: 0.07 * wave(time, 2.6),
        pitch: 0.07,
        armR: 0.02,
        reach: 0.98,
        glass: 1,
        open: 1.05,
        brow: 0.8,
        smile: 0.4,
        free: 0,
        gazeX: 0.8 * wave(time + 0.3, 2.6),
        gazeY: -0.25,
      };
    case 'happy':
      return {
        ...REST,
        ...hops(time, 0.6, 0.2),
        roll: 0.07 * wave(time, 1.2),
        armL: 0.7 + 0.25 * wave(time, 0.3),
        armR: 0.7 - 0.25 * wave(time, 0.3),
        open: 0,
        mouth: 1.1,
      };
    case 'sad':
      return {
        ...REST,
        tall: 0.93 + 0.012 * wave(time, 3.4),
        pitch: 0.17,
        roll: 0.05 * wave(time, 4.6),
        armL: -1.05,
        armR: -1.05,
        open: 0.8,
        smile: -1,
        worry: 1,
        free: 0,
        gazeY: -0.75,
      };
    case 'sleep':
      return {
        ...REST,
        tall: 0.93 + 0.035 * wave(time, 3.6),
        pitch: 0.13,
        roll: 0.12 + 0.025 * wave(time, 3.6),
        armL: -1,
        armR: -1,
        open: 0,
        arc: -1,
        smile: 0.3,
        mouth: 0.2,
      };
  }
}

// 새 자세로 튀지 않고 따라간다.
export function follow(now: Pose, goal: Pose, seconds: number): Pose {
  const next = { ...now };
  for (const key of Object.keys(goal) as (keyof Pose)[]) {
    // 뛰는 높이와 늘어남은 박자가 밀리지 않게 빨리 따라간다.
    const speed = key === 'lift' || key === 'tall' ? 34 : 13;
    next[key] =
      now[key] + (goal[key] - now[key]) * (1 - Math.exp(-speed * seconds));
  }
  return next;
}
