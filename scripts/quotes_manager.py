#!/usr/bin/env python3
"""우산노트 전편의 명언과 위인 초상화를 한 곳에서 관리한다. 명언 원본은 assets/quotes.json 하나다.
지도 9편은 assets/core-v3.js 의 명언 카드 한 규격이 그리고, 이 도구가 원본을 episodes/<편>/episode.json 에 옮긴다.
명작관·스페셜은 assets/wordbook/<작품>.json 항목의 q 로 옮긴다. 원본에는 scene 대신 item(항목 id)을 적는다.
단어장 창의 [명언] 탭(assets/usannote-wordbook.js)은 원본을 그대로 읽으므로 옮길 것이 없다. 연도에 한글이 든 항목은 year_5lang 에 5개국어로 적는다.

  python3 scripts/quotes_manager.py check                    출처 공란·404·5개국어 누락·중복·화면과 다름 점검. BLOCK 이 있으면 1
  python3 scripts/quotes_manager.py stats                    편별 명언·초상화 현황
  python3 scripts/quotes_manager.py list                     지금 들어 있는 명언 표
  python3 scripts/quotes_manager.py propose 후보.json         승인용 표 출력. 아무것도 고치지 않는다
  python3 scripts/quotes_manager.py add 후보.json --approve a1,a4     승인 번호만 원본과 화면에 함께 넣는다 (apply 도 같은 명령)
  python3 scripts/quotes_manager.py sync                     원본(quotes.json)을 고친 뒤 episode.json 과 ?v= 에 옮긴다
  python3 scripts/quotes_manager.py portrait 원본.jpg 이름 --by 작가 --year 연도 --from 소장처 --url 주소 --license 권리 --kind ok|im
  python3 scripts/quotes_manager.py selftest

규칙 (CLAUDE.md 1장)
  · 인용은 사람이 번호를 직접 말한 것만 --approve 에 적는다. 후보 파일은 승인 전에 저장소에 올리지 않는다.
  · 인물·문구·출처·연도와 5개국어가 모두 있어야 들어간다. 이미 명언이 있는 장면은 --replace 가 있어야 바뀐다.
  · 확인한 주소(url)와 "verified": true 가 없거나 출처가 비면 자동 BLOCK. 넣지 않는다.
  · verified 는 원문이 실린 주소를 직접 열어 대조한 것만 true. 출처 이름만 적힌 것은 false 로 두고 '확인' 으로 알린다.
  · 초상화는 원본의 짧은 변이 512px 이상일 때만 만든다. 작은 그림을 늘려서 채우지 않는다.

후보.json: [{"id":"a1","ep":"ww1","scene":1,"sheet":"grey","source":"출처","year":"1914","url":"확인한 주소","verified":true,
            "text":{"ko":{"who":"","role":"","date":"","cap":"","lines":[""]},"en":{…},"ja":{…},"zh-TW":{…},"zh-CN":{…}},"orig":"원문"}]
명작관은 scene·sheet 대신 "item":"항목 id", text 는 언어마다 {"who":"","text":"","cap":""}
"""
import argparse, copy, hashlib, json, os, re, sys, urllib.parse
from collections import Counter, defaultdict

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
FIELDS = ['who', 'role', 'date', 'cap']
SIZE = 512
HANGUL = re.compile('[가-힣]')
SHORT = re.compile(r'\d(?:\.\d+)?\s*(?:억|만(?!\S*리)|천만|[MB]\b|million|billion|億|万|萬|亿)')


def ep_path(slug): return os.path.join(ROOT, 'episodes', slug, 'episode.json')
def episodes(): return sorted(d for d in os.listdir(os.path.join(ROOT, 'episodes')) if os.path.isfile(ep_path(d)))
def load(p):
    with open(p, encoding='utf-8') as f: return json.load(f)
def dumps(o): return json.dumps(o, ensure_ascii=False)


# ───────── 원본 assets/quotes.json ─────────
DB = os.path.join(ROOT, 'assets/quotes.json')
def db(): return load(DB)
def save_db(d):
    """명언 하나를 한 줄로 적어 바뀐 줄만 보이게 한다"""
    d['quotes'].sort(key=lambda q: (q['work'], q.get('scene') or 0, q['id']))
    body = ',\n'.join('  ' + dumps(q) for q in d['quotes'])
    with open(DB, 'w', encoding='utf-8', newline='') as f: f.write('{\n "_": ' + dumps(d['_']) + ',\n "quotes": [\n' + body + '\n ]\n}\n')
