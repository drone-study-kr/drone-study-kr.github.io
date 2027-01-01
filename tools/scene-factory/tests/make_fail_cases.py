#!/usr/bin/env python3
"""실패 예시 10종을 만든다(일부러 틀린 글이라 사이트 검사가 자료로 세지 않게 .json.txt 로 둔다): 금강 같은 AI 가 자주 하는 실수를 모범 예시에 하나씩 넣는다.  python3 tests/make_fail_cases.py"""
import copy, json
from pathlib import Path
H = Path(__file__).resolve().parent; N = json.loads((H.parent / 'examples/naval-battle.json').read_text('utf8')); C = json.loads((H.parent / 'examples/desert-caravan.json').read_text('utf8')); O = H / 'fail'; O.mkdir(exist_ok=True); X = []
def case(name, why, code, D=None, text=None): f = name + '.json.txt'; (O / f).write_text(text if text is not None else json.dumps(D, ensure_ascii=False, indent=2) + '\n', 'utf8'); X.append(dict(file=f, why=why, code=code))
d = copy.deepcopy(N); d['units'][0]['id'] = 'ship-battelship'; d['units'][1]['id'] = 'box'; case('01-unknown-asset', '목록에 없는 자산 ID, 기본 도형(상자)', ['asset'], d)
d = copy.deepcopy(N); d['units'][0]['at'] = [5200, -60]; d['events'][1]['at'] = [-90]; case('02-bad-coordinate', '범위를 벗어난 좌표, 수가 하나뿐인 좌표', ['range', 'items'], d)
d = copy.deepcopy(N); d['events'][1]['time'] = 4; case('03-caption-overlap', '자막 두 개가 같은 시간에 뜸', ['caption-overlap'], d)
d = copy.deepcopy(N); d['units'][0]['color'] = '#ff0000'; d['units'][0]['geometry'] = 'BoxGeometry'; d['bloom'] = 2.5; case('04-unknown-parameter', '규격에 없는 칸(색 · 도형 · 번짐)', ['unknown'], d)
d = copy.deepcopy(N); del d['events'][0]['caption']['ja']; d['events'][2]['caption']['zh-TW'] = d['events'][2]['caption']['zh-CN']; case("05-missing-language", '일본어 자막 없음, 번체 칸에 간체 글', ["missing", "lang"], d)
d = copy.deepcopy(N); d['units'].append(dict(id='tank-t34', count=3, at=[0, 200], heading=90, speed=3)); case('06-tank-on-the-sea', '바다 위의 전차', ['mix'], d)
d = copy.deepcopy(N); d['units'][1]['at'] = [60, -60]; case('07-units-collide', '두 함대가 같은 자리에 겹침', ['overlap'], d)
d = copy.deepcopy(C); d['weather'] = 'snow'; d['events'][3]['fx'] = 'cannon'; case('08-wrong-weather-and-fx', '사막의 눈, 대포 없는 포격', ['weather', 'fx'], d)
d = copy.deepcopy(N); d['units'][0]['speed'] = 30; d['units'][1]['id'] = 'ship-trireme'; c = d['events'][0]['caption']; c['ko'] = '이 해전은 역사를 바꾼 전환점이었습니다.'; d['events'][2]['caption']['zh-TW'] = d['events'][2]['caption']['zh-CN']; case('09-unverified-values', '검증 안 된 빠르기, 안 맞는 시대, 상투어, 번체 칸의 간체', ['speed', 'era', 'caption', 'lang'], d)
t = json.dumps(N, ensure_ascii=False, indent=2); case('10-markdown-and-comment', '코드 상자 표시와 설명 글을 붙인 답', ['json'], text='```json\n' + t + '\n```\n위와 같이 만들었습니다!\n')
(H / 'cases.json').write_text(json.dumps(X, ensure_ascii=False, indent=1) + '\n', 'utf8'); print(len(X), '종')
