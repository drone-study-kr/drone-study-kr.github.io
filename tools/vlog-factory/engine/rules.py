# -*- coding: utf-8 -*-
"""뜻 검사: 편집선 시간, 브랜드 규칙, 자막 시각, 5개국어 글. 영상 파일을 열지 않는다."""
import json, math, re
from pathlib import Path

from .jsonline import FILM, LANGS, LN

HERE = Path(__file__).resolve().parent.parent
ZH = json.loads((HERE / 'rules/zh.json').read_text('utf8'))
TEXT = json.loads((HERE / 'rules/text.json').read_text('utf8'))
BRAND = json.loads((HERE / 'brand.json').read_text('utf8'))
FPS, RATE = BRAND['fps'], BRAND['sampleRate']
SPF = RATE // FPS                                                      # 한 장에 해당하는 소리 표본 수(1600)
CPS = {'ko': 13, 'en': 26, 'ja': 13, 'zh-TW': 11, 'zh-CN': 11}         # 1초에 읽는 글자 수
PHOTO = ('.jpg', '.jpeg', '.png')
VIDEO = ('.mp4', '.mov', '.m4v', '.mkv')
AUDIO = ('.mp3', '.wav', '.m4a', '.aac', '.flac')
HOOK = {'longform': (3.0, 15.0), 'shorts': (.8, 3.0)}


def is_photo(c): return c['source'].lower().endswith(PHOTO)
def sound_of(c): return 'mute' if is_photo(c) else c.get('sound') or ('ambience' if c['type'] == 'broll' else 'voice')
def frames_of(c): return max(0, int(round((c['out'] - c['in']) / c['speed'] * FPS)))
def lut_of(c): return ('dlog2' if c['isDLog2'] else 'none') if c['lut'] == 'auto' else c['lut']
def burn_langs(film): return [] if film['burnIn'] == 'none' else film['burnIn'].split('+')
def mmss(t): return f'{int(t // 60)}:{t % 60:04.1f}'


def timeline(kind, film):
    """편집선: 클립마다 (시작 장, 장 수). 쇼츠는 loop 로 잘라 낸 완성 길이까지"""
    at, rows = 0, []
    for c in film['clips']: n = frames_of(c); rows.append((at, n)); at += n
    a, b = (0, at) if kind == 'longform' else (round(film['loop']['in'] * FPS), round(film['loop']['out'] * FPS))
    return dict(rows=rows, total=at, a=a, b=b, final=b - a)


