# USAN_ENGINE × USAN_WORLD 공통 기술 레지스트리 · PHASE 0

기준: `main` `c79ce06a`와 원격 `feat/*` 가지 33개, 2027-01-02 10:22 KST. 기계가 읽는 같은 내용은 [`engine-registry.json`](engine-registry.json)에 있다.

> **기술 이름 60개는 초안이다.** 여섯 영역과 번호 범위만 정해져 있고 이름 목록은 저장소와 가지에서 찾지 못했다. 번호는 그대로 두고 이름만 바꿀 수 있다.

## 1. 요약

| 상태 | 수 | 뜻 |
|---|--:|---|
| `PLANNED` | 2 | 어느 가지에도 동작하는 소스가 없다 |
| `PROTOTYPE` | 15 | 가지에만 있거나, main 에 있어도 기술의 일부만 되거나 공개 작품이 쓰지 않는다 |
| `IMPLEMENTED` | 35 | main 에 있고 공개 작품이 쓴다. 이 기술만 따로 재는 검사는 없다 |
| `VERIFIED` | 3 | IMPLEMENTED + 이 기술을 직접 잰 검사나 수치가 있다 |
| `PRODUCTION` | 5 | VERIFIED + 공개 작품 여러 편이 함께 쓰고 scripts/usan_qa.py 에 확정 규격이 있다 |

| 영역 | PLANNED | PROTOTYPE | IMPLEMENTED | VERIFIED | PRODUCTION |
|---|--:|--:|--:|--:|--:|
| A. 조명/렌더링 | 0 | 2 | 8 | 0 | 0 |
| B. 자연/기후 | 0 | 0 | 10 | 0 | 0 |
| C. 생명체/인물 | 0 | 5 | 4 | 1 | 0 |
| D. 물리/상호작용 | 1 | 3 | 5 | 1 | 0 |
| E. 살아 있는 세계 | 1 | 2 | 3 | 0 | 4 |
| F. 시네마틱/최적화 | 0 | 3 | 5 | 1 | 1 |

- **중복이 가장 큰 문제다.** 46개 기술은 같은 일을 하는 코드가 따로 있고, 6개는 같은 파일이 여러 곳에 복사돼 있다.
- **다섯 등급 프리셋은 아직 없다.** 지금은 `auto · ultra · std · eco`(일부만 `high`)이고 저장 이름이 4개다. `CINEMATIC`에 해당하는 등급은 없다.
- 가지에만 있는 코드는 완성도와 관계없이 `PROTOTYPE`까지만 준다.

## 2. 한눈에 보기

프리셋: ● 지원 · △ 기기나 속도에 따라 자동으로만 · 끔 그 등급에서는 켜지 않음 · – 없음 · `·` 화질과 관계없음. 이름 대응은 ULTRA=`ultra`, HIGH=`high`, BALANCED=`std`, MOBILE=`eco`로 보았다. 프리셋 칸은 대표 구현 하나의 값이다.

### A. 조명/렌더링

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 01 | PBR 재질 파이프라인 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 60 | P1 | 1 |
| 02 | HDR 톤매핑 · 컬러 그레이딩 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 01 | P1 | 1 |
| 03 | 실시간 그림자 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 01 | P2 | 2 |
| 04 | SSAO · 접촉 그림자 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 03 | P1 | 1 |
| 05 | 블룸 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 02 | P1 | 1 |
| 06 | 볼류메트릭 안개 · 빛줄기 | `PROTOTYPE` | – | ● | – | 끔 | 끔 | 04 · 05 | P1 | 1 |
| 07 | 환경광(IBL) | `IMPLEMENTED` | – | ● | – | ● | 끔 | 12 | P2 | 2 |
| 08 | 평면 반사 · SSR | `IMPLEMENTED` | – | ● | – | ● | 끔 | 07 · 11 | P3 | 3 |
| 09 | 안티에일리어싱 | `IMPLEMENTED` | – | ● | ● | ● | ● | 56 | P2 | 3 |
| 10 | 전역 조명(GI) · 라이트 베이크 | `PROTOTYPE` | – | – | – | – | – | 03 · 07 | P3 | 3 |

### B. 자연/기후

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 11 | 바다 파도 · 수면 | `IMPLEMENTED` | – | ● | △ | △ | △ | 08 · 12 | P1 | 2 |
| 12 | 하늘 · 대기 산란 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 없음 | P1 | 2 |
| 13 | 볼류메트릭 구름 | `IMPLEMENTED` | – | ● | △ | ● | ● | 12 | P2 | 2 |
| 14 | 비 · 번개 · 폭풍 | `IMPLEMENTED` | – | ● | △ | △ | △ | 11 · 12 | P2 | 2 |
| 15 | 눈 · 눈보라 · 적설 | `IMPLEMENTED` | – | ● | △ | ● | ● | 12 · 16 | P2 | 2 |
| 16 | 실측 지형 · 고도 음영 | `IMPLEMENTED` | – | ● | △ | ● | ● | 없음 | P2 | 2 |
| 17 | 초목 · 풀 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 01 · 28 | P2 | 2 |
| 18 | 불 · 연기 · 먼지 입자 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 없음 | P2 | 2 |
| 19 | 물가 · 젖은 땅 · 강 | `IMPLEMENTED` | – | ● | – | 끔 | 끔 | 08 · 11 | P2 | 2 |
| 20 | 별 · 은하수 · 우주 | `IMPLEMENTED` | – | – | – | – | – | 12 | P3 | 3 |

### C. 생명체/인물

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 21 | 절차적 인체 생성기 | `PROTOTYPE` | △ | – | ● | – | ● | 01 · 28 | P1 | 1 |
| 22 | 얼굴 · 표정 | `PROTOTYPE` | △ | – | ● | – | ● | 21 | P2 | 2 |
| 23 | 손 · 파지 | `PROTOTYPE` | △ | – | ● | – | ● | 21 | P2 | 1 |
| 24 | 복식 · 갑옷 · 낡음 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 01 · 21 | P2 | 2 |
| 25 | 보행 · 발 IK | `VERIFIED` | · | · | · | · | · | 16 | P1 | 1 |
| 26 | 말 · 기병 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 25 | P2 | 2 |
| 27 | 동물 · 새 · 바다 생물 | `IMPLEMENTED` | – | ● | △ | △ | △ | 25 | P3 | 3 |
| 28 | 대규모 군중 · 인스턴싱 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 25 · 57 | P1 | 2 |
| 29 | 행동 상태 기계 | `PROTOTYPE` | · | · | · | · | · | 21 · 25 | P2 | 2 |
| 30 | 머리카락 · 털 | `PROTOTYPE` | – | – | ● | – | ● | 01 · 21 | P3 | 3 |

### D. 물리/상호작용

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 31 | 부력 · 배의 흔들림 | `IMPLEMENTED` | – | ● | △ | △ | △ | 11 | P2 | 2 |
| 32 | 천(깃발 · 돛 · 망토) | `PROTOTYPE` | – | – | – | – | – | 없음 | P1 | 1 |
| 33 | 파괴 · 붕괴 · 파편 | `PROTOTYPE` | – | – | – | – | – | 18 | P2 | 2 |
| 34 | 범용 강체 · 충돌 물리 | `PLANNED` | · | · | · | · | · | 56 | P3 | 3 |
| 35 | 군집 조향 · 회피 | `PROTOTYPE` | – | – | – | – | – | 28 | P2 | 2 |
| 36 | 발자국 · 궤도 자국 · 탄흔 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 37 | P2 | 2 |
| 37 | 접지 · 떨림 방지 | `VERIFIED` | · | · | · | · | · | 16 · 25 | P1 | 1 |
| 38 | 탄도 · 폭발 · 포격 | `IMPLEMENTED` | – | ● | – | 끔 | 끔 | 18 | P2 | 2 |
| 39 | 클릭 · 3D 피킹 | `IMPLEMENTED` | · | · | · | · | · | 없음 | P3 | 3 |
| 40 | 항적 · 물보라 · 유체 | `IMPLEMENTED` | – | ● | △ | △ | △ | 11 · 31 | P2 | 2 |

### E. 살아 있는 세계

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 41 | 단일 시계 · 음성 동기 | `PRODUCTION` | · | · | · | · | · | 없음 | P1 | 1 |
| 42 | 낮밤 · 시간 흐름 | `PROTOTYPE` | – | – | – | – | – | 12 | P1 | 2 |
| 43 | 날씨 상태 · 전환 | `PROTOTYPE` | – | – | – | – | – | 12 · 14 · 15 · 42 | P1 | 2 |
| 44 | 역사 영토 · 시대 변화 | `PRODUCTION` | – | ● | ● | ● | ● | 09 | P3 | 3 |
| 45 | 도시 건설 타임랩스 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 46 | P2 | 2 |
| 46 | 유적 · 랜드마크 생성 | `PRODUCTION` | – | – | ● | ● | ● | 01 · 57 | P1 | 1 |
| 47 | 전투 · 공성 · 해전 연출 | `IMPLEMENTED` | – | ● | – | ● | 끔 | 18 · 28 · 38 | P1 | 2 |
| 48 | 지도 위 이동 경로 · 부대 | `PRODUCTION` | – | ● | ● | ● | ● | 37 · 44 | P2 | 2 |
| 49 | 환경음 · 덕킹 믹서 | `IMPLEMENTED` | · | · | · | · | · | 41 | P1 | 1 |
| 50 | 상주 NPC · 지속 월드 | `PLANNED` | · | · | · | · | · | 29 · 35 · 42 · 43 | P3 | 3 |

### F. 시네마틱/최적화

| 번호 | 기술 | 상태 | CINE | ULTRA | HIGH | BAL | MOB | 의존 | 우선순위 | PHASE |
|---|---|---|:-:|:-:|:-:|:-:|:-:|---|:-:|:-:|
| 51 | 카메라 모드 · 한도 | `VERIFIED` | · | · | · | · | · | 없음 | P2 | 2 |
| 52 | FPV · 비행 경로 | `IMPLEMENTED` | · | · | · | · | · | 51 | P2 | 2 |
| 53 | 렌즈 효과(DoF · 모션 블러) | `PROTOTYPE` | – | – | – | – | – | 02 · 09 | P2 | 3 |
| 54 | WebXR | `PROTOTYPE` | – | – | – | – | – | 51 · 57 | P3 | 3 |
| 55 | 컷신 대본 · 사건 연결 | `IMPLEMENTED` | · | · | · | · | · | 41 | P1 | 1 |
| 56 | 품질 프리셋 · 자동 조절 | `IMPLEMENTED` | – | ● | ● | ● | ● | 없음 | P0 | 1 |
| 57 | LOD · 컬링 | `IMPLEMENTED` | – | – | ● | ● | ● | 56 | P2 | 2 |
| 58 | 에셋 압축 · 스트리밍 | `PROTOTYPE` | – | – | – | – | – | 57 | P1 | 3 |
| 59 | 촬영 · MP4 저장 | `PRODUCTION` | · | · | · | · | · | 41 | P3 | 3 |
| 60 | WebGPU 백엔드 · 폴백 | `IMPLEMENTED` | – | – | – | – | – | 없음 | P1 | 1 |

