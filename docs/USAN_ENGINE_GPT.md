# 우산 엔진 GPT판

여러 작품이 함께 쓰는 그래픽·물리 엔진이다. 모든 파일이 `assets/usan-engine-gpt/` 안에 있다. 다른 우산 엔진, 지금 공개된 작품, 오디오(`assets/usan-audio/`, `assets/sfx/`)는 고치지 않는다.

- 가지: `feat/usan-engine-cinematic-core-gpt`
- 읽기만 하는 공용 자산: `assets/usan-world/core.js`, `assets/usan-world/vendor/three-r188/`, `assets/war-engine/`(무늬와 모형), `assets/usan-world/packs/ocean/`(물결, 거품, 갤리온), 지구본 그림 두 장
- 검증 쪽: `assets/usan-engine-gpt/demo/`(검색에 걸리지 않음)

## 쓰는 법

```html
<script src="/assets/usan-world/core.js?v=…"></script>
<script src="/assets/usan-engine-gpt/pack.js?v=…"></script>
```
```js
const view = await USAN_WORLD.open(
  { pack: 'cinema-gpt', kind: 'scene', params: { scene: 'usan-engine-gpt/demo/scenes/fleet.js', tier: 'medium' } },
  { w, h, dpr: 1, fresh: () => 새_캔버스, hooks: { onCannonFire: e => 소리.play(e) } });
view.update({ t, dt });          // 장면 시각 t 초. 같은 t 면 같은 그림
view.on('onWallCollapse', f);    // 나중에 듣기
```

장면 파일은 `{ id, preset, dur, place, when, ground, build(E) }`를 내보낸다. 본보기는 `demo/scenes/` 여섯 개다. 작품 이름과 장면 번호는 엔진(`src/`)에 적지 않는다.

## 살아 있는 세계(`living`)

지형 자동 디테일, 3단 공기와 해무, 바람에 실린 먼지·모래·불티, 자동 LOD는 `assets/usan-world/living/`에 있고, 엔진이 `E.living()`으로 잇는다. 부르지 않은 장면은 내려받지도 않고 그림도 그대로다.

```js
async build(E) {
  const L = await E.living({ wind: { dir: [1, 0], speed: 3.6, gust: .6 } });   // 알갱이가 땅에 묻히지 않게 하려면 ground: { height, half }
  L.terrain(땅); L.air(); L.motes({ fires: [{ at: [x, y, z], r: .5 }] });
}
```

- 단계, 해의 방향, 시각, 프레임 시간, 정리는 엔진이 맡는다. 장면에서 `L.tick`과 `L.dispose`를 부르지 않는다.
- 단계는 엔진을 따른다: `low` → `lite`, `medium` → `mobile`, `high` → `high`(WebGPU로 그리면 `ultra`), `cinematic` → `high`.
- 달리는 중의 자동 조절은 `engine.pace(ms)`로 받은 시간을 쓴다. `still()`과 `bench()`에서는 조절하지 않으므로 촬영과 측정은 늘 같은 그림이다. 지금 단계와 세기는 `engine.living()`으로 본다.
- 땅 결(`grit`)의 기준은 **0.6**이고 `living/index.js`의 `GRIT` 한 곳에만 있다. 말굽·발자국이 찍히는 땅에서는 올리지 않는다.

## 이벤트 훅

엔진은 소리를 내지 않는다. 무슨 일이 언제 어디서 일어났는지만 알린다. 이름은 `src/hooks.js`의 `HOOKS` 한 곳에 있다.

| 훅 | 울리는 때 | 함께 오는 값 |
|---|---|---|
| `onSceneChange` | 장면을 연 직후 | `scene` |
| `onShotChange` | 카메라 컷이 바뀐 순간 | `cut` |
| `onPinClick` | `engine.click(x, y)`가 `E.pins`의 핀을 찾았을 때 | `id` |
| `onCannonFire` | `E.cannon()`의 포구 섬광과 같은 때 | `dir`, `size` |
| `onExplosion` | 땅에서 터짐(`kind: 'blast'`) | `energy`, `size`, `mass` |
| `onGroundImpact` | 땅에 떨어짐(`kind: 'ground'`) | 〃 |
| `onWaterImpact` | 물에 떨어짐(`kind: 'water'`) | 〃 |
| `onWallCollapse` | 벽이 무너짐(`E.wall()`, `kind: 'fall'`) | 〃 |
| `onWeaponClash` | 무기가 맞부딪침 | `energy`, `style` |
| `onHoofStep`, `onFootstep` | 발굽·발이 땅에 닿음(60 m, 25 m 안) | `speed`, `wet` |

모든 값에 `t`(장면 초), `at`(좌표 m), `distance`(카메라까지 m), `pan`(-1 왼쪽 ~ 1 오른쪽), `delay`(소리가 닿기까지 초), `seed`가 들어 있다. 앞으로 재생할 때만 한 번 울리고, 장면 이동과 멈춤에서는 울리지 않는다.

## 모듈

