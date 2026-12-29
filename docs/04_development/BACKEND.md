# 서버 코드 작성법

- 목적 및 범위: `apps/server`에서 API를 더하거나 고치는 방법을 정한다. 수집 코드는 [`apps/cron/AGENTS.md`](../../apps/cron/AGENTS.md)를 따른다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안. 하경의 방식을 기준으로 삼는 것은 합의(D-001)
- 구현 상태: 구현
- 검증 상태: 부분 검증(지금 코드를 읽어 정리. 순서대로 새 API를 만들어 보지는 않음)

웹과 맞춘 규칙은 [API_CONTRACT](API_CONTRACT.md)에, 폴더의 내용은 [PROJECT_STRUCTURE](../02_architecture/PROJECT_STRUCTURE.md)에 있다.

## 파일 역할

기능마다 폴더와 모듈을 하나씩 둔다. `comments/`가 전체 모양을 보기 좋은 예다.

| 파일            | 하는 일                                                                               |
| --------------- | ------------------------------------------------------------------------------------- |
| `*.resolver.ts` | GraphQL의 입구. 입력을 검사하고, 회원을 확인하고, service를 부른다. DB를 쓰지 않는다. |
| `*.service.ts`  | 규칙과 DB 조회를 함께 가진다. 저장소(repository) 계층을 따로 두지 않는다.             |
| `*.model.ts`    | 응답의 형태. 스키마의 타입과 설명이 된다.                                             |
| `*-args.ts`     | 입력의 형태와 zod 검사                                                                |
| `*.module.ts`   | resolver와 service의 등록. 다른 모듈에서 쓸 것만 `exports`에 넣는다.                  |

DB를 쓰지 않는 계산은 `recent-comments.ts`처럼 함수로 떼어 단위 테스트를 붙인다.

### 의존성 주입

생성자로 받는 클래스에는 항상 `@Inject(클래스)`를 붙인다. 그 클래스는 `import type`으로 가져오지 않는다. 실행할 때 지워져 넣을 값이 없어진다.

```ts
constructor(
  @Inject(CommentsService) private readonly commentsService: CommentsService,
) {}
```

## 입력 검사

**전역 검증 파이프는 GraphQL 입력을 검사하지 않는다.** 형태만 GraphQL이 확인하므로 범위와 길이는 resolver에서 `parseArgs`로 검사한다.

```ts
const schema = z.object({ rating: z.number().int().min(1).max(5) });
const args = parseArgs(schema, { rating }); // 틀리면 BAD_USER_INPUT
```

- 글자를 DB에 넣거나 검색에 쓰면 `\0`을 막는다. PostgreSQL이 받지 않아 서버 오류가 난다.
- 개수를 받는 입력에는 최댓값을 둔다.
- 넣지 않아도 되는 입력은 `null`도 받는다(`nullish()`).

## 에러

