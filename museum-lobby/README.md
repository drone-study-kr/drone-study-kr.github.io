# 디지털 박물관 로비 (시제품)

우산노트 작품 29편을 직접 걸어 다니며 보는 3D 홀. 이 폴더 안에서만 돌아가며 기존 쪽은 바꾸지 않는다.
주소를 아는 사람만 들어온다: `noindex` 이고 홈, 사이트맵, 검색에 넣지 않았다.

- 열기: 저장소 맨 위에서 `python3 -m http.server` → `/museum-lobby/`
- 조작: `W A S D`·방향키(Shift 달리기), 끌기, 휠 / 조이스틱, 화면 밀기, 바닥 누르기. `L` 밤의 서재, `1`~`6` 구역, `Enter` 앞 작품, `Esc` 닫기
- 주소: `?lang=` · `?work=ww2-map` · `?night=1` · `?gfx=ultra|std|eco` · `?clean=1` · `?perf=1` 성능 표시 · `?work=colosseum` 중앙 전시품 · `?lod=0|1|2` 단계 고정(점검용)
- 색은 `assets/theme-map.json`, 제목과 소개는 `assets/search/`, 연도는 `assets/home-timeline.json` 에서 읽는다. 여기에 따로 적지 않는다
- 공개된 작품만 건다. `theme-map.json`에 있어도 `assets/shell/next-works.json`에 없는 작품은 나오지 않는다

| 파일 | 하는 일 |
|---|---|
| `lobby.js` | 걷기, 카드, 밤의 서재, 5개국어, ⚙ 패널 |
| `hall.js` | 육각 홀, 조명, 바닥 반사, 책장, 홀로그램 지구본 |
| `exhibits.js` | 중앙 전시 12점: 전시대, 카드 자료, 조명 셰이더, LOD 전환 |
| `exhibit-build.js`, `exhibit-worker.js` | 모형 짓기(작업자 안). 유적은 `assets/monuments/aaa`, 백경·노틸러스호는 `assets/literary-assets` 의 것을 그대로 쓴다 |
| `img/` | 중앙 전시 카드 그림. 두 에셋의 `captures/` 에서 잘라 낸 것 |
| `objects.js` | 받침 위 미니 모형 12점 (모두 코드로 만든 것) |
| `globe-data.js` | 해안선. `node museum-lobby/tools/build_globe.js` 로 만든다 (Natural Earth, 공유 저작물) |
| `tools/qa.py` | 실제 키보드·마우스·터치 검사와 `captures/` 화면 |
| `tools/qa_exhibits.py` | 중앙 전시 검사(카드, LOD, 횃불, 세 화면 × 5개국어)와 `captures/exhibits.json` |
| `tools/build_single.py` | 미리보기용 한 파일 묶기(중앙 전시는 빠진다) |

## 중앙 전시

지구본 둘레 전시대 12곳에 세계 10대 유적과 백경, 노틸러스호가 선다. 누르면 작품과 같은 5개국어 카드가 열린다.

- **LOD**: 처음에는 원경과 중경만 짓는다. 멀면 원경, 4.6m 안(폰 3.2~3.8m)이면 중경이다. 전시대 2.9~3.3m 안(폰 2.3~2.9m)으로 들어가거나 카드를 열면 그때 근경을 지어 바꾼다. 근경은 최근에 본 3점(폰 2점)만 남기고 비운다. 바닥 반사에는 늘 원경을 그린다
- **그리기 횟수**: 재질이 몇 개든 모형 하나가 1~2번이다(나뭇잎, 돛처럼 양면인 것이 따로 한 번, 밤의 불꽃이 한 번)
- **빛**: 전시대마다 천장 등 하나. 그림자와 횃불빛은 지을 때 3D 격자에 셈해 두어 실시간 그림자 지도가 없다. 바닥 대리석에서 되비치는 빛과 밤의 달빛을 더한다
- **글**: 연도, 설명, 장소는 `assets/search/` 의 장면 글(세계 10대 건축물, 사라진 고대 도시 10선)을 읽는다. 명작 둘은 `assets/literary-assets/lib/i18n.js` 를 읽는다. 만리장성은 확인된 본문이 아직 없어 연도를 비우고 모형 설명만 적었다. 만리장성과 백경은 이어지는 작품이 없어 `바로 열기` 가 나오지 않는다
