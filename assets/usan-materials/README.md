# 공용 PBR 재질 v2.0.0

돌 · 흙 · 모래 · 목재 · 금속 · 천 · 피부 · 물 8종, 건축물 프리셋 6종, 화질 4등급, 기후에 따라 낡는 풍화. 그림은 모두 `tools/bake_textures.py`가 수식으로 구운 것이고 외부 사진·모형은 0개다.
**아직 어느 작품에도 연결하지 않았다.** 이 폴더 밖의 작품 파일은 고치지 않았다.

| 파일 | 하는 일 |
|---|---|
| `index.js` | WebGL2 엔진. three r170 · r188에서 확인 |
| `tsl.js` | 같은 재질의 WebGPU 판(three r188 TSL). WebGPU가 없으면 WebGL2로 돈다 |
| `weather.js` · `weather-tsl.js` | 환경 풍화(습기·이끼·빗물·모래·염분)의 기후표와 셰이더 |
| `mesh.js` | 재질 자리 나누기(`slots`), 아치 곡률 UV(`archUV`), m 단위 UV(`meterUV`·`uvMeters`) |
| `room.js` | 창 안쪽의 방(실내 시차) |
| `table.js` | 재질 8종, 등급 4개, 쌓기 무늬 5종의 값 |
| `building.js` · `building-presets.js` | 베벨 상자, 창·문이 들어간 벽, 시대별 프리셋과 마모 7단계 |
| `textures.js` · `glsl.js` | 그림 내려받기(작업자에서 풀기), 셰이더 조각 |
| `tex/<크기>/<재질>-c·n·orm·h.webp` | BaseColor · Normal(OpenGL) · AO/Roughness/Metalness(glTF 차례) · 높이 |
| `lab.html` · `stage.js` | 견본 쪽과 이 기기에서 성능 재기 |
| `compare/v2/` · `compare/` | v1 → v2 전후 사진 · v1 때의 전후 사진 |
| `test/` | `node test/check.mjs`(몇 초), `python3 test/browser.py`(몇 분), `python3 test/pair.py`(두 판의 그림 견주기) |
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

건물은 재질 자리가 나뉘어 있다: `um-wall` 벽 · `um-trim` 돌 테두리 · `um-wood` 창틀과 문짝 · `um-metal` 쇠붙이 · `um-room` 창 안쪽. 한 자리만 바꾸려면 `mats: { metal: { rust: .2 } }`.

| 프리셋 | 베벨 | 창 깊이 | 벽 | 마모 | 삼각형(견본) |
|---|---:|---:|---|---|---:|
| `normandy` 농가 | 2.2cm | 26cm | 막돌 | `war` | 36,964 |
| `sail` 항구 상관 | 1.8cm | 34cm | 회벽 | `used` | 16,855 |
| `roman` 벽돌집 | 3cm | 58cm | 벽돌, 홍예 | `old` | 18,040 |
| `egypt` 탑문 | 6cm | 80cm | 큰 돌, 기운 벽, 오목 처마 | `desert` | 1,702 |
| `hulao` 관문 | 3.5cm | 70cm | 전돌, 성가퀴 | `old` | 16,071 |
| `gate` 큰 성문 한 칸 | 5cm | 150cm | 전돌, 두 짝 문, 쇠못 | `old` | 6,595 |

치수는 시대의 보통 생김새를 본뜬 모식 값이고 특정 건물의 실측이 아니다. 멀리 여러 채를 세울 때 농가는 `shutters: 0`으로 덧창을 끈다.

## 환경 풍화 (v2)

```js
const um = await create(THREE, { climate: 'coast' }).load();               // 처음부터 켜기
um.climate('coast', { water: 0.2, wind: [1, 0], sun: [-.6, .8] });         // 언제든 바꾸기. 셰이더를 다시 만들지 않는다
um.material('wood', { weather: { salt: 1, moss: .2, local: true } });      // 재질마다 타는 정도. local 은 배처럼 물과 함께 움직이는 모형
um.material('stone', { weather: false });                                  // 기후를 타지 않게
```

기후는 `temperate` 온대 · `monsoon` 장마 · `coast` 바닷가 · `desert` 사막 · `plain` 마른 들 · `none`. **`climate`를 부르지 않으면 풍화 셰이더는 아예 들어가지 않는다.** 값의 뜻과 물질마다 타는 정도는 `weather.js` 첫머리의 표에 있다.

| 무엇 | 어디에 생기나 |
|---|---|
| 습기 | 벽은 땅에서 `rise` m까지 타고 오르고 끝에 허연 띠가 남는다. 땅은 낮은 곳과 물가가 젖고 물이 고인다 |
| 이끼 | 해의 반대쪽, 젖은 곳, 윗면, 줄눈 |
| 빗물 자국 | 벽의 세로 줄. `facade`는 창턱 끝에서 시작한다(`MEDIUM`부터) |
| 모래 | 바람을 맞는 벽의 발치, 윗면, 줄눈. 평평한 곳에는 바람결 |
| 염분 | 수면 위 `splash` m까지 나무가 바래고 소금이 앉는다. 잠기는 곳은 검게 젖고 물때가 낀다. 쇠는 녹이 는다 |

