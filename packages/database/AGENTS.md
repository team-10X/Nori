# packages/database 작업 안내

- 목적 및 범위: DB 스키마와 마이그레이션을 바꿀 때만 필요한 규칙이다. 공통 규칙은 [루트 AGENTS](../../AGENTS.md)에 있다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-31
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 부분 검증(`contract:emit`만 실행해 확인. 새 마이그레이션은 만들어 보지 않음)

테이블과 칸의 뜻은 [DB 계약](../../docs/03_data/DATABASE.md)에 있다. Prisma 8 RC를 쓰므로 Prisma 7 이하의 사용법(`schema.prisma`, `prisma migrate dev`)과 다르다.

## 스키마를 바꾸는 순서

시작하기 전에 팀에 알린다. 스키마를 바꾸는 PR은 한 번에 하나만 연다.

1. DB 계약 문서를 고치고 하경의 확인을 받는다.
2. `src/prisma/contract.prisma`를 고친다.
3. 저장소 루트에서 실행한다. 이름은 영문 소문자로 쓴다.

```bash
pnpm --filter @nori/database contract:emit
pnpm --filter @nori/database migration:plan --name add_example
```

4. `migrations/app/`에 생긴 `migration.ts`와 `ops.json`을 읽고 의도한 변경인지 확인한다. 데이터가 사라질 수 있으면 멈추고 알린다.
5. 개발용과 테스트용 DB에 적용하고 테스트한다.

```bash
pnpm db:migrate
pnpm db:test:prepare
pnpm test
```

6. 원본, `contract.json`, `contract.d.ts`, 새 마이그레이션, 스냅샷, `migrations/app/refs/db.json`을 함께 커밋한다. `db.json`은 `db:migrate`가 새 스키마를 가리키게 고친다.

## 지킬 것

- `main`이나 `development`에 있는 마이그레이션과 스냅샷은 고치지 않는다. 앞뒤가 해시로 이어져 있다.
- 갈라진 마이그레이션은 손으로 합치지 않는다. `development`를 받은 뒤 자신의 것을 다시 만든다.
- 마이그레이션은 이 폴더에서만 만들고 적용한다. `server`와 `cron`은 켜질 때 실행하지 않는다.
- `prisma`와 `@prisma/orm-*`의 버전은 고정되어 있다. 하나만 올리지 않는다([ADR 0002](../../docs/08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md)).
- 앱은 `createDatabase(url)`로 연결을 만들고, 꺼질 때 `close()`로 닫는다. 이 패키지는 환경 변수를 읽지 않는다. Prisma 명령의 설정(`prisma.config.ts`)과 테스트 DB 준비만 루트 `.env`를 읽는다.
- 테이블을 읽고 쓰는 코드는 앱에 둔다. 여기에는 스키마와 연결만 둔다.
