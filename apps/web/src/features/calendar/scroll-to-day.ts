import { MOBILE_QUERY } from '@/styles/layout';

export const DAY_SECTION_ID = 'day-festivals';

// 고정 헤더에 가려지지 않을 만큼
const HEADER_HEIGHT = 80;
// 날짜와 축제 수, 목록의 첫 줄을 합친 높이쯤
const FIRST_ROW_HEIGHT = 380;

// 날짜를 누른 뒤 그날의 축제가 보이게 화면을 내린다.
// 휴대폰에서는 화면의 맨 위에 놓고, 더 넓은 화면에서는 첫 줄이 보일 만큼만 내린다.
export function scrollToDay() {
  const section = document.getElementById(DAY_SECTION_ID);
  if (!section) return;
  const top = section.getBoundingClientRect().top - HEADER_HEIGHT;
  const hidden = top + HEADER_HEIGHT + FIRST_ROW_HEIGHT - window.innerHeight;
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const isMotionReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  window.scrollBy({
    top: isMobile ? top : Math.min(top, Math.max(hidden, 0)),
    behavior: isMotionReduced ? 'instant' : 'smooth',
  });
}
