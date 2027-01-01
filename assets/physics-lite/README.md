# 초경량 절차적 3D 물리 4종

외부 물리 엔진과 WASM 없이 도는 계산 모듈입니다. 모듈끼리 서로 기대지 않으므로 필요한 파일 하나만 불러도 됩니다. 결과는 `Float32Array`에 쓰므로 three.js의 `InstancedMesh`와 `BufferGeometry`에 그대로 넣을 수 있고, 다른 렌더러에서도 씁니다.

| 파일 | 하는 일 | 전역 이름 |
|---|---|---|
| `boids.js` | 보병, 기병, 전차의 대열 유지, 장애물 회피, 충돌과 밀려남 (Spatial Hash) | `UsanPhysics.Boids` |
| `cloth.js` | 깃발, 망토, 돛, 천막과 전역 바람 | `UsanPhysics.Cloth`, `UsanPhysics.Wind` |
| `buoyancy.js` | Gerstner 파도, 네 점 부력, 선수 물보라 | `UsanPhysics.Waves`, `Ship`, `Spray` |
| `debris.js` | 성벽, 탑, 통나무집의 붕괴와 파편, 흙먼지 | `UsanPhysics.Debris` |
| `demo.html`, `demo-models.js` | 독립 데모와 데모용 모형. 검색에 걸리지 않는 쪽(`noindex`) | |
| `test.js` | 수치 검사. `node assets/physics-lite/test.js` | |

쓰는 법은 각 파일 첫머리에 있습니다.

## 데모

저장소 맨 위에서 `python3 -m http.server`를 켜고 `/assets/physics-lite/demo.html`을 엽니다. 저장소의 `vendor/three-r170`, 공용 서명 파일을 읽기만 합니다.

- 주소 값: `?view=all|crowd|cloth|ship|debris`, `?units=60~1000`, `?wind=0~24`, `?wave=0~100`, `?q=low`, `?clean=1`
- 누르기: 땅은 부대 행군, 성은 투석, 바다는 범선 항해. 끌면 돌고 두 손가락이나 휠로 배율
- 콘솔: `PL.bench()`는 500유닛 걸음 시간, `PL.audit()`는 겹침, 고정점, 떠 있는 조각

## 지키는 것

- 군중: 보이는 몸은 충돌 원의 98% 안에 둔다. 새 모형을 넣으면 `Boids.TYPES`의 `r`을 몸에 맞춘다.
- 천: 고정점은 물리로 풀지 않고 붙은 자리를 덮어쓴다. 오차는 언제나 0이다. 붙은 물체가 움직이면 매 프레임 `setMatrix`를 부른다.
- 배: 셰이더에는 반드시 `Waves.GLSL`을 쓴다. 식이 다르면 배가 물에서 뜨거나 잠긴다.
- 붕괴: 조각을 지우지 않는다. 사람과 피는 다루지 않는다.
- 바람 하나(`Wind`)를 천, 물보라, 흙먼지가 함께 쓴다.
