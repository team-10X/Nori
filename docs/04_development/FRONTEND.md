# 웹 코드 작성법

- 목적 및 범위: `apps/web`에서 화면을 더하거나 고치는 방법을 정한다. 화면별 구성은 [WEB_SCREENS](WEB_SCREENS.md)에 있다.
- 담당 역할: 웹(경래)
- 최종 갱신: 2026-12-31
- 합의 상태: 제안. 경래의 웹 코드를 기준으로 삼는 것은 합의(D-001). 디자인은 홍균이 총괄(D-036)
- 구현 상태: 구현(API 연결까지. 맛집과 방문 도장은 닫아 둠)
- 검증 상태: 부분 검증(자동 테스트와 샘플 데이터로 본 화면. 범위는 [QA_RESULTS](../07_testing/QA_RESULTS.md))

API의 규칙은 [API_CONTRACT](API_CONTRACT.md), 로그인은 [AUTH](AUTH.md), 화면 언어는 [I18N](I18N.md), 색과 글꼴은 [DESIGN](../../DESIGN.md)에 있다.

## 폴더와 역할

경로는 모두 `apps/web/src` 아래다. 코드에서는 `@/`로 부른다.

| 위치                    | 내용                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `app/`                  | 라우트. 메타 정보를 만들고 `features`의 화면을 부른다. `sitemap.ts`, `robots.ts`도 여기다. |
| `features/<기능>/`      | 기능 하나의 화면, 요청, 규칙                                                               |
| `components/`           | 여러 화면이 함께 쓰는 요소                                                                 |
| `interfaces/`           | 화면이 쓰는 타입. API의 타입과 다르다.                                                     |
| `lib/`                  | API 주소와 쿠키, 에러 문구, 주소 계산, 화면 언어(`i18n/`)                                  |
| `constants/features.ts` | 아직 열지 않은 기능의 스위치                                                               |
| `styles/`               | 디자인 토큰, 전역 스타일, 모바일 기준 너비                                                 |
| `proxy.ts`              | 닫힌 주소를 404로 돌리는 곳                                                                |
| `gql/`                  | codegen이 만드는 파일. 손으로 고치지 않는다.                                               |

### 기능 폴더의 파일

`features/comments/`가 전체 모양을 보기 좋은 예다. 필요한 파일만 만든다.

| 파일         | 하는 일                                                                         |
| ------------ | ------------------------------------------------------------------------------- |
| `queries.ts` | GraphQL 요청문. `@/gql`의 `graphql()`로 쓴다.                                   |
| `api.ts`     | API를 부르는 함수. 화면 언어를 API 값으로 바꾸고 결과를 화면 타입으로 돌려준다. |
| `mapper.ts`  | API 응답을 `interfaces/`의 타입으로 바꾸는 순수 함수                            |
| `actions.ts` | 서버 액션(`'use server'`). 입력을 검사하고 `api.ts`를 부른다.                   |

API의 `FESTIVAL`, `ATTRACTION`은 `features/contents/mapper.ts`에서 화면의 `EVENT`, `PLACE`로 바뀐다. 필드가 바뀌면 mapper를 고치고 화면 컴포넌트는 되도록 그대로 둔다.

## 데이터 흐름

```text
처음 그릴 때      서버 컴포넌트 ──────────────▶ api.ts ─▶ graphql-request ─▶ API
더 보기, 쓰기     클라이언트 컴포넌트 ─▶ actions.ts ─▶ api.ts ─▶ (위와 같음)
```

