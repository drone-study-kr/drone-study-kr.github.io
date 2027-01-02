# 영토 전환 규격 `usannote.territory/1`

전쟁에서 지거나, 나라가 망하거나, 통째로 병합되어 땅의 주인이 바뀌는 순간을 적는 표준이다. 지도와 One Earth 지구본이 같은 줄을 읽는다.
기계가 읽는 정의는 `data/schema.json`, 검사는 `USAN_TERRITORY.check(줄, 땅 목록)`과 `node assets/usan-world/territory/test/check.mjs`이다.

## 1. 지도: `episodes/<편>/episode.json`의 `reveal.scenes[].falls`

```json
"falls": [{ "id": "carthage-146", "kind": "fall", "from": "enemy", "to": "rom",
            "s": 83.16, "e": 89.1, "regions": ["africa"], "path": [[8.3, 36.1], [9.4, 36.6], [10.3, 36.85]] }]
```

| 칸 | 값 | 뜻 |
|---|---|---|
| `id` | 영문 소문자, 숫자, `-` | 겹치지 않는 이름. 번지는 무늬도 이 이름에서 정해지므로 바꾸면 그림이 달라진다 |
| `kind` | `defeat` `fall` `annex` | 패배 · 멸망 · 통째로 병합. `annex`는 재와 알갱이가 절반이다 |
| `from` · `to` | `factions`의 이름 | 땅을 잃는 쪽 · 얻는 쪽 |
| `s` · `e` | 0~100 | 전환이 시작하고 끝나는 재생 위치(%). `s`는 같은 장면 `regions`의 그 줄과 같은 값이라야 이어진다 |
| `regions` | `geo.regions`의 이름 | 함께 넘어가는 땅 |
| `path`(없어도 됨) | `[경도, 위도]` 두 점 이상 | 진격로. 그 장면에 이미 그려진 군대의 길을 그대로 적는다. 없으면 승전국과 맞닿은 국경에서 번진다 |

- 새 사실을 적는 칸은 없다. 언제, 누가, 어디를 얻었는지는 원래 있던 `regions`를 따른다.
- 사람이 평화롭게 물려받거나 나뉜 땅(동서 로마의 분할, 동맹)에는 쓰지 않는다. 그런 줄은 `falls`에 적지 않으면 예전 그대로 그려진다.

## 2. One Earth: `data/<편>.json`

`python3 assets/usan-world/territory/tools/build_data.py`가 위의 줄에 아래 칸을 더해 만든다. 손으로 고치지 않는다(`--check`가 원본과 견준다).

| 칸 | 뜻 |
|---|---|
| `scene` · `pin` | 원본의 자리. `usannote.place/1`의 `source`와 같은 꼴(`<작품>#<장면>`) |
| `year` · `at` | 그 순간 떠 있는 핀의 연도와 `[경도, 위도]` |
| `seconds` | 1배속에서 걸리는 시간(초) |
| `owners` | 전환 직전 둘레 땅의 주인. 이웃 색을 함께 칠하고, 승전국 국경을 찾는 데 쓴다 |
| `factions` · `regions` | 색(`#rrggbb`)과 땅 모양(고리의 묶음, 경도 · 위도) |
