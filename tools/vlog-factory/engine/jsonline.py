# -*- coding: utf-8 -*-
"""edit.json 읽기와 규격 검사. 값마다 줄 번호를 기억해 어디가 틀렸는지 한국어로 말한다.
tools/scene-factory/build_scene.py 의 읽기 방식을 그대로 이어받았다(파이썬 기본 기능만 쓴다)."""
import difflib, json, math, re

LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
LN = {'ko': '한국어', 'en': '영어', 'ja': '일본어', 'zh-TW': '번체 중국어', 'zh-CN': '간체 중국어'}
FILM = {'longform': '롱폼', 'shorts': '쇼츠'}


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


# ───────────────────────── 2. 규격(edit.schema.json) 검사 ─────────────────────────
KO = {'clips': '클립', 'captions': '자막', 'text': '글', 'meta': '메타데이터', 'audio': '소리', 'title': '제목', 'description': '설명', 'keywords': '검색 키워드', 'relatedVideos': '관련 동영상', 'loop': '무한루프', **FILM}


def where_ko(path):
    """('longform', 'clips', 0, 'in') → 롱폼 → 클립 1번째 → in"""
    o = []
    for p in path:
        if isinstance(p, int) and o: o[-1] += f' {p + 1}번째'
        else: o.append(KO.get(p, str(p)))
    return ' → '.join(o) or '파일 전체'


class Report:
    """문제를 모은다. errors 는 막는 것, notes 는 알리기만 하는 것"""
    def __init__(s, where): s.where, s.errors, s.notes = where, [], []
    def line(s, path):
        while path not in s.where and path: path = path[:-1]
        return s.where.get(path, 1)
    def add(s, path, what, fix, code): s.errors.append(dict(line=s.line(path), path=path, what=what, fix=fix, code=code))
    def note(s, path, what, fix='', code='note'): s.notes.append(dict(line=s.line(path), path=path, what=what, fix=fix, code=code))
    def has(s, path): return any(e['path'][:len(path)] == path for e in s.errors)


TYPES = {'object': (dict, '중괄호 { } 묶음'), 'array': (list, '대괄호 [ ] 목록'), 'string': (str, '"따옴표" 글'), 'number': ((int, float), '숫자'), 'integer': (int, '정수'), 'boolean': (bool, 'true 또는 false')}
STYLE = {'color', 'colour', 'font', 'fontsize', 'fontfamily', 'size', 'style', 'css', 'effect', 'effects', 'transition', 'filter', 'filters', 'ffmpeg', 'vf', 'af', 'code', 'script', 'html', 'position', 'x', 'y', 'animation', 'shadow', 'stroke', 'outline', 'opacity', 'curves', 'hex', 'rgb', 'watermark', 'logo', 'crop', 'scale', 'zoom', 'sticker', 'overlay', 'lufs', 'codec', 'bitrate', 'fps', 'resolution'}


def near(x, L, cut=.6):
    m = difflib.get_close_matches(str(x).lower(), [v.lower() for v in L], 1, cut)
    return next((v for v in L if v.lower() == m[0]), None) if m else None


def deref(s, root):
    d = s.get('description')
    while '$ref' in s: s = root['$defs'][s['$ref'].rsplit('/', 1)[1]]
    return dict(s, description=d) if d else s


def say(v): return json.dumps(v, ensure_ascii=False)[:60]


def check_schema(v, s, root, path, R):
    s = deref(s, root); t = s.get('type')
    if t:
        T, ko = TYPES[t]; good = isinstance(v, T) and (t == 'boolean' or not isinstance(v, bool))
        if t == 'integer' and isinstance(v, float) and v == int(v): good = True
        if not good: R.add(path, f'{ko} 자리에 다른 값이 들어 있습니다: {say(v)}', '따옴표 없이 true 나 false 로 쓰세요' if t == 'boolean' else '따옴표와 단위를 빼고 숫자만 쓰세요' if t in ('number', 'integer') and isinstance(v, str) else f'{ko} 모양으로 바꾸세요. MUSE_VLOG_PROMPT.md 의 모범 답과 같은 모양으로 쓰면 됩니다', 'type'); return
    if 'enum' in s:
        if v not in s['enum']: g = near(v, s['enum']); R.add(path, f'쓸 수 없는 값입니다: {say(v)}', (f'"{g}" 로 바꾸세요. ' if g else '') + '쓸 수 있는 값: ' + ' · '.join(s['enum']), 'enum')
        return
    if t == 'object':
        P = s.get('properties', {})
        for k in v:
            if k in P: check_schema(v[k], P[k], root, path + (k,), R); continue
            g = near(k, P, .75); R.add(path + (k,), f'규격에 없는 칸입니다: "{k}"' + (' (색·글꼴·크기·효과·코드는 공장이 정하므로 적을 수 없습니다)' if k.lower().replace('_', '').replace('-', '') in STYLE else ' (쇼츠에는 워터마크를 넣지 않습니다)' if k == 'photoMark' else ''), (f'"{g}" 칸을 잘못 쓴 것이면 이름을 고치고, 아니면 지우세요. ' if g else '이 칸을 지우세요. ') + '쓸 수 있는 칸: ' + ' · '.join(P), 'unknown')
        for k in s.get('required', []):
            if k not in v: d = deref(P[k], root); R.add(path, f'꼭 있어야 할 "{k}" 칸이 없습니다' + (f' ({LN[k]})' if k in LN else ''), f'"{k}" 칸을 더하세요' + (f': {d["description"]}' if d.get('description') else '') + (' (' + ' · '.join(d['enum']) + ')' if 'enum' in d else ''), 'missing')
    elif t == 'array':
        a, b = s.get('minItems', 0), s.get('maxItems', 10 ** 9)
        if not a <= len(v) <= b: R.add(path, f'값이 {len(v)}개입니다', f'{a}~{b}개로 맞추세요', 'items')
        for i, x in enumerate(v[:b]): check_schema(x, s['items'], root, path + (i,), R)
    elif t in ('number', 'integer'):
        a, b = s.get('minimum', -math.inf), s.get('maximum', math.inf)
        if not a <= v <= b: R.add(path, f'범위를 벗어난 값입니다: {v}', f'{a}~{b} 사이의 수를 쓰세요' + (f'. {s["description"]}' if s.get('description') else ''), 'range')
    elif t == 'string':
        n = len(v.strip())
        if not n: R.add(path, '글이 비어 있습니다', '글을 채우세요', 'missing' if path[-1] in LANGS else 'empty')
        elif len(v) > s.get('maxLength', 10 ** 9): R.add(path, f'글이 {len(v)}자로 너무 깁니다', f'{s["maxLength"]}자 이하로 줄이거나 자막을 둘로 나누세요', 'long')
        elif n < s.get('minLength', 0): R.add(path, '글이 너무 짧습니다', f'{s["minLength"]}자 이상 쓰세요', 'short')
        elif 'pattern' in s and not re.search(s['pattern'], v): R.add(path, f'모양이 맞지 않습니다: {say(v)}', s.get('description', '모범 답과 같은 모양으로 쓰세요'), 'pattern')
