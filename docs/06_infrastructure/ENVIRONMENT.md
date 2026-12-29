# 환경 변수와 로컬 실행 환경

- 목적 및 범위: 앱이 읽는 환경 변수와 파일, 로컬 포트를 바꾸는 방법을 적는다. 컨테이너로 띄우는 방법은 [DEPLOYMENT](DEPLOYMENT.md)에 있다.
- 담당 역할: 구조(홍균), 백엔드(하경), 웹(경래)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 부분 검증(커밋 `cd80f8b`의 코드와 설정을, 웹의 변수는 `8c27773`의 코드를 읽어 확인. 변수마다 실행해 보지는 않음)

값은 적지 않는다. 이름의 정본은 루트 `.env.example`과 `apps/web/.env.example`이다.

## 파일

| 파일                  | 읽는 곳                                                            | 만드는 방법                                       |
| --------------------- | ------------------------------------------------------------------ | ------------------------------------------------- |
| `.env`                | `server`, `cron`, `packages/database`, 테스트 설정, `compose.yaml` | `cp .env.example .env`                            |
| `apps/web/.env.local` | `web`(`next dev`, `next build`)                                    | 기본값을 바꿀 때만 `apps/web/.env.example`을 복사 |

- 두 파일 모두 Git과 Docker 이미지에서 제외된다.
- 앱에 전달된 셸이나 CI의 변수는 파일보다 우선한다. 단, 루트의 `pnpm dev`처럼 turbo로 도는 명령에는 `turbo.json`의 `globalEnv`와 그 작업의 `env`, `passThroughEnv`에 적은 변수만 전달된다.
- `PORT`는 `dev`의 목록에 없다. `PORT=4001 pnpm dev`로는 바뀌지 않으므로 `.env`를 고치거나 `PORT=4001 pnpm --filter @nori/server dev`처럼 앱의 스크립트를 직접 실행한다.
- `server`와 `cron`은 켜질 때 값을 검사한다. 필요한 값이 없으면 이름을 출력하고 종료한다.

## 루트 `.env`

### 앱이 읽는 값

| 이름                   | 쓰는 앱                      | 필수                          | 기본값                                    | 내용                                                                                                                                                                                                     |
| ---------------------- | ---------------------------- | ----------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`             | `server`, `cron`             | 아니요                        | `development`                             | `production`이면 CORS 목록을 적용하고 쿠키에 `Secure`를 붙인다.                                                                                                                                          |
| `DATABASE_URL`         | `server`, `cron`, `database` | 예                            | 없음(예시 파일에 로컬용 값)               | PostgreSQL 주소                                                                                                                                                                                          |
| `PORT`                 | `server`                     | 예                            | 없음(예시 파일은 4000)                    | API가 여는 포트                                                                                                                                                                                          |
| `CORS_ORIGINS`         | `server`                     | 운영, 인가 코드로 로그인할 때 | 없음(예시 파일은 `http://localhost:3000`) | 허용할 웹 주소. 쉼표로 나눈다. 브라우저 요청은 개발에서 모두 허용한다. 인가 코드 로그인의 `redirectUri`는 개발에서도 이 목록으로 검사하므로, **값 없이 배포하면 그 로그인이 모두 `BAD_USER_INPUT`이다.** |
| `GOOGLE_CLIENT_ID`     | `server`                     | 로그인할 때                   | 빈 값                                     | Google OAuth 클라이언트 ID                                                                                                                                                                               |
| `GOOGLE_CLIENT_SECRET` | `server`                     | 인가 코드로 로그인할 때       | 빈 값                                     | Google OAuth 클라이언트 보안 비밀번호. 비밀 값                                                                                                                                                           |
| `TOUR_API_KEY`         | `cron`                       | 수집할 때                     | 빈 값                                     | TourAPI 인증키. 비밀 값                                                                                                                                                                                  |
| `TOUR_API_CALL_LIMIT`  | `cron`                       | 아니요                        | 950                                       | 한 번 실행에서 TourAPI의 기능 하나를 부르는 횟수의 상한. 1 이상의 정수                                                                                                                                   |
| `GEMINI_API_KEY`       | `cron`                       | 번역할 때                     | 빈 값                                     | Gemini 키. 비밀 값                                                                                                                                                                                       |
| `GEMINI_MODEL`         | `cron`                       | 아니요                        | `gemini-3.5-flash-lite`                   | 번역 모델                                                                                                                                                                                                |

키를 발급하는 방법은 [API_KEY_SETUP](../03_data/API_KEY_SETUP.md)에 있다.

### `compose.yaml`만 읽는 값

