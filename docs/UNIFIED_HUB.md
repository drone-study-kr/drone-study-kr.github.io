# 단일 자료 허브 `usannote.hub/1`

박물관, 유적, 문화재, 항구, 명화, 초상화의 이름·때·자리·설명은 **`assets/hub/hub.json` 한 곳에서만** 고친다. 고친 뒤 한 줄을 돌리면 지도, 3D 모형, 유물 팝업, 위인 카드, One Earth가 함께 바뀐다.

```
python3 scripts/hub.py sync      # 내보내기
python3 scripts/hub.py check     # 스키마 · 5개국어 · 모든 출력이 허브와 같은지
python3 scripts/hub.py show 콜로세움   # 이 기록이 어느 화면에 나가는지
```

## 1. 번호

`갈래:이름`이고 한 번 정하면 바꾸지 않는다. 같은 것은 기록 하나다. 예전 이름(`her-petra`, `lost-s5`, `arch-taj`)은 `out`에 적혀 있어 `?item=` 주소가 그대로 열린다.

| 갈래 | 뜻 | 건수 |
|---|---|---|
| `museum:` | 박물관. 세계 12대 박물관과 One Earth에 먼저 공개된 9곳을 합친 것(겹친 4곳은 하나로) | 17 |
| `site:` | 유적: 건물과 터 | 86 |
| `relic:` | 문화재: 유물, 배, 무기, 책처럼 움직일 수 있는 것 | 24 |
| `port:` | 항구 | 16 |
| `art:` | 명화 | 15 |
| `person:` | 초상화 | 151 |

유물 팝업의 도해 85장은 `site`와 `relic` 가운데 `img`가 있는 86건이 나누어 쓴다(지구라트 둘이 같은 그림).
항구는 이미 공개된 지도의 핀과 단어집에 '항구'라고 적힌 곳만 모았다. 새로 쓴 글은 없다.

## 2. 칸

글은 언제나 다섯 칸이다: ko, en, ja, zh-TW, zh-CN. 기계가 읽는 정의는 `assets/hub/schema.json`.

| 칸 | 뜻 |
|---|---|
| `n` · `when` · `place` · `d` | 이름 · 때 · 곳 · 설명 |
| `role` · `look` | 초상화의 직함과 생몰년 · 그림의 종류(`im` 상상화, `old` 옛 초상, `ok` 당대 초상, `own` 도안) |
| `ll` · `year` · `until` | `[경도, 위도]` · 차례를 세우는 해(기원전은 음수) · 무너진 해(설명 글에 적혀 있을 때만) |
| `country` · `sure` · `src` | 지금 나라 · 자리의 확실함 · 근거. 뜻은 `one-earth/SCHEMA.md`와 같다 |
| `from` | 작품의 글에서 옮겨 온 기록의 원래 자리. `hub.py drift`가 달라졌는지 알린다 |
| `review: "wait"` | 사람의 확인을 기다리는 글(박물관 12, 항구 16) |
| `objects` | 박물관의 대표 소장품(아직 이 사이트에 항목이 없는 것). 이미 항목이 있는 소장품은 `out.oe.holds`에 번호로 적는다. `years`는 그 때를 숫자로 읽은 것이고 지도에서 시대를 가릴 때만 쓴다 |
| `at` | 초상화: `[편, 장면, 핀]`. 자리는 그 핀의 좌표를 읽으므로 여기 적지 않는다 |
| `out` | 내보내는 곳과 **그곳에서만 다른 값**. `null`은 허브의 값을 그대로 쓴다는 뜻이다 |

`out`의 값은 편마다 일부러 다르게 쓴 글을 지키려고 둔 것이다(예: 하기아 소피아의 설명이 십자군 지도와 로마 지도에서 다르다). 지우면 그 화면도 허브의 기본값을 쓴다.

## 3. 어디로 나가나

| `out` | 만드는 파일 | 보이는 곳 |
|---|---|---|
| `mon` | `assets/monuments/data/<쪽>.json` → `assets/heritage/heritage.json` | 지도 11편과 실크로드 3D의 유적 모형, 전편의 유물 팝업 |
| `her` | `assets/heritage/heritage.json` | 모형이 없는 유물 팝업 15건 |
| `art` | `one-earth/data/art.json` → `items.json`, `text-*.json` | One Earth |
| `oe` | `one-earth/data/items.json`, `text-*.json` | One Earth |
| `fig` | `episodes/<편>/episode.json`의 `figures` → `assets/people/people.json`, `assets/search/`, `assets/usan-world/webgl-maps/` | 지도의 위인 카드, 위인 창·연표, 3D 영상의 네임택 |
| (초상화 전체) | `one-earth/data/hub-people.json` | One Earth 카드의 '지도 장면의 위인' |
| (연결한 편) | `assets/hub/slice/<쪽>.json` | 지도 레이어 |

자료가 바뀌면 그것을 부르는 `?v=`도 `sync`가 함께 올린다. 명작관 본문(`assets/wordbook/`), 지도의 장면 글, 3D 영상 안의 자막은 허브가 고치지 않는다.

## 4. 지도 레이어

`⚙`(새 지도 화면은 `⋯`)의 `지도 레이어` 한 줄에서 켜고 끈다. 처음에는 모두 꺼져 있고 편마다 기억한다. 화면에 무엇을 보일지는 `sync`가 미리 골라 `slice`에 적는다.

| 레이어 | 고르는 규칙 |
|---|---|
| 유적 · 항구 | `box` 안, `from`부터 그 장면의 끝 해까지 생긴 것. `until`이 지난 것과 이미 모형이 선 것은 뺀다 |
| 위인 | 그 장면의 위인. 그 사람의 핀이 나온 뒤 핀 곁에 선다 |
| 박물관 | `box` 안이고, 그 장면의 때에 만들어진 소장품이 있는 곳. 팝업에는 그 소장품만 적는다 |
| 유적 모형 | 원래 서 있던 3D 모형을 감추고 보인다(처음에는 켜짐) |

한 번에 휴대폰 7개, 넓은 화면 12개까지이고 글·단추·핀·모형과 겹치면 그리지 않는다.

## 5. 편을 더 잇는 법

1. `hub.json`의 `works`에서 그 편에 `"connect": true, "box": [서, 남, 동, 북], "from": 첫 해, "layers": [...]`를 적는다. 로마 제국이 본보기다.
2. 지도 html의 `monuments.js` 아래에 `<script src="assets/hub/usn-hub.js?v=1.0" data-slice="" defer></script>`를 넣는다.
3. `python3 scripts/hub.py sync`, 그 편을 `usan_qa.py --local --spec --only <편>`으로 검사한다.

3D 영상 9편의 위인 네임택과 위인 창은 이미 허브에서 나온다(`people.json`). 유적·항구·박물관을 영상 안에 세우는 레이어는 아직 없다: `works`의 `film`에 쪽 이름만 적어 두었다. 영상은 카메라와 좌표계가 지도와 달라 `usn-hub.js`의 `globe()`(경도·위도 → 화면)에 영상용 한 갈래를 더해야 레이어가 선다.

## 6. 원본 파일에 새것이 직접 들어왔을 때

다른 가지가 `assets/monuments/data/`, `art.json`, `episode.json`의 `figures`를 직접 고쳐 합쳐지면 `check`가 🔴로 알린다. 새로 생긴 것은 `python3 scripts/hub_import.py`가 허브에 더하고(있는 기록은 건드리지 않는다), 고친 값은 허브로 옮긴 뒤 `sync`한다.
