'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Character } from '@/features/character/Character';
import type { CharacterMood } from '@/features/character/types';
import { useT } from '@/lib/i18n/client';
import * as styles from './Companion.css';
import {
  hopPath,
  hopPose,
  pickSpot,
  SETTLE_SECONDS,
  settleStretch,
  standingPoints,
  type Point,
  type Spot,
} from './motion';

const HOP_MS = 460;
const IDLE_MS = 3500;
const SLEEP_MS = 40000;
const WANDER_MS = 9000;
const TICK_MS = 350;
// 고정 헤더와 말풍선이 들어갈 높이
const TOP_ROOM = 210;

// 화면마다 거는 말. 앞에서부터 주소가 맞는 것을 쓴다.
const LINES: [prefix: string, line: string][] = [
  ['/events/calendar', '여행 날짜를 골라 보세요. 그날 축제를 보여 드릴게요!'],
  ['/events/', '궁금한 게 있으면 저한테 물어보세요!'],
  ['/events', '이번 주말에 갈 축제, 같이 찾아볼까요?'],
  ['/places/', '궁금한 게 있으면 저한테 물어보세요!'],
  ['/places', '어느 지역이 궁금하세요? 같이 골라 봐요!'],
  ['/guide', '교통카드나 긴급 전화도 알려 드려요!'],
  ['', '뭐 찾고 계세요? 제가 도와드릴게요!'],
];

const isTyping = () => {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
};

