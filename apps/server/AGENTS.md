# apps/server 작업 안내

- 목적 및 범위: GraphQL API 코드를 고칠 때만 필요한 규칙이다. 공통 규칙은 [루트 AGENTS](../../AGENTS.md)에 있다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 해당 없음

먼저 [서버 코드 작성법](../../docs/04_development/BACKEND.md)을 읽는다. 응답이나 규칙을 바꾸면 [API 계약](../../docs/04_development/API_CONTRACT.md)도, 로그인을 고치면 [AUTH](../../docs/04_development/AUTH.md)도 같은 PR에서 고친다.

## 지킬 것

- GraphQL 입력은 resolver에서 `parseArgs`로 검사한다. 전역 검증 파이프는 GraphQL 입력을 검사하지 않는다.
- 규칙과 DB 조회는 service에 둔다. resolver에서 DB를 쓰지 않는다.
- 에러는 `AppError(코드)`로 던진다. `message`와 `details`에 내부 정보를 넣지 않는다.
- 로그인이 필요하면 `@UseGuards(LoginGuard)`와 `@LoginUser()`를 쓴다. 회원 번호를 입력으로 받지 않는다.
- 생성자 주입에는 `@Inject(클래스)`를 붙인다. 그 클래스를 `import type`으로 가져오지 않는다.
- 장소가 보이는 조건은 `places/visible-item.ts`를 쓴다. 영어 번역이 없는 장소는 영어에서만 숨긴다.
- 날짜는 `koreanDate()`로 계산한 한국 날짜를 쓴다.
- 이메일, Google 식별값, 세션 토큰을 응답과 로그에 넣지 않는다.
- TourAPI와 Gemini를 부르지 않는다. `apps/cron`이 저장한 것만 읽는다.
- REST 주소를 더하지 않는다. `GET /api/health`만 예외다.

## 스키마

형태를 바꾸면 루트에서 `pnpm schema:generate`를 실행하고 `packages/graphql/schema.graphql`을 함께 커밋한다. 이 파일을 손으로 고치지 않는다. 있는 필드를 지우거나 바꾸면 웹이 깨지므로 경래에게 먼저 알린다.

## 테스트

```bash
pnpm --filter @nori/server test
```

- 통합 테스트는 실제 PostgreSQL의 `nori_server_test`를 비우고 쓴다. DB를 가짜로 바꾸지 않는다. 준비 방법은 [TESTING](../../docs/07_testing/TESTING.md)에 있다.
- 실제 Google을 부르지 않는다. `test/integration/fake-google.ts`를 쓴다.
