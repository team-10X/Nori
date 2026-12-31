'use client';

import { useEffect, useRef } from 'react';
import { Cat } from '@/features/chat/Cat';
import { lively, pastime, spring, wander } from './cat/motion';
import { createCatPainter } from './cat/painter';
import * as styles from './Character.css';
import { follow, poseOf } from './pose';
import type { CharacterMood, CharacterProps } from './types';

const MAX_PIXELS = 576;
const MIN_PIXELS = 192;
// 초당 40번보다 느리면 그림을 거칠게 바꿔 부드러움을 지킨다.
const SLOW_SECONDS = 0.025;
// 아주 빠른 화면(120Hz)에서도 초당 60번까지만 그린다. 휴대폰이 덜 뜨거워진다.
const FAST_GAP = 0.012;
const CALM_GAP = 0.03;
const CALM: CharacterMood[] = ['idle', 'sleep', 'sad', 'wonder', 'think'];
const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));

// 우리 캐릭터(시안): 원래 있던 검은 고양이를 입체로 옮겼다.
// 다른 화면은 이 컴포넌트만 부른다. 쓰는 법은 docs/05_enhancement/CHARACTER.md에 있다.
export function Character({
  coat = 'jelly',
  mood = 'idle',
  look = 'pointer',
  size,
  className,
}: CharacterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 그리는 반복은 한 번만 켜고, 바뀐 값은 여기서 읽는다.
  const wanted = useRef({ mood, look });
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    wanted.current = { mood, look };
    redraw.current?.();
  }, [mood, look]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const furry = coat === 'fur';
    let painter = createCatPainter(canvas, coat);
    if (!painter) {
      canvas.dataset.flat = 'true';
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let visible = true;
    let last = 0;
    let playing = wanted.current.mood;
    let since = 0;
    let pose = poseOf(playing, 0);
    let pixels = 0;
    let limit = MAX_PIXELS;
    let slow = 0;
    let ticked = 0;
    const pointer = { x: 0, y: 0, seen: false, moved: 0 };
    // 머리 위를 문지른 만큼 차오르고 멈추면 가라앉는다.
    const stroke = { far: 0, pet: 0 };
    const poke = { x: 0, y: 0, depth: 0, v: 0, held: false };
    const gaze = { x: 0, y: 0 };
    // 목도리와 꼬리는 몸이 움직인 만큼 뒤처져 흔들린다.
    const swing = { x: 0, y: 0, vx: 0, vy: 0 };
    const body = { x: 0, y: 0, vx: 0, vy: 0, known: false };
    // 표정이 바뀌거나 눌렸을 때 말랑하게 출렁인다.
    const jelly = { x: 0, v: 0 };
    // 고양이는 눌렀다 놓으면 용수철처럼 튀어 오른다.
    let popped = -1;
    // 뛰어오르고 떨어질 때 팔과 고개가 따라 움직인다.
    const drag = { arm: 0, turn: 0 };

    const draw = (time: number) => {
      if (!painter) return;
      const box = canvas.getBoundingClientRect();
      if (!box.width) return;
      const gap = last ? Math.min(time - last, 0.05) : 0.016;
      last = time;
      const now = wanted.current;
      if (now.mood !== playing) {
        playing = now.mood;
        since = time;
        jelly.v -= 1.5;
      }
      const act =
        furry && playing === 'idle' && stroke.pet < 0.1
          ? pastime(time - since)
          : { mood: playing, time: time - since };
      let goal = poseOf(act.mood, reduced.matches ? 0.8 : act.time);
      if (!reduced.matches) goal = lively(goal, act.mood, act.time);
      // 털 있는 고양이는 뼈가 있는 만큼 덜 납작해진다.
      if (furry) goal = { ...goal, tall: 1 + (goal.tall - 1) * 0.72 };
      pose = reduced.matches ? goal : follow(pose, goal, gap);

      // 커질 때만 다시 잡는다. 늘었다 줄 때마다 바꾸면 깜빡인다.
      const sharp = Math.min(Math.max(window.devicePixelRatio, 1.5), 2);
      const need = Math.min(limit, Math.ceil((box.width * sharp) / 48) * 48);
      if (need > pixels) {
        pixels = need;
        painter.resize(pixels);
      }

      let to = { x: pose.gazeX, y: pose.gazeY };
      if (now.look !== 'pointer') {
        to = {
          x: to.x + clamp(now.look.x, 1) * pose.free,
          y: to.y - clamp(now.look.y, 1) * pose.free,
        };
      } else if (pointer.seen && !reduced.matches) {
        const dx = pointer.x - (box.left + box.width / 2);
        const dy = pointer.y - (box.top + box.height * 0.6);
        const far = Math.max(Math.hypot(dx, dy), 1);
        const reach = Math.min(far / (box.width * 0.6), 1) * pose.free;
        to = { x: to.x + (dx / far) * reach, y: to.y - (dy / far) * reach };
      }
      // 한동안 마우스가 없으면 고양이는 스스로 둘러본다.
      if (
        now.look === 'pointer' &&
        !reduced.matches &&
        time - pointer.moved > 3
      ) {
        const idle = wander(time);
        to = {
          x: pose.gazeX + idle.x * pose.free,
          y: pose.gazeY + idle.y * pose.free,
        };
      }
      const ease = reduced.matches ? 1 : 1 - Math.exp(-11 * gap);
      gaze.x += (to.x - gaze.x) * ease;
      gaze.y += (to.y - gaze.y) * ease;

      const popping = (time - popped) / 0.62;
      const pop =
        popping > 0 && popping < 1 && !reduced.matches
          ? spring(popping, 0.5)
          : { lift: 0, tall: 1 };

      if (!reduced.matches) {
        const x = box.left + box.width / 2;
        const y = box.top - ((pose.lift + pop.lift) * box.height) / 3.6;
        const vx = body.known ? (x - body.x) / box.width / gap : 0;
        const vy = body.known ? (y - body.y) / box.width / gap : 0;
        const push = clamp(vx - body.vx, 6) * 2.4;
        const bump = clamp(vy - body.vy, 6) * 1.6;
        Object.assign(body, { x, y, vx, vy, known: true });
        const lag = 1 - Math.exp(-14 * gap);
        drag.arm += (clamp(vy * 0.13, 0.6) - drag.arm) * lag;
        drag.turn += (clamp(vx * 0.12, 0.38) - drag.turn) * lag;
        jelly.v += (-340 * jelly.x - (furry ? 11 : 7) * jelly.v) * gap;
        jelly.x = clamp(jelly.x + jelly.v * gap, furry ? 0.09 : 0.2);
        swing.vx += (-52 * swing.x - 5 * swing.vx) * gap - push * 0.5;
        swing.vy += (-46 * swing.y - 5 * swing.vy) * gap + bump * 0.4;
        swing.x = clamp(swing.x + swing.vx * gap, 0.7);
        swing.y = clamp(swing.y + swing.vy * gap, 0.45);
        // 누르는 동안 들어가 있다가 놓으면 출렁이며 돌아온다.
        poke.v +=
          (260 * ((poke.held ? (furry ? 0.1 : 0.2) : 0) - poke.depth) -
            13 * poke.v) *
          gap;
        poke.depth = clamp(poke.depth + poke.v * gap, 0.26);
        stroke.far = Math.max(0, stroke.far - gap * 0.55);
        stroke.pet +=
          (Math.min(1, Math.max(0, stroke.far - 0.5) * 1.6) - stroke.pet) *
          (1 - Math.exp(-7 * gap));
      }

      const tall = Math.min(
        Math.max(pose.tall * pop.tall * (1 + jelly.x), 0.62),
        1.35,
      );
      painter.paint(
        {
          ...pose,
          // 눈만이 아니라 고개도 조금 따라간다.
          yaw: pose.yaw + gaze.x * 0.27 + drag.turn,
          tall,
          // 귀 끝이 그림 밖으로 나가지 않는 높이까지만 뛴다.
          lift: Math.min(pose.lift + pop.lift, Math.max(0, 3.08 - 2.52 * tall)),
          armL: pose.armL + drag.arm,
          armR: pose.armR + drag.arm * (1 - pose.reach),
          pitch: pose.pitch - gaze.y * 0.13,
        },
        [gaze.x, gaze.y],
        [swing.x - pose.roll * 0.7, swing.y],
        {
          time,
          since: act.time,
          gap,
          mood: act.mood,
          still: reduced.matches,
          pet: stroke.pet,
          close: pointer.seen
            ? clamp(
                Math.max(
                  0,
                  1.6 -
                    Math.hypot(
                      pointer.x - (box.left + box.width / 2),
                      pointer.y - (box.top + box.height / 2),
                    ) /
                      box.width,
                ),
                1,
              )
            : 0,
          poke,
        },
      );
      canvas.dataset.ready = 'true';
    };

    const run = (ms: number) => {
      frame = requestAnimationFrame(run);
      const time = ms / 1000;
      // 탭을 바꾸는 등으로 한 번 크게 쉰 것은 세지 않는다.
      const beat = time - ticked;
      ticked = time;
      if (beat < 0.2) slow = Math.max(0, slow + (beat > SLOW_SECONDS ? 1 : -1));
      if (slow > 40 && pixels > MIN_PIXELS && painter) {
        slow = 0;
        limit = Math.max(MIN_PIXELS, Math.round(pixels * 0.72));
        pixels = limit;
        painter.resize(pixels);
      }
      // 가만히 있을 때는 초당 30번이면 충분하다.
      const still =
        CALM.includes(playing) &&
        wanted.current.mood === playing &&
        Math.abs(body.vx) + Math.abs(body.vy) < 0.3 &&
        Math.abs(jelly.v) < 0.1 &&
        stroke.pet < 0.05 &&
        !poke.held;
      if (time - last < (still ? CALM_GAP : FAST_GAP)) return;
      draw(time);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!visible || !painter) return;
      if (reduced.matches)
        frame = requestAnimationFrame((ms) => draw(ms / 1000));
      else frame = requestAnimationFrame(run);
    };
    redraw.current = () => {
      if (reduced.matches) start();
    };

    // 캐릭터 위라면 그리는 공간의 좌표를, 아니면 null을 돌려준다.
    const touched = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      if (x < 0.17 || x > 0.83 || y < 0.1 || y > 0.9) return null;
      return { x: (x - 0.5) * 3.6, y: 0.35 + (0.5 - y) * 3.6 };
    };
    const onPointer = (event: PointerEvent) => {
      const spot = touched(event);
      if (spot && pointer.seen && spot.y > 0) {
        const box = canvas.getBoundingClientRect();
        const moved =
          Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) /
          box.width;
        stroke.far = Math.min(1.5, stroke.far + Math.min(moved, 0.2));
      }
      if (spot && poke.held) Object.assign(poke, spot);
      pointer.moved = event.timeStamp / 1000;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = true;
    };
    const onPress = (event: PointerEvent) => {
      onPointer(event);
      const spot = touched(event);
      if (!spot) return;
      jelly.v -= 2.6;
      Object.assign(poke, spot, { held: true });
    };
    const onRelease = () => {
      if (poke.held) popped = last;
      poke.held = false;
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      painter = null;
      // 평면 그림으로 돌아간다.
      delete canvas.dataset.ready;
    };
    const onRestored = () => {
      painter = createCatPainter(canvas, coat);
      pixels = 0;
      start();
    };
    // 보이지 않을 때는 그리지 않는다.
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      last = 0;
      body.known = false;
      start();
    });
    watcher.observe(canvas);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPress, { passive: true });
    window.addEventListener('pointerup', onRelease);
    window.addEventListener('pointercancel', onRelease);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    reduced.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(frame);
      redraw.current = null;
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPress);
      window.removeEventListener('pointerup', onRelease);
      window.removeEventListener('pointercancel', onRelease);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      reduced.removeEventListener('change', start);
      painter?.dispose();
    };
  }, [coat]);

  return (
    <span
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{ width: size ?? '100%' }}
      aria-hidden
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <span className={styles.flat}>
        <Cat />
      </span>
    </span>
  );
}
