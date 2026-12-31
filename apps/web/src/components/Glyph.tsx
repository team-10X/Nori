import type { ReactNode } from 'react';

export type GlyphName =
  | 'bowl'
  | 'grill'
  | 'skewer'
  | 'greens'
  | 'cup'
  | 'cake'
  | 'tea'
  | 'hanok'
  | 'lantern'
  | 'mountain'
  | 'wave';

// 사진이 없는 자리에 쓰는 그림(자체 제작). 색은 두 가지만 쓴다.
const SHAPES: Record<GlyphName, ReactNode> = {
  bowl: (
    <>
      <path d="M6 24h36a18 16 0 0 1-11 15v3H17v-3A18 16 0 0 1 6 24z" />
      <path
        d="M17 17c-3-4 3-5 0-9M25 17c-3-4 3-5 0-9M33 17c-3-4 3-5 0-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  grill: (
    <>
      <path d="M8 12c8-5 20-4 29 1 6 4 4 12-3 12-9 0-14 3-21 1C6 24 3 16 8 12z" />
      <path
        d="M14 17q9-4 20 1M5 34h38M11 34l-3 9M37 34l3 9"
        fill="none"
        stroke="var(--glyph-line)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  skewer: (
    <>
      <path
        d="M8 42 40 8"
        stroke="var(--glyph-line)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect
        x="9"
        y="25"
        width="13"
        height="11"
        rx="5"
        transform="rotate(-45 15 31)"
      />
      <rect
        x="18"
        y="16"
        width="13"
        height="11"
        rx="5"
        transform="rotate(-45 24 22)"
      />
      <rect
        x="27"
        y="7"
        width="13"
        height="11"
        rx="5"
        transform="rotate(-45 33 13)"
      />
    </>
  ),
  greens: (
    <>
      <path d="M24 42C8 38 5 22 9 8c14 2 20 14 15 34z" />
      <path d="M26 42c-2-14 3-24 16-26 3 13-3 24-16 26z" opacity="0.7" />
    </>
  ),
  cup: (
    <>
      <path d="M8 17h26v14a10 10 0 0 1-10 10h-6A10 10 0 0 1 8 31z" />
      <path
        d="M34 21h3a5 5 0 0 1 0 11h-4M17 11V6M25 11V6"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </>
  ),
  cake: (
    <>
      <path d="M6 26 40 14v10L6 28z" opacity="0.7" />
      <path d="M6 28h35v13H6z" />
      <path d="M6 34h35" stroke="var(--glyph-line)" strokeWidth="3" />
      <circle cx="30" cy="11" r="4.5" />
    </>
  ),
  tea: (
    <>
      <path d="M12 22h24c4 12-3 20-12 20S8 34 12 22z" />
      <path
        d="M36 27l8-6M17 18q7-6 14 0z"
        stroke="currentColor"
        strokeWidth="4"
      />
      <circle cx="24" cy="11" r="3" />
    </>
  ),
  hanok: (
    <>
      <path d="M3 22c6 0 9-4 12-10h18c3 6 6 10 12 10l-3 5H6z" />
      <path d="M10 29h28v13H10z" opacity="0.7" />
      <path d="M20 31h8v11h-8z" fill="var(--glyph-line)" />
    </>
  ),
  lantern: (
    <>
      <path d="M13 14h22v20H13z" />
      <path d="M13 24h22v10H13z" fill="var(--glyph-line)" opacity="0.6" />
      <path
        d="M10 12h28M10 36h28M24 5v6M24 37v7"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </>
  ),
  mountain: (
    <>
      <path d="M3 40 19 11q3-4 6 0l20 29z" />
      <path d="M16 17l6-7 7 8-4 3-3-2-3 2z" fill="var(--glyph-line)" />
    </>
  ),
  wave: (
    <>
      <circle cx="34" cy="13" r="6" />
      <path d="M4 30q7-9 14 0t14 0 12 0v12H4z" />
    </>
  ),
};

export function Glyph({
  name,
  className,
}: {
  name: GlyphName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      {SHAPES[name]}
    </svg>
  );
}
