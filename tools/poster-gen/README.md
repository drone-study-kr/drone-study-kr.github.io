# 포스터 생성기 · v5.3 브랜드 문법

JSON 설정 하나로 세 규격을 5개국어로 한꺼번에 만들고, 나온 화소를 재어 검사한다. 이 폴더 밖의 파일은 읽기만 한다.

| 규격 | 크기 | 결과 |
|---|---|---|
| `thumb` | 1280×720 | 유튜브 롱폼 썸네일 PNG |
| `cover` | 1080×1920 | 쇼츠 커버 PNG + 0.2초 MP4(30fps 6프레임, 48kHz 무음 트랙) |
| `a3` | 4961×3508 | A3 가로 포스터 PNG, 300dpi 표시 포함 |

## 쓰는 법

```
pip install -r requirements.txt && playwright install chromium      # MP4 는 ffmpeg 도 필요
python3 poster_gen.py configs/samples.json
python3 poster_gen.py configs/samples.json --only rome --format thumb --lang ko,en
python3 poster_gen.py --selftest
```

결과는 `out/`(커밋하지 않음)에 생긴다: 편별 PNG·MP4, `sheet_*.jpg`(모음), `REPORT.md`, `report.json`(장마다 검사값과 sha256). 불합격이 하나라도 있으면 종료 코드가 1이다.

## 새 편 더하기

`configs/`의 JSON에 한 덩어리를 더한다.

```json
{ "id": "rome", "work": "roman-empire-map", "impact": "ROME", "object": "objects/colosseum.webp",
  "sub": { "ko": "로마 제국", "en": "Roman Empire", "ja": "ローマ帝国", "zh-TW": "羅馬帝國", "zh-CN": "罗马帝国" } }
```

- `impact`는 영문 1줄이고 5개 언어가 같은 자리에 쓴다. `sub`는 그 아래의 언어별 작품 이름이다(`assets/shell/next-works.json`의 이름을 쓴다).
- `work`는 `assets/theme-map.json`에 적힌 작품 이름이다. `color`와 `band`는 거기서만 읽는다. 아직 없는 작품은 `"category": "war"`처럼 카테고리를 적는다.
- `object`는 배경이 투명한 PNG나 WebP 한 장이다. 그려진 부분만 재어 오른쪽 칸에 맞춘다. A3까지 쓰려면 긴 쪽 2,400px 이상이 좋다. 자리를 다듬을 때는 `"place": {"thumb": {"scale": 1.05, "dx": -10, "dy": 0}}`.

### 장면 한 장을 화면 가득 까는 편

`object` 대신 `scene`을 적는다. `{f}`는 규격 이름(`thumb`, `cover`, `a3`)으로 바뀐다. 예: `configs/normandy.json`.

```json
"scene": { "plate": "objects/normandy-{f}.webp", "mask": "objects/normandy-{f}-mask.png" }
```

- `plate`는 규격과 같은 비율의 장면 그림이다. A3는 늘리지 않은 4961×3508이어야 한다.
- `mask`는 비켜야 할 자리다: R 병사와 상륙정과 그 거울상, G 폭발과 해, A 둘의 합. 그리지 않고 비와 검사에만 쓴다.
- 글이 놓이는 쪽은 장면을 `band` 색으로 눌러 어둡게 한다. 번지는 구간은 `spec.json`의 `shade`이다. 비는 밝은 하늘과 불빛을 피해 어두운 자리에만 내린다.

## 문법과 그것을 정하는 곳

상수는 `spec.json`, 그리기는 `scene.js`에 있다. 길이는 짧은 변을 720으로 본 단위라 세 규격이 같은 비례를 갖는다.

