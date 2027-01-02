# 좌표 메타 스키마 `usannote.place/1`

유적, 유물, 명화, 박물관, 문학, 전투, 과학, 탐험을 지구본에 세우는 모든 항목이 따르는 표준이다. 기계가 읽는 정의는 `data/schema.json`, 검사는 `python3 one-earth/tools/check_items.py`이다.

**아래 여덟 칸은 모두 필수다. 좌표가 없는 항목은 실을 수 없다.**

| 칸 | 값 | 뜻 |
|---|---|---|
| `id` | 영문 소문자, 숫자, `-` | 겹치지 않는 이름. 한 번 정하면 바꾸지 않는다(주소 `?item=`에 쓴다) |
| `lat` | -90 ~ 90 | 위도(WGS 84, 도) |
| `lon` | -180 ~ 180 | 경도(WGS 84, 도) |
| `country` | ISO 3166-1 alpha-2 | **지금** 그 자리가 속한 나라. 바다는 `XZ`, 예루살렘은 `XJ` |
| `category` | `heritage` `art` `literature` `battle` `science` `exploration` `museum` | 유적/건축, 그림/미술, 문학, 전투, 과학, 탐험, 박물관 |
| `year` | 정수, 0 없음 | 차례를 세우는 해. 기원전은 음수. 문학은 첫 발표 연도, 건축은 완공 연도. 화면에는 이 숫자가 아니라 원본의 때를 적은 글을 보인다 |
| `source` | `usn:<작품>#<장면>` 또는 `https://…` | 글과 연도를 확인할 수 있는 곳 |
| `certainty` | `exact` `approx` `inferred` | 아래 표 |

덧붙일 수 있는 칸: `fiction`(1이면 이야기가 지어낸 곳이거나 이야기 속 사건의 자리를 어림해 놓은 곳. 문학이면서 `inferred`인 항목에만 쓴다), `also`(함께 보여 줄 나라 목록), `lm`(여행 모드에서 '랜드마크'로 켜고 끄는 유적. 없으면 '문화재'), `m`(3D 모형 이름), `h`(여는 작품 주소), `noyear`(때를 적지 않음), `new`(사람의 확인을 기다리는 새 글), `fall`(함락된 도시의 폐허와 연기. 지도 핀의 `fall` 을 그대로 옮긴 것이며 뜻은 `assets/usan-world/ruins.js` 머리글).

## `certainty` — 좌표를 얼마나 믿을 수 있는가

| 값 | 뜻 | 핀 |
|---|---|---|
| `exact` | 지금 남아 있거나 발굴로 확인된 그 자리. 오차 1km 안 | 속이 찬 핀 |
| `approx` | 도시, 싸움터, 바다를 대표하는 자리 | 속이 찬 핀 |
| `inferred` | 전승이나 연구로 놓은 자리. 다른 의견이 있다 | 속이 빈 고리 |
| `inferred` + `fiction` | 이야기 속의 자리 | 속이 빈 마름모 |

화면의 배지는 셋이다. 글을 따로 적지 않고 위의 두 칸에서 셈한다.

| 배지 | 조건 | 지금 |
|---|---|---|
| 실재 | `exact`, `approx` | 474점 |
| 추정 | `inferred` | 36점 |
| 문학적 가상 | `inferred`이면서 `fiction` | 23점(`tools/build_items.py`의 `FICTION`. 설명 글에 그렇게 적혀 있는 것만 고른다) |

소설에 나와도 실제로 있는 곳(런던, 샤토 디프)은 실재, 실제 사건의 자리를 두고 의견이 갈리는 곳(적벽, 장판파)은 추정이다.

이야기 속에만 있어 좌표가 없는 곳(문학 지도의 `imagined`)은 지구본에 세우지 않는다.

## 나라를 정하는 법

- 경계는 Natural Earth 1:50m, 이름은 CLDR(`Intl.DisplayNames`)이다. 손으로 적지 않는다.
- 해안에서 45km 안의 바다는 가까운 나라, 그 밖은 `XZ`(바다)로 적는다.
- **예루살렘 `XJ`**: 국제법상 지위가 정해지지 않아 어느 나라로도 적지 않고 `also`로 이스라엘과 팔레스타인 목록에 함께 보인다.
- **크림반도**: 유엔 총회 결의 68/262에 맞춰 우크라이나.
- 국경에 선 산(몽블랑, 에베레스트)은 `also`로 두 나라에 함께 보인다.

## 항목을 더하는 법

1. 글과 연도는 원본(작품, 단어장, `assets/monuments/data/`, `one-earth/data/art.json`)에 적고, `tools/build_items.py`에는 좌표와 칸만 적는다.
2. `python3 one-earth/tools/build_items.py` → `data/items.json`, `data/text-<언어>.json`
3. `python3 one-earth/tools/check_items.py`
