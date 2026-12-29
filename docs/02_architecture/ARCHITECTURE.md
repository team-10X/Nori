# 시스템 구조

- 목적 및 범위: 앱과 패키지가 어떻게 나뉘고 데이터가 어떻게 흐르는지, 왜 그렇게 정했는지 적는다. 폴더의 자세한 내용은 [PROJECT_STRUCTURE](PROJECT_STRUCTURE.md)에 있다.
- 담당 역할: 구조(홍균), 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(D-009, D-011~D-014). 영역별 기준(D-001)만 합의
- 구현 상태: 진행 중(예약 실행과 배포가 남음)
- 검증 상태: 부분 검증(빌드, 자동 테스트, 샘플 데이터로 본 화면. 실제 수집과 로그인은 미검증)

## 전체 그림

```mermaid
flowchart LR
  user([사용자]) --> web[apps/web<br/>Next.js]
  web -->|GraphQL| server[apps/server<br/>NestJS]
  server --> db[(PostgreSQL)]
  cron[apps/cron<br/>한 번 실행하고 종료] --> db
  tour[TourAPI<br/>국문·영문 서비스] --> cron
  gemini[Gemini] <-->|번역| cron
```

| 구성       | 하는 일                                                   | 하지 않는 일                         |
| ---------- | --------------------------------------------------------- | ------------------------------------ |
| `web`      | 화면을 만들고 GraphQL로 데이터를 받는다.                  | DB와 TourAPI에 직접 접속하지 않는다. |
| `server`   | 목록, 상세, 근처 장소, 로그인, 댓글, 좋아요 API를 맡는다. | TourAPI와 번역 API를 부르지 않는다.  |
| `cron`     | TourAPI에서 받아 저장하고 영어로 번역한다.                | 요청을 기다리지 않는다. 포트가 없다. |
| PostgreSQL | `server`와 `cron`이 함께 쓰는 유일한 저장소다.            |                                      |

## 의존 방향

```mermaid
flowchart LR
  server[apps/server] --> database[packages/database]
  cron[apps/cron] --> database
  web[apps/web] -.개발용.-> graphql[packages/graphql]
  server -.스키마 생성.-> graphql
```

- 앱끼리는 서로 import하지 않는다. `server`와 `cron`은 DB로만, `web`과 `server`는 GraphQL로만 이어진다.
- 패키지는 앱을 import하지 않는다.
- 두 앱이 같은 코드를 쓰게 되면 패키지로 옮길지 먼저 정한다. 지금은 내용이 같은 `korean-date.ts`가 `server`와 `cron`에 따로 있다.

`packages/graphql`은 커밋된 `schema.graphql`만 담는다([ADR 0001](../08_collaboration/adr/0001_GRAPHQL_CODE_FIRST.md)).

## 데이터 흐름

### 수집과 번역

1. 사람이 명령을 실행한다. 예약 실행은 아직 없다.
2. `cron`이 TourAPI 국문 서비스에서 장소, 축제 기간, 상세 정보를 받아 한글 원문을 저장한다.
3. 영문 서비스에서 번역 사전을 받고 Gemini로 번역해 원문과 따로 저장한다.
4. 끝나면 프로세스가 종료된다.

규칙과 한계는 [INGESTION](../03_data/INGESTION.md)과 [TRANSLATION](../03_data/TRANSLATION.md)에 있다.

### 조회

1. 브라우저가 `web`에 화면을 요청한다.
2. Next.js 서버가 `server`의 `/api/graphql`에 GraphQL로 요청한다. 브라우저가 `server`를 직접 부르는 코드는 없다.
3. `server`는 DB에 저장된 것만 읽는다. TourAPI가 멈춰도 저장한 정보는 계속 보여준다.

장소와 관계없는 날씨만 Next.js 서버가 Open-Meteo에서 바로 받는다.

쓰기와 "더 보기"도 Next.js 서버의 서버 액션을 거친다. 웹은 경래의 화면을 두고 하경의 API가 준 값을 화면용 형태로 바꿔 쓴다. 주고받는 약속은 [API_CONTRACT](../04_development/API_CONTRACT.md)에, 웹 쪽의 코드는 [FRONTEND](../04_development/FRONTEND.md)에 있다.

### 로그인

Google로 신원을 확인하고 7일짜리 DB 세션으로 로그인을 유지하기로 제안했다([ADR 0003](../08_collaboration/adr/0003_SESSION_LOGIN.md)). `web`이 Google에서 받은 인가 코드를 `server`에 넘기고, 받은 세션 쿠키를 브라우저에 심는다. 규칙은 [AUTH](../04_development/AUTH.md)에 있다.

## 구조를 이렇게 정한 이유

| 정한 것                                              | 이유                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| TourAPI의 여덟 종류를 `Place` 한 테이블에 모은다.    | 여행지는 아이템이면서 다른 아이템의 근처 장소다. 나누면 같은 곳을 두 번 저장한다.                         |
| 번역을 `PlaceTranslation`에 따로 저장한다.           | 언어를 더할 때 테이블을 고치지 않고 행만 더한다. 번역 규칙이 바뀌어도 원문을 다시 받지 않는다.            |
| 지역과 분류는 TourAPI 코드로 저장한다.               | 이름을 고치거나 언어를 더할 때 DB의 많은 행을 바꾸지 않는다. 이름은 `apps/server/src/places/`에서 붙인다. |
| 상세 정보는 축제와 여행지만 받는다.                  | 다른 종류는 상세 화면이 없다. 모두 받으면 TourAPI 호출이 크게 늘어난다.                                   |
| 사진은 주소만 저장한다.                              | 파일까지 저장하면 용량이 크다.                                                                            |
| 수집을 `server` 안의 예약이 아니라 `cron`으로 뺀다.  | `server`를 여러 대로 늘려도 수집이 여러 번 돌지 않는다(D-014).                                            |
| TourAPI와 Gemini를 부르는 코드를 한 폴더씩에만 둔다. | 테스트에서 가짜로 바꾸기 쉽고, 외부 서비스가 바뀌어도 `tour-api/`나 `translation/`만 고친다.              |

처음 네 줄과 사진, 외부 호출의 이유는 하경의 설계에서, 수집 분리의 이유는 홍균의 구조에서 가져왔다.

## 배포

배포 대상은 정하지 않았다. 지금은 Docker 이미지와 로컬용 `compose.yaml`만 있다. [DEPLOYMENT](../06_infrastructure/DEPLOYMENT.md)를 따른다.

## 남은 작업 및 제약

- `cron`을 매일 실행할 방법을 정한다.
- 배포할 곳을 정한다.

## 관련 문서와 출처

- [기술 스택](TECH_STACK.md), [DB](../03_data/DATABASE.md), [결정 기록](../08_collaboration/DECISIONS.md)
- `하경:docs/architecture.md`, `홍균:docs/ARCHITECTURE.md`([보관 목록](../09_archive/README.md))
