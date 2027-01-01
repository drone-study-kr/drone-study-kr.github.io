# USAN_WORLD 통합 3D 아키텍처 설계서 · 1장

**설계 v0.2** · 2027-01-01 · 처음 기준 커밋 `9cf91e4`. **1단계(코어 + 바다)는 `assets/usan-world/`에 만들어 두 작품에 연결했다**(6장). 2·3단계는 아직 없다.
목표는 편마다 따로 있는 3D 엔진을 **코어 1개 + 갈아 끼우는 팩**으로 모으는 것이다. 새 코어가 같은 그림을 낼 때까지 공개된 화면은 그대로 두고, 한 편씩 바꾼다.

| 지금 부딪치는 곳 | 통합 뒤 |
|---|---|
| `assets/ocean/`과 `assets/ocean-engine/`이 둘 다 `window.USN_OCEAN`인데 여는 함수가 다르다(`open` / `create`) | `ocean` 팩 1개 |
| three.js 사본 22개 파일: r170 11, r180 4, r188 7 | 코어가 1개만 읽음 |
| 시계 3개: 지도 `USAN_CLOCK`·`USAN_DGATE`(%), 영상 `__U3D`(초) | `world.clock` 1개 |
| 지도 3D 연결부 `USAN_DFX`를 세 파일이 따로 정의, 화질 저장 이름도 2개 | 코어의 장면 배치 1개, 설정 1개 |
| `ocean-map.js`처럼 장면 번호와 일정이 엔진 코드에 적혀 있음 | 일정은 작품 데이터에만, 엔진에는 편 이름·장면 번호 0건 |

## 1. 단일 코어

```mermaid
flowchart TB
  W["작품 데이터: 지도 · 영상 · One Earth"] --> K
  subgraph CORE["USAN_WORLD Core"]
    direction LR
    K["단일 시계<br/>자막 · 음성"] --> D["장면 배치"] --> R["렌더러<br/>지구본/지형 · 조명/하늘"]
    C["카메라<br/>일반 · FPV"] --> R
    S["⚙ 설정 · 테마<br/>Usan QA 훅"] --> R
  end
  CORE <--> P1["ocean"]
  CORE <--> P2["alpine"]
  CORE <--> P3["ruins"]
  CORE <--> P4["battle"]
```

| 모듈 | 규칙 | 출발점 |
|---|---|---|
| 렌더러 | 캔버스·깊이·후처리 1벌, DPR ≤ 1.5. 느리면 낮추고, 실패하면 원래 지도 | `war-cine.js`의 `Stage` |
| 지구본/지형 | 경위도 ↔ 화면, 높이, 해안 거리. 배는 바다, 병사는 땅 판정 | `globe.js`, `usannote-gfx-v2.js`, `film-sea.js` |
| 조명·하늘 | 해·달·구름·안개를 한 값으로 정해 모든 팩에 전달 | `assets/ocean/`의 하늘 4종 |
| 카메라 | `일반`: 자동 거리 × 배율 0.45~2.5. `FPV`: 코어가 `{t, 위치, 시선, 기울기, 화각}` 경로를 재생하고, 플립은 진행 축 360° 회전. 기본은 늘 `일반`이며, 동작 줄이기에서는 플립·기울임 없음 | `assets/ocean-engine/`의 FPV |
| 시계 | 해설이 나오면 **음성 시각이 기준**, 아니면 코어 타이머. 초·%·연도를 여기서만 계산. 느리면 그림만 건너뜀 | `discovery-3d.html` |
| 자막·음성 | `[시작, 끝, ko, en, ja, zh-TW, zh-CN]`. 음성은 ElevenLabs 등의 완성 MP3만 재생하고, 없는 언어는 "준비 중" + 자막(지금 본편 해설은 한국어와 일부 영어) | `audio.cues` |
| ⚙·테마 | 공용 셸을 그대로 사용, 색은 `theme-map.json`에서만 | `usn-shell.js` |
| QA 훅 | `world.qa`가 지금 이름(`__READY`, `__seek`, `__SEALOG`, `__LANDLOG`, `USAN_MON`)으로도 값을 냄 | `scripts/usan_qa.py` |

