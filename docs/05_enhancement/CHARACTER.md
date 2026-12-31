# 캐릭터

- 목적 및 범위: 화면을 함께 다니는 캐릭터의 생김새, 쓰는 법, 만든 방법과 참고한 자료를 적는다.
- 담당 역할: 디자인(홍균)
- 최종 갱신: 2026-12-31
- 합의 상태: 검토 중(캐릭터를 도우미로 쓰는 것 D-033. 모양과 이름은 팀의 검토 전)
- 구현 상태: 진행 중(시안)
- 검증 상태: 부분 검증(자동 테스트와 헤드리스 브라우저의 화면. 실제 휴대폰은 미확인)

## 검은 고양이

경래의 고양이 그림(`features/chat/Cat.tsx`)을 입체로 옮긴 시안이다. 원래 그림과 겹쳐 보며 귀, 눈, 목도리, 꼬리, 앞발의 자리를 맞췄다. 머리 위 볼록한 빛과 가장자리 빛으로 검은 몸의 둥근 모양을 살린다.

| 새로 더한 것 | 보이는 때                  |
| ------------ | -------------------------- |
| 눈의 반짝임  | 항상                       |
| 입           | 신나거나 시무룩하거나 하품 |
| 분홍 발바닥  | 앞발을 들 때               |
| 옅은 귀 안쪽 | 항상                       |

| 하면          | 고양이는                                                    |
| ------------- | ----------------------------------------------------------- |
| 눌렀다 놓기   | 움푹 눌렸다가 용수철처럼 튀어 오른다                        |
| 머리 쓰다듬기 | 웃는 눈으로 감고 귀를 젖히며 가늘게 떤다                    |
| 가만히 두기   | 두 번씩 통통 튀고, 둘러보고, 천천히 깜빡이고, 가끔 하품한다 |
| 표정 바꾸기   | 꼬리, 귀, 눈동자의 크기가 함께 바뀐다                       |

겉모습은 둘이다. `<Character coat="jelly" />`(기본)는 매끈한 젤리, `coat="fur"`는 짧은 털의 야옹이다. 이수정이 둘을 비교하고 젤리 쪽이 조금 더 낫다고 했다(2026-12-31). 야옹이에는 털, 수염, 검은 코, 허벅지와 발가락, 털실 목도리가 있고 덜 납작해진다. 가만히 두면 세수를 하고 기지개를 켠다.

야옹이의 털은 겉에서 살갗까지 얇은 층을 여러 번 지나며 그리므로 젤리보다 무겁다. 느린 기기에서는 해상도가 저절로 낮아진다.

코드는 `features/character/cat/`에 있다.

## 쓰는 법

```tsx
import { Character } from '@/features/character/Character';

<Character mood="hello" size={200} />;
```

| 값          | 내용                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------- |
| `mood`      | `idle`, `hop`, `wonder`, `hello`, `think`, `search`, `happy`, `sad`, `sleep`, `loaf`, `stretch`, `groom`. 기본 `idle` |
| `look`      | `'pointer'`(기본, 마우스를 본다) 또는 `{ x, y }`. -1은 왼쪽·위, 1은 오른쪽·아래                                       |
| `size`      | 너비(px). 없으면 부모의 너비를 채운다                                                                                 |
| `className` | 바깥 요소에 더할 클래스                                                                                               |

- 앞발과 꼬리는 자리 밖으로 조금 나간다. 위로 너비의 절반, 옆으로 4분의 1을 비운다. 부모에 `overflow: hidden`이 있으면 잘린다.
- 장식이라 화면 낭독기는 읽지 않는다. 뜻은 옆의 글로 전한다.
- 한 화면에 셋까지만 둔다. 하나마다 WebGL을 따로 쓴다.
- 표정은 개발 서버의 `/dev/character`에서 모두 볼 수 있다.
- `features/companion/Companion.tsx`가 모든 화면을 돌아다니는 캐릭터다. 캐릭터가 주인공인 구역에 `data-companion-stage`를 붙이면 그 구역이 보이는 동안 비켜난다.

## 만든 방법

