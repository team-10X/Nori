import { describe, expect, it } from 'vitest';
import {
  bodyOf,
  lively,
  pastime,
  pawOf,
  petted,
  settlePaw,
  slowBlink,
  tailOf,
} from '@/features/character/cat/motion';
import { REST, poseOf } from '@/features/character/pose';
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
  'loaf',
  'stretch',
  'groom',
];

describe('검은 고양이의 몸짓', () => {
  it.each(MOODS)('%s: 그릴 수 있는 범위에서 끊기지 않고 움직인다', (mood) => {
    for (let time = 0; time < 12; time += 1 / 60) {
      const pose = lively(poseOf(mood, time), mood, time);
      const next = lively(poseOf(mood, time + 1 / 60), mood, time + 1 / 60);
      expect(Object.values(pose).every(Number.isFinite)).toBe(true);
      expect(pose.lift).toBeLessThanOrEqual(0.5);
      expect(pose.tall).toBeGreaterThan(0.65);
      expect(pose.tall).toBeLessThan(1.3);
      expect(Math.abs(next.lift - pose.lift)).toBeLessThan(0.12);

      const tail = tailOf(bodyOf(mood, time), time, 0);
      expect(tail).toHaveLength(27);
      expect(tail.every((value) => Math.abs(value) < 1.6)).toBe(true);
    }
  });

  it('가만히 있어도 가끔 통통 튄다', () => {
    const lifts = Array.from(
      { length: 300 },
      (_, i) => lively(REST, 'idle', i / 60).lift,
    );
    expect(Math.max(...lifts)).toBeGreaterThan(0.25);
    expect(lifts.filter((lift) => lift === 0).length).toBeGreaterThan(200);
  });

  it('반가우면 꼬리를 세우고 시무룩하면 바닥에 내린다', () => {
    const tip = (mood: CharacterMood) => tailOf(bodyOf(mood, 0), 0, 0)[25]!;
    expect(tip('hello')).toBeGreaterThan(tip('sad') + 0.4);
  });

  it('내린 앞발은 바닥을 짚고 든 앞발은 얼굴 옆으로 온다', () => {
    expect(pawOf(1, -0.75, 0)[1]).toBeLessThan(-0.8);
    expect(pawOf(1, 0.95, 0)[1]).toBeGreaterThan(-0.1);
    expect(pawOf(-1, 0.95, 0)[0]).toBeCloseTo(-pawOf(1, 0.95, 0)[0]);
  });

  it('기지개를 켜면 앞발을 뻗고, 식빵 자세에서는 몸 밑에 접는다', () => {
    const at = pawOf(1, -0.75, 0);
    const far = settlePaw(1, at, bodyOf('stretch', 1.5), 1.5);
    const near = settlePaw(1, at, bodyOf('loaf', 0), 0);
    expect(far[2]).toBeGreaterThan(at[2] + 0.3);
    expect(near[2]).toBeLessThan(at[2]);
  });

  it('가만히 두면 세수와 기지개를 한 번씩 한다', () => {
    const moods = Array.from({ length: 270 }, (_, i) => pastime(i / 10).mood);
    expect(new Set(moods)).toEqual(new Set(['idle', 'groom', 'stretch']));
  });

  it('쓰다듬으면 웃는 눈으로 감는다', () => {
    const pose = petted({ ...REST, arc: -1 }, 1);
    expect(pose.open).toBe(0);
    expect(pose.arc).toBe(1);
  });

  it('천천히 깜빡여도 눈은 대부분 떠 있다', () => {
    const open = Array.from({ length: 820 }, (_, i) => slowBlink(i / 100));
    expect(Math.min(...open)).toBe(0);
    expect(open.filter((value) => value === 1).length).toBeGreaterThan(680);
  });
});
