# USAN FPV ENGINE v1.0

사람이 조종하는 1인칭 시점 공통 모듈. 2027-01-02. 아직 어느 작품에도 연결하지 않았다. 확인은 `demo.html`(`noindex`)에서 한다.

저장소 맨 위에서 `python3 -m http.server`를 켜고 `/assets/usan-fpv/demo.html`을 연다.

| 파일 | 하는 일 |
|---|---|
| `usan-fpv.js` | 엔진. 모드 6종, 구도, 이벤트, 연도, LOD. 전역 이름 `USAN_FPV` |
| `field.js` | 부딪힘(땅 높이 + 상자·기둥·공), 바닥, 실내·물속 판정 |
| `path.js` | 사원수, 3차 스플라인, 길 기록·저장·재생, 15·30·60초 루프 |
| `input.js` | 키보드·마우스·듀얼 조이스틱·게임패드·FPV 조종기 |
| `studio.js` | `16:9`·`9:16`, `[FPV ON/OFF]` 안내, 한 장씩 뽑기, MP4 |
| `earth.js` | One Earth · My Earth 좌표 |
| `audio-bridge.js` | 이벤트 훅을 `USAN_AUDIO`의 소리 ID로 옮기는 표(쓸 때만 부른다) |
| `usan-fpv.css` | 조이스틱과 안내 단추의 모양 |
| `demo.html`, `demo/` | 시험 무대. `world.js`는 자료, `scene.js`는 그림, `demo.js`는 쪽 |
| `tools/verify.js`, `tools/browser_check.py` | 수치 검사, 브라우저 검사 |

## 이미 있는 것과 나눈 일

새로 만들지 않고 부르는 것이다. 세 파일을 먼저 불러야 하며, 없으면 오류를 낸다.

| 쓰는 것 | 어디서 |
|---|---|
| 걸음·말·낙타의 보폭과 발이 닿는 순간 | `assets/usan-world/motion.js` |
| 배의 너울 | `assets/usan-world/steady.js` |
| 자동 경로의 한도(회전 16도/초, 기울기 3도), 곡선·각도 셈 | `assets/usan-world/camera.js`의 `fpv` |
| three.js r188 한 벌(데모만) | `assets/usan-world/core.js` |
| MP4 묶기, 서명, 장면 안내 글 | `assets/ambient/mp4-save.js`, `assets/usannote-watermark.js`, `assets/shell/usn-note.js` |
| 데모의 말·낙타·범선·돌·나무·천 | `assets/cine/`, `assets/usan-world/packs/ocean/` |

`USAN_CAMERA`는 작품이 정한 길을 시각만으로 재생하는 카메라이고, 이 모듈은 사람이 조종하는 몸이다. **VR은 여기에 없다.** 머리에 쓰는 기기는 `USAN_CAMERA`의 `webxr`만 쓴다. `device: 'headset'`이나 `mode('VR')`은 오류를 던진다.

## 쓰기

```html
<script src="/assets/usan-world/camera.js"></script>
<script src="/assets/usan-world/motion.js"></script>
<script src="/assets/usan-world/steady.js"></script>
<script src="/assets/usan-fpv/field.js"></script>
<script src="/assets/usan-fpv/path.js"></script>
<script src="/assets/usan-fpv/earth.js"></script>
<script src="/assets/usan-fpv/input.js"></script>
<script src="/assets/usan-fpv/studio.js"></script>
<script src="/assets/usan-fpv/usan-fpv.js"></script>
<script>
var E = USAN_FPV.create({ world: 세계, input: USAN_FPV.input(캔버스), calm: 동작줄이기, context: { work: '작품', scene: '장면', year: 1519, reached: 1519 } });
E.mode('FLIGHT', { style: 'cinema' }); E.toggle(true);
function frame(dt) { var P = E.update(dt); USAN_FPV.three(camera, P, 가로 / 세로); renderer.render(scene, camera); }
</script>
```

세계는 자료 하나다. 그림과 부딪힘이 같은 목록을 읽어야 보이는 것과 막히는 것이 같다(`demo/world.js`).

