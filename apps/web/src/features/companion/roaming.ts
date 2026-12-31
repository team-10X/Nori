import { useSyncExternalStore } from 'react';

// 캐릭터가 돌아다닐지. 브라우저에 기억한다.
const KEY = 'nori_companion_roaming';
const CHANGED = 'nori-companion-roaming';
// 저장소를 막아 두어도 지금 화면에서는 바뀌게 한다.
let fallback = true;

const read = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? saved === 'on' : fallback;
  } catch {
    return fallback;
  }
};

const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGED, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener('storage', notify);
  };
};

export const useRoaming = () =>
  useSyncExternalStore(subscribe, read, () => true);

export function saveRoaming(on: boolean) {
  fallback = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // 기억하지 못해도 아래 알림으로 화면은 바뀐다.
  }
  window.dispatchEvent(new Event(CHANGED));
}
