# 통합 온보딩: 네 레포가 하나가 된 모양

- 목적 및 범위: 네 레포를 어떤 모양으로 하나로 합쳤는지 그림으로 안내한다. 원 레포에서 일하던 팀원이 통합 레포에서 처음 작업하기 전에 읽는다. 자세한 내용은 링크한 정본에 있다.
- 담당 역할: 미정
- 최종 갱신: 2026-12-31
- 합의 상태: 제안(영역별 기준, 하나의 프로젝트로 일하는 것, 문서 체계만 합의, D-001~D-003)
- 구현 상태: 구현(설명하는 구조는 저장소에 있다. 남은 기능은 [MVP](../01_planning/MVP.md)에서 관리)
- 검증 상태: 부분 검증(경로와 명령은 저장소에서 확인. 그림은 Mermaid로 그려 확인)

2026-12-28에 네 레포를 합친 때의 모양이다. 그 뒤 바뀐 기획은 [PRD](../01_planning/PRD.md)와 [결정 기록](DECISIONS.md#2026-12-31-기획-변경)에 있다.

## 1. 한눈에 보기

네 레포에서 각자 잘한 부분을 기준으로 삼아 한 저장소에 모았다(D-001). 원 레포에는 더 이상 기능을 더하지 않는다(D-002).

```mermaid
flowchart LR
  subgraph SRC["원 레포"]
    Y["영환"]
    H["홍균"]
    A["하경"]
    K["경래"]
  end
  subgraph NORI["통합 레포"]
    docs["docs/"]
    root["루트 설정 · .github · AGENTS.md"]
    graphql["packages/graphql"]
    cron["apps/cron"]
    server["apps/server"]
    database["packages/database"]
    web["apps/web · DESIGN.md"]
  end
  Y ==>|"문서 체계"| docs
  H ==>|"폴더 구조 · 협업 장치"| root
  H -.->|"스키마 파일을 커밋하는 방식"| graphql
  H -.->|"한 번 실행하고 끝나는 틀"| cron
  K ==>|"웹 · 디자인"| web
  A -.->|"좋아요 · 달력 · 이름 수정 · 탈퇴의 로직"| web
  A ==>|"API"| server
  A ==>|"수집 · 번역"| cron
  A ==>|"DB 스키마 · 마이그레이션"| database
  classDef yh fill:#e8f1ff,stroke:#3b6fd4,color:#111
  classDef hg fill:#eaf6e4,stroke:#4d8b31,color:#111
  classDef kr fill:#fff0e2,stroke:#d9742b,color:#111
  classDef hk fill:#f1e9ff,stroke:#7a4fc4,color:#111
  class Y,docs yh
  class H,root,graphql hg
  class K,web kr
  class A,server,cron,database hk
```

굵은 선은 기준으로 삼아 가져온 것, 점선은 방식이나 로직만 가져온 것이다. 색은 출처이고 4번 그림에서도 같다. 원 레포의 주소와 기준 커밋, 가져온 것의 전체 목록은 [보관 목록](../09_archive/README.md)이 정본이다.

## 2. 내 레포의 것은 어디에 있나

아래에 적은 결정은 모두 제안이거나 검토 중이다. 상태는 3번에 있다.

| 영환                                                                                                                                       | 홍균                                                                                                  | 경래                                                                                                       | 하경                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **있는 곳** `docs/`의 번호 폴더와 머리말 여섯 항목, [결정 기록](DECISIONS.md), [AWS 비용 조사](../06_infrastructure/AWS_COST_AND_SCOPE.md) | **있는 곳** 루트 설정, `.github`, [AGENTS](../../AGENTS.md), [CONTRIBUTING](CONTRIBUTING.md), ADR 3건 | **있는 곳** `apps/web`, [DESIGN](../../DESIGN.md), 문구 사전 `apps/web/src/lib/i18n/en.ts`                 | **있는 곳** `apps/server`, `apps/cron`, `packages/database`와 그 테스트                                  |
| **달라진 것** 결정 번호를 D-001부터 다시 붙였다. 스펙·ADR·보관 폴더의 자리를 더했다(D-004).                                                | **달라진 것** 버전은 하경·경래의 조합으로 맞췄다(D-010).                                              | **달라진 것** 데이터를 하경 API에서 받는다(D-011). 기본 언어가 영어다(D-005). 댓글 규칙이 바뀌었다(D-007). | **달라진 것** 수집·번역이 `apps/cron`으로 나왔다(D-014). 웹이 쓰도록 API에 언어 인자 등을 더했다(D-011). |
| **두고 온 것** 앱 코드, `infra/aws`                                                                                                        | **두고 온 것** 기능 코드, Prisma 스키마                                                               | **두고 온 것** 경래의 API와 DB 스키마, 토큰 로그인                                                         | **두고 온 것** 하경 웹의 화면과 색. 네이버 지도와 정렬·분류 필터 화면은 아직 옮기지 않았다.              |

## 3. 서로 달랐던 것은 하나를 골랐다

| 주제               | 원 레포에서는                                                 | 통합에서는                           | 결정          |
| ------------------ | ------------------------------------------------------------- | ------------------------------------ | ------------- |
| 화면 언어          | 하경 영어만, 경래 한국어 기본, 홍균 영어 기본에 전환          | 영어 기본에 한국어 전환              | D-005 검토 중 |
| 번역이 없는 장소   | 하경 항상 숨김, 경래 한국어로 대체, 홍균 영어 화면에서만 숨김 | 영어 화면에서만 숨김                 | D-006 검토 중 |
| 댓글               | 하경 별점 필수에 장소당 하나, 경래 별점 없이 여러 개          | 하경의 규칙                          | D-007 검토 중 |
| 맛집, 방문 도장    | 경래 웹에만 있음                                              | 화면에서 숨기고 코드는 둠            | D-008 검토 중 |
| GraphQL 스키마     | 경래·하경은 파일을 남기지 않음                                | 서버 코드에서 만들어 커밋(홍균 방식) | D-012 제안    |
| 로그인 유지        | 경래 30일 토큰, 하경 화면 이동 없는 버튼                      | 7일짜리 DB 세션, `/login`으로 이동   | D-013 제안    |
| 수집 실행          | 하경은 API 안의 예약을 계획                                   | `apps/cron`에서 한 번 실행하고 종료  | D-014 제안    |
| 언어를 기억하는 곳 | 홍균 `/en`·`/ko` 주소                                         | 쿠키                                 | D-016 제안    |

```mermaid
pie showData
  title 결정 24건의 상태 (2026-12-28)
  "제안 · AI 에이전트가 제안했고 팀이 검토하기 전" : 12
  "검토 중 · 통합하며 골랐고 팀 전체가 확인하기 전" : 9
  "합의 · 팀이 협의한 결과로 전달받음" : 3
```

합의는 3건뿐이다. 나머지는 팀이 확인해야 기준이 된다. 근거는 [결정 기록](DECISIONS.md)에 한 줄씩 있다.

## 4. 이음매: 경래의 화면이 하경의 데이터를 받는 길

```mermaid
flowchart TB
  tour(["TourAPI"]) --> cron["apps/cron<br/>받아서 저장하고 번역"]
  gemini(["Gemini"]) <-->|"번역"| cron
  cron --> db[("PostgreSQL")]
  db --> server["apps/server<br/>GraphQL API"]
  server -->|"GraphQL"| adapter["apps/web의 features/기능<br/>api.ts · mapper.ts<br/>화면용 형태로 바꿈"]
  server -.->|"스키마 생성"| schema["packages/graphql<br/>schema.graphql"]
  schema -.->|"타입 생성"| adapter
  adapter --> screen["apps/web<br/>화면 컴포넌트"]
  classDef hg fill:#eaf6e4,stroke:#4d8b31,color:#111
  classDef kr fill:#fff0e2,stroke:#d9742b,color:#111
  classDef hk fill:#f1e9ff,stroke:#7a4fc4,color:#111
  classDef joint fill:#fff7c2,stroke:#b58900,color:#111,stroke-width:2px
  class cron,db,server hk
  class screen kr
  class schema hg
  class adapter joint
```

노란 칸이 통합하며 고쳐 쓴 이음매다. 하경 API가 준 값을 경래 화면이 쓰던 형태로 바꾼다(D-011). 바꾸는 규칙은 `mapper.ts`에 있다. 커밋된 `schema.graphql`은 두 쪽의 약속이다. API가 바뀌면 이 파일의 변경으로 리뷰한다. 앱의 역할과 의존 방향은 [ARCHITECTURE](../02_architecture/ARCHITECTURE.md)가 정본이다.

## 5. 요청 한 번: 하트 누르기

```mermaid
sequenceDiagram
  actor U as 회원
  participant B as 브라우저<br/>LikeButton
  participant N as Next.js 서버<br/>서버 액션 setItemLike
  participant S as apps/server<br/>GraphQL
  participant D as PostgreSQL
  U->>B: 하트를 누른다
  B-->>U: 하트와 숫자를 바로 바꾼다
  B->>N: 서버 액션을 부른다
  N->>S: mutation setItemLike, 세션 쿠키 전달
  S->>D: ItemLike를 더하거나 지운다
  S-->>N: isLiked, likeCount
  N-->>B: 결과
  B-->>U: 서버 값으로 맞춘다. 실패하면 되돌리고 알린다
  Note over B,N: 브라우저는 API를 직접 부르지 않는다
```

조회는 서버 컴포넌트가, 쓰기와 "더 보기"는 서버 액션이 한다(D-020). 비회원이 누르면 서버 액션을 부르지 않고 로그인 안내를 띄운다. 웹의 규칙은 [FRONTEND](../04_development/FRONTEND.md), 주고받는 약속은 [API_CONTRACT](../04_development/API_CONTRACT.md)에 있다.

## 6. 합치면서 새로 쓰거나 크게 고친 것

| 무엇                                                                                  | 자리                                                    | 결정  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----- |
| API 응답을 화면용 형태로 바꾸는 코드                                                  | `apps/web/src/features/<기능>/`의 `api.ts`, `mapper.ts` | D-011 |
| 웹이 쓰는 API 확장: 언어 인자, 한국어 필드, 지역별 개수                               | `apps/server`                                           | D-011 |
| 하트(브라우저 저장에서 서버 저장으로), 댓글 좋아요, 축제 달력, 이름 수정, 탈퇴의 화면 | `apps/web/src/features`의 `likes`, `calendar`, `mypage` | D-017 |
| TourAPI 수집 안전장치                                                                 | `apps/cron`                                             | D-019 |
| 외부 API 키 없이 화면을 채우는 샘플 데이터                                            | `pnpm db:seed`                                          |       |

## 7. 이제 일하는 순서

```mermaid
flowchart LR
  r["결정 · 계약<br/>읽기"] --> b["development에서 브랜치<br/>타입/영문-이름"]
  b --> c["작게<br/>고치기"]
  c --> v["완료 전 확인<br/>명령 6개"]
  v --> p["development로 PR<br/>템플릿"]
  p --> ci{"CI · 사람<br/>확인"}
  ci -->|"고칠 것"| c
  ci -->|"통과"| m["사람이<br/>병합"]
```

기준과 다르게 바꿔야 하면 먼저 그 영역의 담당에게 확인한다. 담당은 [AGENTS의 영역별 기준](../../AGENTS.md#영역별-기준)에, 규칙은 [CONTRIBUTING](CONTRIBUTING.md)에 있다. CI의 검증 결과는 [TESTING](../07_testing/TESTING.md#검증한-것과-못-한-것)에 있다.

## 8. 첫날

```mermaid
flowchart LR
  e["환경 파일"] --> d["DB 켜기"] --> i["패키지 설치"] --> m["테이블 만들기"] --> s["샘플 데이터"] --> v["개발 서버"]
  v --> w(["웹<br/>localhost:3000"])
  v --> g(["API<br/>localhost:4000/api/graphql"])
```

명령은 [README의 처음 실행](../../README.md#처음-실행)에 있다. 그다음에는 자기 영역의 문서를 읽는다.

| 이름 | 먼저 읽을 문서                                                                                                                                                   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 경래 | [FRONTEND](../04_development/FRONTEND.md), [WEB_SCREENS](../04_development/WEB_SCREENS.md), [I18N](../04_development/I18N.md)                                    |
| 하경 | [BACKEND](../04_development/BACKEND.md), [API_CONTRACT](../04_development/API_CONTRACT.md), [INGESTION](../03_data/INGESTION.md)                                 |
| 홍균 | [DESIGN](../../DESIGN.md), [PROJECT_STRUCTURE](../02_architecture/PROJECT_STRUCTURE.md), [CONTRIBUTING](CONTRIBUTING.md), [TESTING](../07_testing/TESTING.md#ci) |
| 영환 | [DOCUMENTATION_GUIDE](DOCUMENTATION_GUIDE.md), [결정 기록](DECISIONS.md), [보관 목록](../09_archive/README.md)                                                   |

## 9. 확인해 줄 것

```mermaid
mindmap
  root((확인해 줄 것))
    경래
      축제 한 줄 소개 61건
    하경
      TourAPI 하루 한도의 단위
      보이지 않는 문자만으로 된 이름
      수집을 매일 실행할 곳
    홍균
      홈 첫 배너의 한국어 문구
      통합하며 더한 토큰과 공통 부품
      수집을 매일 실행할 곳
    영환
      통합하며 더한 문서 규칙 D-004 먼저 보기
    팀
      검토 중인 결정 9건
      중간발표에 무엇을 보여줄지
      웹과 API를 배포할 곳
      기능 스펙을 누가 언제 쓸지
```

그림은 일부다. 정하지 않은 질문은 [결정 기록의 아직 정하지 않은 것](DECISIONS.md#아직-정하지-않은-것)에, 검토 중인 결정 9건(D-005부터 D-008, D-020부터 D-024)은 같은 문서의 결정 목록에 있다. 더한 토큰은 [DESIGN](../../DESIGN.md)에 "홍균 확인 필요"로 표시했다.
