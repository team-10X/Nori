# API 계약

- 목적 및 범위: `web`과 `server`가 GraphQL로 주고받을 때 지키는 규칙 가운데 스키마만 봐서는 알기 어려운 것을 정한다.
- 담당 역할: 백엔드(하경), 웹 연결(경래)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(D-011, D-012). 언어와 댓글 규칙은 검토 중(D-005~D-007)
- 구현 상태: 진행 중(서버는 구현. 웹이 쓰지 않는 것은 [아래](#웹이-쓰지-않는-것)에 있음)
- 검증 상태: 부분 검증(서버의 자동 테스트와, 샘플 데이터로 웹에서 부른 결과)

## 범위

- 다루는 것: 언어, 지역 코드, 목록과 댓글의 페이지, 아이템과 댓글의 규칙, 에러, 상태 확인
- 다루지 않는 것: 로그인은 [AUTH](AUTH.md), 테이블은 [DATABASE](../03_data/DATABASE.md), 서버 코드 작성법은 [BACKEND](BACKEND.md)

**정본 파일은 `packages/graphql/schema.graphql`이다.** 쿼리, 필드, 자료형, 기본값은 그 파일에서 본다. 주소는 `/api/graphql`이고, 브라우저로 열면 시험 화면이 나온다.

## 언어

`language`는 `EN`이나 `KO`다. 넣지 않거나 `null`이면 `EN`이다.

| 언어 | 보이는 것                            | `name`, `address`, `description`, `visitInfo` |
| ---- | ------------------------------------ | --------------------------------------------- |
| `EN` | 숨김이 아니고 영어 번역이 있는 장소  | 영어 번역                                     |
| `KO` | 숨김이 아닌 모든 장소. 번역이 없어도 | 한국어 원문                                   |

- 목록, 상세, 지역별 개수, 달력, 근처 장소, 좋아요 목록, 최근 댓글, 내 댓글에 똑같이 적용한다. 건수와 페이지 수도 고른 언어에서 보이는 것만 센다.
- 상세와 그 댓글을 부를 때는 같은 언어를 보낸다. `KO`에서 연 번역 전 아이템에 `language` 없이 `setItemLike`나 `createComment`를 부르면 `NOT_FOUND`다.
- 이름순 정렬, 지역과 분류의 이름, 방문 정보의 제목도 언어를 따른다. 코드로 비교할 때는 이름이 아니라 `regionCode`를 쓴다.
- 검색은 언어와 상관없이 한글과 영어의 이름, 주소에서 찾는다. 띄어쓰기로 나눈 단어가 모두 있어야 한다.
- 에러의 `message`는 언어를 따르지 않는다. 서버가 정한 문구는 한국어이고, 요청문이 틀렸을 때는 GraphQL의 영어 문구가 온다. 화면에 그대로 보여주지 않는다. 웹의 문구는 `apps/web/src/lib/api-error.ts`에 있다.

## 지역과 분류

필터의 항목은 `itemFilters(language)`로 받는다. 표에 없는 코드를 보내면 `BAD_USER_INPUT`이다. 정본은 `apps/server/src/places/item-labels.ts`이고, 영어 이름은 임시로 정했다.

| 코드  | 한국어 | 영어     | 코드 | 한국어   | 영어            |
| ----- | ------ | -------- | ---- | -------- | --------------- |
| 11    | 서울   | Seoul    | 51   | 강원     | Gangwon         |
| 26    | 부산   | Busan    | 43   | 충북     | Chungbuk        |
| 27    | 대구   | Daegu    | 44   | 충남     | Chungnam        |
| 28    | 인천   | Incheon  | 52   | 전북     | Jeonbuk         |
| 30    | 대전   | Daejeon  | 12   | 전남광주 | Jeonnam-Gwangju |
| 31    | 울산   | Ulsan    | 47   | 경북     | Gyeongbuk       |
| 41    | 경기   | Gyeonggi | 48   | 경남     | Gyeongnam       |
| 36110 | 세종   | Sejong   | 50   | 제주     | Jeju            |

광주와 전남은 코드 12 하나다. 여행지의 분류는 `HS`(역사, History), `NA`(자연, Nature), `VE`(문화, Culture), `EX`(체험, Experience)다.

- 여러 지역은 `regions`로 보낸다. 하나라도 맞으면 나온다. 빈 목록은 고르지 않은 것과 같다.
- `region`은 하나만 고를 때 쓴다. 둘을 함께 보내면 **둘 다** 맞는 것만 나온다. 한쪽만 쓴다.
- `festivalRegionCounts`와 `attractionRegionCounts`는 16곳을 `itemFilters`와 같은 순서로 돌려준다. 0인 곳도 있다.
- 지역별 개수는 그 지역 하나를 넣은 목록의 `totalCount`와 같다. 목록에 쓴 검색어, 상태, 기간, 분류, 언어를 똑같이 보내야 맞는다.

## 아이템

### 목록

`festivals`, `attractions`, `likedItems`는 쪽 번호를 쓴다. `page`는 1부터, `pageSize`는 1~24다.

- `festivals`는 `status`를 넣지 않으면 진행 중과 예정만 준다. 끝난 축제는 `ENDED`로 따로 요청한다.
- `from`과 `to`는 그 기간에 하루라도 열리는 축제를 찾는다. `to`가 `from`보다 빠르면 `BAD_USER_INPUT`이다.
- `likedItems`는 로그인이 필요하고 `type`을 꼭 보낸다. 끝난 축제도 나온다.
- `festivalCalendar`의 `days`에는 지난 날짜와 축제가 없는 날짜가 빠져 있다. `month`는 이번 달부터 12개월 뒤까지다.
- 오늘은 한국 날짜로 정한다.

### 상세

- `item`은 끝난 축제도 준다. 없거나, 숨겼거나, 고른 언어에서 볼 수 없으면 모두 `NOT_FOUND`다.
- **`photos`는 상세에서만 요청한다.** 아이템마다 DB를 따로 읽어 목록에서 쓰면 느려진다. 대표 사진이 맨 앞이고 사진마다 저작권 유형이 있다.
- 좌표가 없거나 한국 밖이면 `latitude`와 `longitude`가 `null`이다.
- 댓글이 없으면 `averageRating`은 `null`이다. 반올림하지 않은 값이므로 웹에서 자릿수를 맞춘다.
- `visitInfo`는 값이 있는 항목만 정해진 순서로 준다. 제목도 서버가 붙인다.
- `nearbyPlaces`는 5km 안의 가까운 순 12곳이다. `types`는 고른 `type`과 상관없이 주변에 있는 종류를 모두 담는다. 종류를 고르는 탭을 만들 때 쓸 수 있고, 지금 웹에는 그 탭이 없다. 아이템에 좌표가 없으면 둘 다 빈 목록이다.

### 좋아요

`setItemLike`와 `setCommentLike`는 뒤집기가 아니라 **누른 뒤의 상태**를 보낸다. 여러 번 보내도 결과가 같다. 시작 전 축제에도 누를 수 있다. 자신의 댓글에 누르면 `FORBIDDEN`이다.

## 댓글

`comments`와 `myComments`는 최신순으로 10개씩 준다. 다음 것은 받은 `nextCursor`를 `after`로 보내 받고, `null`이면 끝이다. 커서의 내용은 웹에서 만들거나 해석하지 않는다.

```graphql
query ItemComments($itemId: Int!, $after: String, $language: Language) {
  comments(itemId: $itemId, after: $after, language: $language) {
    comments {
      id
      authorName
      rating
      content
      createdAt
    }
    nextCursor
  }
  myComment(itemId: $itemId, language: $language) {
    id
    rating
    content
  }
}
```

| 쿼리             | 걸러내는 것                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `comments`       | 로그인한 회원 자신의 댓글을 뺀다. 자신의 것은 `myComment`로 받아 따로 보여준다.                                                                                          |
| `myComments`     | 로그인이 필요하다. 고른 언어에서 볼 수 없는 아이템의 댓글을 뺀다. `totalCount`도 뺀 뒤의 수다.                                                                           |
| `recentComments` | 고른 언어에서 볼 수 있는 아이템의 최근 댓글 100개를 살펴 20자 미만인 글, 같은 내용, 같은 아이템의 댓글을 빼고 `limit`(1~12)개까지 준다. 그래서 `limit`보다 적을 수 있다. |

쓰는 규칙(D-007, 검토 중)은 다음과 같다.

- 별점은 1~5의 정수, 내용은 앞뒤 공백을 빼고 1~1,000자다. 둘 다 필수다.
- 아이템마다 하나만 쓴다. 이미 있으면 `CONFLICT`다.
- 시작하지 않은 축제에 쓰면 `BAD_USER_INPUT`이고 `details.itemId`에 이유가 있다. 끝난 축제에는 쓸 수 있다.
- 다른 회원의 댓글을 고치거나 지우면 `FORBIDDEN`, 없는 댓글이면 `NOT_FOUND`다.
- 내용은 회원이 쓴 그대로다. HTML로 넣지 않는다.

## 에러

`errors[].extensions.code`로 구분한다. 문구로 구분하지 않는다. 아래 예시에서 `locations`는 뺐다. 정본은 `apps/server/src/common/errors/error-code.ts`다.

| 코드                     | 뜻                                                                       |
| ------------------------ | ------------------------------------------------------------------------ |
| `BAD_USER_INPUT`         | 입력값이나 요청문이 잘못되었다. 입력값 검사라면 `details`에 이유가 있다. |
| `UNAUTHENTICATED`        | 로그인하지 않았거나, 세션이 끝났거나, Google 토큰이나 코드가 잘못되었다. |
| `FORBIDDEN`              | 로그인했지만 할 수 없는 일이다.                                          |
| `NOT_FOUND`              | 없거나 볼 수 없다.                                                       |
| `CONFLICT`               | 이미 있는 것과 겹친다.                                                   |
| `EXTERNAL_SERVICE_ERROR` | Google을 부르지 못했다.                                                  |
| `SERVICE_UNAVAILABLE`    | 설정이 없어 지금은 쓸 수 없는 기능이다.                                  |
| `INTERNAL_SERVER_ERROR`  | 서버의 오류다. 내용은 서버 로그에만 남는다.                              |

```json
{
  "message": "입력값 검증에 실패했습니다.",
  "path": ["festivals"],
  "extensions": {
    "code": "BAD_USER_INPUT",
    "details": { "to": ["끝 날짜가 시작 날짜보다 빠릅니다."] }
  }
}
```

`me`와 `myComment`는 비회원이면 에러가 아니라 `null`이다. `logout`은 비회원이 불러도 성공이다.

## 상태 확인

`GET /api/health`가 유일한 REST 주소다. 컨테이너와 로드밸런서가 쓴다. DB를 조회할 수 있으면 200과 `{"status":"ok"}`, 아니면 503과 `{"status":"error"}`다. GraphQL의 `health`는 DB를 확인하지 않는다.

## 웹이 쓰지 않는 것

서버에는 있지만 지금 웹이 요청하지 않는다.

- 쿼리와 뮤테이션: `itemFilters`, `health`, `login`
- 인자: 목록의 `sort`와 하나짜리 `region`(웹은 `regions`를 쓴다), 여행지의 `category`, `nearbyPlaces`의 `type`, `recentComments`의 `limit`
- 필드: `Item`의 `category`와 `images`(웹은 `photos`를 쓴다), `NearbyPlaces`의 `types`, 댓글의 `updatedAt`

## 검증 기준

`apps/server/test`의 자동 테스트가 확인한다.

- 언어(`language.test.ts`), 지역 코드와 개수(`item-regions.test.ts`), 사진(`item-photos.test.ts`), 달력(`festival-calendar.test.ts`)
- 근처 장소(`nearby.test.ts`), 좋아요(`likes.test.ts`, `liked-items.test.ts`), 댓글(`comments.test.ts`, `comments-with-item.test.ts`)
- 에러 형식(`e2e/api-error.test.ts`), 상태 확인(`health.test.ts`)

## 미정 사항

- 지역과 분류의 영어 이름을 확정하는 일(하경, 경래)
- 관리자 권한과 회원 사진, 문화시설의 자리는 [결정 기록](../08_collaboration/DECISIONS.md)에서 관리한다.

## 영향받는 문서

[AUTH](AUTH.md), [BACKEND](BACKEND.md), [FRONTEND](FRONTEND.md), [I18N](I18N.md), [ARCHITECTURE](../02_architecture/ARCHITECTURE.md), [MVP](../01_planning/MVP.md), [용어집](../01_planning/GLOSSARY.md)

출처: `하경:docs/designs/mvp-1/02-items.md`, `하경:docs/architecture.md`([보관 목록](../09_archive/README.md))
