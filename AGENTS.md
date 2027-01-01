# 작업 안내

- 목적 및 범위: 이 저장소에서 일하는 사람과 에이전트가 함께 지킬 규칙이다. 세부 내용은 링크한 문서에 있다.
- 담당 역할: 협업 장치(홍균)
- 최종 갱신: 2027-01-01
- 합의 상태: 제안(영역별 기준과 문서 체계는 합의, D-001~D-003)
- 구현 상태: 구현
- 검증 상태: 해당 없음

Nori는 외국인이 취향에 맞는 한국 여행지를 추천받고 일정을 만들게 돕는 웹 서비스다. 2026-12-31에 기획이 바뀌었으므로 기능을 만들기 전에 [PRD](docs/01_planning/PRD.md)와 [MVP](docs/01_planning/MVP.md)를 읽는다. 실행 방법은 [README](README.md)에 있다. 이 파일에는 진행 상황을 적지 않는다.

## 먼저 읽을 문서

| 문서                                                                                   | 읽는 때                          |
| -------------------------------------------------------------------------------------- | -------------------------------- |
| [용어집](docs/01_planning/GLOSSARY.md)                                                 | 항상. `Place`와 `Item`이 다르다. |
| [결정 기록](docs/08_collaboration/DECISIONS.md)                                        | 항상. 정한 것과 정하지 않은 것   |
| [MVP](docs/01_planning/MVP.md)                                                         | 기능별 담당과 범위를 확인할 때   |
| [기능을 잇는 규격](docs/01_planning/HANDOFF.md)                                        | 새 기획의 기능을 만들 때         |
| [폴더 구조](docs/02_architecture/PROJECT_STRUCTURE.md)                                 | 새 파일을 만들 때                |
| [DB 계약](docs/03_data/DATABASE.md)                                                    | 테이블을 쓰거나 바꿀 때          |
| [API 계약](docs/04_development/API_CONTRACT.md)                                        | API를 바꾸거나 웹에서 부를 때    |
| [서버 작성법](docs/04_development/BACKEND.md), [로그인](docs/04_development/AUTH.md)   | `apps/server`를 고칠 때          |
| [웹 작성법](docs/04_development/FRONTEND.md), [화면 언어](docs/04_development/I18N.md) | `apps/web`을 고칠 때             |
| [수집](docs/03_data/INGESTION.md), [번역](docs/03_data/TRANSLATION.md)                 | `apps/cron`을 고칠 때            |
| [DESIGN](DESIGN.md)                                                                    | 화면을 고칠 때                   |
| [테스트](docs/07_testing/TESTING.md)                                                   | 테스트를 쓰거나 실행할 때        |

나머지는 [문서 목차](docs/README.md)에서 찾는다. 필요한 문서만 읽는다.

폴더에 `AGENTS.md`가 있으면 그 폴더에서 일하기 전에 읽는다.

- [apps/server](apps/server/AGENTS.md), [apps/cron](apps/cron/AGENTS.md), [packages/database](packages/database/AGENTS.md), [apps/web](apps/web/AGENTS.md)

## 영역별 기준

| 영역                                                    | 기준과 확인 |
| ------------------------------------------------------- | ----------- |
| 디자인 총괄: `DESIGN.md`, 색·공통 부품·화면의 모양      | 홍균        |
| 웹 코드: `apps/web`                                     | 경래        |
| 백엔드: `apps/server`, `apps/cron`, `packages/database` | 하경        |
| 구조·협업 장치: 루트 설정, `.github`                    | 홍균        |
| 문서 체계: `docs`                                       | 영환        |

