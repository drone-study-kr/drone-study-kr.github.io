# 공용 런타임 · 데이터 허브 (`assets/usan-master/`)

모든 작품이 함께 바라보는 한 곳이다. 작품에는 태그 한 줄만 넣고, 어떤 모듈을 어떤 값으로 켤지는 여기서 정한다.

```html
<script src="assets/usan-master/usan-master.js?v=1" data-work="roman-empire-map" data-family="map" defer></script>
```

## 무엇을 고치면 어디에 반영되나

| 고치고 싶은 것 | 고치는 곳 | 그다음 |
|---|---|---|
| 창 공통 3종(명도 단계, 크기, 최소화, 붙일 창) | `hub.json`의 `window` | 없음 |
| 기기 등급의 경계와 등급별 상한 | `hub.json`의 `tiers` | 없음 |
| 계열마다 켤 모듈 | `hub.json`의 `families` | 없음 |
| 한 편만 다른 값 | `hub.json`의 `works` | 없음 |
| 엔진 · 재질 · 인물 · 장수 · 초상화 · 문화재 · 오디오의 코드 | 그 모듈의 폴더(아래 표) | `python3 scripts/build_master.py` |
| 작품 목록 · 장수가 설 핀 | 원본(`episode.json`, 홈 연표, `people.json`)을 고친다 | `python3 scripts/build_master.py` |

- 작품은 `hub.json`을 늘 서버에 새로 묻는다(`no-cache`). 모듈의 `?v=`가 그 안에 있으므로 작품 HTML의 숫자를 올리지 않아도 새 모듈을 받는다. 서비스 워커도 물음표 없는 JSON은 네트워크를 먼저 본다.
- `v`는 `build_master.py`가 파일 내용으로 채운다. 손으로 적지 않는다.
- 모듈 안쪽에서 다시 부르는 파일(엔진의 작업자, 재질의 그림)은 그 모듈의 규칙을 따른다.

## 모듈

| 이름 | 원본 | 최소 등급 | 쓰는 계열 |
|---|---|---|---|
| `window` | `usan-window.js` | LOW | 전부 |
| `heritage` | `assets/heritage/` | LOW | One Earth, 지도, 3D 영상 |
| `people` | `assets/people/`, `assets/portraits/` | LOW | One Earth, 지도, 3D 영상 |
| `commanders` | `assets/commander-2d/` | LOW | 지도 |
| `audio` | `assets/usan-audio/`, `assets/sfx/` | LOW | ⚙에서 켠 기기에서만 |
| `materials` · `materials-gpu` | `assets/usan-materials/` | LOW | 무대를 바꿀 때만 |
| `engine` · `humans` | `assets/usan-engine-gpt/`, `assets/usan-human/` | MEDIUM | 무대를 바꿀 때만 |
| `stage` | `stages/` | MEDIUM | 3D 영상 |

`feat/unified-data-hub`는 2027-01-02 현재 원격에 없어서 데이터 쪽은 여기서 새로 만들었다(`works.json`). 그 가지가 올라오면 `scripts/build_master.py`의 읽는 곳만 바꾼다.

## 안전선

- 화면이 다 열린 뒤(`load`)에 시작한다. 로딩 화면(H08 · H11)과 첫 그림에 끼어들지 않는다.
- 받지 못하거나 오류가 나면 그 모듈만 빠지고 작품은 원래대로 돈다.
- 등급은 기기 → 사람이 ⚙에서 고른 그래픽 → 주소의 `?tier=` 차례로 정하고, 휴대폰은 MEDIUM을 넘지 않는다. 3D 모듈은 기본값에서 한 바이트도 내려받지 않는다.
- `?clean=1` 같은 촬영 화면과 미리보기에는 붙지 않는다. `?master=0`이면 전부 꺼진다.
- 자막 · 명언 · 설명 창(S33)과 글씨 크기(S34)는 원래 기능을 그대로 둔다. 창 3종은 `pause()`를 부르지 않고(S35), 접은 창도 뒤로 가기 한 번으로 닫힌다(S23).

## 3D 영상의 무대

`hub.json`의 `works.<편>.stage`로 고른다. 이 화면에서만 보려면 `?gfx=ultra&master=stage:materials`처럼 연다.

| 값 | 무대 |
|---|---|
| `original` | 작품의 원래 무대(기본값) |
| `materials` | 같은 무대, 모래톱과 모형에 공용 PBR 재질 |
| `engine` | 시네마틱 엔진과 GLB 인물의 상륙 장면 |

`stages/war-shared.js`는 `tools/build-stage.mjs`가 `assets/war-engine/src`에서 만든다. 그 소스를 고치면 `war-engine/build.sh`와 함께 다시 돌린다.

## 도구

```
python3 scripts/build_master.py             # 목록과 지문을 다시 만든다
python3 scripts/build_master.py --check     # 원본과 같은지 본다
python3 scripts/build_master.py --connect <편> …     # 태그 한 줄을 넣는다(--disconnect 로 뺀다)
python3 scripts/master_qa.py                # 이어진 편의 창 3종 · 뒤로 가기 · 재생
python3 scripts/master_qa.py --tiers        # LOW · MEDIUM 에서 내려받는 양과 시작 시각
python3 scripts/master_qa.py --all --patch  # 설정 한 곳만 바꿔 모든 편에 가는지(파일은 고치지 않는다)
```

새 계열을 더하려면 `hub.json`의 `families`에 한 줄, 필요하면 `adapters/`에 연결부 하나를 둔다. 작품 이름과 사실은 연결부에 적지 않는다.
