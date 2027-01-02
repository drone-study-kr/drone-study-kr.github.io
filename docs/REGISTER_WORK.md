# 작품 등록: 원본 한 파일로 네 곳 맞추기

작품의 이름, 기간, 분류, 사건은 `works/<slug>/meta.json` 한 곳에만 적는다. `scripts/register_work.py`가 나머지를 맞춘다.

```
python scripts/register_work.py --slug <slug> --dry-run   # 쓰지 않고 바뀔 것만 본다
python scripts/register_work.py --slug <slug>             # 쓴다
python scripts/register_work.py --slug <slug> --check     # 어긋났으면 종료 코드 1
python scripts/register_work.py --slug <slug> --init      # 원본을 만든다
```

`--slug` 대신 `--all`을 쓰면 `works/` 전체를 본다. `<slug>`는 작품 파일 이름에서 `.html`을 뺀 것이다.

| 맞추는 곳 | 파일 | 원본의 칸 |
|---|---|---|
| One Earth | `assets/my-timeline/one-earth.json` | `oneEarth`, `events` |
| 통합 연표 | `assets/home-timeline.json`, `index.html`의 `?v=` | `title`, `short`, `timeline` |
| 작품 색 | `assets/theme-map.json`의 `works` | `category` |
| ID와 5개국어 | 쓰기 전에 검사 | 모든 번호와 글 |
| AI 안내 | `llms.txt`, `llms-full.txt` | `title`, `sources`. 나머지는 작품 쪽에서 읽는다 |

`theme-map.json`이 바뀌면 추천작 목록(`next-works.json`)과 검색 자료(`assets/search/`)도 함께 다시 만든다. 네 곳을 맞춘 뒤에는 언제나 `scripts/build_llms.py`로 `llms.txt`와 `llms-full.txt`를 다시 만든다. 영어 소개를 다듬으려면 `scripts/llms/works.json`에 한 줄 더한다. 하나라도 잘못되면 아무것도 쓰지 않고, 쓰다가 실패하면 모두 되돌린다.

## 작품을 고칠 때

1. `works/<slug>/meta.json`을 고친다.
2. `--dry-run`으로 바뀔 것을 읽는다.
3. 옵션 없이 실행하고, 바뀐 파일을 모두 함께 커밋한다.

`one-earth.json`, `home-timeline.json`, `theme-map.json`의 `works`는 손으로 고치지 않는다.

## 이미 공개된 작품을 옮겨 올 때

```
python scripts/register_work.py --slug roman-empire-map --init
python scripts/register_work.py --slug roman-empire-map --check
```

지금 자료를 그대로 원본으로 옮긴다. 바로 `--check`를 하면 `원본 = 네 곳`이 나와야 한다.

- One Earth 작품 이름을 저절로 찾지 못하면 `--layer mongol`처럼 적는다.
- One Earth에만 있고 따로 연 쪽이 없는 작품은 `--slug persia --layer persia --init`. `category`는 `null`이다.
- 옮겨 온 사건에는 `"legacy": true`가 붙는다. 실제/추정/상상과 출처를 아직 확인하지 않았다는 표시다. 확인해서 `certainty`와 `facts`를 적으면 지운다.
- `one-earth.json`이 없는 브랜치에서 옮기면 사건이 빠진다. One Earth를 합친 뒤에 옮긴다.

## 새 작품

1. `--init`으로 빈 틀을 만들고 채운다. `status`는 `draft`로 둔다.
2. 작품 파일, 대표 그림, 홈 카드를 만든다. 이 세 가지는 스크립트가 만들지 않는다.
3. `--dry-run`을 본다. `draft`는 네 곳에 쓰지 않는다.
4. 첫 공개를 사람이 승인하면 `status`를 `public`으로 바꾸고 실행한다.
5. 마지막에 나오는 `남은 일`을 한다.

`남은 일`은 스크립트가 일부러 고치지 않는 것이다.

- `usan_qa.py`의 `CLIP` 표(C01): 색이 몰래 바뀌지 않게 하는 이중 확인이라 사람이 적는다.
- `theme-map.json?v=`를 부르는 엔진 파일들: 부르는 파일 목록을 알려 준다.
- One Earth의 작품 주소(`view.js`의 `workLinks`), `test_my_earth.py`에 적힌 사건 수.

## 원본의 칸

아래는 지어낸 소설이다.

```json
{
  "schema": "usannote.work/1",
  "slug": "test-novel-3d",
  "status": "draft",
  "category": "museum",
  "title": {"ko": "시험용 소설", "en": "Test Novel", "ja": "テスト小説", "zh-TW": "測試小說", "zh-CN": "测试小说"},
  "timeline": null,
  "noTimeline": "소설 속 이야기",
  "oneEarth": {
    "layer": "testnovel", "group": "cul",
    "name": {"ko": "시험 소설", "en": "Test Novel", "ja": "テスト小説", "zh-TW": "測試小說", "zh-CN": "测试小说"}
  },
  "literature": {
    "text": "S1", "count": 12,
    "unit": {"ko": "장", "en": "chapter", "ja": "章", "zh-TW": "章", "zh-CN": "章"}
  },
  "sources": [{"id": "S1", "type": "text", "title": "시험용 소설", "author": "아무개", "year": "1900"}],
  "facts": [{"id": "F1", "claim": "배는 이름 없는 섬에서 가라앉는다", "sources": [{"ref": "S1", "at": "9장"}], "status": "confirmed"}],
  "events": [{
    "id": "tn3", "year": 1892, "ll": [-30.0, 20.0], "certainty": "imagined",
    "place": {"ko": "이름 없는 섬", "en": "Nameless island", "ja": "名もなき島", "zh-TW": "無名島", "zh-CN": "无名岛"},
    "title": {"ko": "침몰", "en": "Sinking", "ja": "沈没", "zh-TW": "沉沒", "zh-CN": "沉没"},
    "text": {"ko": "배가 가라앉았다.", "en": "The ship went down.", "ja": "船が沈んだ。", "zh-TW": "船沉了。", "zh-CN": "船沉了。"},
    "facts": ["F1"],
    "fog": {"at": 9, "teaser": {
      "title": {"ko": "9장에서 열림", "en": "Opens at chapter 9", "ja": "第9章で開く", "zh-TW": "第9章開啟", "zh-CN": "第9章开启"},
      "text": {"ko": "더 읽으면 보입니다.", "en": "Read on to see it.", "ja": "読み進めると見えます。", "zh-TW": "繼續閱讀即可看到。", "zh-CN": "继续阅读即可看到。"}
    }}
  }]
}
```

