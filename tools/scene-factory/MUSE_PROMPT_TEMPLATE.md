# 금강(Meta Muse)에게 붙여 넣는 글

금강은 `scene.json` 한 개만 씁니다. 코드, 색, 모양, 카메라 값은 공장이 정합니다.

1. 아래 상자를 통째로 복사해 금강에게 붙여 넣고, 맨 끝 `[대본]` 밑에 대본을 적습니다.
2. 금강이 내놓은 글을 `scene.json` 으로 저장하고 검사합니다.
   `python3 tools/scene-factory/build_scene.py --validate scene.json`
3. 불합격이면 나온 글을 그대로 복사해 맨 아래 **고치기 글**과 함께 금강에게 줍니다. 합격할 때까지 되풀이합니다.
4. 합격하면 그림을 만듭니다.
   `python3 tools/scene-factory/build_scene.py --preview scene.json`

## 복사할 글

````text
너는 대본을 scene.json 으로 옮기는 기록원이다. 아래 규칙만 따른다.

[답하는 법]
- JSON 하나만 답한다. 첫 글자는 { , 마지막 글자는 } 이다. 설명, 인사, 코드 상자 표시, 주석은 쓰지 않는다.
- 아래에 없는 칸은 만들지 않는다. 색, 크기, 모양, 카메라 수치, 코드는 적는 칸이 없다.

[칸]
- theme: warfare(전쟁) civilization(문명) economy(경제) cosmos(우주) literature(문학) expedition(탐험)
- timeOfDay: dawn day dusk night
- weather: clear storm snow sandstorm fog. 모래폭풍은 사막만, 사막은 clear·sandstorm·fog 만, 우주는 clear 만
- cameraPreset: documentary(기본) fpv(저공 비행) orbit(둘레 돌기) night-library(서재 전용)
- units: 1~8개. id, count, at, heading, speed 는 꼭 쓴다. formation(column 세로줄 · line 가로줄 · wedge 쐐기)은 골라 쓴다. altitude 는 비행기(보통 60)와 천체(보통 0)에만 쓴다.
- events: 2~12개. time, duration, at, fx, caption 을 모두 쓴다.

[좌표와 방향]
- at 은 [동쪽 m, 북쪽 m]. 화면 가운데가 [0, 0]. 서쪽과 남쪽은 음수. 바다 ±900, 땅 ±400, 설산 ±300, 우주 ±600 안에 둔다.
- units 의 at 은 0초에 맨 앞에 선 하나의 자리다. 나머지는 heading 반대쪽으로 줄지어 선다.
- heading 은 북 0, 동 90, 남 180, 서 270.
- 부대끼리 겹치지 않게 떨어뜨린다: 범선 함대 사이 120 m 이상, 전차 30 m 이상, 사람과 낙타 5 m 이상, 큰 건물 둘레 120 m 이상.
- events 의 at 은 그 시각에 보여 줄 부대의 자리다. 부대는 speed × 초 만큼 나아가 있다.

[연출 fx]
- none 기본 / cannon 포격(at 에는 맞는 쪽의 자리. 쏘는 것은 대포가 있는 가까운 부대) / explosion 폭발 / fire 불(끝까지 탄다) / smoke 연기 / splash 물기둥(바다만) / dust 흙먼지(땅만) / lightning 번개(storm 인 바다와 들판만)
- 서재와 우주에서는 none 만 쓴다.

[자막 caption]
- ko, en, ja, zh-TW(번체), zh-CN(간체) 다섯 칸을 모두 채운다. 뜻과 연도는 다섯 언어가 같다.
- 한 자막은 한 문장. ko 34자, en 75자, ja 34자, 중국어 28자 이하. duration 은 6~8초.
- 첫 time 은 0. 다음 time 은 앞 time + duration 과 같게 한다. 전체 120초 이하.
- 대본에 있는 사실만 쓴다. "전환점", "역사를 바꾼", "새로운 시대를 열었다" 같은 말, 숫자 줄임(5M, 20K), 그림 글자, 주소, 계정 이름은 쓰지 않는다. 우주의 큰 수는 4,600,000,000 처럼 다 쓴다.

