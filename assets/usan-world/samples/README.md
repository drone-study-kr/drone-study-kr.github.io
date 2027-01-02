# 대표 3편 시네마틱 샘플

로마 제국(콜로세움과 군단), 대항해시대(범선과 바다), 한국사(한산도 학익진과 거북선)를 중·원거리 윤곽 위주로 다시 연출한 샘플이다. 공개된 작품에는 연결하지 않았고, 이 폴더 밖의 작품 파일은 고치지 않았다.

- 비교 쪽 [`index.html`](index.html): 전후 경계 밀기, PC와 휴대폰 나란히, 속도 표
- 실시간 쪽 [`live.html`](live.html): `?s=rome|sail|hansan` `&mode=before` `&q=low|medium|high`. ⚙ 안의 `이 기기에서 재기`로 그 기기의 속도를 잰다

## 프레임 속도

**실제 그래픽카드: NVIDIA GeForce GTX 1060 3GB**(Windows, WebGL2). 한 장을 그리는 시간의 가운뎃값이고, 괄호 밖은 그 시간을 fps로 바꾼 값이다. 휴대폰 칸은 휴대폰 **크기**(390×844)를 이 PC에서 잰 것이며 **실제 휴대폰에서는 아직 재지 않았다.**

| 장면 | 휴대폰 크기 · 전 | 휴대폰 크기 · 후 | 1920×1080 고사양 · 전 | 1920×1080 고사양 · 후 | 세 컷(ms) | 느린 5%(ms) |
|---|---:|---:|---:|---:|---:|---:|
| 로마 제국 | 323 fps (3.1 ms) | **172 fps (5.8 ms)** | 152 fps (6.6 ms) | **74 fps (13.5 ms)** | 14.7 / 14.1 / 11.7 | 21.2 |
| 대항해시대 | 461 fps (2.2 ms) | **226 fps (4.4 ms)** | 145 fps (6.9 ms) | **83 fps (12.1 ms)** | 11.4 / 12.3 / 12.6 | 13.1 |
| 한국사 · 한산도 | 385 fps (2.6 ms) | **173 fps (5.8 ms)** | 144 fps (6.9 ms) | **72 fps (14.0 ms)** | 13.7 / 13.8 / 14.4 | 17.1 |

- `후`는 세 편의 모든 컷에서 가운뎃값이 16.7ms(60fps) 안에 든다. 느린 5%의 장은 로마 제국에서 21ms까지 걸린다.
- 로마 제국은 처음에 중경 컷이 18.9ms(53fps), 삼각형 389만 개였다. 고사양의 병사를 170명에서 120명으로 줄이고 먼 병사를 가볍게 그려 14.1ms, 274만 개 이하로 맞췄다(F07 기준 300만 개).
- 한산도는 포격 섬광이 하늘 전체를 밝히지 않게 해, 한 장 사이의 밝기 변화를 줄였다.
- 화면에 실제로 재생되는 속도(화면 주기에 맞춘 값)는 재는 동안 브라우저 창이 가려져 있어 얻지 못했다.

그래픽카드가 없는 검사 서버의 값(견주는 데만 쓴다):

| 장면 | 휴대폰 저사양 390×844 | 휴대폰 보통 488×1055 | PC 고사양 1440×900 |
|---|---:|---:|---:|
| 로마 제국 | 163 → 260 ms (×1.60) | 451 → 596 ms (×1.32) | 4,086 → 4,389 ms (×1.07) |
| 대항해시대 | 221 → 245 ms (×1.11) | 647 → 759 ms (×1.17) | 6,659 → 6,893 ms (×1.04) |
| 한국사 · 한산도 | 220 → 270 ms (×1.23) | 602 → 806 ms (×1.34) | 6,019 → 7,717 ms (×1.28) |

원자료는 [`perf/device.json`](perf/device.json), [`perf/server.json`](perf/server.json).

## 전후 사진

`전`은 같은 모형·움직임·카메라를 기본 빛과 기본 재질로 그린 것이고, 지금 공개된 작품의 화면이 아니다. 공개된 화면은 지도라서 구도가 다르며 장면마다 따로 붙였다.

### 로마 제국

| | 전 | 후 |
|---|---|---|
| 원경 | ![](shots/rome-1-pc-before.webp) | ![](shots/rome-1-pc-after.webp) |
| 중경 | ![](shots/rome-2-pc-before.webp) | ![](shots/rome-2-pc-after.webp) |
| 원경 · 높은 곳 | ![](shots/rome-3-pc-before.webp) | ![](shots/rome-3-pc-after.webp) |

