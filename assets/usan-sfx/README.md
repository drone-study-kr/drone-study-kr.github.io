# 장면 태그 효과음 자동 연결 (`sfx-map.js` v1.0)

장면의 태그를 읽어 CC0 실녹음을 연결한다. 연결한 작품은 로마 제국 지도와 대항해시대 지도 두 편(시범)이다. 소리를 만들어 내는 코드와 AI 생성음은 0건이다.

| 파일 | 하는 일 |
|---|---|
| `manifest.json` | 소리 9종의 출처·수치, 태그 10종의 연결, 무음 까닭(5개국어) |
| `sfx-map.js` | 지금 지점의 태그를 읽어 소리를 켜고 끄며 `⋯`·`⚙` 패널에 줄 셋을 넣는다 |
| `scenes/<작품>.json` | 지점마다의 태그와 연도. 스크립트가 만든다 |
| `scenes/overrides.json` | 이름만으로 정할 수 없는 지점을 사람이 정한 것과 그 까닭 |
| `masters/` | 소리 파일. 큰 사본과 절약용 작은 사본 |
| `test/verify.py` | 실측 검사 |
| `../usan-audio/usan-audio.js` | 공용 엔진 v1.4.0. `feat/naval-sfx-v1`의 v1.3.0에 `data-manifest`, `defaultOn`, `lite()`, `unlock()`만 더했다 |

## 음원 넣기

1. 아래 파일을 받아 한 폴더에 둔다. 이름 속의 번호나 제목으로 찾으므로 이름은 바꾸지 않는다.
2. `python3 scripts/build_usan_sfx.py --import <폴더>`: 가장 고른 24초를 골라 자르고(짧은 소리는 7초), 음량을 재어 맞추고, 절약용 사본을 만든다.
3. `python3 assets/usan-sfx/test/verify.py --real`로 실제 녹음의 음량을 잰다. 귀로 듣는 확인은 사람이 한다.

| 소리 | 받는 곳 | 파일 이름에 있어야 하는 것 |
|---|---|---|
| 바다 파도 | bigsoundbank.com/sea-waves-s0698.html | `0698` |
| 밧줄 삐걱임 | bigsoundbank.com/rope-s3417.html | `3417` |
| 말 달리는 소리 | bigsoundbank.com/horse-gallop-tall-grass-s1850.html | `1850` |
| 돌무더기 낙하 | bigsoundbank.com/detail-1022-fall-of-stone.html | `1022` |
| 산의 저녁(소 방울 소리가 들어 있다) | bigsoundbank.com/montagne-soir-1-s3203.html | `3203` |
| 밤 들판의 귀뚜라미 | bigsoundbank.com/campagne-la-nuit-4-s1880.html | `1880` |
| 대규모 행군 | archive.org/details/SSE_Library_MOVEMENT | `Large group marching` |
| 머스킷 일제 사격 | archive.org/details/SSE_Library_GUNS | `Musket volley` |
| M-4 전차 | archive.org/details/GOLD_TAPE_15_Tanks_Bulldozers | `G15-22` |

## 태그와 시대

`sea` `naval` `battle` `siege` `mountain` `night`에는 소리가 있다. `city`(현대 시장의 말소리), `snow` `desert` `temple`(맞는 녹음 없음)은 비워 두고 패널에 까닭을 적는다. 비슷한 다른 태그의 소리로 메우지 않는다.

`battle`은 연도로 나눈다: 1499년까지 행군과 말, 1500~1899년 머스킷, 1939~1945년 전차. 로마의 전투에서 총성이나 전차 소리가 나지 않게 하기 위해서다.

태그를 정하는 차례: `episode.json`의 `sfxTags`(지점 → 장면) → `overrides.json` → 지점 이름 → 장소와 설명의 낱말. 결과표는 `python3 scripts/build_usan_sfx.py --table`.

## 정해 둔 값

- 평소 −30~−36 LUFS, 상한 −18 dBFS(소리 문지기). 해설이 나오면 10 dB 더 낮춘다.
- 처음에는 꺼져 있다. 패널의 `효과음`을 켜면 기억한다. 슬라이더 50이 기본이고 0은 무음이다(12대 해전과 같은 저장값 `usannote_sfx_v3`).
- 슬라이더를 올리면 사람이 고른 크기이므로 −30 LUFS를 넘을 수 있다.
- 절약 모드는 데이터 절약 설정, 느린 회선(3G 이하), 메모리 2GB 이하, 그래픽 `절약`이면 저절로 켜진다. 겹치는 소리 없이 하나만, 작은 사본으로 받는다. 사람이 고른 값은 `usannote_sfx_saver_v1`.

## 다른 작품에 넓힐 때

지도: `scripts/build_usan_sfx.py`의 `WORKS`에 한 줄, `--scenes`, 쪽에 스크립트 두 줄(`sfx-map.js` 첫머리). 지도가 아닌 작품: `USAN_SFX.scene({ tags, year })`와 `USAN_SFX.run(참·거짓)`.

`feat/naval-sfx-v1`과 합칠 때 `usan-audio.js`가 겹치면 v1.4.0을 남긴다. 12대 해전이 쓰는 `assets/usan-audio/manifest.json`은 이 브랜치에 없다.
