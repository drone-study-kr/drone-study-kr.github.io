# 디지털 박물관 로비 (시제품)

우산노트 작품 29편을 직접 걸어 다니며 보는 3D 홀. 이 폴더 안에서만 돌아가며 기존 쪽은 바꾸지 않는다.
주소를 아는 사람만 들어온다: `noindex` 이고 홈, 사이트맵, 검색에 넣지 않았다.

- 열기: 저장소 맨 위에서 `python3 -m http.server` → `/museum-lobby/`
- 조작: `W A S D`·방향키(Shift 달리기), 끌기, 휠 / 조이스틱, 화면 밀기, 바닥 누르기. `L` 밤의 서재, `1`~`6` 구역, `Enter` 앞 작품, `Esc` 닫기
- 주소: `?lang=` · `?work=ww2-map` · `?night=1` · `?gfx=ultra|std|eco` · `?clean=1`
- 색은 `assets/theme-map.json`, 제목과 소개는 `assets/search/`, 연도는 `assets/home-timeline.json` 에서 읽는다. 여기에 따로 적지 않는다
- 공개된 작품만 건다. `theme-map.json`에 있어도 `assets/shell/next-works.json`에 없는 작품은 나오지 않는다

| 파일 | 하는 일 |
|---|---|
| `lobby.js` | 걷기, 카드, 밤의 서재, 5개국어, ⚙ 패널 |
| `hall.js` | 육각 홀, 조명, 바닥 반사, 책장, 홀로그램 지구본 |
| `objects.js` | 받침 위 미니 모형 12점 (모두 코드로 만든 것) |
| `globe-data.js` | 해안선. `node museum-lobby/tools/build_globe.js` 로 만든다 (Natural Earth, 공유 저작물) |
| `tools/qa.py` | 실제 키보드·마우스·터치 검사와 `captures/` 화면 |
| `tools/build_single.py` | 미리보기용 한 파일 묶기 |
