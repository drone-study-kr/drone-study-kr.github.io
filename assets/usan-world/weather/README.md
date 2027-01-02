# 날씨 셰이더 (`USAN_ENGINE.weather`) v1.0.0

이미 있는 three.js r188 장면에 바람 흔들림, 눈 쌓임, 비 젖음, 모래 덮임을 얹는 공통 모듈이다. 천을 CPU로 풀지 않고 정점 셰이더의 식으로 바로 세운다. 매 장 올리는 것은 숫자 몇 개뿐이다.
바람과 기기 단계는 [`living`](../living/README.md)의 것을 그대로 쓴다. 공개한 작품에는 아직 연결하지 않았다. 지금은 WebGL2만 된다.

| 파일 | 하는 일 |
|---|---|
| `index.js` | `createWeather()` 하나. 붙이기, 조작값, 하늘과 빛, 되돌리기 |
| `state.js` | 계절·시각·날씨를 기온과 내리는 양으로 바꾸고, 쌓이고 녹고 젖고 마르는 양을 닫힌 식으로 구한다. 일정표(`Schedule`) |
| `cover.js` | 덮개 셰이더: 모래 → 물 → 눈. 세계 법선의 위쪽 성분(`normal.y`)과 하늘이 보이는지로 자리를 정한다 |
| `sway.js` | 흔들림 셰이더: 깃발, 망토, 돛, 풀·나뭇가지, 연기 |
| `fall.js` | 내리는 비·눈·모래와 바닥의 물방울. 그리기 한 번 |
| `lod.js` | 단계마다 쓰는 것. `low`는 living의 `lite`이다 |
| `paint.js` | 재질의 `onBeforeCompile` 뒤에 이어 붙이고 떼는 법 |
| `lab.html` · `scenes/` | 시범 장면 두 곳(`noindex`): 눈보라 치는 성채, 비 내리는 부두와 범선 |
| `test/` `tools/` `docs/` | 단위 시험, 전후 비교와 부하 측정, 결과 |

## 쓰는 법

```js
import { createLiving } from '…/usan-world/living/index.js';
import { createWeather } from '…/usan-world/weather/index.js';

const L = await createLiving({ T, renderer, scene, camera, ground });      // 없어도 된다. 쓰면 L.terrain · L.air 를 먼저 부른다
const W = await createWeather({ T, renderer, scene, camera, living: L });
W.cover(성, { base: 0 });  W.cover(바다, { water: true });                 // 묶음이면 아래의 재질에 모두
W.sway(깃발, 'flag', { len: 2.4 });  W.sway(망토, 'cloak', { len: 1.1 });
W.shelter(scene, { half: 40, hide: [깃발, 사람] });                         // 처마 밑에는 눈도 비도 들지 않는다
W.fall();  W.smoke({ at: [x, y, z] });  W.sky({ sun, hemi });
W.set({ hour: 15, season: 3, kind: 'snow', amount: .8 });                  // 슬라이더가 부르는 것
// 그리기 전마다
W.tick(t, ms);  L.tick(t, ms);
```

- `kind`는 `clear` `rain` `snow` `sand`, `season`은 0 봄 · 1 여름 · 2 가을 · 3 겨울(사이 값도 된다). `wind`(m/s), `dir`(바람이 불어 가는 쪽, 라디안), `temp`(℃)를 주면 셈한 값 대신 쓴다.
- 작품의 시계에 맞출 때는 `W.play([{ t, hour, season, kind, amount }, …])`. 연표를 아무 데로나 옮겨도 늘 같은 눈이 쌓여 있다.
- `W.on(0)`은 덮개와 알갱이만 끈다. `W.dispose()`는 재질, 그림자, 조명, 안개, 하늘을 처음 그대로 돌려놓는다.

## 셰이더 네 가지

| | 하는 일 | 바꾸는 값 |
|---|---|---|
| 바람 흔들림 | `livWind`·`livGust`를 읽는다. 깃발은 바람 쪽으로 스스로 돌아가고 약하면 깃대로 처진다. 망토는 등으로 바람을 받으면 몸에 감긴다. 눈이 쌓이거나 젖으면 무거워진다 | `len` `soft` / 풀 `bend` `flutter` `press` / 돛 `dir` `depth` `attr` |
| 눈 | 평평한 곳부터 얼룩지고 깊어질수록 비탈까지 덮는다. 눈보라에는 바람받이 벽에 들러붙고, 녹을 때는 가장자리가 먼저 젖는다 | `hold` `cling`, 땅은 `W.lift(땅, m)` |
| 비 | 스며들어 짙어지고 거칠기가 내려간다. 눕고 낮은 자리에 물이 고여 잔물결이 인다 | `porous` `gloss` `pool`, 수면은 `water` |
| 모래 | 얇은 먼지가 먼저 앉고, 평평한 곳·바람받이·밑동부터 덮인다. 비가 씻어 낸다 | `base` |

펄럭이는 천에는 `hold`를 낮게 주면 비탈에서 눈을 털어 낸다.

## 단계

| 단계 | 기기 | 무늬 읽기 | 잔물결 | 반사 | 알갱이 | 그림자 |
|---|---|---:|---:|---|---:|---|
| `low` | 메모리 3GB 이하, 코어 4개 이하, 구형 칩, 데이터 절약 | 1 | 1겹 | 하늘빛을 식으로 | 520 | 해가 움직일 때만 |
| `mobile` | 그 밖의 휴대폰·태블릿 | 2 | 2겹 | 하늘빛을 식으로 | 1,300 | 해가 움직일 때만 |
| `high` | 컴퓨터 | 2 + 물줄기 | 3겹 | 하늘 그림(128) | 4,200 | 매 장, 천도 흔들림 |

느려지면 living의 자동 조절이 알갱이 수와 잔물결 거리를 줄인다. 셰이더를 다시 만들지 않으므로 멈칫하지 않는다. 맑고 마른 날에는 덮개가 무늬를 한 번도 읽지 않는다.

## 지킬 것

- 그림자를 멈춰 두는 단계에서는 움직이는 물체의 그림자가 따라가지 않는다. 큰 물체가 움직이는 장면은 `renderer.shadowMap.autoUpdate = true`로 켠다.
- `W.shelter`는 부른 순간의 모습이다. 건물이 바뀌면 다시 부른다. 움직이는 것은 `hide`에 적는다.
- `W.lift`는 매끈한 땅에만 쓴다. 모서리가 있는 모형에 쓰면 이음매가 벌어진다.
- 작품 이름과 장면 번호는 이 폴더의 공용 파일에 적지 않는다.

## 검사

```
node assets/usan-world/weather/test/check.mjs
python3 assets/usan-world/weather/tools/verify.py /tmp/out
```

전후 비교와 측정값은 [`docs/REPORT.md`](docs/REPORT.md)에 있다.
