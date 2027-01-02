# 공통 엔진

인물과 말, 기마전을 만드는 엔진입니다. 삼국지에 묶인 이름이나 수치는 들어 있지 않습니다. 지금은 이 폴더 안에서만 쓰고, 사이트의 다른 작품은 아직 이 엔진을 부르지 않습니다.

작품은 네 가지만 줍니다.

| 작품이 적는 것 | 이 작품의 예 |
|---|---|
| 사람과 말의 생김새 | `cast/faces.py`, `paints.py`, `heroes.py`, `horses.py` |
| 대본: 누가 언제 어디로 가고, 언제 무기가 맞닿는가 | `src/hulao-script.js` |
| 카메라 컷과 배경 | `src/hulao-cuts.js`, `src/hulao-land.js` |
| 글 5개국어 | `data/hulao.json` |

## 화면 쪽 (`src/`)

| 파일 | 하는 일 |
|---|---|
| `index.js` | `Pack`(모형 불러오기), `Hero`, `Horse`, 사진관 조명 |
| `hero.js` | 숨, 시선, 깜빡임, 팔다리 관절, 손과 자루 |
| `horse.js` | 보행, 속보, 구보, 질주, 앞발 들기, 짧은 털 |
| `springs.js`, `wind.js` | 수염·머리·망토·갈기의 물리, 모두가 함께 읽는 바람 하나 |
| `materials.js` | 쇠와 천, 살갗, 눈, 머리카락, 말 털 |
| `rider.js` | 말 탄 손과 무기. 무기가 제 말의 목과 머리를 비켜 간다 |
| `battle.js` | 대본을 1초에 60번 미리 셈한다. 준비, 충돌, 반동, 회복, 말이 밀리는 정도 |
| `fx.js` | 발자국, 흙먼지, 쇠 불꽃 |
| `sky.js`, `land.js` | 하늘과 먼지 낀 공기, 땅, 먼 산, 군중, 깃발, 풀, 돌 |
| `cameras.js` | 영상 컷, 기수의 눈, 땅에 선 사람, 위에서, 자유 |
| `film.js` | 위의 것을 모아 한 편을 화면에 올린다. 재생 막대, 배속, 장면 글, 시점 저장 |
| `kit.js` | 렌더러, 화질 자동 조절, 5개국어, 단추 숨김 |
| `moves.js` | 대기 동작의 도구와 등록부 |
| `fire.js` | 횃불 |

## 기마전 대본

```js
import { film } from '../engine/src/film.js';
const script = {
  end: 8,                                   // 길이(초)
  ground: (x, z) => 0,                      // 땅 높이
  center: t => [0, 0],                      // 싸움의 가운데. 카메라와 접점이 기준으로 삼는다
  riders: {
    갑: { horse: '말 모형 이름', height: 1.9, at: t => [x, z],     // 시각마다의 자리
         reach: 1.35,                       // 팔과 무기가 닿는 거리(m)
         shaft: [-1.0, 1.35],               // 손에서 잰 자루의 뒤끝과 앞끝
         grab: 1.2,                         // 부딪치는 자리는 손에서 여기까지
         breath: [1.2, 1],                  // 숨의 빠르기와 깊이
         ready: [34, 40, -.26, 1.12, .24],  // 겨눈 자세: 방위, 높이(도), 손 자리 x y z
         look: [[0, '을']],                 // 이때부터 누구를 보는가
         mood(t, m) {}, after(t, o) {}, rear: t => 0 } },          // 없어도 된다
  clash: [[2, '갑', '을', 'cut']],          // 맞닿는 시각, 공격, 방어, 종류(cut, thrust, heavy, pair, feint)
};
film({ script, cuts, land, views, data, base });
```

쌍검은 `pair: true`와 `ready2`를 더합니다. 모형은 `갑_ride.glb`를 부릅니다.
가장 작은 예는 `test/sample.js`입니다. 배경까지 30줄이 안 되고, 두 사람이 8초 동안 네 번 맞부딪칩니다.

## 모형 쪽 (`tools/`)

`CAST`에 작품의 `cast` 폴더를 적고 부릅니다.

    CAST=../../cast FAST=1 python3 build.py liubei     # 미리 보기(약 40초)
    CAST=../../cast python3 build.py liubei            # 완성(약 4분)
    CAST=../../cast python3 build_horse.py

새 인물은 `faces.py`에 얼굴 한 줄, `paints.py`에 살빛과 눈빛 한 줄, `heroes.py`에 함수 하나입니다. `face.py`의 `BASE`에 적힌 수치 60여 개 가운데 다른 것만 적습니다. 수염이 없는 얼굴은 `taper`, `soft`, `mentum`으로 턱과 입을 다듬습니다. 상투머리는 `Head.pulled`, 늘어뜨린 머리는 `hairlock`, 수염은 `tash`, `jawbeard`, `groom`을 씁니다.

## 시험

- `test/contact.js`: 무기 접점의 오차, 손과 자루, 발과 등자, 무기가 몸과 말을 뚫은 프레임 수를 잽니다. 대본을 고치면 다시 돌립니다.
- `test/sample.js`: 이 작품의 대본 없이 엔진만으로 도는지 봅니다.

## 지킬 것

- 모든 것은 시각 하나로 정해집니다. `Math.random()`이나 지난 프레임에 기대는 사건을 넣으면 되감기와 느린 재생에서 어긋납니다.
- 이름, 날짜, 글은 엔진에 적지 않습니다.
- `useAir()`는 재질을 만들기 전에 한 번만 부릅니다(`film.js`가 부름).
