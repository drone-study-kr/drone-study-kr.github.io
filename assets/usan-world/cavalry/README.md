# 기병 모듈 (`assets/usan-world/cavalry/`)

말을 탄 장면에 쓰는 군마, 조명, 먼지, 금속 충돌, 카메라입니다. 호로관 장면에서 떼어 냈고 작품 이름이나 장면 번호를 모릅니다. 몽골, 알렉산드로스 기병에서도 길과 모형만 바꿔 씁니다.

## 1. 파일

| 파일 | 하는 일 |
|---|---|
| `horse.js`, `springs.js` | 군마: 보행·속보·구보·질주, 앞발 들기, 기수 앉히기, 갈기·꼬리의 흔들림 |
| `hooves.js` | 디딜 자리 미리 찾기, 접촉 음영, 말굽 자국 |
| `light.js` | 황금시간대 조명. 해의 고도 하나로 해·하늘·안개·채움빛·노출을 정하고 ACES 를 씌운다 |
| `dust.js` | 발굽 먼지와 흙덩이 |
| `clash.js` | 쇠붙이가 부딪칠 때의 불똥. `amount` 로 양을 정한다 |
| `camera.js` | 24 · 35 · 50 · 85mm 렌즈 프리셋 |
| `tier.js` | 화질 단계 고르기, 렌더러 열기, 달리는 동안 낮추기 |
| `shade-gl.js`, `shade-gpu.js` | 같은 이름의 재질 함수. WebGL2(GLSL)와 WebGPU(TSL). **한쪽의 값을 고치면 다른 쪽도 고친다** |
| `slots.js` | 2단계에 채울 자리 |
| `detail.js`, `math.js` | 질감 배열, 공통 셈 |

규칙: `three` 말고는 바깥을 부르지 않는다. `Math.random` 을 쓰지 않는다. 같은 시각이면 같은 그림이다(되감기 가능).

## 2. 말 모형(GLB)의 약속

뼈 이름: `root` `hbody` `hrump` `hneck` `hneck2` `hhead`, 앞다리 `FL0~2` `FR0~2`, 뒷다리 `HL0~3` `HR0~3`. 몸은 `body_lod0~2`, 발밑 그림자는 `contact`. `userData` 에 `springs`(갈기·꼬리 사슬)와 `tris`. 앞은 +z, 단위는 m. 만드는 코드는 `assets/three-kingdoms-heroes/tools/horse.py` 이고, 지금 있는 말 네 필을 그대로 불러도 된다.

## 3. 겉면의 약속

정점 속성 `_mat` = (금속, 거칠기, 질감 번호 × 16 + 비단 광택, 접지 음영). 질감 번호: 1 비단, 2 금란, 3~5 갑옷, 6 가죽, 8 털, 10 깃, 12 말 털, 13·14 옷감, 15 칼날.

## 4. 쓰는 법

    import { chooseTier, openStage, goldenHour, lightRig, Horse, hoofTracks, hoofPrints, makeDust, makeSparks, makeRig } from '…/cavalry/index.js';
    const { renderer, shade, tier, canvas } = await openStage(document.querySelector('canvas'), await chooseTier());
    const golden = goldenHour({ elevation: 16 }), light = lightRig({ scene, renderer, golden, shade, shadow: tier.shadow });
    const horse = new Horse(gltf, { material: shade.litSurface(detail, light.rim) });
    // 기수마다 길: at(t, out) → { x, y, z, h 방향, v 속력, ph 보폭 위상, turn }
    const riders = [{ hs: horse, s: {}, at }], tracks = hoofTracks({ riders, ground, duration, shade });
    const dust = makeDust({ hits: tracks.hits, sun: golden.dir, ground, ...tier.dust, shade });
    const sparks = makeSparks({ events: [{ t, p, a, d }], shade });       // 기본 50% 축소
    const rig = makeRig({ riders: { id: rider }, events, ground, sun: golden.dir, center, duration, track, close });
    const shot = rig.get('50', t, camera.aspect);                          // { p 자리, l 초점, f 세로 화각 }

묶지 않고 쓸 때는 import map 으로 `three` 를 `assets/usan-world/vendor/three-r188/three.js`, `three/webgpu` 를 같은 폴더의 `three-webgpu.js` 로 잇는다. 삼국지 팩의 `tools/bundle.mjs` 도 그 사본을 부른다.

## 5. 화질 단계

| 단계 | 언제 | 그림자 | 먼지 | 모형을 낮추는 거리(기수) |
|---|---|---:|---:|---|
| `ultra` | WebGPU 를 쓸 수 있는 컴퓨터 | 4096 | 1,100 | 7 / 32m |
| `high` | WebGL2 컴퓨터 | 2048 | 760 | 5.2 / 24m |
| `mobile` | 휴대폰·태블릿(WebGL2) | 1024 | 260 | 2.6 / 11m |

- WebGPU 는 소프트웨어 어댑터, 텍스처 한도 8192 미만, 코어 4개 미만이면 쓰지 않는다(`core.js` 의 기준과 같다). 열린 뒤에도 시험 칠이 화면에 나오지 않으면 WebGL2 로 되돌아가고, 도중에 장치를 잃으면 `onBroken` 을 부른다.
- 프레임 시간의 중앙값이 21ms 를 넘으면 화면 배율(1.5 → 1.0) → 모형 단계 → 그림자 지도 차례로 낮춘다.

## 6. 2단계에 채울 자리

`new Horse(gltf, { material, slots: { anatomy, hoof, hair } })`. 지금은 모두 비어 있고, 비어 있으면 움직임이 1단계와 완전히 같다. 부르는 시점과 인자는 `slots.js` 첫머리에 있다.

## 7. 검사

    export NODE_PATH="$WORK/node_modules"          # npm i three@0.188 esbuild
    "$WORK/node_modules/.bin/esbuild" tools/test-cavalry.mjs --bundle --platform=node --format=esm --outfile="$WORK/tc.mjs"
    node "$WORK/tc.mjs" . ../../three-kingdoms-heroes/models/horse_liu.glb

삼국지 코드 없이 둥글게 도는 말 한 필을 돌려 바깥 의존 0, 2단계 자리의 무해함, 먼지·불꽃의 되감기, 불꽃 축소율, 해의 고도, 렌즈 화각을 본다.
