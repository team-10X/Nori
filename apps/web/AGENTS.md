# apps/web 작업 안내

- 목적 및 범위: 웹 코드를 고칠 때만 필요한 규칙이다. 공통 규칙은 [루트 AGENTS](../../AGENTS.md)에 있다.
- 담당 역할: 웹(경래)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 해당 없음

먼저 [웹 코드 작성법](../../docs/04_development/FRONTEND.md)을 읽는다. 문구를 더하면 [화면 언어](../../docs/04_development/I18N.md)를, 모양을 고치면 [DESIGN](../../DESIGN.md)을 본다. 화면이나 주소를 바꾸면 [화면별 구성](../../docs/04_development/WEB_SCREENS.md)도 같은 PR에서 고친다.

## 지킬 것

- 브라우저에서 API를 직접 부르지 않는다. 조회는 서버 컴포넌트가, 쓰기와 "더 보기"는 서버 액션이 한다.
- 서버 액션은 받은 값을 다시 검사한다. 언어는 쿠키가 아니라 인자로 받는다.
- 회원마다 다른 값을 `'use cache'`에 넣지 않는다. `viewerHeaders()`를 쓰는 요청이 그렇다.
- 화면 문구는 `t()`로 쓰고 `src/lib/i18n/en.ts`에 영어를 함께 넣는다.
- `src/gql/`을 손으로 고치지 않는다. 요청문이나 스키마가 바뀌면 `pnpm --filter @nori/web codegen`을 실행하고 함께 커밋한다.
- 화면은 영어와 한국어, 데스크톱과 휴대폰 크기(375px)로 직접 열어 확인한다. 자동 테스트는 화면을 보지 않는다.

## 실행과 테스트

```bash
API_URL=http://localhost:4000/api/graphql pnpm --filter @nori/web dev
pnpm --filter @nori/web test
```

`API_URL`을 적어 어느 API에 붙는지 분명히 한다. 정하지 않으면 `NEXT_PUBLIC_GRAPHQL_URL`이나 기본값인 4000번 포트를 부르므로, 다른 작업 폴더에서 켠 API에 붙을 수 있다.

아래 두 블록은 `next dev`가 쓴다. 고치지 않는다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
