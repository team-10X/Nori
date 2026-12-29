import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from '@/styles/tokens.css';
import { MOBILE_GUTTER, MOBILE_QUERY } from '@/styles/layout';

const wrapBase = style({
  maxWidth: 480,
  margin: '0 auto',
  textAlign: 'center',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

// page: 화면 전체(404와 같은 배치), section: 구획 안
export const wrap = styleVariants({
  page: [
    wrapBase,
    {
      padding: `${vars.space.xl} ${vars.space.md}`,
      '@media': {
        [MOBILE_QUERY]: {
          paddingLeft: MOBILE_GUTTER,
          paddingRight: MOBILE_GUTTER,
        },
      },
    },
  ],
  section: [wrapBase, { padding: `${vars.space.lg} 0` }],
});

export const title = styleVariants({
  page: { fontSize: 24, fontWeight: 800 },
  section: { fontSize: 16, fontWeight: 700 },
});

export const text = styleVariants({
  page: { color: vars.color.textMuted },
  section: { color: vars.color.textMuted, fontSize: 15 },
});

export const titleGap = style({ marginTop: vars.space.sm });

export const action = styleVariants({
  page: { marginTop: vars.space.lg },
  section: { marginTop: vars.space.md },
});