- **브라우저는 API를 직접 부르지 않는다.** 클라이언트 컴포넌트는 `api.ts`를 가져오지 않고 서버 액션을 부른다.
- API 주소는 `lib/graphql.ts` 한 곳에서 정한다. `API_URL`이 있으면 그 값을, 없으면 `NEXT_PUBLIC_GRAPHQL_URL`을 쓴다([ENVIRONMENT](../06_infrastructure/ENVIRONMENT.md#웹-appswebenvlocal)).
- 회원마다 결과가 다른 요청(목록과 상세의 하트, 댓글, 마이페이지)에는 `lib/viewer.ts`의 `viewerHeaders()`를 함께 보낸다. 브라우저의 쿠키 가운데 세션 쿠키만 골라 넘긴다. 최근 댓글처럼 누구에게나 같은 정보에는 보내지 않는다.
- 쿠키와 `searchParams`는 요청이 와야 아는 값이다. 이를 읽는 컴포넌트는 `<Suspense>` 안에 둔다.

### 서버 액션

서버 액션은 누구나 아무 값으로 부를 수 있다. 화면에서 검사했어도 액션에서 다시 검사한다.

- 번호, 쪽, 커서, 별점, 글, 언어를 검사하고 틀리면 API를 부르지 않는다. 권한은 API가 판단한다.
- 화면 언어는 쿠키가 아니라 인자로 받는다([I18N](I18N.md#서버-액션의-언어)).
- 실패의 까닭을 화면에 알려야 하면 `interfaces/result.ts`의 `Result`를 돌려준다. 예외를 던지면 에러 코드가 화면에 전해지지 않는다. `lib/action.ts`의 `run`, `INVALID`, `isId`를 쓴다.
- `Result`를 주는 액션도 네트워크가 끊기면 예외가 난다. 부르는 쪽에서 `.catch(noResponse)`를 붙여 `UNKNOWN`으로 바꾼다. 붙이지 않으면 오류 화면으로 넘어간다.
- 댓글을 저장하거나 지운 뒤에는 `router.refresh()`로, 이름을 고친 뒤에는 액션의 `refresh()`로 화면을 다시 받는다. 좋아요는 다시 받지 않는다.

### 좋아요와 지금 회원

축제·여행지의 하트와 댓글의 좋아요는 `features/likes/`가 맡는다. 새 하트 버튼은 `ItemLikeButton`이나 `CommentLikeButton`을 쓴다.

- `LikesProvider`가 모든 화면을 감싸고, 이 탭에서 누른 결과를 함께 쓴다. 목록에서 누르면 상세와 마이페이지에도 보인다.
- 누르면 바로 바뀌고, 저장하지 못하면 되돌리고 알린다. 빠르게 여러 번 누르면 한 번에 하나씩 보내 마지막 상태로 맞춘다.
- 비회원이 누르면 바꾸지 않고 `Popover`로 로그인을 안내한다.
- 좋아요에는 웹 서버가 받은 시각(`at`)이 붙는다. 저장하고 있지 않으면 더 새 값을 보여준다. 조회하는 함수는 `lib/requested-at.ts`로 시각을 구한다.
- 탭으로 돌아올 때 회원을 다시 확인한다. 바뀌었으면 앞의 회원이 누른 것을 잊고 화면을 다시 받는다([AUTH](AUTH.md#다른-탭에서-회원이-바뀌었을-때)).

## 캐시

`next.config.ts`에서 Cache Components를 켰다. `'use cache'`를 쓰는 함수만 결과를 기억한다. 지금은 셋이다.

| 함수                                                      | 기억하는 것                  | 기간      |
| --------------------------------------------------------- | ---------------------------- | --------- |
| `features/contents/metadata.ts`의 `loadMetadata`          | 상세의 제목, 소개, 대표 사진 | `minutes` |
| `app/sitemap.ts`의 `loadDetails`                          | 상세 주소 목록               | `hours`   |
| `features/contents/weather.ts`의 `fetchWeather`(외부 API) | 좌표별 7일 예보              | `hours`   |

- **회원마다 다른 값은 넣지 않는다.** 댓글, 회원 정보, 하트가 들어 있는 목록처럼 `viewerHeaders()`를 쓰는 요청이 그렇다. 메타 정보는 하트가 없는 `Item` 요청을 따로 쓴다.
- 언어처럼 결과를 바꾸는 값은 인자로 받는다. 인자가 다르면 따로 기억한다.
- **일시적인 실패를 기억하지 않는다.** 캐시하는 함수는 실패하면 예외를 던지고, 부르는 쪽에서 잡아 대신 보여줄 것을 고른다. 함수 안에서 잡으면 실패한 결과가 기억된다. "없는 아이템"은 실패가 아니라 결과이므로 기억한다.
- `fetchMe`의 `cache()`는 React의 함수다. 요청 하나 안에서만 결과를 다시 쓴다.

## 에러

API의 `extensions.code`를 `lib/api-error.ts`의 `toErrorCode`로 꺼내고 `errorMessage`로 문구를 고른다. API의 `message`는 보여주지 않는다. API에 닿지 못했거나 모르는 코드면 `UNKNOWN`이다. 하던 일에 따라 말이 달라야 하면 `MESSAGES_BY_TASK`에 더한다.

| 상황                       | 처리                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 화면의 핵심 정보 조회 실패 | 예외를 그대로 던진다. `app/error.tsx`가 "다시 시도" 버튼을 보여준다.                                           |
| 상세의 `NOT_FOUND`         | `api.ts`가 `null`을 돌려주고 화면이 `notFound()`를 부른다. 다른 실패와 섞지 않는다.                            |
| 달력                       | 실패한 자리에 오류와 "다시 시도"를 보여준다(`LoadErrorBoundary`). 달력이 실패하면 그날의 축제도 나오지 않는다. |
| 좋아요 저장 실패           | 되돌리고 토스트로 알린다. 로그인이 풀렸으면 로그인 안내를 띄운다.                                              |
| 이름 저장, 탈퇴 실패       | 입력칸이나 대화상자를 연 채 까닭을 보여준다.                                                                   |
| 근처 장소, 날씨, 최근 댓글 | 그 칸만 숨긴다.                                                                                                |
| 댓글 저장 실패             | 쓰던 글을 두고 칸 아래에 까닭을 보여준다.                                                                      |

### 비회원과 조회 실패

`fetchMe()`는 비회원이거나 세션이 끝났으면 `null`을, **조회에 실패하면 예외를** 준다. 실패를 비회원으로 다루면 로그인한 사람의 댓글이 사라진 것처럼 보인다.

| 부르는 곳   | 조회에 실패하면                                      |
| ----------- | ---------------------------------------------------- |
| 상세의 댓글 | 오류 문구를 보여준다.                                |
| 마이페이지  | 오류 화면을 보여준다. 로그인 화면으로 보내지 않는다. |
| 헤더        | 로그인 아이콘을 보여준다.                            |
| 로그인 화면 | 로그인 화면을 그대로 보여준다.                       |

## 요청문과 codegen

`codegen.ts`는 커밋된 `packages/graphql/schema.graphql`을 읽는다. API를 켜지 않아도 된다. `queries.ts`를 고치거나 스키마가 바뀌면 다시 만들어 함께 커밋한다.

```bash
pnpm --filter @nori/web codegen
```

생성 파일의 목록은 [PROJECT_STRUCTURE](../02_architecture/PROJECT_STRUCTURE.md#생성-파일)에, 충돌을 푸는 방법은 [CONTRIBUTING](../08_collaboration/CONTRIBUTING.md#충돌-방지)에 있다. 목록 요청에는 `photos`를 넣지 않는다([이유](API_CONTRACT.md#상세)).

## 스타일과 공통 UI

- vanilla-extract로 쓴다. 컴포넌트 옆의 `<이름>.css.ts`에 두고 `styles`로 가져온다.
- 색, 간격, 모서리는 `styles/tokens.css.ts`의 `vars`를 쓴다. 값의 뜻은 [DESIGN](../../DESIGN.md)에 있다. 토큰을 쓰지 않은 색이 아직 여러 파일에 남아 있다.
- 새로 만들기 전에 `components/`를 본다. 버튼과 상태 뱃지는 `ui.css.ts`, 그 밖에 `ConfirmDialog`, `Field`, `PillTabs`, `Popover`, `Rating`, `Skeleton`, `StateMessage`, `Toast`가 있다.
- 공통 UI는 개발 서버의 `/dev/ui`에서 본다. API를 부르지 않는다. 공통 UI를 더하면 `app/dev/ui/Gallery.tsx`에도 넣는다.

## 닫아 둔 기능

`constants/features.ts`의 `food`와 `stamps`가 `false`다. API에 두 기능이 없다(D-008).

- 메뉴, 링크, 탭, 요청을 이 값으로 숨긴다. 기능과 관련된 화면을 더하면 같은 값을 확인한다.
- `lib/closed-path.ts`가 닫힌 주소를 정한다. `/food`는 기능을 켤 때까지, `/dev`는 운영에서 닫는다.
- `proxy.ts`가 닫힌 주소를 없는 주소로 넘긴다. 화면을 조각으로 나눠 보내기 때문에, 그리다가 `notFound()`를 부르면 상태 코드가 200이 된다. 새 주소를 닫을 때는 `proxy.ts`의 `matcher`에도 더한다.
- 값만 `true`로 바꾼다고 동작하지 않는다. 맛집은 `features/contents/api.ts`, 도장은 `features/stamps/api.ts`가 예외를 던진다.

## 테스트

`apps/web/test/unit`에 Vitest 단위 테스트가 있다. DB와 API가 필요 없다. 실행 방법은 [TESTING](../07_testing/TESTING.md)에 있다.

| 파일               | 확인하는 것                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `actions.test.ts`  | 댓글과 목록 액션이 잘못된 입력을 API까지 보내지 않는지                                    |
| `comments.test.ts` | 댓글 규칙, 응답 변환, 남겨 둔 글의 복원                                                   |
| `contents.test.ts` | 응답 변환, 지역 코드, 사진 주소, 검색 조건, 날짜와 발췌                                   |
| `likes.test.ts`    | 좋아요의 저장과 되돌리기, 새 값의 선택, 회원이 바뀔 때                                    |
| `calendar.test.ts` | 달력 주소의 해석, 볼 수 있는 달, 색 단계, 화살표 키                                       |
| `member.test.ts`   | 좋아요·이름·탈퇴 액션의 입력과 쿠키, 저장한 곳의 쪽 계산                                  |
| `i18n.test.ts`     | 코드에 쓴 문구가 영어 사전에 모두 있는지                                                  |
| `lib.test.ts`      | 에러 코드와 문구, 세션 쿠키, 닫힌 주소, 언어, 로그인 뒤 돌아갈 주소                       |
| `viewer.test.ts`   | 회원 조회의 실패를 기록하는지, Next.js가 미리 그리기를 끝내며 거절한 것은 기록하지 않는지 |

컴포넌트를 그려 보는 테스트와 브라우저 자동 테스트는 없다. 화면은 직접 열어 확인한다.

## 알려진 한계

- 없는 번호의 상세 주소는 404 화면과 `noindex`를 주지만 HTTP 상태는 200이다.
- 내 일정은 최근에 하트를 누른 축제 240개까지만 보여준다. 넘으면 화면에 알린다.
- 달력에서 고른 날의 축제는 24개까지 보여주고, 나머지는 목록으로 이어 준다.
- 정렬, 여행지 분류 필터는 API에 있지만 화면이 없다.
- 상세의 지도는 Google이 문서로 보장하지 않는 임베드 주소를 쓴다. 바뀌거나 막힐 수 있다(`features/contents/map-url.ts`).
- 날씨에 쓰는 Open-Meteo의 무료 사용은 비상업 용도에 한한다고 `features/contents/weather.ts`에 적혀 있다.
- 경래가 쓴 축제 한 줄 소개(`list-summaries.ts`)는 옛 DB의 번호라 연결을 끊었다. 목록에는 설명의 앞부분이 나온다.

## 관련 문서와 출처

- [ARCHITECTURE](../02_architecture/ARCHITECTURE.md), [TECH_STACK](../02_architecture/TECH_STACK.md), [ADR 0001](../08_collaboration/adr/0001_GRAPHQL_CODE_FIRST.md)
- 코드: `apps/web/src/`