| 칸 | 적는 법 |
|---|---|
| `status` | `draft` 또는 `public`. `public`은 작품 파일이 있고 `noindex`가 아니어야 한다 |
| `category` | `theme-map.json`의 분류 이름. 따로 연 쪽이 없으면 `null` |
| `short` | 통합 연표 왼쪽 칸의 짧은 이름. 없으면 `title` |
| `timeline` | `{"start": -753, "end": 476}`. 기원전은 음수, 0년은 없다. 몇 년 전은 `{"ago": 66000000}`. `endLabel`은 끝 글(`"17C"`), `tradition`은 '전승' 표시. 막대가 없으면 `null`과 `noTimeline`(까닭) |
| `oneEarth` | `layer`는 작품 이름(영문 소문자), `group`은 `war` `eco` `soc` `sci` `cul`. 올리지 않으면 칸을 지운다 |
| `events[].id` | 공유 링크에 들어간다. 공개한 뒤에는 바꾸거나 다른 사건에 쓰지 않는다 |
| `events[].ll` | `[경도, 위도]` |
| `events[].pin` | `false`면 핀을 세우지 않는다 |
| `events[].oe` | One Earth 원본에서 옮겨 온 표시 값. 새 사건에는 적지 않아도 된다 |
| `retired` | 내린 사건 번호. 여기에 적지 않고 사건만 지우면 멈춘다 |

`_`로 시작하는 칸은 메모로 보고 넘어간다. 그 밖의 모르는 칸은 오타로 보고 멈춘다.

### 실제 / 추정 / 상상

새 사건은 `certainty`를 반드시 적는다.

| 값 | 뜻 | One Earth |
|---|---|---|
| `real` | 자리와 일이 확인됨 | 핀 |
| `estimated` | 학자들이 짐작하는 자리 | 핀, 지명 뒤에 `(추정)` |
| `imagined` | 작품 속에만 있는 자리 | 핀 없음, 지명 뒤에 `(상상)` |

### 안개(스포일러 가림)

`literature`가 있는 작품은 사건마다 `fog.at`을 적는다. 그 장까지 읽으면 열린다는 뜻이고, `0`은 처음부터 보인다.

`at`이 1 이상이면 `teaser`를 적는다. `one-earth.json`에는 **가린 글만** 나가고 제목, 설명, 지명, 핀은 나가지 않는다. 가린 글에 원래 제목이나 설명이 들어 있으면 멈춘다.

- 읽은 만큼 여는 화면은 아직 없다. 지금 One Earth에서는 가린 글이 계속 보인다. `fog`의 `at`과 `of`(전체 장 수)는 그 화면이 쓸 값이다.
- 가린 사건도 연도와 좌표는 자료에 남는다. 연도가 줄거리를 드러내면 그 사건은 올리지 않는다.
- 원본 `works/`는 공개 저장소에 있으므로 가리기 전의 글을 누구나 읽을 수 있다. 비공개 내용을 적지 않는다.

### 출처와 팩트

사건 → `facts` → `sources`로 잇는다. 팩트 하나는 확인할 수 있는 한 문장이다.

- `sources`: `type`은 `text`(작품 원문) `primary`(1차 사료) `scholarship`(연구) `reference`(사전류) `dataset`. `url`을 적으면 확인한 날 `checked`도 적는다. `url`이 없으면 `author`와 `year`를 적는다.
- `facts`: 출처가 하나 이상 있어야 한다. `status`는 `confirmed` `disputed` `unverified`. 공개한 작품은 `unverified`를 쓸 수 없다.
- 출처와 팩트는 원본에만 있고 One Earth 자료에는 나가지 않는다.

## 종료 코드

| 코드 | 뜻 |
|---|---|
| 0 | 정상 |
| 1 | `--check`에서 네 곳이 원본과 다름 |
| 2 | 원본이 잘못됐거나 쓸 수 없음. 까닭을 모두 적는다 |

## 자주 만나는 멈춤

- **`one-earth.json 이 없습니다`**: One Earth가 아직 합쳐지지 않은 브랜치다. 나머지만 하려면 `--without-one-earth`를 붙이고, 합친 뒤 다시 실행한다.
- **`공개된 사건 N건이 원본에 없음`**: 원본이 일부만 적혀 있다. `--init`으로 옮겨 오거나, 내릴 사건이면 `retired`에 적는다.
- **`통합 연표가 이 작품과 상관없이 이미 어긋나 있음`**: 먼저 `python scripts/build_home_timeline.py`를 돌린다.

## 검사

`python scripts/test_register_work.py`는 저장소를 임시 폴더에 옮겨 놓고 거기서만 돌린다. 공개 파일은 읽기만 한다.
