# 공용 PBR 재질 v1.0.0

돌 · 흙 · 모래 · 목재 · 금속 · 천 · 피부 · 물 8종, 건축물 프리셋 5종, 화질 4등급. 그림은 모두 `tools/bake_textures.py`가 수식으로 구운 것이고 외부 사진·모형은 0개다.
**아직 어느 작품에도 연결하지 않았다.** 이 폴더 밖의 작품 파일은 고치지 않았다.

| 파일 | 하는 일 |
|---|---|
| `index.js` | WebGL2 엔진. three r170 · r188에서 확인 |
| `tsl.js` | 같은 재질의 WebGPU 판(three r188 TSL). WebGPU가 없으면 WebGL2로 돈다 |
| `table.js` | 재질 8종, 등급 4개, 쌓기 무늬 5종의 값 |
| `building.js` · `building-presets.js` | 베벨 상자, 창·문이 들어간 벽, 시대별 프리셋과 마모 7단계 |
| `textures.js` · `glsl.js` | 그림 내려받기(작업자에서 풀기), 셰이더 조각 |
| `tex/<크기>/<재질>-c·n·orm·h.webp` | BaseColor · Normal(OpenGL) · AO/Roughness/Metalness(glTF 차례) · 높이 |
| `lab.html` · `stage.js` | 견본 쪽과 이 기기에서 성능 재기 |
| `compare/` | 전후 사진과 견본 사진 |
| `test/` | `node test/check.mjs`(몇 초), `python3 test/browser.py`(몇 분) |
| `tools/compare/` | 전후 사진을 다시 찍는 도구 |

## 쓰는 법

```js
import { create } from './assets/usan-materials/index.js';
const um = await create(THREE).load(['stone', 'sand', 'soil']);      // 쓸 재질만. 등급은 기기를 보고 고른다
wall.material = um.material('stone', { color: [.5, .42, .3], pattern: 'ashlar', wear: 'old' });
land.material = um.terrain([{ kind: 'sand' }, { kind: 'soil', noise: .4 }, { kind: 'stone', slope: [.15, .4] }], { wet: .2 });
um.update(초);                                                       // 물을 쓸 때만, 매 장
```

- 일반 `<script>`로 된 작품에서는 `import('…/index.js').then(…)`으로 부른다.
- UV가 없어도 된다. 모형을 세 방향에서 비추므로 단위만 m로 맞추면 된다(`unit`: 장면 1칸이 몇 m).
- 움직이는 모형은 `space: 'object'`, 땅과 건물은 기본값 `'world'`.
- 색은 `color`(선형 RGB 또는 CSS 색)로 바꾼다. 결과 요철은 그대로다.
- 한 모형에 재질이 섞여 있으면 `um.multi([…], { pick })`, 이미 있는 장면에 통째로 입힐 때는 `um.apply(root, { '이름': 재질 })`. 돌려받은 함수를 부르면 원래대로 돌아간다.
- `scene.environment`(환경광)가 있어야 쇠와 물이 제 모습으로 보인다.
- `textureGrad`의 비등방을 무시하는 그래픽 장치가 있다. `honoursAniso(THREE, renderer)`가 `false`면 `create(THREE, { aniso: 'manual' })`로 연다. 그림을 네 배 읽는다.

건물:

```js
import { facade } from './assets/usan-materials/building.js';
const b = facade(THREE, um, 'roman', { w: 12, h: 9, cols: 4, rows: 2, wear: 'ruin', reveal: .7 }); scene.add(b.group);
```

| 프리셋 | 베벨 | 창 깊이 | 벽 | 마모 | 삼각형(견본) |
|---|---:|---:|---|---|---:|
| `normandy` 농가 | 2.2cm | 26cm | 막돌 | `war` | 81,340 |
| `sail` 항구 상관 | 1.8cm | 34cm | 회벽 | `used` | 25,591 |
| `roman` 벽돌집 | 3cm | 58cm | 벽돌, 홍예 | `old` | 21,736 |
| `egypt` 탑문 | 6cm | 80cm | 큰 돌, 기운 벽, 오목 처마 | `desert` | 1,702 |
| `hulao` 관문 | 3.5cm | 70cm | 전돌, 성가퀴 | `old` | 18,471 |

치수는 시대의 보통 생김새를 본뜬 모식 값이고 특정 건물의 실측이 아니다. 농가는 덧창 살을 모두 모형으로 지어 삼각형이 많다. 멀리 여러 채를 세울 때는 `shutters: 0`으로 끈다.

## 반복 제거와 지형 섞기

- **조각 섞기**: 평면을 세모 그물로 나누고 그물점마다 그림을 다른 자리·각도로 읽는다. 결이 있는 나무는 돌리지 않고 자리만 바꾸며, 천은 실이 어긋나 보여 섞지 않는다.
- **큰 얼룩**: `tex/noise.webp`를 여러 크기로 읽어 밝기·색·거칠기를 바꾼다(`macro`).
- **벽돌·마름돌·널**은 그림이 아니라 셈으로 그려 몇 m를 이어도 같은 돌이 되풀이되지 않는다.
- **지형**은 재질 1~4겹을 높이로 물려 섞는다. 비탈(`slope`), 높이(`height`), 얼룩(`noise`), 꼭짓점 값(`umBlend`)으로 자리를 정하고, `wet`이면 낮은 곳에 물이 고인다.

