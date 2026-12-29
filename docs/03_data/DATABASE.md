# DB 계약

- 목적 및 범위: 테이블과 칸의 뜻, 연결, 지울 때의 규칙, 스키마를 바꾸는 방법을 정한다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(D-011). 하경 설계를 기준으로 삼는 것은 합의(D-001)
- 구현 상태: 구현
- 검증 상태: 부분 검증(통합 테스트 통과. 실제 데이터로는 미검증)

## 범위

- 다루는 것: `server`와 `cron`이 함께 쓰는 PostgreSQL의 테이블
- 다루지 않는 것: 언제 채우는지는 [INGESTION](INGESTION.md)과 [TRANSLATION](TRANSLATION.md), API의 필드는 [API_CONTRACT](../04_development/API_CONTRACT.md)

정본 파일은 `packages/database/src/prisma/contract.prisma`다. 칸의 자료형과 기본값이 이 문서와 다르면 파일이 맞다.

## 연결

```mermaid
erDiagram
  Place ||--o{ PlaceTranslation : "번역"
  Place ||--o{ PlaceImage : "추가 사진"
  Place ||--o{ Comment : "댓글"
  Place ||--o{ ItemLike : "좋아요"
  User ||--o{ Session : "로그인"
  User ||--o{ Comment : "작성"
  User ||--o{ ItemLike : "누름"
  User ||--o{ CommentLike : "누름"
  Comment ||--o{ CommentLike : "좋아요"
  SyncRun
```

`SyncRun`은 갱신 기록이라 다른 테이블과 연결하지 않는다. 시각은 시간대를 포함해, 축제 기간과 `syncedDate`는 날짜만 저장한다.

## 장소

### `Place`