| 이름                     | 기본값         | 내용                                 |
| ------------------------ | -------------- | ------------------------------------ |
| `DB_PORT`                | 5433           | 내 컴퓨터에서 여는 DB 포트           |
| `WEB_PORT`               | 3000           | 내 컴퓨터에서 여는 웹 컨테이너 포트  |
| `SERVER_PORT`            | 4000           | 내 컴퓨터에서 여는 API 컨테이너 포트 |
| `CONTAINER_DATABASE_URL` | compose의 `db` | 컨테이너에서 보는 DB 주소            |

`CORS_ORIGINS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOUR_API_KEY`, `TOUR_API_CALL_LIMIT`, `GEMINI_API_KEY`, `GEMINI_MODEL`은 쓰는 앱의 컨테이너에도 전달된다. `CORS_ORIGINS`가 비어 있으면 compose는 `http://localhost:<WEB_PORT>`를 넣는다. `WEB_PORT`를 바꿨다면 `CORS_ORIGINS`도 같은 포트로 맞춘다. `DATABASE_URL`은 전달되지 않는다. `localhost`가 컨테이너 자신을 가리키기 때문이다.

## 웹 `apps/web/.env.local`

모두 없어도 개발 서버는 켜진다.

| 이름                      | 읽는 때              | 기본값                              | 내용                                                                          |
| ------------------------- | -------------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| `NEXT_PUBLIC_GRAPHQL_URL` | **빌드할 때 박힌다** | `http://localhost:4000/api/graphql` | API 주소. 지금은 Next.js 서버만 쓴다.                                         |
| `SITE_URL`                | 빌드와 실행          | `http://localhost:3000`             | 메타 정보와 사이트맵에 쓰는 주소. 미리 만든 화면에는 빌드할 때의 값이 남는다. |
| `API_URL`                 | 실행                 | 없음                                | 웹 서버가 API를 부르는 주소. 있으면 `NEXT_PUBLIC_GRAPHQL_URL`보다 먼저 쓴다.  |
| `APP_ORIGIN`              | 실행                 | 요청의 주소                         | 로그인하고 돌아올 웹 주소. 프록시 뒤에서 주소가 달라질 때 쓴다.               |
| `GOOGLE_CLIENT_ID`        | 실행                 | 없음                                | 루트 `.env`의 값과 같은 ID. 웹은 루트 파일을 읽지 않으므로 따로 넣는다.       |

`NEXT_PUBLIC_`으로 시작하는 값은 브라우저에 그대로 보인다. 비밀 값을 넣지 않는다.

## 포트를 바꿀 때

| 바꿀 것             | 고칠 곳                                                                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DB(기본 5433)       | `.env`의 `DB_PORT`와 `DATABASE_URL`의 포트를 함께 바꾼다.                                                                                                                                                                                                                 |
| 개발 서버 API(4000) | `.env`의 `PORT`, `apps/web/.env.local`의 `NEXT_PUBLIC_GRAPHQL_URL`                                                                                                                                                                                                        |
| 개발 서버 웹(3000)  | `pnpm --filter @nori/web dev --port 3001`처럼 실행한다. `.env`의 `CORS_ORIGINS`와 `apps/web/.env.local`의 `SITE_URL`도 같은 포트로 맞추고 서버를 다시 켠다. `CORS_ORIGINS`가 다르면 인가 코드 로그인이 거절된다([AUTH](../04_development/AUTH.md#redirecturi-허용-규칙)). |
| 컨테이너의 웹과 API | `.env`의 `WEB_PORT`, `SERVER_PORT`. `WEB_PORT`를 바꾸면 `CORS_ORIGINS`도 맞춘다. 웹 이미지에 주소가 박히므로 다시 빌드한다.                                                                                                                                               |

## 변수를 더할 때

1. 앱의 `src/config/config.ts`에서 읽고 검사한다. 웹은 쓰는 곳에서 읽는다.
2. `.env.example`에 이름과 설명만 더한다.
3. `turbo.json`에서 그 변수를 쓰는 작업에 이름을 더한다. 적지 않으면 셸이나 CI에서 준 값이 작업에 전달되지 않는다. `PORT`는 예외로 `dev`에 넣지 않는다. `web`과 `server`가 같은 포트를 읽게 된다.
4. 컨테이너에서 필요하면 `compose.yaml`에 더한다.
5. 테스트에 실제 값이 섞이지 않게 `vitest.config.ts`의 `testEnv`에 더한다.
6. 이 문서의 표를 고친다.

## 남은 작업 및 제약

- 배포 환경에 비밀 값을 넣는 방법은 정하지 않았다.

## 관련 문서와 출처

- 코드: `apps/server/src/config/`, `apps/cron/src/config/`, `apps/web/src/lib/`, `packages/database/prisma.config.ts`
- `하경:docs/environment.md`([보관 목록](../09_archive/README.md))
