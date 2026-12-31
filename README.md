# Nori

- 목적 및 범위: 서비스 소개, 처음 실행하는 방법, 명령과 문서의 안내를 적는다.
- 담당 역할: 문서(영환), 실행 환경(홍균)
- 최종 갱신: 2026-12-31
- 합의 상태: 제안
- 구현 상태: 진행 중(기능별 상태는 [MVP](docs/01_planning/MVP.md))
- 검증 상태: 부분 검증([검증한 범위](docs/07_testing/TESTING.md#검증한-것과-못-한-것))

Nori(놀이, 임시 이름)는 외국인이 취향에 맞는 한국 여행지를 추천받고 자신의 일정을 만들도록 돕는 웹 서비스다. 한국관광공사 TourAPI의 정보를 받아 영어로 번역해 보여준다.

> 2026-12-31에 기획이 바뀌었다. 지금 코드는 축제와 여행지를 찾아보는 화면까지이고 추천과 일정은 아직 없다. 방향은 [PRD](docs/01_planning/PRD.md), 담당은 [MVP](docs/01_planning/MVP.md)에 있다.

영환, 홍균, 경래, 하경이 따로 만든 네 레포를 하나로 합치는 중이다. 문서는 영환, 구조와 협업 장치는 홍균, 웹은 경래, 백엔드는 하경의 것에서 시작했다. 디자인은 홍균이 총괄한다.

> 웹과 API가 이어져 있어 샘플 데이터로 화면을 볼 수 있다. 로그인은 Google 키를 넣어야 하고([AUTH](docs/04_development/AUTH.md)), 실제 Google 계정으로는 아직 확인하지 못했다.

## 준비물

- Node.js 26(`.nvmrc`)
- pnpm 12.30.1. 없으면 `npm install -g --allow-scripts=pnpm pnpm@12.30.1`
- Docker와 Docker Compose

화면과 API를 개발할 때는 외부 API 키가 필요 없다. 로그인만 예외다. 수집과 번역을 할 때만 [키를 준비한다](docs/03_data/API_KEY_SETUP.md).

## 처음 실행

저장소 루트에서 차례로 실행한다.

```bash
cp .env.example .env               # 1. 환경 변수 파일
docker compose up -d --wait db     # 2. PostgreSQL(5433번)
pnpm install                       # 3. 패키지 설치
pnpm db:migrate                    # 4. 테이블 만들기
pnpm db:seed                       # 5. 샘플 데이터 넣기(외부 API 키가 필요 없다)
pnpm dev                           # 6. 개발 서버
```

| 주소                                | 내용                    |
| ----------------------------------- | ----------------------- |
| <http://localhost:3000>             | 웹                      |
| <http://localhost:4000/api/graphql> | GraphQL API와 시험 화면 |

- 샘플은 지어낸 데이터다. 실제 데이터를 받기 전에 `pnpm db:seed:clear`로 지운다. 받는 순서는 [수집 문서](docs/03_data/INGESTION.md#처음-채울-때)에 있다.
- 포트가 겹치면 [바꾸는 방법](docs/06_infrastructure/ENVIRONMENT.md#포트를-바꿀-때)을 본다.
- 앱까지 컨테이너로 띄우려면 [DEPLOYMENT](docs/06_infrastructure/DEPLOYMENT.md)를 본다.

## 명령

| 명령                               | 하는 일                                                              |
| ---------------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                         | 웹과 API의 개발 서버                                                 |
| `pnpm build`                       | 타입 검사와 전체 빌드                                                |
| `pnpm check-types`                 | 타입 검사                                                            |
| `pnpm lint`, `pnpm lint:fix`       | 린트, 자동으로 고치기                                                |
| `pnpm format`, `pnpm format:check` | 포맷, 검사만 하기                                                    |
| `pnpm db:migrate`                  | 개발용 DB에 마이그레이션 적용                                        |
| `pnpm db:test:prepare`             | 테스트용 DB를 만들고 마이그레이션 적용                               |
| `pnpm db:seed`                     | 개발용 DB에 샘플 데이터 넣기. 외부 API를 부르지 않는다.              |
| `pnpm db:seed:clear`               | 샘플 데이터 지우기. 샘플 장소에 남긴 댓글과 좋아요도 지운다.         |
| `pnpm test`                        | `server`, `cron`, `web`의 테스트. 먼저 `db:test:prepare`가 필요하다. |
| `pnpm schema:generate`             | `packages/graphql/schema.graphql` 다시 만들기                        |

아래 명령은 **실제 외부 API를 부르고 하루 한도를 쓴다.**

| 명령                   | 하는 일                        |
| ---------------------- | ------------------------------ |
| `pnpm sync:places`     | 전국 장소와 축제의 목록 저장   |
| `pnpm sync:details`    | 축제와 여행지의 상세 정보 저장 |
| `pnpm translate:trial` | 조금만 번역해 파일로 확인      |
| `pnpm translate:items` | 축제와 여행지 번역             |
| `pnpm sync:daily`      | 바뀐 것을 받아 저장하고 번역   |

## 구조

```text
apps/web            Next.js 웹
apps/server         NestJS GraphQL API
apps/cron           수집·번역. 한 번 실행하고 종료한다
packages/database   Prisma 스키마와 마이그레이션
packages/graphql    커밋된 schema.graphql
docs                문서
```

앱끼리는 서로 import하지 않는다. 자세한 내용은 [ARCHITECTURE](docs/02_architecture/ARCHITECTURE.md)와 [PROJECT_STRUCTURE](docs/02_architecture/PROJECT_STRUCTURE.md)에 있다.

## 문서

| 알고 싶은 것        | 문서                                                           |
| ------------------- | -------------------------------------------------------------- |
| 전체 목차           | [docs/README](docs/README.md)                                  |
| 작업할 때 지킬 규칙 | [AGENTS](AGENTS.md)                                            |
| 브랜치, 커밋, PR    | [CONTRIBUTING](docs/08_collaboration/CONTRIBUTING.md)          |
| 무엇을 왜 만드는지  | [PRD](docs/01_planning/PRD.md), [MVP](docs/01_planning/MVP.md) |
| 무엇을 정했는지     | [DECISIONS](docs/08_collaboration/DECISIONS.md)                |
| 디자인 기준         | [DESIGN](DESIGN.md)                                            |

## 데이터 출처

장소 정보와 사진은 한국관광공사 TourAPI에서 받는다. 사진의 저작권 유형을 저장하며, 표시 기준은 [DESIGN](DESIGN.md)을 따른다.