## 2. 팩 4종 인터페이스

입출력 틀은 모두 같고, `kind`와 `params`만 다르다. 팩은 서로를 부르지 않는다. 함재기가 뜨는 항모 높이처럼 섞이는 값은 코어가 전달한다.

```js
USAN_WORLD.register({ id: 'ocean', version: '1.0', load(ctx) {},
  create(ctx, spec) { return { root, update(frame) {}, query: {}, state() {}, dispose() {} }; } });
```

| 입력 | 출력 |
|---|---|
| `ctx`: `THREE`, 공용 재질·입자, 지형 조회 | `root`: 3D 묶음 |
| `spec`: `{ kind, ll: [경도, 위도], seed, dur, params }` | `query`: 높이, 물체와의 거리(FPV용) |
| `frame`: `{ t, u 0~1, year, env, cam, quality, calm }` | `state()`: 배·병사·건물의 경위도와 수(QA용), 효과음 시각 |

| 팩 | `kind` | 주요 `params` | 고유 출력 | 지킬 것 |
|---|---|---|---|---|
| **ocean** | `calm` `storm` `sunset` `night` `harbor` | 파고, 바람, 비, 번개, 윤슬, 배 종류·수·항로 | `waterAt` | 배는 바다에만(M01), 번개 1초 3회 이하 |
| **alpine** | `peak` `glacier` `crevasse` `blizzard` `whiteout` | 높이맵, 설선, 눈 깊이, 풍속, 시정, 틈 폭 | `slopeAt`, 등반로 `pathAt` | 실제 산은 실측 높이, 화이트아웃에서도 자막·⚙ 보임 |
| **ruins** | `wall` `pyramid` `temple` `hall`(전통 건축) `fire` | 양식, 시대, 크기, 완성도, 파손도, 불 세기 | 건설 단계, 불빛 위치 | 실제 위치에만(M03), 2초 안에 완공(M04) |
| **battle** | `infantry` `cavalry` `chariot` `tank` `airwing` `explosion` `barrage` | 진영 색, 수, 대형, 진로, 충돌 시각, 손실 | 부대 위치, 폭발 시각 | 병사는 땅에만(M02), "모식 재현" 5개국어 표시 |

## 3. 기존 자산 통합 지도

| 지금 있는 것 | 갈 곳 |
|---|---|
| `assets/ocean/` v1.1 (지도) | **ocean**의 기준 엔진. 물보라·항적이 흐른 시간을 쌓아 계산되므로 되감아도 같은 그림이 되게 고침 |
| `assets/ocean-engine/` v1.0, `ocean-film.js` (영상) | 희망봉·칼리컷 장면값은 **ocean**, FPV는 코어 |
| `specials/storm-sea/`, `war-cine.js`의 `sea`, `fx-naval.js` | 배 모형은 **ocean**, 전함 포격·함재기는 **battle** |
| `war-siege.js`, `assets/siege-1453/`, `war-units.js`, `fx-field-battle.js`, `fx-modern-war.js`, `assets/korea-fx/` | **battle** (성벽·건물은 **ruins**) |
| `epic-*.js`, `geo-forge.js`, `fx-civilization.js`, `assets/monuments/`, `landmarks-3d.js` | **ruins** (군중·재질 도구는 코어) |
| `assets/alexander-fx/` (`alexander-map`) | `field` → **battle**, `palace` → **ruins**, `isle` → 세 팩 조합. PBR 재질은 두 팩 공용 |
| `fx-nature-cosmos.js`의 `glacier`, `usannote-gfx-v2.js`의 기복 | **alpine**. 지도용 빙하뿐이라 설산·크레바스·눈보라는 새로 제작 |
| 영상 9편·명작관·스페셜의 페이지 안 엔진 | 3단계에서 코어로. 유물 보기 창 `relic-viewer.js`는 three만 공용 |