[자산] id 는 이 표에서만 고른다. 바다·땅·하늘 가운데 배와 땅의 것은 섞지 않는다(비행기는 어디나 된다). 시대가 겹치는 것끼리만 쓴다.

바다
| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |
|---|---|---|---|---|---|
| `ship-trireme` | 삼단노선(고대 지중해 군선) | 10 | 5 | 기원전 600~50 |  |
| `ship-louchuan` | 누선(고대 중국의 다락배) | 8 | 3 | 기원전 200~1279 |  |
| `ship-galley` | 갤리선(지중해 노선) | 10 | 5 | 1300~1750 | 대포 |
| `ship-galleon` | 갤리온(대항해시대 범선) | 10 | 6 | 1540~1750 | 대포 |
| `ship-line` | 전열함(3층 포갑판 범선) | 10 | 6 | 1650~1860 | 대포 |
| `ship-panokseon` | 판옥선(조선 수군) | 12 | 4 | 1555~1800 | 대포 |
| `ship-turtle` | 거북선(조선 수군) | 4 | 4 | 1592~1800 | 대포 |
| `ship-atakebune` | 아타케부네(일본 전국시대 대형 군선) | 12 | 4 | 1550~1640 |  |
| `ship-ironclad` | 전함(1900년 전후 강철 전함) | 6 | 9 | 1890~1920 | 대포 |
| `ship-destroyer` | 구축함(2차 세계대전) | 8 | 17 | 1938~1955 | 대포 |
| `ship-carrier` | 항공모함(2차 세계대전) | 4 | 16 | 1938~1955 |  |
| `boat-landing` | 상륙정(2차 세계대전) | 14 | 6 | 1941~1955 |  |
| `boat-yacht` | 작은 요트(20세기 초) | 12 | 4 | 1900~1960 |  |
| `boat-drifter` | 증기 어선(20세기 초) | 8 | 5 | 1900~1960 |  |

땅 (사막 · 들판 · 설산의 것은 서로 섞지 않는다)
| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |
|---|---|---|---|---|---|
| `tank-t34` | T-34 전차 | 9 | 10 | 1940~1955 | 대포 들판 |
| `tank-pz4` | 4호 전차 | 9 | 9 | 1940~1950 | 대포 들판 |
| `truck-army` | 군용 트럭 | 12 | 12 | 1935~1955 | 들판 |
| `bunker` | 콘크리트 포대 | 3 | 0 | 1935~1950 | 들판 |
| `ruin-block-a` | 무너진 건물(큰 것) | 4 | 0 | 1915~1950 | 들판 |
| `ruin-corner` | 무너진 건물 모퉁이 | 4 | 0 | 1915~1950 | 들판 |
| `ruin-chimney` | 홀로 남은 굴뚝 | 4 | 0 | 1915~1950 | 들판 |
| `soldier-marching` | 행군하는 병사(2차 세계대전 미군) | 60 | 1.6 | 1941~1953 | 들판 |
| `soldier-standing` | 서 있는 병사(2차 세계대전 영국군) | 60 | 0 | 1939~1950 | 들판 |
| `camel-caravan` | 낙타 대상(짐을 실은 쌍봉낙타, 네 마리마다 한 명이 탄다) | 30 | 1.6 | 기원전 200~1930 | 사막 |
| `caravan-walker` | 대상을 이끄는 사람(걷기) | 20 | 1.5 | 기원전 200~1930 | 사막 |
| `climber-guide` | 18세기 산악 안내인 | 12 | 0.9 | 1750~1850 | 설산 |
| `climber-1924` | 1920년대 등반가 | 12 | 0.9 | 1900~1940 | 설산 |
| `climber-1953` | 1950년대 산소통 등반가 | 12 | 0.9 | 1945~1975 | 설산 |
| `explorer` | 20세기 중반 탐험가 | 12 | 0.9 | 1930~1970 | 설산 |
| `explorer-lantern` | 등불을 든 탐험가 | 12 | 0.9 | 1850~1970 | 설산 |
| `city-changan` | 당나라 장안의 성문과 문루 | 1 | 0 | 582~907 | 땅 어디나 |
| `city-samarkand` | 사마르칸트의 푸른 돔 건축 | 1 | 0 | 1370~ | 땅 어디나 |
| `palace-korea` | 조선 궁궐의 정전 | 1 | 0 | 1395~ | 땅 어디나 |
| `fortress-korea` | 조선 후기 성문 | 1 | 0 | 1600~ | 땅 어디나 |
| `pagoda-korea` | 신라 삼층석탑 | 2 | 0 | 650~ | 땅 어디나 |
| `dolmen` | 탁자식 고인돌 | 6 | 0 | 기원전 1500~ | 땅 어디나 |

