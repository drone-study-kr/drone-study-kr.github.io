# 영토 전환 (`USAN_TERRITORY`) v1.0

전쟁에서 지거나 나라가 망하거나 통째로 병합될 때, ① 패전국 색은 재가 되어 날아가고 ② 승전국 색은 진격로와 국경에서 잉크처럼 번져 땅을 덮는다.
지도(`core-v3.js`)와 One Earth 지구본(three.js)이 같은 식, 같은 자료를 쓴다. 그림 파일을 내려받지 않고, 그래픽 라이브러리를 품지 않는다.

| 파일 | 하는 일 |
|---|---|
| `territory.js` | 시간표, 번지는 차례 굽기, 셰이더 조각, 알갱이, 단계 고르기, 시계. `core-v3.js`보다 먼저 부른다 |
| `adapters/one-earth.js` | `one-earth/globe.js`의 지구본에 겹을 얹는 연결부 |
| `SCHEMA.md` · `data/schema.json` | 자료 규격 `usannote.territory/1` |
| `data/roman-empire.json` | 지도 원본에서 만든 자료. 손으로 고치지 않는다(`tools/build_data.py`) |
| `lab.html` | 시험 화면(`noindex`). One Earth 지구본 위에서 ±1·2·4배속, 되감기, 단계를 바꿔 본다 |
| `test/check.mjs` · `tools/verify.py` | 화면 없는 시험 16항목 · 화소 비교와 전후 그림 |

## 새 장면에 넣는 법

1. `episode.json`의 그 장면에 `falls` 한 줄을 적는다(`SCHEMA.md`). 진격로는 이미 그려진 군대의 길을 옮긴다.
2. 그 편의 html에서 `troops.js` 다음 줄에 `territory.js`를 부르고 `episode.json`의 `?v=`를 올린다.
3. `python3 assets/usan-world/territory/tools/build_data.py`와 `node assets/usan-world/territory/test/check.mjs`

`falls`가 없는 편은 셰이더의 글자 하나도 달라지지 않는다. 지금 이어진 공개 방식은 `reveal.type: "show"`(로마)이고, 다른 방식의 편은 `USAN_STAGE.region()`이 `fall`을 넘기고 `USAN_STAGE`에 `falls` · `owner` · `pct`를 더하면 된다.

## 왜 배속과 되감기에서 어긋나지 않는가

화면이 읽는 시간은 진행률 `k` 하나다(`prog(줄, 재생 위치)`). 지난 장을 기억하거나 `dt`를 더해 가는 값이 없다. 알갱이의 자리도 `k`로 바로 셈한다.
그래서 1배속으로 온 50%, 4배속으로 온 50%, 되감아 온 50%가 같은 그림이다. 멈추면 재도 공중에 멈춘다. 단계는 전환이 시작할 때 정하고 도중에 바꾸지 않는다.

번지는 차례는 128칸 격자에서 한 번만 셈한다. 진격로는 땅의 2.6배로 달리고, 승전국과 맞닿은 국경은 조금 늦게 스민다. 땅결마다 빠르기가 달라 가장자리가 손가락처럼 갈라진다.

## 단계

| 단계 | 고르는 기준 | 그리는 것 | 알갱이 |
|---|---|---|---:|
| `low` | 절전, 메모리 3GB 이하, 코어 4개 이하 휴대폰, 데이터 절약, 동작 줄이기 | 같은 차례로 지나가는 넓은 그라데이션 | 0 |
| `mid` | 그 밖의 휴대폰 · 태블릿, 그래픽 `일반` | 재와 잉크 | 1,100 |
| `high` | 컴퓨터 | 재와 잉크 | 2,600 |

기준은 `living`(`feat/usan-world-living-90`)의 `lod.js`와 맞췄고, 이름도 같은 방식으로 `USAN_ENGINE.territory`에 올린다. 그 가지의 파일에는 기대지 않으므로 따로 합쳐도 된다.
주소 끝에 `?td=low` · `mid` · `high`로 단계를, `?td=off`로 예전 모습을 볼 수 있다.

## 검사

```
node assets/usan-world/territory/test/check.mjs
python3 assets/usan-world/territory/tools/build_data.py --check
python3 assets/usan-world/territory/tools/verify.py /tmp/out
```

로마 지도의 전후 비교와 측정값은 [`docs/ROME.md`](docs/ROME.md)에 있다.
