# 로그인과 세션

- 목적 및 범위: Google로 회원을 확인하고 세션을 유지하는 규칙과, 웹에서 로그인하고 돌아오는 흐름을 정한다.
- 담당 역할: 백엔드(하경), 웹 연결(경래)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(D-013)
- 구현 상태: 구현
- 검증 상태: 부분 검증(가짜 Google을 쓰는 자동 테스트와, DB에 세션을 넣어 본 웹 화면. **실제 Google 계정으로 확인한 적 없음**)

정한 이유와 기각한 방법은 [ADR 0003](../08_collaboration/adr/0003_SESSION_LOGIN.md)에 있다. 정본 파일은 서버의 `apps/server/src/auth/`와 아래 [웹 흐름](#웹-흐름)의 코드다.

## 로그인하는 두 방법

| 뮤테이션                                 | 보내는 것                    | 필요한 환경 변수                                           |
| ---------------------------------------- | ---------------------------- | ---------------------------------------------------------- |
| `loginWithGoogleCode(code, redirectUri)` | 동의 화면에서 받은 인가 코드 | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CORS_ORIGINS` |
| `login(idToken)`                         | Google ID 토큰               | `GOOGLE_CLIENT_ID`                                         |

`loginWithGoogleCode`는 코드를 ID 토큰으로 바꾼 뒤 `login`과 똑같이 처리한다. 결과도 같다.

1. ID 토큰의 서명, 만료, 발급한 곳, 받는 곳(`GOOGLE_CLIENT_ID`)을 검사한다.
2. Google 계정 식별값(`sub`)으로 회원을 찾는다. 없으면 만든다. 이메일이 같아도 식별값이 다르면 다른 회원이다.
3. 세션을 만들고 응답의 `Set-Cookie`로 토큰을 보낸다.

- 이름은 처음 로그인할 때만 저장한다. 성을 뺀 이름(`given_name`)을 쓰고, 없으면 전체 이름(`name`)을 쓴다. 이메일은 로그인할 때마다 맞춘다.
- 이메일과 이름이 토큰에 있어야 한다. 웹은 동의 화면에서 `openid`, `email`, `profile` 범위를 요청한다.
- 코드와 토큰, Google의 비밀 값은 DB와 로그에 남기지 않는다.
- `state` 확인은 API가 하지 않는다. 동의 화면을 여는 [웹](#로그인)의 몫이다.

### `redirectUri` 허용 규칙

`CORS_ORIGINS`에 있는 출처 뒤에 `/auth/google/callback`을 붙인 주소와 **글자까지 같아야** 한다. 물음표 뒤의 값이나 끝의 `/`가 붙어도 거절하고, 거절하면 Google에 보내지 않는다.

- **개발에서도 검사한다.** 코드의 기본값은 빈 값이고, `.env.example`의 예시 값은 `CORS_ORIGINS=http://localhost:3000`이다. 값이 비어 있거나 웹 주소와 다르면 이 방법의 로그인이 모두 `BAD_USER_INPUT`이다. 웹 포트를 바꾸면 이 값도 함께 바꾼다.
- `CORS_ORIGINS`의 주소 끝에 `/`를 붙이지 않는다.
- 같은 주소를 Google Cloud Console의 승인된 리디렉션 URI에도 넣는다.

## 세션

| 항목      | 값                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| 유효기간  | 로그인한 때부터 7일. 사용해도 늘지 않는다.                                                                  |
| 토큰      | 무작위 32바이트. 회원의 브라우저에만 있다.                                                                  |
| DB        | `Session` 테이블에 토큰의 SHA-256 해시, 회원, 끝나는 때, 만든 때를 저장한다. 토큰의 원본은 저장하지 않는다. |
| 쿠키 이름 | `nori_session`                                                                                              |
| 쿠키 속성 | `HttpOnly`, `SameSite=Lax`, `Path=/`, 세션과 같은 만료. 운영에서 `Secure`                                   |

- 요청마다 쿠키의 토큰을 해시로 바꿔 세션을 찾는다. 없거나 끝났으면 비회원이다.
- 기기마다 세션이 따로다. `logout`은 지금 기기의 세션을 지우고 쿠키를 지운다.
- `deleteMyAccount`는 회원과 함께 모든 세션, 댓글, 좋아요를 지운다. 다시 로그인하면 새 회원이다.
- 만료된 세션의 행을 지우는 작업은 없다.

로그인이 필요한 API에는 `LoginGuard`를 붙인다. 쓰는 방법은 [BACKEND](BACKEND.md#로그인한-회원만-쓰는-기능)에 있다.

## 환경 변수

이름과 기본값의 정본은 [ENVIRONMENT](../06_infrastructure/ENVIRONMENT.md)다. `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CORS_ORIGINS`가 모두 없어도 서버는 켜진다. `GOOGLE_CLIENT_SECRET`은 `server`에만 둔다. `GOOGLE_CLIENT_ID`는 웹에도 따로 넣는다.

## 에러

| 상황                                                        | 코드                     |
| ----------------------------------------------------------- | ------------------------ |
| `code`나 `idToken`이 비었거나 `redirectUri`가 허용되지 않음 | `BAD_USER_INPUT`         |
| 코드가 틀렸거나, 만료되었거나, 이미 씀                      | `UNAUTHENTICATED`        |
| ID 토큰이 없거나 잘못됨. 이메일이나 이름이 없음             | `UNAUTHENTICATED`        |
| Google에 연결하지 못했거나 클라이언트 설정이 틀림           | `EXTERNAL_SERVICE_ERROR` |
| `loginWithGoogleCode`에 필요한 Google ID나 비밀 값이 없음   | `SERVICE_UNAVAILABLE`    |
| `login`에 필요한 `GOOGLE_CLIENT_ID`가 없음                  | `INTERNAL_SERVER_ERROR`  |
| 로그인이 필요한 API를 비회원이 부름                         | `UNAUTHENTICATED`        |

로그인에 실패하면 쿠키를 보내지 않고 회원과 세션도 만들지 않는다. 코드의 뜻은 [API_CONTRACT](API_CONTRACT.md#에러)에 있다.

## 웹 흐름

웹은 `loginWithGoogleCode`를 쓴다. 브라우저는 웹 주소와만 통신하고 Next.js 서버가 쿠키를 API와 주고받는다(D-013).

| 코드(`apps/web/src/`)               | 하는 일                                                        |
| ----------------------------------- | -------------------------------------------------------------- |
| `app/auth/google/route.ts`          | 로그인 시작. Google 동의 화면으로 보낸다.                      |
| `app/auth/google/callback/route.ts` | Google이 돌려보내는 곳. 세션 쿠키를 브라우저에 심는다.         |
| `features/auth/`                    | 로그인 화면, 로그인 링크, 회원 조회, 로그아웃, 이름 수정, 탈퇴 |
| `lib/auth-cookie.ts`                | 쿠키 이름, API의 `Set-Cookie`에서 세션을 꺼내는 함수           |
| `lib/return-to.ts`                  | 로그인 뒤 돌아갈 주소의 검사                                   |
| `lib/viewer.ts`                     | 세션 쿠키를 API 요청에 붙이는 자리                             |

### 로그인

1. 로그인 링크가 지금 주소를 `returnTo`에 담아 `/login`으로 보낸다. 이미 로그인했으면 바로 `returnTo`로 돌아간다.
2. "Google로 계속하기"가 `/auth/google`을 연다. 무작위 `state`와 `returnTo`를 `nori_oauth` 쿠키(10분, `HttpOnly`, `Path=/auth/google`)에 두고 Google로 보낸다.
3. Google이 `/auth/google/callback`으로 `code`와 `state`를 보낸다. **쿠키의 `state`와 다르면 API를 부르지 않고 실패로 끝낸다.**
4. `loginWithGoogleCode`에 `code`와 `redirectUri`를 보낸다.
5. 응답의 `Set-Cookie`에서 `nori_session`을 찾아 토큰과 만료 시각을 브라우저에 다시 심고 `returnTo`로 보낸다. 쿠키가 없으면 실패다.

`redirectUri`는 `APP_ORIGIN`이 있으면 그 주소로, 없으면 요청의 주소로 만든다. `nori_oauth`는 성공하든 실패하든 콜백에서 지운다.

### 실패했을 때

| 상황                                                          | 가는 곳                              | 웹 서버 로그                                                                               |
| ------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| 웹에 `GOOGLE_CLIENT_ID`가 없음                                | `/login`에 "지금은 로그인할 수 없음" | `Google 로그인 실패: GOOGLE_CLIENT_ID 없음`                                                |
| 동의 화면에서 취소함                                          | 오류 표시 없이 `returnTo`            | 없음                                                                                       |
| `state`가 다르거나, `code`가 없거나, `nori_oauth` 쿠키가 끝남 | `/login`에 "로그인에 실패"           | `Google 로그인 실패: <까닭>`. 까닭은 `state 불일치`, `인가 코드 없음`, `저장된 state 없음` |
| API가 `SERVICE_UNAVAILABLE`을 줌                              | `/login`에 "지금은 로그인할 수 없음" | `Google 로그인 실패: <코드>`                                                               |
| 그 밖의 API 오류, API에 닿지 못함                             | `/login`에 "로그인에 실패"           | `Google 로그인 실패: <코드>`                                                               |

로그에는 까닭이나 에러 코드만 남긴다. 인가 코드와 `state` 값은 남기지 않는다. 에러 객체에도 인가 코드가 들어 있다. API에 닿지 못했으면 코드는 `UNKNOWN`이다.

### 돌아갈 주소

`safeReturnTo`가 로그인 화면, 로그인 시작, 콜백에서 모두 검사한다. 다른 사이트로 갈 수 있는 값은 `/`로 바꾼다.

- `/`로 시작하지 않으면 거절한다.
- 제어 문자(탭, 줄바꿈 등)나 `\`가 있으면 거절한다. 브라우저는 `/<탭>/host`를 `//host`로 읽는다.
- 주소로 해석했을 때 사이트가 달라지거나 경로가 `//`로 시작하면 거절한다. `/.//host` 같은 값이다.

### 로그인한 동안

- `viewerHeaders()`가 브라우저의 쿠키에서 `nori_session`만 골라 API에 보낸다. 토큰에 쓸 수 없는 글자가 섞였으면 비회원으로 본다.
- `fetchMe()`는 쿠키가 없으면 API를 부르지 않는다. 조회에 실패하면 웹 서버 로그에 `회원 조회 실패: <코드>`를 남긴다. Next.js가 화면을 미리 그리는 단계를 끝내며 거절한 것은 실패가 아니므로 `unstable_rethrow`로 넘기고 기록하지 않는다. 비회원과 조회 실패를 나누는 규칙은 [FRONTEND](FRONTEND.md#비회원과-조회-실패)에 있다.
- 로그아웃은 API의 `logout`으로 세션을 지운 뒤 브라우저의 쿠키를 지운다. API에 닿지 못해도 쿠키는 지운다. 그때 DB에 남은 세션은 기한이 지나면 끝난다. 요청이 웹 서버에 닿지 못하면(네트워크 끊김) 쿠키도 그대로다. 화면을 두고 토스트로 알린다(`features/auth/use-logout.ts`).

### 이름 수정과 탈퇴

둘 다 마이페이지에 있다. 누구의 것인지는 API가 세션으로 정한다.

- **이름:** 앞뒤 공백을 빼고 1~30자다. 웹은 보이지 않는 문자만으로 된 이름도 막는다(`features/auth/rules.ts`). API는 이것을 막지 않는다. 저장하면 화면을 다시 받아 헤더에도 새 이름이 나온다.
- **탈퇴:** 지워지는 것을 대화상자로 알리고 한 번 더 묻는다. 성공하면 세션 쿠키와 이 탭에 남겨 둔 댓글을 지우고 홈으로 보낸다. Google 계정에 남는 연결을 끊는 링크도 보여준다.
- 탈퇴에 `UNAUTHENTICATED`가 오면 쿠키를 지우고 홈으로 보내며 "이미 로그아웃되었거나 탈퇴가 끝났을 수 있습니다"라고 알린다. 앞의 탈퇴가 끝났는데 응답만 받지 못했을 수 있다. 그 밖의 실패에는 쿠키를 두고 대화상자에 까닭을 보여준다.

### 다른 탭에서 회원이 바뀌었을 때

탭으로 돌아올 때(`visibilitychange`) 서버 액션 `currentViewer`로 회원을 확인한다. 로그인, 로그아웃, 다른 회원으로 바뀌었으면 앞의 회원이 누른 좋아요를 잊고 화면을 다시 받는다. 확인에 실패하면 그대로 둔다. 코드는 `features/likes/LikesProvider.tsx`다.

### 세션이 끝났을 때 쓰던 댓글

댓글을 저장하다 `UNAUTHENTICATED`를 받으면 쓰던 글을 지키고 로그인 링크를 보여준다.

1. 별점과 글, 회원 번호, 수정 중이었는지를 이 탭의 `sessionStorage`에 둔다. 실패한 뒤에 더 고친 글도 바뀔 때마다 다시 둔다.
2. 로그인하고 같은 화면으로 돌아오면 꺼내서 칸을 채운다. 꺼낸 값은 지운다.
3. **다른 회원으로 로그인했으면 보여주지 않고 버린다.**

코드는 `features/comments/draft-storage.ts`와 `CommentList.tsx`다. 저장이 막힌 브라우저에서는 남지 않는다.

## 검증 기준

`apps/server/test/integration`의 `login.test.ts`, `login-with-code.test.ts`, `session.test.ts`, `delete-account.test.ts`가 확인한다. Google은 가짜로 바꾼다.

웹은 `apps/web/test/unit`의 `lib.test.ts`가 세션 쿠키의 해석과 돌아갈 주소를, `comments.test.ts`가 남겨 둔 글의 복원을, `member.test.ts`가 이름과 탈퇴 액션을 확인한다. 브라우저에서 확인한 것은 [QA_RESULTS](../07_testing/QA_RESULTS.md)에 있다. 콜백 코드의 자동 테스트는 없다.

확인하지 못한 것은 실제 동의 화면에서 받은 코드의 교환, 실제 ID 토큰의 검사, 휴대폰과 앱 안 브라우저의 로그인이다.

## 미정 사항

- 인가 코드 방식으로 확정하는가, `login(idToken)`을 남기는가(하경, 경래)
- 유효기간. 팀 기획서는 30일에 사용하면 연장이었다(팀).
- 만료된 세션을 지우는 방법(하경)

## 관련 문서와 출처

- [API_CONTRACT](API_CONTRACT.md), [FRONTEND](FRONTEND.md), [ENVIRONMENT](../06_infrastructure/ENVIRONMENT.md), [API_KEY_SETUP](../03_data/API_KEY_SETUP.md)
- `하경:docs/designs/mvp-1/05-google-login.md`([보관 목록](../09_archive/README.md))
