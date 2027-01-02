# One Earth 박물관 (시제품)

지구본 자체가 박물관이다. 세계 10대 유적과 백경·노틸러스호 모형 12점, 그리고 유적·명화·문학·전투·과학·탐험 524점을 실제 위도와 경도 위에 세우고, 카테고리와 나라 두 길로 찾아본다.
`museum-lobby/`의 육각 홀을 대신하는 화면이며 그 폴더는 모형을 짓는 작업자(`exhibit-worker.js`)와 미리보기 그림만 빌려 쓴다.
주소를 아는 사람만 들어온다: `noindex`이고 홈, 사이트맵, 검색에 넣지 않았다.

- 열기: 저장소 맨 위에서 `python3 -m http.server` → `/one-earth/`
- 조작: 끌기(모형 카드를 열면 모형을 가운데 두고 돈다), 두 손가락·휠 확대, 방향키와 `+` `-`, `Esc`·뒤로 가기로 창 닫기
- 카드는 카메라가 그 자리에 닿은 뒤에 펼쳐진다(`app.js`의 `arrive`). 날아가는 동안에는 `이동 중 · 가는 곳`만 보이고 끌기와 확대를 받지 않는다
- 모형을 감상할 때는 좌표에 찍은 표시에서 점선을 내어 `실제 위치`(문학은 `작품 속 위치`), 모형에는 `전시용 확대 모형`이라고 적는다. 둘레의 핀과 이름표는 옅어지고, 넓은 화면의 나라 목록은 저절로 접힌다
- 지구본 색: `⚙` 안의 단추 셋. `우주 다크`(기본. `assets/core-v3.js`의 `DARK ATLAS`와 같은 먹빛 땅과 남색 바다, 밤 면 최소 밝기 0.30) · `세계사`(세계사 시리즈 지도의 갈색 대륙, 상아색 해안선, 옅은 영토색. 영토색은 이웃한 나라를 나누어 보이려는 것이고 뜻은 없다) · `컬러`(위성 사진의 어두운 숲과 바다를 밝힌 것, 밤 면 0.32). 좁은 화면에서는 색을 누르면 패널이 색 단추만 남기고 물러나 지구본이 보인다. `localStorage`의 `usannote_oe_color_v1`에 `dark` `atlas` `color`로 기억하고, 앞서 쓰던 값 `1`은 컬러, `0`은 우주 다크, `mono`는 세계사로 읽는다. 값은 `globe.js`의 `SKIN`. 세 색 모두 이름표 명암비 4.5 이상, 핀과 땅 3 이상을 `tools/qa.py`가 화소로 잰다
- 주소: `?lang=` · `?cat=battle` · `?country=IT` · `?item=colosseum` · `?fav=1`(즐겨찾기만) · `?gfx=ultra|std|eco` · `?clean=1` · `?perf=1`(그리는 횟수)
- 즐겨찾기만 보기: `⚙`의 `표시할 항목`. 홈에서 ☆로 담은 작품(`localStorage`의 `usannote_bookmarks_v1`, 작품 단위)을 읽기만 하고, 그 작품에서 온 항목만 남긴다. 홈 카드가 없는 88점(문학 72 · 그림 15 · 만리장성)은 담을 수 없어 `전체`에서만 나온다
- 배경화면 만들기: `⚙`의 단추. 휴대폰 9:16(1080×1920 · 1440×2560), PC 16:9(2560×1440 · 3840×2160) PNG. 표시 스위치 넷(경로 화살표 · 핀과 모형 · 연표 · 우산 마크), 글씨 스위치(`글씨 전체`와 이름표 · 연표 글씨 · `usannote.com`. 모두 끄면 그림에 글이 없다)와 지구본 색 셋, 0.5 · 1 · 2 · 4배속 재생. PNG 는 누른 순간의 장면이다. 잠금화면의 시계와 단추는 미리보기에만 보인다. 설정은 저장하지 않는다
  - 우산 마크는 기본이 켜짐이고 사람의 요청(2027-01-02)으로 끌 수 있다. 지도의 `사진 저장`(S31)에는 끄는 설정이 없다


| 파일 | 하는 일 |
|---|---|
| `SCHEMA.md` · `data/schema.json` | 좌표 메타 표준 `usannote.place/1` |
| `globe.js` | 지구(광선으로 그린 구), 국경, 핀, 근접 8K 조각, 카메라 |
| `models.js` | 모형 12점. 먼 모습은 모두 합쳐 그리기 2번, 고른 한 점은 따로 1~2번 |
| `wallpaper.js` · `wallpaper.css` | 배경화면 창. 처음 열 때만 내려받고 `globe.js`의 지구본 하나를 빌려 그린다 |
| `app.js` · `earth.css` | 두 방향 탐색, 카드, 이름표, 5개국어 |
| `data/items.json` · `text-*.json` | 만든 자료. 손으로 고치지 않는다 |
| `data/routes.json` · `tools/build_routes.py` | 배경화면의 이동 경로 413개. 지도 11편과 명작관 3편의 좌표를 그대로 옮긴다(`--check`) |
| `data/art.json` · `korea-text.json` | 이번에 처음 적은 글(그림 15점, 한국사 34건의 번역). **공개 전에 사람이 확인한다** |
| `tools/build_items.py` · `check_items.py` | 자료 만들기 · 스키마 검사(`--selftest`) |
| `tools/pull_literary.py` | 가지 `feat/literary-atlas`의 문학 장소를 옮긴다 |
| `tools/bake_*.py` · `bake_countries.js` | 지구 그림, 국경(Natural Earth 1:50m) 굽기 |
| `tools/qa.py` | 세 화면 × 5개국어 검사와 `captures/` |
| `tools/qa_wall.py` | 배경화면 창과 즐겨찾기만 보기 검사, `captures/wall-*.jpg` |
| `tools/demo.py` | 시연 영상 `captures/demo.mp4` |

같이 가져온 것: 모형 12점(`feat/museum-lobby-aaa-monuments`), 근접 타일 `assets/earth-tiles/`(`feat/one-earth-remaster`의 것과 같은 파일이라 나중에 합쳐도 충돌하지 않는다).
