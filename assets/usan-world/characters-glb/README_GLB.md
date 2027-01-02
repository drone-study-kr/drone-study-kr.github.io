# GLB 캐릭터·모션 교체 슬롯 (`assets/usan-world/characters-glb`)

`.glb` 파일을 `assets/models/`에 넣으면 그 인물이, 없으면 절차적 모델이 같은 방법으로 재생된다. 데모는 `demo-glb.html`이다.

## 1. 파일 바꾸기 (3단계)

1. 아래 이름 그대로 `assets/models/`에 덮어쓴다. 지금 들어 있는 156바이트 파일은 빈 자리 표시다.

   | 자리 | 파일 | 기본 무기 |
   |---|---|---|
   | 고대 보병 | `ancient-infantry.glb` | 창 |
   | 중세 보병 | `medieval-infantry.glb` | 창 |
   | 초원 기병 | `steppe-cavalry.glb` | 칼 |
   | 근현대 보병 | `modern-infantry.glb` | 총검 |
   | 말(모두 함께 씀) | `horse.glb` | |

2. `assets/models/manifest.json`의 같은 줄에 `license`, `source`, `redistributable`을 적고 `v`를 1 올린다.
3. 점검한다. 🔴이 나오면 커밋하지 않는다.

   ```
   node assets/usan-world/characters-glb/tools/check-glb.mjs
   ```

커밋하기 전에 먼저 보고 싶으면 데모의 `[내 GLB]`로 파일을 고른다. 저장하지도 보내지도 않고 그 화면에서만 8종을 재생한다.

## 2. 라이선스 — 먼저 확인할 것

**이 저장소는 공개 저장소다. `.glb`를 커밋하는 것이 곧 원본 파일을 배포하는 것이다.** 그래서 "작품에 써도 됨"만으로는 부족하고 "원본을 다시 배포해도 됨"이어야 한다.

| 칸 | 적는 것 |
|---|---|
| `license` | `CC0-1.0`, `MIT`, `CC-BY-4.0` 같은 이름 |
| `source` | 받은 곳의 주소 |
| `redistributable` | 원본 재배포가 되면 `true`, 아니면 `false` |
| `author` · `changes` | 만든이, 고친 내용. CC0가 아니면 `author`는 꼭 적는다 |

세 칸이 비었거나 `redistributable`이 `true`가 아니면 공개 주소에서는 그 파일을 쓰지 않고 절차적 모델이 선다. `localhost`에서는 콘솔 경고만 내고 재생한다.

