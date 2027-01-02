# 살아 있는 세계 (`USAN_ENGINE.living`) v1.0.1

이미 있는 three.js r188 장면에 얹는 공통 모듈이다. 지형 디테일, 3단 대기 원근, 바람에 실린 먼지와 불티, 기기별 자동 LOD를 한 벌로 묶었다.
그림 파일을 내려받지 않는다(무늬는 시작할 때 셈한다). three.js를 품지 않고 부르는 쪽의 것을 쓴다. 공개한 작품에는 아직 연결하지 않았다.

| 파일 | 하는 일 |
|---|---|
| `index.js` | `createLiving()` 하나. 켜고 끄기, 되돌리기, 통계 |
| `wind.js` | 바람 식 하나와 알갱이 물리. 화면과 셈이 같은 수를 쓴다 |
| `terrain.js` | 지형 재기(`survey`), 층층이 깎기(`terrace`), 바위, 암석층·모래·이끼·자갈 셰이더 |
| `air.js` | 근·중·원경 세 층의 공기와 해무, 먼 산 |
| `motes.js` | 먼지 안개·모래 줄기·불티. 그리기 한 번 |
| `lod.js` | 기기별 단계와 달리는 중의 자동 조절 |
| `glsl.js` · `tsl.js` | WebGL2 · WebGPU로 그리는 법. 값과 식이 같으므로 함께 고친다 |
| `lab.html` | 작품과 무관한 시험 무대(해안 절벽, `noindex`). `?off=terrain,air,motes` `?lt=lite` `?gpu=webgpu` |
| `adapters/` | 작품 연결부. 작품 이름과 수치는 이 폴더에만 적는다 |
| `tools/` `test/` | 전후 비교 검증과 단위 시험 |

## 쓰는 법

```js
import * as T from '…/usan-world/vendor/three-r188/three.js';
import { createLiving } from '…/usan-world/living/index.js';

const L = await createLiving({ T, renderer, scene, camera, sun: [x, y, z],      // sun 은 해가 있는 쪽
  ground: { height: (x, z) => y, half: 90 },                                     // 알갱이가 땅에 묻히지 않게
  wind: { dir: [1, 0], speed: 3.6, gust: .6 } });                                // m/s, 돌풍 0~0.9
L.terrain(땅);                                          // 경계는 모형을 재어 스스로 정한다
L.backdrop(먼산); L.air();                              // 먼 산이 없으면 빼도 된다
L.sway(풀, { from: 0, to: .3, bend: .16 });
L.motes({ fires: [{ at: [x, y, z], r: .5 }] });         // 불은 8곳까지
// 그리기 전마다
L.tick(t, ms);                                          // t 는 작품의 시계(초), ms 는 지난 장부터 흐른 시간
```

`L.set({ terrain: 0, air: 1, motes: 1 })`로 켜고 끄고, `L.dispose()`는 재질·지형·안개를 처음 그대로 돌려놓는다. 나중에 더한 물체에는 `L.adopt(물체)`를 부른다.
`set`은 색과 공기, 알갱이만 바꾼다. 깎은 지형까지 되돌리려면 `dispose()`를 부른다.

공통 엔진(`assets/usan-engine-gpt/`)의 장면은 위처럼 직접 만들지 않고 `E.living()`을 부른다. 쓰는 법은 `docs/USAN_ENGINE_GPT.md`에 있다.

## 1. 지형 자동 디테일

- `survey`가 비탈과 높이의 분포를 재어 절벽이 시작하는 비탈, 지층 두께, 모래와 이끼의 높이를 정한다. 준 값만 덮어쓴다.
- 절벽에는 단단한 층과 무른 층, 세로 금이, 낮고 평평한 곳과 바람 그늘에는 모래 물결이, 해를 등진 비탈과 틈에는 이끼가 나온다.
- 땅 결(`grit`)의 기준은 0.6이다(`index.js`의 `GRIT`). 더 올리면 위에서 볼 때 말굽 자국이 땅 무늬에 묻힌다.
- `carve`는 비탈만 층층이 깎는다. 평지는 1mm도 움직이지 않으므로 사람과 말의 발이 뜨지 않는다. 건드리면 안 되는 자리는 `keep(x, z)`로 지킨다.

## 2. 3단 대기 원근

| 층 | 기본 거리 | 높이 | 하는 일 |
|---|---|---|---|
| 근경 | 4~34m | 5m | 발치의 땅 먼지 |
| 중경 | 34~130m | 11m | 골에 고여 바람에 흘러가는 해무 |
| 원경 | 130~420m | 70m | 먼 산을 하늘빛으로 물들이는 공기 |

후처리 화면을 쓰지 않고 재질의 안개 자리에서 셈한다. 그래서 그리는 횟수가 늘지 않는다. `fog: false`인 재질에는 걸리지 않는다.

## 3. 바람·먼지·불티

바람의 이동 거리를 적분한 식으로 바로 구한다. 알갱이의 자리도 시각 하나로 정해지므로 되감거나 건너뛰어도 같은 그림이고, 매 장 버퍼를 올리지 않는다.
먼지·모래·불티는 공기에 붙들리는 빠르기, 바람을 따라가는 몫, 가라앉는 속도, 식는 시간만 다른 같은 식이다(`KINDS`). 풀, 깃발, 해무도 같은 바람을 읽는다.

## 4. 기기별 자동 LOD

| 단계 | 고르는 기준 | 땅 | 공기 | 알갱이 | 바위 | 그래픽 메모리 |
|---|---|---|---|---:|---:|---:|
| `lite` | 메모리 3GB 이하, 코어 4개 이하, 구형 칩, 데이터 절약 | 색만 | 2층 | 70 | 0 | 0.1MB |
| `mobile` | 그 밖의 휴대폰·태블릿 | 색만 | 3층 | 190 | 70 | 0.1MB |
| `high` | 컴퓨터(WebGL2) | 요철과 자갈까지 | 3층 + 흐르는 해무 | 900 | 260 | 0.5MB |
| `ultra` | 컴퓨터(WebGPU) | 요철과 자갈까지 | 3층 + 흐르는 해무 | 1,600 | 420 | 0.5MB |

달리는 동안 프레임 시간의 중앙값이 목표(휴대폰 33ms, 컴퓨터 17ms)의 1.25배를 넘으면 알갱이 수, 잔무늬 거리, 해무 무늬를 차례로 줄인다. 셰이더를 다시 만들지 않으므로 멈칫하지 않는다. 화면 배율(DPR)은 작품의 몫이라 건드리지 않는다. 동작 줄이기에서는 알갱이와 흔들림을 줄인다.

## 검사

```
node assets/usan-world/living/test/check.mjs
git worktree add --detach /tmp/hulao origin/feat/hulao-pbr
python3 assets/usan-world/living/tools/verify.py /tmp/hulao /tmp/out
python3 assets/usan-world/living/tools/stage.py /tmp/hulao 8790      # 눈으로 보기: hulao.html?living=1
```

호로관 전후 비교와 측정값은 [`docs/HULAO.md`](docs/HULAO.md)에 있다.
