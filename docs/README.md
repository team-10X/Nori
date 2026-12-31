# 문서 목차

- 목적 및 범위: 모든 문서의 위치와 읽는 순서를 안내한다. 링크가 없는 문서는 아직 없다.
- 담당 역할: 문서(영환)
- 최종 갱신: 2026-12-31
- 합의 상태: 합의(번호 폴더 체계, D-003) / 제안(문서 구성, D-004)
- 구현 상태: 진행 중
- 검증 상태: 부분 검증(링크가 실제 파일을 가리키는지 확인)

## 바뀐 기획부터 볼 때

2026-12-31에 바뀐 기획으로 작업을 이어 갈 때는 이 순서로 읽는다.

1. [PRD](01_planning/PRD.md): 바뀐 방향, 메뉴, 대표 흐름
2. [MVP](01_planning/MVP.md#새-기획의-기능): 내가 맡은 기능과 지금 코드와의 차이
3. [기능을 잇는 규격](01_planning/HANDOFF.md): 주고받는 데이터, 주소, 폴더(제안)
4. [먼저 정할 것](08_collaboration/DECISIONS.md#새-기획에서-먼저-정할-것): 개발 전에 팀이 답할 질문
5. [CONTRIBUTING](08_collaboration/CONTRIBUTING.md#브랜치): `development`에서 일하는 방법

## 처음 읽는 순서

원 레포에서 일하던 팀원은 먼저 [ONBOARDING](08_collaboration/ONBOARDING.md)에서 네 레포를 합친 모양을 본다.

1. [README](../README.md): 실행 방법
2. [PRD](01_planning/PRD.md)와 [용어집](01_planning/GLOSSARY.md): 무엇을 왜 만드는지, 무엇이라고 부르는지
3. [ARCHITECTURE](02_architecture/ARCHITECTURE.md): 앱과 데이터의 흐름
4. [AGENTS](../AGENTS.md)와 [CONTRIBUTING](08_collaboration/CONTRIBUTING.md): 작업 규칙
5. [DECISIONS](08_collaboration/DECISIONS.md): 정한 것과 정하지 않은 것

발표 자료를 만들 때는 [PRD](01_planning/PRD.md) → [MVP](01_planning/MVP.md) → [ARCHITECTURE](02_architecture/ARCHITECTURE.md) → [INGESTION](03_data/INGESTION.md)·[TRANSLATION](03_data/TRANSLATION.md) → [TESTING](07_testing/TESTING.md) → [ROADMAP](05_enhancement/ROADMAP.md) 순서로 본다.

## 루트와 폴더별 문서

| 문서                                                       | 내용                             |
| ---------------------------------------------------------- | -------------------------------- |
| [README](../README.md)                                     | 서비스 소개, 실행, 명령          |
| [AGENTS](../AGENTS.md)                                     | 사람과 에이전트의 공통 작업 규칙 |
| [DESIGN](../DESIGN.md)                                     | 시각 원칙, 토큰, 사진 기준       |
| [apps/cron/AGENTS](../apps/cron/AGENTS.md)                 | 수집·번역 코드의 규칙            |
| [packages/database/AGENTS](../packages/database/AGENTS.md) | 스키마를 바꾸는 순서             |
| [apps/server/AGENTS](../apps/server/AGENTS.md)             | 서버 코드의 규칙                 |
| [apps/web/AGENTS](../apps/web/AGENTS.md)                   | 웹 코드의 규칙                   |

## 01. 기획

| 문서                                | 내용                                        |
| ----------------------------------- | ------------------------------------------- |
| [PRD](01_planning/PRD.md)           | 문제, 대상, 메뉴, 대표 흐름, 정책           |
| [MVP](01_planning/MVP.md)           | 기능별 담당, 범위와 상태                    |
| [HANDOFF](01_planning/HANDOFF.md)   | 기능을 잇는 데이터, 주소, 폴더의 규격(제안) |
| [GLOSSARY](01_planning/GLOSSARY.md) | 용어와 원 레포에서 부르던 이름              |

## 02. 구조

| 문서                                                      | 내용                              |
| --------------------------------------------------------- | --------------------------------- |
| [ARCHITECTURE](02_architecture/ARCHITECTURE.md)           | 앱의 역할, 의존 방향, 데이터 흐름 |
| [PROJECT_STRUCTURE](02_architecture/PROJECT_STRUCTURE.md) | 폴더의 내용, 새 코드를 두는 곳    |
| [TECH_STACK](02_architecture/TECH_STACK.md)               | 버전과 조합의 제약                |

## 03. 데이터

| 문서                                      | 내용                              |
| ----------------------------------------- | --------------------------------- |
| [DATABASE](03_data/DATABASE.md)           | 테이블과 칸의 뜻                  |
| [INGESTION](03_data/INGESTION.md)         | TourAPI 수집 순서, 안전장치, 한계 |
| [TRANSLATION](03_data/TRANSLATION.md)     | 번역 방법, 사전, 결과 검사        |
| [API_KEY_SETUP](03_data/API_KEY_SETUP.md) | TourAPI와 Gemini 키 준비          |

## 04. 개발

| 문서                                           | 내용                            |
| ---------------------------------------------- | ------------------------------- |
| [API_CONTRACT](04_development/API_CONTRACT.md) | 웹과 서버의 GraphQL 계약        |
| [BACKEND](04_development/BACKEND.md)           | 서버 코드 작성법                |
| [FRONTEND](04_development/FRONTEND.md)         | 웹 코드 작성법                  |
| [WEB_SCREENS](04_development/WEB_SCREENS.md)   | 화면별 구성                     |
| [AUTH](04_development/AUTH.md)                 | 로그인과 세션, 웹의 로그인 흐름 |
| [I18N](04_development/I18N.md)                 | 화면 언어와 문구                |
| `04_development/specs/`, `tasks/` 작성 예정    | 기능 스펙과 작업 문서           |

## 05~07. 고도화, 인프라, 검증

| 문서                                                          | 내용                              |
| ------------------------------------------------------------- | --------------------------------- |
| [ROADMAP](05_enhancement/ROADMAP.md)                          | 보류한 기능과 다시 볼 시점        |
| [LANDING](05_enhancement/LANDING.md)                          | 랜딩 시안의 구성과 참고한 곳      |
| [CHARACTER](05_enhancement/CHARACTER.md)                      | 고양이 캐릭터의 쓰는 법과 출처    |
| [ENVIRONMENT](06_infrastructure/ENVIRONMENT.md)               | 환경 변수, 로컬 포트              |
| [DEPLOYMENT](06_infrastructure/DEPLOYMENT.md)                 | compose 사용법, 이미지, 배포 미정 |
| [AWS_COST_AND_SCOPE](06_infrastructure/AWS_COST_AND_SCOPE.md) | AWS 구성별 비용 비교와 운영 제안  |
| [TESTING](07_testing/TESTING.md)                              | 테스트 실행, CI, 검증한 범위      |
| [QA_RESULTS](07_testing/QA_RESULTS.md)                        | 기능별 확인 결과                  |
| `07_testing/RELEASE_CHECKLIST.md` 작성 예정                   | 공개 전 확인 목록                 |

## 08. 협업

| 문서                                                           | 내용                                  |
| -------------------------------------------------------------- | ------------------------------------- |
| [ONBOARDING](08_collaboration/ONBOARDING.md)                   | 네 레포를 합친 모양을 그림으로 안내   |
| [CONTRIBUTING](08_collaboration/CONTRIBUTING.md)               | 브랜치, 커밋, PR, 충돌 방지           |
| [DOCUMENTATION_GUIDE](08_collaboration/DOCUMENTATION_GUIDE.md) | 문서의 자리, 형식, 상태               |
| [DECISIONS](08_collaboration/DECISIONS.md)                     | 모든 결정과 아직 정하지 않은 것       |
| [ADR 0001](08_collaboration/adr/0001_GRAPHQL_CODE_FIRST.md)    | GraphQL 스키마를 서버 코드에서 만든다 |
| [ADR 0002](08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md) | Prisma 8 RC를 맞는 조합으로 고정한다  |
| [ADR 0003](08_collaboration/adr/0003_SESSION_LOGIN.md)         | DB 세션으로 로그인을 유지한다         |

양식: [DOCUMENT](08_collaboration/templates/DOCUMENT.md), [SPEC](08_collaboration/templates/SPEC.md), [TASK](08_collaboration/templates/TASK.md), [ADR](08_collaboration/templates/ADR.md), [CONTRACT](08_collaboration/templates/CONTRACT.md)

## 09. 보관

[원 레포와 보관 목록](09_archive/README.md)에 네 레포의 주소, 기준 커밋, 옮기지 않은 문서가 있다. 현재 기준이 아니다.
