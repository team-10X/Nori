# apps/cron 작업 안내

- 목적 및 범위: 수집과 번역 코드를 고칠 때만 필요한 규칙이다. 공통 규칙은 [루트 AGENTS](../../AGENTS.md)에 있다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 해당 없음

먼저 [수집 계약](../../docs/03_data/INGESTION.md)과 [번역 계약](../../docs/03_data/TRANSLATION.md)을 읽는다. 동작을 바꾸면 두 문서도 같은 PR에서 고친다.

## 지킬 것

- 명령 하나를 끝내고 종료하는 프로그램이다. 포트를 열거나 앱 안에 예약을 넣지 않는다.
- **`sync:*`와 `translate:*`는 실제 API를 불러 하루 한도를 쓴다.** 요청받지 않았으면 실행하지 않는다. `translate:trial`도 마찬가지다.
- TourAPI 요청 주소에는 키가 들어 있다. 주소를 로그나 오류 문구에 남기지 않는다.
- TourAPI는 `TourApiService`의 메서드로만 부른다. 호출 수 상한(기능마다), 간격, 재시도가 여기에 있다.
- 정보가 정말 없는 것과 응답이 덜 온 것을 구분한다. 덜 온 응답을 빈 값으로 저장하면 기존 데이터가 지워진다.
- 한도에 닿은 것(`TourApiLimitError`, `TranslationLimitError`)은 장소의 실패로 세지 않는다. 멈추고 다음 실행에서 이어서 한다.
- 도중에 꺼져도 다시 실행하면 이어지게 만든다. 할 일은 DB의 상태로 찾는다.
- 장소를 지우지 않는다. 숨김 처리된 것은 `isHidden`만 바꾼다. 예외는 샘플을 지우는 `db:seed:clear`뿐이다.
- 샘플 데이터(`src/sample/`)의 장소는 예약한 번호 안에서만 만들고 지운다. 외부 API를 부르지 않게 상세와 번역을 이미 받은 것으로 넣는다. 내용은 [샘플 데이터](../../docs/03_data/INGESTION.md#샘플-데이터)에 있다.
- 날짜는 `korean-date.ts`로 계산한 한국 날짜를 쓴다.

## 구조

`scripts/`(시작점) → `sync/`(고르고 저장) → `tour-api/`, `translation/`(외부 호출). 외부 호출 폴더에서는 DB를 쓰지 않는다. `sample/`의 `SampleSeedService`는 `sync/sync.module.ts`에 등록하고, 실행은 `scripts/seed-sample.ts`가 한다.

명령을 더하면 `src/scripts/`, 이 폴더와 루트의 `package.json`, `turbo.json`에 함께 더한다.

## 테스트

```bash
pnpm --filter @nori/cron test
```

- 실제 API 대신 가짜 응답을 쓴다. 기다리는 시간은 `wait` 메서드를 바꿔 없앤다.
- 통합 테스트는 `nori_cron_test`를 비우고 쓴다. 준비 방법은 [TESTING](../../docs/07_testing/TESTING.md)에 있다.
- 지시문(`translation.prompt.ts`)이나 모델을 바꾼 결과는 자동 테스트로 알 수 없다. 시험 번역이 필요하다고 알린다.
