# 폴더 구조

- 목적 및 범위: 폴더마다 무엇이 있고 새 코드를 어디에 두는지 정한다. 앱 사이의 관계는 [ARCHITECTURE](ARCHITECTURE.md)에 있다.
- 담당 역할: 구조(홍균)
- 최종 갱신: 2026-12-31
- 합의 상태: 제안(D-009). 홍균의 구조를 기준으로 삼는 것은 합의(D-001)
- 구현 상태: 구현
- 검증 상태: 부분 검증(타입 검사, 빌드, 테스트로 확인)

## 최상위

```text
apps/
  web/        @nori/web       Next.js 웹
  server/     @nori/server    NestJS GraphQL API
  cron/       @nori/cron      수집·번역 명령
packages/
  database/   @nori/database  Prisma 스키마, 마이그레이션, createDatabase(url)
  graphql/    @nori/graphql   커밋된 schema.graphql
docs/                         번호 폴더 문서
.github/                      CI 워크플로, PR 템플릿
```

| 루트 파일             | 하는 일                                                                     |
| --------------------- | --------------------------------------------------------------------------- |
| `package.json`        | 루트 명령, pnpm과 Node 버전                                                 |
| `pnpm-workspace.yaml` | 워크스페이스 범위, 둘 이상이 함께 쓰는 버전(`catalog`), 설치 스크립트 허용  |
| `turbo.json`          | 작업 순서, 캐시, 작업에 넘기는 환경 변수                                    |
| `tsconfig.base.json`  | 앱과 패키지가 상속하는 TypeScript 설정                                      |
| `compose.yaml`        | 로컬 DB와 앱 컨테이너                                                       |
| `.env.example`        | `server`, `cron`, `database`의 환경 변수 이름. 웹은 `apps/web/.env.example` |
| `.oxlintrc.json`      | 린트 규칙. 앱별 예외도 여기에 둔다.                                         |

## `apps/server/src`

| 폴더           | 내용                                                          |
| -------------- | ------------------------------------------------------------- |
| `places/`      | 아이템 목록·상세, 검색, 달력, 근처 장소, 지역·분류의 이름     |
| `comments/`    | 댓글과 별점, 댓글 좋아요                                      |
| `auth/`        | Google 로그인과 세션                                          |
| `users/`       | 회원 정보                                                     |
| `health/`      | 상태 확인. `GET /api/health`와 쿼리 `health`                  |
| `common/`      | 여러 기능이 함께 쓰는 에러, 필터, 가드, 상수, 언어, 입력 검사 |
| `config/`      | 환경 변수 검사, CORS                                          |
| `prisma/db.ts` | `createDatabase`로 만든 DB 연결                               |
| `scripts/`     | `schema.graphql` 생성                                         |

## `apps/cron/src`

| 폴더           | 내용                                                                     |
| -------------- | ------------------------------------------------------------------------ |
| `tour-api/`    | TourAPI 호출, 재시도와 호출 수 상한, 응답을 우리 형식으로 변환           |
| `translation/` | Gemini 호출, 지시문, 번역 사전, 결과 검사                                |
| `sync/`        | 무엇을 받고 번역할지 고르고 DB에 저장                                    |
| `sample/`      | 개발용 샘플 데이터                                                       |
| `scripts/`     | 명령의 시작점. `package.json`의 `sync:*`, `translate:*`, `db:seed*`와 짝 |
| `config/`      | 환경 변수 검사                                                           |
| `prisma/db.ts` | `createDatabase`로 만든 DB 연결                                          |

## `apps/web/src`