휴대폰: <img src="shots/rome-1-mobile-after.webp" width="30%"> <img src="shots/rome-2-mobile-after.webp" width="30%"> <img src="shots/rome-3-mobile-after.webp" width="30%">

[영상 15초](clips/rome.mp4) · [지금 공개된 화면](shots/rome-now.webp)

### 대항해시대

| | 전 | 후 |
|---|---|---|
| 원경 | ![](shots/sail-1-pc-before.webp) | ![](shots/sail-1-pc-after.webp) |
| 중경 | ![](shots/sail-2-pc-before.webp) | ![](shots/sail-2-pc-after.webp) |
| 원경 · 높은 곳 | ![](shots/sail-3-pc-before.webp) | ![](shots/sail-3-pc-after.webp) |

휴대폰: <img src="shots/sail-1-mobile-after.webp" width="30%"> <img src="shots/sail-2-mobile-after.webp" width="30%"> <img src="shots/sail-3-mobile-after.webp" width="30%">

[영상 15초](clips/sail.mp4) · [지금 공개된 화면](shots/sail-now.webp)

### 한국사 · 한산도

| | 전 | 후 |
|---|---|---|
| 원경 · 높은 곳 | ![](shots/hansan-1-pc-before.webp) | ![](shots/hansan-1-pc-after.webp) |
| 중경 | ![](shots/hansan-2-pc-before.webp) | ![](shots/hansan-2-pc-after.webp) |
| 원경 | ![](shots/hansan-3-pc-before.webp) | ![](shots/hansan-3-pc-after.webp) |

휴대폰: <img src="shots/hansan-1-mobile-after.webp" width="30%"> <img src="shots/hansan-2-mobile-after.webp" width="30%"> <img src="shots/hansan-3-mobile-after.webp" width="30%">

[영상 15초](clips/hansan.mp4) · [지금 공개된 화면](shots/hansan-now.webp)

## 무엇을 얹었나

| 것 | 가져온 곳 | 쓴 자리 |
|---|---|---|
| 그리기 엔진(하늘, 바다, 군중, 카메라, 후처리) | `assets/usan-engine-gpt/` (가지 `feat/usan-engine-cinematic-core-gpt`) | 세 편 모두. 장면은 `scenes/*.js` |
| PBR v2 | `assets/usan-materials/` (가지 `feat/usan-pbr-materials`) | 돌 쌓기와 풍화, 길, 땅, 선체의 널과 염분, 돛 |
| 3단 대기 원근, 지형 자동 디테일, 불티와 먼지, 먼 산 | `assets/usan-world/living/` (가지 `feat/usan-world-living-90`) | 공기는 세 편 모두, 지형 디테일은 범선의 곶과 한산도의 섬 한 곳 |
| 우주 다크 | `assets/core-v3.js`의 `DARK ATLAS` 색 | `look.js` 한 곳. 바다와 땅의 색이 여기서 나온다 |

근·중·원경의 거리와 색은 각 장면 파일의 `air`에 있다. 모형은 갤리온(`packs/ocean/`)과 조선·일본 군선(`korea-fx/ships.bin`)을 그대로 쓰고, 콜로세움은 `assets/monuments/aaa/`의 치수로 무너지기 전 모습을 새로 지었다.

## 확인이 필요한 것

- **모식 재현:** 배와 병사의 수, 거리와 섬의 배치, 하늘빛은 연출이다. 한산도 해전은 낮에 있었고, 가운데 컷에서 거북선이 옆을 보이는 것도 구도를 위한 것이다.
- 무장한 군단이 콜로세움 앞을 지나는 장면은 특정 사건의 재현이 아니다.
- 햇빛이 비친 물 위에서는 서명이 흐려 보인다(범선과 한산도의 몇 컷). 규격대로 색은 바꾸지 않았다.
- WebGL2로만 확인했다. WebGPU(`?webgpu=1`)와 실제 휴대폰은 확인하지 못했다.

## 다시 만들기

```
python3 assets/usan-world/samples/tools/shots.py            # 전후 사진
python3 assets/usan-world/samples/tools/now.py              # 지금 공개된 화면
python3 assets/usan-world/samples/tools/bench.py            # 검사 서버의 속도
python3 assets/usan-world/samples/tools/clip.py rome        # 영상
python3 assets/usan-world/samples/tools/check.py            # 두 쪽의 화면 검사
```
