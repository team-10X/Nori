# 컨테이너 실행과 배포

- 목적 및 범위: `compose.yaml`로 앱을 띄우는 방법과 이미지의 구성을 적는다. 배포 대상은 정하지 않았다.
- 담당 역할: 구조(홍균). 배포 담당은 미정
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(이미지와 compose) / 보류(배포 대상)
- 구현 상태: 진행 중(로컬 컨테이너는 구현, 서버 배포는 미착수)
- 검증 상태: 부분 검증(`GET /api/health`가 200인 것을 확인. `server`와 `web` 이미지를 빌드해 화면을 확인([QA_RESULTS](../07_testing/QA_RESULTS.md)). `migrate`와 `cron`을 포함한 전체 순서는 미확인)

## 서비스

| 서비스    | 하는 일                      | 켜지는 때                                 | 내 컴퓨터의 포트         |
| --------- | ---------------------------- | ----------------------------------------- | ------------------------ |
| `db`      | PostgreSQL 17                | `docker compose up`                       | `DB_PORT`(기본 5433)     |
| `server`  | GraphQL API                  | `docker compose up`. `db`가 준비된 뒤     | `SERVER_PORT`(기본 4000) |
| `web`     | 웹                           | `docker compose up`. `server`가 준비된 뒤 | `WEB_PORT`(기본 3000)    |
| `migrate` | 마이그레이션을 적용하고 종료 | 직접 실행할 때만(profile `migrate`)       | 없음                     |
| `cron`    | 수집·번역을 한 번 하고 종료  | 직접 실행할 때만(profile `cron`)          | 없음                     |

포트는 모두 `127.0.0.1`에만 연다. 다른 기기에서는 접속할 수 없다.

`server`는 `GET /api/health`로 준비되었는지 확인한다. 서버가 DB를 조회할 수 있으면 200, 아니면 503이다. 이 확인을 통과해야 `web`이 켜진다.

## 처음 실행

루트에 `.env`가 있어야 한다([ENVIRONMENT](ENVIRONMENT.md)).

```bash
docker compose up -d db              # DB만 켠다
docker compose run --rm migrate      # 테이블을 만든다
docker compose up -d server web      # 이미지를 빌드하고 API와 웹을 켠다
```

웹은 <http://localhost:3000>, API는 <http://localhost:4000/api/graphql>이다. 개발 서버(`pnpm dev`)와 포트가 같으므로 둘 중 하나만 켠다.

## 자주 쓰는 명령

| 할 일                          | 명령                                                                |
| ------------------------------ | ------------------------------------------------------------------- |
| 코드를 바꾼 뒤 다시 빌드       | `docker compose up -d --build server web`                           |
| 상태와 로그                    | `docker compose ps`, `docker compose logs -f server`                |
| 새 마이그레이션 적용           | `docker compose build migrate` 뒤 `docker compose run --rm migrate` |
| 매일 갱신을 한 번 실행         | `docker compose run --rm cron`                                      |
| 다른 수집 명령                 | `docker compose run --rm cron node dist/scripts/sync-places.js`     |
| 컨테이너 내리기(데이터는 남음) | `docker compose down`                                               |

