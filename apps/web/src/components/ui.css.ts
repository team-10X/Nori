import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';

// 공통 버튼. 화면마다 따로 만들지 않고 이 스타일을 가져다 쓴다.
export const button = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: vars.size.control,
  padding: `0 ${vars.space.lg}`,
  borderRadius: vars.radius.md,
  border: 0,
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 700,
  cursor: 'pointer',
  transition: 'transform 0.1s ease, opacity 0.15s ease',
  selectors: {
    '&:active:not(:disabled)': { transform: 'scale(0.98)' },
    '&:disabled': { opacity: 0.45, cursor: 'default' },
  },
});

export const buttonPrimary = style([
  button,
  { background: vars.color.primary, color: vars.color.primaryText },
]);

export const buttonSecondary = style([
  button,
  { background: vars.color.surfaceMuted, color: vars.color.text },
]);

// 등록·저장·확인처럼 내용을 확정하는 버튼(검은 바탕). 화면 이동에는 buttonPrimary를 쓴다.
export const buttonInk = style([
  button,
  { background: vars.color.ink, color: vars.color.primaryText },
]);

export const buttonOutline = style([
  button,
  {
    border: `1px solid ${vars.color.primary}`,
    background: vars.color.surface,
    color: vars.color.primary,
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.surfaceSubtle },
    },
  },
]);

// 삭제·탈퇴처럼 되돌릴 수 없는 일에만 쓴다.
export const buttonDanger = style([
  button,
  {
    border: `1px solid ${vars.color.danger}`,
    background: vars.color.surface,
    color: vars.color.danger,
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.dangerBg },
    },
  },
]);

// 다시 시도·닫기·더 보기 같은 작은 알약 버튼
export const buttonPill = style([
  button,
  {
    minHeight: vars.size.touch,
    padding: '0 20px',
    border: `1px solid ${vars.color.border}`,
    borderRadius: vars.radius.pill,
    background: vars.color.surface,
    color: vars.color.text,
    fontSize: 14,
    fontWeight: 500,
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.surfaceSubtle },
    },
  },
]);

// 화면 낭독기만 읽는 글
export const visuallyHidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

// 공통 상태 뱃지(행사 상태)
const badgeBase = style({
  display: 'inline-block',
  alignSelf: 'flex-start',
  padding: '2px 8px',
  borderRadius: vars.radius.sm,
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.5,
});

export const badge = styleVariants({
  ONGOING: [
    badgeBase,
    { background: vars.color.ongoingBg, color: vars.color.ongoing },
  ],
  UPCOMING: [
    badgeBase,
    { background: vars.color.upcomingBg, color: vars.color.upcoming },
  ],
  ENDED: [
    badgeBase,
    { background: vars.color.endedBg, color: vars.color.ended },
  ],
});