# ───────────────────────── 1. 편집선과 브랜드 규칙 ─────────────────────────
def check_film(kind, film, R):
    C, P = film['clips'], (kind,)
    for i, c in enumerate(C):
        p, nm = P + ('clips', i), f'{i + 1}번째 클립'; s = c['source']; low = s.lower()
        if re.search(r'^[A-Za-z]:|^[\\/]|\.\.|[<>"|?*]|^https?:', s): R.add(p + ('source',), f'{nm}: 파일 이름만 적는 칸입니다: "{s[:50]}"', '드라이브 글자, 주소, 앞쪽의 / 를 빼고 원본 폴더 안의 이름만 쓰세요', 'path'); continue
        if not low.endswith(PHOTO + VIDEO): R.add(p + ('source',), f'{nm}: 읽을 수 없는 형식입니다: "{s[-12:]}"', '영상은 mp4 · mov, 사진은 jpg · png 만 씁니다. HEIC 와 DNG 는 jpg 로 바꿔 올리세요', 'path'); continue
        if c['out'] <= c['in']: R.add(p + ('out',), f'{nm}: 끝({c["out"]:g}초)이 시작({c["in"]:g}초)보다 앞이거나 같습니다', 'out 을 in 보다 크게 쓰세요', 'time'); continue
        n = frames_of(c) / FPS
        if n < .5: R.add(p, f'{nm}: 화면에 {n:.2f}초만 나옵니다', '0.5초 이상 되게 in · out · speed 를 고치세요', 'time')
        lut = lut_of(c)
        if c['isDLog2'] and not lut.startswith('dlog2'): R.add(p + ('lut',), f'{nm}: D-Log 2 클립인데 lut 가 "{c["lut"]}" 입니다. 이대로면 색이 회색으로 나갑니다', '"auto" 로 바꾸세요. 공식 D-Log 2 LUT 가 저절로 들어갑니다', 'lut')
        if not c['isDLog2'] and lut.startswith('dlog2'): R.add(p + ('lut',), f'{nm}: D-Log 2 가 아닌 클립에 D-Log 2 LUT 를 넣으려 합니다', 'D-Log 2 로 찍었으면 isDLog2 를 true 로, 아니면 lut 를 "auto" 로 쓰세요', 'lut')
        if is_photo(c):
            if c['speed'] != 1 or c['in'] != 0: R.add(p, f'{nm}: 사진은 in 0, speed 1 로 씁니다', 'in 을 0, speed 를 1 로 하고 out 에 보여 줄 초를 적으세요', 'photo')
            if c['isDLog2'] or lut != 'none': R.add(p + ('lut',), f'{nm}: 사진에는 LUT 를 쓰지 않습니다', 'isDLog2 를 false, lut 를 "none" 으로 쓰세요', 'lut')
            if n > 8: R.add(p + ('out',), f'{nm}: 사진 한 장이 {n:.0f}초나 서 있습니다', '8초 이하로 줄이세요', 'photo')
        elif c.get('photoMark', 'none') != 'none': R.add(p + ('photoMark',), f'{nm}: 대각선 표시는 사진 컷에만 씁니다. 영상에는 워터마크를 넣지 않습니다', 'photoMark 칸을 지우세요', 'watermark')
        if sound_of(c) == 'voice' and not .8 <= c['speed'] <= 1.5: R.add(p + ('speed',), f'{nm}: 목소리가 있는 클립의 빠르기가 {c["speed"]:g} 입니다', '0.8~1.5 로 쓰거나 sound 를 "ambience" 나 "mute" 로 바꾸세요', 'speed')
    if any(R.has(P + ('clips', i)) for i in range(len(C))): return None
    T = timeline(kind, film); types = [c['type'] for c in C]
    # 훅
    lo, hi = HOOK[kind]; k = 0
    while k < len(C) and types[k] == 'hook': k += 1
    L = sum(T['rows'][i][1] for i in range(k)) / FPS - (T['a'] / FPS if kind == 'shorts' else 0)
    if not k: R.add(P + ('clips', 0, 'type'), f'{FILM[kind]}이 훅으로 시작하지 않습니다(지금 "{types[0]}")', f'가장 눈길을 끄는 컷을 첫 클립에 두고 type 을 "hook" 으로 쓰세요. 합쳐서 {lo:g}~{hi:g}초', 'hook')
    elif not lo - .02 <= L <= hi + .02: R.add(P + ('clips', k - 1, 'out'), f'{FILM[kind]} 훅이 {L:.1f}초입니다', f'첫 훅 컷들을 합쳐 {lo:g}~{hi:g}초로 맞추세요', 'hook')
    for i in range(k, len(C)):
        if types[i] == 'hook': R.add(P + ('clips', i, 'type'), f'{i + 1}번째 클립: 훅이 중간에 또 나옵니다', '"body" 나 "broll" 로 바꾸세요. 훅은 맨 앞에만 둡니다', 'hook')
    if film['captions'] and film['captions'][0]['start'] > (5 if kind == 'longform' else 1.5): R.add(P + ('captions', 0, 'start'), f'첫 자막이 {film["captions"][0]["start"]:g}초에야 나옵니다. 훅 구간에 글이 없습니다', f'{"5" if kind == "longform" else "1.5"}초 안에 첫 자막을 띄우세요', 'hook')
    sec = T['final'] / FPS
    if kind == 'longform':
        if types[-1] != 'outro': R.add(P + ('clips', len(C) - 1, 'type'), '롱폼의 마지막 클립이 outro 가 아닙니다', '마지막 클립의 type 을 "outro" 로 쓰세요', 'outro')
        for i, t in enumerate(types[:-1]):
            if t == 'outro' and 'body' in types[i:]: R.add(P + ('clips', i, 'type'), f'{i + 1}번째 클립: outro 뒤에 본편이 이어집니다', 'outro 는 맨 끝에만 두세요', 'outro')
        if sec < 20 * 60: R.note(P, f'롱폼이 {mmss(sec)} 입니다(팀 목표는 20분 이상)', '합본으로 묶을 수 있는지 사람이 정하세요', 'length')
    else:
        lp = film['loop']; q = P + ('loop',)
        if T['b'] > T['total']: R.add(q + ('out',), f'되풀이 구간의 끝({lp["out"]:g}초)이 편집선 길이({T["total"] / FPS:.2f}초)보다 뒤입니다', f'out 을 {math.floor(T["total"] / FPS * 100) / 100:g} 이하로 쓰거나 클립을 늘리세요', 'loop'); return None
        if lp['in'] < lp['blend'] + 2 / FPS: R.add(q + ('in',), f'되풀이 구간의 시작({lp["in"]:g}초)이 겹침({lp["blend"]:g}초)보다 짧아 이음매를 만들 수 없습니다', f'in 을 {lp["blend"] + .1:.2g} 이상으로 쓰세요. 첫 클립의 앞부분이 끝 장면으로 겹쳐 들어갑니다', 'loop')
        if T['rows'][0][1] < T['a'] + FPS * .5: R.add(q + ('in',), '되풀이 구간의 시작이 첫 클립 안에 있지 않습니다', 'in 을 첫 클립이 끝나기 0.5초 전보다 앞에 두세요', 'loop')
        if T['rows'][-1][0] > T['b'] - round(lp['blend'] * FPS) - 1: R.add(q + ('out',), '이음매의 겹침이 마지막 클립 두 개에 걸칩니다', 'out 을 뒤로 옮기거나 마지막 클립을 늘리세요', 'loop')
        if not 10 <= sec <= 60: R.add(q, f'쇼츠가 {sec:.1f}초입니다', '완성 길이(loop 의 out - in)를 10~60초로 맞추세요. 60초가 넘으면 두 편으로 나눕니다', 'length')
        elif not 19 <= sec <= 40: R.note(P, f'쇼츠가 {sec:.1f}초입니다(팀 권장 19~40초)', '', 'length')
        for i in range(len(C)):                                        # 같은 구간을 두 번 쓰면 되풀이 티가 난다
            for j in range(i):
                a, b = C[j], C[i]; over = min(a['out'], b['out']) - max(a['in'], b['in'])
                if a['source'] == b['source'] and over > .3 and not is_photo(a): R.add(P + ('clips', i, 'in'), f'{i + 1}번째 클립이 {j + 1}번째 클립과 같은 장면을 {over:.1f}초 겹쳐 씁니다', '겹치지 않는 구간으로 in · out 을 바꾸세요', 'repeat')
    b = film['audio']['bgm']
    if b != 'none' and not b.lower().endswith(AUDIO): R.add(P + ('audio', 'bgm'), f'배경 음악 형식이 아닙니다: "{b[-12:]}"', 'mp3 · wav · m4a 파일 이름을 쓰거나 "none" 으로 쓰세요', 'path')
    elif re.search(r'^[A-Za-z]:|^[\\/]|\.\.|^https?:', b): R.add(P + ('audio', 'bgm'), '배경 음악은 원본 폴더 안의 파일 이름만 적습니다', '파일 이름만 쓰세요', 'path')
    if b == 'none' and not any(sound_of(c) != 'mute' for c in C): R.add(P + ('audio',), '들리는 소리가 하나도 없습니다', 'bgm 을 넣거나 클립의 sound 를 "ambience" 로 바꾸세요', 'silence')
    return T


