# 다른 작품에 쓰는 법

공통 모듈은 삼국지에 묶여 있지 않습니다. 로마, 몽골, 한국사, 나폴레옹 전쟁 편에서도 같은 순서로 씁니다.

| 모듈 | 하는 일 | 새 작품에서 바꿀 것 |
|---|---|---|
| `tools/sdf.py`, `face.py` | 얼굴 조각. 수치 40여 개로 사람을 구분 | `FACES`에 한 줄 |
| `tools/hand.py` | 엄지와 네 손가락이 자루를 감아쥔 손 | 자루 반지름 `rs` |
| `tools/body.py` | 뼈대, 소매, 갑옷판, 치마, 망토, 장화 | 색과 질감(`Mat`), 판의 각도 |
| `tools/horse.py` | 말과 마구 | `HORSES`에 한 줄 |
| `src/hero.js` | 숨, 시선, 깜빡임, 두 관절 IK | `moves.js`에 동작 하나 |
| `src/horse.js` | 보행, 속보, 구보, 질주, 앞발 들기 | 없음 |
| `src/springs.js` | 수염, 망토, 갈기의 바람과 관성 | 없음 |
| `src/battle.js` | 시각표로 정하는 길과 공방 | `PATH`, `CLASH` |
| `src/cameras.js` | 시점 전환 | `CUTS` |

## 새 인물 한 명

1. `face.py`의 `FACES`에 얼굴 수치를 적는다. 적지 않은 값은 `BASE`를 따른다.
2. `heroes.py`에 함수 하나를 만들고 `cfg`에 키, 체격, 자세(손 자리와 자루 방향), 얼굴 채색을 적는다. 손이 닿지 않으면 만들 때 경고가 나온다.
3. `python3 tools/build.py <id>` → `node pack.mjs` → `moves.js`에 대기·시그니처 동작.

## 페이지에서 불러오기

    import { HeroPack, T } from './dist/index.js';
    const pack = new HeroPack({ base: '/assets/three-kingdoms-heroes/' });
    const hero = await pack.load('guanyu');  scene.add(hero.group);
    // 매 프레임
    hero.setLod(1); hero.update(dt);         // hero.signature() 로 시그니처 동작

`dist/`에는 three.js r188이 함께 들어 있습니다. 이미 three.js를 부르는 편에서는 `src/`를 그 편의 묶음에 넣어 한 벌만 쓰게 합니다.

## 언어 더하기

`data/*.json`의 언어 칸과 `src/kit.js`의 `LANGS`에 코드를 더합니다(`es`, `pt`, `fr`도 같은 방식).
