# 원 레포와 보관 목록

- 목적 및 범위: 통합의 바탕이 된 네 레포의 주소와 기준 커밋, 가져오는 것, 옮기지 않은 문서의 위치를 적는다.
- 담당 역할: 문서(영환)
- 최종 갱신: 2026-12-28
- 합의 상태: 검토 중
- 구현 상태: 진행 중(코드 이동과 좋아요, 축제 달력, 이름 수정, 탈퇴의 이식은 끝남. 하경 웹의 네이버 지도와 길찾기, 정렬과 분류 필터 화면이 남음)
- 검증 상태: 부분 검증(기준 커밋과 파일 경로는 내려받은 레포에서 확인, 아래 GitHub 링크는 열어 보지 않음)

여기에 있는 문서는 **현재 기준이 아니다.** 지금의 기준은 [결정 기록](../08_collaboration/DECISIONS.md)과 각 정본을 따른다.

## 원 레포

| 이름 | 주소                                                         | 브랜치           | 기준 커밋                                                                                                             | 통합에서의 역할      |
| ---- | ------------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 영환 | <https://github.com/hwang4401-sketch/codeit-advanced-travel> | `main`           | [`b0c95f4`](https://github.com/hwang4401-sketch/codeit-advanced-travel/tree/b0c95f4d90f71f836d149be1a979b1adbb13f09d) | 문서 체계            |
| 홍균 | <https://github.com/cycling-lion-cub/10x>                    | `main`           | [`fe9f01c`](https://github.com/cycling-lion-cub/10x/tree/fe9f01c0c85ca47262eab25c1a9f4b9b485c98ac)                    | 폴더 구조, 협업 장치 |
| 경래 | <https://github.com/kkr6293/nori-KR>                         | `feat/list-page` | [`cfe71e0`](https://github.com/kkr6293/nori-KR/tree/cfe71e0edad2393f29083fc81aeed89088024c98)                         | 웹, 디자인           |
| 하경 | <https://github.com/Arden-Sol/Nori---Come-Play-in-Korea>     | `main`           | [`fa6a104`](https://github.com/Arden-Sol/Nori---Come-Play-in-Korea/tree/fa6a1046d643ef6a0ea20a4c0d6e253b346bbd5f)     | 백엔드, 데이터, 수집 |

경래 레포의 `main`에는 초기 설정만 있다. 반드시 `feat/list-page`를 기준으로 본다.

기준 커밋 뒤에 원 레포에 생긴 변경은 통합에 들어 있지 않다. 필요하면 통합 레포에 PR로 올린다.

문서에서 `하경:docs/overview.md`처럼 적은 것은 위 기준 커밋의 파일을 뜻한다.

## 가져오는 것

코드 이동은 끝났다. 기능별 구현과 검증 상태는 [MVP](../01_planning/MVP.md)에서 확인한다. 경래 웹의 맛집과 방문 도장은 API가 없어 화면 코드만 두고 닫아 두었다(D-008).

| 레포 | 가져오는 것                                                                                                     | 가져오지 않는 것                                                                                                       |
| ---- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 영환 | 번호 폴더, 세 가지 상태, 결정 기록, 문서 규칙, [AWS 비용 조사](../06_infrastructure/AWS_COST_AND_SCOPE.md)      | 앱 코드, AWS 준비 코드(`infra/aws`). 추천과 일정은 [ROADMAP](../05_enhancement/ROADMAP.md)에 기록                      |
| 홍균 | web/server/cron과 packages의 골격, ADR 3건, 커밋·PR 규칙, 계약과 스펙 양식                                      | 기능 코드, Prisma 스키마와 마이그레이션                                                                                |
| 경래 | `apps/web` 전체, 디자인 토큰, 화면 문구 사전, 기획서의 요구사항 ID                                              | API, DB 스키마, 토큰 로그인                                                                                            |
| 하경 | API, Prisma 스키마와 마이그레이션, 수집·번역, 테스트, 설계·작업 양식, 웹의 좋아요·축제 달력·이름 수정·탈퇴 로직 | 웹의 화면과 색. 네이버 지도와 길찾기, 정렬과 분류 필터 화면은 아직 옮기지 않았다(D-017, [MVP](../01_planning/MVP.md)). |