| v5.3 | 구현 |
|---|---|
| 왼쪽 영문 1줄 | Source Serif 4 Bold, 칸 너비에 맞는 가장 큰 크기. 언어가 바뀌어도 자리가 같다. 쇼츠 커버는 세로 화면이라 왼쪽 위 |
| 오른쪽 오브젝트 1개 | 투명 그림 한 장. 커버는 글 아래 |
| `band`·`color` 6색 | 배경은 `band`, 오브젝트 뒤의 번짐은 `color` |
| 0·1 비 | 26방울, 꼬리 34~62, 씨앗 20270101. 글·서명·오브젝트·배지 자리를 비켜 서고 5개 언어에서 같은 자리 |
| `7:33` 배지 | 썸네일 아래 140px에는 글과 서명을 두지 않는다(2027-01-02 사람이 90에서 140으로 확정). 배지가 겹치지 않는 표시 폭이 363px 이상에서 256px 이상으로 넓어졌다 |
| 서명 0.85× | 기준 글자 23(로마 썸네일 v3)의 0.85배. 그림은 `assets/usannote-watermark.js`의 `stamp`(규격 S25·S28) |

## 검사

| 번호 | 내용 |
|---|---|
| QA-01 | 크기, PNG, A3는 300dpi |
| QA-02 | 화면보다 넓은 판에 글만 따로 그려 화면과 글 칸 밖으로 나간 화소를 센다(0이어야 함) |
| QA-03 · 04 | 영문이 한 줄인가, 글꼴에 없는 글자가 있는가 |
| QA-05 | 아래 140px 안의 글·서명 화소 0(썸네일) |
| QA-06 | 비 그림에서 덩어리를 세어 26개, 꼬리 길이, 기울어짐 |
| QA-07 | 빈 배경의 색조가 `band`와 같은가 |
| QA-08 | 서명의 비율, 오른쪽·아래 여백, 연회색 45~55%, 왼쪽 아래 0건 |
| QA-09 · 10 | 글자 대비 4.5:1, 글과 오브젝트 겹침 0 |
| QA-11 | 쇼츠 앱의 단추와 제목 칸을 비켰는가. 자리 값은 확정 쇼츠를 보고 잡은 것이며 공식 수치가 아니다 |
| QA-12 | `scene` 편: 글에서 병사·상륙정과 폭발·해까지 12u 이상 |
| QA-13 | `scene` 편의 A3: 장면을 늘리지 않았는가(실효 300dpi), 잔 무늬 0.95 이상(그대로 그린 장면 1.2, 1.25배 늘리면 0.8), 글자 가장자리 3px 이하 |

기준값은 `poster_gen.py`의 `V53`에 고정되어 있어 `spec.json`을 고쳐도 느슨해지지 않는다. `--selftest`는 일부러 어긴 예마다 해당 검사가 걸리는지 본다.

`compare_<편>_thumb.jpg`는 5개 언어의 썸네일을 견주는 시트다.

`REPORT.md`에는 배지 시뮬레이션도 실린다. 유튜브 데스크톱 웹 검색 화면에서 잰 배지(높이 20px, 모서리 여백 8px)를 표시 폭마다 얹어 본 값이며 합격 여부에는 넣지 않는다. 배지는 CSS 픽셀 크기가 그대로라 썸네일이 작게 보일수록 더 넓은 자리를 덮는다. `--badge-clear 150`처럼 여백을 바꿔 볼 수 있다. 140보다 작게 하면 QA-05가 불합격으로 잡는다.

## 오브젝트와 글꼴

- `objects/`는 `bake/`의 스크립트로 구운 그림이다. 갤리온은 저장소의 `galleon-fair.bin`, 콜로세움과 지문 은하는 코드로 만든 모형이다(모식 재현). 평소에는 다시 구울 필요가 없다.
- `normandy-*`는 `bake/bake_normandy.py`가 가지 `feat/normandy-aaa`(커밋 `1ceb8ae`)의 War Engine 원본으로 그린 '상륙정 하차' 컷이다. 카메라, 해의 방향, 거울상의 잔물결, 병사 4명을 뺀 것은 포스터에만 쓰는 연출이고 엔진 파일은 고치지 않는다(모식 재현).
- `fonts/`는 모두 SIL OFL 1.1이다. 한글 2,350자, 일본어 1수준 한자, 번체 Big5 상용 한자, 간체 GB2312 1급 한자를 담았다.
- A3 PNG는 sRGB이고 재단 여백(도련)이 없다. 인쇄소에 넘기기 전에 CMYK 변환과 도련 3mm를 확인한다.