- `cron`은 실제 TourAPI와 Gemini의 한도를 쓴다. 처음 채우는 순서는 [INGESTION](../03_data/INGESTION.md#처음-채울-때)을 따른다. `sync-details.js`, `translate-items.js`도 같은 방법으로 실행한다.
- **`docker compose down -v`는 DB의 데이터를 지운다.** 댓글과 회원은 되살릴 수 없고, 장소는 며칠에 걸쳐 다시 받아야 한다.

## 이미지

세 `Dockerfile`은 저장소 루트를 빌드 컨텍스트로 쓴다. 바탕은 `node:26-bookworm-slim`이고 `node` 사용자로 실행한다.

| 이미지    | 파일                       | 담는 것                                     | 실행하는 것                       |
| --------- | -------------------------- | ------------------------------------------- | --------------------------------- |
| `server`  | `apps/server/Dockerfile`   | 빌드 결과와 운영 의존성                     | `node dist/main.js`               |
| `migrate` | 같은 파일의 `migrate` 단계 | 빌드 단계 전체. Prisma CLI가 여기에만 있다. | `prisma db migrate`               |
| `cron`    | `apps/cron/Dockerfile`     | 빌드 결과와 운영 의존성                     | `node dist/scripts/sync-daily.js` |
| `web`     | `apps/web/Dockerfile`      | Next.js `standalone` 결과와 `public`        | `node apps/web/server.js`         |

- 서버는 켜질 때 마이그레이션을 실행하지 않는다. 배포할 때 `migrate`를 먼저 실행한다.
- `.dockerignore`가 `.env`를 제외한다. 비밀 값은 실행할 때 환경 변수로 준다.

### 웹 주소가 정해지는 때

| 값                        | 정해지는 때           | 바꾸는 방법                                               |
| ------------------------- | --------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_GRAPHQL_URL` | 이미지를 빌드할 때    | 빌드 인자를 바꿔 다시 빌드한다.                           |
| `SITE_URL`                | 빌드할 때와 실행할 때 | 빌드 인자와 환경 변수를 같은 값으로 바꾸고 다시 빌드한다. |
| `API_URL`, `APP_ORIGIN`   | 실행할 때             | 환경 변수만 바꾼다.                                       |

`SITE_URL`을 실행할 때만 바꾸면 `robots.txt`처럼 미리 만든 결과에는 빌드할 때의 주소가 남는다.

지금은 Next.js 서버만 API를 부른다. `API_URL`이 있으면 그 주소를, 없으면 빌드할 때 박힌 주소를 쓴다. 컨테이너 안에서는 `localhost`가 자신을 가리키므로 `API_URL`이 필요하다.

## 배포 대상: 미정

| 원 레포 | 적혀 있는 안                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------- |
| 홍균    | 웹은 Vercel, API는 AWS ECS 두 대, 수집은 ECS 예약 실행, DB는 RDS                               |
| 경래    | AWS ECR과 ECS, Pulumi                                                                          |
| 영환    | 웹은 Vercel, API는 AWS ECS Fargate, Pulumi. 비용은 [AWS_COST_AND_SCOPE](AWS_COST_AND_SCOPE.md) |
| 하경    | 중간발표는 자신의 컴퓨터. 서버는 최종발표 전에 정한다.                                         |

비용과 승인이 필요하므로 팀이 정한다([결정 기록](../08_collaboration/DECISIONS.md)). AWS의 비용 비교는 [AWS_COST_AND_SCOPE](AWS_COST_AND_SCOPE.md)에 있다.

### 어디에 배포하든 필요한 것

- HTTPS. `production`에서는 로그인 쿠키에 `Secure`가 붙는다.
- 브라우저가 API를 직접 부르게 되면 `CORS_ORIGINS`에 실제 웹 주소를 넣는다. `production`에서는 목록에 없는 주소를 막는다.
- 인가 코드 로그인을 쓰면 `CORS_ORIGINS`에 웹 주소가 꼭 있어야 한다. 코드의 기본값은 비어 있고, 없으면 로그인이 모두 거절된다([AUTH](../04_development/AUTH.md#redirecturi-허용-규칙)).
- **웹 앞의 프록시가 `x-forwarded-host`를 실제 웹 주소로 덮어쓰게 한다.** Next.js는 서버 액션을 받을 때 `Origin`의 호스트를 `x-forwarded-host`와, 없으면 `host`와 비교해 다르면 거절한다. 다른 사이트가 보낸 요청을 막는 검사다. 바깥에서 온 값을 그대로 넘기면 이 비교를 믿을 수 없고, 내부 주소를 넣으면 댓글, 좋아요, "더 보기"가 모두 거절된다. 근거는 설치된 Next.js 16.5.1의 `next/dist/docs/app/api-reference/config/next-config-js/serverActions.md`다. 실제 프록시로 확인한 적은 없다.
- 상태 확인 주소로 `GET /api/health`를 쓴다.
- 로컬용이 아닌 DB 비밀번호와, 바깥에서 DB에 접속할 수 없는 설정
- 수집을 하루에 한 번만 시작하는 예약과 실패 알림
- DB 백업과 되돌리는 절차
- 공개 전 확인 목록 `docs/07_testing/RELEASE_CHECKLIST.md`(작성 예정)

## 관련 문서와 출처

- [ARCHITECTURE](../02_architecture/ARCHITECTURE.md), [ROADMAP](../05_enhancement/ROADMAP.md)
- `하경:docs/environment.md`, `홍균:docs/ARCHITECTURE.md`, `경래:docs/기술스택.md`([보관 목록](../09_archive/README.md))