벽의 발치는 `ground` 높이를 기준으로 셈한다. 땅이 크게 오르내리는 곳에서는 모형마다 `weather: { ground: 높이 }`를 준다.

## 재질 자리 · 아치 · m 단위 UV (v2)

```js
import { slots, archUV, uvMeters } from './assets/usan-materials/index.js';
const s = slots(THREE, mesh, (v, g) => 이름, { wall, roof, metal }); s.set('roof', 다른재질); s.restore();
geo = archUV(THREE, geo, [{ c: [0, 5, 0], right: [1, 0, 0], out: [0, 0, 1], r: 2, ring: .8, depth: 2.5 }]);
um.material('stone', { pattern: 'ashlar', arch: { ring: .8, n: 13, deep: 1.25 } });      // n 은 홍예석 수
um.material('stone', { coords: 'uv', uvScale: uvMeters(geo) });                           // 모형의 UV 를 쓰면서 크기는 m 로
```

- `slots`는 한 덩어리 모형을 재질마다 나눈다. 자리 수만큼 그리기 호출이 는다. 이름으로 `null`을 돌려주면 그 부품은 뺀다.
- `archUV`는 꼭짓점의 자리를 바꾸지 않는다. 아치 면의 그림 자리와 안벽 법선만 고친다. 둘러선 아치는 `arcade`로 자리를 만든다.
- 그림은 원래 m로 읽으므로(v1부터) 모형을 늘려도 벽돌이 커지지 않는다. `meterUV`는 셰이더를 쓰지 않고 `um.maps()`를 꽂을 때 쓴다.

## 반복 제거와 지형 섞기

- **조각 섞기**: 평면을 세모 그물로 나누고 그물점마다 그림을 다른 자리·각도로 읽는다. 결이 있는 나무는 돌리지 않고 자리만 바꾸며, 천은 실이 어긋나 보여 섞지 않는다.
- **휴대폰(`LOW`)**: v2부터 두 자리를 번갈아 읽어 반복을 지운다. v1의 `LOW`에는 조각 섞기가 없었다.
- **큰 얼룩**: `tex/noise.webp`를 여러 크기로 읽어 밝기·색·거칠기를 바꾼다(`macro`). v1은 얼룩이 16m마다 줄지어 보였고, v2는 더 큰 얼룩으로 자리를 비틀어 이를 지웠다.
- **벽돌·마름돌·널**은 그림이 아니라 셈으로 그려 몇 m를 이어도 같은 돌이 되풀이되지 않는다.
- **지형**은 재질 1~4겹을 높이로 물려 섞는다. 비탈(`slope`), 높이(`height`), 얼룩(`noise`), 꼭짓점 값(`umBlend`)으로 자리를 정하고, `wet`이면 낮은 곳에 물이 고인다.

## 성능

| 등급 | ⚙ 이름과의 짝 | 그림 | 비추는 방향 | 한 점에서 읽는 그림 | 기후를 켜면 더하기 | 그래픽 메모리(재질 3종 / 8종) | 내려받기(8종) |
|---|---|---:|---:|---:|---:|---:|---:|
| `LOW` | 절전 | 512 | 1 | 8 | 3 | 9 / **22.7 MB** | 1.1 MB |
| `MEDIUM` | 표준 | 1024 | 1 | 9 | 8 | 33 / 87 MB | 4.9 MB |
| `HIGH` | 울트라 | 1024 | 2 | 15 | 8 | 33 / 87 MB | 4.9 MB |
| `CINEMATIC` | 영상 촬영 | 2048 | 3 | 23 | 8 | 129 / 343 MB | 20.0 MB |

메모리는 v2부터 얼룩 그림(1.3 MB)까지 더한 값이다. 새로 더한 그림 파일은 없다. `LOW`가 25 MB를 넘으면 `test/check.mjs`와 `test/browser.py`가 실패한다. 읽는 횟수는 재질 한 겹의 가장 큰 값이고 지형은 겹친 만큼 늘어난다. 기기가 스스로 고르는 것은 휴대폰 `LOW`·`MEDIUM`, 컴퓨터 `MEDIUM`·`HIGH`까지이고 `CINEMATIC`은 직접 지정할 때만 쓴다. `?um=low`처럼 주소로도 고른다.

한 장을 그리는 시간(ms) — **그래픽카드가 없는 검사 서버(llvmpipe)** 에서 잰 값이라 서로 견주는 데에만 쓴다(CLAUDE.md F01과 같은 기준). 원자료는 `perf/server-v2.json`(v2 기후 켬은 마지막 코드, 나머지 둘은 같은 날 같은 서버에서 잰 것).

| 등급 | PC v1 | PC v2 | PC v2 + 기후 | 휴대폰 v1 | 휴대폰 v2 | 휴대폰 v2 + 기후 |
|---|---:|---:|---:|---:|---:|---:|
| `LOW` | 803 | 936 | 1088 | 648 | 828 | 896 |
| `MEDIUM` | 1039 | 1100 | 1226 | 909 | 934 | 1057 |
| `HIGH` | 1140 | 1179 | 1303 | 992 | 1003 | 1110 |
| `CINEMATIC` | 1298 | 1368 | 1474 | 1184 | 1292 | 1400 |