# ───────────────────────── 2. 자막 시각 ─────────────────────────
def check_time(kind, film, T, R):
    end = T['final'] / FPS if T else None; prev = None
    for i, e in enumerate(film['captions']):
        p, nm, a, b = (kind, 'captions', i), f'{i + 1}번째 자막', e['start'], e['end']
        if b <= a: R.add(p + ('end',), f'{nm}: 끝({b:g}초)이 시작({a:g}초)보다 빠르거나 같습니다', 'end 를 start 보다 크게 쓰세요', 'srt')
        elif b - a < .6: R.add(p + ('end',), f'{nm}: {b - a:.2f}초만 떠 있습니다', '0.6초 이상으로 늘리세요', 'srt')
        elif b - a > 8: R.add(p + ('end',), f'{nm}: {b - a:.1f}초나 떠 있습니다', '8초 이하로 줄이거나 둘로 나누세요', 'srt')
        if prev:
            if a < prev['start']: R.add(p + ('start',), f'{nm}: 앞 자막({prev["start"]:g}초)보다 먼저 시작합니다({a:g}초)', '빠른 것부터 차례로 적으세요', 'srt')
            elif a < prev['end']: R.add(p + ('start',), f'{nm}: 앞 자막이 {prev["end"]:g}초에 끝나는데 {a:g}초에 시작해 겹칩니다', f'start 를 {prev["end"]:g} 이상으로 늦추거나 앞 자막의 end 를 {a:g} 이하로 줄이세요', 'srt')
        if end is not None and b > end + 1e-6: R.add(p + ('end',), f'{nm}: 영상이 {end:.2f}초에 끝나는데 자막은 {b:g}초까지입니다', f'end 를 {math.floor(end * 100) / 100:g} 이하로 쓰세요. 자막 시각은 완성본 기준입니다', 'srt')
        prev = e