```js
{ scene: 'island', env: 'outdoor', height(x, z) {}, water(x, z, t) {}, surface(x, z, y) { return 'stone'; },
  colliders: [{ type: 'box', x, y, z, hx, hy, hz, yaw }, { type: 'cyl', x, y, z, r, hy }, { type: 'ball', x, y, z, r }],
  zones: [{ env: 'indoor', box: { x, y, z, hx, hy, hz } }], bounds: { x, z, r }, ceiling: 150, wind: { dir, speed },
  spawn: { WALK: { p: [x, null, z], yaw }, ship: {}, submarine: {} }, cinematic: [{ center, radius, height } 또는 { keys: [{ p, look, fov }] }] }
```

단위는 m와 초, 앞은 -z, 좌우 각은 라디안이다. 움직이는 물체는 `dynamic: true`를 적고 자리를 바꾼다.

| 모드 | 값 | 고르는 것 |
|---|---|---|
| `WALK` | 눈높이 1.65m, 1.4 / 4m/s, 계단 0.35m, 비탈 48도, 물 0.6m까지 | |
| `FLIGHT` | 2~40m/s, 지면과 수면 위 2m 이상, 화각 85~95도 | `style`: `cinema` 최고 15 · `standard` 28 · `sport` 40 |
| `RIDE` | 군마 3.6 / 10, 낙타 1.6 / 4.6, 전차 4 / 9m/s. 고삐와 시선이 따로 | `mount`: `horse` `camel` `chariot` |
| `VOYAGE` | 범선은 바람과 돛으로, 잠수함은 수면부터 바닥 위 1.2m까지 | `craft`: `ship` `submarine`, `station`: `bow` `helm` |
| `SPACE` | 놓아도 계속 흐른다. 제동 0.8초 | |
| `CINEMATIC` | 시각만으로 정해지는 길 | `seconds`: 15 30 60, `scene` |

- 화각은 화면의 **긴 변** 기준이다. 세로 화각으로 잡으면 가로 화면에서 시야가 115도(S38)를 넘는다.
- 기울기는 자동으로 0도로 돌아오고 어떤 모드에서도 12도를 넘지 않는다. 고개를 돌리는 도중에도 수평선은 따로 셈해 기울지 않는다.
- 멀미 방지는 `E.set(이름, 참거짓)`으로 하나씩: `bob` `bank` `sway` `fov` `vignette` `level` `brake`. `calm: true`이면 흔들림이 꺼진 채 시작한다.
- 시간 배율은 둘이다: `E.time.world`(세계), `E.time.move`(내 움직임).
- 배는 육지에 오르지 않고(M01) 걷기와 탈것은 깊은 물에 들어가지 않는다(M02).

## 이벤트 훅

소리를 내지 않는다. 무슨 일이 언제 어디서 일어났는지만 알린다. 촬영하는 동안에는 울리지 않고 목록으로 모아 `capture()`의 결과 `cues`로 돌려준다.

```js
var off = E.on('onFootstep', function (e) { … });     // off() 로 그만 듣는다. '*' 이면 모두
E.connect(모듈);                                      // 같은 이름의 함수가 있으면 부르고, 없으면 모듈.emit(이름, 내용)
```

모든 이벤트에 들어 있는 칸: `name`, `t`(세계의 초), `mode`, `scene`, `year`. 자리가 있는 것에는 `at` [x, y, z], `distance` m, `pan` -1 왼쪽~1 오른쪽, `delay` 소리가 닿기까지 초(우주는 0)가 더 있다.

| 오디오 훅 | 울리는 때 | 더 들어 있는 칸 |
|---|---|---|
| `onFootstep` | 발이 땅에 닿는 순간, 뛰었다가 내려선 순간 | `foot` L·R·both, `gait` walk·run·land, `speed`, `surface`, `indoor`, `energy` |
| `onHoofstep` | 발굽 하나가 닿는 순간(말 한 마리에 네 번) | `foot` 0~3, `horse` 0·1, `mount`, `gait`, `speed`, `surface`, `energy` |
| `onVehicleLoop` | 탈것 소리의 시작, 0.1초마다, 끝 | `vehicle` drone·chariot·ship·submarine·thruster, `state` start·update·stop, `speed`, `load` 0~1, `depth`, `environment` |
| `onSailCreak` | 배가 기울던 쪽이 바뀔 때, 바람 받는 쪽이 바뀔 때(0.9초에 한 번까지) | `strength` 0~1, `tack`, `sail` 0~1, `wind` |
| `onSceneChange` | 세계가 바뀔 때 | `from`, `to`, `reason` mode·scene |
| `onPinClick` | 핀을 눌렀을 때. 가렸거나 아직 오지 않은 해의 핀은 울리지 않는다 | `id`, `pin` |
| `onEnvironmentChange` | 눈이 있는 곳이 바뀔 때 | `from`, `to` indoor·outdoor·underwater·space, `depth` |