| 공급처 | 조건 | 쓸 수 있나 |
|---|---|---|
| [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) · [2](https://quaternius.com/packs/universalanimationlibrary2.html) | CC0 | 예 |
| [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) | 모형·뼈대·동작 CC0 | 예(표본으로 넣어 둠) |
| [CMU 모션캡처](https://mocap.cs.cmu.edu) | 모든 용도 무료. 자료 자체를 되파는 것은 금지 | 예. 실제 모션캡처. 사람 모형에 입혀 GLB로 바꿔야 한다 |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT로 공개 | 저작권 문구를 함께 둔다. 받는 시점의 `LICENSE`를 확인한다. 근현대 인물 |
| [Mixamo](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400) | 작품에는 무료로 쓸 수 있으나 인물·동작 원본 파일 배포 금지 | **아니요.** 영상으로 렌더링할 때만 쓰고 이 저장소에는 올리지 않는다 |

2027-01-02에 확인했다. 받기 전에 원문을 다시 본다.

## 3. 파일 만들기

| 항목 | 기준 |
|---|---|
| 크기 | 1~3 MB |
| 삼각형 | 1만~4만. 원경용은 자동으로 줄이므로 따로 만들지 않는다 |
| 재질 | 1~3개 |
| 그림 | 1024px 이하 WebP·JPG·PNG. KTX2는 읽지 못한다 |
| 압축 | Meshopt(권장) 또는 Draco |
| 키·방향·단위 | 자동으로 맞춘다 |

```
npx @gltf-transform/cli optimize 원본.glb ancient-infantry.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false
```

### 동작 이름

파일 안의 동작 이름을 아래와 같이 지으면 바로 연결된다. `Armature|Walking|Layer0` 같은 이름도 알아본다. 어느 동작이 어느 칸에 들어갔는지는 점검 도구가 보여 준다.

| 칸 | 뜻 | 되풀이 |
|---|---|---|
| `idle` | 대기 | ● |
| `walk` · `run` | 걷기 · 달리기 | ● |
| `disembark` | 상륙정 하차 | |
| `spear_thrust` | 창 찌르기 | |
| `sword_slash` | 칼 휘두르기 | |
| `hit_recoil` | 피격·충돌 반동 | |
| `cavalry_gallop_slash` | 기마 질주 베기(말 탄 사람의 동작) | ● |

말 파일은 `idle`, `walk`, `gallop` 세 개다.

**8종이 다 없어도 된다.** 빠진 동작은 절차적 동작을 그 인물의 뼈대에 옮겨 채운다. Mixamo, Unreal, VRM, Rigify, Blender, CMU BVH의 뼈 이름을 알아본다.

### 매니페스트에 더 적을 수 있는 것

| 칸 | 예 | 언제 |
|---|---|---|
| `clips` | `{ "run": "Sprint_02" }` | 다른 동작이 연결됐을 때 |
| `clipFiles` | `{ "walk": "walk-only.glb" }` | 동작이 파일마다 따로 있을 때. 뼈 이름이 같아야 한다 |
| `speeds` | `{ "run": 4.2 }` | 잰 빠르기(m/초)가 맞지 않을 때 |
| `bones` | `{ "handR": "Wrist_R" }` | 뼈 이름을 알아보지 못할 때 |
| `yaw` · `scale` | `180` · `0.01` | 방향이나 크기가 어긋날 때. 무기를 세워 든 모형은 키가 잘못 재진다 |
| `arm` | `spear` `sword` `rifle` `none` | 쥐여 줄 무기. 모형에 무기가 있으면 `none` |
| `grip` | `{ "rot": [0, 20, 0], "pos": [0, 0, 0.02], "steady": true }` | 쥔 각도(도)와 자리(m)를 고칠 때 |
| `seat` | `[0, 1.42, -0.05]` | 말 안장 자리를 직접 정할 때 |

## 4. 작품에 붙이기

```js
import * as THREE from '/assets/usan-world/vendor/three-r188/three.js';
import { createCharacters, SilhouetteCamera, silhouetteLight } from '/assets/usan-world/characters-glb/index.js?v=2';

const chars = createCharacters(THREE, renderer);          // tier 를 비우면 기기에 맞춘다

// 한 사람
const man = await chars.actor('ancient-infantry'); scene.add(man.root);
man.setSpeed(1.4);                                         // 서기 · 걷기 · 달리기는 빠르기에 맞춰 저절로 바뀐다
man.play('spear_thrust', { fade: .2, then: 'idle' });      // crossFadeTo, 0.15~0.3초
man.root.position.z += man.update(dt);                     // 돌려받은 만큼만 옮기면 발이 미끄러지지 않는다

// 군중 300명
const crowd = await chars.crowd('steppe-cavalry', 300, { speed: 9 }); scene.add(crowd.group);
crowd.update(dt, camera, innerHeight); crowd.pace(frameMs); // 느리면 근경 수부터 줄인다
crowd.play(crowd.units[0], 'hit_recoil');
crowd.playAll('sword_slash', { spread: 1 });                 // 1초 안에서 저마다 다른 때에
```

- `three.js`는 부르는 쪽이 넘긴다. r188에서만 확인했다. `WebGLRenderer` 전용이다.
- 땅 높낮이는 `ground: (x, z) => 높이`, 방향 바꾸기는 `unit.steer = (u, dt) => { u.yaw += … }`.
- 파일을 고치면 `index.js`를 부르는 주소의 `?v=`를 올린다.

### 경사와 움직이는 발판

```js
const crowd = await chars.crowd('modern-infantry', 90, { ground: (x, z) => 땅높이 });
const deck = crowd.addPlatform(new Platform(THREE, 배, { deck: (x, z) => 갑판높이 }));   // 배 좌표. 밖이면 null
crowd.board(unit, deck, 0, 2.6);                 // 배 좌표로 태운다
배.position.z += 1; deck.update(dt); crowd.update(dt, camera, innerHeight);   // 배를 먼저 옮긴다
```

- 탄 사람은 배 좌표로 걷는다. 갑판 끝을 넘거나 땅이 갑판보다 높아지는 선에서 세계 좌표로 갈아타며, 그 장의 자리·방향·빠르기를 그대로 이어받는다.
- 가까운 사람은 다리를 다시 굽혀 발을 땅에 붙이고(Foot IK), 원경은 셰이더에서 발밑만 기울기에 맞춘다. 말은 몸통째 기운다.
- 상륙 장면을 통째로 쓰려면 `src/landing.js`의 `craft`, `storm`. 혼자 선 인물은 `man.plant((x, z) => 땅높이, dt)`.
- `deck`과 `ground`는 그리는 모형과 같은 식에서 값을 내야 발이 뜨지 않는다.

### 말과 기수

말은 빠르기만 보고 서기·걷기·질주를 고르고, 기수는 `안장 층(골반·다리) + 동작 층(허리 위)`으로 따로 움직인다. 그래서 멈춘 말 위에서도 찌르고 맞을 수 있다.

```js
const crowd = await chars.crowd('steppe-cavalry', 120, { mounted: true, slot: 'ride', speed: 0 });
crowd.units.forEach((u) => { u.speed = 9; });  crowd.playAll('spear_thrust', { spread: .8 });
```

### 기존 절차적 인물로 fallback 하기

`assets/characters-aaa`가 `main`에 합쳐진 뒤 매니페스트의 `fallback`을 아래처럼 바꾸면, 빈 자리에 그 인물이 서서 같은 8종을 한다. 지금은 `main`에 없어 404가 나므로 기본 모델로 두었다.

```json
"fallback": { "module": "adapters/characters-aaa.js", "look": "steppe", "role": "mongol-cavalry" }
```

다른 모델은 `createCharacters(THREE, renderer, { fallback: async (THREE, entry) => ({ scene, animations: [], bones }) })`로 넘긴다.

## 5. 거리 단계와 카메라

| | 휴대폰 | PC |
|---|---|---|
| 전체 모션(GLB) | 키가 화면에서 64px 이상, 6명까지 | 72px 이상, 24명까지 |
| 원경 인스턴스 | 약 500삼각형, 인물 종류마다 그리기 1회 | 약 900삼각형, 1회(그림자 포함 2회) |
| 그림자 | 발밑 그늘 | 실시간 |

원경 모양은 넣은 GLB에서 자동으로 만든다. 색과 동작, 무기까지 옮기므로 단계가 바뀌어도 걸음이 이어진다.

`SilhouetteCamera`는 사람 키가 화면 높이의 36%를 넘게 다가가지 못하고, 6.5m보다 가까워지지 않는다. `silhouetteLight`는 무리 뒤에서 비추는 해다.

## 6. 검사

```
python3 -m http.server 8123 &
python3 assets/usan-world/characters-glb/tools/verify.py
```

| 보는 것 | 기준 | 2027-01-02 잰 값 |
|---|---|---|
| 경사 20°까지 디딘 발과 땅 | 10mm 이하 | 2.6mm (Foot IK를 끄면 124mm) |
| 상륙정 좌표 인계 | 1mm 이하 | 0mm |
| 내리는 순간 한 장 사이 빠르기 변화 | 20mm 이하 | 9.4mm, 30cm 턱에서 16.3mm |
| 안장과 골반의 간격 | 5mm 이하 | 0mm |
| 같은 위상으로 움직이는 몫(300명) | 25% 이하 | 10% |
| T-pose 노출 | 0장 | 0장 |
| 저장소 물리 검사 G01~G15 | 차단·경고 0 | 0 (그림자·재질 등 재지 않은 것은 미검사) |

일부러 기수를 6cm 띄운 예, 모두 발을 맞춘 예, T-pose로 되돌린 예를 함께 돌려 검출기가 살아 있는지도 본다. 화면 속도는 재지 않는다.

T-pose는 세 단계로 막는다: 바인드 자세뿐인 동작은 버리고, 한쪽 동작에만 있는 뼈는 모든 동작에 채우며, 쓸 동작이 없는 파일은 절차적 모델로 바꾼다.

## 7. 짜임

| 파일 | 하는 일 |
|---|---|
| `src/loader.js` | 매니페스트, 압축 풀기, 라이선스, 키·방향·보폭 재기, fallback |
| `src/rig.js` · `src/motions.js` | 뼈 이름 알아보기와 동작 옮기기, 절차적 동작 8종 |
| `src/mannequin.js` · `src/hold.js` | 기본 사람과 말, 무기, 긴 무기 방향 |
| `src/actor.js` | `AnimationMixer`, 전환, 보폭 맞추기 |
| `src/horse.js` | 말의 시계(기수와 따로) |
| `src/foot.js` · `src/platform.js` · `src/landing.js` | Foot IK, 움직이는 발판, 상륙정 장면 |
| `src/far.js` · `src/crowd.js` | 원경 굽기, 거리 단계, 몸 옮기기, 위상 분산 |
| `src/qa.js` · `tools/scene-qa.js` | 안장 간격·T-pose·위상 재기, 저장소 G 검사 자료 |
| `src/camera.js` | 중·원거리 카메라, 역광 |
| `tools/check-glb.mjs` · `tools/verify.py` | 커밋 전 점검, 움직임 측정 |
| `tools/build-vendor.mjs` · `tools/build-sample.mjs` | 해제기와 표본 다시 만들기 |
| `vendor/` | three.js r188 부가 모듈(MIT), meshoptimizer(MIT), Draco 해제기(Apache-2.0) |

표본 `sample-person.glb`와 `sample-horse.glb`는 Mesh2Motion의 CC0 자료다. 모션캡처로 확인된 자료가 아니고, 길을 시험하려고 넣은 나무 인형이라 작품에는 쓰지 않는다.