## 성능

| 등급 | ⚙ 이름과의 짝 | 그림 | 비추는 방향 | 한 점에서 읽는 그림 | 그래픽 메모리(재질 3종 / 8종) | 내려받기(8종) |
|---|---|---:|---:|---:|---:|---:|
| `LOW` | 절전 | 512 | 1 | 5 | 8 / 21 MB | 1.1 MB |
| `MEDIUM` | 표준 | 1024 | 1 | 8 | 32 / 85 MB | 4.9 MB |
| `HIGH` | 울트라 | 1024 | 2 | 14 | 32 / 85 MB | 4.9 MB |
| `CINEMATIC` | 영상 촬영 | 2048 | 3 | 22 | 128 / 341 MB | 20.0 MB |

읽는 횟수는 재질 한 겹의 가장 큰 값이다. 지형은 겹친 만큼 늘어난다. 기기가 스스로 고르는 것은 휴대폰 `LOW`·`MEDIUM`, 컴퓨터 `MEDIUM`·`HIGH`까지이고 `CINEMATIC`은 직접 지정할 때만 쓴다. `?um=low`처럼 주소로도 고른다.

한 장을 그리는 시간 — **그래픽카드가 없는 검사 서버(llvmpipe)** 에서 잰 값이라 등급끼리 견주는 데에만 쓴다(CLAUDE.md F01과 같은 기준). 장면은 건물 1채 + 3겹 땅 + 공 8개이고, 원자료는 `perf/server.json`이다.

| 등급 | 1280×720 | 견줌 | 390×844 × 1.5배 | 견줌 |
|---|---:|---:|---:|---:|
| three 기본 재질(그림 없음) | 296 ms | 1.00배 | 262 ms | 1.00배 |
| `LOW` | 641 ms | 2.16배 | 564 ms | 2.15배 |
| `MEDIUM` | 722 ms | 2.43배 | 637 ms | 2.43배 |
| `HIGH` | 756 ms | 2.55배 | 663 ms | 2.53배 |
| `CINEMATIC` | 812 ms | 2.74배 | 752 ms | 2.87배 |

**실제 휴대폰과 그래픽카드에서는 아직 재지 않았다.** 그 기기에서 `lab.html`을 열고 `이 기기에서 성능 재기`를 누르면 네 등급의 표가 나온다.

## 실제 장면 다섯 곳의 전후

작품 파일을 고치지 않고, 원본 장면을 연 채 재질만 바꿔 끼워 찍었다. 모형·카메라·해·효과는 같다. 사람과 말은 작품마다 둔 전용 재질이 더 나아 바꾸지 않았다.

| 사진 | 원본 | 바꾼 것 |
|---|---|---|
| `01-normandy.jpg` | `main`의 `assets/war-engine/` | 해변, 절벽, 상륙정, 장애물, 벙커 |
| `02-sail.jpg` | `main`의 바다 팩(영상용) | 선체, 갑판, 돛, 밧줄, 쇠붙이 |
| `03-rome.jpg` · `04-egypt.jpg` | 가지 `feat/monuments-aaa`(공개 전) | 돌, 벽돌, 땅 |
| `05-hulao.jpg` | 가지 `feat/hulao-aaa-phase1`(공개 전) | 관문, 땅 |

같은 화면을 사이트의 탈점토 계산(W03, `scripts/anti_clay_qa.py`) 그대로 잰 장면 점수:

| 장면 | 전 | 후 |
|---|---:|---:|
| 노르망디 | 92.4 | 89.4 |
| 대항해 | 91.6 | 91.6 |
| 로마 | 81.1 | 78.8 |
| 이집트 | 77.9 | 76.7 |
| 호로관 | 88.8 | 87.6 |

**점수는 오르지 않았다.** 대항해는 그대로이고 나머지 네 곳은 1.2~3.0점 낮다. 항목별로 보면(`perf/w03.json`) 로마·이집트·호로관은 재질 항목에서 2~3점이 빠졌다: 검사기는 three의 `map`·`normalMap` 표시나 정해진 함수 이름으로 결을 알아보는데, 이 엔진은 배열 그림을 쓴다. 노르망디는 결 항목이 3.4점 낮다: 자글거리던 해변이 고른 모래가 되면서 잔무늬가 줄었다. 검사 기준은 사람이 정하므로 고치지 않았다. 좋아진 것은 반복이 보이지 않는 것, 재질이 제 물질로 보이는 것(호로관 성벽에는 갑옷 비늘 무늬가 입혀져 있었다), 작품마다 다른 재질 코드를 하나로 모을 수 있다는 것이다.

## 알아 둘 것

- `textureGrad`를 쓰므로 WebGL 2가 있어야 한다.
- 노르망디와 범선은 WebGPU 판의 WebGL2 경로로 찍었다. 실제 WebGPU 경로는 소프트웨어 장치에서 견본(8종, 건물, 땅)이 같은 그림으로 나오는 것까지 확인했다.
- 관문 모형의 문짝이 벽에 묻혀 세모로 보이는 것은 원래 모형의 문제라 그대로다.
- 그림을 고치면 `bake_textures.py`를 돌리고 `table.js`의 `mean`을 `tex/bake.json`에 맞춘다(`test/check.mjs`가 본다).
