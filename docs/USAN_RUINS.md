# USAN_RUINS · 함락된 도시의 폐허와 연기

공용 모듈 `assets/usan-world/ruins.js` v1.0.0. 지도 11편과 One Earth, 앞으로 만들 편이 같은 파일 하나를 쓴다. 지도 엔진(`core-v3.js`), 유적 파일(`assets/monuments/`), 로딩 화면은 고치지 않는다.

## 새 편에 쓰는 법

1. 쪽에 한 줄을 `monuments.js`보다 먼저 넣는다.
   `<script src="assets/usan-world/ruins.js?v=1.0.0" defer></script>`
2. `episodes/<편>/episode.json`의 핀에 `fall`을 적는다. 이것으로 끝이다. `conquered`라고 적어도 같다.

```json
{"id": "s9e", "year": "AD 455", "ll": [13.6, 41.55],
 "fall": {"ruin": "jupiter-temple", "hurt": 0.65, "smoke": 1, "ll": [12.482, 41.892]}}
```

| 칸 | 뜻 | 없으면 |
|---|---|---|
| `ruin` | 무너질 유적 모형의 이름(`assets/monuments/data/`의 `m`). `true`면 그 자리에 서 있는 모형 | 모형 없이 연기만 |
| `hurt` | 무너지는 정도 0~1. 0이면 그을음만 | 0.5 |
| `smoke` | 연기의 짙기 0~1. 0.5 아래로는 그을린 땅을 거의 그리지 않는다 | 0.8 |
| `ll` · `y` | 도시의 자리나 함락된 해가 핀과 다를 때 | 핀의 값 |
| `at` | 장면의 몇 %에서 함락되는가 | 그 핀을 설명하는 동안의 가운데 |
| `life` | 1배속에서 평화로 돌아올 때까지의 초 | 14 |

도시가 파괴되지 않은 사건(황제 폐위, 항복, 천도)에는 `ruin`을 적지 않는다.

One Earth는 `python3 one-earth/tools/build_items.py`가 지도 핀의 `fall`을 `items.json`으로 옮긴다. 이름이 적힌 모형만 무너지고, 그 자리에 선 다른 모형(콜로세움, 판테온)은 그을음만 입는다.

## 움직임

- 차례: 함락 → 그을음과 붕괴 → 연기와 잿가루 → 옅어짐 → 평화. 장면이 먼저 끝나면 남은 시간에 맞춰 줄인다.
- 그림은 '함락된 뒤 흐른 재생 시간' 하나로만 정해진다. 배속을 그대로 따라가고, 되감으면 같은 그림을 거꾸로 지나며, 멈추면 그리기도 멈춘다.
- 해설을 들을 때는 `audio.cues`에서 그 핀을 말하는 문장이 시작할 때 함락된다(규격 A04).
- 탐험 모드, One Earth의 여행 모드에서는 쉰다.
- One Earth의 연도 막대는 로마 시대를 1초에 약 130년씩 지나므로, 약 3초 동안만 보이게 줄였다.

## 단계

| | 연기 | 잿가루 | 배율 | 그리기 |
|---|---|---|---|---|
| high(큰 화면) | 30 | 18 | 1.5 | 화면마다 |
| mid(휴대폰) | 16 | 10 | 1.5 | 초당 30번 |
| low(절약 화질·데이터 절약·초당 28장 아래) | 8 | 0 | 1.0 | 초당 15번 |

`?ruins=0`은 끄기(전후 비교), `?ruins=low|mid|high`는 단계 고정이다.

## 검사

`python3 scripts/ruins_qa.py`(되감기·배속·해설·One Earth), `--all-maps`(지도 전편), `--perf`, `--pure`(1초).

전후 비교: `docs/usan-ruins/before-after.webp`