| 폴더          | 내용                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`        | 라우트. `events`, `places`, `food`, `guide`, `recommend`, `login`, `mypage`, `privacy`, `auth/google`, 개발용 `dev/ui`, `dev/character`                   |
| `features/`   | 기능별 화면과 요청. `auth`, `calendar`, `character`, `chat`, `comments`, `companion`, `contents`, `guide`, `home`, `landing`, `likes`, `mypage`, `stamps` |
| `components/` | 여러 화면이 함께 쓰는 요소                                                                                                                                |
| `lib/`        | GraphQL 클라이언트, 화면 문구(`i18n/`), 에러 문구, 쿠키, 주소 계산                                                                                        |
| `styles/`     | 디자인 토큰, 전역 스타일                                                                                                                                  |
| `interfaces/` | 화면이 쓰는 타입                                                                                                                                          |
| `constants/`  | 아직 열지 않은 기능의 스위치                                                                                                                              |
| `proxy.ts`    | 닫힌 주소를 404로 돌리는 곳                                                                                                                               |
| `gql/`        | codegen이 만드는 타입                                                                                                                                     |

파일별 역할과 규칙은 [FRONTEND](../04_development/FRONTEND.md)에 있다. 테스트는 `apps/web/test/unit`에 둔다.

## `packages/database`

| 위치                                        | 내용                                                |
| ------------------------------------------- | --------------------------------------------------- |
| `src/prisma/contract.prisma`                | 스키마의 원본                                       |
| `src/prisma/contract.json`, `contract.d.ts` | 원본에서 생성한 파일                                |
| `src/index.ts`                              | `createDatabase(url)`, `Database` 타입, `and`, `or` |
| `migrations/app/`                           | 마이그레이션. 이름은 `시각_내용`                    |
| `migrations/snapshots/`                     | 마이그레이션이 가리키는 스키마 스냅샷               |
| `scripts/`                                  | 테스트 DB 준비, 빌드 뒤 타입 복사                   |

## 새 코드를 두는 곳

| 만들 것                  | 위치                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| 화면 한 곳에서 쓰는 요소 | 그 기능의 `apps/web/src/features/<기능>/`                                                       |
| 여러 화면이 쓰는 요소    | `apps/web/src/components/`                                                                      |
| 웹에서 API를 부르는 코드 | 그 기능의 `queries.ts`, `api.ts`, `mapper.ts`                                                   |
| GraphQL 쿼리나 뮤테이션  | `apps/server/src/<기능>/`의 resolver와 service                                                  |
| 테이블이나 칸            | `packages/database`의 `contract.prisma`와 새 마이그레이션                                       |
| TourAPI 기능의 호출      | `apps/cron/src/tour-api/`                                                                       |
| 수집·번역 명령           | `apps/cron/src/scripts/`, 두 `package.json`과 `turbo.json`                                      |
| 환경 변수                | 앱의 `config`, `.env.example`, `turbo.json`, [ENVIRONMENT](../06_infrastructure/ENVIRONMENT.md) |
| 문서                     | [문서 가이드](../08_collaboration/DOCUMENTATION_GUIDE.md)의 분류                                |

## import 규칙

- `server`와 `cron`은 앱 안의 다른 폴더를 `#src/*`, `#config`, `#prisma/*`로 부른다. 확장자는 `.js`로 적는다. `server`에는 `#constants`, `#errors`, `#filters`, `#guards`가 더 있다.
- 이 별칭은 타입 검사 때 `src`를, 실행할 때 `dist`를 가리킨다. 테스트는 `vitest.config.ts`가 `src`로 돌린다.
- `web`은 `apps/web/src`를 `@/`로 부른다. 확장자는 적지 않는다.
- 별칭을 더하면 `package.json`의 `imports`와 `vitest.config.ts`를 함께 고친다.
- 패키지는 이름(`@nori/database`)으로만 부른다. 다른 패키지의 `src`를 경로로 부르지 않는다.

## 생성 파일

손으로 고치지 않는다. 목록과 충돌을 푸는 방법은 [CONTRIBUTING](../08_collaboration/CONTRIBUTING.md#충돌-방지)에 있다.

| 파일                              | 다시 만드는 명령                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| `packages/graphql/schema.graphql` | `pnpm schema:generate`. 개발 서버(`NODE_ENV=development`)가 켜질 때도 갱신된다.      |
| `contract.json`, `contract.d.ts`  | `pnpm --filter @nori/database contract:emit`                                         |
| `apps/web/src/gql/`               | `pnpm --filter @nori/web codegen`. 위 스키마 파일을 읽으므로 API를 켜지 않아도 된다. |

## 관련 문서와 출처

- [기술 스택](TECH_STACK.md), [결정 기록 D-009](../08_collaboration/DECISIONS.md)
- `홍균:docs/ARCHITECTURE.md`, `하경:docs/architecture.md`([보관 목록](../09_archive/README.md))
