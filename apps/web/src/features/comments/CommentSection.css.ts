import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';
import { buttonPrimary, buttonSecondary } from '@/components/ui.css';

export const section = style({ marginTop: vars.space.xl });

export const title = style({
  fontSize: 20,
  fontWeight: 700,
  letterSpacing: '-0.02em',
  marginBottom: vars.space.md,
});

// 목록 아래의 쓰는 칸(또는 쓸 수 없는 까닭)
export const form = style({ marginTop: 80 });

export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.md,
});

export const formButtons = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: vars.space.sm,
});

export const notice = style({
  padding: vars.space.lg,
  borderRadius: vars.radius.md,
  background: '#f4f5f7',
  lineHeight: 1.6,
  textAlign: 'center',
});

export const inlineLink = style({
  color: vars.color.text,
  fontWeight: 700,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
});

// Post·Save 버튼: 검정 바탕에 흰 글씨(비활성일 때는 공통 버튼처럼 흐려진다)
export const submit = style([
  buttonPrimary,
  { background: '#000000', color: '#ffffff' },
]);

export const error = style({ color: vars.color.danger, fontSize: 14 });

// 댓글은 구분선으로 나눈 두 열 목록이다(좁은 화면은 한 열).
export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: vars.space.md,
  // 모바일 1열 → 태블릿 2열 → PC(900px 이상) 3열
  '@media': {
    '(min-width: 600px)': {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: vars.space.lg,
    },
    '(min-width: 900px)': { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
  },
});

// 댓글 하나는 둥근 선 테두리 박스
export const item = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  padding: vars.space.lg,
  border: `1px solid ${vars.color.border}`,
  borderRadius: 20,
  background: vars.color.surface,
});

// 이름은 왼쪽, 더 보기(…) 메뉴는 오른쪽 끝
export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.sm,
  minHeight: 28,
});

// 이름 첫 글자 + 이름
export const authorRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  minWidth: 0,
});

export const avatarFallback = style({
  flexShrink: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: '50%',
  background: vars.color.surfaceMuted,
  color: vars.color.textMuted,
  fontSize: 13,
  fontWeight: 700,
});

export const author = style({
  fontWeight: 700,
  fontSize: 16,
  lineHeight: 1.3,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

// 이름 옆의 "내 댓글"
export const mine = style({
  flexShrink: 0,
  padding: '2px 8px',
  borderRadius: vars.radius.sm,
  background: vars.color.surfaceMuted,
  fontSize: 13,
  fontWeight: 600,
});

export const rating = style({ marginTop: 12 });

export const body = style({
  flex: 1,
  marginTop: vars.space.sm,
  minHeight: 48,
  lineHeight: 1.65,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});

// 왼쪽은 좋아요, 오른쪽은 날짜
export const foot = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.sm,
  marginTop: vars.space.md,
  fontSize: 14,
  color: vars.color.textMuted,
  fontVariantNumeric: 'tabular-nums',
});

// 하트와 수. 본인 댓글에서는 누를 수 없는 글자다.
export const likeCount = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  minHeight: 36,
});

globalStyle(`${likeCount} svg`, { width: 18, height: 18 });

// 누르는 영역은 44px로 넓히고, 아이콘은 카드의 왼쪽 선에 맞춘다.
export const likeButton = style([
  likeCount,
  {
    position: 'relative',
    marginLeft: -10,
    padding: '0 10px',
    border: 0,
    borderRadius: vars.radius.pill,
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    cursor: 'pointer',
    selectors: {
      '&::before': { content: '', position: 'absolute', inset: '-4px 0' },
      '&:hover': { background: vars.color.surfaceMuted },
    },
  },
]);

// 본인 댓글에만 보이는 … 메뉴(수정·삭제)
export const menu = style({ position: 'relative', flexShrink: 0 });

export const menuButton = style({
  listStyle: 'none',
  width: 32,
  height: 32,
  display: 'grid',
  placeItems: 'center',
  borderRadius: '50%',
  color: vars.color.textMuted,
  cursor: 'pointer',
  selectors: {
    '&::-webkit-details-marker': { display: 'none' },
    '&:hover': { background: vars.color.surfaceMuted },
  },
});

export const menuPanel = style({
  position: 'absolute',
  right: 0,
  top: 34,
  zIndex: 2,
  minWidth: 96,
  padding: 4,
  borderRadius: vars.radius.sm,
  border: `1px solid ${vars.color.border}`,
  background: vars.color.surface,
  boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
});

export const deleteButton = style({
  width: '100%',
  minHeight: 36,
  padding: `0 ${vars.space.sm}`,
  border: 0,
  borderRadius: 6,
  background: 'transparent',
  color: vars.color.danger,
  fontSize: 14,
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surfaceMuted },
    '&:disabled': { opacity: 0.5, cursor: 'default' },
  },
});

// 메뉴의 "Edit" 항목(삭제와 같은 모양, 글자색만 기본색)
export const editButton = style([deleteButton, { color: vars.color.text }]);

export const cancel = buttonSecondary;

// 수정한 댓글에 날짜 옆에 붙는 "(edited)"
export const edited = style({ marginLeft: vars.space.xs });

export const empty = style({
  color: vars.color.textMuted,
  padding: `${vars.space.lg} 0`,
  textAlign: 'center',
});
