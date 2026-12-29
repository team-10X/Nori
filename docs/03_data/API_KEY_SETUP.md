# 외부 API 키 준비

- 목적 및 범위: 수집과 번역에 필요한 키를 준비하고 안전하게 넣는 방법을 적는다. 환경 변수 전체는 [ENVIRONMENT](../06_infrastructure/ENVIRONMENT.md)에 있다.
- 담당 역할: 백엔드(하경)
- 최종 갱신: 2026-12-28
- 합의 상태: 제안
- 구현 상태: 구현
- 검증 상태: 미검증(발급 화면과 실제 호출을 통합 레포에서 확인하지 않음)

## 필요한 키

| 환경 변수              | 발급하는 곳          | 필요한 때                          | 없으면                                      |
| ---------------------- | -------------------- | ---------------------------------- | ------------------------------------------- |
| `TOUR_API_KEY`         | 공공데이터포털       | `sync:*`, `translate:*` 명령 전부  | 첫 호출에서 오류가 난다.                    |
| `GEMINI_API_KEY`       | Google AI Studio     | `translate:*`, `sync:daily`의 번역 | 번역만 멈춘다. 장소와 상세 정보는 저장한다. |
| `GOOGLE_CLIENT_ID`     | Google Cloud Console | 로그인                             | 서버는 켜지지만 로그인할 수 없다.           |
| `GOOGLE_CLIENT_SECRET` | 위와 같음            | 인가 코드로 로그인                 | `loginWithGoogleCode`만 쓸 수 없다.         |

화면, API, 테스트만 다룰 때는 키가 필요 없다. 화면에 보일 데이터는 [샘플](INGESTION.md#샘플-데이터)로 채운다. 로그인 설정은 [AUTH](../04_development/AUTH.md)에 있다.

## TourAPI

1. 공공데이터포털에 자신의 계정으로 로그인한다.
2. 아래 두 서비스를 모두 활용 신청한다. 코드는 키 하나로 둘을 부른다.
   - [국문 관광정보 서비스](https://www.data.go.kr/data/15101578/openapi.do)(KorService2): 장소, 축제, 상세 정보
   - [영문 관광정보 서비스](https://www.data.go.kr/data/15101753/openapi.do)(EngService2): 번역 사전과 공식 영어 설명
3. 승인 상태를 확인하고 인증키를 루트 `.env`의 `TOUR_API_KEY`에 넣는다.

- 인코딩 키와 디코딩 키 가운데 어느 쪽을 넣어도 된다. 키에 `%`가 있으면 그대로 쓰고, 없으면 인코딩해서 보낸다.
- 개발용 키의 하루 한도는 기능마다 1,000번으로 본다. 하경 설계의 전제이고 [호출로 확인하지는 않았다](INGESTION.md#알려진-한계).
- 한 번에 부르는 횟수를 줄이려면 `TOUR_API_CALL_LIMIT`를 낮춘다. 기능 하나를 부르는 횟수다.

## Gemini

1. [Google AI Studio](https://aistudio.google.com)에서 키를 만든다.
2. 루트 `.env`의 `GEMINI_API_KEY`에 넣는다. 모델을 바꿀 때만 `GEMINI_MODEL`을 채운다.

무료 등급의 한도와 공개 전 약관 확인은 [TRANSLATION](TRANSLATION.md)에 있다.

## 지킬 것

- 키는 각자 자신의 `.env`에만 둔다. `.env`는 Git과 Docker 이미지에서 제외되어 있다.
- 코드, 문서, 커밋, PR, 채팅, 화면 캡처에 키를 넣지 않는다. 터미널이나 로그에 `.env`를 출력하지 않는다.
- `NEXT_PUBLIC_`으로 시작하는 변수에는 넣지 않는다. 브라우저에 그대로 보인다.
- 키가 드러났으면 발급한 곳에서 바로 폐기하고 새로 만든다. 커밋을 지우는 것만으로는 되돌릴 수 없다.
- 한도는 키마다 쓴다. 같은 키를 여러 사람이 쓰면 하루 한도를 나눠 쓰게 된다.

## 처음 확인할 때

적은 호출로 확인하려면 상한을 낮춰 실행한다. `sync:places`는 축제 목록부터 받는다.

```bash
TOUR_API_CALL_LIMIT=1 pnpm sync:places
```

키가 맞으면 축제와 장소 목록의 첫 쪽까지 저장한 뒤 상한에 닿아 실패로 끝난다. **실제 TourAPI의 `searchFestival2`와 `areaBasedSyncList2`를 한 번씩 부른다. 코드를 읽어 적은 것이고 실행하지는 않았다.**

## 관련 문서와 출처

- [INGESTION](INGESTION.md), [TRANSLATION](TRANSLATION.md)
- `영환:docs/03_data/API_KEY_SETUP.md`, `하경:docs/designs/mvp-1/01-data-sync.md`([보관 목록](../09_archive/README.md))