## 옮기지 않은 문서

네 레포의 문서를 모두 복사하지 않는다. 필요할 때 아래 링크로 원문을 본다.

**하경 `docs/designs`(18건)와 홍균 `docs/specs/features`(5건)의 원문은 원 레포의 기준 커밋에만 있다.** 이 내용을 합칠 통합 스펙(`docs/04_development/specs/`)은 아직 쓰지 않았다. 원 레포가 없어지거나 비공개가 되면 팀이 원문을 볼 수 없게 될 수 있다. 원 레포를 지우거나 비공개로 바꾸기 전에 [아래 절차](#원문을-이-폴더로-옮길-때)로 먼저 옮긴다.

### 영환

| 문서                                                                                                                                                                                | 내용                                | 옮기지 않은 이유                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------- |
| [`docs/08_collaboration/DECISIONS.md`](https://github.com/hwang4401-sketch/codeit-advanced-travel/blob/b0c95f4d90f71f836d149be1a979b1adbb13f09d/docs/08_collaboration/DECISIONS.md) | 결정 P-001~P-015                    | 개인 MVP의 개발 이력이다. 새 번호 D-001부터 다시 시작했다. |
| [`docs/04_development`](https://github.com/hwang4401-sketch/codeit-advanced-travel/tree/b0c95f4d90f71f836d149be1a979b1adbb13f09d/docs/04_development)                               | `TEAM_*` 구현 문서, 비교, 이전 계획 | 영환 레포의 코드에 묶인 내용이다.                          |
| [`docs/05_enhancement`](https://github.com/hwang4401-sketch/codeit-advanced-travel/tree/b0c95f4d90f71f836d149be1a979b1adbb13f09d/docs/05_enhancement)                               | 추천·일정, AI 가공, 후속 계획       | 보류한 기능이다.                                           |
| [`docs/07_testing`](https://github.com/hwang4401-sketch/codeit-advanced-travel/tree/b0c95f4d90f71f836d149be1a979b1adbb13f09d/docs/07_testing)                                       | 테스트와 통합 검증 결과             | 통합 레포의 검증 결과가 아니다.                            |

### 홍균

| 문서                                                                                                                                 | 내용                             | 옮기지 않은 이유                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`docs/adr`](https://github.com/cycling-lion-cub/10x/tree/fe9f01c0c85ca47262eab25c1a9f4b9b485c98ac/docs/adr)                         | ADR 원본 3건                     | [ADR 0001](../08_collaboration/adr/0001_GRAPHQL_CODE_FIRST.md), [0002](../08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md), [0003](../08_collaboration/adr/0003_SESSION_LOGIN.md)으로 다시 썼다. |
| [`docs/specs/contracts`](https://github.com/cycling-lion-cub/10x/tree/fe9f01c0c85ca47262eab25c1a9f4b9b485c98ac/docs/specs/contracts) | 수집, 데이터 모델, 조회 API 계약 | 데이터 모델과 API가 하경 것으로 바뀌었다. 수집의 실패와 한도 규칙은 참고한다.                                                                                                                       |
| [`docs/specs/features`](https://github.com/cycling-lion-cub/10x/tree/fe9f01c0c85ca47262eab25c1a9f4b9b485c98ac/docs/specs/features)   | 기능 스펙 5건                    | 통합 스펙(작성 예정)을 쓸 때 하경 설계와 합친다.                                                                                                                                                    |
| [`docs/ARCHITECTURE.md`](https://github.com/cycling-lion-cub/10x/blob/fe9f01c0c85ca47262eab25c1a9f4b9b485c98ac/docs/ARCHITECTURE.md) | 구조와 운영 방향                 | 통합 구조는 [ARCHITECTURE](../02_architecture/ARCHITECTURE.md)에 새로 썼다.                                                                                                                         |

### 경래

| 문서                                                                                                                                                                                                                                                                                                | 내용                                                                                                | 옮기지 않은 이유                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`docs/기록`](https://github.com/kkr6293/nori-KR/tree/cfe71e0edad2393f29083fc81aeed89088024c98/docs/%EA%B8%B0%EB%A1%9D)                                                                                                                                                                             | 정리하기 전의 원문 4건: `1차MVP-원문.md`, `데이터모델-원문.md`, `웹화면-원문.md`, `조회API-원문.md` | 바뀐 과정의 기록이다. 고정 사진의 출처도 `웹화면-원문.md`에 있다.            |
| [`docs/화면문구.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/%ED%99%94%EB%A9%B4%EB%AC%B8%EA%B5%AC.md)                                                                                                                                                 | 영어와 한국어 문구의 대응표                                                                         | 문서 스스로 이전 기록이라고 적었다. 현재 원본은 웹의 `src/lib/i18n/en.ts`다. |
| [`docs/기획서.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/%EA%B8%B0%ED%9A%8D%EC%84%9C.md)                                                                                                                                                            | 팀 기획서(검토 초안), 요구사항 ID                                                                   | [PRD](../01_planning/PRD.md)와 [MVP](../01_planning/MVP.md)로 정리했다.      |
| [`docs/1차MVP.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/1%EC%B0%A8MVP.md), [`docs/2차MVP.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/2%EC%B0%A8MVP.md)                                              | 카드별 현황, 공개 전에 할 일                                                                        | 상태는 [MVP](../01_planning/MVP.md)에서 다시 관리한다.                       |
| [`docs/데이터모델.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/%EB%8D%B0%EC%9D%B4%ED%84%B0%EB%AA%A8%EB%8D%B8.md), [`docs/조회API.md`](https://github.com/kkr6293/nori-KR/blob/cfe71e0edad2393f29083fc81aeed89088024c98/docs/%EC%A1%B0%ED%9A%8CAPI.md) | 경래 백엔드의 모델과 API                                                                            | 하경 백엔드로 바뀌었다.                                                      |

### 하경

| 문서                                                                                                                                          | 내용                           | 옮기지 않은 이유                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------- |
| [`docs/designs`](https://github.com/Arden-Sol/Nori---Come-Play-in-Korea/tree/fa6a1046d643ef6a0ea20a4c0d6e253b346bbd5f/docs/designs)           | 확정 설계와 제안 18건          | 통합 스펙(`docs/04_development/specs/`, 작성 예정)의 재료다. 경래 화면에 맞춰 다시 쓴다. |
| [`docs/tasks`](https://github.com/Arden-Sol/Nori---Come-Play-in-Korea/tree/fa6a1046d643ef6a0ea20a4c0d6e253b346bbd5f/docs/tasks)               | 작업과 확인 기록               | 원 레포의 진행 기록이다.                                                                 |
| [`docs/overview.md`](https://github.com/Arden-Sol/Nori---Come-Play-in-Korea/blob/fa6a1046d643ef6a0ea20a4c0d6e253b346bbd5f/docs/overview.md)   | 서비스 개요, 용어, 데이터 범위 | [PRD](../01_planning/PRD.md)와 [용어집](../01_planning/GLOSSARY.md)으로 정리했다.        |
| [`docs/ui-design.md`](https://github.com/Arden-Sol/Nori---Come-Play-in-Korea/blob/fa6a1046d643ef6a0ea20a4c0d6e253b346bbd5f/docs/ui-design.md) | 하경 웹의 디자인 기준          | 디자인은 경래 기준이다. 사용성 규칙만 [DESIGN](../../DESIGN.md)에 제안으로 넣었다.       |

## 원문을 이 폴더로 옮길 때

원 레포가 지워지거나 비공개가 될 예정이면 필요한 원문을 이 폴더에 복사한다. 맨 위에 원래 경로, 커밋, "현재 기준이 아님"을 적는다. 비밀값과 비공개 회의 내용이 없는지 먼저 확인한다.