화면이 듣는 이름: `onModeChange` `onFpvToggle` `onYearChange` `onLoop` `onInputChange`.

### 다른 가지에 잇기

| 가지 | 잇는 법 |
|---|---|
| `feat/usan-audio-v1` | `audio-bridge.js`를 부르고 `USAN_FPV_AUDIO.link(E, USAN_AUDIO)` 한 줄. 그 모듈은 `play(ID)`·`stop(ID)`이므로 훅과 ID의 짝을 이 파일의 `TABLE`에 적었다: 질주 `war_horse_gallop`, 범선 `sea_wooden_hull`, 돛 `sea_sail_rope`, 장면 `ui_scene_transition`, 핀 `ui_map_pin`, 항해 `sea_ocean_swell`, 물속·우주 `science_deep_resonance`. 발소리에 맞는 ID는 없어 비워 두었다. 2027-01-02에는 그쪽에 소리 파일이 아직 없어 호출까지만 확인했다 |
| `feat/audio-mixer` | 환경음은 `onEnvironmentChange`에서 고른다: `outdoor` → `waves`·`wind`, `underwater` → `deepsea`, `space` → `space` |
| `feat/usan-engine-cinematic-core-gpt` | 그쪽은 `onHoofStep`이다. `E.connect(engine.hooks, { onHoofstep: 'onHoofStep' })`. 공통 칸(`t` `at` `distance` `pan` `delay` `energy`)은 뜻이 같다. `E.on('onHoofStep')`도 받는다 |
| `feat/usan-physics-lite` | 배의 기울기는 공용 너울로 셈한다. 네 점 부력을 쓰려면 세계의 `water(x, z, t)`에 `Waves`의 높이를 넣는다 |
| `assets/usan-world/stages/story.js` | 기록한 길을 `USAN_FPV.path.toStory(파일)`로 `story-path.json`의 모양으로 바꾼다 |

## 조종

| | 걷기 · 탈것 · 범선 | 비행 · 우주 · 잠수함 |
|---|---|---|
| 키보드 | `W A S D` 이동, `Shift` 빠르게, `Space` 뛰기·세우기·닻 | `W A S D`, `Q`/`E` 내려가기/올라가기, `Shift`, `Space` 멈춰 뜨기 |
| 마우스 | 끌어서 시선. `input.lock()`이면 커서를 숨기고 돌린다 | 같음. 휠은 비행 속도 |
| 스틱 `Mode 2` | 왼쪽 이동, 오른쪽 시선 | 왼쪽 상승·회전, 오른쪽 전진·좌우 |
| 스틱 `Mode 1` | 같음 | 왼쪽 전진·회전, 오른쪽 상승·좌우 |
| 게임패드 단추 | `A`/`✕` = Space, `L3`·`LB` 빠르게, `X`/`□` 핀, `Y`/`△` 다음 모드, `Start` FPV | 더하여 `LT`/`RT` 카메라 아래/위, 십자 좌우 기울기 |

- 블루투스든 USB든 브라우저에는 같은 `getGamepads()`로 들어온다. 연결되면 가상 조이스틱이 숨고, 빠지면 돌아온다. 브라우저는 단추나 스틱을 한 번 움직여야 패드를 알려 준다.
- FPV 조종기는 채널 차례 `AETR`로 읽는다. 다르면 `input.set('rc', 'TAER')`, 방향이 거꾸로면 `input.set('rcFlip', [1, -1, 1, 1])`. 송신기가 이미 Mode 1이면 여기서는 Mode 2로 둔다.
- `input.set('dead', 0.12)`, `input.set('expo', 0.35)`.

## 제작과 교육

