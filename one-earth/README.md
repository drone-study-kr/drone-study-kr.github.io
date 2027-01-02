# One Earth 박물관 (시제품)

지구본 자체가 박물관이다. 세계 10대 유적, 판테온, 에펠탑, 백경·노틸러스호 모형 14점, 그리고 유적·명화·박물관·문학·전투·과학·탐험 533점을 실제 위도와 경도 위에 세우고, 탐험과 여행 두 모드로 본다.
`museum-lobby/`의 육각 홀을 대신하는 화면이며 그 폴더는 모형을 짓는 작업자(`exhibit-worker.js`)와 미리보기 그림만 빌려 쓴다.
주소를 아는 사람만 들어온다: `noindex`이고 홈, 사이트맵, 검색에 넣지 않았다.

- 열기: 저장소 맨 위에서 `python3 -m http.server` → `/one-earth/`
- 조작: 끌기(모형 카드를 열면 모형을 가운데 두고 돈다), 두 손가락·휠 확대, 방향키와 `+` `-`, `Esc`·뒤로 가기로 창 닫기
- **탐험 모드**(기본): 시간이 중심이다. 연도 재생 바의 ▶를 누르면 기원전 3000년부터 사건의 핀이 그해에 나타난다. 대표 유적 모형은 어느 카테고리에서도 남는다. 공사 구간(막대의 금색)에 들면 그 자리로 날아가 착공에서 완공까지 짓는다
- **여행 모드**: 장소가 중심이다. 문화재·명화·박물관·랜드마크를 하나씩, 또는 `전체`로 한 번에 켜고 끈다. 고른 모드와 층은 `usannote_oe_mode_v1`, `usannote_oe_layers_v1`에 기억한다
- **건설 과정**: 기자 대피라미드, 파르테논, 콜로세움, 판테온, 노트르담, 에펠탑. 카드의 `건설 과정 보기`로 열고, 연도 막대와 네 단계(기단 → 골조·기둥 → 외벽·지붕 → 완공)로 옮겨 본다. 완공 모습은 처음 지었을 때이고, `지금 모습`을 누르면 지금의 모형으로 돌아간다
- 주소: `?lang=` · `?mode=explore|travel` · `?layers=heritage,art,museum,landmark` · `?item=eiffel&build=1` · `?cat=battle` · `?country=IT` · `?item=colosseum` · `?gfx=ultra|std|eco` · `?clean=1` · `?perf=1`(그리는 횟수)

- 지구본의 색: 기본은 다크 톤(`assets/core-v3.js`의 `DARK ATLAS`와 같은 먹빛 땅, 남색 바다)으로 고정이고, `⚙`의 `컬러 지구본` 스위치를 켜면 위성 컬러다. `localStorage`의 `usannote_oe_color_v1`(`1` 켜짐, `0` 꺼짐, 없으면 꺼짐)에 기억한다. 두 상태 모두 이름표 명암비 4.5 이상, 핀과 땅 3 이상을 `tools/qa.py`가 화소로 잰다

| 파일 | 하는 일 |
|---|---|
| `SCHEMA.md` · `data/schema.json` | 좌표 메타 표준 `usannote.place/1` |
| `globe.js` | 지구(광선으로 그린 구), 국경, 핀, 근접 8K 조각, 카메라 |
| `models.js` | 모형 14점. 먼 모습은 모두 합쳐 그리기 2번, 고른 한 점은 따로 1~2번 |
| `construct.js` | 건설 과정을 그린다. 지은 정도 p(0~1) ↔ 연도, 아직 놓이지 않은 삼각형은 부르지 않는다 |
| `construct-sites.js` | 건설 과정이 있는 모형 6점의 모양과 '무엇이 언제 놓이는가'. 노트르담은 `assets/monuments/aaa`의 모형에 때만 더한다 |
| `construct-build.js` · `construct-worker.js` | 위의 것을 작업자에서 묶고, 단계마다 그늘과 해를 따로 셈한다 |
| `data/build.json` | 착공·완공 연도와 단계 글 5개국어. 2027-01-02 사람이 승인했다. 바꿀 때는 다시 승인받는다 |
| `app.js` · `earth.css` | 두 방향 탐색, 카드, 이름표, 5개국어 |
| `data/items.json` · `text-*.json` | 만든 자료. 손으로 고치지 않는다 |
| `data/art.json` · `korea-text.json` | 이번에 처음 적은 글(그림 15점, 한국사 34건의 번역). **공개 전에 사람이 확인한다** |
| `tools/build_items.py` · `check_items.py` | 자료 만들기 · 스키마 검사(`--selftest`) |
| `tools/pull_literary.py` | 가지 `feat/literary-atlas`의 문학 장소를 옮긴다 |
| `tools/bake_*.py` · `bake_countries.js` | 지구 그림, 국경(Natural Earth 1:50m) 굽기 |
| `tools/qa.py` · `qa_build.py` | 세 화면 × 5개국어 검사와 `captures/`. `--only=build`는 모드·연도 재생·건설 과정만 |
| `tools/demo.py` | 시연 영상 `captures/demo.mp4` |

## 건설 과정의 연도

- 착공과 완공 연도만 자료에 있는 값이다. 단계 사이의 연도는 둘 사이를 고르게 나눈 추정이며 카드에 그렇게 적는다. 에펠탑만 단계가 끝난 날이 전해져 그 날짜에 맞춘다(`dates`).
- 비계, 기중기, 피라미드의 경사로는 공사를 알아보게 하는 모식이다. 실제 자리와 수가 아니다.
- 완공 연도는 `items.json`의 `year`와 같아야 한다(`check_items.py`가 본다).

같이 가져온 것: 모형 12점(`feat/museum-lobby-aaa-monuments`), 근접 타일 `assets/earth-tiles/`(`feat/one-earth-remaster`의 것과 같은 파일이라 나중에 합쳐도 충돌하지 않는다).