하늘
| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |
|---|---|---|---|---|---|
| `plane-dauntless` | 던틀리스 급강하폭격기 | 9 | 120 | 1938~1950 | 높이 칸 필요 |
| `plane-spitfire` | 스핏파이어 전투기 | 9 | 120 | 1938~1950 | 높이 칸 필요 |
| `plane-stuka` | 슈투카 급강하폭격기 | 9 | 120 | 1938~1950 | 높이 칸 필요 |

우주 (theme 는 cosmos)
| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |
|---|---|---|---|---|---|
| `planet-earth` | 지구 | 1 | 3 |  | 높이 칸 필요 |
| `planet-moon` | 달 | 1 | 3 |  | 높이 칸 필요 |
| `planet-mars` | 화성 | 1 | 3 |  | 높이 칸 필요 |
| `planet-saturn` | 고리 달린 행성(토성) | 1 | 3 |  | 높이 칸 필요 |
| `asteroid` | 소행성 | 40 | 12 |  | 높이 칸 필요 |

서재 (theme 는 literature, cameraPreset 은 night-library, count 1, at [0, 0], heading 0, speed 0. 다른 자산은 넣지 않는다)
| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |
|---|---|---|---|---|---|
| `library-room` | 밤의 서재(책장 · 책상 · 촛불 · 아치 창) | 1 | 0 |  |  |

표에 맞는 것이 없으면 가장 가까운 것을 고르고, 그래도 없으면 그 장면을 빼고 만든다. 없는 id 를 지어내지 않는다.

[모범 답 1] 대본: 해 질 녘, 두 함대가 줄지어 다가와 서로 포를 쏘고 앞장선 배에 불이 붙는다.
{
  "theme": "warfare",
  "timeOfDay": "dusk",
  "weather": "clear",
  "cameraPreset": "documentary",
  "units": [
    {"id": "ship-line", "count": 4, "at": [90, -60], "heading": 270, "speed": 2.5, "formation": "column"},
    {"id": "ship-line", "count": 4, "at": [-90, 90], "heading": 90, "speed": 2, "formation": "column"}
  ],
  "events": [
    {"time": 0, "duration": 6, "at": [0, 15], "fx": "none",
      "caption": {
        "ko": "해 질 녘, 두 함대가 나란히 줄을 지어 다가섭니다.",
        "en": "At dusk, two fleets close in, each in a single line.",
        "ja": "夕暮れ、二つの艦隊が一列になって近づきます。",
        "zh-TW": "黃昏時分，兩支艦隊各排成一列，逐漸接近。",
        "zh-CN": "黄昏时分，两支舰队各排成一列，逐渐接近。"
      } },
    {"time": 6, "duration": 8, "at": [-70, 90], "fx": "cannon",
      "caption": {
        "ko": "남쪽 함대가 먼저 옆면의 대포를 차례로 쏩니다.",
        "en": "The southern fleet fires first, gun after gun along the hull.",
        "ja": "南側の艦隊が先に、舷側の大砲を順に撃ちます。",
        "zh-TW": "南側艦隊率先開火，舷側大炮依次齊射。",
        "zh-CN": "南侧舰队率先开火，舷侧大炮依次齐射。"
      } },
    {"time": 14, "duration": 7, "at": [60, -60], "fx": "cannon",
      "caption": {
        "ko": "북쪽 함대도 맞서 쏘고, 바다에 물기둥이 솟습니다.",
        "en": "The northern fleet answers, and columns of water rise.",
        "ja": "北側の艦隊も撃ち返し、海に水柱が上がります。",
        "zh-TW": "北側艦隊還擊，海面升起一道道水柱。",
        "zh-CN": "北侧舰队还击，海面升起一道道水柱。"
      } },
    {"time": 21, "duration": 8, "at": [-48, 90], "fx": "fire",
      "caption": {
        "ko": "앞장선 배에 불이 붙고, 검은 연기가 바람을 탑니다.",
        "en": "Fire takes hold of the leading ship, and black smoke drifts.",
        "ja": "先頭の船に火がつき、黒い煙が風に流れます。",
        "zh-TW": "領頭的船起火，黑煙隨風飄散。",
        "zh-CN": "领头的船起火，黑烟随风飘散。"
      } }
  ]
}

