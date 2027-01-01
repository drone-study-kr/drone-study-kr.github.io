# 문학 지도 (Literary Atlas) 시제품

읽은 만큼 안개가 걷히는 3D 문학 지도입니다. `noindex` 상태이며 홈, 사이트맵, 검색, `theme-map.json`에는 연결하지 않았습니다.

여는 주소: `literary/index.html?book=odyssey&scene=1&lang=ko` (`book` = `odyssey` · `eighty-days` · `sanguo`, 촬영 화면은 `&clean=1`)

## 파일

| 파일 | 맡은 일 |
|---|---|
| `engine.js` | 지형, 안개 가면, 길, 핀, 카메라, 밤의 이동. 글은 모른다 |
| `app.js` · `style.css` · `index.html` | 화면, 언어, 저장, 배경 소리, 밤의 서재 |
| `data/<책>.json` | 장면, 장소, 인물, 길(5개국어). `data/index.json`에 적은 차례로 보인다 |
| `data/ui.json` | 화면 문구(5개국어) |
| `data/geo/<책>.webp` | R 높이 · G 물가까지의 거리 · B 음영. `tools/bake_geo.py`가 굽는다 |
| `audio/*.mp3` | 배경 소리 3종. `tools/make_ambience.py`가 합성한다. 낭독이 아니다 |
| `tools/check_data.py` | 빈칸, 언어 섞임, 배의 길은 물 위·걷는 길은 땅 위, 글의 스포일러 |
| `tools/qa.py` | 화면 겹침·넘침, 화면의 스포일러, 밤 밝기·섬광·카메라 빠르기, 소리, 뒤로 가기, 장소 근거 글의 넘침과 닫기 |

공용 파일은 고치지 않고 불러 쓰기만 한다: `assets/vendor/three-r170`, `assets/shell/usn-back·head·shell·note`, `assets/usannote-logo-live.js`, `assets/3d-lite/fonts`.

## 라벨 3종

| 값 | 뜻 | 핀 | 길 |
|---|---|---|---|
| `real` | 지금의 지도에서 확인된다 | 땅에 꽂힌 핀 | 이어진 선 |
| `inferred` | 전승이나 연구로 놓은 자리 | 끊긴 고리 | 끊긴 선 |
| `imagined` | 좌표가 없다 | 땅에 닿지 않는 섬 | 공중의 점선 |

장소마다 `basis`에 그 라벨을 준 까닭을 5개국어로 적는다. 좌표가 없는 `imagined`도 화면에 띄울 자리(`lon`, `lat`)는 필요하며, 그것이 실제 위치라는 뜻은 아니다.

## 책을 더할 때

1. `data/<책>.json`을 만들고 `data/index.json`에 더한다. `scenes[].path[].mode`는 `sea` · `land` · `rail` · `canal` · `ferry` · `imagined`.
2. `tools/bake_geo.py`의 `BOOKS`에 범위를 더해 굽고, `engine.js`의 `LOOK`에 색과 거리를 더한다.
3. `python3 literary/tools/check_data.py`, `python3 literary/tools/qa.py`

## 자료

해안선과 음영 Natural Earth(공개 자료), 높이 NASA(three-globe에 든 그림), 호수 GSHHS. 줄거리는 원작의 내용을 바탕으로 새로 쓴 글이며 번역문을 옮기지 않았다.