| 단계 | 하는 일 | 끝났다고 보는 기준 |
|---|---|---|
| **1. 코어 + 바다** | 코어 뼈대, 바다 엔진 통합. `exploration-map` → `discovery-3d` | 이름 충돌 0, 두 작품의 바다·자막·음성 시각이 지금과 같음 |
| **2. 전투 + 유적** | `war-cine`·`epic` 계열과 `USAN_DFX` 통합. 십자군·2차 대전·성경·4대 문명 → 로마·한국사 → 알렉산드로스 | M01~M04 위반 0, W03 점수가 지금 이상 |
| **3. 설산 + 전체** | `alpine`과 `MARU`, 나머지 작품 이전, `One Earth` | three.js 1개, 시계 1개, 옛 엔진 참조 0 |
| **4. 우주 · 사람 · 기술** | `space` `human` `tech` 팩(2027-01-01 사람이 3단계 뒤로 결정) | 단계 시작 때 정함 |

- 문제가 생기면 그 편만 옛 엔진으로 되돌린다. `core-v3.js`에 묶인 사본도 같은 작업에서 뺀다.
- S13 검사는 `WORLD.film(gl,`이라는 글자를, S22 검사는 `USAN_WORLD.mapStage`를 직접 찾는다. 이름을 바꾸면 `usan_qa.py`도 고친다.
- `MARU`에서는 높이맵과 모형(glTF)만 받는다. 등반 규칙은 작품 쪽에 두고 팩에 넣지 않는다.

## 4. 확장 규칙과 One Earth 연결

1. **폴더 하나, 등록 한 번:** `assets/usan-world/packs/<id>.js`(큰 조각은 `packs/<id>/`)와 `register()`로 끝낸다. 코어와 다른 팩은 고치지 않는다.
2. **같은 입력이면 같은 그림:** `spec`과 `frame`만으로 그린다. 자기 시계·캔버스·three 사본을 만들지 않는다.
3. **검사를 통과해야 합류:** 표준·울트라·동작 줄이기, 실제 위치 기록, W03 70점 이상, Usan QA 심각 0.

출발 자산: `desert` ← `museum/silkroad/`, `volcano` ← `fx-nature-cosmos.js`, `deepsea` ← `20000-leagues-3d.html`, `space` ← `cosmic-zoom.html`.

**`event_schema_v1` 연결:** 사건 칸은 바꾸지 않고, 3D 연출은 사건 `id`로 잇는 별도 표 `fx_bindings`(이 문서의 제안)에 적는다. 연결이 없는 사건은 핀과 글만 나온다.

```mermaid
flowchart LR
  E["episode.json · 영상 timeline"] --> A["변환기"] --> V["event_schema_v1"]
  V --> G["연도 · 핀 · 글"]
  V -- "id" --> B["fx_bindings"] --> P["팩 호출"]
```

| 칸 | 뜻 → 코어에서 쓰는 곳 |
|---|---|
| `id`, `l`, `category` | 사건 번호, 작품, 대분류 → 연결 열쇠, 켜고 끄기 |
| `hist_year` | 정수 연도(기원전은 음수, 0년 없음) → 시계. 아직 오지 않은 해는 그리지 않음 |
| `x`, `y`, `np` | 경도, 위도, 핀 없음 표시 → `spec.ll`, 카메라 |
| `m`, `t` | 지명, [제목, 설명] 5개국어 → 이름표, 자막. `zh-TW`/`zh-tw` 표기는 변환기가 통일 |
| `origin`, `src`, `edit` | 출처와 글 처리 기록 → 검수용 |

```json
{ "event": "<사건 id>", "pack": "ocean", "kind": "storm", "seed": 3, "dur": 13, "params": { "ships": 3 } }
```