def norm(x): return re.sub(r'[\W_]+', '', ''.join(x) if isinstance(x, list) else str(x or '')).lower()
def fig_path(p): return os.path.normpath(os.path.join(ROOT, 'episodes/x', urllib.parse.urlsplit(p).path))


def zh_mixed(text, other):
    z = load(os.path.join(ROOT, 'scripts/usan_qa_zh.json')); bad = set(z[other]); return ''.join(sorted({c for c in text if c in bad}))


def entry_problems(q):
    """(BLOCK, 확인) — BLOCK 은 새로 넣을 수 없는 것"""
    B, W = [], []
    for k in ('id', 'work', 'item' if 'item' in q else 'scene', 'year', 'person', 'quote_5lang'):
        if not q.get(k): B.append(f'{k} 없음')
    for k, name in (('person', '인물'), ('quote_5lang', '문구')):
        miss = [l for l in LANGS if not ''.join((q.get(k) or {}).get(l) or '')]
        if miss: B.append(f'{name} 5개국어 누락 ({", ".join(miss)})')
    if HANGUL.search(str(q.get('year') or '')):
        miss = [l for l in LANGS if not (q.get('year_5lang') or {}).get(l)]
        if miss: B.append(f'연도 5개국어(year_5lang) 누락 ({", ".join(miss)})')
    src = [l for l in LANGS if not (q.get('source') or {}).get(l)]
    if src: B.append('출처 공란' + ('' if len(src) == 5 else f' ({", ".join(src)})') + ('' if q.get('verified') else ' · 미검증'))
    if q.get('verified') and not q.get('url'): B.append('verified 인데 확인한 주소(url)가 없음')
    p = q.get('portrait_path')
    if not p:
        if 'item' not in q: W.append('초상화 없음 — 글만 보인다')
    elif not os.path.isfile(os.path.join(ROOT, p)): B.append(f'초상화 404: {p}')
    for l in LANGS:
        if SHORT.search(' '.join((q.get('quote_5lang') or {}).get(l) or [])): B.append(f'{l}: 줄인 숫자')
    for l, other in (('zh-TW', 'simplified_only'), ('zh-CN', 'traditional_only')):
        m = zh_mixed(''.join((q.get('quote_5lang') or {}).get(l) or []) + str((q.get('person') or {}).get(l) or ''), other)
        if m: W.append(f'{l} 에 다른 한자 섞임: {m}')
    if not q.get('verified'): W.append('원문 대조 전' + (f' — {q["note"]}' if q.get('note') else ''))
    elif q.get('note'): W.append(q['note'])
    return B, W


def duplicates(qs):
    out, ids, text = [], Counter(q['id'] for q in qs), defaultdict(list)
    for q in qs:
        for k in {norm((q.get('quote_5lang') or {}).get('ko')), norm(q.get('orig'))} - {''}: text[k].append(q['id'])
    out += [(k, f'id 중복 {n}개') for k, n in ids.items() if n > 1]
    for v in text.values():
        if len(set(v)) > 1: out += [(v[-1], '같은 문구가 이미 있음: ' + ', '.join(v[:-1]))]
    return out


def work_path(slug): return os.path.join(ROOT, 'assets', 'wordbook', slug + '.json')
def is_work(c): return 'item' in c


def work_quotes():
    """명작관·스페셜: (작품, 항목 id, 5개국어 명언)"""
    d = os.path.join(ROOT, 'assets', 'wordbook')
    for f in sorted(os.listdir(d)):
        j = load(os.path.join(d, f)) if f.endswith('.json') else {}
        for x in j.get('items', []) if 'slug' in j else []:
            if x.get('q'): yield j['slug'], x['id'], x['q']


def work_text(q): return [{'who': q['person'][l], 'text': ' '.join(q['quote_5lang'][l]), 'cap': q['source'][l]} for l in LANGS]


def on_screen(ep, scene):
    """화면 데이터에서 그 장면의 명언을 5개국어로 꺼낸다"""
    d = load(ep_path(ep)); i = next((i for i, s in enumerate(d['scenes']) if s.get('no', i + 1) == scene), None)
    if i is None: return None, d
    q = d['scenes'][i].get('quote')
    if not q: return None, d
    tr = {l: ((d['i18n'].get(l, {}).get('scenes') or [{}] * 99)[i].get('quote') or {}) for l in LANGS[1:]}
    return {'ko': q, **tr}, d