- `USAN_FPV.studio.capture({ engine, canvas, draw, mode, fps, seconds, ratio, script, each })`: 1/fps초씩 나아가며 뽑는다. 같은 값이면 화소까지 같은 그림이다.
- `?clean=1`은 조작 요소와 서명이 없는 편집용 원본, `?clean=1&wm=1`은 서명만 있다.
- 길 기록: `E.record()` → `E.stopRecord()` → JSON. 브라우저 저장소에 스스로 쓰지 않는다. 저장소에 두려면 `privacy.html` 다섯 언어를 먼저 고친다.
- 연도: `E.context.reach(연도)`로 재생이 다다른 해를 알린다. `E.context.year()`는 그 해를 넘지 못하고, `E.pins()`는 아직 오지 않은 해와 연도가 없는 핀을 뺀다. FPV를 켜고 꺼도 연도와 장면은 그대로다.
- 지구: `USAN_FPV.earth.anchor({ lat, lng, heading })` → `toLocal` · `toGeo`. `earth.pins(목록, 기준점)`은 One Earth의 원본 칸과 My Earth의 칸을 모두 받는다. `earth.view(E, 기준점)`은 지금 보는 곳, `earth.visit(E, 기준점, 사건)`은 그곳에서 시작.

## 지도에 처음 붙일 때 함께 할 것

공용 파일이라 이 가지에서는 고치지 않았다.

1. `assets/hud-config.json`에 `"fpvHintMs": 4000`을 더한다(S39). 없으면 이 모듈은 4초로 둔다.
2. 가상 조이스틱은 S08·S30의 예외 목록에 없다. 지도에 올리려면 사람의 승인을 받고 `CLAUDE.md`와 `scripts/usan_qa.py`에 함께 적는다.
3. `⚙` 패널의 `FPV` 줄은 `assets/shell/usn-shell.js`의 `rowsInit`에 더한다.

## 검사 (2027-01-02)

```
node --expose-gc assets/usan-fpv/tools/verify.js --long
python3 assets/usan-fpv/tools/browser_check.py [ui|perf|shots]
```

수치 검사(`verify.js --long`, 모드마다 30분 분량의 마구잡이 조종): 47항목 통과, 짚은 점 4,364,036개 가운데 관통 0. 브라우저에서 실제로 그린 삼각형을 광선으로 다시 재어 관통 0.

실제 PC(GTX 1060 3GB · Windows · Chrome 156, 1920×1080)에서 한 장을 그리고 GPU가 끝날 때까지 기다린 시간이다. 60fps의 한 장은 16.7ms.

| 모드 | 평균 ms | p95 ms | 배율 1.5의 p95 ms | 엔진만 ms | 그리기 횟수 | 삼각형 |
|---|--:|--:|--:|--:|--:|--:|
| WALK 야외 | 2.27 | 2.6 | 3.7 | 0.028 | 77 | 246,110 |
| WALK 실내 | 2.86 | 3.6 | 5.7 | 0.037 | 75 | 241,932 |
| FLIGHT 표준 | 2.60 | 3.0 | 4.3 | 0.024 | 89 | 240,787 |
| RIDE 군마 | 2.53 | 2.9 | 5.0 | 0.027 | 79 | 241,116 |
| RIDE 전차 | 2.65 | 3.0 | 4.9 | 0.030 | 91 | 253,038 |
| VOYAGE 범선 | 3.01 | 3.4 | 5.2 | 0.034 | 97 | 312,654 |
| VOYAGE 잠수함 | 2.69 | 2.9 | 4.5 | 0.026 | 108 | 246,989 |
| SPACE | 1.11 | 1.5 | 2.2 | 0.019 | 19 | 91,188 |
| CINEMATIC | 2.30 | 2.6 | 3.6 | 0.015 | 77 | 259,217 |

브라우저 창이 가려져 있어 화면에 실제로 뜬 초당 장수는 재지 못했다. 자바스크립트 힙 27MB, 모드를 60번 더 바꿔도 모형과 무늬의 수는 그대로다.
휴대폰을 흉내 낸 값(CPU 4배 느리게, `?q=low`)은 CPU 쪽만 p95 3.6~12.6ms이고, GPU 시간은 들어 있지 않다.

확인하지 못한 것: 실제 휴대폰의 프레임 시간·발열·멀미, 실제 게임패드와 FPV 조종기. 기기에서는 `demo.html?bench=1`을 열면 모드마다 6초씩 재어 표로 보여 준다.