## 5. 1단계 전에 정할 것

| 결정 | 추천과 대가 |
|---|---|
| 기준 렌더러 | **WebGL2 + three r188.** 전투·유적 엔진이 WebGL용이라 옮길 양이 가장 적다. WebGPU 울트라는 모든 팩이 준비된 뒤 켠다 |
| 보류 중인 새 지도 | **2단계 전에 최신 `main`과 합치기.** 이슬람·몽골 브랜치가 `war-cine` 파일을 옛 판으로 갖고 있어 늦을수록 충돌이 커진다 |

**2단계 battle 팩 검토 목록에 더한 것:** 대항해시대 지도 1장면(1453 콘스탄티노폴리스)의 오스만 포격과 무너지는 성벽. 이미 `assets/siege-1453/`이 이동 → 포격 → 함락 세 단계를 진행률로 그리고 있으므로 새로 얹지 않고 풀 연출의 그림(`siege-full.js`, three r170 사본을 품은 약 600KB)만 battle + ruins 로 바꾼다. 연결 예정 줄은 `fx_bindings.json`의 `planned` 칸에 있고 코어는 이 칸을 읽지 않는다.

확인하지 못한 것: 팩을 겹쳤을 때 실제 휴대폰의 속도·발열, r170·r180 작품을 r188로 옮길 때의 색 차이. 1단계 시제품에서 잰다.

## 6. 1단계 결과 (2027-01-01)

| 파일 | 하는 일 |
|---|---|
| `assets/usan-world/core.js` | 팩 등록·내려받기, WebGPU 감지 → WebGL2, 공용 무대(`surface: 'root'`), 음성 시계, `fx_bindings` 읽기, `qa()` |
| `assets/usan-world/vendor/three-r188/` | three.js r188 한 벌. WebGL용과 WebGPU용이 `three-core.js`를 나눠 쓴다. 만드는 법은 아래 |
| `assets/usan-world/packs/ocean.js`, `packs/ocean/` | 바다 팩. 예전 두 엔진이 들어 있고 전역 이름 `USN_OCEAN`은 없다 |
| `assets/usan-world/packs/_template.js` | 새 팩의 본보기 |
| `assets/usan-world/stages/map.js`, `film.js` | 지도와 영상에 팩을 얹는 연결부. 편 이름·장면 번호가 없다 |
| `assets/usan-world/fx_bindings.json` | 사건 ↔ 연출 표 초안. 두 작품의 5건이 실제로 쓰이고, 나머지 팩 6종(`battle` `alpine` `ruins` `space` `human` `tech`)의 종류와 출발 자산이 적혀 있다 |
| `scripts/three_census.py` | three.js 사본 세기. 지금 코어 1벌 + 파일 안 사본 21개(r170 11, r180 4, r188 6) |

설계와 다르게 한 것과 남긴 것:

- 폴더 이름은 요청에 따라 `assets/world/`가 아니라 `assets/usan-world/`이다.
- **바다 팩은 부르는 법만 하나이고 그리는 방법은 두 가지다.** 지도용은 three 없이, 영상용은 three r188로 그린다. 하나로 줄이면 그림이 달라지므로 전후 차이 0을 먼저 지켰다. 팩이 자기 캔버스를 갖는 `surface: 'own'`도 이 때문에 둔 예외이며, 새 팩은 `root`로 만든다.
- 지도용 물보라·항적은 아직 흐른 시간을 쌓아 셈한다(되감으면 모양이 조금 다르다). 고치면 그림이 달라지므로 남겼다.
- FPV 경로는 배의 움직임으로 셈하므로 아직 바다 팩 안에 있다. 코어는 `cam: 'fpv'`를 전달만 한다.
- 화질 저장 이름 2개(`usannote_gfx_v1`, `usannote_siege_quality_v1`)는 합치지 않았다. 합치면 지금 쓰는 사람의 설정이 바뀐다.
- WebGPU는 팩이 `webgpu: true`일 때만 쓴다. 바다 팩은 전부터 두 쪽을 모두 써 왔으므로 켜 두었다.
- `event_schema_v1`의 사건 `id`가 아직 정해지지 않아 `event` 칸에는 임시 번호를 적었다.

