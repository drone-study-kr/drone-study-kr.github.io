#!/usr/bin/env python3
"""MUSE_PROMPT_TEMPLATE.md 를 만든다 (개발자용): 자산 목록은 catalog.json, 모범 답은 examples/ 에서 읽으므로 늘 같은 내용이다.
   python3 tools/scene-factory/engine/tools/make_prompt.py"""
import json
from pathlib import Path
F = Path(__file__).resolve().parents[2]; A = json.loads((F / 'catalog.json').read_text('utf8'))['assets']; BI = {'desert': '사막', 'plain': '들판', 'mountain': '설산', None: '땅 어디나'}
yr = lambda y: f'기원전 {-y}' if y < 0 else str(y)
def era(a): return '' if a['era'][0] <= -9999 else f'{yr(a["era"][0])}~' + (yr(a['era'][1]) if a['era'][1] < 9999 else '')
def rows(f): return '\n'.join(f'| `{k}` | {a["ko"]} | {a["max"]} | {a["speed"][1]} | {era(a)} | {" ".join(x for x in ["대포" if a.get("cannon") else "", BI.get(a["biome"], "") if a["domain"] == "land" else "", "높이 칸 필요" if "altitude" in a else ""] if x)} |' for k, a in A.items() if f(a))
def js(p):
    d = json.loads((F / 'examples' / p).read_text('utf8')); c = lambda o: json.dumps(o, ensure_ascii=False); L = ['{'] + [f'  "{k}": {c(d[k])},' for k in ('theme', 'timeOfDay', 'weather', 'cameraPreset')]
    L += ['  "units": ['] + ['    ' + c(u) + (',' if i < len(d['units']) - 1 else '') for i, u in enumerate(d['units'])] + ['  ],', '  "events": [']
    for i, e in enumerate(d['events']): L += ['    ' + c({k: v for k, v in e.items() if k != 'caption'})[:-1] + ',', '      "caption": {'] + [f'        "{l}": {c(t)}' + (',' if l != 'zh-CN' else '') for l, t in e['caption'].items()] + ['      } }' + (',' if i < len(d['events']) - 1 else '')]
    return '\n'.join(L + ['  ]', '}'])
H = '| ID | 무엇 | 최대 수 | 최대 빠르기 | 시대 | 덧붙임 |\n|---|---|---|---|---|---|'
T = f'''# 금강(Meta Muse)에게 붙여 넣는 글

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
- JSON 하나만 답한다. 첫 글자는 {{ , 마지막 글자는 }} 이다. 설명, 인사, 코드 상자 표시, 주석은 쓰지 않는다.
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
{H}
{rows(lambda a: a['domain'] == 'sea')}

땅 (사막 · 들판 · 설산의 것은 서로 섞지 않는다)
{H}
{rows(lambda a: a['domain'] == 'land')}

하늘
{H}
{rows(lambda a: a['domain'] == 'air')}

우주 (theme 는 cosmos)
{H}
{rows(lambda a: a['domain'] == 'space')}

서재 (theme 는 literature, cameraPreset 은 night-library, count 1, at [0, 0], heading 0, speed 0. 다른 자산은 넣지 않는다)
{H}
{rows(lambda a: a['domain'] == 'indoor')}

표에 맞는 것이 없으면 가장 가까운 것을 고르고, 그래도 없으면 그 장면을 빼고 만든다. 없는 id 를 지어내지 않는다.

[모범 답 1] 대본: 해 질 녘, 두 함대가 줄지어 다가와 서로 포를 쏘고 앞장선 배에 불이 붙는다.
{js('naval-battle.json')}

[모범 답 2] 대본: 낙타 대상이 비단과 향신료를 싣고 사막을 지난다. 저녁 바람에 발자국이 지워진다.
{js('desert-caravan.json')}

이제 아래 대본으로 JSON 하나만 답한다.
[대본]
````

## 고치기 글

````text
네가 쓴 scene.json 이 검사에서 떨어졌다. 아래에 적힌 곳만 고치고 나머지는 그대로 두어 JSON 전체를 다시 답한다. 첫 글자는 {{ , 마지막 글자는 }} 이고 설명은 쓰지 않는다.
[검사 결과]
````
'''
(F / 'MUSE_PROMPT_TEMPLATE.md').write_text(T, 'utf8'); print(len(T), '자')