장소 한 곳이 한 줄이다. `id`는 TourAPI 콘텐츠 ID를 그대로 쓴다. 990000001~999999999는 [샘플 데이터](INGESTION.md#샘플-데이터)의 번호다.

| 칸                                    | 빈 값 | 내용                                                                                                       |
| ------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------- |
| `type`                                | 불가  | `FESTIVAL`, `ATTRACTION`, `CULTURE`, `LEISURE`, `ACCOMMODATION`, `SHOPPING`, `RESTAURANT`, `TRAVEL_COURSE` |
| `nameKo`                              | 불가  | 한글 이름                                                                                                  |
| `addressKo`                           | 가능  | 한글 주소                                                                                                  |
| `descriptionKo`, `visitInfoKo`        | 가능  | 한글 설명과 방문 정보(JSON). 아이템만 채운다.                                                              |
| `homepageUrl`                         | 가능  | 홈페이지 주소. 번역하지 않으므로 방문 정보와 따로 둔다.                                                    |
| `latitude`, `longitude`               | 가능  | 좌표                                                                                                       |
| `regionCode`, `sigunguCode`           | 가능  | 시·도, 시·군·구 코드(TourAPI의 `lDongRegnCd`, `lDongSignguCd`)                                             |
| `category1`, `category2`, `category3` | 가능  | 분류 코드(TourAPI의 `lclsSystm1`~`3`)                                                                      |
| `imageUrl`, `imageCopyright`          | 가능  | 대표 사진의 주소와 저작권 유형                                                                             |
| `startDate`, `endDate`                | 가능  | 축제 기간                                                                                                  |
| `isHidden`                            | 불가  | TourAPI에서 숨김 처리되었는지. 기본은 거짓                                                                 |
| `sourceModifiedAt`                    | 불가  | TourAPI의 수정일                                                                                           |
| `detailModifiedAt`                    | 가능  | 상세 정보를 받은 때의 수정일. `sourceModifiedAt`과 다르면 다시 받는다.                                     |
| `sourceHash`                          | 불가  | 지금 한글 원문의 지문                                                                                      |
| `translationFailures`                 | 불가  | 번역에 실패한 횟수. 원문이 바뀌면 0으로 되돌린다.                                                          |
| `createdAt`, `updatedAt`              | 불가  | 저장한 때, 마지막으로 고친 때                                                                              |

`visitInfoKo`의 항목은 `venue`, `hours`, `closedDays`, `fee`, `parking`, `contact`다. 값이 있는 항목만 넣고, 모두 비면 칸이 빈 값이 된다.

### `PlaceTranslation`

장소와 언어의 조합마다 한 줄이다(고유: `placeId`, `language`).

| 칸                       | 빈 값 | 내용                                       |
| ------------------------ | ----- | ------------------------------------------ |
| `language`               | 불가  | 지금은 `en`만 저장한다.                    |
| `name`                   | 불가  | 번역한 이름                                |
| `address`, `description` | 가능  | 번역한 주소와 설명                         |
| `visitInfo`              | 가능  | 번역한 방문 정보. 항목 이름은 원문과 같다. |
| `sourceHash`             | 불가  | 번역할 때 쓴 한글 원문의 지문              |
| `createdAt`, `updatedAt` | 불가  | 저장한 때, 마지막으로 고친 때              |

아이템은 상세 정보를 받은 뒤 한 번에 번역한다. 그래서 줄이 있으면 영어로 보여줄 준비가 끝난 것이다.

### `sourceHash`

이름, 주소, 설명, 방문 정보로 계산한 SHA-256 값이다. 두 테이블의 값을 비교해 다시 번역할 장소를 찾는다.

| `Place` | `PlaceTranslation` | 하는 일                                           |
| ------- | ------------------ | ------------------------------------------------- |
| `a1b2`  | 줄이 없음          | 처음 번역한다.                                    |
| `a1b2`  | `a1b2`             | 번역하지 않는다.                                  |
| `c3d4`  | `a1b2`             | 다시 번역한다. 끝날 때까지 이전 번역이 남아 있다. |

수정일로 정하지 않는 이유는 사진이나 좌표만 바뀌어도 수정일이 달라져 번역 한도를 쓰기 때문이다.

### `PlaceImage`

아이템의 추가 사진이다. `url`, `copyright`(가능), `sortOrder`를 저장한다(고유: `placeId`, `sortOrder`). 상세 정보를 다시 받으면 그 장소의 사진을 모두 지우고 새로 저장한다.

### `SyncRun`

`sync:places`나 `sync:daily`를 한 번 실행할 때마다 한 줄이다.

| 칸                                             | 내용                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `kind`                                         | `INITIAL`(`sync:places`), `DAILY`(`sync:daily`)                                |
| `status`                                       | `RUNNING`, `SUCCEEDED`, `FAILED`                                               |
| `syncedDate`                                   | 어느 날짜의 변경까지 받는지. 다음 갱신은 마지막으로 성공한 이 날짜부터 받는다. |
| `startedAt`, `finishedAt`                      | 시작과 끝. 갑자기 꺼지면 `finishedAt`이 비고 `RUNNING`이 남는다.               |
| `savedCount`, `translatedCount`, `failedCount` | 저장, 번역, 실패 건수                                                          |
| `errorMessage`                                 | 실패하거나 다 끝내지 못한 이유                                                 |

## 회원과 활동

| 테이블        | 칸                                                                | 규칙                                                                                    |
| ------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `User`        | `googleSub`(고유), `name`, `email`, `createdAt`, `updatedAt`      | 회원은 `googleSub`로 구분한다. 이메일은 바뀔 수 있어 고유로 하지 않는다.                |
| `Session`     | `tokenHash`(고유), `userId`, `expiresAt`, `createdAt`             | 토큰은 원본 대신 해시로 저장한다. 로그인한 때부터 7일 동안 쓴다.                        |
| `Comment`     | `userId`, `placeId`, `rating`, `content`, `createdAt`, `editedAt` | 회원과 아이템마다 하나다. 별점은 1~5를 DB에서 막는다. `editedAt`이 비면 고친 적이 없다. |
| `ItemLike`    | `userId`, `placeId`, `createdAt`                                  | 조합마다 하나다. 취소하면 줄을 지운다. `createdAt`(누른 때)으로 좋아요 목록을 정렬한다. |
| `CommentLike` | `userId`, `commentId`, `createdAt`                                | 조합마다 하나다. 취소하면 줄을 지운다.                                                  |

- 평균 별점, 댓글 수, 좋아요 수는 저장하지 않고 조회할 때 센다.
- `placeId`가 아이템인지는 DB가 막지 않는다. API가 확인한다.

## 지울 때

| 지우는 것 | 함께 지워지는 것        | 막는 것                                |
| --------- | ----------------------- | -------------------------------------- |
| `Place`   | 번역, 추가 사진         | 댓글이나 좋아요가 있으면 지울 수 없다. |
| `User`    | 세션, 댓글, 누른 좋아요 | 없음                                   |
| `Comment` | 그 댓글의 좋아요        | 없음                                   |

수집은 장소를 지우지 않는다. TourAPI에서 숨김 처리되면 `isHidden`만 바꾼다.

## 인덱스

기본 키와 고유 칸 말고는 아래만 있다. 느린 곳을 확인한 뒤에 더한다.

| 테이블        | 칸                                                                           |
| ------------- | ---------------------------------------------------------------------------- |
| `Place`       | (`type`, `sourceModifiedAt`), (`type`, `endDate`), (`latitude`, `longitude`) |
| `Comment`     | (`placeId`, `createdAt`)                                                     |
| `Session`     | `userId`                                                                     |
| `ItemLike`    | `placeId`                                                                    |
| `CommentLike` | `commentId`                                                                  |

## 스키마를 바꾸는 방법

순서와 명령은 [`packages/database/AGENTS.md`](../../packages/database/AGENTS.md)를, 동시에 하나만 여는 규칙은 [CONTRIBUTING](../08_collaboration/CONTRIBUTING.md#충돌-방지)을 따른다. 이 문서를 같은 PR에서 고친다.

- 데이터가 든 DB는 지우고 새로 만들지 않는다. 마이그레이션으로 바꾼다.
- 데이터가 사라질 수 있는 변경은 먼저 백업한다. 댓글과 회원은 다시 받을 수 없다.

## 미정 사항

- 관리자 권한과 회원 사진을 `User`에 더할지. 경래 웹에 있었지만 스키마에 없어 통합 웹에서는 뺐다. 하경과 경래가 정한다([결정 기록](../08_collaboration/DECISIONS.md)).
- 만료된 세션을 지우는 작업이 없어 행이 쌓인다([ROADMAP](../05_enhancement/ROADMAP.md)).
- 하경 DB의 데이터를 통합 레포의 DB로 옮길지, 옮긴다면 어떻게 할지 정하지 않았다.

## 관련 문서와 출처

- [ADR 0002](../08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md), [ADR 0003](../08_collaboration/adr/0003_SESSION_LOGIN.md)
- `하경:docs/database.md`([보관 목록](../09_archive/README.md))
