# 2D 지도 장수·유물 모음 (`assets/commander-2d`)

2D 지도(캔버스) 위에서 장수와 유물·랜드마크를 한눈에 구분되게 그리는 공용 모음이다. 그림은 모두 코드로 그린 길(path)이고 그림 파일은 없다. 지도에는 아직 연결하지 않았다. 둘러보기는 [`gallery.html`](gallery.html)이다.

- 장수 146명: 기존 11편과 `feat/history-10-specs`의 10편. 깃발은 146종이 모두 다르고, 투구와 무기의 짝도 모두 다르다
- 유물·랜드마크 107곳: 기존 유적 자료(`assets/monuments/data/`)의 70종과 새로 그린 37종
- 이름표 5개국어(한국어, 영어, 일본어, 번체, 간체)

돈의 권력 이동사와 흑사병의 길에는 군대를 이끈 장수가 나오지 않는다. 억지로 넣지 않고 유물·랜드마크만 두었다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `parts.js` | 부품: 투구·관, 수염, 옷, 망토, 깃발(모양·나눔·무늬), 무기, 방패, 탈것 |
| `data.js` | 장수와 핀의 자료. `tools/build.mjs`가 만든다 |
| `commander-2d.js` | 그리기, 걸음과 바운스, 떨림·크기 제한, 이름표, 문서 안 SVG |
| `commander-2d-map.js` | 지도 11편의 엔진에 얹는 연결부. 엔진은 고치지 않고 좌표와 진행만 읽는다 |
| `sprites.svg` | 스크립트 없이 쓰는 정지 그림. `<use href="sprites.svg#yisunsin"/>`, 걷는 모습은 `#yisunsin.foot` |
| `gallery.html` · `demo-map.js` | 갤러리와 지도 시연 |
| `tools/roster.src.mjs` · `pins.src.mjs` | 원본. 고치는 곳은 여기다 |

지도가 부르는 것은 `parts.js`, `data.js`, `commander-2d.js` 셋이고 압축하면 약 75KB다.

## 쓰는 법

```html
<script src="/assets/commander-2d/parts.js?v=1.0.0"></script>
<script src="/assets/commander-2d/data.js?v=1.0.0"></script>
<script src="/assets/commander-2d/commander-2d.js?v=1.0.0"></script>
```

움직이는 지도. 자리는 화면 px, `hx`는 길이 나아가는 쪽(-1~1)이다.

```js
const layer = C2D.layer({ lang: 'ko' });
// 매 장면
layer.update([
  { id: 'yisunsin', x: 320, y: 210, hx: 1, moving: true, h: 44, team: '#5b9be6' },
  { id: 'sungnyemun', x: 300, y: 120, h: 38 }
], 초).draw(ctx);
```

| 값 | 뜻 |
|---|---|
| `mode` | `'ride'`(탈것, 기본) 또는 `'foot'` |
| `h` | 걸어 선 장수의 키(px). 갑자기 바꿔 넘겨도 부드럽게 따라간다 |
| `on` | 보일지. 아직 다다르지 않은 해의 것은 `false`로 넘긴다 |
| `rank` | 작을수록 먼저. 겹칠 때 이름표와 핀의 차례 |
| `layer.blocks` | 이름표가 피할 상자 `[왼, 위, 오른, 아래]` |
| `surface(x, y)` | `'land'`나 `'sea'`를 돌려주면 땅의 장수는 땅에서만, 배는 바다에서만 그린다(M01·M02) |
| `apart(x, y, at)` | 맞붙은 장수가 비켜설 자리로 괜찮은지 |

한 장만 그릴 때는 `C2D.draw(ctx, id, {x, y, h, face, mode})`, 문서 안에 넣을 때는 `C2D.svg(id, {mode, face, lang})`와 `<style>`에 넣는 `C2D.css`.

지도 11편에 얹을 때는 `commander-2d-map.js`를 더하고 `C2D.attach({items: […]})`를 부른다.

## 움직임 기준

| 항목 | 기준 | 잰 값 |
|---|---|---|
| 이름표가 장수에게서 흔들리는 거리 | 한 장에 0.5px 이하 | 최대 0.45px |
| 화면에서 이름표의 잔떨림(자리에 ±0.6px 잡음을 넣고) | 0.5px 이하 | 최대 0.36px |
| 크기 변화(4배 확대·축소, 돌아서기, 프레임 빠짐 포함) | 한 장에 15% 이하 | 최대 13.3% |
| 그려진 화소로 잰 몸 크기 변화(걷는 동안) | 15% 이하 | 최대 3.8% |

- 바운스는 46px 장수에서 걷기 1.1px, 말 1.8px이다. 이름표는 바운스를 따르지 않는다.
- 좌우는 나아가는 쪽이 확실히 바뀔 때만 한 번 돌아선다. 폭을 0까지 줄이지 않는다.
- 배는 0.22Hz의 느린 너울만 타고 차량은 흔들리지 않는다(`docs/USAN_STEADY.md`).
- 동작 줄이기에서는 멈춘 그림이다.

## 이름과 모양의 근거

- 이름은 사이트에 이미 있는 표기를 그대로 읽는다. `data.js`의 `src`가 `review`인 38개(야마모토 이소로쿠와 새 유물·랜드마크 37종)는 새로 적은 것이라 **지도에 쓰기 전에 사람의 확인이 필요하다**. 연도도 같다.
- 모양은 구분을 위한 모식이다. 투구, 깃발, 옷의 고증은 전문가가 확인하지 않았다. 바이킹 투구에는 뿔을 달지 않았고, 하켄크로이츠, 욱일기, 남부연합의 전투 깃발은 그리지 않았다.
- 시연 지도의 해안선은 Natural Earth 1:50m(퍼블릭 도메인), 길은 `feat/history-10-specs`의 경로이다.

## 지도에 연결할 때 남은 일

- `monuments.js`가 이미 3D 유적을 세우는 편에서는 같은 유적의 핀을 함께 쓰지 않는다. 같은 자리에 둘이 선다.
- 엔진이 그리는 지명과 핀 이름의 상자를 `layer.blocks`로 넘겨야 이름표가 서로 피한다. 지금 연결부는 화면의 HTML 요소만 피한다.

## 고치고 점검하기

```sh
node assets/commander-2d/tools/build.mjs           # data.js 와 sprites.svg 다시 만들기
node assets/commander-2d/tools/build.mjs --check   # 원본과 같은지, 깃발과 장비가 겹치지 않는지
node assets/commander-2d/tools/check.mjs           # 그림 · 떨림 · 크기 · 5개국어 · 네 화면 · 뒤로 가기
```