**`LOW`는 v1보다 무거워졌다.** 이 서버에서 휴대폰 크기 기준 반복 제거로 28%, 기후까지 켜면 38% 더 걸린다. 메모리는 기준 안이지만 속도는 **실제 휴대폰에서 아직 재지 않았다.** 그 기기에서 `lab.html`을 열고 `이 기기에서 성능 재기`를 누르면 표가 나온다. 느리면 기후를 끄거나 `create(THREE, { set: { taps: 1 } })`로 v1 방식의 읽기로 되돌린다.

## 실제 장면 다섯 곳의 전후

작품 파일을 고치지 않고, 원본 장면을 연 채 재질만 바꿔 끼워 찍었다. 모형·카메라·해·효과는 같다. 사람과 말은 작품마다 둔 전용 재질이 더 나아 바꾸지 않았다.

v2 사진은 `compare/v2/`에 있다: `00-all` 다섯 장면 · `01-hulao-gate` · `02-colosseum-arch` · `03-hulao-slots` · `04-weather` · `05-tiling-phone` · `06-world-uv` · `07-windows` · `08-arch-uv` · `09-tiers`. `compare/`의 나머지는 v1 때의 기록이다.

| 장면 | 원본 | v2에서 달라진 것 |
|---|---|---|
| 호로관 | 가지 `feat/hulao-aaa-phase1`(공개 전) | 벽 속에 묻혀 세모로 비치던 문짝 부품을 빼고 같은 크기(6.2 × 7.7m)의 성문을 끼움. 재질 자리 11개. 벽 발치의 모래 |
| 로마 | 가지 `feat/monuments-aaa`(공개 전) | 아치 262곳의 홍예석과 안벽이 곡선을 따름. 그늘진 틈의 이끼 |
| 이집트 | 같은 가지 | 벽 발치와 단 위의 모래 |
| 대항해 | `main`의 바다 팩(영상용) | 흘수선 위의 염분, 빗물 자국. 노을 장면이라 옅게 보인다 |
| 노르망디 | `main`의 `assets/war-engine/` | 큰 얼룩의 반복 제거. 풍화는 아주 옅게만 넣었다(병사의 총까지 한 재질이라 염분을 켜면 총이 허옇게 뜬다) |

같은 화면을 사이트의 탈점토 계산(W03, `scripts/anti_clay_qa.py`) 그대로 잰 장면 점수:

| 장면 | 작품의 원래 재질 | v1 | v2 |
|---|---:|---:|---:|
| 노르망디 | 92.4 | 89.4 | 90.1 |
| 대항해 | 91.6 | 91.6 | 91.6 |
| 로마 | 81.1 | 78.8 | 79.3 |
| 이집트 | 77.9 | 76.7 | 76.4 |
| 호로관 | 88.8 | 87.6 | 86.8 |

**v2도 점수를 거의 올리지 못했다.** v1과의 차이는 ±1점 안이고, 원래 재질보다 높은 장면은 없다. 로마·이집트·호로관에서 빠지는 2~3점은 검사기가 three의 `map`·`normalMap` 표시나 정해진 함수 이름으로 결을 알아보는데 이 엔진은 배열 그림을 쓰기 때문이다(`perf/w03-v2.json`의 `재질`). 검사 기준은 사람이 정하므로 고치지 않았다. 나아진 것은 사진에서 보이는 것들이다: 성문과 홍예의 모양, 반복이 사라진 땅, 자리에 맞게 낡은 벽.

## 알아 둘 것

- `textureGrad`를 쓰므로 WebGL 2가 있어야 한다.
- 노르망디와 범선은 WebGPU 판의 WebGL2 경로로 찍었다. 실제 WebGPU 경로는 소프트웨어 장치에서 견본(8종, 건물, 땅)이 같은 그림으로 나오는 것까지 확인했다.
- 호로관의 원래 모형 파일은 고치지 않았다. 성문을 끼우는 셈은 `tools/compare/bridges.js`의 `hulao`에 있고, 작품에 넣을 때 그대로 옮기면 된다.
- 콜로세움의 아치 자리도 같은 파일의 `romeArches`에 있다. 유적 모형의 치수를 바꾸면 함께 고친다.
- 창 안쪽의 방은 셈으로 그린 눈속임이라 들어갈 수 없고, 옆 건물의 그림자는 받지 않는다. WebGPU 판에서 햇빛 자리를 그리려면 `inside: { sun: { dir, color } }` 노드를 준다.
- WebGPU 판의 v2 기능은 그 WebGL2 경로로만 확인했다(`test/pair.py`). 실제 WebGPU 장치에서는 보지 못했다.
- 그림을 고치면 `bake_textures.py`를 돌리고 `table.js`의 `mean`을 `tex/bake.json`에 맞춘다(`test/check.mjs`가 본다).
