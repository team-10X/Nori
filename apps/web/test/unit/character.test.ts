import { describe, expect, it } from 'vitest';
import { turnOf } from '@/features/character/painter';
import { REST, follow, poseOf } from '@/features/character/pose';
import type { CharacterMood } from '@/features/character/types';

const MOODS: CharacterMood[] = [
  'idle',
  'hop',
  'wonder',
  'hello',
  'think',
  'search',
  'happy',
  'sad',
  'sleep',
];

describe('캐릭터의 자세', () => {
  it.each(MOODS)('%s: 그릴 수 있는 범위에서 끊기지 않고 움직인다', (mood) => {
    for (let time = 0; time < 12; time += 1 / 60) {
      const pose = poseOf(mood, time);
      const next = poseOf(mood, time + 1 / 60);
      expect(Object.values(pose).every(Number.isFinite)).toBe(true);
      // 위쪽이 잘리지 않는 높이
      expect(pose.lift).toBeLessThanOrEqual(0.45);
      expect(pose.tall).toBeGreaterThan(0.7);
      expect(pose.tall).toBeLessThan(1.2);
      expect(Math.abs(next.roll - pose.roll)).toBeLessThan(0.05);
      expect(Math.abs(next.lift - pose.lift)).toBeLessThan(0.08);
    }
  });

  it('갸웃은 양쪽으로 기운다', () => {
    const rolls = Array.from(
      { length: 90 },
      (_, i) => poseOf('wonder', i / 20).roll,
    );
    expect(Math.max(...rolls)).toBeGreaterThan(0.2);
    expect(Math.min(...rolls)).toBeLessThan(-0.2);
  });

  it('새 자세를 지나치지 않고 따라간다', () => {
    let pose = REST;
    const goal = poseOf('sad', 0);
    for (let i = 0; i < 120; i += 1) pose = follow(pose, goal, 1 / 60);
    expect(pose.smile).toBeCloseTo(-1, 2);
    expect(pose.worry).toBeCloseTo(1, 2);
  });

  it('회전은 길이를 바꾸지 않는다', () => {
    const m = turnOf({ ...REST, yaw: 0.4, pitch: -0.3, roll: 0.2 });
    for (let c = 0; c < 3; c += 1) {
      const [x, y, z] = m.slice(c * 3, c * 3 + 3) as [number, number, number];
      expect(Math.hypot(x, y, z)).toBeCloseTo(1);
    }
    expect(m[0]! * m[3]! + m[1]! * m[4]! + m[2]! * m[5]!).toBeCloseTo(0);
  });
});