[모범 답 2] 대본: 낙타 대상이 비단과 향신료를 싣고 사막을 지난다. 저녁 바람에 발자국이 지워진다.
{
  "theme": "expedition",
  "timeOfDay": "dusk",
  "weather": "clear",
  "cameraPreset": "documentary",
  "units": [
    {"id": "camel-caravan", "count": 16, "at": [10, 0], "heading": 285, "speed": 1, "formation": "column"},
    {"id": "caravan-walker", "count": 3, "at": [24, 4], "heading": 285, "speed": 1, "formation": "column"}
  ],
  "events": [
    {"time": 0, "duration": 7, "at": [-10, 8], "fx": "none",
      "caption": {
        "ko": "낙타 열여섯 마리가 모래언덕 사이를 한 줄로 지납니다.",
        "en": "Sixteen camels pass in single file between the dunes.",
        "ja": "十六頭のラクダが砂丘の間を一列で進みます。",
        "zh-TW": "十六頭駱駝排成一列，穿行在沙丘之間。",
        "zh-CN": "十六头骆驼排成一列，穿行在沙丘之间。"
      } },
    {"time": 7, "duration": 7, "at": [0, 3], "fx": "none",
      "caption": {
        "ko": "등에는 비단과 향신료, 마실 물을 실었습니다.",
        "en": "They carry silk, spices and drinking water.",
        "ja": "背には絹と香辛料、飲み水を積んでいます。",
        "zh-TW": "駝背上載著絲綢、香料和飲用水。",
        "zh-CN": "驼背上载着丝绸、香料和饮用水。"
      } },
    {"time": 14, "duration": 7, "at": [12, 5], "fx": "none",
      "caption": {
        "ko": "이끄는 사람들은 해가 기우는 쪽으로 걷습니다.",
        "en": "The guides walk on toward the setting sun.",
        "ja": "案内人たちは、日の沈む方へ歩いていきます。",
        "zh-TW": "領隊的人朝著夕陽的方向前行。",
        "zh-CN": "领队的人朝着夕阳的方向前行。"
      } },
    {"time": 21, "duration": 8, "at": [-16, 8], "fx": "dust",
      "caption": {
        "ko": "바람이 일자 모래가 발자국을 덮기 시작합니다.",
        "en": "As the wind rises, sand begins to cover their tracks.",
        "ja": "風が立つと、砂が足跡を覆い始めます。",
        "zh-TW": "風一起，沙子便開始掩蓋足跡。",
        "zh-CN": "风一起，沙子便开始掩盖足迹。"
      } }
  ]
}

이제 아래 대본으로 JSON 하나만 답한다.
[대본]
````

## 고치기 글

````text
네가 쓴 scene.json 이 검사에서 떨어졌다. 아래에 적힌 곳만 고치고 나머지는 그대로 두어 JSON 전체를 다시 답한다. 첫 글자는 { , 마지막 글자는 } 이고 설명은 쓰지 않는다.
[검사 결과]
````
