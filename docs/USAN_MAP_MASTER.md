# WebGL 지도 마스터 엔진 v2.0

`assets/usan-world/webgl-map-core.js` 하나가 WebGL 지도 16편(한니발 · 나폴레옹 · 바이킹 · 오스만 · 페르시아 전쟁과 기존 11편)의 그림을 모두 그린다. **편마다 따로 고치지 않는다.** 아래 값을 이 파일에서 한 번 바꾸면 16편이 함께 바뀐다.

`core-v3.js`를 쓰는 공개 지도(`*-map.html`) 11편은 다른 엔진이라 이 문서의 범위가 아니다.

전후 비교: [휴대폰](usan-map-master/compare-mobile.jpg) · [PC](usan-map-master/compare-pc.jpg)

## 무엇을 어디서 바꾸나

| 바꿀 것 | 자리 |
|---|---|
| 시간대 프리셋 9종(신규) | `LIGHTS`: dawn · sunrise · morning · noon · afternoon · golden · sunset · dusk · night |
| 장면마다 어느 빛을 쓸지 | `lightFor()`: 제목에 `새벽` `아침` `노을` `밤` 같은 말이 있으면 그 빛, 없으면 낮의 네 빛을 장면 차례로. 편의 이름은 보지 않는다 |
| 주인공 · 환경광 · 그림자 · 윤곽빛(신규) | `ASTRA = { hero, amb, shadow, rim }` |
| 땅과 바다의 빛깔 | `LAND_F` |
| 공기, 구름 그림자 | `living/adapters/globe.js`. `living/`의 바람 식과 무늬, 기기 단계를 지구본의 단위로 옮긴 연결부다 |
| 이름표와 병사 · 배 사이의 여백 | `LIMIT.clear` |
| 경로선이 대열에서 물러나는 폭 | `bodies()`의 `uGb` |
| 제목 · 자막 사이에 장면 담기 | `map.safe(위, 아래)`와 `dist()`의 `pad` |

시험: `?map=hannibal&scene=3&light=dusk`

## 네 가지 결함과 고친 곳

| 결함 | 까닭 | 고친 것 |
|---|---|---|
| 어두운 단색 지형 | 땅의 빛깔이 회갈색 두 가지, 해의 방향도 하나로 고정 | 위도 · 높이 · 얼룩 무늬로 풀빛, 황토, 바위, 만년설을 고른다. 시간대와 3단 공기를 입힌다. 모식이며 그때의 식생을 나타내지 않는다 |
| 병사 · 배를 가리는 이름표 | 어림한 상자 하나를 처음 한 번만 피했고, 지나가는 부대는 보지 않았다 | 그린 이동체 하나하나의 상자를 장마다 재어 벽으로 삼는다. 32곳(8방향 × 4거리)에서 빈자리를 찾고, 없으면 지나갈 때까지 글자가 물러난다. 핀에 부대가 서면 번호가 작은 점으로 접힌다 |
| 대열을 꿰뚫는 길 | 길을 대열의 선두까지 그렸다 | 선두에서 꼬리까지를 알약 꼴로 묶고 그 안에는 길을 그리지 않는다. 제 길도 남의 길도 같다 |
| 위아래 글 잘림 | 해안선과 길이 제목 · 자막을 가로지르고, 카메라가 글의 자리를 몰랐다 | 글 뒤의 선을 지우고 옅은 어둠막을 깐다. 제목의 높이와 그 장면에서 가장 긴 자막의 높이를 재어, 카메라가 그 사이에 장면을 담는다 |

## 신규로 만든 것

`feat/usan-world-rollout-wave1`은 원격에 없었고(2027-01-02 확인), 다른 가지에도 보조광 · 윤곽빛 모듈과 시간대 프리셋이 없었다. `feat/usan-engine-cinematic-core-gpt`의 프리셋 9개는 분야별(고대 · 문학 · 해양 …)이라 쓰임이 다르다. 그래서 둘 다 새로 만들었다.

`그림자 +15~20%`는 **그늘을 그만큼 밝힌다**로 읽었다. 반대로 짙게 하려면 `ASTRA.shadow`를 1보다 작게 한다.

## 검사

```
python3 scripts/map_master_qa.py                  # 5편 × 네 화면. 이름표 · 꿰뚫는 선 · 글 잘림 · 빛 · 한 곳
python3 scripts/map_master_qa.py --selftest       # 기능을 하나씩 꺼서 검사가 잡는지
python3 scripts/history10_maps_qa.py              # 배 · 병사의 자리, 떨림, 메모리, 고증
python3 scripts/webgl_maps_qa.py <편>             # 기존 11편
```

## 합칠 때 살필 것

- `feat/history-10-build-pack2`도 이 코어를 고쳤다(`map.probe`, 배의 몸통 재기, 유적). 합칠 때 `movers()`와 `overlay()`에서 충돌한다.
- `feat/usan-engine-master-sync`는 글과 자료를 잇는 허브(`assets/usan-master/`)로, 이 가지와 다른 일이다. `living/` 폴더는 두 가지가 똑같다.
