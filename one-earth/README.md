# One Earth 박물관 (BETA)

지구본 자체가 박물관이다. 세계 10대 유적과 백경·노틸러스호, 루브르의 유리 피라미드 모형 13점, 그리고 유적·박물관·항구·명화·문학·전투·과학·탐험 552점을 실제 위도와 경도 위에 세우고, 카테고리와 나라 두 길로 찾아본다.
`museum-lobby/`의 육각 홀을 대신하는 화면이며 그 폴더는 모형을 짓는 작업자(`exhibit-worker.js`)와 미리보기 그림만 빌려 쓴다.
2027-01-02부터 홈 맨 위 배너로 들어온다. 아직 `noindex`이고 홈 목록, 사이트맵, 검색에는 넣지 않았다.
홈 배너의 지구본은 이 쪽의 `세계사` 색을 `scripts/bake_hero_earth.py`로 구운 `assets/hero-one-earth-map.webp`이고, 글과 여는 주소는 `index.html`의 `usan-hero-show-js`에 있다. 배너에는 항목 수를 적지 않는다.

- 열기: 저장소 맨 위에서 `python3 -m http.server` → `/one-earth/`
- 조작: 끌기(모형 카드를 열면 모형을 가운데 두고 돈다), 두 손가락·휠 확대, 방향키와 `+` `-`, `Esc`·뒤로 가기로 창 닫기
- 카드는 카메라가 그 자리에 닿은 뒤에 펼쳐진다(`app.js`의 `arrive`). 날아가는 동안에는 `이동 중 · 가는 곳`만 보이고 끌기와 확대를 받지 않는다
- 모형을 감상할 때는 좌표에 찍은 표시에서 점선을 내어 `실제 위치`(문학은 `작품 속 위치`), 모형에는 `전시용 확대 모형`이라고 적는다. 둘레의 핀과 이름표는 옅어지고, 넓은 화면의 나라 목록은 저절로 접힌다
- 지구본 색: `⚙` 안의 단추 셋. `우주 다크`(기본. `assets/core-v3.js`의 `DARK ATLAS`와 같은 먹빛 땅과 남색 바다, 밤 면 최소 밝기 0.30) · `세계사`(세계사 시리즈 지도의 갈색 대륙, 상아색 해안선, 옅은 영토색. 영토색은 이웃한 나라를 나누어 보이려는 것이고 뜻은 없다) · `컬러`(위성 사진의 어두운 숲과 바다를 밝힌 것, 밤 면 0.32). 좁은 화면에서는 색을 누르면 패널이 색 단추만 남기고 물러나 지구본이 보인다. `localStorage`의 `usannote_oe_color_v1`에 `dark` `atlas` `color`로 기억하고, 앞서 쓰던 값 `1`은 컬러, `0`은 우주 다크, `mono`는 세계사로 읽는다. 값은 `globe.js`의 `SKIN`. 세 색 모두 이름표 명암비 4.5 이상, 핀과 땅 3 이상을 `tools/qa.py`가 화소로 잰다
- 박물관 12곳: 카드에 개관 연도와 대표 소장품이 나온다. 화살표가 붙은 소장품은 이미 있는 그림이나 유물로 가고, 그 카드에서 박물관으로 돌아온다. 잇는 법은 `SCHEMA.md`
- 주소: `?lang=` · `?cat=battle` · `?country=IT` · `?item=colosseum` · `?gfx=ultra|std|eco` · `?clean=1` · `?perf=1`(그리는 횟수)


| 파일 | 하는 일 |
|---|---|
| `SCHEMA.md` · `data/schema.json` | 좌표 메타 표준 `usannote.place/1` |
| `globe.js` | 지구(광선으로 그린 구), 국경, 핀, 근접 8K 조각, 카메라 |
| `models.js` | 모형 13점. 먼 모습은 모두 합쳐 그리기 2번, 고른 한 점은 따로 1~2번 |
| `louvre.js` | 루브르의 유리 피라미드(유리는 가까운 모습에서 비친다) |
| `model-build.js` · `model-worker.js` | `museum-lobby/exhibit-build.js`에 `louvre.js`를 더해 짓는 작업자. 로비의 파일은 고치지 않는다 |
| `app.js` · `earth.css` | 두 방향 탐색, 카드, 이름표, 5개국어 |
| `data/items.json` · `text-*.json` | 만든 자료. 손으로 고치지 않는다 |
| `data/korea-text.json` | 한국사 34건의 번역 |
| `data/art.json` | 그림 15점. 단일 허브에서 나온다. 손으로 고치지 않는다 |
| `data/museums.json` | 세계 12대 박물관의 좌표, 개관 연도, 대표 소장품(5개국어). 단일 허브에서 나온다. **공개 전에 사람이 확인한다** |
| `data/hub-people.json` | 카드에 붙는 초상화(그 항목이 여는 지도 장면의 위인). 단일 허브에서 나온다 |
| `../assets/hub/hub.json` | 유적·문화재·박물관·항구·명화·초상화의 글과 좌표를 고치는 **단 한 곳**. 고친 뒤 `python3 scripts/hub.py sync`(`docs/UNIFIED_HUB.md`) |
| `tools/build_items.py` · `check_items.py` | 자료 만들기 · 스키마 검사(`--selftest`) |
| `tools/pull_literary.py` | 가지 `feat/literary-atlas`의 문학 장소를 옮긴다 |
| `tools/bake_*.py` · `bake_countries.js` | 지구 그림, 국경(Natural Earth 1:50m) 굽기 |
| `tools/qa.py` | 세 화면 × 5개국어 검사와 `captures/` |
| `tools/thumb.py` | 루브르 카드 그림 `img/ex-louvre.webp` |
| `tools/demo.py` | 시연 영상 `captures/demo.mp4` |

같이 가져온 것: 모형 12점(`feat/museum-lobby-aaa-monuments`, 이 화면이 쓰는 파일만. 로비 화면의 새 전시와 쇼케이스 쪽은 그 가지에 남아 있다), 근접 타일 `assets/earth-tiles/`(`feat/one-earth-remaster`의 것과 같은 파일이라 나중에 합쳐도 충돌하지 않는다).