# ───────────────────────── 3. 5개국어 글 ─────────────────────────
SHORT = re.compile(r'(?<![A-Za-z\d.,])(?!(?:4|8)K\b)\d[\d.,]*\s?(?:K|M|B|k|bn|mn|Gyr|Myr)(?![A-Za-z\d])')
NUM = re.compile(r'\d[\d,]*(?:\.\d+)?')


def nums(s): return {x.replace(',', '').rstrip('.') for x in NUM.findall(s)}


def check_text(s, l, path, nm, R, caption=True):
    """글 하나. 막히면 False"""
    n0 = len(R.errors)
    def bad(what, fix, code): R.add(path, f'{nm}({LN[l]}): {what}', fix, code)
    if caption and re.search(r'[\n\r\t]', s): bad('줄바꿈이 들어 있습니다', '한 줄로 쓰세요', 'text')
    if re.search(r'<[^>]*>|[{}\\<>]|\$\(', s): bad('태그나 코드 글자가 들어 있습니다', '< > { } \\ 를 지우고 읽을 글만 남기세요', 'text')
    if caption and re.search(r'https?:|www\.|@\w|[\U0001F000-\U0001FAFF\u2600-\u27BF\ufe0f]', s): bad('주소·계정 이름·그림 글자가 들어 있습니다', '지우세요. 주소는 meta 의 설명에만 씁니다', 'text')
    if re.search(r'\ufffd|\?{3,}|□', s): bad('깨진 글자가 있습니다', '원래 글자로 다시 쓰세요', 'text')
    if re.search(r'\bTODO\b|\bTBD\b|여기에 |○○|OO(?=[가-힣\s])|XX+', s): bad('채우지 않은 자리가 남아 있습니다', '실제 내용으로 바꾸세요', 'text')
    m = SHORT.search(s)
    if m: bad(f'숫자를 줄여 썼습니다: "{m[0]}"', '그 언어의 자연스러운 표기로 풀어 쓰세요(예: 20,000 · 2만 · 2万)', 'number')
    for c in TEXT['cliche'][l]:
        m = re.search(c, s, re.I)
        if m: bad(f'상투 문구가 있습니다: "{m[0]}"', '무엇을 보고 먹고 했는지를 그대로 쓰세요', 'cliche'); break
    body = re.sub(r'https?://\S+|[#@]\S+', '', s)
    hg, kn, cj = re.search(r'[가-힣ㄱ-ㅎㅏ-ㅣ]', body), re.search(r'[ぁ-んァ-ヶ]', body), re.search(r'[一-鿿]', body)
    if l == 'ko' and not hg: bad('한글이 없습니다', '한국어로 쓰세요', 'lang')
    if l == 'ko' and kn: bad('일본어 글자가 섞였습니다', '한국어로만 쓰세요', 'lang')
    if l == 'en' and (hg or kn or cj or not re.search(r'[A-Za-z]', body)): bad('영어가 아닌 글자가 섞였거나 영어가 없습니다', '영어로만 쓰세요. 한국어 이름은 로마자로 적습니다', 'lang')
    if l == 'ja' and (hg or not (kn or cj)): bad('한글이 섞였습니다' if hg else '일본어 글이 아닙니다', '일본어로만 쓰세요', 'lang')
    if l.startswith('zh') and (hg or kn or not cj): bad('중국어가 아닌 글자가 섞였습니다' if cj else '중국어 글이 아닙니다', f'{LN[l]}로만 쓰세요', 'lang')
    if l in ('zh-TW', 'zh-CN'):
        k, ko, to = ('simplified_only', '간체', '번체') if l == 'zh-TW' else ('traditional_only', '번체', '간체')
        x = list(dict.fromkeys(c for c in body if c in ZH[k]))
        if x: bad(f'{ko} 글자가 섞였습니다: {" ".join(x[:8])}', f'{to} 글자로 바꾸세요', 'zhmix')
        for w, r in TEXT['regional'][l].items():
            if w in body and not (r in body and w in r): bad(f'이 지역에서 쓰지 않는 낱말입니다: "{w}"', f'"{r}"(으)로 바꾸세요', 'zhmix')
    return len(R.errors) == n0