// 그 자리에 서면 가리게 되는 것의 무게. 누르는 것이 가장 무겁고 글, 사진 순이다.
function coverCost(at: Point, size: number, own: Element) {
  let cost = 0;
  for (const dx of [-0.42, 0, 0.42]) {
    for (const dy of [0.08, 0.5, 0.92]) {
      const hit = document
        .elementsFromPoint(at.x + dx * size, at.y - dy * size)
        .find((el) => !own.contains(el));
      if (!hit) continue;
      const control = hit.closest('a, button, input, textarea, select, label');
      // 카드 전체가 링크면 그 안의 빈 곳에는 서도 된다. 옆을 누르면 된다.
      if (control && control.clientHeight < size * 1.2) cost += 3;
      else if (
        [...hit.childNodes].some(
          (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
        )
      )
        cost += 2;
      else if (hit.closest('img, iframe, svg')) cost += 0.4;
    }
  }
  return cost;
}

type Props = {
  open: boolean;
  // 끄면 오른쪽 아래에 가만히 있는다.
  roaming: boolean;
  onPress: () => void;
};

// 화면을 콩콩 뛰어다니는 동반자(시안). 내용을 가리지 않는 자리에 서고,
// 사용자가 멈추면 보고 있던 곳 가까이 와서 갸웃하며 말을 건다. 누르면 도우미 창이 열린다.
export function Companion({ open, roaming, onPress }: Props) {
  const t = useT();
  const pathname = usePathname();
  const anchorRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);
  const speechRef = useRef<HTMLSpanElement>(null);
  const place = useRef<Point | null>(null);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [talking, setTalking] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const anchor = anchorRef.current;
    const button = buttonRef.current;
    const body = bodyRef.current;
    const shadow = shadowRef.current;
    if (!anchor || !button || !body || !shadow) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const size = () => button.offsetWidth;
    const corner = (): Point => ({
      x: window.innerWidth - size() * 0.5 - 16,
      y: window.innerHeight - 10,
    });

    let frame = 0;
    let moving = false;
    let pointer: Point | null = null;
    let lastInput = performance.now();
    let lastMove = lastInput;
    let settled = false;
    let checkSpot = false;
    // 주인공으로 나오는 구역이 있어 물러난 상태
    let away = Boolean(document.querySelector('[data-companion-stage]'));

    const draw = (at: Point, lift = 0, stretch = 1, lean = 0) => {
      place.current = at;
      anchor.style.transform = `translate(${at.x}px, ${at.y}px)`;
      // 세로로 늘어난 만큼 가로로 줄어 말랑해 보인다.
      body.style.transform = `translateY(${-lift}px) rotate(${lean}deg) scale(${1 / stretch}, ${stretch})`;
      shadow.style.transform = `scale(${1 - Math.min(lift / 160, 0.45)})`;
      anchor.style.visibility = 'visible';
    };

    const jump = (path: Point[], height: number) => {
      cancelAnimationFrame(frame);
      if (!path.length) return;
      moving = true;
      button.dataset.moving = 'true';
      let from = place.current ?? path[0]!;
      let step = 0;
      let start = 0;
      const run = (time: number) => {
        start ||= time;
        const progress = Math.min((time - start) / HOP_MS, 1);
        const to = path[step]!;
        const { travel, lift, stretch } = hopPose(progress);
        const dx = to.x - from.x;
        draw(
          { x: from.x + dx * travel, y: from.y + (to.y - from.y) * travel },
          // 마지막 한 번은 조금 더 높이 뛴다.
          lift * height * (step === path.length - 1 ? 1.12 : 0.94),
          stretch,
          Math.max(-10, Math.min(10, dx / 9)) * lift,
        );
        if (progress === 1) {
          from = to;
          step += 1;
          start = time;
        }
        if (step < path.length) {
          frame = requestAnimationFrame(run);
          return;
        }
        moving = false;
        button.dataset.moving = 'false';
        lastMove = performance.now();
        const settle = (now: number) => {
          const seconds = (now - time) / 1000;
          draw(from, 0, settleStretch(seconds));
          if (seconds < SETTLE_SECONDS) frame = requestAnimationFrame(settle);
        };
        frame = requestAnimationFrame(settle);
      };
      frame = requestAnimationFrame(run);
    };

    const goTo = (to: Point) => {
      if (reduced.matches) draw(to);
      else jump(hopPath(place.current ?? to, to), size() * 0.55);
    };

    const findSpot = (attention: Point, gap: number) => {
      const s = size();
      const spots: Spot[] = standingPoints(
        { width: window.innerWidth, height: window.innerHeight },
        s,
        TOP_ROOM,
      ).map((p) => ({ ...p, cost: coverCost(p, s, anchor) }));
      return pickSpot(spots, attention, gap);
    };

    const stays = () => open || !roaming || reduced.matches;

    // 처음에는 위에서 톡 떨어진다. 화면을 옮겨 다닐 때는 있던 자리에서 이어 간다.
    if (document.querySelector('[data-companion-stage]')) {
      place.current ??= corner();
      anchor.style.visibility = 'hidden';
    } else if (stays()) {
      if (place.current) goTo(corner());
      else draw(corner());
    } else if (!place.current) {
      const to = corner();
      draw({ x: to.x, y: -20 });
      jump([to], size());
    } else checkSpot = true;

    const wake = () => {
      lastInput = performance.now();
      if (!settled) return;
      settled = false;
      setTalking(false);
      setMood('idle');
    };

    const onPointer = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      // 캐릭터를 보러 온 마우스에는 자리를 피하지 않는다.
      if (event.target instanceof Node && button.contains(event.target)) return;
      wake();
    };
    const onScroll = () => {
      wake();
      checkSpot = true;
    };
    const onResize = () => {
      const at = place.current;
      if (!at || away) return;
      cancelAnimationFrame(frame);
      moving = false;
      button.dataset.moving = 'false';
      const edge = corner();
      draw(
        stays()
          ? edge
          : { x: Math.min(at.x, edge.x), y: Math.min(at.y, edge.y) },
      );
      checkSpot = true;
    };

    // 캐릭터가 주인공으로 나오는 구역(data-companion-stage)에서는 둘이 되지 않게 물러난다.
    const isStaged = () => {
      const stage = document.querySelector('[data-companion-stage]');
      return Boolean(
        stage &&
        stage.getBoundingClientRect().bottom > window.innerHeight * 0.4,
      );
    };
    // 누르려고 마우스가 다가왔으면 달아나지 않는다.
    const isReached = () => {
      const at = place.current;
      return Boolean(
        at &&
        pointer &&
        Math.hypot(pointer.x - at.x, pointer.y - (at.y - size() / 2)) <
          size() * 1.2,
      );
    };

    const tick = () => {
      if (document.hidden) return;
      if (isStaged() !== away) {
        away = !away;
        cancelAnimationFrame(frame);
        moving = false;
        button.dataset.moving = 'false';
        if (away) {
          anchor.style.visibility = 'hidden';
          wake();
        } else if (stays()) draw(corner());
        else {
          const to = corner();
          draw({ x: to.x, y: -20 });
          jump([to], size());
        }
      }
      const at = place.current;
      if (away || !at || moving || stays()) return;
      const now = performance.now();
      const quiet = now - lastInput;
      const attention = pointer ?? {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.6,
      };

      if (quiet > IDLE_MS) {
        if (settled) {
          if (quiet > SLEEP_MS) {
            setMood('sleep');
            setTalking(false);
          }
          return;
        }
        // 사용자가 멈췄다. 보고 있던 곳 옆으로 가서 갸웃한다.
        const spot = isReached() ? null : findSpot(attention, size() * 1.7);
        if (spot && Math.hypot(spot.x - at.x, spot.y - at.y) > size()) {
          goTo(spot);
          return;
        }
        settled = true;
        if (isTyping()) setMood('search');
        else {
          setMood('wonder');
          setTalking(true);
        }
        return;
      }

      // 스크롤이 끝났는데 내용을 가리고 있으면 비켜선다.
      if (checkSpot && quiet > 250) {
        checkSpot = false;
        if (coverCost(at, size(), anchor) > 1) {
          const spot = findSpot(at, 0);
          if (spot) goTo(spot);
        }
        return;
      }
      if (isReached()) return;
      if (now - lastMove > WANDER_MS && quiet > 600) {
        const spot = findSpot(
          {
            x: Math.random() * window.innerWidth,
            y: window.innerHeight * (0.4 + Math.random() * 0.6),
          },
          0,
        );
        lastMove = now;
        if (spot) goTo(spot);
      }
    };

    const timer = window.setInterval(tick, TICK_MS);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', wake);
    window.addEventListener('resize', onResize);
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      button.dataset.moving = 'false';
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', wake);
      window.removeEventListener('resize', onResize);
      setTalking(false);
      setMood('idle');
    };
  }, [open, roaming, pathname]);

  const line = t(LINES.find(([prefix]) => pathname.startsWith(prefix))![1]);
  const speaking = (talking || hovered) && !open;

  // 말풍선이 화면 밖으로 나가지 않게 옆으로 민다.
  useEffect(() => {
    const speech = speechRef.current;
    if (!speech || !place.current) return;
    const half = speech.offsetWidth / 2 + 12;
    const { x } = place.current;
    const shift =
      Math.max(half - x, 0) - Math.max(x + half - window.innerWidth, 0);
    speech.style.setProperty('--shift', `${shift}px`);
  }, [speaking, line]);

  return (
    <div ref={anchorRef} className={styles.anchor}>
      <span ref={shadowRef} className={styles.shadow} aria-hidden />
      {speaking && (
        <span ref={speechRef} className={styles.speech} aria-hidden>
          {line.split(/(?<= )/).map((word, i) => (
            <span
              key={`${line}-${i}`}
              className={styles.word}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              {word}
            </span>
          ))}
        </span>
      )}
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        onClick={onPress}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        aria-label={t('여행 도우미 열기')}
        aria-expanded={open}
      >
        <span ref={bodyRef} className={styles.body}>
          <Character mood={open ? 'search' : hovered ? 'hello' : mood} />
        </span>
      </button>
    </div>
  );
}
