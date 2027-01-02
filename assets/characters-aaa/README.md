# 공용 3D 인물 생성기 (`assets/characters-aaa`)

씨앗(seed) 하나로 얼굴, 체형, 손, 복식, 계급, 낡음, 움직임이 모두 다른 사람을 만든다. 모형 파일과 사진은 쓰지 않는다. 쇼케이스는 `lineup.html`이다.

## 쓰기

```js
import * as THREE from '/assets/usan-world/vendor/three-r188/three.js';
import { CharacterKit } from '/assets/characters-aaa/characters.js?v=1.1';

const kit = new CharacterKit(THREE, renderer);   // tier: 'mobile' | 'desktop' | 'studio'. 비우면 기기에 맞춘다
scene.add(kit.group);
kit.weather = 0.5;                                // 낡음 0~1. 언제든 바꿀 수 있다
kit.world = {
  danger: (x, z) => 0.6,                          // 위험도 0~1
  front:  (x, z) => 20 - z,                       // 전선까지 거리(m)
  steer:  (agent, dt) => 0                        // 이번 장면에 돌릴 각도(라디안)
};
kit.squad(60, 'legio-x', { role: 'rome-soldier' })
   .forEach((d, i) => kit.add(d, { x: i % 10 * 1.2, z: -Math.floor(i / 10) * 1.6 }));

// 매 장면
kit.update(dt, camera);
kit.separate(dt);        // 몸이 겹치지 않게
kit.govern(frameMs);     // 느리면 근경·중경 수를 줄인다
```

- three.js는 부르는 쪽이 넘긴다. r170과 r188에서 확인했다. `WebGLRenderer` 전용이다(재질이 `onBeforeCompile`을 쓴다).
- 한 사람을 정해서 만들 때: `kit.add(kit.dna('씨앗', { role: 'joseon-soldier', rank: 'officer', beard: 'long' }), { x: 0, z: 0, lock: 'command' })`
- 둘이 부축하기: `kit.pair(a, b)`. 정리: `kit.clear()`, 얼굴 칸까지 비우기: `kit.clear(true)`, 끝내기: `kit.dispose()`

## 고를 수 있는 값

| 항목 | 값 |
|---|---|
| `role` | `rome-soldier` `carthage-soldier` `rome-citizen` `mongol-cavalry` `joseon-soldier` `joseon-merchant` `egypt-worker` `egypt-priest` `modern-soldier` `modern-sailor` `explorer` |
| `rank` | 로마 `legionary` `optio` `centurion` · 카르타고 `private` `officer` · 몽골 `trooper` `mingghan` `tumen` · 조선 `private` `armored` `officer` · 20세기 `private` `sergeant` `officer` `medic` |
| `face` 3 · `tone` 8 | `round` `angular` `long` · 0~7 |
| `eye` 6 · `brow` 6 · `nose` 4 | `almond` `round` `mono` `deep` `hooded` `downturned` · `straight` `arched` `bushy` `thin` `angled` `sparse` · `straight` `aquiline` `broad` `button` |
| `beard` 6 · `hair` 8 | `none` `stubble` `mustache` `goatee` `full` `long` · `shaved` `crop` `curly` `parted` `slick` `topknot` `braids` `long` |
| `expr` 4 | `calm` 평온 · `focus` 집중 · `shout` 함성 · `weary` 피로 |
| `prop` | `spear` `lance` `trident` `sword` `sabre` `hwando` `vitis` `staff` `pole` `mallet` `oar` `rifle` `crossbow` `bow` `scroll` `lantern` `none` |
| 상태(`state`, `lock`) | `sprint` `patrol` `crawl` `cover` `retreat` `command` `carry`, 그리고 `idle`, 짝 전용 `assist` `assisted`, 부르는 쪽이 정하는 자세 `march` `fight` `shoot` `ride` |
| 그 밖 | `sex` `age` `height` `shoulder`(0.92~1.08) `emblem`(0~3) `era`(`ww2` `ww1`) `bare`(쓰개 없음) |

적지 않은 값은 씨앗이 정한다.

## 짜임

| 파일 | 하는 일 |
|---|---|
| `src/dna.js` | 씨앗 → 한 사람의 모든 값. `squad()`는 가까운 사람끼리 닮지 않게 다시 뽑는다 |
| `src/head.js` `src/face-paint.js` `src/hair.js` | 두개골부터 빚는 얼굴, 캔버스 살결과 눈썹, 머리와 수염 |
| `src/hand.js` | 손가락 14마디를 자루 굵기에 맞춰 닿을 때까지 굽히고 살을 입힌다 |
| `src/rig.js` `src/body.js` `src/outfit.js` `src/props.js` | 뼈대 26개, 몸과 옷감, 시대별 복식과 계급, 소품 |
| `src/pose.js` `src/behavior.js` | 자세 풀이, 행동 상태 기계 |
| `src/kit.js` `src/tiles.js` | 재질 하나와 결 아틀라스, 낡음 셰이더, 휘장 |
| `src/crowd.js` `src/worker.js` | 거리 단계, 얼굴 아틀라스, 백그라운드 생성 |
| `tools/verify.mjs` `tools/capture.py` | 숫자 검사, 촬영 |

거리 단계는 셋이다. 근경(4만 8천~9만 6천 삼각형)과 중경(1만 4천~2만 6천)은 한 사람이 그리기 1회이고 재질을 함께 쓴다. 원경(1천~2천)은 같은 차림끼리 한 번에 그린다. 세 단계가 같은 뼈대와 자세를 쓰므로 바뀌는 순간에도 걸음이 이어진다.

`src/`를 고치면 `characters.js`를 부르는 주소의 `?v=`를 올리고 `node assets/characters-aaa/tools/verify.mjs`를 돌린다.

## 고증 메모 — 사람의 확인이 필요한 것

장면 이해를 돕는 모식이다. 작품에 쓰기 전에 아래를 확인한다.

- 몽골 천호장·만호장의 깃장식 차이는 계급을 알아보게 하려고 정한 것이고, 정해진 계급 표지였다는 근거를 확인하지 않았다.
- 카르타고 병사의 아마포 흉갑, 청동 투구, 둥근 방패와 색은 모식 차림이다. 특정 부대의 제식이 아니다.
- 로마 방패 문양 4종은 번개·날개 모티프를 새로 그린 것이며 특정 군단의 문양이 아니다.
- 조선 갑사와 장수의 구분은 두정갑의 색, 어깨 장식, 투구 장식으로 단순하게 나타냈다.
- 20세기 군인은 어느 나라의 군복도 아닌 일반형이다. 계급장도 일반적인 갈매기꼴과 막대 모양이다.
