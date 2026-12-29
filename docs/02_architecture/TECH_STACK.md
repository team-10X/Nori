# 기술 스택

- 목적 및 범위: 통합 레포가 쓰는 도구와 버전, 알아 둘 조합의 제약을 적는다. Prisma를 고정한 이유는 [ADR 0002](../08_collaboration/adr/0002_PRISMA_RC_VERSION_PIN.md)에 있다.
- 담당 역할: 구조(홍균), 백엔드(하경), 웹(경래)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안(D-010)
- 구현 상태: 구현
- 검증 상태: 부분 검증(이 조합으로 설치, 타입 검사, 빌드, 테스트가 통과. 배포 환경은 미검증)

버전의 정본은 각 `package.json`, `pnpm-workspace.yaml`의 `catalog`, `pnpm-lock.yaml`이다. "설치된 버전"은 2026-12-28의 lockfile 기준이다.

## 공통

| 도구       | 지정                             | 설치된 버전 | 쓰는 곳                 |
| ---------- | -------------------------------- | ----------- | ----------------------- |
| Node.js    | `^26`(`.nvmrc`는 26)             | -           | 전체                    |
| pnpm       | 12.30.1(`packageManager`로 고정) | 12.30.1     | 워크스페이스            |
| Turborepo  | `^2.11.14`                       | 2.11.14     | 작업 순서와 빌드 캐시   |
| TypeScript | `^7.0.2`(`catalog`)              | 7.0.2       | 전체                    |
| oxlint     | `^1.97.0`                        | 1.97.0      | 린트                    |
| Prettier   | `^3.10.2`                        | 3.10.2      | 포맷                    |
| Vitest     | `^4.1.2`(`catalog`)              | 4.1.12      | `server`, `cron`, `web` |

ESLint, Tailwind, Nest CLI는 쓰지 않는다.

## 웹

| 도구                           | 지정       | 설치된 버전 |
| ------------------------------ | ---------- | ----------- |
| Next.js(App Router)            | 16.5.1     | 16.5.1      |
| React, React DOM               | 19.3.1     | 19.3.1      |
| React Compiler 플러그인        | 1.0.0      | 1.0.0       |
| vanilla-extract(`css`)         | `^1.21.3`  | 1.21.3      |
| vanilla-extract(Next 플러그인) | `^2.5.2`   | 2.5.2       |
| graphql-request                | `^7.4.0`   | 7.4.0       |
| GraphQL Code Generator(CLI)    | `^8.0.0`   | 8.0.0       |
| graphql                        | `^16.15.0` | 16.15.0     |
| Pretendard                     | `^1.3.9`   | 1.3.9       |

`next.config.ts`는 Cache Components, React Compiler, `standalone` 출력을 켠다.

## 서버와 수집

| 도구                        | 지정                 | 설치된 버전 | 쓰는 곳          |
| --------------------------- | -------------------- | ----------- | ---------------- |
| NestJS                      | `^12.0.1`(`catalog`) | 12.6.3      | `server`, `cron` |
| `@nestjs/graphql`, `apollo` | `^14.2.2`            | 14.2.2      | `server`         |
| Apollo Server               | `^6.0.0`             | 6.0.0       | `server`         |
| graphql                     | `^17.1.0`            | 17.1.0      | `server`         |
| Zod                         | `^4.6.7`(`catalog`)  | 4.6.7       | `server`, `cron` |
| google-auth-library         | `^11.4.1`            | 11.4.1      | `server`         |
| `@google/genai`             | `^3.12.0`            | 3.12.0      | `cron`           |

## DB

| 도구                        | 버전                       |
| --------------------------- | -------------------------- |
| PostgreSQL                  | 17(`compose.yaml`, CI)     |
| `prisma`(CLI)               | 8.0.0-rc.34. `^` 없이 고정 |
| `@prisma/orm-*` 다섯 패키지 | 8.0.0-rc.24. `^` 없이 고정 |

CLI와 ORM의 RC 번호가 다른 것은 의도한 조합이다. 하나만 올리지 않는다.

## 알아 둘 제약

- **TypeScript 7과 NestJS:** 하경의 기록에 따르면 Nest CLI가 TypeScript 7의 컴파일러 API를 부르지 못한다. 그래서 `tsc`로 `dist`를 만들고 `node`로 실행한다.
- **graphql의 주 버전:** 웹은 16, 서버는 17이다. 두 앱은 스키마 파일로만 이어지므로 맞추지 않는다. `catalog`에도 넣지 않는다.
- **`@types/node`:** 실행은 Node 26인데 타입은 `server`·`cron`·`database`가 24, `web`이 20이다. Node 26에서 새로 생긴 API는 타입에 없을 수 있다.
- **`temporal-polyfill`:** `packages/database`에 `^1.0.9`로 적혀 있다. 함께 고정할지는 정하지 않았다.
- **설치 스크립트:** `pnpm-workspace.yaml`의 `allowBuilds`에 허용한 패키지만 설치 중에 스크립트를 실행한다.
- **최신 버전:** 인터넷 자료의 사용법과 다를 수 있다. `node_modules`에 든 문서와 공식 문서를 먼저 본다.

## 버전을 올릴 때

1. 코드 이동이나 기능 변경과 섞지 않고 따로 PR을 만든다.
2. 둘 이상의 앱이 쓰는 버전은 `catalog`에서 한 번에 바꾼다.
3. Prisma는 CLI와 다섯 패키지를 함께 바꾸고 ADR 0002의 표도 고친다.
4. [완료 전 확인](../../AGENTS.md#완료-전-확인)을 모두 실행한다.

## 관련 문서와 출처

- [폴더 구조](PROJECT_STRUCTURE.md), [로드맵의 버전 올리기](../05_enhancement/ROADMAP.md)
- `하경:README.md`, `경래:docs/기술스택.md`([보관 목록](../09_archive/README.md))
