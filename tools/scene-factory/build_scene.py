#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""우산노트 Scene Factory — scene.json 하나로 3D 장면을 만든다

  python3 tools/scene-factory/build_scene.py --validate scene.json     검사만. 틀린 곳과 고치는 법을 한국어로 알려 준다
  python3 tools/scene-factory/build_scene.py --preview  scene.json     검사 → HTML 한 개 + 대표 캡처(out/<이름>/)
  python3 tools/scene-factory/build_scene.py --catalog                 쓸 수 있는 자산 ID 목록

  --out 폴더        결과를 넣을 곳(기본: 이 폴더의 out/<scene 파일 이름>)
  --no-capture      캡처 없이 HTML 만
  --size 1280x720   캡처 크기

종료 코드: 0 통과 · 1 scene.json 에 고칠 곳이 있음 · 2 공장 쪽 문제(자산 손상, 브라우저 없음, 그림 검사 불합격)
검사와 HTML 만들기는 파이썬 기본 기능만 쓴다. 캡처에는 playwright 와 크롬이 필요하다."""
import argparse, base64, difflib, hashlib, html, json, math, os, re, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCHEMA, CAT = HERE / 'scene.schema.json', HERE / 'catalog.json'
MAX_BYTES = 200_000
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
LN = {'ko': '한국어', 'en': '영어', 'ja': '일본어', 'zh-TW': '번체 중국어', 'zh-CN': '간체 중국어'}
BIOME = {'sea': '바다', 'desert': '사막', 'plain': '들판', 'mountain': '설산', 'space': '우주', 'library': '서재'}
LIMIT = {'sea': 900, 'desert': 400, 'plain': 400, 'mountain': 300, 'space': 600, 'library': 3}          # 가운데에서 잰 거리(m)
WEATHER_OK = {'sea': ['clear', 'storm', 'snow', 'fog'], 'desert': ['clear', 'sandstorm', 'fog'], 'plain': ['clear', 'storm', 'snow', 'fog'], 'mountain': ['clear', 'storm', 'snow', 'fog'], 'space': ['clear'], 'library': ['clear', 'storm', 'snow', 'fog']}
COLOR = {'warfare': '#A3625A', 'civilization': '#84709A', 'economy': '#A67C1A', 'cosmos': '#84709A', 'literature': '#A67C1A', 'expedition': '#46858C'}   # assets/theme-map.json 의 장르 색
CPS = {'ko': 11, 'en': 24, 'ja': 11, 'zh-TW': 9, 'zh-CN': 9}           # 1초에 읽는 글자 수
FX_KO = {'none': '연출 없음', 'cannon': '포격', 'explosion': '폭발', 'fire': '불', 'smoke': '연기', 'splash': '물기둥', 'dust': '흙먼지', 'lightning': '번개'}


# ───────────────────────── 1. JSON 읽기: 값마다 줄 번호를 기억한다 ─────────────────────────
class Bad(Exception):
    def __init__(s, line, what, fix): s.line, s.what, s.fix = line, what, fix


def parse(text):
    """엄격한 JSON 읽기. 반환: (값, {경로: 줄 번호}). 경로는 ('units', 0, 'id') 꼴"""
    lines, n, i, where = [0], len(text), 0, {}
    for m in re.finditer('\n', text): lines.append(m.end())
    def ln(p):
        lo, hi = 0, len(lines)
        while hi - lo > 1:
            k = (lo + hi) // 2
            if lines[k] <= p: lo = k
            else: hi = k
        return lo + 1
    def ws():
        nonlocal i
        while i < n and text[i] in ' \t\r\n': i += 1
        if text[i:i + 2] in ('//', '/*') or (i < n and text[i] == '#'): raise Bad(ln(i), '주석이 들어 있습니다', 'JSON 에는 주석을 쓸 수 없습니다. 이 줄의 설명 글을 지우세요')
    def string():
        nonlocal i
        a = i
        try: v, i = json.decoder.scanstring(text, i + 1, True)
        except json.JSONDecodeError: raise Bad(ln(a), '따옴표로 시작한 글이 제대로 닫히지 않았습니다', '글을 한 줄로 쓰고 끝에 " 를 넣으세요. 글 안의 큰따옴표는 \\" 로 적습니다')
        return v
    def value(path, depth=0):
        nonlocal i
        ws()
        if i >= n: raise Bad(ln(n - 1), '파일이 중간에 끊겼습니다', '마지막 } 까지 모두 들어 있는지 확인하고 다시 받으세요')
        if depth > 12: raise Bad(ln(i), '너무 깊게 겹쳐 있습니다', '모범 예시와 같은 모양으로 쓰세요')
        where[path] = ln(i); c = text[i]
        if c == '{':
            o, i = {}, i + 1; ws()
            if text[i:i + 1] == '}': i += 1; return o
            while True:
                ws(); k0 = i
                if text[i:i + 1] != '"': raise Bad(ln(min(i, n - 1)), '칸 이름이 있어야 할 자리입니다' if text[i:i + 1] != '}' else '마지막 칸 뒤에 쉼표가 남아 있습니다', '칸 이름은 "큰따옴표"로 감싸고, } 바로 앞의 쉼표는 지우세요')
                k = string(); ws()
                if text[i:i + 1] != ':': raise Bad(ln(min(i, n - 1)), f'"{k}" 뒤에 콜론(:)이 없습니다', f'"{k}": 값  모양으로 쓰세요')
                i += 1
                if k in o: raise Bad(ln(k0), f'"{k}" 칸이 두 번 나옵니다', '하나만 남기고 지우세요')
                o[k] = value(path + (k,), depth + 1); ws()
                if text[i:i + 1] == ',': i += 1; continue
                if text[i:i + 1] == '}': i += 1; return o
                raise Bad(ln(min(i, n - 1)), f'"{k}" 값 뒤에 쉼표(,)나 닫는 중괄호가 없습니다', '칸과 칸 사이에는 쉼표 하나, 마지막 칸 뒤에는 } 를 넣으세요')
        if c == '[':
            a, i = [], i + 1; ws()
            if text[i:i + 1] == ']': i += 1; return a
            while True:
                ws()
                if text[i:i + 1] == ']': raise Bad(ln(i), '목록의 마지막 값 뒤에 쉼표가 남아 있습니다', '] 바로 앞의 쉼표를 지우세요')
                a.append(value(path + (len(a),), depth + 1)); ws()
                if text[i:i + 1] == ',': i += 1; continue
                if text[i:i + 1] == ']': i += 1; return a
                raise Bad(ln(min(i, n - 1)), '목록의 값 사이에 쉼표(,)가 없거나 ] 로 닫히지 않았습니다', '값과 값 사이에 쉼표를 하나씩 넣고 끝을 ] 로 닫으세요')
        if c == '"': return string()
        m = re.compile(r'-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?').match(text, i)
        if m and m.end() > i and not re.match(r'[\w.]', text[m.end():m.end() + 1]):
            i = m.end(); v = float(m[0]) if m[2] or m[3] else int(m[0])
            if not math.isfinite(v): raise Bad(ln(i - 1), '수가 너무 큽니다', '규격 안의 수를 쓰세요')
            return v
        for w, v in (('true', True), ('false', False), ('null', None)):
            if text.startswith(w, i) and not re.match(r'\w', text[i + len(w):i + len(w) + 1]): i += len(w); return v
        raise Bad(ln(i), f'읽을 수 없는 값입니다: {text[i:i + 16].splitlines()[0]!r}', '글은 "큰따옴표"로 감싸고, 수는 따옴표와 단위 없이 숫자만 쓰세요(계산식, NaN, 작은따옴표 금지)')
    ws()
    if text[i:i + 3] == '```': raise Bad(1, '코드 상자 표시(```)가 들어 있습니다', '첫 줄의 ```json 과 마지막 줄의 ``` 를 지우고 { 로 시작해 } 로 끝나게 하세요')
    if text[i:i + 1] != '{': raise Bad(ln(min(i, max(0, n - 1))), '파일이 { 로 시작하지 않습니다', 'JSON 앞의 설명 글을 모두 지우세요. 첫 글자는 { 입니다')
    v = value(()); ws()
    if i < n: raise Bad(ln(i), '닫는 } 뒤에 다른 글이 더 있습니다', '마지막 } 뒤의 글(설명, ``` 표시)을 모두 지우세요')
    return v, where


# ───────────────────────── 2. 규격(scene.schema.json) 검사 ─────────────────────────
def where_ko(path):
    """('units', 0, 'id') → units 1번째 → id"""
    o = []
    for p in path: o.append(f'{p + 1}번째' if isinstance(p, int) else str(p))
    return ' → '.join(o) or '파일 전체'


class Report:
    def __init__(s, where): s.where, s.errors, s.notes = where, [], []
    def line(s, path):
        while path not in s.where and path: path = path[:-1]
        return s.where.get(path, 1)
    def add(s, path, what, fix, code): s.errors.append(dict(line=s.line(path), path=path, what=what, fix=fix, code=code))
    def has(s, path): return any(e['path'][:len(path)] == path for e in s.errors)


TYPES = {'object': (dict, '중괄호 { } 묶음'), 'array': (list, '대괄호 [ ] 목록'), 'string': (str, '"따옴표" 글'), 'number': ((int, float), '숫자'), 'integer': (int, '정수')}
SHAPE = {'geometry', 'mesh', 'shape', 'color', 'colour', 'material', 'texture', 'box', 'sphere', 'cylinder', 'cone', 'plane', 'scale', 'size', 'model', 'url', 'src', 'code', 'script', 'shader', 'js', 'html', 'primitive', 'radius', 'rotation', 'position', 'light', 'lights', 'camera', 'fov', 'opacity', 'metalness', 'roughness'}


def josa(w, a, b):
    """받침에 맞는 조사. josa('사건', '은', '는') → '사건은'"""
    c = re.sub(r'[^0-9A-Za-z가-힣]', '', str(w))[-1:]; f = (ord(c) - 0xAC00) % 28 > 0 if '가' <= c <= '힣' else c in '013678lmnrLMNR'
    return f'{w}{a if f else b}'


def near(x, L, cut=.6):
    m = difflib.get_close_matches(str(x).lower(), [v.lower() for v in L], 1, cut)
    return next((v for v in L if v.lower() == m[0]), None) if m else None


def check_schema(v, s, root, path, R):
    while '$ref' in s: s = root['$defs'][s['$ref'].rsplit('/', 1)[1]]
    here = where_ko(path)
    if 'enum' in s:
        if v in s['enum'] and isinstance(v, str): return
        if path and path[-1] == 'id' and len(path) == 3:
            g = near(v, s['enum'], .74); pre = [] if g else [x for x in s['enum'] if '-' in str(v) and x.startswith(str(v).split('-')[0] + '-')]; prim = re.search(r'box|cube|sphere|cylinder|cone|plane$|capsule|mesh|primitive|clay|blob|torus|geometry', str(v), re.I)
            R.add(path, f'자산 ID {json.dumps(v, ensure_ascii=False)} — 검증된 목록에 없는 이름입니다' + (' (상자·공 같은 기본 도형은 만들 수 없습니다)' if prim and not g else ''), (f'"{g}" 을(를) 쓰려던 것이면 그대로 바꾸세요. ' if g else f'이 가운데에서 고르세요: {" · ".join(pre)}. ' if pre else '') + '전체 목록: python3 tools/scene-factory/build_scene.py --catalog', 'asset'); return
        g = near(v, s['enum']); R.add(path, f'쓸 수 없는 값입니다: {json.dumps(v, ensure_ascii=False)}', (f'"{g}" 로 바꾸세요. ' if g else '') + '쓸 수 있는 값: ' + ' · '.join(s['enum']), 'enum'); return
    t = s.get('type')
    if t:
        T, ko = TYPES[t]
        if not isinstance(v, T) or isinstance(v, bool):
            if t == 'integer' and isinstance(v, float) and v == int(v): pass
            else: R.add(path, f'{ko} 자리에 다른 값이 들어 있습니다: {json.dumps(v, ensure_ascii=False)[:40]}', '따옴표와 단위를 빼고 숫자만 쓰세요' if t in ('number', 'integer') and isinstance(v, str) else f'{ko} 모양으로 바꾸세요. MUSE_PROMPT_TEMPLATE.md 의 예시와 같은 모양으로 쓰면 됩니다', 'type'); return
    if t == 'object':
        P = s.get('properties', {})
        for k in v:
            if k in P: continue
            g = near(k, P); R.add(path + (k,), f'규격에 없는 칸입니다: "{k}"' + (' — 모양·색·크기·코드는 공장이 정하므로 적을 수 없습니다' if k.lower() in SHAPE else ''), (f'"{g}" 칸을 잘못 쓴 것이면 이름을 고치고, 아니면 지우세요. ' if g else '이 칸을 지우세요. ') + '쓸 수 있는 칸: ' + ' · '.join(P), 'unknown')
        for k in s.get('required', []):
            if k not in v: R.add(path, f'꼭 있어야 할 "{k}" 칸이 없습니다' + (f' ({LN[k]} 자막)' if k in LN else ''), f'"{k}" 칸을 더하세요' + (f': {root_desc(P.get(k, {}), root)}' if root_desc(P.get(k, {}), root) else ''), 'missing')
        for k in v:
            if k in P: check_schema(v[k], P[k], root, path + (k,), R)
    if t == 'array':
        if len(v) < s.get('minItems', 0) or len(v) > s.get('maxItems', 1e9):
            a, b = s.get('minItems', 0), s.get('maxItems')
            R.add(path, f'값이 {len(v)}개입니다', f'{a}개로 맞추세요. 좌표는 [동쪽 m, 북쪽 m] 두 수입니다' if a == b else f'{a}~{b}개로 맞추세요', 'items')
            if a == b: return
        for i, x in enumerate(v): check_schema(x, s['items'], root, path + (i,), R)
    if t in ('number', 'integer') and isinstance(v, (int, float)):
        a, b = s.get('minimum', -math.inf), s.get('maximum', math.inf)
        if not a <= v <= b: R.add(path, f'범위를 벗어난 값입니다: {v}', f'{a}~{b} 사이의 수를 쓰세요', 'range')
    if t == 'string':
        if not v.strip(): R.add(path, '글이 비어 있습니다', '글을 채우세요', 'empty')
        elif len(v) > s.get('maxLength', 1e9): R.add(path, f'글이 {len(v)}자로 너무 깁니다', f'{s["maxLength"]}자 이하로 줄이세요. 두 줄을 넘으면 화면을 가립니다', 'long')
        elif len(v) < s.get('minLength', 0): R.add(path, '글이 너무 짧습니다', f'{s["minLength"]}자 이상 쓰세요', 'short')


def root_desc(s, root):
    while '$ref' in s: s = root['$defs'][s['$ref'].rsplit('/', 1)[1]]
    return s.get('description', '') + (' — ' + ' · '.join(s['enum']) if 'enum' in s and len(s['enum']) < 12 else '')


# ───────────────────────── 3. 뜻 검사: 좌표 · 겹침 · 시대 · 연출 · 자막 ─────────────────────────
def slots(n, form, sp, files):      # engine/src/units.js 의 slots() 와 같은 식
    S = []
    for i in range(n):
        if form == 'line': S.append((0, (i - (n - 1) / 2) * sp))
        elif form == 'wedge': k = math.ceil(i / 2); S.append((-k * sp, (1 if i % 2 else -1) * k * sp * .8))
        else: w = files or 1; row, c = divmod(i, w); m = min(w, n - row * w); S.append((-row * sp, (c - (m - 1) / 2) * sp))
    return S


def places(u, a, t):
    """시각 t 의 자리 목록 [(동, 북)] 과 나아가는 방향"""
    h = math.radians(u['heading']); f, r = (math.sin(h), math.cos(h)), (math.cos(h), -math.sin(h)); x, y = u['at'][0] + f[0] * u['speed'] * t, u['at'][1] + f[1] * u['speed'] * t
    return [(x + f[0] * p + r[0] * q, y + f[1] * p + r[1] * q) for p, q in slots(u['count'], u.get('formation', 'column'), a['spacing'], a.get('files', 1))], f


def seg_gap(p, d, l, q, e, m):
    """두 막대(가운데 p, 방향 d, 반길이 l)의 가장 가까운 거리"""
    best = 1e9
    for (A, D, L, B_, E_, M) in ((p, d, l, q, e, m), (q, e, m, p, d, l)):
        for k in (-1, -.5, 0, .5, 1):
            x, y = A[0] + D[0] * L * k, A[1] + D[1] * L * k; s = max(-M, min(M, (x - B_[0]) * E_[0] + (y - B_[1]) * E_[1])); best = min(best, math.hypot(x - B_[0] - E_[0] * s, y - B_[1] - E_[1] * s))
    return best


def year(y): return f'기원전 {-y}년' if y < 0 else f'{y}년'


def biome_of(D, A):
    doms = {A[u['id']]['domain'] for u in D['units']}
    if 'indoor' in doms: return 'library'
    if 'space' in doms: return 'space'
    if 'sea' in doms: return 'sea'
    if D['weather'] == 'sandstorm': return 'desert'
    b = [A[u['id']]['biome'] for u in D['units'] if A[u['id']]['domain'] == 'land' and A[u['id']]['biome']]
    if b: return b[0]
    return 'mountain' if D['theme'] == 'expedition' else 'plain'


def check_meaning(D, A, R):
    U, E = D['units'], D['events']; dur = E[-1]['time'] + E[-1]['duration'] + 1.5; bad_units = False
    for i, u in enumerate(U):
        a, p = A[u['id']], ('units', i); nm = f'{i + 1}번째 부대 {a["ko"].split("(")[0]}'
        if u['count'] > a['max']: R.add(p + ('count',), f'{nm}: 수가 {u["count"]}인데 이 자산의 한도는 {a["max"]}입니다', f'{a["max"]} 이하로 줄이거나 부대를 둘로 나누세요', 'count'); bad_units = True
        lo, hi = a['speed']
        if not lo <= u['speed'] <= hi: R.add(p + ('speed',), f'{nm}: 검증되지 않은 빠르기입니다({u["speed"]} m/s)', f'{lo}~{hi} m/s 사이로 쓰세요' if hi else '움직이지 않는 자산입니다. 0 으로 쓰세요', 'speed')
        if 'altitude' in a:
            al, ah = a['altitude']
            if 'altitude' not in u: R.add(p, f'{nm}: "altitude"(높이) 칸이 없습니다', f'{al}~{ah} 사이의 높이(m)를 더하세요' + ('. 보통 비행기는 60' if a['domain'] == 'air' else '. 보통 천체는 0'), 'altitude')
            elif not al <= u['altitude'] <= ah: R.add(p + ('altitude',), f'{nm}: 높이가 범위를 벗어났습니다({u["altitude"]} m)', f'{al}~{ah} 사이로 쓰세요', 'altitude')
        elif 'altitude' in u: R.add(p + ('altitude',), f'{nm}: 배와 땅 위의 자산에는 높이를 적지 않습니다', '"altitude" 칸을 지우세요. 물과 땅의 높이는 공장이 맞춥니다', 'altitude')
    # 땅 종류
    doms = {A[u['id']]['domain']: i for i, u in reversed(list(enumerate(U)))}; mixed = False
    for a, b, m in (('sea', 'land', '배는 육지에, 병사·전차·건물은 바다에 둘 수 없습니다'), ('indoor', 'sea', '서재 안에는 다른 자산을 넣을 수 없습니다'), ('indoor', 'land', '서재 안에는 다른 자산을 넣을 수 없습니다'), ('indoor', 'air', '서재 안에는 다른 자산을 넣을 수 없습니다'), ('indoor', 'space', '서재 안에는 다른 자산을 넣을 수 없습니다'), ('space', 'sea', '천체는 우주 장면에만 씁니다'), ('space', 'land', '천체는 우주 장면에만 씁니다'), ('space', 'air', '천체는 우주 장면에만 씁니다')):
        if a in doms and b in doms:
            i, j = doms[a], doms[b]; R.add(('units', max(i, j), 'id'), f'한 장면에 함께 둘 수 없는 자산입니다: "{U[i]["id"]}" + "{U[j]["id"]}" — {m}', '둘 가운데 한쪽을 빼세요. 둘 다 필요하면 scene.json 을 두 개로 나누세요', 'mix'); mixed = True; break
    B = biome_of(D, A); land = sorted({A[u['id']]['biome'] for u in U if A[u['id']]['domain'] == 'land' and A[u['id']]['biome']})
    if len(land) > 1: R.add(('units',), f'땅이 서로 다른 자산이 섞였습니다: {" · ".join(BIOME[b] for b in land)}', '한 장면에는 한 종류의 땅만 씁니다. --catalog 에서 같은 땅의 자산으로 바꾸세요', 'mix'); mixed = True
    if not mixed:
        if D['weather'] == 'sandstorm' and land and land != ['desert']: R.add(('weather',), f'모래폭풍은 사막에서만 씁니다(지금 자산은 {BIOME[land[0]]}용)', f'weather 를 {" · ".join(WEATHER_OK[land[0]])} 가운데 하나로 바꾸세요', 'weather')
        elif D['weather'] not in WEATHER_OK[B]: R.add(('weather',), f'{BIOME[B]} 장면에는 "{D["weather"]}" 날씨를 쓸 수 없습니다', f'{" · ".join(WEATHER_OK[B])} 가운데 하나로 바꾸세요', 'weather')
        if D['theme'] == 'cosmos' and B != 'space': R.add(('theme',), 'cosmos 장면인데 천체가 없습니다', 'units 에 planet-earth · planet-moon · planet-mars · planet-saturn · asteroid 가운데 하나를 넣거나 theme 를 바꾸세요', 'theme')
        if B == 'space' and D['theme'] != 'cosmos': R.add(('theme',), f'천체 자산은 theme 가 cosmos 일 때만 씁니다(지금 "{D["theme"]}")', 'theme 를 "cosmos" 로 바꾸세요', 'theme')
        cam = D['cameraPreset']
        if cam == 'night-library' and B != 'library': R.add(('cameraPreset',), 'night-library 카메라는 서재 안에서만 씁니다', 'units 를 library-room 하나로 바꾸거나 cameraPreset 을 documentary · fpv · orbit 로 바꾸세요', 'camera')
        if B == 'library' and cam != 'night-library': R.add(('cameraPreset',), f'서재 장면에는 "{cam}" 카메라를 쓸 수 없습니다', '"night-library" 로 바꾸세요', 'camera')
        if B == 'library' and D['theme'] != 'literature': R.add(('theme',), '서재는 theme 가 literature 일 때만 씁니다', 'theme 를 "literature" 로 바꾸세요', 'theme')
        # 시대
        if D['theme'] != 'literature':
            for i in range(len(U)):
                for j in range(i):
                    p, q = A[U[j]['id']], A[U[i]['id']]
                    if max(p['era'][0], q['era'][0]) > min(p['era'][1], q['era'][1]): R.add(('units', i, 'id'), f'시대가 맞지 않습니다: {p["ko"]} {year(p["era"][0])}~{year(p["era"][1])} + {q["ko"]} {year(q["era"][0])}~{year(q["era"][1])}', '같은 시대의 자산으로 바꾸세요', 'era')
        # 좌표
        lim = LIMIT[B]; far = False
        for i, u in enumerate(U):
            a = A[u['id']]; L = 3000 if a['domain'] == 'air' else lim
            for t, w in ((0, '시작할 때'), (dur, f'끝날 때({dur:g}초)')):
                P = places(u, a, t)[0]; x = max(P, key=lambda q: max(abs(q[0]), abs(q[1])))
                if max(abs(x[0]), abs(x[1])) > L: R.add(('units', i, 'at'), f'{i + 1}번째 부대 {josa(a["ko"].split("(")[0], "이", "가")} {w} [{x[0]:.0f}, {x[1]:.0f}] 로 {BIOME[B]} 무대(±{L} m) 밖에 있습니다', '가운데 [0, 0] 에 가깝게 옮기' + ('거나 speed 를 줄이' if u['speed'] and w[0] == '끝' else '거나 count 를 줄이' if u['count'] > 1 else '') + '세요', 'coord'); far = True; break
        for i, e in enumerate(E):
            if max(abs(e['at'][0]), abs(e['at'][1])) > (3000 if any(A[u['id']]['domain'] == 'air' for u in U) else lim): R.add(('events', i, 'at'), f'{i + 1}번째 사건의 자리 {e["at"]} 는 {BIOME[B]} 무대(±{lim} m) 밖입니다', f'각 수를 -{lim}~{lim} 사이로 쓰세요', 'coord'); far = True
        # 부대끼리 부딪힘
        if not far and not bad_units and B != 'library':
            seen = set()
            for k in range(25):
                t = dur * k / 24; S = []
                for i, u in enumerate(U):
                    a = A[u['id']]; P, f = places(u, a, t); W = a['size'][1] * a.get('ring', 1); L = a['size'][0] * a.get('ring', 1); S += [(i, q, f, max(0, (L - W) / 2), W / 2, u.get('altitude', 0), a) for q in P]
                for x in range(len(S)):
                    for y in range(x):
                        a, b = S[y], S[x]
                        if a[0] == b[0] or (a[0], b[0]) in seen or ('air' in (a[6]['domain'], b[6]['domain']) and abs(a[5] - b[5]) > 25) or (a[6]['domain'] == 'space' and abs(a[5] - b[5]) > a[4] + b[4]): continue
                        if math.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1]) > a[3] + a[4] + b[3] + b[4]: continue
                        g = seg_gap(a[1], a[2], a[3], b[1], b[2], b[3]) - a[4] - b[4]
                        if g < 0: seen.add((a[0], b[0])); R.add(('units', b[0], 'at'), f'{a[0] + 1}번째 부대({a[6]["ko"].split("(")[0]})와 {b[0] + 1}번째 부대({b[6]["ko"].split("(")[0]})가 {t:.0f}초에 [{b[1][0]:.0f}, {b[1][1]:.0f}] 근처에서 겹칩니다', f'둘 사이를 {math.ceil(-g + 5)} m 더 벌리거나 heading · speed 를 바꾸세요', 'overlap')
        # 사건과 연출
        for i, e in enumerate(E):
            p = ('events', i); fx, t = e['fx'], e['time']; ds = []
            for j, u in enumerate(U):
                a = A[u['id']]; P, _ = places(u, a, t + e['duration'] * .4); ds += [(math.hypot(q[0] - e['at'][0], q[1] - e['at'][1]), j, q) for q in P]
            d, j, q = min(ds)
            if B not in ('library',) and d > 260 + A[U[j]['id']]['size'][0]: R.add(p + ('at',), f'{i + 1}번째 사건의 자리 {e["at"]} 둘레에 아무것도 없습니다(가장 가까운 부대까지 {d:.0f} m)', f'{t:g}초에 {j + 1}번째 부대가 있는 [{q[0]:.0f}, {q[1]:.0f}] 가까이로 옮기세요', 'coord')
            no = {'library': '서재', 'space': '우주'}.get(B)
            if no and fx != 'none': R.add(p + ('fx',), f'{no} 장면에서는 "{fx}" 연출을 쓸 수 없습니다', '"none" 으로 바꾸세요', 'fx'); continue
            if fx == 'splash' and B != 'sea': R.add(p + ('fx',), '물기둥(splash)은 바다에서만 씁니다', '"dust" 나 "explosion" 으로 바꾸세요', 'fx')
            if fx == 'dust' and B == 'sea': R.add(p + ('fx',), '흙먼지(dust)는 땅에서만 씁니다', '"splash" 나 "smoke" 로 바꾸세요', 'fx')
            if fx == 'lightning' and (D['weather'] != 'storm' or B == 'mountain'): R.add(p + ('fx',), '번개(lightning)는 weather 가 storm 인 바다와 들판에서만 씁니다', 'weather 를 "storm" 으로 바꾸거나 fx 를 "none" 으로 바꾸세요', 'fx')
            if fx == 'cannon':
                G = [(dd, jj) for dd, jj, _ in ds if A[U[jj]['id']].get('cannon')]
                if not G: R.add(p + ('fx',), '포를 가진 부대가 없어 포격(cannon)을 그릴 수 없습니다', '대포가 있는 자산(' + ' · '.join(k for k, a in A.items() if a.get('cannon'))[:120] + ' …)을 넣거나 fx 를 바꾸세요', 'fx')
                elif not [1 for dd, jj in G if A[U[jj]['id']]['size'][0] * .7 < dd < 600]: R.add(p + ('at',), f'포격이 떨어질 자리 {e["at"]} 는 쏘는 부대와 너무 가깝거나 600 m 보다 멉니다(가장 가까운 포까지 {min(G)[0]:.0f} m)', 'at 에는 포를 쏘는 쪽이 아니라 맞는 쪽의 좌표를 적으세요', 'coord')
    return B, dur


def check_time(E, R):
    dur = E[-1]['time'] + E[-1]['duration'] + 1.5
    if E[0]['time'] != 0: R.add(('events', 0, 'time'), f'첫 사건이 {E[0]["time"]}초에 시작합니다', '첫 사건의 time 은 0 이어야 합니다', 'time')
    for i in range(1, len(E)):
        a, b = E[i - 1], E[i]; end = a['time'] + a['duration']
        if b['time'] < a['time']: R.add(('events', i, 'time'), f'{i + 1}번째 사건({b["time"]}초)이 앞 사건({a["time"]}초)보다 먼저입니다', '시간이 빠른 것부터 차례로 적으세요', 'time')
        elif b['time'] < end: R.add(('events', i, 'time'), f'자막이 겹칩니다: {i}번째 자막은 {a["time"]:g}~{end:g}초인데 {i + 1}번째 자막이 {b["time"]:g}초에 시작합니다', f'{i + 1}번째 time 을 {end:g} 이상으로 늦추거나 {i}번째 duration 을 {max(0, b["time"] - a["time"]):g} 이하로 줄이세요', 'caption-overlap')
        elif b['time'] - end > 8: R.add(('events', i, 'time'), f'{i}번째와 {i + 1}번째 사건 사이가 {b["time"] - end:g}초 비어 있습니다', '8초 이하로 줄이거나 사이에 사건을 하나 더 넣으세요', 'time')
    if dur > 122: R.add(('events', len(E) - 1, 'time'), f'전체가 {dur:g}초로 너무 깁니다', '120초 안에 끝내거나 scene.json 을 둘로 나누세요', 'time')


CLICHE = [r'전환점', r'역사를 바꾼', r'역사를 뒤바꾼', r'새로운 시대를 (열|연)', r'turning point', r'changed (the course of )?history', r'ushered in a new era', r'転換点', r'歴史を変えた', r'新たな時代を切り', r'轉捩點', r'转折点', r'轉折點', r'改變(了)?歷史', r'改变(了)?历史', r'開創(了)?新時代', r'开创(了)?新时代']
ZH = json.loads((HERE / 'rules/zh.json').read_text('utf8'))


def check_caption(D, e, path, i, R):
    C = e['caption']; k = f'{i + 1}번째 자막'
    for l in LANGS:
        s, p = C[l], path + (l,)
        if R.has(p) or len(s.strip()) < 2: continue
        def bad(what, fix, code='caption'): R.add(p, f'{k}({LN[l]}): {what}', fix, code)
        if re.search(r'[\n\r\t]', s): bad('줄바꿈이 들어 있습니다', '한 줄로 쓰세요. 줄은 화면 폭에 맞춰 저절로 나뉩니다'); continue
        if re.search(r'<[^>]*>|https?:|www\.|[{}\\]|\$\(|function\s*\(', s): bad('태그·주소·코드가 들어 있습니다', '읽을 글만 남기세요'); continue
        if re.search(r'@\w|우산노트|[\U0001F000-\U0001FAFF\u2600-\u27BF]', s): bad('계정 이름·상표·그림 글자가 들어 있습니다', '지우세요. 서명은 공장이 저절로 넣습니다'); continue
        m = re.search(r'(?<![A-Za-z])\d[\d.,]*\s?(K|M|B|Gyr|Myr|bn)\b', s)
        if m: bad(f'숫자 줄임말이 있습니다: "{m[0]}"', '그 언어의 자연스러운 표기로 풀어 쓰세요(예: 3만 명 · 30,000 · 3万人)')
        if D.get('theme') == 'cosmos' and re.search(r'\d\s*[만억조]|\d\s*(million|billion|trillion)|\d\s*[万億兆萬亿]', s): bad('우주 장면의 큰 수를 줄여 썼습니다', '쉼표가 든 풀 숫자로 쓰세요(예: 4,600,000,000)')
        for c in CLICHE:
            m = re.search(c, s, re.I)
            if m: bad(f'상투어가 있습니다: "{m[0]}"', '무슨 일이 있었는지를 그대로 쓰세요'); break
        hg, kn, cj = re.search(r'[가-힣]', s), re.search(r'[ぁ-んァ-ヶ]', s), re.search(r'[一-鿿]', s)
        if l == 'ko' and not hg: bad('한글이 없습니다', '한국어 문장을 넣으세요', 'lang')
        if l == 'en' and (hg or kn or cj): bad('영어가 아닌 글자가 섞였습니다', '영어 문장만 넣으세요', 'lang')
        if l == 'ja' and (hg or not kn): bad('일본어 문장이 아닙니다' if not kn else '한글이 섞였습니다', '가나가 들어간 일본어 문장을 넣으세요', 'lang')
        if l.startswith('zh') and (hg or kn or not cj): bad('중국어 문장이 아닙니다', f'{LN[l]} 문장을 넣으세요', 'lang')
        if l == 'zh-TW':
            x = [c for c in s if c in ZH['simplified_only']]
            if x: bad(f'간체 글자가 섞였습니다: {" ".join(dict.fromkeys(x))}', '번체 글자로 바꾸세요', 'lang')
        if l == 'zh-CN':
            x = [c for c in s if c in ZH['traditional_only']]
            if x: bad(f'번체 글자가 섞였습니다: {" ".join(dict.fromkeys(x))}', '간체 글자로 바꾸세요', 'lang')
        need = len(s) / CPS[l]
        if need > e['duration'] + .3: bad(f'{len(s)}자를 {e["duration"]:g}초에 읽을 수 없습니다', f'duration 을 {math.ceil(need)} 이상으로 늘리거나 글을 줄이세요', 'read')
    ys = set(re.findall(r'(?<!\d)(\d{3,4})(?=년)', C['ko']))
    for l in LANGS[1:]:
        miss = [y for y in ys if C[l] and y not in re.sub(r'(?<=\d),(?=\d{3})', '', C[l])]
        if miss and not R.has(path + (l,)): R.add(path + (l,), f'{k}({LN[l]}): 한국어 자막의 연도({" · ".join(miss)})가 빠졌거나 다릅니다', '5개국어의 연도를 똑같이 맞추세요', 'year')


# ───────────────────────── 4. 묶어서 검사 ─────────────────────────
def load(path):
    p = Path(path)
    if not p.is_file(): return None, None, [dict(line=0, path=(), what=f'파일이 없습니다: {path}', fix='파일 이름과 폴더를 확인하세요', code='file')], None, 0
    raw = p.read_bytes()
    if len(raw) > MAX_BYTES: return None, None, [dict(line=0, path=(), what=f'파일이 너무 큽니다({len(raw):,} 바이트)', fix=f'scene.json 은 {MAX_BYTES:,} 바이트를 넘지 않습니다', code='file')], None, 0
    try: text = raw.decode('utf-8-sig')
    except UnicodeDecodeError: return None, None, [dict(line=0, path=(), what='글자 형식이 UTF-8 이 아닙니다', fix='UTF-8 로 다시 저장하세요', code='file')], None, 0
    if not text.strip(): return None, None, [dict(line=1, path=(), what='파일이 비어 있습니다', fix='scene.json 내용을 넣으세요', code='json')], None, 0
    try: D, where = parse(text)
    except Bad as e: return None, None, [dict(line=e.line, path=(), what=e.what, fix=e.fix, code='json')], None, 0
    schema, cat = json.loads(SCHEMA.read_text('utf8')), json.loads(CAT.read_text('utf8')); R = Report(where); check_schema(D, schema, schema, (), R)
    E = D.get('events'); E = E if isinstance(E, list) else []
    num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    if E and all(isinstance(e, dict) and num(e.get('time')) and num(e.get('duration')) for e in E): check_time(E, R)
    for i, e in enumerate(E):                            # 다른 칸이 틀려도 자막은 한 번에 함께 본다
        if isinstance(e, dict) and num(e.get('duration')) and isinstance(e.get('caption'), dict): check_caption(D, dict(e, caption={l: e['caption'].get(l) if isinstance(e['caption'].get(l), str) else '' for l in LANGS}), ('events', i, 'caption'), i, R)
    if any(e['code'] in ('asset', 'enum', 'unknown', 'missing', 'type', 'items', 'range') for e in R.errors): return D, cat, R.errors, None, 0        # 칸이 어긋나면 자리 · 시대 · 연출 검사는 고친 뒤에
    B, dur = check_meaning(D, cat['assets'], R); return D, cat, R.errors, B, dur


def show(path, errs, out=sys.stdout):
    errs = sorted(errs, key=lambda e: e['line']); print(f'✖ 불합격: {Path(path).name} — 고칠 곳 {len(errs)}군데\n', file=out)
    for k, e in enumerate(errs, 1): print(f'{k}. {e["line"]}번째 줄 · {where_ko(e["path"])}' if e['line'] else f'{k}. {where_ko(e["path"])}', file=out); print(f'   문제: {e["what"]}', file=out); print(f'   고치기: {e["fix"]}\n', file=out)
    print('고친 뒤 같은 명령을 다시 실행하세요. 모두 고치기 전에는 그림을 만들지 않습니다.', file=out)


def summary(D, cat, B, dur):
    A = cat['assets']; return f'배경 {BIOME[B]}(자산을 보고 자동) · {dur:g}초 · 부대 {len(D["units"])}개({sum(u["count"] for u in D["units"])}) · 사건 {len(D["events"])}개 · 자막 5개국어'


# ───────────────────────── 5. HTML 만들기 ─────────────────────────
def b64(p): return base64.b64encode(p.read_bytes()).decode()


def build_html(D, cat, B, dur, name):
    A, ids = cat['assets'], [u['id'] for u in D['units']]; files = sorted({A[i]['file'] for i in ids if A[i].get('file')})
    LAY = {1, 7} | {l for i in ids for l in A[i]['tex']} | {'desert': {6}, 'plain': {6}, 'mountain': {6, 8}}.get(B, set())
    sky = {'dawn': 'sky-dawn', 'day': 'sky-day', 'dusk': 'sky-dusk', 'night': 'sky-overcast'}[D['timeOfDay']]
    sky = {'storm': 'sky-winter' if B == 'mountain' else 'sky-storm', 'snow': 'sky-winter', 'fog': 'sky-overcast', 'sandstorm': 'sky-overcast'}.get(D['weather'], sky)
    if B in ('space', 'library'): sky = 'sky-overcast'
    tex = [f'{k}{l}' for l in sorted(LAY) for k in 'cn'] + ['ripple', 'foam', sky] + (['sand'] if B == 'desert' else []) + (['earth-c', 'earth-cloud', 'earth-night'] if 'planet-earth' in ids else [])
    for f in files:                                       # 검증된 자산인지 지문(sha256)으로 확인
        p = HERE / 'assets/models' / (f + '.bin'); want = next(A[i]['sha256'] for i in ids if A[i].get('file') == f)
        if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest() != want: raise SystemError(f'자산 파일이 없거나 바뀌었습니다: assets/models/{f}.bin — git checkout -- tools/scene-factory/assets 로 되돌리세요')
    for t in tex:
        p = HERE / 'assets/tex' / (t + '.webp')
        if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest() != cat['textures'].get(t): raise SystemError(f'무늬 파일이 없거나 바뀌었습니다: assets/tex/{t}.webp — git checkout -- tools/scene-factory/assets 로 되돌리세요')
    KEEP = ('domain', 'size', 'spacing', 'file', 'parts', 'rig', 'kind', 'gait', 'files', 'jitter', 'hull', 'deck', 'mat', 'double', 'smoke', 'cannon', 'landmark', 'sink', 'people', 'speedFoam', 'spin0', 'altitude')
    S = dict(theme=D['theme'], timeOfDay=D['timeOfDay'], weather=D['weather'], cameraPreset=D['cameraPreset'], biome=B, duration=dur, color=COLOR[D['theme']], events=D['events'],
             units=[dict(id=u['id'], count=int(u['count']), at=u['at'], heading=u['heading'], speed=u['speed'], formation=u.get('formation', 'column'), altitude=u.get('altitude', 0), asset={k: A[u['id']][k] for k in KEEP if k in A[u['id']]}) for u in D['units']])
    js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    data = js(dict(models={f: b64(HERE / 'assets/models' / (f + '.bin')) for f in files}, tex={t: b64(HERE / 'assets/tex' / (t + '.webp')) for t in tex}))
    eng = lambda n: (HERE / 'engine' / n).read_text('utf8').replace('</script', '<\\/script')
    def sign(n):                                          # 서명은 사이트의 것 하나만 쓴다(CLAUDE.md S25 · S28). 베껴 두지 않고 그때그때 읽는다
        p = HERE.parents[1] / 'assets' / n
        if not p.is_file(): raise SystemError(f'서명 파일이 없습니다: assets/{n} — 이 폴더를 저장소 안의 tools/scene-factory 에 두고 쓰세요')
        return p.read_text('utf8').replace('</script', '<\\/script')
    T = (HERE / 'engine/template.html').read_text('utf8'); rep = {'%%TITLE%%': html.escape(name), '%%COLOR%%': COLOR[D['theme']], '%%SCENE%%': js(S), '%%DATA%%': data, '%%LOGO%%': sign('usannote-logo-live.js'), '%%SIGN%%': sign('usannote-watermark.js'), '%%MOTION%%': eng('src/motion.js'), '%%ENGINE%%': eng('factory.js')}
    return re.sub('|'.join(map(re.escape, rep)), lambda m: rep[m[0]], T)


# ───────────────────────── 6. 캡처와 그림 검사 ─────────────────────────
def capture(page_path, out, D, dur, size):
    """대표 캡처: 사건마다 한 장 + cover.jpg. 그림이 검거나 뭉개지면 불합격"""
    try: from playwright.sync_api import sync_playwright
    except ImportError: raise SystemError('캡처에는 playwright 가 필요합니다: pip install playwright && playwright install chromium   (HTML 은 이미 만들어졌습니다)')
    W, H = size; shots, log = [], []
    with sync_playwright() as pw:
        args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] if not os.environ.get('SCENE_FACTORY_GPU') else ['--ignore-gpu-blocklist']
        try: b = pw.chromium.launch(args=args)
        except Exception as e: raise SystemError('크롬을 열지 못했습니다: ' + str(e).splitlines()[0])
        pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1); pg.set_default_timeout(600000)
        pg.on('pageerror', lambda e: log.append('pageerror: ' + str(e))); pg.on('console', lambda m: log.append('console: ' + m.text) if m.type == 'error' else None); pg.on('request', lambda r: log.append('바깥 주소 호출: ' + r.url[:120]) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
        pg.goto(page_path.as_uri() + '?shot=1&clean=1&renderer=webgl&lang=ko'); pg.wait_for_function('window.__SF && (window.__SF.ready || window.__SF.error)')
        err = pg.evaluate('window.__SF.error')
        if err: b.close(); raise SystemError('장면을 띄우지 못했습니다: ' + err[:600])
        FXP = {'cannon': .3, 'explosion': .30, 'fire': .72, 'splash': .45, 'lightning': None, 'dust': .6, 'smoke': .7, 'none': .5}
        for i, e in enumerate(D['events']):
            f = FXP[e['fx']]; t = e['time'] + (.19 if f is None else e['duration'] * f); ok = pg.evaluate('t => window.__SF.at(t, "ko")', t); p = out / f'shot-{i + 1:02d}.jpg'; pg.screenshot(path=str(p), type='jpeg', quality=88); shots.append((t, p, ok))
        info = pg.evaluate('({backend: window.__SF.backend})'); lay = pg.evaluate('''() => { const q = s => document.querySelector(s).getBoundingClientRect(), a = q('#sf-cap'), b = q('#sf-sign'); return { over: a.width > 0 && a.right > b.left && a.bottom > b.top && a.left < b.right && a.top < b.bottom, lines: Math.round(a.height / parseFloat(getComputedStyle(document.querySelector('#sf-cap')).lineHeight)) } }'''); b.close()
    rows = [measure(p) for _, p, _ in shots]; bad = log[:6]
    for (t, p, ok), m in zip(shots, rows):
        if not ok: bad.append(f'{p.name}: 그리지 못함')
        if m and (m['mean'] < 5 and D['theme'] != 'cosmos' or m['mean'] > 246): bad.append(f'{p.name}: 화면이 거의 검거나 하얗습니다(평균 밝기 {m["mean"]:.0f})')
        if m and m['std'] < 4: bad.append(f'{p.name}: 그림에 아무것도 보이지 않습니다(밝기 차이 {m["std"]:.1f})')
    if lay['over']: bad.append('자막이 서명과 겹칩니다')
    best = max(range(len(shots)), key=lambda k: (rows[k]['score'] if rows[k] else 0)); (out / 'cover.jpg').write_bytes(shots[best][1].read_bytes())
    return dict(backend=info['backend'], cover=shots[best][1].name, shots=[dict(file=p.name, t=round(t, 2), **({k: round(v, 1) for k, v in m.items()} if m else {})) for (t, p, _), m in zip(shots, rows)], problems=bad)


def measure(p):
    try: from PIL import Image, ImageFilter, ImageStat
    except ImportError: return None
    im = Image.open(p).convert('RGB'); g = im.convert('L').resize((480, 270)); s = ImageStat.Stat(g); e = ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)); c = ImageStat.Stat(im.resize((160, 90)).convert('HSV'))
    return dict(mean=s.mean[0], std=s.stddev[0], edge=e.mean[0], score=s.stddev[0] + e.mean[0] * 1.5 + c.mean[1] * .12 - abs(s.mean[0] - 105) * .15)


def main():
    P = argparse.ArgumentParser(description='scene.json 하나로 3D 장면을 만드는 공장', formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__); g = P.add_mutually_exclusive_group(required=True)
    g.add_argument('--validate', metavar='scene.json'); g.add_argument('--preview', metavar='scene.json'); g.add_argument('--catalog', action='store_true'); P.add_argument('--out'); P.add_argument('--no-capture', action='store_true'); P.add_argument('--size', default='1280x720'); P.add_argument('--json', action='store_true', help='검사 결과를 JSON 으로'); a = P.parse_args()
    if a.catalog:
        A = json.loads(CAT.read_text('utf8'))['assets']
        for k, t in (('sea', '바다'), ('land', '땅'), ('air', '하늘'), ('space', '우주(theme: cosmos)'), ('indoor', '실내(theme: literature)')):
            print(f'\n[{t}]')
            for i, x in A.items():
                if x['domain'] == k: print(f'  {i:<20} {x["ko"]} · 최대 {x["max"]} · 빠르기 {x["speed"][0]}~{x["speed"][1]}' + (f' · 높이 {x["altitude"][0]}~{x["altitude"][1]}' if 'altitude' in x else '') + (' · 대포' if x.get('cannon') else '') + (f' · {BIOME[x["biome"]]}' if k == 'land' and x['biome'] else '') + (f' · {year(x["era"][0])}~' + (year(x['era'][1]) if x['era'][1] < 9999 else '') if x['era'][0] > -9999 else ''))
        return 0
    path = a.validate or a.preview; D, cat, errs, B, dur = load(path)
    if a.json: print(json.dumps(dict(ok=not errs, errors=[dict(e, path=where_ko(e['path'])) for e in errs]), ensure_ascii=False, indent=1))
    elif errs: show(path, errs)
    if errs: return 1
    if not a.json: print(f'✔ 합격: {Path(path).name} — {summary(D, cat, B, dur)}')
    if a.validate: return 0
    try:
        m = re.fullmatch(r'(\d{3,4})x(\d{3,4})', a.size)
        if not m: raise SystemError('--size 는 1280x720 처럼 쓰세요')
        name = re.sub(r'[^\w가-힣-]+', '-', Path(path).stem).strip('-') or 'scene'; out = Path(a.out) if a.out else HERE / 'out' / name; out.mkdir(parents=True, exist_ok=True)
        for f in [*out.glob('shot-*.jpg'), out / 'cover.jpg', out / 'report.json']: f.unlink(missing_ok=True)
        t0 = time.time(); page = out / 'index.html'; page.write_text(build_html(D, cat, B, dur, name), 'utf8'); print(f'  HTML  {page}  ({page.stat().st_size / 1e6:.1f} MB · 이 파일 하나로 열린다)')
        if a.no_capture: return 0
        r = capture(page.resolve(), out, D, dur, (int(m[1]), int(m[2]))); (out / 'report.json').write_text(json.dumps(r, ensure_ascii=False, indent=1) + '\n', 'utf8'); print(f'  캡처  {len(r["shots"])}장 + cover.jpg ({r["cover"]})  · {r["backend"]} · {time.time() - t0:.0f}초')
        if r['problems']: print('\n✖ 그림 검사 불합격(공장 쪽 문제입니다. scene.json 은 맞습니다)\n  - ' + '\n  - '.join(r['problems'])); return 2
        print('  그림 검사 통과: 오류 0 · 바깥 주소 호출 0 · 검은 화면 0 · 자막과 서명 겹침 0'); return 0
    except SystemError as e: print('✖ 공장 쪽 문제: ' + str(e)); return 2


if __name__ == '__main__': sys.exit(main())
