import { createGlobalTheme } from '@vanilla-extract/css';

// 임시 디자인 토큰. 공통 디자인 시스템(색·타이포)이 확정되면 이 파일만 교체한다.
// 원칙: 색은 중립 회색 + 포인트색 하나, 상태색은 상태 표시에만 쓴다. 구분은 테두리보다 면 대비와 여백으로 한다.
export const vars = createGlobalTheme(':root', {
  color: {
    bg: '#ffffff',
    surface: '#ffffff',
    surfaceMuted: '#eceef2',
    surfaceSubtle: '#f8f9fb',
    text: '#1a1d23',
    textMuted: '#596273',
    border: '#e3e6eb',
    divider: '#edeff2',
    primary: '#2b4c7e',
    primaryText: '#ffffff',
    focus: '#4c7bd1',
    danger: '#b3261e',
    ongoing: '#1b7a4b',
    ongoingBg: '#e1f4e9',
    upcoming: '#96590a',
    upcomingBg: '#fcefd8',
    ended: '#596273',
    endedBg: '#eceef2',
    // 선택됨·확정 버튼과 별(본문 검정과 같은 값)
    ink: '#1a1d23',
    // 입력칸 바탕(댓글 입력칸과 같은 값)
    field: '#f4f5f7',
    // 위험 버튼에 마우스를 올린 면(로그인 오류 상자와 같은 값)
    dangerBg: '#fdecea',
    // 대화상자 뒤를 덮는 면과 토스트 바탕(둘 다 본문 검정에 투명도만 준 값)
    scrim: 'rgba(26, 29, 35, 0.35)',
    toast: 'rgba(26, 29, 35, 0.92)',
    // 달력에서 축제가 적은 날·중간·많은 날. 위에 본문 검정 글자를 얹는다.
    calendarLow: '#eceef2',
    calendarMid: '#dfe3e8',
    calendarHigh: '#b8c0ca',
  },
  space: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '40px' },
  radius: { sm: '8px', md: '12px', lg: '16px', pill: '999px' },
  // 누르는 요소의 최소 높이(터치 영역)
  // touch: 작은 버튼도 지켜야 하는 누르는 영역
  size: { control: '48px', chip: '40px', touch: '44px' },
  // panel: 계정 패널·떠 있는 안내·대화상자, toast: 화면 아래 안내
  shadow: {
    panel: '0 8px 28px rgba(0, 0, 0, 0.16)',
    toast: '0 6px 20px rgba(0, 0, 0, 0.2)',
  },
  // 떠 있는 안내는 카드 안의 하트보다 위, 고정 헤더(20)보다 아래에 둔다.
  zIndex: { popover: '10', toast: '80' },
  font: {
    body: "'Pretendard Variable', Pretendard, -apple-system, system-ui, sans-serif",
  },
});