- 모델 파일과 3D 라이브러리 없이 WebGL 셰이더로 그린다. 의존성을 더하지 않았다.
- 보이지 않으면 그리지 않는다. 느린 기기에서는 해상도를 낮춘다.
- 초당 60번까지만 그리고, 뛰거나 출렁이지 않는 조용한 표정에서는 30번으로 줄인다.
- 내려앉으면 납작해졌다가 제 키를 살짝 넘어 돌아온다. 뛰는 방향으로 고개가 돌고, 떨어질 때 팔이 들린다. 누르면 말랑하게 눌린다.
- WebGL을 쓸 수 없거나 소프트웨어로 그려야 하는 기기에서는 평면 그림(원래 그림인 `Cat.tsx`)이 나온다.
- 움직임 줄이기를 켜면 자세 하나로 멈춰 있고, 돌아다니지 않는다. 도우미 창의 "캐릭터 멈추기"로도 멈춘다.

## 참고한 자료

2026-12-31에 확인했다.

| 자료                                                                                                                                                       | 참고한 것                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Pickle](https://pickle.com/)                                                                                                                              | 캐릭터마다 다른 동작, 눌렸다가 늘어나며 뛰는 느낌                                                                         |
| [Contra Labs](https://contralabs.com/), [토스](https://toss.im/)                                                                                           | 스크롤에 이어지는 장면, 말이 차례로 떠오르는 방식                                                                         |
| [Squash and stretch](https://en.wikipedia.org/wiki/Squash_and_stretch)                                                                                     | 모양이 바뀌어도 부피는 그대로 두는 원칙                                                                                   |
| [Duolingo의 캐릭터](https://blog.duolingo.com/world-character-visemes)                                                                                     | 상태마다 자세를 두고 섞는 구조, 가만히 있을 때의 눈 깜빡임                                                                |
| [Inigo Quilez: 거리 함수](https://iquilezles.org/articles/distfunctions)                                                                                   | 타원체, 캡슐, 부드럽게 잇는 계산식. 페이지에 라이선스 표시가 없어 공개 전에 확인한다                                      |
| [The New Stack: Clippy의 실패](https://thenewstack.io/humanity-vs-clippy-lessons-from-microsofts-failed-virtual-assistant/)                                | 같은 말을 되풀이하는 도우미가 미움받은 사례. 그래서 멈췄을 때만 말하고 끌 수 있게 했다                                    |
| [Cats Protection: 고양이 몸짓](https://cats.org.uk/help-and-advice/cat-body-language)                                                                      | 반가울 때 세우는 꼬리, 시무룩할 때 처지는 귀, 천천히 깜빡이는 눈. 커지는 눈동자는 귀여움을 위한 과장이라 이 자료와 다르다 |
| [Software Mansion: Jelly Slider](https://swmansion.com/blog/breaking-down-the-jelly-slider-9ab9239f6d80)                                                   | 얇은 곳에 빛이 비치는 젤리 느낌                                                                                           |
| [Valve: Team Fortress 2의 조명](https://www.advances.realtimerendering.com/s2007/Mitchell-IllustrativeRenderingInTF2%28Siggraph07%20Course%20Notes%29.pdf) | 윤곽을 살리는 가장자리 빛                                                                                                 |
| [Inigo Quilez: 부드러운 이음](https://iquilezles.org/articles/smin)                                                                                        | 머리, 몸, 귀를 매끈하게 잇는 계산식                                                                                       |
| [NVIDIA: Fur (Shells and Fins)](https://developer.download.nvidia.com/SDK/10.5/direct3d/Source/Fur/doc/FurShellsAndFins.pdf)                               | 얇은 층을 겹쳐 털을 만드는 방법                                                                                           |
| [Purina: 식빵 자세](https://www.purina.com/articles/cat/behavior/understanding-cats/why-do-cats-loaf)                                                      | 발과 꼬리를 몸 밑에 접고 고개는 든 자세                                                                                   |

## 미확정·남은 일

- [ ] 팀의 검토를 받아 모양과 이름을 정한다. 받아들여지면 [DESIGN](../../DESIGN.md)에 규칙으로 적는다.
- [ ] 실제 휴대폰에서 속도와 배터리를 확인한다.

## 관련 문서와 출처

- [DESIGN](../../DESIGN.md), [WEB_SCREENS](../04_development/WEB_SCREENS.md)
- 코드: `apps/web/src/features/character/`, `apps/web/src/features/companion/`