def same_numbers(T, path, nm, R):
    """한국어에 나온 수(두 자리 이상)가 다른 언어에도 있는지. 만·천·억이 붙은 수는 표기가 달라 건너뛴다"""
    ko = {x for x in nums(re.sub(r'\d[\d,.]*\s?[만천억백]', '', T['ko'])) if len(x.replace('.', '')) >= 2}
    for l in LANGS[1:]:
        miss = sorted(ko - nums(T[l]))
        if miss and not R.has(path + (l,)): R.add(path + (l,), f'{nm}({LN[l]}): 한국어에 있는 수({" · ".join(miss)})가 없거나 다릅니다', '5개국어의 수를 똑같이 맞추세요', 'number')


def check_texts(kind, film, R):
    def five(T, path, nm, caption=True, dur=None):
        if not isinstance(T, dict): return
        good = True
        for l in LANGS:
            s = T.get(l)
            if not isinstance(s, str) or not s.strip(): good = False; continue
            if R.has(path + (l,)): continue
            check_text(s, l, path + (l,), nm, R, caption)
            if dur and len(s) / CPS[l] > dur + .3: R.add(path + (l,), f'{nm}({LN[l]}): {len(s)}자를 {dur:.1f}초에 읽을 수 없습니다', f'{math.ceil(len(s) / CPS[l] * 10) / 10:g}초 이상 띄우거나 글을 줄이세요', 'read')
        if good: same_numbers(T, path, nm, R)
    if isinstance(film.get('title'), dict): five(film['title'], (kind, 'title'), '위쪽 제목')
    for i, e in enumerate(film['captions'] if isinstance(film.get('captions'), list) else []):
        if not isinstance(e, dict): continue
        ok = all(isinstance(e.get(k), (int, float)) and not isinstance(e.get(k), bool) for k in ('start', 'end'))
        five(e.get('text'), (kind, 'captions', i, 'text'), f'{i + 1}번째 자막', True, e['end'] - e['start'] if ok and e['end'] > e['start'] else None)
    M = film.get('meta') if isinstance(film.get('meta'), dict) else {}; p = (kind, 'meta')
    five(M.get('title'), p + ('title',), '유튜브 제목'); five(M.get('description'), p + ('description',), '유튜브 설명', False)
    for l in LANGS:
        d = M['description'].get(l) if isinstance(M.get('description'), dict) else None
        if isinstance(d, str) and len(d.encode('utf8')) > 4900: R.add(p + ('description', l), f'유튜브 설명({LN[l]})이 {len(d.encode("utf8")):,}바이트입니다', '유튜브 한도(5,000바이트)를 넘지 않게 4,900바이트 이하로 줄이세요', 'long')
        K = M['keywords'].get(l) if isinstance(M.get('keywords'), dict) else None
        if not isinstance(K, list): continue
        W = [w for w in K if isinstance(w, str) and w.strip()]
        for i, w in enumerate(K):
            if not isinstance(w, str) or R.has(p + ('keywords', l, i)): continue
            q = p + ('keywords', l, i)
            if re.search(r'[,#<>@]', w): R.add(q, f'검색 키워드에 쓸 수 없는 글자가 있습니다: "{w}"', '쉼표, #, @ 를 빼고 낱말만 쓰세요', 'text')
            elif l == 'zh-TW' and any(c in ZH['simplified_only'] for c in w) or l == 'zh-CN' and any(c in ZH['traditional_only'] for c in w): R.add(q, f'검색 키워드({LN[l]})에 번체와 간체가 섞였습니다: "{w}"', f'{LN[l]} 글자로 바꾸세요', 'zhmix')
            elif l in ('en', 'zh-TW', 'zh-CN', 'ja') and re.search(r'[가-힣]', w): R.add(q, f'검색 키워드({LN[l]})에 한글이 있습니다: "{w}"', f'{LN[l]}로 쓰세요', 'lang')
            elif w.lower() in [x.lower() for x in K[:i] if isinstance(x, str)]: R.add(q, f'검색 키워드가 두 번 나옵니다: "{w}"', '하나를 지우세요', 'repeat')
        if len(', '.join(W)) > 480: R.add(p + ('keywords', l), f'검색 키워드({LN[l]})를 합치면 {len(", ".join(W))}자입니다', '480자 이하로 줄이세요', 'long')
    V = M.get('relatedVideos')
    for i, v in enumerate(V if isinstance(V, list) else []):
        if isinstance(v, dict): five(v.get('label'), p + ('relatedVideos', i, 'label'), f'{i + 1}번째 관련 동영상')
    if V == []: R.note(p + ('relatedVideos',), f'{FILM[kind]}: 관련 동영상이 비어 있습니다', '올릴 때 사람이 골라 넣으세요', 'related')