우선순위: `P0` 다른 일을 막고 있음 · `P1` 먼저 · `P2` 다음 · `P3` 나중

## 3. 기술별 근거

줄 번호는 1장의 `main` 커밋과 6장의 가지 커밋에서 확인한 것이다. 가지의 파일은 `git show <커밋>:<경로>`로 연다.

### A. 조명/렌더링

#### 01 PBR 재질 파이프라인 · `IMPLEMENTED`

- **main**: [`assets/war-engine/src/mats.js:2`](../assets/war-engine/src/mats.js#L2), [`assets/cine/epic-kit.js:62`](../assets/cine/epic-kit.js#L62), [`assets/alexander-fx/alexander-cine.js:22`](../assets/alexander-fx/alexander-cine.js#L22) (재질 번호 셰이더)
- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/kit.js:34` (재질 하나 + 결 아틀라스), `feat/monuments-aaa` `assets/monuments/aaa/usn-aaa-core.js:430` (캔버스 재질)
- **쓰는 곳**: ww2-3d, 지도 컷신(성경 · 4대 문명 · 십자군 · 알렉산드로스)
- **중복**: 병렬 구현 5곳. war-engine(TSL) · epic-kit · alexander-cine · characters-aaa · monuments-aaa 가 재질 함수를 따로 가진다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 젖음·낡음 값의 이름과 범위가 엔진마다 다르다.
- **다음**: 재질 입력(결, 젖음, 낡음, 흙)을 한 표로 정하고 WebGL2 · WebGPU 두 벌로만 줄인다

#### 02 HDR 톤매핑 · 컬러 그레이딩 · `IMPLEMENTED`

- **main**: [`assets/cine/war-cine.js:117`](../assets/cine/war-cine.js#L117) (ACES 근사식), [`assets/war-engine/src/engine.js:2`](../assets/war-engine/src/engine.js#L2) (Neutral), [`assets/alexander-fx/alexander-cine.js:74`](../assets/alexander-fx/alexander-cine.js#L74) (필름 곡선 + 명암별 색), [`specials/stardust/engine.js:342`](../specials/stardust/engine.js#L342)
- **가지**: `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/kit.js:11`
- **쓰는 곳**: 공개 3D 작품 대부분
- **중복**: 병렬 구현 5곳. 곡선이 ACES 근사 · Neutral · 필름 · three 내장으로 갈려 같은 장면도 밝기가 다르다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 3D 화면에서 LUT 파일을 읽는 색 보정은 없다(feat/vlog-factory 의 LUT 는 영상 편집 도구용).
- **다음**: 공용 후처리 묶음(02 · 04 · 05 · 06 · 09 · 53)의 첫 조각으로 곡선 하나를 고른다

#### 03 실시간 그림자 · `IMPLEMENTED`

- **main**: [`assets/cine/war-cine.js:109`](../assets/cine/war-cine.js#L109), [`assets/war-engine/src/engine.js:25`](../assets/war-engine/src/engine.js#L25) (2048 · lite 1024), [`assets/alexander-fx/alexander-cine.js:69`](../assets/alexander-fx/alexander-cine.js#L69)
- **가지**: `feat/mongol-steppe-aaa` `mongol-steppe/src/stage.js:14` (3072 · 2048 · 1024)
- **쓰는 곳**: ww2-3d, 지도 컷신, 명작관 · 스페셜 일부
- **중복**: 병렬 구현 4곳. 해 하나에 그림자 지도 한 장인 구조는 같고 값만 다르다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 단계 분할 그림자(CSM)를 부르는 코드는 없다. 넓은 장면은 그림자 상자를 옮겨 쓴다.
- **다음**: 등급별 크기 표를 56과 묶고, 넓은 전장에 CSM 을 시험한다

#### 04 SSAO · 접촉 그림자 · `IMPLEMENTED`

- **main**: [`assets/alexander-fx/alexander-cine.js:68`](../assets/alexander-fx/alexander-cine.js#L68) (깊이에서 법선을 되살려 셈함), [`specials/20000-leagues-3d.html:3951`](../specials/20000-leagues-3d.html#L3951) (스페셜 4편이 같은 후처리를 파일마다 품음)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/aaa.js:1` (SSAO + 해 쪽 접촉 그림자), `feat/normandy-characters-merge-v2` `assets/war-engine/landing/aaa.js:1` (위의 사본), `feat/big4-cinema-upgrade` `assets/cine/light-air.js:16` (성경 · 4대 문명 · 알렉산드로스 · 실크로드용)
- **쓰는 곳**: alexander-map, 20000-leagues · chibi-battle · divine-comedy · journey-to-the-west
- **중복**: 병렬 구현 4곳. main 2벌(스페셜 쪽은 4개 파일에 복사) + 가지 2벌
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: main 의 2차 대전 · 성경 · 4대 문명 컷신에는 아직 없다.
- **다음**: light-air.js 와 aaa.js 가운데 하나로 모으기 전에는 두 가지를 잇달아 병합하지 않는다

#### 05 블룸 · `IMPLEMENTED`

- **main**: [`assets/cine/war-cine.js:119`](../assets/cine/war-cine.js#L119), [`assets/war-engine/src/engine.js:4`](../assets/war-engine/src/engine.js#L4), [`assets/alexander-fx/alexander-cine.js:81`](../assets/alexander-fx/alexander-cine.js#L81), [`specials/20000-leagues-3d.html:3951`](../specials/20000-leagues-3d.html#L3951)
- **가지**: `feat/mongol-steppe-aaa` `mongol-steppe/src/post.js:18`
- **쓰는 곳**: ww2-3d, 지도 컷신, 스페셜, 명작관 일부
- **중복**: 병렬 구현 5곳. 5단 밉 방식이 네 번 다시 쓰였고 war-engine 만 three 내장을 쓴다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: NaN 화소 방지는 V02 규격이 대항해시대 지도 7장면에서만 본다.
- **다음**: 공용 후처리 묶음으로 옮기고 NaN 방지를 기본값으로 넣는다

#### 06 볼류메트릭 안개 · 빛줄기 · `PROTOTYPE`

- **main**: [`assets/war-engine/src/fx.js:43`](../assets/war-engine/src/fx.js#L43) (main 에는 원뿔 모형으로 흉내 낸 빛줄기만 있음)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/aaa.js:1` (반 크기에서 SSAO 와 함께 셈함), `feat/big4-cinema-upgrade` `assets/cine/light-air.js:16` (화면 공간 빛줄기 + 낮은 안개), `feat/mongol-steppe-aaa` `mongol-steppe/src/post.js:10` (화면 공간 빛줄기)
- **쓰는 곳**: 공개 작품 없음(가지에만)
- **중복**: 병렬 구현 3곳. 가지 셋이 서로 다른 방식으로 만들었다
- **프리셋**: 울트라에서만 내려받음. 작은 기기는 울트라 안에서 lite 로 자동 전환
- **한계**: main 에 있는 것은 부피 계산이 아니라 원뿔 모형과 높이 안개다.
- **다음**: aaa.js 방식(WebGPU)과 light-air.js 방식(WebGL2)을 등급으로 나눠 한 이름으로 부른다

#### 07 환경광(IBL) · `IMPLEMENTED`

- **main**: [`assets/cine/war-cine.js:112`](../assets/cine/war-cine.js#L112), [`assets/war-engine/src/sky.js:17`](../assets/war-engine/src/sky.js#L17), [`assets/usan-world/packs/ocean/film.js:7`](../assets/usan-world/packs/ocean/film.js#L7)
- **가지**: `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/field.js:15`
- **쓰는 곳**: ww2-3d, discovery-3d, 지도 컷신
- **중복**: 병렬 구현 4곳. 하늘 셰이더를 PMREM 으로 굽는 같은 순서를 각자 적었다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 하늘이 바뀌어도 환경광을 다시 굽지 않는다(장면을 열 때 한 번).
- **다음**: 12의 공용 하늘이 생기면 환경광도 거기서 받는다

#### 08 평면 반사 · SSR · `IMPLEMENTED`

- **main**: [`assets/cine/epic-kit.js:110`](../assets/cine/epic-kit.js#L110) (물거울 카메라), [`assets/war-engine/src/sea.js:27`](../assets/war-engine/src/sea.js#L27) (바다 거울상)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/ground.js:18` (젖은 모래에 비침)
- **쓰는 곳**: 성경 · 4대 문명 컷신, ww2-3d
- **중복**: 병렬 구현 2곳. 거울 카메라 방식 두 벌
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 평면 반사만 있다. 화면 공간 반사(SSR)는 어느 가지에도 없다.
- **다음**: 거울 카메라를 공용으로 묶고, SSR 은 WebGPU 울트라에서만 시험한다

#### 09 안티에일리어싱 · `IMPLEMENTED`

- **main**: [`assets/discovery-3d-embed/usannote-gfx-v2.js:11`](../assets/discovery-3d-embed/usannote-gfx-v2.js#L11) (지구본 2 · 2 · 4 · 4), [`assets/discovery-3d-embed/globe.js:501`](../assets/discovery-3d-embed/globe.js#L501), [`assets/cine/war-cine.js:114`](../assets/cine/war-cine.js#L114)
- **쓰는 곳**: 지도 전편, 컷신
- **중복**: 없음. 모두 MSAA 이고 값만 다르다
- **프리셋**: ultra · high · normal(std) · eco 네 단계가 모두 있는 유일한 묶음
- **한계**: MSAA 뿐이다. TAA · FXAA · SMAA · 업스케일은 어느 가지에도 없다.
- **다음**: 움직임 벡터를 뽑아 TAA 와 낮은 해상도 확대를 함께 시험한다

#### 10 전역 조명(GI) · 라이트 베이크 · `PROTOTYPE`

- **main**: [`museum/silkroad/stage.js:49`](../museum/silkroad/stage.js#L49) (구운 그늘), [`assets/alpine-engine/alpine-engine.js:275`](../assets/alpine-engine/alpine-engine.js#L275) (산 그림자를 미리 구운 자료)
- **가지**: `feat/monuments-aaa` `assets/monuments/aaa/usn-aaa-core.js:388` (3D 격자 AO + 횃불 빛)
- **쓰는 곳**: silkroad-trade-3d · mountaineering-3d (구운 그늘만)
- **중복**: 병렬 구현 3곳. 굽는 도구와 파일 형식이 모두 다르다
- **프리셋**: 등급 구분 없음
- **한계**: 구운 그늘과 해 그림자만 있고 되비친 빛(간접광)은 없다. 그래서 PROTOTYPE 이다.
- **다음**: monuments-aaa 의 3D 격자를 간접광 한 번 튕김까지 넓혀 실내 · 유적에 시험한다

### B. 자연/기후

#### 11 바다 파도 · 수면 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:355`](../assets/usan-world/packs/ocean/map.js#L355) (지도용. three 없이), [`assets/usan-world/packs/ocean/film.js:761`](../assets/usan-world/packs/ocean/film.js#L761) (영상용. three r188), [`assets/war-engine/src/sea.js:8`](../assets/war-engine/src/sea.js#L8), [`assets/alexander-fx/alexander-cine.js:94`](../assets/alexander-fx/alexander-cine.js#L94), [`specials/storm-sea/shaders.js:7`](../specials/storm-sea/shaders.js#L7) (noindex 쇼케이스)
- **가지**: `feat/usan-physics-lite` `assets/physics-lite/buoyancy.js:2`, `feat/literary-assets` `assets/literary-assets/lib/world.js:53`
- **쓰는 곳**: exploration-map · discovery-3d · ww2-3d · alexander-map
- **중복**: 병렬 구현 7곳. 거스트너 파도가 main 에 다섯 벌, 가지에 두 벌 이상(scene-factory 와 fpv-series 는 기존 것을 옮겨 씀)
- **프리셋**: 지도에서는 울트라에서만 열림. 안쪽 TIERS 네 단계는 속도에 따라 자동
- **한계**: 주파수 영역(FFT) 바다는 없다. 지도용 물보라는 되감으면 모양이 조금 다르다(설계서에 적힌 한계).
- **다음**: ocean 팩의 파도 식 하나를 공용 함수로 뽑아 war-engine · alexander-cine 이 읽게 한다

#### 12 하늘 · 대기 산란 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:319`](../assets/usan-world/packs/ocean/map.js#L319) (새벽 · 낮 · 노을 · 밤), [`assets/alpine-engine/alpine-shaders.js:49`](../assets/alpine-engine/alpine-shaders.js#L49), [`assets/cine/war-cine.js:19`](../assets/cine/war-cine.js#L19), [`assets/war-engine/src/sky.js:4`](../assets/war-engine/src/sky.js#L4), [`assets/discovery-3d-embed/usannote-gfx-v2.js:2`](../assets/discovery-3d-embed/usannote-gfx-v2.js#L2) (지구 대기)
- **쓰는 곳**: exploration-map · mountaineering-3d · ww2-3d · 지도 전편
- **중복**: 병렬 구현 5곳. 하늘 식이 다섯 벌이고 해의 방향을 주는 방식도 다르다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 물리 기반 산란표(LUT)는 없고 모두 근사식이나 그림이다.
- **다음**: 해 · 달 · 구름 · 안개를 한 값으로 묶는 환경 자료형을 먼저 정한다(설계서 1장의 조명·하늘 모듈)

#### 13 볼류메트릭 구름 · `IMPLEMENTED`

- **main**: [`assets/alpine-engine/alpine-shaders.js:310`](../assets/alpine-engine/alpine-shaders.js#L310) (광선 행진 10 · 14 · 20걸음), [`museum/earth-time-machine-3d.html:4771`](../museum/earth-time-machine-3d.html#L4771) (지구 구름. 최대 48걸음), [`specials/stardust/engine.js:215`](../specials/stardust/engine.js#L215) (성간 가스)
- **쓰는 곳**: mountaineering-3d · earth-time-machine-3d · stardust-3d
- **중복**: 병렬 구현 3곳. 구름 바다 · 지구 구름 · 가스가 각각 전용 셰이더다
- **프리셋**: ultra → 0, std → 1, eco → 3, 느리면 자동으로 2까지
- **한계**: 지상에서 올려다보는 뭉게구름은 없다. 다른 작품의 구름은 그림이나 잡음 무늬다.
- **다음**: 구름 바다 셰이더를 12의 환경 자료형에 맞춰 떼어 낸다

#### 14 비 · 번개 · 폭풍 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:376`](../assets/usan-world/packs/ocean/map.js#L376) (빛 과민 보호 간격 포함), [`assets/usan-world/packs/ocean/map.js:297`](../assets/usan-world/packs/ocean/map.js#L297), [`specials/storm-sea/shaders.js:372`](../specials/storm-sea/shaders.js#L372)
- **가지**: `feat/scene-factory` `tools/scene-factory/engine/src/engine.js:39`
- **쓰는 곳**: exploration-map · discovery-3d
- **중복**: 사본 2곳. storm-sea 에서 갈라져 나온 것이 ocean 팩이다
- **프리셋**: 지도에서는 울트라에서만 열림. 안쪽 TIERS 네 단계는 속도에 따라 자동
- **한계**: 육지 장면의 비는 가지(scene-factory)에만 있다.
- **다음**: ocean 팩의 번개를 팩 밖 공용 효과로 옮긴다

#### 15 눈 · 눈보라 · 적설 · `IMPLEMENTED`

- **main**: [`assets/alpine-engine/alpine-shaders.js:1`](../assets/alpine-engine/alpine-shaders.js#L1), [`assets/alpine-engine/alpine-shaders.js:217`](../assets/alpine-engine/alpine-shaders.js#L217) (비탈에 따른 적설), [`assets/war-engine/src/fx.js:40`](../assets/war-engine/src/fx.js#L40) (스탈린그라드)
- **쓰는 곳**: mountaineering-3d · ww2-3d
- **중복**: 병렬 구현 2곳. 눈가루 입자가 두 벌
- **프리셋**: ultra → 0, std → 1, eco → 3, 느리면 자동으로 2까지
- **한계**: 적설은 비탈과 설선으로 정한다. 눈이 쌓이거나 녹는 것을 셈하는 코드는 없다.
- **다음**: alpine 팩으로 옮길 때 눈 깊이를 시간 값으로 받게 한다

#### 16 실측 지형 · 고도 음영 · `IMPLEMENTED`

- **main**: [`assets/alpine-engine/alpine-engine.js:275`](../assets/alpine-engine/alpine-engine.js#L275) (에베레스트 · K2 · 안나푸르나 · 몽블랑), [`assets/alpine-engine/tools/bake_terrain.py:3`](../assets/alpine-engine/tools/bake_terrain.py#L3) (굽는 도구), [`assets/discovery-3d-embed/usannote-gfx-v2.js:2`](../assets/discovery-3d-embed/usannote-gfx-v2.js#L2) (지구본 음영)
- **가지**: `feat/map-animated-units` `assets/map-units/surface.js:2` (실측이 아닌 저해상 기복)
- **쓰는 곳**: mountaineering-3d, 지도 전편(음영만)
- **중복**: 병렬 구현 2곳. 산은 높이맵, 지구본은 법선 음영이라 서로 쓰지 못한다
- **프리셋**: ultra → 0, std → 1, eco → 3, 느리면 자동으로 2까지
- **한계**: 지구본 지도는 땅을 높이로 밀어 올리지 않는다(docs/USAN_STEADY.md 5장).
- **다음**: 높이 조회 함수(height · slope)의 이름을 하나로 정해 접지(37)와 이동(48)이 같이 쓰게 한다

#### 17 초목 · 풀 · `IMPLEMENTED`

- **main**: [`assets/cine/epic-kit.js:164`](../assets/cine/epic-kit.js#L164) (올리브 · 아카시아 · 백향목), [`assets/cine/epic-kit.js:158`](../assets/cine/epic-kit.js#L158)
- **가지**: `feat/mongol-steppe-aaa` `mongol-steppe/src/field.js:1` (바람을 받는 풀), `feat/monuments-aaa` `assets/monuments/aaa/usn-aaa-core.js:231`
- **쓰는 곳**: 성경 · 4대 문명 컷신
- **중복**: 병렬 구현 3곳. 나무 두 벌, 풀 한 벌
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 바람에 흔들리는 넓은 풀밭은 가지에만 있다.
- **다음**: 풀밭(field.js)을 공용 바람 값과 함께 main 모듈로 뽑는다

#### 18 불 · 연기 · 먼지 입자 · `IMPLEMENTED`

- **main**: [`assets/usan-world/trail.js:32`](../assets/usan-world/trail.js#L32) (영상 9편과 2차 대전 지도), [`assets/war-engine/src/fx.js:8`](../assets/war-engine/src/fx.js#L8) (연기 · 불 · 물기둥), [`assets/cine/war-cine.js:77`](../assets/cine/war-cine.js#L77), [`assets/alexander-fx/alexander-cine.js:89`](../assets/alexander-fx/alexander-cine.js#L89)
- **가지**: `feat/three-kingdoms-aaa-lighting` `assets/three-kingdoms-heroes/src/field.js:1`
- **쓰는 곳**: 3D 영상 9편 · ww2-map · 지도 컷신
- **중복**: 병렬 구현 4곳. 화면 평면용 trail.js 와 3D 무대용 세 벌
- **프리셋**: 알갱이 울트라 26 · 표준 10 · 절전 0. 접지 그림자는 모든 등급
- **한계**: trail.js 와 war-engine 의 입자는 시각으로 정해져 되감아도 같다. ocean 팩의 물보라는 흐른 시간을 쌓아 셈한다.
- **다음**: 3D 무대용 입자를 war-engine 것으로 모은다

#### 19 물가 · 젖은 땅 · 강 · `IMPLEMENTED`

- **main**: [`assets/war-engine/src/ground.js:9`](../assets/war-engine/src/ground.js#L9) (젖은 땅), [`assets/alexander-fx/alexander-cine.js:97`](../assets/alexander-fx/alexander-cine.js#L97) (성벽에 부딪는 흰 물결), [`assets/usannote-3d/film-sea.js:12`](../assets/usannote-3d/film-sea.js#L12) (배가 육지를 비켜 감)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/ground.js:11` (물러간 파도의 물막 · 고인 물)
- **쓰는 곳**: ww2-3d · alexander-map · 3D 영상 9편
- **중복**: 병렬 구현 2곳. 물가 거품 식이 두 벌
- **프리셋**: 울트라에서만 내려받음. 작은 기기는 울트라 안에서 lite 로 자동 전환
- **한계**: 물막과 거울상이 있는 젖은 모래는 normandy-aaa 가지에만 있다.
- **다음**: normandy-aaa 병합으로 main 에 들어온다. 그 뒤 ocean 팩과 거품 식을 합친다

#### 20 별 · 은하수 · 우주 · `IMPLEMENTED`

- **main**: [`specials/stardust/engine.js:168`](../specials/stardust/engine.js#L168), [`assets/usan-world/packs/ocean/map.js:7`](../assets/usan-world/packs/ocean/map.js#L7) (밤바다), [`museum/cosmic-zoom.html:4449`](../museum/cosmic-zoom.html#L4449)
- **가지**: `feat/normandy-characters-merge-v2` `assets/war-engine/landing/globe.js:159`
- **쓰는 곳**: stardust-3d · cosmic-zoom · exploration-map
- **중복**: 병렬 구현 3곳. 작품마다 별 그리기가 다르다
- **프리셋**: 등급 구분 없음
- **한계**: 설계서의 space 팩은 planned 로만 적혀 있다.
- **다음**: 4단계(space 팩)까지 그대로 둔다

### C. 생명체/인물

#### 21 절차적 인체 생성기 · `PROTOTYPE`

- **main**: [`assets/cine/tools/bake-figures.js:3`](../assets/cine/tools/bake-figures.js#L3) (main 은 미리 구운 인물만 씀)
- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/dna.js:1` (씨앗 하나로 한 사람), `feat/characters-aaa` `assets/characters-aaa/src/body.js:7`
- **쓰는 곳**: 공개 작품 없음
- **중복**: 사본 4곳. characters-aaa/src 18개 파일이 가지 4곳(characters-aaa · mongol-steppe-aaa · normandy-characters-merge · 같은 이름 -v2)에 들어 있고 그중 4개 파일은 내용이 갈라졌다
- **프리셋**: 이름이 다르다: studio · desktop · mobile
- **이번에 실행**: node assets/characters-aaa/tools/verify.mjs → 18항목 모두 통과
- **한계**: WebGLRenderer 전용(README). WebGPU 는 v2 가지가 cast.js 로 따로 이었다.
- **다음**: 원본 가지를 먼저 병합하고 나머지 가지는 그 파일을 읽게 바꾼다

#### 22 얼굴 · 표정 · `PROTOTYPE`

- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/head.js:18` (평온 · 집중 · 함성 · 피로), `feat/characters-aaa` `assets/characters-aaa/src/face-paint.js:8`, `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/hero.js:23` (깜빡임 모프 하나)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 병렬 구현 2곳. 코드로 빚는 얼굴과 GLB 모프
- **프리셋**: 이름이 다르다: studio · desktop · mobile
- **한계**: 표정은 만들 때 정해져 실행 중에 바뀌지 않는다. 말하는 입 모양은 없다.
- **다음**: 눈 깜빡임과 시선부터 실행 중 값으로 바꾼다

#### 23 손 · 파지 · `PROTOTYPE`

- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/hand.js:1` (자루 굵기에 맞춰 굽힘), `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/tools/hand.py:8` (굽는 도구)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 병렬 구현 2곳. 실행 중 계산과 미리 굽기
- **프리셋**: 이름이 다르다: studio · desktop · mobile
- **이번에 실행**: 같은 검사에서 손 251개, 자루가 살에 눌리는 깊이 최대 0.45mm
- **한계**: 손가락 표면 전체가 물건을 뚫는 양은 재지 않았다(v2 README).
- **다음**: 21과 함께 병합

#### 24 복식 · 갑옷 · 낡음 · `IMPLEMENTED`

- **main**: [`assets/alexander-fx/alexander-cine.js:165`](../assets/alexander-fx/alexander-cine.js#L165) (비늘 갑옷 · 투구 · 말덮개), [`assets/mongol-fx/mongol-gl.js:3`](../assets/mongol-fx/mongol-gl.js#L3) (기병 재질판)
- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/outfit.js:16` (복식 10종 · 계급), `feat/three-kingdoms-aaa-lighting` `assets/three-kingdoms-heroes/src/sunset.js:1` (낡음과 먼지)
- **쓰는 곳**: alexander-map · mongol-empire-map
- **중복**: 병렬 구현 4곳. 작품 전용 두 벌, 생성기 한 벌, 삼국지 한 벌
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 실행 중에 조절하는 낡음(weather 0~1)은 가지에만 있다.
- **다음**: 새 복식은 characters-aaa 에만 더하고 작품 전용 코드는 늘리지 않는다

#### 25 보행 · 발 IK · `VERIFIED`

- **main**: [`assets/usan-world/motion.js:3`](../assets/usan-world/motion.js#L3) (공용. 프리셋 8종), [`assets/usan-world/motion.js:75`](../assets/usan-world/motion.js#L75)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/men.js:2` (발자국을 먼저 정하는 방식), `feat/characters-aaa` `assets/characters-aaa/src/pose.js:9`
- **쓰는 곳**: 3D 영상 9편 · mountaineering-3d · 지도 컷신
- **중복**: 병렬 구현 3곳. motion.js 외에 men.js(normandy-aaa)와 characters-aaa 의 자세 풀이가 따로 있다
- **이번에 실행**: motion.js 를 직접 불러 잼: 걷기 · 행군 · 구보 · 등반에서 디딘 앞꿈치의 미끄러짐 0.00mm(표본 9,858개, 평지)
- **한계**: 한국사 · 로마 지도와 서유기 · 인류 대이동은 아직 옛 방식이다(docs/USAN_MOTION.md 2장).
- **다음**: characters-aaa 가 motion.js 의 걸음을 쓰게 잇는다

#### 26 말 · 기병 · `IMPLEMENTED`

- **main**: [`assets/usan-world/motion.js:117`](../assets/usan-world/motion.js#L117), [`assets/mongol-fx/mongol-gl.js:34`](../assets/mongol-fx/mongol-gl.js#L34)
- **가지**: `feat/mongol-steppe-aaa` `mongol-steppe/src/horse-rig.js:5` (뼈대 22개), `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/horse.js:27` (털결 · 갈기)
- **쓰는 곳**: mongol-empire-map · alexander-map · 십자군
- **중복**: 병렬 구현 6곳. 말 모형이 main 네 벌(cavalry.bin · alexander-cine · epic-kit · korea-units), 가지 두 벌(mongol-steppe · three-kingdoms)
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **이번에 실행**: node mongol-steppe/tools/verify.mjs → 모두 통과(500기, 발굽 높이 오차 최대 0.23mm). 가지의 코드에 대한 결과다
- **한계**: 가까이 보는 말의 품질은 가지 쪽이 앞서지만 공개 전이다.
- **다음**: 말 모형 한 벌을 골라 cavalry 팩의 기준으로 삼는다

#### 27 동물 · 새 · 바다 생물 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:238`](../assets/usan-world/packs/ocean/map.js#L238) (0~15마리), [`assets/usan-world/motion.js:123`](../assets/usan-world/motion.js#L123), [`museum/silkroad/stage.js:20`](../museum/silkroad/stage.js#L20) (낙타 대상)
- **가지**: `feat/literary-assets` `assets/literary-assets/models/moby-dick.js:1`, `feat/moby-dick-playable` `moby-dick-playable/breach.js:1` (백경이 솟구치는 동작)
- **쓰는 곳**: exploration-map · silkroad-trade-3d · 성경 컷신
- **중복**: 없음. 종류마다 하나씩이다
- **프리셋**: 지도에서는 울트라에서만 열림. 안쪽 TIERS 네 단계는 속도에 따라 자동
- **한계**: 무리의 회피나 떼 짓기 계산은 없고 정해진 길을 움직인다.
- **다음**: 35(boids)와 이어 새 떼 · 물고기 떼를 만든다

#### 28 대규모 군중 · 인스턴싱 · `IMPLEMENTED`

- **main**: [`assets/cine/war-siege.js:141`](../assets/cine/war-siege.js#L141) (병사 840명), [`assets/cine/epic-kit.js:144`](../assets/cine/epic-kit.js#L144), [`assets/usan-world/motion.js:6`](../assets/usan-world/motion.js#L6) (걸음 64장을 텍스처로)
- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/crowd.js:42` (거리 단계 3), `feat/mongol-steppe-aaa` `mongol-steppe/src/far.js:1` (원경 기병 500기)
- **쓰는 곳**: crusades-map · crusades-3d · 성경 · 4대 문명
- **중복**: 병렬 구현 4곳. 걸음 굽기 방식이 motion.js · mongol-gl · far.js 로 갈라져 있다
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: GPU 계산으로 걸러 내는 단계는 없다.
- **다음**: motion.js 의 굽기 형식을 기준으로 far.js 와 crowd.js 를 맞춘다

#### 29 행동 상태 기계 · `PROTOTYPE`

- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/behavior.js:6` (상태 7종), `feat/mongol-steppe-aaa` `mongol-steppe/src/ride.js:2` (말 위의 7종)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 없음. mongol 가지가 같은 상태 이름을 이어 쓴다
- **이번에 실행**: verify.mjs: 위험도 10% → 90% 에서 경계 보행 55 → 0%, 엄폐 · 포복 0 → 73%
- **한계**: 위험도와 전선 거리만 보고 정한다. 목표를 세우거나 길을 찾지는 않는다.
- **다음**: 되감기와 맞도록 시각만으로 상태가 정해지게 바꿀지 먼저 정한다

#### 30 머리카락 · 털 · `PROTOTYPE`

- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/hair.js:7` (머리 8종 · 수염 6종), `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/horse.js:24` (겹친 껍질 방식의 털), `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/springs.js:8` (흔들리는 사슬)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 병렬 구현 2곳
- **프리셋**: high · low 두 단계와 자동 낮춤
- **한계**: main 에는 털 재질 무늬와 덩어리 갈기만 있고 가닥이나 겹친 껍질은 없다.
- **다음**: 근경에서만 켜는 조건으로 21 다음에 붙인다

### D. 물리/상호작용

#### 31 부력 · 배의 흔들림 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:362`](../assets/usan-world/packs/ocean/map.js#L362) (물높이 15곳 + 스프링), [`assets/usan-world/packs/ocean/film.js:1147`](../assets/usan-world/packs/ocean/film.js#L1147) (영상용)
- **가지**: `feat/usan-physics-lite` `assets/physics-lite/buoyancy.js:10` (네 점 부력), `feat/naval-physics-combo` `assets/naval-combo/naval-physics.js:4` (복원력 · 반동)
- **쓰는 곳**: exploration-map · discovery-3d
- **중복**: 병렬 구현 4곳. main 두 벌, 가지 두 벌
- **프리셋**: 지도에서는 울트라에서만 열림. 안쪽 TIERS 네 단계는 속도에 따라 자동
- **이번에 실행**: node assets/physics-lite/test.js · node assets/naval-combo/test.mjs → 모두 통과. 가지의 코드에 대한 결과다
- **한계**: ocean 팩은 흐른 시간을 쌓아 셈해서 되감으면 조금 다르다.
- **다음**: 어느 식을 기준으로 할지 정하고 11과 같은 파도 함수를 쓰게 한다

#### 32 천(깃발 · 돛 · 망토) · `PROTOTYPE`

- **main**: [`assets/usan-world/packs/ocean/tools/bake-galleon.js:7`](../assets/usan-world/packs/ocean/tools/bake-galleon.js#L7) (main 은 꼭짓점을 흔드는 식만 있음)
- **가지**: `feat/usan-physics-lite` `assets/physics-lite/cloth.js:11` (격자 천 + 전역 바람), `feat/mongol-steppe-aaa` `mongol-steppe/src/cloth.js:1` (깃발 14 · 망토 10), `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/v2/src/springs.js:4` (스프링 사슬)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 사본 3곳. cloth.js 가 가지 3곳에 같은 내용으로 들어 있다. 삼국지는 다른 방식
- **프리셋**: 등급 없음. 데모 화면의 ?q=low 만 있음
- **이번에 실행**: test.js: 바람 0~24m/s 에서 고정점 오차 0m
- **한계**: 몸통과 돛대는 캡슐로 밀어낸다(cloth.js). 삼국지의 스프링 사슬은 충돌을 계산하지 않는다(docs/REPORT.md).
- **다음**: physics-lite 를 원본 가지에서 먼저 병합한다

#### 33 파괴 · 붕괴 · 파편 · `PROTOTYPE`

- **main**: [`assets/siege-1453/siege-core.js:26`](../assets/siege-1453/siege-core.js#L26) (main 은 진행률로 바뀌는 그림)
- **가지**: `feat/usan-physics-lite` `assets/physics-lite/debris.js:1` (성벽 · 탑 · 통나무집), `feat/naval-physics-combo` `assets/naval-combo/naval-physics.js:5` (뱃전 난간널), `feat/map-animated-units` `assets/map-units/builds.js:1` (무너짐과 재건)
- **쓰는 곳**: 공개 작품 없음(1453 공성은 그림 전환)
- **중복**: 병렬 구현 3곳. debris.js 사본이 가지 3곳에 있음
- **프리셋**: 등급 없음. 데모 화면의 ?q=low 만 있음
- **이번에 실행**: test.js: 645조각, 공중에 뜬 조각 0
- **한계**: 조각은 0.5m 칸의 윗면 높이로 쌓는다(조각끼리의 충돌 풀이는 아님). 시간을 쌓아 셈하므로 되감으려면 처음부터 다시 돌려야 한다.
- **다음**: 되감기가 되는지부터 확인한 뒤 1453 공성에 시험한다

#### 34 범용 강체 · 충돌 물리 · `PLANNED`

- **위치**: 없음
- **쓰는 곳**: 없음
- **중복**: 없음
- **한계**: Rapier · cannon-es · ammo 등 물리 엔진을 부르는 소스가 어느 가지에도 없다. boids 의 밀어내기와 debris 의 낙하·쌓임은 그 용도만 푸는 전용 식이다.
- **다음**: 외부 엔진이 꼭 필요한 장면이 있는지부터 정한다. 되감기와 같은 시각 같은 그림 원칙(설계서 4장)에 어긋나기 쉽다

#### 35 군집 조향 · 회피 · `PROTOTYPE`

- **main**: [`assets/usan-world/steady.js:6`](../assets/usan-world/steady.js#L6) (main 은 미리 정한 차선)
- **가지**: `feat/usan-physics-lite` `assets/physics-lite/boids.js:16` (대열 · 장애물 회피), `feat/mongol-steppe-aaa` `mongol-steppe/src/troop.js:1`, `feat/map-animated-units` `assets/map-units/surface.js:53` (길찾기)
- **쓰는 곳**: 공개 작품 없음(지도는 차선 방식)
- **중복**: 사본 2곳. boids.js 는 가지 2곳에 같은 내용
- **프리셋**: 등급 없음. 데모 화면의 ?q=low 만 있음
- **이번에 실행**: test.js: 500기 겹침 0, 장애물 통과 0
- **한계**: 3D 내비게이션 메시는 없다. 2D 격자 길찾기만 map-units 에 있다.
- **다음**: 지도는 차선 방식을 유지하고 3D 무대에서만 boids 를 쓴다

#### 36 발자국 · 궤도 자국 · 탄흔 · `IMPLEMENTED`

- **main**: [`assets/usan-world/trail.js:80`](../assets/usan-world/trail.js#L80), [`museum/silkroad/shaders.js:143`](../museum/silkroad/shaders.js#L143), [`assets/cine/epic-mongol.js:41`](../assets/cine/epic-mongol.js#L41)
- **가지**: `feat/normandy-aaa` `assets/war-engine/src/decals.js:1` (발자국 · 구덩이 · 탄피), `feat/three-kingdoms-aaa-lighting` `assets/three-kingdoms-heroes/src/hooves.js:126` (말굽 자국 825개)
- **쓰는 곳**: 3D 영상 · silkroad-trade-3d · mongol-empire-map
- **중복**: 병렬 구현 5곳. 자국을 그리는 방식이 작품마다 다르다
- **프리셋**: 알갱이 울트라 26 · 표준 10 · 절전 0. 접지 그림자는 모든 등급
- **한계**: 대부분 바닥에 덧그리는 무늬다. 노르망디 가지의 구덩이는 땅 높이 자체를 바꾼다(docs/USAN_NORMANDY.md).
- **다음**: decals.js 를 기준으로 war-engine 안에서 먼저 모은다

#### 37 접지 · 떨림 방지 · `VERIFIED`

- **main**: [`assets/usan-world/steady.js:22`](../assets/usan-world/steady.js#L22) (회전 상한 · 차선 · 세우기), [`assets/usannote-3d/film-steady.js:1`](../assets/usannote-3d/film-steady.js#L1) (영상 8편 연결)
- **가지**: `feat/three-kingdoms-aaa-lighting` `assets/three-kingdoms-heroes/src/hooves.js:98` (발굽 접지)
- **쓰는 곳**: 3D 영상 9편 · ww2-map
- **중복**: 없음. steady.js 하나를 함께 쓴다
- **저장소 기록**: docs/USAN_STEADY.md 2 · 6장: 한 장 사이 가장 크게 튄 거리(예: 십자군 746 → 18px)
- **한계**: 지도 10편(core-v3.js 의 함대)은 아직 공용 모듈을 쓰지 않는다. 그 수정본은 usan-steady 가지에 있다.
- **다음**: usan-steady 가지를 병합해 지도까지 넓힌다

#### 38 탄도 · 폭발 · 포격 · `IMPLEMENTED`

- **main**: [`assets/war-engine/src/fx.js:32`](../assets/war-engine/src/fx.js#L32) (예광탄 · 불꽃), [`assets/cine/war-cine.js:82`](../assets/cine/war-cine.js#L82) (예광탄과 불화살), [`assets/fx-modules/fx-modern-war.js:7`](../assets/fx-modules/fx-modern-war.js#L7) (지도용)
- **가지**: `feat/naval-physics-combo` `assets/naval-combo/naval-physics.js:7` (포탄 비행), `feat/map-animated-units` `assets/map-units/fx.js:39` (화살 · 돌 · 포탄)
- **쓰는 곳**: ww2-3d · 십자군 · 지도 전편
- **중복**: 병렬 구현 5곳
- **프리셋**: 울트라에서만 내려받음. 작은 기기는 울트라 안에서 lite 로 자동 전환
- **한계**: main 은 맞는 자리와 때가 대본으로 정해진다. 포탄이 선체에 닿았는지를 셈하는 것은 가지의 naval-combo 뿐이다.
- **다음**: battle 팩을 만들 때 시각 하나로 정해지는 map-units 방식을 기준으로 삼는다

#### 39 클릭 · 3D 피킹 · `IMPLEMENTED`

- **main**: [`assets/heritage/usn-heritage.js:92`](../assets/heritage/usn-heritage.js#L92) (유물 이름을 누르면 설명(S34)), [`museum-lobby/lobby.js:190`](../museum-lobby/lobby.js#L190) (로비. noindex), [`assets/core-v3.js:12479`](../assets/core-v3.js#L12479) (지도 핀)
- **가지**: `feat/one-earth-vr` `vr/js/main.js:91` (조종기 가리키기)
- **쓰는 곳**: 지도 전편(핀 · 유물), 박물관 로비(비공개)
- **중복**: 병렬 구현 3곳. 지도는 화면 좌표, 로비는 광선
- **한계**: landmarks-3d.js 에 광선 판정 함수(pick)가 있지만 main 에서 부르는 곳을 찾지 못했다.
- **다음**: 물건을 집고 옮기는 상호작용이 필요한 작품이 생길 때 공용화한다

#### 40 항적 · 물보라 · 유체 · `IMPLEMENTED`

- **main**: [`assets/usan-world/packs/ocean/map.js:392`](../assets/usan-world/packs/ocean/map.js#L392) (물막 · 물방울 · 물안개), [`assets/usan-world/trail.js:1`](../assets/usan-world/trail.js#L1)
- **가지**: `feat/normandy-aaa` `assets/usannote-3d/film-ship.js:2`, `feat/moby-dick-playable` `moby-dick-playable/breach.js:3`
- **쓰는 곳**: exploration-map · 3D 영상 9편
- **중복**: 병렬 구현 4곳
- **프리셋**: 지도에서는 울트라에서만 열림. 안쪽 TIERS 네 단계는 속도에 따라 자동
- **한계**: 모두 입자와 무늬다. 유체 방정식을 푸는 코드는 없다.
- **다음**: 11의 파도 식 통일에 맞춰 포말 지도(naval-combo)를 시험한다

### E. 살아 있는 세계

#### 41 단일 시계 · 음성 동기 · `PRODUCTION`

- **main**: [`assets/core-v3.js:5191`](../assets/core-v3.js#L5191), [`assets/usannote-3d/player.js:157`](../assets/usannote-3d/player.js#L157), [`assets/usan-world/core.js:55`](../assets/usan-world/core.js#L55)
- **쓰는 곳**: 지도 11편 · 3D 영상 9편
- **중복**: 병렬 구현 3곳. 지도(USN.clock · USAN_CLOCK) · 영상(__U3D_CLOCK) · 코어(audioClock). 모두 audio.currentTime 을 따른다
- **검사 규격**: A03 · A04 · A05 · A06 · S37 (scripts/usan_qa.py · play_qa.py)
- **한계**: 이름이 셋이라 팩이 어느 시계를 받는지 연결부마다 다르다.
- **다음**: world.clock 하나로 합치되 지금 이름은 별칭으로 남긴다(검사기가 직접 찾는다)

#### 42 낮밤 · 시간 흐름 · `PROTOTYPE`

- **main**: [`specials/mountaineering/film.js:44`](../specials/mountaineering/film.js#L44) (한 컷 안에서 해가 낮아짐), [`assets/discovery-3d-embed/usannote-gfx-v2.js:72`](../assets/discovery-3d-embed/usannote-gfx-v2.js#L72) (지구의 낮과 밤 경계)
- **가지**: `feat/big4-cinema-upgrade` `museum/silkroad/shaders.js:22` (밤과 등불), `feat/scene-factory` `tools/scene-factory/engine/src/looks.js:1` (시각대 고르기)
- **쓰는 곳**: mountaineering-3d(컷 안에서만)
- **중복**: 병렬 구현 4곳. 시각을 나타내는 값이 모두 다르다
- **프리셋**: 등급 구분 없음
- **한계**: 하루 주기를 시각 값으로 받는 공용 코드가 없다(main 에서 timeOfDay · dayCycle 0건). 대부분 장면마다 고정된 시간대다.
- **다음**: 0~24시 값 하나를 정하고 12의 하늘과 7의 환경광이 따르게 한다

#### 43 날씨 상태 · 전환 · `PROTOTYPE`

- **main**: [`assets/usan-world/packs/ocean/map.js:9`](../assets/usan-world/packs/ocean/map.js#L9) (폭풍 · 낮 폭풍 · 노을 · 항구 등 묶음값), [`assets/alpine-engine/alpine-engine.js:234`](../assets/alpine-engine/alpine-engine.js#L234)
- **가지**: `feat/scene-factory` `tools/scene-factory/engine/src/looks.js:1` (시간대 × 날씨 × 땅)
- **쓰는 곳**: exploration-map(장면마다 고정)
- **중복**: 병렬 구현 3곳
- **프리셋**: 등급 구분 없음
- **한계**: 실행 중에 맑음에서 비로 바뀌거나 여러 팩이 같은 날씨를 나누는 코드는 없다.
- **다음**: looks.js 의 표를 공용 환경 자료형의 출발점으로 삼는다

#### 44 역사 영토 · 시대 변화 · `PRODUCTION`

- **main**: [`assets/core-v3.js:135`](../assets/core-v3.js#L135) (영토 도형), [`scripts/usan_qa.py:92`](../scripts/usan_qa.py#L92) (해안선 검사), [`scripts/align_coast.py:38`](../scripts/align_coast.py#L38) (해안선 맞추기)
- **쓰는 곳**: 지도 11편 · 3D 영상 9편
- **중복**: 사본 2곳. 지도와 영상이 *-geo.js 자료를 함께 쓰고 그리는 코드는 따로다
- **프리셋**: ultra · high · normal(std) · eco 네 단계가 모두 있는 유일한 묶음
- **이번에 실행**: python3 scripts/usan_qa.py --local --timeline → 🔴 0 · 🟡 17 · 🟢 26 (M05 좌표 · M06 · T03~T09)
- **다음**: 영상 쪽 그리기를 지도와 맞추는 일은 3단계로 미룬다

#### 45 도시 건설 타임랩스 · `IMPLEMENTED`

- **main**: [`assets/cine/epic-civ.js:40`](../assets/cine/epic-civ.js#L40) (지구라트 · 피라미드 · 시가지), [`assets/cine/epic-arch.js:3`](../assets/cine/epic-arch.js#L3)
- **가지**: `feat/map-animated-units` `assets/map-units/builds.js:1` (14종, 무너짐과 재건)
- **쓰는 곳**: world-civ-map
- **중복**: 병렬 구현 2곳
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 사람이 짓는 동작과 공사 단계는 이어져 있지 않다.
- **다음**: ruins 팩의 완성도 값(0~1)으로 둘을 합친다

#### 46 유적 · 랜드마크 생성 · `PRODUCTION`

- **main**: [`assets/monuments/monuments.js:266`](../assets/monuments/monuments.js#L266), [`assets/monuments/monuments-gl.js:5`](../assets/monuments/monuments-gl.js#L5)
- **가지**: `feat/monuments-aaa` `assets/monuments/aaa/usn-aaa-core.js:7` (유적 10종 근경용), `feat/museum-lobby-aaa-monuments` `museum-lobby/exhibits.js:1` (로비 전시에 연결)
- **쓰는 곳**: 지도 11편 · silkroad-trade-3d
- **중복**: 병렬 구현 3곳. monuments-models · landmarks-3d · monuments-aaa. epic-arch 까지 넣으면 넷
- **프리셋**: LOD 0·1. 휴대폰과 절약 화질은 LOD 1
- **검사 규격**: M03 · M04 (scripts/usan_qa.py)
- **한계**: 공개된 것은 지도용 작은 모형이다. 근경용(aaa)은 가지에만 있다.
- **다음**: monuments-aaa 를 병합하고 로비 가지가 그 파일을 읽게 한다

#### 47 전투 · 공성 · 해전 연출 · `IMPLEMENTED`

- **main**: [`assets/cine/war-siege.js:136`](../assets/cine/war-siege.js#L136), [`assets/war-engine/src/scenes/normandy.js:10`](../assets/war-engine/src/scenes/normandy.js#L10) (2차 대전 4장면), [`assets/alexander-fx/alexander-cine.js:311`](../assets/alexander-fx/alexander-cine.js#L311) (가우가멜라), [`assets/siege-1453/siege-core.js:25`](../assets/siege-1453/siege-core.js#L25) (1453), [`assets/korea-fx/korea-cine.js:5`](../assets/korea-fx/korea-cine.js#L5) (한국사)
- **가지**: `feat/map-animated-units` `assets/map-units/scenes.js:17`
- **쓰는 곳**: 십자군 · 2차 대전 · 알렉산드로스 · 대항해시대 · 한국사 지도
- **중복**: 병렬 구현 6곳. 설계서가 battle 팩으로 모으기로 한 묶음이다. 팩은 아직 없다(fx_bindings.json 에 planned)
- **프리셋**: ultra → 전체, std → 가벼운 모드, eco → 3D 무대를 열지 않음
- **한계**: 편마다 엔진이 다르다.
- **다음**: 설계서 2단계(battle + ruins)를 시작한다

#### 48 지도 위 이동 경로 · 부대 · `PRODUCTION`

- **main**: [`assets/core-v3.js:11721`](../assets/core-v3.js#L11721) (길 · 해안선 높이), [`assets/cine/war-units.js:56`](../assets/cine/war-units.js#L56) (2차 대전 지도 병기)
- **가지**: `feat/map-animated-units` `assets/map-units/units.js:140` (29종 부대)
- **쓰는 곳**: 지도 11편
- **중복**: 병렬 구현 3곳. core-v3 함대 · war-units · map-units(가지)
- **프리셋**: ultra · high · normal(std) · eco 네 단계가 모두 있는 유일한 묶음
- **검사 규격**: M01 · M02 · M05 (scripts/usan_qa.py · route_qa.py)
- **이번에 실행**: M05 좌표 검사 이상 0 (--timeline 에 포함)
- **한계**: map-units 는 지구본 좌표 연결이 아직 없다(README).
- **다음**: map-units 에 지구본용 땅 함수를 만들어 한 편에 시험한다

#### 49 환경음 · 덕킹 믹서 · `IMPLEMENTED`

- **main**: [`assets/battle-ambience/battle-ambience.js:21`](../assets/battle-ambience/battle-ambience.js#L21) (전투 현장음)
- **가지**: `feat/audio-mixer` `assets/audio-engine/usn-audio-mixer.js:21` (환경음 8종 · 수면 시간), `feat/ww2-audio-vr-preview` `vr/js/ambience.js:12` (VR 연결)
- **쓰는 곳**: 지도 일부 · naval-battles-12-3d
- **중복**: 병렬 구현 2곳. 새 믹서는 가지 3곳에 있고 버전이 갈라졌다(audio-mixer v1.2 · ww2-audio-vr-preview v1.1 · moby-dick-playable v1.0)
- **한계**: 좌우 팬만 있다. 거리와 방향을 따르는 공간 음향은 없다.
- **다음**: audio-mixer 를 병합하고 두 가지의 사본을 v1.2 로 맞춘다

#### 50 상주 NPC · 지속 월드 · `PLANNED`

- **위치**: 없음
- **쓰는 곳**: 없음
- **중복**: 없음
- **한계**: 하루 일과, 기억, 저장되는 세계 상태를 다루는 소스가 어느 가지에도 없다. 설계서에도 해당 팩이 없다.
- **다음**: 42 · 43이 끝난 뒤 장터 한 곳(20명 안쪽)으로 시험 범위를 정한다

### F. 시네마틱/최적화

#### 51 카메라 모드 · 한도 · `VERIFIED`

- **main**: [`assets/usan-world/camera.js:8`](../assets/usan-world/camera.js#L8) (모드 6종), [`assets/usan-world/presets/warfare.json:2`](../assets/usan-world/presets/warfare.json#L2) (분야별 기본값 6종), [`assets/core-v3.js:12818`](../assets/core-v3.js#L12818) (지도 카메라 고정)
- **쓰는 곳**: 20000-leagues-3d
- **중복**: 병렬 구현 2곳. 지도(core-v3)와 영상은 저마다의 카메라를 쓴다
- **이번에 실행**: node scripts/test_camera.js → 모두 통과
- **한계**: explore · literary-atlas · webxr 모드는 셈만 있고 어느 작품에도 연결되지 않았다(설계서 7장).
- **다음**: 컷신 엔진의 카메라부터 documentary 모드로 옮긴다

#### 52 FPV · 비행 경로 · `IMPLEMENTED`

- **main**: [`assets/usan-world/stages/story.js:1`](../assets/usan-world/stages/story.js#L1), [`assets/usan-world/stages/film.js:9`](../assets/usan-world/stages/film.js#L9), [`specials/mountaineering/film.js:3`](../specials/mountaineering/film.js#L3) (46초 비행)
- **가지**: `feat/fpv-series-pack` `assets/usan-world/fpv-series/core.js:40` (세로 15초 루프 5편)
- **쓰는 곳**: discovery-3d · mountaineering-3d · 20000-leagues-3d
- **중복**: 병렬 구현 4곳
- **한계**: 지도에는 아직 없다(S39 대상 0편). 자동 검사는 해저 2만 리의 길만 본다.
- **다음**: 경로 자료 형식을 story-path.json 으로 통일한다

#### 53 렌즈 효과(DoF · 모션 블러) · `PROTOTYPE`

- **가지**: `feat/fpv-series-pack` `assets/usan-world/fpv-series/core.js:5` (모션 블러 · 렌즈 물방울)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 없음
- **프리셋**: 등급 구분 없음
- **한계**: 피사계 심도는 어느 가지에도 없다. main 에는 모션 블러도 없다.
- **다음**: 공용 후처리 묶음이 생긴 뒤 CINEMATIC 등급 전용으로 넣는다

#### 54 WebXR · `PROTOTYPE`

- **가지**: `feat/one-earth-vr` `vr/js/main.js:104`, `feat/one-earth-vr` `vr/js/comfort.js:10` (멀미 방지), `feat/ww2-audio-vr-preview` `vr/js/main.js:105` (환경음을 더한 사본)
- **쓰는 곳**: 공개 작품 없음
- **중복**: 사본 2곳. ww2-audio-vr-preview 가 one-earth-vr 전체를 품고 JS 2개(i18n · main)가 달라졌다
- **프리셋**: 등급 구분 없음
- **한계**: 실제 헤드셋에서는 확인하지 않았다(README).
- **다음**: 실기기 확인 뒤 ww2-audio-vr-preview 쪽 하나만 남긴다

#### 55 컷신 대본 · 사건 연결 · `IMPLEMENTED`

- **main**: [`assets/usan-world/fx_bindings.json:2`](../assets/usan-world/fx_bindings.json#L2) (사건 ↔ 팩 표), [`assets/usan-world/core.js:6`](../assets/usan-world/core.js#L6), [`assets/fx-modules/timeline-gate.js:8`](../assets/fx-modules/timeline-gate.js#L8) (지도 진행률)
- **가지**: `feat/scene-factory` `tools/scene-factory/scene.schema.json:2` (장면 입력 규격)
- **쓰는 곳**: exploration-map · discovery-3d
- **중복**: 병렬 구현 3곳. 새 표는 두 작품 5건만 쓰고 나머지는 옛 방식
- **한계**: event_schema_v1 의 사건 번호가 정해지지 않아 임시 번호를 쓴다(설계서 6장).
- **다음**: 사건 번호를 확정하고 war-engine 4장면을 표로 옮긴다

#### 56 품질 프리셋 · 자동 조절 · `IMPLEMENTED`

- **main**: [`assets/shell/usn-shell.js:543`](../assets/shell/usn-shell.js#L543) (⚙ 의 auto · ultra · std · eco), [`assets/discovery-3d-embed/usannote-gfx-v2.js:8`](../assets/discovery-3d-embed/usannote-gfx-v2.js#L8) (네 단계), [`assets/core-v3.js:4137`](../assets/core-v3.js#L4137), [`assets/alpine-engine/alpine-engine.js:270`](../assets/alpine-engine/alpine-engine.js#L270), [`assets/war-engine/war-film.js:46`](../assets/war-engine/war-film.js#L46) (속도에 따라 배율 조절)
- **쓰는 곳**: 지도 · 영상 · 명작관 · 스페셜 전편
- **중복**: 병렬 구현 6곳. 저장 이름이 4개다: usannote_gfx_v1 · usannote_mv2_quality_v1 · usannote_3d_quality_v2 · usannote_siege_quality_v1
- **프리셋**: ultra · high · normal(std) · eco 네 단계가 모두 있는 유일한 묶음
- **한계**: 요청한 다섯 이름(CINEMATIC · ULTRA · HIGH · BALANCED · MOBILE)으로 된 등급은 없다. CINEMATIC 은 공성 화면의 "풀 연출" 영어 이름(Cinematic)으로만 쓰인다.
- **다음**: 다섯 등급의 값 표와 옛 이름 대응표를 만들고, 저장 이름은 지우지 않고 읽어 옮긴다

#### 57 LOD · 컬링 · `IMPLEMENTED`

- **main**: [`assets/monuments/monuments.js:156`](../assets/monuments/monuments.js#L156), [`assets/alpine-engine/alpine-engine.js:270`](../assets/alpine-engine/alpine-engine.js#L270) (지형 격자), [`assets/discovery-3d-embed/globe.js:817`](../assets/discovery-3d-embed/globe.js#L817)
- **가지**: `feat/characters-aaa` `assets/characters-aaa/src/crowd.js:42` (3단계), `feat/monuments-aaa` `assets/monuments/aaa/usn-aaa-core.js:34` (3단계)
- **쓰는 곳**: 지도 전편 · mountaineering-3d
- **중복**: 병렬 구현 5곳
- **프리셋**: LOD 0·1. 휴대폰과 절약 화질은 LOD 1
- **한계**: 가려진 물체를 빼는 오클루전 컬링은 없다.
- **다음**: 거리 기준을 화면 픽셀로 통일한다

#### 58 에셋 압축 · 스트리밍 · `PROTOTYPE`

- **main**: [`assets/cine/epic-kit.js:119`](../assets/cine/epic-kit.js#L119) (정수로 줄인 모형 파일)
- **가지**: `feat/three-kingdoms-heroes` `assets/three-kingdoms-heroes/tools/pack.mjs:1` (meshopt 압축), `feat/one-earth-remaster` `museum/earth-time-machine-3d.html:4659` (지구 근접 화질), `feat/perf-audit` `perf/REPORT.md:9` (전송량 감사)
- **쓰는 곳**: 지도 컷신(정수 모형)
- **중복**: 병렬 구현 4곳. .bin 머리말 형식이 엔진마다 다르다
- **프리셋**: 등급 구분 없음
- **한계**: GPU 압축 텍스처(KTX2 · Basis)와 Draco 는 없다. 그림은 WebP 로 받아 풀어 올린다.
- **다음**: perf-audit 의 패치 제안부터 적용하고 KTX2 를 명작관 한 편에 시험한다

#### 59 촬영 · MP4 저장 · `PRODUCTION`

- **main**: [`assets/shell/usn-capture.js:164`](../assets/shell/usn-capture.js#L164) (H.264 → WebM 순서), [`assets/ambient/mp4-save.js:33`](../assets/ambient/mp4-save.js#L33)
- **가지**: `feat/fpv-series-pack` `assets/usan-world/fpv-series/tools/render.mjs:4` (한 장씩 뽑는 도구)
- **쓰는 곳**: 지도 11편 · 홈의 멍 때리기
- **중복**: 없음. 웹 저장은 한 벌이고 도구용이 따로 하나
- **검사 규격**: S31 (scripts/usan_qa.py)
- **한계**: 저장본에 소리는 담기지 않는다.
- **다음**: CINEMATIC 등급에서 한 장씩 그려 저장하는 방식을 잇는다

#### 60 WebGPU 백엔드 · 폴백 · `IMPLEMENTED`

- **main**: [`assets/usan-world/core.js:40`](../assets/usan-world/core.js#L40), [`assets/alpine-engine/alpine-engine.js:130`](../assets/alpine-engine/alpine-engine.js#L130), [`assets/usan-world/packs/ocean/map.js:92`](../assets/usan-world/packs/ocean/map.js#L92), [`assets/war-engine/war-film.js:25`](../assets/war-engine/war-film.js#L25), [`museum/silkroad/stage.js:112`](../museum/silkroad/stage.js#L112), [`specials/storm-sea/engine.js:72`](../specials/storm-sea/engine.js#L72)
- **쓰는 곳**: exploration-map · discovery-3d · mountaineering-3d · ww2-3d · silkroad-trade-3d
- **중복**: 병렬 구현 6곳. 감지와 WebGL2 전환을 여섯 곳이 따로 한다. three.js 사본도 코어 1벌 + 파일 안 22개(r170 11 · r180 4 · r188 7)
- **프리셋**: 등급 구분 없음
- **이번에 실행**: python3 scripts/three_census.py
- **한계**: 그리기에만 쓴다. GPU 계산(compute)은 없다.
- **다음**: 감지 · 소프트웨어 어댑터 거르기 · 장치 잃음 처리를 core.js 하나로 모은다

## 4. ❌ 아직 없는 기술 Top 10

모든 가지의 소스에서 찾지 못한 것이다. 상위 기술이 구현돼 있어도 이 부분은 없다.

| 순위 | 없는 것 | 상위 기술 | 지금 | 있으면 |
|--:|---|---|---|---|
| 1 | 다섯 등급 공통 프리셋(CINEMATIC · ULTRA · HIGH · BALANCED · MOBILE) | 56 품질 프리셋 · 자동 조절 | 같은 이름의 등급 표가 없고 저장 이름이 4개로 갈려 있다 | 모든 기술의 등급을 비교하고 시험하는 기준이 된다 |
| 2 | 실행 중 날씨 · 시간 전환(팩이 함께 쓰는 환경 상태) | 43 날씨 상태 · 전환 | 장면마다 고정값을 고르는 코드만 있다 | 바다 · 눈 · 하늘 · 환경광이 한 값으로 움직인다 |
| 3 | TAA · 업스케일 | 09 안티에일리어싱 | MSAA 뿐이다 | 낮은 해상도로 그려 휴대폰 발열을 줄인다 |
| 4 | 피사계 심도(DoF) | 53 렌즈 효과(DoF · 모션 블러) | 소스 0건 | 인물 근경과 CINEMATIC 등급 |
| 5 | GPU 압축 텍스처(KTX2 · Basis) | 58 에셋 압축 · 스트리밍 | 소스 0건 | 명작관의 그래픽 메모리(최대 288MB, feat/perf-audit 측정) |
| 6 | GPU 계산(compute) | 60 WebGPU 백엔드 · 폴백 | 그리기 파이프라인만 있다 | 입자 · 군중 거르기 |
| 7 | 상주 NPC · 지속 월드 | 50 상주 NPC · 지속 월드 | 소스 0건, 설계서에도 없음 | "살아 있는 세계"의 핵심 |
| 8 | 실시간 간접광(GI) | 10 전역 조명(GI) · 라이트 베이크 | 구운 그늘만 있다 | 실내와 유적의 되비친 빛 |
| 9 | 화면 공간 반사(SSR) | 08 평면 반사 · SSR | 평면 거울 방식만 있다 | 젖은 바닥 · 금속 |
| 10 | 범용 강체 물리 | 34 범용 강체 · 충돌 물리 | 물리 엔진 사용 0건 | 필요한 장면을 먼저 정해야 한다 |

이 밖에 없는 것: 립싱크(22), 거리와 방향을 따르는 공간 음향(49), FFT 바다(11), 단계 분할 그림자(03), 3D 내비게이션 메시(35), 유체 해석(40), 오클루전 컬링(57).

## 5. 권장 실행 순서

번호는 [USAN_WORLD_SPEC.md](USAN_WORLD_SPEC.md)의 단계와 다르다. 설계서 2단계(battle + ruins)는 여기의 PHASE 2에 들어간다.

### PHASE 1 · 기준과 뼈대 하나로

1. 56 다섯 등급 값 표와 옛 저장 이름 대응표
2. 60 · 55 · 41 WebGPU 감지, 사건 표, 시계를 `assets/usan-world/core.js` 로
3. 02 · 04 · 05 · 06 공용 후처리 한 묶음(WebGL2 · WebGPU 두 벌). `big4-cinema-upgrade` 와 `normandy-aaa` 는 여기서 하나로 맞춘 뒤 병합
4. 21 · 23 · 25 · 32 · 46 · 49 원본 가지(`characters-aaa`, `usan-physics-lite`, `monuments-aaa`, `audio-mixer`)를 먼저 병합하고, 사본을 가진 가지는 그 파일을 읽게 바꿈
5. 37 `usan-steady` 가지로 떨림 방지를 지도까지

끝났다고 보는 기준: 다섯 등급이 한 표에서 읽힘 · 같은 모듈의 사본 0 · 기존 화면의 그림 차이 0 · W03 점수 유지

### PHASE 2 · 살아 있는 세계

1. 12 · 42 · 43 해 · 달 · 구름 · 안개 · 비를 담는 환경 상태 하나
2. 11 · 19 · 31 · 40 파도 식과 부력을 ocean 팩 하나로
3. 47 · 45 · 28 · 26 설계서의 battle · ruins 팩
4. 22 · 24 · 29 · 33 · 35 인물 행동과 파괴를 되감기 규칙에 맞춰 연결
5. 48 `map-animated-units` 를 지도 한 편에 시험

끝났다고 보는 기준: 팩 두 개가 같은 환경 값으로 움직임 · M01~M06 위반 0 · 되감아도 같은 그림

### PHASE 3 · 시네마틱과 새 기술

1. 53 · 09 DoF 와 TAA · 업스케일(CINEMATIC · ULTRA 부터)
2. 58 KTX2 를 명작관 한 편에 시험
3. 10 · 08 간접광과 SSR
4. 50 장터 한 곳의 상주 NPC(20명 안쪽)
5. 54 WebXR 실기기 확인, 34 강체 물리는 필요한 장면이 정해질 때만

끝났다고 보는 기준: 등급마다 한 장 시간 기록 · 실제 휴대폰에서 속도와 발열 확인

## 6. 가지 현황

충돌은 `git merge-tree`로 지금 `main`과 합쳐 본 결과다. 실제로 병합하지는 않았다.

| 가지 | 커밋 | 앞섬 / 뒤처짐 | 합치기 | 근거로 인용한 기술 | 메모 |
|---|---|--:|---|---|---|
| `feat/audio-mixer` | `a6b60ae1` | 7 / 2 | 충돌 없음 | 49 | 환경음 믹서 원본 v1.2 |
| `feat/b2g-edu-demo` | `5195d7a4` | 4 / 57 | 충돌 없음 | 없음 | 기관용 데모 팩. three r170 사본과 첨성대 3D 포함 |
| `feat/big4-cinema-upgrade` | `0daecc6b` | 11 / 2 | 충돌: `STATUS.md` | 04 · 06 · 42 |  |
| `feat/ceo-report` | `288b8465` | 1 / 58 | 충돌 없음 | 없음 | 주간 리포트 도구. 3D 없음 |
| `feat/characters-aaa` | `c8850bb3` | 1 / 71 | 충돌 없음 | 01 · 21 · 22 · 23 · 24 · 25 · 28 · 29 · 30 · 57 | 인물 생성기 원본 |
| `feat/fpv-series-pack` | `bf34a82c` | 2 / 41 | 충돌: `STATUS.md` | 52 · 53 · 59 |  |
| `feat/literary-assets` | `5eac2fef` | 1 / 59 | 충돌 없음 | 11 · 27 | 명작 모형 원본 |
| `feat/literary-atlas` | `adf37a30` | 13 / 2 | 충돌: `STATUS.md` | 없음 | 안개가 걷히는 문학 지도(three r170) |
| `feat/map-animated-units` | `6b0bfb12` | 2 / 71 | 충돌 없음 | 16 · 33 · 35 · 38 · 45 · 47 · 48 |  |
| `feat/moby-dick-playable` | `c160e71d` | 8 / 2 | 충돌: `STATUS.md` | 27 · 40 | literary-assets · 환경음 믹서 v1.0 사본 포함 |
| `feat/mongol-steppe-aaa` | `cb7fcf64` | 11 / 12 | 충돌: `STATUS.md` | 03 · 05 · 06 · 17 · 26 · 28 · 29 · 32 · 35 | characters-aaa · physics-lite 사본 포함 |
| `feat/monuments-aaa` | `3b5a8bc0` | 1 / 75 | 충돌 없음 | 01 · 10 · 17 · 46 · 57 | 유적 10종 원본 |
| `feat/museum-lobby-3d` | `43c0504d` | 0 / 22 | 병합됨 | 없음 | 박물관 로비. main 에 이미 들어 있음 |
| `feat/museum-lobby-aaa-monuments` | `a3f99324` | 7 / 13 | 충돌: `STATUS.md` | 46 | monuments-aaa · literary-assets 사본 포함 |
| `feat/naval-physics-combo` | `a28ee3f6` | 3 / 13 | 충돌: `STATUS.md` | 31 · 33 · 38 | physics-lite · literary-assets 사본 포함 |
| `feat/normandy-aaa` | `c66d8ddd` | 12 / 13 | 충돌: `STATUS.md`, `ww2-map.html` | 04 · 06 · 08 · 19 · 25 · 36 · 40 |  |
| `feat/normandy-characters-merge` | `e286bbb9` | 1 / 22 | 충돌 없음 | 없음 | 이전 판. -v2 가 이어받음 |
| `feat/normandy-characters-merge-v2` | `b2f8b764` | 11 / 2 | 충돌: `STATUS.md` | 04 · 20 | 노르망디 + characters-aaa 사본. 독립 시범 화면 |
| `feat/normandy-poster-pack` | `f902f8c6` | 3 / 76 | 충돌: `STATUS.md` | 없음 | 포스터 생성기 + 노르망디 그림 |
| `feat/one-earth-remaster` | `cb4a7970` | 8 / 15 | 충돌: `STATUS.md`, `alexander-map.html`, `bible-map.html` 외 9개 | 58 | 지구 타임머신 근접 화질 |
| `feat/one-earth-vr` | `ada3add9` | 2 / 76 | 충돌 없음 | 39 · 54 |  |
| `feat/ops-automation` | `7e84e632` | 1 / 76 | 충돌 없음 | 없음 | 운영 도구. 3D 없음 |
| `feat/perf-audit` | `481ce912` | 1 / 57 | 충돌 없음 | 58 | 성능 감사 보고서와 패치 제안 |
| `feat/poster-generator` | `cb9d1029` | 2 / 76 | 충돌 없음 | 없음 | 포스터 생성기 |
| `feat/register-work` | `ccef4460` | 1 / 76 | 충돌: `STATUS.md` | 없음 | 작품 등록 도구. 3D 없음 |
| `feat/scene-factory` | `8df00f7f` | 1 / 76 | 충돌 없음 | 14 · 42 · 43 · 55 | scene.json 으로 장면을 만드는 도구. 엔진 사본 포함 |
| `feat/three-kingdoms-aaa-lighting` | `4bfbab14` | 5 / 58 | 충돌: `STATUS.md` | 18 · 24 · 36 · 37 | three-kingdoms-heroes 에서 갈라짐 |
| `feat/three-kingdoms-heroes` | `cee9fd81` | 6 / 58 | 충돌 없음 | 02 · 07 · 22 · 23 · 26 · 30 · 32 · 58 |  |
| `feat/ui-museum-zen` | `d937166a` | 4 / 51 | 충돌: `STATUS.md` | 없음 | 지도 화면 개편 시범. 3D 엔진 변경 없음 |
| `feat/usan-physics-lite` | `211010d3` | 1 / 71 | 충돌 없음 | 11 · 31 · 32 · 33 · 35 | 물리 4종 원본 |
| `feat/usannote-pwa` | `e44c5b97` | 3 / 76 | 충돌 없음 | 없음 | 설치 · 오프라인. 3D 없음 |
| `feat/vlog-factory` | `e4a40a54` | 1 / 2 | 충돌 없음 | 없음 | 영상 편집 도구. 실시간 3D 없음 |
| `feat/ww2-audio-vr-preview` | `2e5a0ea2` | 4 / 76 | 충돌: `STATUS.md` | 49 · 54 | one-earth-vr 전체 + 환경음 믹서 v1.1 사본 |

## 7. 확인한 것과 하지 못한 것

이번에 실행한 검사:

- node scripts/test_camera.js (main): 통과
- motion.js 발 미끄러짐 측정(main, 저장소 밖 임시 코드): 평지 0.00mm
- python3 scripts/usan_qa.py --local --timeline (main 16341c9): 🔴 0 · 🟡 17 · 🟢 26
- python3 scripts/three_census.py (main)
- node assets/characters-aaa/tools/verify.mjs (feat/characters-aaa): 통과
- node assets/physics-lite/test.js (feat/usan-physics-lite): 통과
- node assets/naval-combo/test.mjs (feat/naval-physics-combo): 통과
- node mongol-steppe/tools/verify.mjs (feat/mongol-steppe-aaa): 통과

확인하지 못한 것:

- 화면을 직접 띄운 비교와 프레임 시간은 재지 않았다. 적힌 밀리초와 용량은 저장소 문서의 기록이다
- 실제 휴대폰과 VR 기기
- scripts/usan_qa.py --spec (약 30분)과 --selftest 전체. PRODUCTION 은 검사 규격이 있다는 뜻이며 이번에 전부 다시 돌린 결과가 아니다
- node assets/war-engine/tools/test-steps.mjs 는 puppeteer-core 가 없어 실행하지 못했다
- 한 줄로 묶인 명작관 · 스페셜 HTML 안의 코드는 낱말 찾기로만 보았다. three.js 자체 코드는 근거에서 뺐다
- 그림 · 모형 · 소리 파일은 내용을 열어 보지 않았다