three r188 다시 만들기: `npm i three@0.188.0 esbuild` 뒤 `export * from 'three'`(three.js)와 `export * from 'three/webgpu'` + `export { bloom } from 'three/addons/tsl/display/BloomNode.js'`(three-webgpu.js)를 `esbuild --bundle --splitting --format=esm --minify --target=es2022 --chunk-names=three-core`로 묶는다.

## 7. 프리셋과 카메라 모드 (2027-01-02, 시범: 해저 2만 리)

| 파일 | 하는 일 |
|---|---|
| `assets/usan-world/presets/<id>.json` | 분야별 기본값 6종: `warfare` `civilization` `economy` `cosmos` `literature` `expedition`. 쓸 수 있는 카메라와 한도, 부를 팩(`planned`는 아직 없는 팩), 지킬 규격. 작품 이름과 색은 적지 않는다 |
| `assets/usan-world/camera.js` | 카메라 모드 6종의 셈. 그래픽 라이브러리에 기대지 않고, 같은 시각이면 같은 구도다 |
| `assets/usan-world/stages/story.js` | 이야기 작품에 Story FPV, 밤의 서재, 15초 루프를 얹는 연결부. 작품 이름이 없다 |
| `specials/nautilus/story.js`, `story-path.json` | 작품 쪽: 책과 수면, 길, 밤의 자리 |
| `scripts/test_camera.js` | `node scripts/test_camera.js`. 프리셋 모양, 모드 분리, 길의 한도(몇 초) |

| 모드 | 기기 | 움직임 | 한도 |
|---|---|---|---|
| `documentary` | 화면 | 작품이 정한 자동 카메라 | 사용자 배율 0.45~2.5 |
| `fpv` | 화면 | 정해 둔 길 | 회전 16도/초, 기울기 3도, 화각 1~1.5배 |
| `explore` | 화면 | 사람이 끌고 벌림 | 내려다보는 각 4~80도, 놓으면 바로 멎음 |
| `literary-atlas` | 화면 | 지도 위 장소를 차례로 | 회전 6도/초, 기울기 0 |
| `night-library` | 화면 | 닫힌 고리를 느리게 | 0.1~0.6m/초, 밝기 25~40%, 15~60분, 섬광·급음량 0 |
| `webxr` | 머리에 쓰는 기기 | 사람의 머리만 | 스스로 움직임 0. 순간 이동 2m, 30~45도씩 돌기 |

- **`fpv`와 `webxr`는 서로 바꿔 쓸 수 없다.** 기기가 다르면 `make()`가 오류를 던지고, `webxr`에 길·기울임·화각을 주어도 오류다. 프리셋은 한도를 좁힐 수만 있다.
- 기본은 늘 `documentary`이다. 켜기 전에는 `USAN_STORY.view()`가 `null`이라 그림이 달라지지 않는다.
- 작품에 붙이기: 엔진이 한 장 그릴 때마다 `USAN_STORY.view(초)`를 부르고 돌려받은 `cam`(구도), `t`(대신 쓸 시각), `drift`(물결·물고기만 더 흐른 시간), `roll`, `lens`, `veil`을 쓴다. 길 자료의 칸은 `story-path.json` 첫머리에 있다.
- 15초 루프: `?story=loop`(서명 있음), `?story=loop&clean=1`(편집용 원본). `USAN_STORY.loopAt(초)`로 한 장씩 뽑는다. 처음과 끝은 어두운 화면으로 이어진다.
- 아직 어느 작품에도 연결하지 않은 것: `explore`, `literary-atlas`, `webxr`. 셈과 한도만 있다.