def screen_problems(qs):
    out, seen, W = [], set(), {(w, i): x for w, i, x in work_quotes()}
    for q in qs:
        if is_work(q):
            s = W.pop((q['work'], q['item']), None)
            if s != work_text(q): out.append((q['id'], '화면(assets/wordbook)에 없음' if s is None else '화면 문구가 원본과 다름 — sync 필요'))
            continue
        if not os.path.isfile(ep_path(q['work'])): continue
        seen.add((q['work'], q['scene'])); s, d = on_screen(q['work'], q['scene'])
        if not s: out.append((q['id'], '화면(episode.json)에 연결되지 않음')); continue
        bad = [l for l in LANGS if s[l].get('lines') != q['quote_5lang'].get(l) or s[l].get('who') != q['person'].get(l)]
        if bad: out.append((q['id'], '화면 문구가 원본과 다름 (' + ', '.join(bad) + ') — sync 필요'))
        bad = [l for l in LANGS if q.get('year_5lang') and s[l].get('date') and s[l]['date'] != q['year_5lang'].get(l)]
        if bad: out.append((q['id'], '화면 연도가 원본(year_5lang)과 다름 (' + ', '.join(bad) + ') — sync 필요'))
        f = (d.get('figures') or {}).get(s['ko'].get('fig'))
        if not q.get('portrait_path') and not f: continue
        if not f: out.append((q['id'], 'figures 에 초상화 이름이 없음'))
        elif fig_path(f['img']) != os.path.join(ROOT, q['portrait_path']): out.append((q['id'], '화면 초상화가 원본과 다름'))
    for e, n, _, q, _ in quotes():
        if (e, n) not in seen: out.append((f'{e} {n}장면', f'화면에는 있는데 quotes.json 에 없음: {q.get("who")}'))
    return out + [(f'{w} {i}', '화면에는 있는데 quotes.json 에 없음: ' + x[0].get('who', '')) for (w, i), x in W.items()]


def figure_problems():
    """장면에 적힌 위인: 그림 404 · 5개국어 이름과 생몰 · 이름이 틀린 연결"""
    out, n = [], 0
    for e in episodes():
        d = load(ep_path(e)); F = d.get('figures') or {}
        for k, f in F.items():
            n += 1
            if not os.path.isfile(fig_path(f['img'])): out.append((f'{e} {k}', '초상화 404: ' + f['img']))
            if len([x for x in f.get('n', []) if x]) != 5 or len([x for x in f.get('r', []) if x]) != 5: out.append((f'{e} {k}', '이름·직함 5개국어 누락'))
        for i, s in enumerate(d['scenes']):
            out += [(f'{e} {i + 1}장면', f'figures 에 없는 이름: {k}') for k in s.get('figures') or [] if k not in F]
    return out, n


def core_problems():
    """9편이 같은 엔진과 같은 명언 카드를 쓰는지"""
    v = defaultdict(list)
    for f in sorted(os.listdir(ROOT)):
        if f.endswith('-map.html'):
            with open(os.path.join(ROOT, f), encoding='utf-8') as h: m = re.search(r'assets/core-v3\.js\?v=([\w.-]+)', h.read())
            v[m.group(1) if m else '없음'].append(f)
    return [] if len(v) == 1 and '없음' not in v else [('core-v3', '편마다 엔진 버전이 다름: ' + str(dict(v)))]


def quotes():
    """(편, 장면 번호, 장면 차례, 명언, 번역이 없는 언어)"""
    for slug in episodes():
        d = load(ep_path(slug))
        for i, s in enumerate(d['scenes']):
            q = s.get('quote')
            if q:
                tr = [(d.get('i18n', {}).get(l, {}).get('scenes') or []) for l in LANGS[1:]]
                miss = [l for l, a in zip(LANGS[1:], tr) if not (i < len(a) and (a[i].get('quote') or {}).get('lines'))]
                yield slug, s.get('no', i + 1), i, q, miss


