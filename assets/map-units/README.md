# map-units

역사 지도 위에서 시대별 부대·함선·공성 무기가 길을 따라 움직이고, 맞붙고, 도시가 지어지는 공용 레이어. 다른 파일은 고치지 않으며 기존 지도에는 아직 연결하지 않았다. 데모는 `demo.html`이다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `surface.js` | 땅 높이, 해안까지 거리, 자리 밀어 넣기(`snap`), 길 만들기(`route`, 물이나 뭍이 막으면 A*로 돌아간다) |
| `models.js` | 모형 29종 × LOD 3단계. 코드로만 만들어 그림 파일이 없다 |
| `units.js` | 군단 배치와 움직임. 종류×LOD마다 `InstancedMesh` 하나, 접지 그림자, 규칙 검사(`audit`) |
| `fx.js` | 화살·돌·포탄, 섬광과 연기, 불꽃, 먼지, 항적, 비행운 |
| `builds.js` | 터 → 비계 → 몸체 → 지붕 → 불빛·연기, 무너짐과 재건. 건물·시설 14종 |
| `world.js` | 데모용 지형판(바다·나무·진군로). 기존 지도에 붙일 때는 필요 없다 |
| `scenes.js`, `demo.js`, `demo.html` | 데모 4장면과 화면 |
| `siege/` | 카르타고 공성전 v2. 아래 '공성전 v2' 참고 |
| `data/regions.js` | 실제 해안선 격자. `tools/bake-regions.py`가 만든다 |
| `tools/check.mjs` | 규칙 검사 `rules`, 프레임 시간 `bench`, 캡처 `shots` |

three.js는 `assets/vendor/three-r170.iife.min.js`를 그대로 쓴다.

## 쓰는 법

```js
const sf    = new MapUnits.Surface(MAPU_REGIONS.carthage);       // 땅
const layer = new MapUnits.Layer(THREE, sf, {dur:60, quality:'standard'});
const fx    = new MapUnits.FX(THREE, layer);
const road  = sf.route([sf.xz(10.06,37.05), sf.xz(10.28,36.87)], 'land');
const rome  = layer.add({unit:'legion', n:150, color:'#c8392b', route:road, cols:6, line:22,
                         keys:[[0,0],[20,1]], deploy:[[14,0],[18,1]], fight:[[20,34]]});
fx.volley({from:rome, to:{x:-10,z:0,r:2}, t0:20, t1:30, per:2.4, kind:'arrow'});
fx.setQuality(layer.Q);                                           // volley 를 모두 적은 뒤 한 번
scene.add(layer.group, fx.group);
// 프레임마다. t 는 장면의 시각(초)
layer.update(t, {p:카메라자리, planes:화면밖판정평면, f:초점거리px}); fx.update(t);
```

- 유닛: `legion phalanx swordsman bowman cavalry galley catapult tower ram` / `horsearcher mongolarcher knight infantry crossbow cog` / `galleon steamer merchant warship tank panzer rifleman grenadier howitzer fighter bomber loco wagon`, 기수 `standard`.
- 모든 자리는 시각 `t`의 함수다. 되감아도 같은 그림이므로 지도의 진행률이나 `audio.currentTime`을 그대로 넣는다.
- 지구본 지도에 붙이려면 `Surface`와 같은 이름의 함수(`height sd normal snap route inside`)를 가진 땅을 그 지도 좌표로 만들어 넘긴다. 이 연결은 아직 하지 않았다.

## 공성전 v2 (`siege/`)

`assets/physics-lite`의 성벽 붕괴·군중과 `assets/characters-aaa`의 인물을 고대 공성전 장면에 합쳤다. 앞 판은 `demo.html?scene=siege0`으로 볼 수 있고, 새 장면을 띄우지 못하는 브라우저는 저절로 앞 판을 보여 준다.

| 파일 | 하는 일 |
|---|---|
| `plan.js` | 배치표: 성벽 꼭짓점, 부대, 투석 시각과 과녁. 지도 1칸 = 4m |
| `sim.js` | 계산: 성벽 907조각과 병사 478명을 1/60초씩 62초 끝까지 굴려 시각표로 적는다(기병 22명은 말을 따라간다). three.js 를 모른다 |
| `clips.js`, `worker.js` | 먼 병사의 동작표, 일꾼 |
| `army.js`, `wall.js` | 병사 500명과 성벽 그리기 |
| `scene.js` | 장면 조립, 카메라, 빛, 검사(`audit`, `stuck`) |

- 물리는 재생 전에 한 번만 계산한다. 화면은 시각표를 읽으므로 되감아도 같은 그림이고, 재생 중 물리 비용이 없다.
- 돌은 무게중심이 받침 안에 들어야 멈춘다. 받침이나 균형을 잃으면 다시 떨어진다. 부스러기를 포함해 조각을 지우지 않는다.
- 화면에서 큰 병사부터 정밀 인물(근경 → 중경 → 가벼운 판)로 그리고, 나머지는 차림 갈래의 윤곽에 저마다의 피부·옷 색·키·어깨·방패 무늬를 입힌다.
- 병력 수, 성벽의 크기와 생김새, 카르타고 병사의 복식은 모식 표현이다. 작품에 쓰기 전에 사람의 고증 확인이 필요하다.

## 규칙

- 땅 유닛은 해안에서 제 반지름만큼 안쪽, 배는 바깥쪽에만 선다. 옮길 수 없으면 그리지 않는다(M01·M02).
- 발과 바퀴 높이는 화면에 그리는 삼각형과 같은 평면에서 읽는다.
- 피와 상처를 그리지 않는다. 물러나는 쪽은 대열이 성기어지며 흙먼지로 사라진다.
- 아직 지나지 않은 진군로는 보이지 않는다.
- 표준/울트라는 부대 수, LOD 거리, 알갱이 수, 그림자 지도를 나눈다. 데모는 느리면 배율 1.5 → 1.0, 그다음 표준으로 스스로 낮춘다.

## 검사

저장소 첫 폴더에서 `python3 -m http.server 8123`을 켜고 `node assets/map-units/tools/check.mjs rules`.

4장면 × 2화질 × 0.5초마다 모든 유닛을 본다: 육지 위 배, 바다 위 병사, 파묻힘, 뜸, 지도 밖, 진행 방향, 되감기 일치. 네 화면 크기 × 5개국어의 글자·단추 넘침과 콘솔 오류도 함께 본다. 공성전은 뜬 돌·사라진 돌·돌에 묻힌 병사·같은 얼굴·발 미끄러짐까지 본다. `SC=siege SIZES=390x844`로 범위를 줄일 수 있다.

## 자료

- 해안선: Natural Earth 1:10m(퍼블릭 도메인), npm `world-atlas`에서 변환.
- 기복: `three-globe` 예제의 저해상 고도 그림으로 큰 높낮이만 잡고, 잔 기복은 절차로 만들었다. 실제 지형도가 아니다.
- 카르타고·아르수프·노르망디의 연대와 지명은 이 저장소의 에피소드와 같은 값이다. 리스본 글은 새로 썼으므로 정식 공개 전에 사람의 사실 확인이 필요하다.