기능 코드에서는 `#errors`의 `AppError`만 던진다. 코드의 뜻은 [API_CONTRACT](API_CONTRACT.md#에러)에 있다.

```ts
throw new AppError('NOT_FOUND');
throw new AppError('BAD_USER_INPUT', { details: { itemId: ['이유'] } });
```

- `message`와 `details`는 응답에 그대로 담긴다. 내부 정보를 넣지 않는다. 원인은 `cause`에 넣는다.
- 다른 에러는 `INTERNAL_SERVER_ERROR`로 바뀌고 내용은 서버 로그에만 남는다.
- 고유 제약에 걸리면 `CONFLICT`, 없는 행을 가리키면 `BAD_USER_INPUT`으로 바뀐다. 먼저 조회해서 막지 말고 DB 제약에 맡긴다. 동시에 두 번 와도 안전하다.
- 외부 서비스의 에러를 그대로 로그에 남기지 않는다. 토큰이나 비밀 값이 들어 있을 수 있다.

## 로그인한 회원만 쓰는 기능

`LoginGuard`를 붙이고 `@LoginUser()`로 회원을 받는다. 비회원이면 `UNAUTHENTICATED`다. 모듈의 `imports`에 `AuthModule`이 있어야 한다.

```ts
@Mutation(() => Int)
@UseGuards(LoginGuard)
deleteComment(
  @LoginUser() user: User,
  @Args('id', { type: () => Int }) id: number,
): Promise<number> {
  return this.commentsService.delete(user.id, id);
}
```

비회원도 쓰지만 회원이면 `isLiked`처럼 달라지는 쿼리는 가드 대신 `SessionService.findUserId(req)`를 쓴다. 누가 쓴 것인지는 입력으로 받지 않고 항상 세션에서 읽는다.

## 장소를 조회할 때

- 언어를 받는 API에는 `common/language.ts`의 `LanguageArgs`나 `LANGUAGE_OPTIONS`를 쓴다.
- 보이는 장소의 조건은 `places/visible-item.ts`의 `isVisible` 하나로 정한다. 조건을 새로 쓰면 언어별 규칙과 숨김이 어긋난다. 직접 SQL을 쓰는 `nearby.service.ts`만 같은 조건을 따로 적었으므로 함께 고친다.
- 오늘 날짜는 `koreanDate()`로 구한다. 테스트에서 날짜를 정할 수 있게 service의 인자로 받는다.
- 목록에서 아이템마다 DB를 읽지 않는다. `photos`처럼 필요하면 상세에서만 쓴다고 설명에 적는다.

## 쿼리나 뮤테이션을 더하는 순서

1. [API_CONTRACT](API_CONTRACT.md)와 스키마에 비슷한 것이 있는지 본다. 웹에 영향을 주면 경래에게 먼저 알린다.
2. `*.model.ts`와 `*-args.ts`에 형태를 쓴다. `description`은 스키마에 그대로 나가므로 웹에서 알아야 할 것을 적는다.
3. service에 규칙과 조회를 쓰고, 통합 테스트를 붙인다.
4. resolver에서 입력을 검사하고 service를 부른다. 새 모듈이면 `app.module.ts`에 넣는다.
5. 스키마 파일을 다시 만들고 차이를 확인한다.

```bash
pnpm schema:generate
git diff packages/graphql/schema.graphql
```

6. 스키마만 봐서는 모르는 규칙이 있으면 API_CONTRACT를 고친다.
7. 코드, 테스트, `schema.graphql`, 문서를 같은 PR에 넣는다. 스키마 파일이 코드와 다르면 CI가 실패한다.

필드를 지우거나 이름을 바꾸면 웹이 깨진다. 새 필드를 더하고, 웹을 옮긴 뒤 옛 필드를 지운다. 테이블을 바꿔야 하면 [`packages/database/AGENTS.md`](../../packages/database/AGENTS.md)를 먼저 따른다.

## 테스트

- **DB는 가짜로 바꾸지 않는다.** 통합 테스트는 실제 PostgreSQL의 `nori_server_test`를 쓴다. 외부 서비스인 Google만 가짜로 바꾼다.
- 시작할 때 `test-db.ts`의 `resetDb()`로 비운다. 이름이 `_test`로 끝나지 않는 DB에서는 멈춘다.
- 정상 결과와 함께 비회원, 다른 회원, 없는 아이템, 범위 밖의 값, 두 언어를 확인한다.
- HTTP 응답 형식과 여러 기능이 이어지는 흐름은 `test/e2e`에 둔다.

실행 방법은 [TESTING](../07_testing/TESTING.md)에 있다.

## 관련 문서와 출처

- [AUTH](AUTH.md), [DATABASE](../03_data/DATABASE.md), [ADR 0001](../08_collaboration/adr/0001_GRAPHQL_CODE_FIRST.md)
- `하경:apps/api/README.md`, `하경:docs/architecture.md`([보관 목록](../09_archive/README.md))
