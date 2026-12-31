import type { ReactNode } from 'react';

// 네 분야를 나타내는 점토 느낌의 그림(자체 제작). 빛은 모두 왼쪽 위에서 온다.
function Clay({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 400 400"
      width="100%"
      height="100%"
      style={{ position: 'relative' }}
      aria-hidden
    >
      {children}
    </svg>
  );
}

function Ball({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <radialGradient id={id} cx="0.34" cy="0.26" r="0.85">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </radialGradient>
  );
}

// 축제: 붉은 천과 푸른 천을 이은 청사초롱
export function Lantern() {
  return (
    <Clay>
      <defs>
        <Ball id="lan-r" from="#ff8a72" to="#b3261e" />
        <Ball id="lan-b" from="#7fa8e8" to="#2b4c7e" />
        <Ball id="lan-w" from="#a56a43" to="#4a2a18" />
        <radialGradient id="lan-g">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffcf5c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="205" r="195" fill="url(#lan-g)" />
      <path
        d="M200 20v46"
        stroke="#4a2a18"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <rect x="138" y="58" width="124" height="26" rx="13" fill="url(#lan-w)" />
      <path
        d="M132 82h136c30 26 44 62 44 104H88c0-42 14-78 44-104z"
        fill="url(#lan-r)"
      />
      <path
        d="M88 186h224c0 46-14 84-44 110H132c-30-26-44-64-44-110z"
        fill="url(#lan-b)"
      />
      <ellipse cx="200" cy="186" rx="62" ry="58" fill="#ffe7a3" opacity="0.5" />
      <path
        d="M160 84c-18 60-18 150 0 210M240 84c18 60 18 150 0 210"
        stroke="#ffffff"
        strokeOpacity="0.28"
        strokeWidth="5"
        fill="none"
      />
      <rect
        x="138"
        y="292"
        width="124"
        height="24"
        rx="12"
        fill="url(#lan-w)"
      />
      <path
        d="M180 316v44M200 316v60M220 316v44"
        stroke="#ffcf5c"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <ellipse
        cx="136"
        cy="126"
        rx="12"
        ry="26"
        transform="rotate(24 136 126)"
        fill="#ffffff"
        opacity="0.5"
      />
    </Clay>
  );
}

// 여행: 바다 위로 솟은 봉우리와 해
export function Peak() {
  return (
    <Clay>
      <defs>
        <Ball id="pk-s" from="#ffe08a" to="#f2801f" />
        <Ball id="pk-m" from="#7fd0a8" to="#1f6b52" />
        <Ball id="pk-n" from="#b5ecc9" to="#3a9a74" />
        <Ball id="pk-w" from="#a8d8ff" to="#3f7fd0" />
      </defs>
      <circle cx="282" cy="124" r="66" fill="url(#pk-s)" />
      <path
        d="M34 300C70 190 118 92 160 88c30-3 44 40 66 44 20 4 30-14 48 6 34 38 66 96 92 162z"
        fill="url(#pk-m)"
      />
      <path
        d="M20 306c26-54 66-84 104-80 46 5 60 46 104 80z"
        fill="url(#pk-n)"
      />
      <path
        d="M10 312c0-24 24-30 46-20 20 9 34 9 52 0s36-9 54 0 36 9 54 0 36-9 54 0 34 9 54 0c24-11 66-6 66 20 0 40-26 62-62 62H72c-36 0-62-22-62-62z"
        fill="url(#pk-w)"
      />
      <path
        d="M66 334c16-10 30-10 46 0s30 10 46 0M218 344c16-10 30-10 46 0s30 10 46 0"
        stroke="#ffffff"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
        opacity="0.75"
      />
      <ellipse
        cx="140"
        cy="128"
        rx="10"
        ry="24"
        transform="rotate(26 140 128)"
        fill="#ffffff"
        opacity="0.45"
      />
    </Clay>
  );
}

// 음식점: 고명을 올린 비빔밥 그릇
export function Bowl() {
  return (
    <Clay>
      <defs>
        <Ball id="bw-o" from="#6a6f7c" to="#1a1d23" />
        <Ball id="bw-y" from="#fff0a8" to="#f0a81c" />
        <Ball id="bw-g" from="#a5dc8a" to="#3d8a3a" />
        <Ball id="bw-c" from="#ffb27a" to="#e0601c" />
        <Ball id="bw-r" from="#ff8a72" to="#b3261e" />
        <Ball id="bw-w" from="#ffffff" to="#e8dfcf" />
      </defs>
      <path
        d="M140 92c-16-20 16-34 0-58M200 80c-16-20 16-34 0-58M260 92c-16-20 16-34 0-58"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
        opacity="0.8"
      />
      <ellipse cx="200" cy="186" rx="168" ry="66" fill="url(#bw-w)" />
      <ellipse cx="112" cy="168" rx="58" ry="38" fill="url(#bw-g)" />
      <ellipse cx="288" cy="168" rx="58" ry="38" fill="url(#bw-c)" />
      <ellipse cx="164" cy="212" rx="60" ry="32" fill="url(#bw-r)" />
      <ellipse cx="246" cy="212" rx="58" ry="32" fill="url(#bw-g)" />
      <ellipse cx="200" cy="164" rx="62" ry="42" fill="url(#bw-w)" />
      <circle cx="200" cy="154" r="28" fill="url(#bw-y)" />
      <path
        d="M24 190c0 26 80 50 176 50s176-24 176-50c6 96-50 176-120 182H144C74 366 18 286 24 190z"
        fill="url(#bw-o)"
      />
      <path
        d="M58 254c10 40 34 70 62 84"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />
    </Clay>
  );
}

// 카페: 색동 띠를 두른 잔
export function Cup() {
  return (
    <Clay>
      <defs>
        <Ball id="cp-w" from="#ffffff" to="#d9d2c4" />
        <Ball id="cp-c" from="#c98a58" to="#6b3a1c" />
        <clipPath id="cp-k">
          <path d="M70 150h220l-14 150c-3 34-28 56-62 56h-68c-34 0-59-22-62-56z" />
        </clipPath>
        <linearGradient id="cp-s" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path
        d="M146 96c-16-20 16-34 0-58M210 96c-16-20 16-34 0-58"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M284 190c44-14 74 8 70 46-4 40-44 60-86 52"
        stroke="#e4ddcf"
        strokeWidth="28"
        strokeLinecap="round"
        fill="none"
      />
      <g clipPath="url(#cp-k)">
        <rect x="60" y="140" width="240" height="230" fill="url(#cp-w)" />
        <rect x="60" y="222" width="240" height="16" fill="#d8433b" />
        <rect x="60" y="238" width="240" height="16" fill="#f2b63c" />
        <rect x="60" y="254" width="240" height="16" fill="#3a9a74" />
        <rect x="60" y="270" width="240" height="16" fill="#4c7bd1" />
        <rect x="60" y="140" width="240" height="230" fill="url(#cp-s)" />
      </g>
      <ellipse cx="180" cy="150" rx="110" ry="36" fill="url(#cp-w)" />
      <ellipse cx="180" cy="152" rx="94" ry="27" fill="url(#cp-c)" />
      <path
        d="M180 170c-34-14-38-32-20-34 10-1 18 6 20 12 2-6 10-13 20-12 18 2 14 20-20 34z"
        fill="#fff3de"
      />
    </Clay>
  );
}