| 파일 | 맡은 일 | 나온 곳 |
|---|---|---|
| `light.js`, `sky.js` | 해의 자리(날짜·시각·위경도), 대기 산란, 환경광, 부피 구름과 구름 그림자, 자동 노출 | 새로 만듦. 그림자 따라가기는 노르망디 v2 |
| `surface.js` | 돌·흙·나무 재질, 때와 닳음, 젖은 모래, 먼지·비·눈, 무늬 되풀이 없애기 | 노르망디 v2를 공통화하고 고침 |
| `post.js` | 접지 음영, 접촉 그림자, 부피 안개, 빛줄기, 심도, 카메라 이동 흐림, 장르 색 | 앞의 셋은 노르망디 v2, 나머지는 새로 만듦 |
| `water.js` | 파도 8겹, 반사, 물 깊이 색, 물가 거품, 배 물살 6척, 파문 24개, 너울 | 노르망디 v2를 공통화하고 고침 |
| `people.js`, `steps.js` | 군중, 발 고정, 경사 자세, 체중 이동, 놀람, 1인칭 몸 | 인물 생성기 AAA와 합체 v2를 공통화 |
| `creature.js` | 생물 몸(등뼈 휨, 주름, 상처) | 새로 만듦 |
| `mass.js`, `events.js`, `layers.js`, `wall.js`, `hooks.js` | 질량에 맞는 움직임, 사건 연쇄, 겹친 물보라·먼지·연기·잔해, 무너지는 벽, 훅 | 새로 만듦 |
| `particles.js`, `drops.js`, `tracks.js`, `rope.js` | 입자, 물방울, 발자국·발굽 자국, 밧줄 | 노르망디 v2를 공통화 |
| `rig.js` | 관찰자·3인칭·1인칭 카메라, 관성, 충돌, 시야 확보, 세로 화면, 초점, 어지럼 줄이기 | 새로 만듦 |
| `world.js` | 위경도와 장면 좌표, 움직이는 원점, 우주에서 현장까지의 높이 단계, 연대 지키기, 나눠 읽기, 지구본 | 새로 만듦 |
| `perf.js` | 품질 단계 고르기, 동적 해상도, 재질 재사용, 그래픽 메모리 | 새로 만듦 |
| `deps/` | 인물 생성기, 천 물리, 삼국지 영웅 v2의 원본 사본 | 다른 가지의 파일 그대로 |

값은 `presets/*.json`(장르 9종)과 `tiers.json`(품질 4단계)에 둔다. 프리셋은 `tools/make_presets.py`를 고쳐 다시 만든다. `cinematic`은 영상 제작 전용이라 `film: true`가 없으면 열리지 않는다.

## 비용과 켜는 조건

| 겹 | 저사양 | 보통 | 고사양 | 조건 |
|---|---|---|---|---|
| 부피 구름 | 끔 | 11걸음 | 20걸음 | 대기가 있는 장면 |
| 접지 음영 | 끔 | 6표본 | 8표본 | 늘 |
| 부피 안개 | 끔 | 6걸음 | 10걸음 | 프리셋의 `smoke`, `mist` |
| 빛줄기 | 끔 | 끔 | 16걸음 | 해가 화면 안이나 가까이 |
| 번짐 | 끔 | 켬 | 켬 | 늘 |
| 배 반사 | 끔 | 화면의 0.34 | 0.5 | 물이 있는 장면 |
| 심도, 카메라 흐림 | 끔 | 끔 | 끔 | 촬영 단계만 |

## 만들고 검사하기

```
npm i --no-save esbuild@0.28.2 three@0.188.0
node assets/usan-engine-gpt/tools/build.mjs           # usan-engine-gpt.js
node assets/usan-engine-gpt/tools/build_riders.mjs    # demo/kit/riders.js
node assets/usan-engine-gpt/test/checks.mjs           # 수치
python3 assets/usan-engine-gpt/test/browser.py        # 화면(여섯 장면)
```

자동으로 볼 수 없어 사람이 캡처로 봐야 하는 것: 플라스틱 같은 질감, 눈에 띄는 무늬 되풀이, 천과 몸의 뚫림, 빛 방향과 그림자의 어울림, 장르 분위기, 실제 휴대폰의 속도와 발열.

## 새 기술을 넣는 차례

작품에서 먼저 시험 → 속도 확인 → `src/`로 옮김 → 프리셋 등록 → 기존 장면 다시 검사 → `VERSION` 올림. 1.x 안에서는 장면 파일의 이름과 인자를 바꾸지 않는다.

## 아직 없는 것과 한계

- 실제 광선 추적 전역 조명은 없다. 환경광, 땅에서 되비친 빛, 접지 음영으로 흉내 낸다.
- KTX2·BC7·ASTC 압축 무늬는 쓰지 않는다. 지금은 WebP를 풀어 올린다.
- 셰이더를 기기에 저장해 두는 캐시는 브라우저에 맡긴다. 엔진은 같은 재질을 다시 쓰는 것까지만 한다.
- 깃발과 차양은 앞 프레임을 이어 계산하므로 먼 시각으로 건너뛰면 모양이 조금 다를 수 있다.
- 말의 짧은 털 껍질, 눈의 실핏줄은 삼국지 영웅 v2에서 옮기지 않았다.
- 우주에서 사람까지 이어지는 높이 이동(`world.dive`)과 지구본은 모듈만 있고 검증 장면에는 아직 쓰지 않았다.
- 비·눈 프리셋 값은 있으나 이번 여섯 장면에는 비와 눈이 내리는 장면이 없다.
- 로마 거리와 공동 주택의 배치, 노르망디의 방벽과 인원 배치는 모식 재현이다. 호로관은 소설 『삼국지연의』의 장면이다.