새 기능(추천, 일정 등)을 만드는 사람은 [MVP](docs/01_planning/MVP.md#새-기획의-기능)에 있다. 위 표는 기준과 확인을 맡는 사람이다.

디자인은 [정해진 순서](DESIGN.md#디자인을-정하고-적용하는-순서)로 팀의 검토를 받아 적용한다.

기준이 되는 것과 다르게 바꿔야 하면 먼저 그 담당에게 확인한다. 둘 이상의 영역에 걸친 변경은 시작하기 전에 알린다.

## 의존 방향

```text
apps/server ─┐
             ├─▶ packages/database
apps/cron ───┘
apps/web ────▶ packages/graphql (개발용)
```

- 앱끼리는 import하지 않는다. 패키지는 앱을 import하지 않는다.
- 웹은 GraphQL로만 데이터를 받는다. DB와 TourAPI에 직접 접속하지 않는다.
- TourAPI와 Gemini는 `apps/cron`만 부른다. `tour-api/`와 `translation/` 밖에서는 부르지 않는다.
- API는 GraphQL로 만든다. 데이터를 주는 REST 주소를 더하지 않는다. REST는 상태 확인(`GET /api/health`)뿐이다.

새 코드를 둘 자리는 [폴더 구조](docs/02_architecture/PROJECT_STRUCTURE.md#새-코드를-두는-곳)에서 확인한다.

## 작업 순서

1. 관련 결정과 계약, 기존 코드를 읽는다.
2. 목적, 영향 범위, 완료 기준을 확인한다.
3. 작은 단위로 고친다. 요청하지 않은 것까지 고치지 않는다.
4. 아래 "완료 전 확인"을 실행한다.
5. 확인한 것과 확인하지 못한 것을 나눠서 알린다.

## 완료 전 확인

루트에서 실행한다. 테스트에는 DB와 `.env`가 필요하다.

```bash
pnpm format:check
pnpm lint
pnpm check-types
pnpm db:test:prepare
pnpm test
pnpm build
```

| 고친 것           | 더 할 일                                                                           |
| ----------------- | ---------------------------------------------------------------------------------- |
| GraphQL 코드      | `pnpm schema:generate`를 실행하고 `schema.graphql`을 함께 커밋한다.                |
| `contract.prisma` | [packages/database](packages/database/AGENTS.md)의 순서를 따른다.                  |
| 화면              | 브라우저에서 두 언어와 휴대폰 크기까지 확인한다. 자동 테스트는 화면을 보지 않는다. |
| 환경 변수         | [변수를 더할 때](docs/06_infrastructure/ENVIRONMENT.md#변수를-더할-때)를 따른다.   |
| 문서만            | `pnpm format:check`와 링크, 명령, 상태 표현을 확인한다.                            |

실행해서 확인한 것만 완료했다고 적는다. 통과하지 않는 테스트를 지우거나 건너뛰지 않는다.

## 작업 경계

### 항상 한다

- 계약이나 동작을 바꾸면 관련 문서도 같은 PR에서 고친다.
- 문서와 코드가 다르면 고치기 전에 차이를 알린다.
- 원본과 생성 파일을 같은 PR에 넣는다.
- 설치된 버전의 문서를 확인하고 쓴다. 최신 버전이라 알고 있는 사용법과 다를 수 있다.

### 먼저 묻는다

- 요구사항, 결정, 계약, ADR의 변경
- 문서에 없는 기능이나 필드의 추가
- 의존성 추가, 파일 삭제
- DB 스키마 변경. 한 번에 하나의 PR만 연다.
- 실제 외부 API를 부르는 명령(`sync:*`, `translate:*`), 배포, 비용이 드는 일

### 하지 않는다

- 비밀 값, 개인정보, 비공개 자료를 코드, 문서, 커밋, PR에 넣지 않는다.
- `.env`의 내용을 출력하지 않는다. 새 변수는 `.env.example`에 이름만 더한다.
- 생성 파일을 손으로 고치지 않는다. 목록은 [폴더 구조](docs/02_architecture/PROJECT_STRUCTURE.md#생성-파일)에 있다.
- `main`이나 `development`에 있는 마이그레이션을 고치지 않는다.
- 데이터가 든 DB를 지우고 새로 만들지 않는다. 화면에 데이터가 필요하면 `pnpm db:seed`를 쓴다.
- 테스트에서 실제 TourAPI, Gemini, Google을 부르지 않는다.
- **코드 이동, 버전 올리기, 기능 변경을 한 PR에 섞지 않는다.** 깨졌을 때 원인을 찾을 수 없다.
- `prisma`와 `@prisma/orm-*`의 버전을 맞추려고 하나만 올리지 않는다([ADR 0002](docs/08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md)).
- ESLint, Tailwind, Nest CLI를 더하지 않는다.
- 정하지 않은 내용을 정한 것처럼 쓰지 않는다. AI의 제안은 팀의 합의가 아니다.

## 브랜치, 커밋, PR

자세한 규칙은 [CONTRIBUTING](docs/08_collaboration/CONTRIBUTING.md)에 있다.

- 브랜치는 `타입/영문-이름`이다. 예: `feat/server-setup`
- 커밋과 PR 제목은 `타입(스코프): 한국어 제목`이다. 예: `fix(cron): 빈 응답을 오류로 처리`
- 브랜치는 `development`에서 만들고 PR도 `development`로 올린다. `main`과 `development`에 직접 올리지 않는다. PR은 작게 만들고 [템플릿](.github/pull_request_template.md)을 채운다.
- 커밋과 PR 생성은 에이전트가 할 수 있다. **병합은 PR을 올린 사람이 내용과 CI 통과를 확인하고 직접 한다.** 다른 팀원의 승인은 필요 없다. `main`은 배포와 발표 때만 바꾼다.

## 문서

[문서 가이드](docs/08_collaboration/DOCUMENTATION_GUIDE.md)를 따른다.

- 한 주제의 정본은 하나다. 다른 문서에서는 링크한다.
- 새 문서보다 기존 문서를 먼저 고친다. 새로 만들면 [목차](docs/README.md)에 더한다.
- 합의, 구현, 검증 상태를 나눠 적는다. 문서와 답변은 한국어로 쓴다.
- 이 파일은 200줄을 넘기지 않는다. 한 폴더에만 필요한 규칙은 그 폴더의 `AGENTS.md`에 적고, 내용이 `@AGENTS.md` 한 줄인 `CLAUDE.md`를 함께 만든다.