def cell(x): return str('—' if x in (None, '') else x).replace('|', '\\|').replace('\n', ' ')
def table(rows, head): return '\n'.join(['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)] + ['| ' + ' | '.join(map(cell, r)) + ' |' for r in rows])


def cmd_list(_):
    print(table([(e, n, q['who'], ' '.join(q['lines']), q.get('cap') or q.get('role'), q.get('date')) for e, n, _, q, _ in quotes()] + [(e, i, q[0]['who'], q[0]['text'], q[0]['cap'], '') for e, i, q in work_quotes()],
                ['편', '장면', '인물', '문구', '출처', '연도']))
    return 0


def sources(): return load(os.path.join(ROOT, 'assets/portraits/512/sources.json'))


def check_portraits():
    from PIL import Image
    bad, src, base = [], sources()['portraits'], os.path.join(ROOT, 'assets/portraits/512')
    files = {f[:-5] for f in os.listdir(base) if f.endswith('.webp')}
    bad += [f'초상화 {x}: sources.json 에 출처 없음' for x in sorted(files - set(src))]
    for k, v in src.items():
        bad += [f'초상화 {k}: {f} 없음' for f in (('by', 'year', 'license', 'kind') if v.get('made') else ('by', 'year', 'from', 'url', 'license', 'kind')) if not v.get(f)]
        if k not in files: bad.append(f'초상화 {k}: 파일 없음'); continue
        with Image.open(os.path.join(base, k + '.webp')) as im:
            if im.size != (SIZE, SIZE): bad.append(f'초상화 {k}: {im.size[0]}×{im.size[1]} (규격 {SIZE}×{SIZE})')
    return bad


def cmd_check(_):
    qs = db()['quotes']; block, warn = [], []
    for q in qs:
        B, W = entry_problems(q); block += [(q['id'], x) for x in B]; warn += [(q['id'], x) for x in W]
    figs, n = figure_problems()
    block += duplicates(qs) + screen_problems(qs) + figs + core_problems() + [('초상화', x) for x in check_portraits()]
    for k, x in warn: print('확인 ', k, '·', x)
    for k, x in block: print('BLOCK', k, '·', x)
    print(f'명언 {len(qs)}개 · 위인 연결 {n}개 · BLOCK {len(block)}건 · 확인할 것 {len(warn)}건')
    return 1 if block else 0


def cmd_stats(_):
    qs = db()['quotes']; rows, tot = [], Counter()
    for e in episodes():
        d = load(ep_path(e)); mine = [q for q in qs if q['work'] == e]; F = d.get('figures') or {}
        used = {k for s in d['scenes'] for k in s.get('figures') or []}
        r = dict(s=len(d['scenes']), q=len(mine), v=sum(bool(q.get('verified')) for q in mine), b=sum(bool(entry_problems(q)[0]) for q in mine), f=len(used), im=sum(F[k].get('b') == 'im' for k in used if k in F))
        tot.update(r); rows.append((e, r['s'], r['q'], r['v'], r['q'] - r['v'], r['b'], r['f'], r['im']))
    for w in sorted({q['work'] for q in qs if is_work(q)}):
        mine = [q for q in qs if q['work'] == w]; r = dict(q=len(mine), v=sum(bool(q.get('verified')) for q in mine), b=sum(bool(entry_problems(q)[0]) for q in mine)); tot.update(r); rows.append((w, '', r['q'], r['v'], r['q'] - r['v'], r['b'], '', ''))
    rows.append(('합계', tot['s'], tot['q'], tot['v'], tot['q'] - tot['v'], tot['b'], tot['f'], tot['im']))
    print(table(rows, ['편', '장면', '명언', '원문 대조', '대조 전', 'BLOCK', '위인', '그중 상상화']))
    p = [f for f in os.listdir(os.path.join(ROOT, 'assets/portraits/512')) if f.endswith('.webp')]
    print(f'초상화 파일 {len(p)}장 · {sum(os.path.getsize(os.path.join(ROOT, "assets/portraits/512", f)) for f in p) // 1024:,} KB')
    return 0


def problems(c):
    if is_work(c):
        out = [f'{k} 없음' for k in ('id', 'ep', 'item', 'source', 'year', 'url', 'orig') if not c.get(k)]
        if not os.path.isfile(work_path(c.get('ep') or '-')): out.append(f'작품 이름이 틀림: {c.get("ep")}')
        for l in LANGS:
            t = (c.get('text') or {}).get(l) or {}
            out += [f'{l} {f} 없음' for f in ('who', 'text', 'cap') if not t.get(f)]
            if SHORT.search(t.get('text') or ''): out.append(f'{l}: 줄인 숫자')
        if c.get('verified') is not True: out.append('미검증(verified 가 true 가 아님)')
        return out
    out = [f'{k} 없음' for k in ('id', 'ep', 'scene', 'sheet', 'source', 'year', 'url', 'orig') if not c.get(k)]
    if c.get('ep') and not os.path.isfile(ep_path(c['ep'])): out.append(f'편 이름이 틀림: {c["ep"]}')
    if c.get('verified') is not True: out.append('미검증(verified 가 true 가 아님)')
    for l in LANGS:
        t = (c.get('text') or {}).get(l) or {}
        out += [f'{l} {f} 없음' for f in FIELDS + ['lines'] if not t.get(f)]
        if SHORT.search(' '.join(t.get('lines') or [])): out.append(f'{l}: 줄인 숫자')
    return out


def cmd_propose(a):
    cs = load(a.file)
    print(table([(c.get('id'), c.get('ep'), c.get('scene') or c.get('item'), c['text']['ko'].get('who'), c['text']['ko'].get('text') or ' '.join(c['text']['ko'].get('lines') or []), c.get('source'), c.get('year')) for c in cs],
                ['번호', '편', '장면', '인물', '문구', '출처', '연도']))
    for c in cs:
        for p in problems(c): print(f'확인 {c.get("id")}: {p}')
    return 0


def members(t, s):
    """객체의 (이름, 값 시작, 값 끝). 파일의 줄 모양을 그대로 두려고 글자 자리로 찾는다"""
    dec = json.JSONDecoder(); i = s + 1
    while True:
        while t[i] in ' \n\r\t,': i += 1
        if t[i] == '}': return
        k, i = dec.raw_decode(t, i)
        while t[i] in ' \n\r\t:': i += 1
        _, j = dec.raw_decode(t, i)
        yield k, i, j
        i = j


def scene_at(t, path, n):
    """path 를 따라 내려가 n번째 장면의 시작 자리"""
    i = t.index('{')
    for k in path: i = next(x for y, x, _ in members(t, i) if y == k)
    dec = json.JSONDecoder(); i += 1
    while True:
        while t[i] in ' \n\r\t,': i += 1
        if not n: return i
        _, i = dec.raw_decode(t, i); n -= 1


def put(t, s, val):
    """장면 하나의 맨 바깥 "quote" 값을 바꾸거나 새로 넣는다"""
    last = s + 1
    for k, i, j in members(t, s):
        if k == 'quote': return t[:i] + dumps(val) + t[j:]
        last = j
    return t[:last] + ', "quote": ' + dumps(val) + t[last:]


def apply_one(t, c, replace):
    d = json.loads(t); idx = [i for i, s in enumerate(d['scenes']) if s.get('no', i + 1) == c['scene']]
    if not idx: raise ValueError(f'{c["ep"]} {c["scene"]}장면이 없음')
    i, ko = idx[0], c['text']['ko']; old = d['scenes'][i].get('quote')
    if old and not replace: raise ValueError(f'{c["ep"]} {c["scene"]}장면에 이미 {old["who"]} 명언이 있음 (바꾸려면 --replace)')
    q = {} if replace or not old else dict(old); q.update({'sheet': c['sheet'], 'fig': c.get('fig') or c['sheet'], 'tag': '', 'orig': c['orig'], 'lines': ko['lines'], **{f: ko[f] for f in FIELDS}})
    new = put(t, scene_at(t, ['scenes'], i), q)
    for l in LANGS[1:]:
        v = c['text'][l]
        new = put(new, scene_at(new, ['i18n', l, 'scenes'], i), {**{f: v[f] for f in FIELDS}, 'tag': '', 'lines': v['lines']})
    # 고친 자리 말고는 한 글자도 달라지지 않았는지 확인
    x, y = copy.deepcopy(d), json.loads(new)
    if y['scenes'][i]['quote'] != q: raise ValueError('넣은 값이 다름')
    for o in (x, y):
        o['scenes'][i].pop('quote', None)
        for l in LANGS[1:]: o['i18n'][l]['scenes'][i].pop('quote', None)
    if x != y: raise ValueError('다른 자리까지 바뀜')
    return new


def apply_work(t, c, replace):
    d = json.loads(t); x = next((i for i in d['items'] if i['id'] == c['item']), None)
    if not x: raise ValueError(f'{c["ep"]} 에 {c["item"]} 항목이 없음')
    if x.get('q') and not replace: raise ValueError(f'{c["ep"]} {c["item"]} 에 이미 명언이 있음 (바꾸려면 --replace)')
    x['q'] = [{'who': c['text'][l]['who'], 'text': c['text'][l]['text'], 'cap': c['text'][l]['cap']} for l in LANGS]
    return json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ('\n' if t.endswith('\n') else '')


def to_entry(c):
    T = c['text']; y5 = {'year_5lang': {l: T[l].get('date') or '' for l in LANGS}} if HANGUL.search(str(c['year'])) else {}
    if is_work(c):
        return {'id': f'{c["ep"]}-{c["item"]}', 'work': c['ep'], 'item': c['item'], 'year': c['year'], **y5, 'person': {l: T[l]['who'] for l in LANGS}, 'quote_5lang': {l: [T[l]['text']] for l in LANGS}, 'source': {l: T[l]['cap'] for l in LANGS},
                'orig': c['orig'], 'url': c['url'], 'verified': True, 'portrait_path': ''}
    return {'id': f'{c["ep"]}-{c["scene"]:02d}-{c.get("fig") or c["sheet"]}', 'work': c['ep'], 'scene': c['scene'], 'year': c['year'], **y5, 'person': {l: T[l]['who'] for l in LANGS}, 'quote_5lang': {l: T[l]['lines'] for l in LANGS},
            'source': {l: T[l]['cap'] for l in LANGS}, 'orig': c['orig'], 'url': c['url'], 'verified': True, 'portrait_path': f'assets/portraits/512/{c.get("fig") or c["sheet"]}.webp'}


def bump(eps):
    """episode.json 을 부르는 주소의 ?v= 를 파일 내용으로 다시 매긴다"""
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith('.html'): continue
        p = os.path.join(ROOT, f)
        with open(p, encoding='utf-8', newline='') as h: t = h.read()
        n = t
        for e in eps:
            with open(ep_path(e), 'rb') as h: v = hashlib.md5(h.read()).hexdigest()[:8]
            n = re.sub(r'(episodes/' + re.escape(e) + r'/episode\.json\?v=)[\w.-]+', r'\g<1>' + v, n)
        if n != t:
            with open(p, 'w', encoding='utf-8', newline='') as h: h.write(n)
            print('?v= 고침', f)


def note_works(ws):
    for w in sorted(set(ws)): print(f'확인  {w}: assets/usannote-wordbook.js 의 VER 와 그 파일을 부르는 ?v= 를 함께 올릴 것')


def cmd_sync(_):
    """원본의 문구·이름·출처를 화면에 옮긴다. 화면에 없는 장면은 add 로만 넣는다"""
    done, works = [], []
    for q in db()['quotes']:
        if is_work(q):
            p = work_path(q['work'])
            with open(p, encoding='utf-8', newline='') as f: t = f.read()
            n = apply_work(t, {'ep': q['work'], 'item': q['item'], 'text': dict(zip(LANGS, work_text(q)))}, True)
            if json.loads(n) != json.loads(t):
                with open(p, 'w', encoding='utf-8', newline='') as f: f.write(n)
                works.append(q['work']); print('고침', q['id'])
            continue
        if not os.path.isfile(ep_path(q['work'])): continue
        s, d = on_screen(q['work'], q['scene'])
        if not s: print('건너뜀', q['id'], '화면에 없음'); continue
        i = next(i for i, x in enumerate(d['scenes']) if x.get('no', i + 1) == q['scene'])
        with open(ep_path(q['work']), encoding='utf-8', newline='') as f: t = f.read()
        n = t
        for l in LANGS:
            v = dict(s[l]); v['who'], v['lines'] = q['person'][l], q['quote_5lang'][l]
            if v.get('cap') and q['source'][l]: v['cap'] = q['source'][l]
            if v.get('date') and (q.get('year_5lang') or {}).get(l): v['date'] = q['year_5lang'][l]
            if v != s[l]: n = put(n, scene_at(n, ['scenes'] if l == 'ko' else ['i18n', l, 'scenes'], i), v)
        if n != t:
            json.loads(n)
            with open(ep_path(q['work']), 'w', encoding='utf-8', newline='') as f: f.write(n)
            done.append(q['work']); print('고침', q['id'])
    bump(sorted(set(done))); note_works(works); print(f'바뀐 편 {len(set(done) | set(works))}개'); return 0


def cmd_apply(a):
    ids = [x.strip() for x in a.approve.split(',') if x.strip()]; cs = {c.get('id'): c for c in load(a.file)}
    miss = [x for x in ids if x not in cs]
    if not ids or miss: print('승인 번호를 찾을 수 없음:', ', '.join(miss) or '(비어 있음)'); return 1
    bad = [f'{x}: {p}' for x in ids for p in problems(cs[x])]
    D = db(); new = [to_entry(cs[x]) for x in ids] if not bad else []
    keep = [q for q in D['quotes'] if not any((q['work'], q.get('scene'), q.get('item')) == (n['work'], n.get('scene'), n.get('item')) for n in new)] if a.replace else D['quotes']
    for n in new: bad += [f'{n["id"]}: {p}' for p in entry_problems(n)[0]]
    bad += [f'{k}: {p}' for k, p in duplicates(keep + new)]
    if bad: print('\n'.join(['BLOCK — 넣지 않음'] + bad)); return 1
    out = {}
    try:
        for x in ids:
            w = is_work(cs[x]); p = (work_path if w else ep_path)(cs[x]['ep'])
            if p not in out:
                with open(p, encoding='utf-8', newline='') as f: out[p] = f.read()
            out[p] = (apply_work if w else apply_one)(out[p], cs[x], a.replace)
    except (ValueError, KeyError) as e: print('넣지 않음:', e); return 1
    for p, t in out.items():
        with open(p, 'w', encoding='utf-8', newline='') as f: f.write(t)
        print('고침', os.path.relpath(p, ROOT))
    D['quotes'] = keep + new; save_db(D); print('고침 assets/quotes.json'); bump(sorted({cs[x]['ep'] for x in ids if not is_work(cs[x])})); note_works([cs[x]['ep'] for x in ids if is_work(cs[x])])
    return 0


def square(im, cy=.38):
    """짧은 변 기준 정사각형. 세로 그림은 얼굴이 있는 위쪽을 남긴다"""
    from PIL import Image
    w, h = im.size; s = min(w, h)
    if s < SIZE: raise ValueError(f'원본이 작음: {w}×{h} (짧은 변 {SIZE}px 이상 필요)')
    x, y = (w - s) // 2, max(0, min(h - s, round(h * cy - s / 2)))
    return im.convert('RGB').crop((x, y, x + s, y + s)).resize((SIZE, SIZE), Image.LANCZOS)


def cmd_portrait(a):
    from PIL import Image, ImageOps
    if not re.fullmatch(r'[a-z0-9-]+', a.id): print('이름은 영문 소문자·숫자·- 만'); return 1
    try:
        with Image.open(a.src) as im: out = square(ImageOps.exif_transpose(im), a.cy)
    except (ValueError, OSError) as e: print('만들지 않음:', e); return 1
    base = os.path.join(ROOT, 'assets/portraits/512'); s = sources()
    out.save(os.path.join(base, a.id + '.webp'), 'WEBP', quality=86, method=6)
    s['portraits'][a.id] = {'by': a.by, 'year': a.year, 'from': a.src_from, 'url': a.url, 'license': a.license, 'kind': a.kind}
    with open(os.path.join(base, 'sources.json'), 'w', encoding='utf-8') as f: json.dump(s, f, ensure_ascii=False, indent=1); f.write('\n')
    print(f'만듦 assets/portraits/512/{a.id}.webp'); return 0


def cmd_selftest(_):
    from PIL import Image
    one = lambda l: {'who': 'W-' + l, 'role': 'r', 'date': '1914', 'cap': 'c', 'lines': ['x']}
    c = {'id': 't', 'ep': 'ww1', 'scene': 1, 'sheet': 's', 'source': 's', 'year': '1914', 'url': 'u', 'verified': True, 'orig': 'o', 'text': {l: one(l) for l in LANGS}}
    ok = []
    ok.append(('온전한 후보는 통과', not problems(c)))
    ok.append(('출처 없는 후보를 잡음', bool(problems({**c, 'source': ''}))))
    ok.append(('빠진 번역을 잡음', bool(problems({**c, 'text': {**c['text'], 'ja': {}}}))))
    ok.append(('미검증 후보를 잡음', bool(problems({**c, 'verified': False}))))
    e = {**to_entry(c), 'portrait_path': 'assets/quotes.json'}
    ok.append(('온전한 명언은 BLOCK 없음', not entry_problems(e)[0]))
    ok.append(('한글 연도에 5개국어가 없으면 BLOCK', bool(entry_problems({**e, 'year': '기원전 1년'})[0]) and not entry_problems({**e, 'year': '기원전 1년', 'year_5lang': {l: '1' for l in LANGS}})[0]))
    ok.append(('출처 공란 BLOCK', bool(entry_problems({**e, 'source': {}})[0])))
    ok.append(('404 초상화 BLOCK', bool(entry_problems({**e, 'portrait_path': 'assets/portraits/512/none.webp'})[0])))
    ok.append(('5개국어 누락 BLOCK', bool(entry_problems({**e, 'quote_5lang': {**e['quote_5lang'], 'zh-CN': []}})[0])))
    ok.append(('중복 문구 BLOCK', bool(duplicates([e, {**e, 'id': 'other'}]))))
    n = 0
    for slug in episodes():
        t = open(ep_path(slug), encoding='utf-8', newline='').read()
        for i, s in enumerate(json.loads(t)['scenes']):
            try: apply_one(t, {**c, 'ep': slug, 'scene': s.get('no', i + 1)}, True); n += 1
            except Exception as e: ok.append((f'{slug} {i + 1}장면 넣기: {e!r}', False))
    ok.append((f'모든 장면({n}개)에 다른 자리 변화 없이 넣기', n > 0))
    m = {'id': 't', 'ep': 'naval-battles-12-3d', 'item': 'salamis', 'source': 's', 'year': '1', 'url': 'u', 'verified': True, 'orig': 'o', 'text': {l: {'who': 'w', 'text': 't', 'cap': 'c'} for l in LANGS}}
    t = open(work_path(m['ep']), encoding='utf-8', newline='').read(); y = json.loads(apply_work(t, m, True)); [i.pop('q', None) for i in y['items']]; z = json.loads(t); [i.pop('q', None) for i in z['items']]
    ok.append(('명작관 항목에 다른 자리 변화 없이 넣기', y == z and not problems(m))); ok.append(('명작관 빈칸을 잡음', bool(problems({**m, 'item': ''}))))
    h = open(ep_path('ww2'), encoding='utf-8', newline='').read()
    try: apply_one(h, {**c, 'ep': 'ww2', 'scene': 2}, False); ok.append(('기존 명언 보호', False))
    except ValueError: ok.append(('기존 명언 보호', True))
    try: square(Image.new('RGB', (320, 400))); ok.append(('작은 초상화 거절', False))
    except ValueError: ok.append(('작은 초상화 거절', True))
    ok.append(('초상화 512×512', square(Image.new('RGB', (900, 1200))).size == (SIZE, SIZE)))
    for k, v in ok: print('통과' if v else '실패', k)
    return 0 if all(v for _, v in ok) else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest='cmd', required=True)
    s.add_parser('list').set_defaults(f=cmd_list); s.add_parser('check').set_defaults(f=cmd_check); s.add_parser('stats').set_defaults(f=cmd_stats); s.add_parser('sync').set_defaults(f=cmd_sync); s.add_parser('selftest').set_defaults(f=cmd_selftest)
    x = s.add_parser('propose'); x.add_argument('file'); x.set_defaults(f=cmd_propose)
    x = s.add_parser('add', aliases=['apply']); x.add_argument('file'); x.add_argument('--approve', required=True); x.add_argument('--replace', action='store_true'); x.set_defaults(f=cmd_apply)
    x = s.add_parser('portrait'); x.add_argument('src'); x.add_argument('id')
    for k in ('by', 'year', 'url', 'license'): x.add_argument('--' + k, required=True)
    x.add_argument('--from', dest='src_from', required=True); x.add_argument('--kind', choices=['ok', 'im'], required=True, help='ok 당대 초상 · im 상상화'); x.add_argument('--cy', type=float, default=.38); x.set_defaults(f=cmd_portrait)
    a = p.parse_args(); return a.f(a)


if __name__ == '__main__': sys.exit(main())
