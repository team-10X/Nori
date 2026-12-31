import { turnOf, prepare, type Moment, type Painter } from '../painter';
import type { Pose } from '../pose';
import type { CatCoat } from '../types';
import {
  bodyOf,
  pawOf,
  settlePaw,
  WHISKERS,
  petted,
  slowBlink,
  tailOf,
  yawning,
  type CatBody,
} from './motion';
import { CAT_FRAGMENT } from './shader';

const NAMES = [
  'uPixel',
  'uTurn',
  'uHead',
  'uTall',
  'uLift',
  'uLean',
  'uSwing',
  'uHandL',
  'uHandR',
  'uTail',
  'uEarL',
  'uEarR',
  'uPoke',
  'uGlass',
  'uLook',
  'uPupil',
  'uOpen',
  'uArc',
  'uSmile',
  'uMouth',
  'uWorry',
  'uFur',
  'uSlit',
  'uWhisk',
] as const;

const part = (pose: Pose, amount: number): Pose => ({
  ...pose,
  yaw: pose.yaw * amount,
  pitch: pose.pitch * amount,
  roll: pose.roll * amount,
});

export function createCatPainter(
  canvas: HTMLCanvasElement,
  coat: CatCoat,
): Painter | null {
  const base = prepare(canvas, CAT_FRAGMENT, NAMES);
  if (!base) return null;
  const { gl, at } = base;
  const furry = coat === 'fur';
  let body: CatBody | null = null;
  // 뛰고 내려앉을 때 귀와 고개가 한 박자 늦게 따라온다.
  const flop = { lift: 0, speed: 0, x: 0, v: 0 };

  return {
    resize: base.resize,
    dispose: base.dispose,
    paint(given: Pose, look, swing, now: Moment) {
      const { time, still, mood, pet, poke } = now;
      const goal = bodyOf(mood, still ? 0 : now.since);
      const ease = still || !body ? 1 : 1 - Math.exp(-9 * now.gap);
      const next = { ...goal };
      if (body)
        for (const key of Object.keys(goal) as (keyof CatBody)[])
          next[key] = body[key] + (goal[key] - body[key]) * ease;
      body = next;

      let pose = petted(given, pet);
      // 반쯤 감긴 눈은 노려보는 것 같아서 건너뛴다.
      const lids = still || slowBlink(time) > 0.5 ? 1 : 0;
      const yawn =
        still || furry || mood !== 'idle' ? 0 : yawning(now.since) * (1 - pet);
      pose = {
        ...pose,
        open: pose.open * lids * (1 - yawn),
        mouth: pose.mouth + 1.5 * yawn,
        smile: pose.smile * (1 - yawn),
        pitch: pose.pitch - 0.16 * yawn,
        // 쓰다듬으면 그르렁거린다.
        tall: pose.tall * (1 + 0.005 * pet * Math.sin(time * 75)),
      };
      if (!still) {
        const speed = (pose.lift - flop.lift) / now.gap;
        flop.v += (speed - flop.speed) * 1.5;
        flop.v += (-210 * flop.x - 8.5 * flop.v) * now.gap;
        flop.x = Math.max(-0.5, Math.min(0.5, flop.x + flop.v * now.gap));
        flop.lift = pose.lift;
        flop.speed = speed;
        pose = { ...pose, pitch: pose.pitch + flop.x * 0.3 };
      }
      // 고개가 먼저 많이 돌고 몸은 조금만 따라간다.
      const sag = 0.55 * pet + 0.5 * yawn + 0.9 * flop.x;
      const raise = Math.max(
        0,
        Math.min(1, body.raise + pet * 0.5 - flop.x * 0.6),
      );

      gl.uniform1f(at.uPixel, 3.6 / canvas.width);
      const turn = turnOf(part(pose, 0.34));
      const head = turnOf(part(pose, 0.8));
      gl.uniformMatrix3fv(at.uTurn, false, turn);
      gl.uniformMatrix3fv(at.uHead, false, head);
      gl.uniform1f(at.uTall, pose.tall);
      gl.uniform1f(at.uLift, pose.lift);
      gl.uniform1f(at.uLean, swing[0] * 0.1);
      gl.uniform2f(at.uSwing, swing[0], swing[1]);
      gl.uniform3f(
        at.uHandL,
        ...settlePaw(-1, pawOf(-1, pose.armL, 0), body, now.since),
      );
      gl.uniform3f(
        at.uHandR,
        ...settlePaw(1, pawOf(1, pose.armR, pose.reach), body, now.since),
      );
      gl.uniform3fv(
        at.uTail,
        tailOf({ ...body, raise }, still ? 0 : time, swing[0] * 0.5),
      );
      gl.uniform2f(at.uEarL, body.earL + sag * 0.5, body.foldL + sag * 0.4);
      gl.uniform2f(at.uEarR, body.earR + sag * 0.5, body.foldR + sag * 0.4);
      gl.uniform3f(at.uPoke, poke.x, poke.y, poke.depth);
      gl.uniform1f(at.uGlass, pose.glass);
      gl.uniform2f(at.uLook, look[0], look[1]);
      gl.uniform1f(at.uPupil, body.pupil + 0.12 * now.close);
      gl.uniform1f(at.uOpen, pose.open);
      gl.uniform1f(at.uArc, pose.arc);
      gl.uniform1f(at.uSmile, pose.smile);
      gl.uniform1f(at.uMouth, pose.mouth);
      gl.uniform1f(at.uWorry, pose.worry);
      gl.uniform1f(at.uFur, furry ? 1 : 0);
      gl.uniform1f(at.uSlit, 1 - Math.min(1, now.close + (body.pupil - 1) * 4));
      if (furry) {
        const lean = swing[0] * 0.1;
        gl.uniform3fv(
          at.uWhisk,
          WHISKERS.flatMap(([x, y, z], i) =>
            onScreen(
              // 끝으로 갈수록 뛰는 움직임에 늦게 따라온다.
              [x, y - flop.x * 0.22 * (i % 3), z],
              { turn, head, tall: pose.tall, lift: pose.lift, lean },
            ),
          ),
        );
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

type Stance = {
  turn: number[];
  head: number[];
  tall: number;
  lift: number;
  lean: number;
};
type Spot = [number, number, number];

// 셰이더의 회전을 거꾸로 돌린다.
const undo = (m: number[], p: Spot, pivot: number): Spot => {
  const v = [p[0], p[1] - pivot, p[2]] as const;
  const dot = (c: number) => m[c]! * v[0] + m[c + 1]! * v[1] + m[c + 2]! * v[2];
  return [dot(0), dot(3) + pivot, dot(6)];
};

// 고개의 점이 화면의 어디에 보이는지 구한다. 셰이더의 unsquash와 카메라를 거꾸로 따라간다.
function onScreen(point: Spot, { turn, head, tall, lift, lean }: Stance) {
  const [x, y, z] = undo(turn, undo(head, point, -0.2), -0.85);
  const high = Math.max(y + 1.02, 0);
  const wide = 1 / Math.sqrt(tall);
  const wx = (x + lean * high * high) * wide;
  const wy = (y + 1.02) * tall - 1.02 + lift;
  const wz = z * wide;
  // 눈은 (0, 0.7, 9)에 있고 z가 0인 판을 본다.
  const near = 9 / (9 - wz);
  return [wx * near, 0.7 + (wy - 0.7) * near, wz];
}
