#!/usr/bin/env python3
"""명언과 위인 초상화를 관리한다. 원본은 지도 = episodes/<편>/episode.json 의 quote, 명작관·스페셜 = assets/wordbook/<작품>.json 항목의 q 이다.

  python3 scripts/quotes_manager.py list                     지금 들어 있는 명언 표
  python3 scripts/quotes_manager.py check                    필수 항목·5개국어·초상화 점검 (형식 오류가 있으면 1)
  python3 scripts/quotes_manager.py propose 후보.json         승인용 표 출력. 아무것도 고치지 않는다
  python3 scripts/quotes_manager.py apply 후보.json --approve a1,a4   승인 번호만 episode.json 에 넣는다
  python3 scripts/quotes_manager.py portrait 원본.jpg 이름 --by 작가 --year 연도 --from 소장처 --url 주소 --license 권리 --kind ok|im
  python3 scripts/quotes_manager.py selftest

규칙 (CLAUDE.md 1장)
  · 인용은 사람이 번호를 직접 말한 것만 --approve 에 적는다. 후보 파일은 승인 전에 저장소에 올리지 않는다.
  · 인물·문구·출처·연도와 5개국어가 모두 있어야 들어간다. 이미 명언이 있는 장면은 --replace 가 있어야 바뀐다.
  · 초상화는 원본의 짧은 변이 512px 이상일 때만 만든다. 작은 그림을 늘려서 채우지 않는다.

후보.json: [{"id":"a1","ep":"ww1","scene":1,"sheet":"grey","source":"출처","year":"1914","url":"확인한 주소",
            "text":{"ko":{"who":"","role":"","date":"","cap":"","lines":[""]},"en":{…},"ja":{…},"zh-TW":{…},"zh-CN":{…}},"orig":"원문"}]
명작관은 scene·sheet 대신 "item":"항목 id", text 는 언어마다 {"who":"","text":"","cap":""}
"""
import argparse, copy, json, os, re, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
FIELDS = ['who', 'role', 'date', 'cap']
SIZE = 512
SHORT = re.compile(r'\d(?:\.\d+)?\s*(?:억|만(?!\S*리)|천만|[MB]\b|million|billion|億|万|萬|亿)')


def ep_path(slug): return os.path.join(ROOT, 'episodes', slug, 'episode.json')
def episodes(): return sorted(d for d in os.listdir(os.path.join(ROOT, 'episodes')) if os.path.isfile(ep_path(d)))
def load(p):
    with open(p, encoding='utf-8') as f: return json.load(f)
def dumps(o): return json.dumps(o, ensure_ascii=False)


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


def work_path(slug): return os.path.join(ROOT, 'assets', 'wordbook', slug + '.json')
def is_work(c): return 'item' in c


def work_quotes():
    d = os.path.join(ROOT, 'assets', 'wordbook')
    for f in sorted(os.listdir(d)):
        j = load(os.path.join(d, f)) if f.endswith('.json') else {}
        for x in j.get('items', []) if 'slug' in j else []:
            if x.get('q'): yield j['slug'], x['id'], x['q']


def cell(x): return str(x or '—').replace('|', '\\|').replace('\n', ' ')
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
        bad += [f'초상화 {k}: {f} 없음' for f in ('by', 'year', 'from', 'url', 'license', 'kind') if not v.get(f)]
        if k not in files: bad.append(f'초상화 {k}: 파일 없음'); continue
        with Image.open(os.path.join(base, k + '.webp')) as im:
            if im.size != (SIZE, SIZE): bad.append(f'초상화 {k}: {im.size[0]}×{im.size[1]} (규격 {SIZE}×{SIZE})')
    return bad


def cmd_check(_):
    bad, warn, total, have = [], [], 0, sources()['portraits']
    for e, n, _, q, miss in quotes():
        total += 1; at = f'{e} {n}장면 {q.get("who") or "?"}'
        for f in ('who', 'sheet', 'lines'):
            if not q.get(f): bad.append(f'{at}: {f} 없음')
        if not q.get('date'): warn.append(f'{at}: 연도 칸이 비어 있음')
        if not q.get('cap'): warn.append(f'{at}: 출처 칸이 비어 있음')
        if miss: warn.append(f'{at}: 번역 없음 ({", ".join(miss)})')
        if q.get('sheet') not in have: warn.append(f'{at}: 512×512 초상화 없음')
    for e, i, q in work_quotes():
        total += 1
        if len(q) != 5 or any(not (t.get('who') and t.get('text') and t.get('cap')) for t in q): bad.append(f'{e} {i}: 5개국어 가운데 빈칸')
    bad += check_portraits()
    for x in warn: print('확인', x)
    for x in bad: print('오류', x)
    print(f'명언 {total}개 · 오류 {len(bad)}건 · 확인할 것 {len(warn)}건')
    return 1 if bad else 0


def problems(c):
    if is_work(c):
        out = [f'{k} 없음' for k in ('id', 'ep', 'item', 'source', 'year', 'url', 'orig') if not c.get(k)]
        if not os.path.isfile(work_path(c.get('ep') or '-')): out.append(f'작품 이름이 틀림: {c.get("ep")}')
        for l in LANGS:
            t = (c.get('text') or {}).get(l) or {}
            out += [f'{l} {f} 없음' for f in ('who', 'text', 'cap') if not t.get(f)]
            if SHORT.search(t.get('text') or ''): out.append(f'{l}: 줄인 숫자')
        return out
    out = [f'{k} 없음' for k in ('id', 'ep', 'scene', 'sheet', 'source', 'year', 'url', 'orig') if not c.get(k)]
    if c.get('ep') and not os.path.isfile(ep_path(c['ep'])): out.append(f'편 이름이 틀림: {c["ep"]}')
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
    q = dict(old or {'dur': 0}); q.update({'sheet': c['sheet'], 'tag': '', 'orig': c['orig'], 'lines': ko['lines'], **{f: ko[f] for f in FIELDS}})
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


def cmd_apply(a):
    ids = [x.strip() for x in a.approve.split(',') if x.strip()]; cs = {c.get('id'): c for c in load(a.file)}
    miss = [x for x in ids if x not in cs]
    if not ids or miss: print('승인 번호를 찾을 수 없음:', ', '.join(miss) or '(비어 있음)'); return 1
    bad = [f'{x}: {p}' for x in ids for p in problems(cs[x])]
    if bad: print('\n'.join(['넣지 않음'] + bad)); return 1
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
    print('이 파일을 부르는 주소의 ?v= 값도 함께 올린다')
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
    c = {'id': 't', 'ep': 'ww1', 'scene': 1, 'sheet': 's', 'source': 's', 'year': '1914', 'url': 'u', 'orig': 'o', 'text': {l: one(l) for l in LANGS}}
    ok = []
    ok.append(('온전한 후보는 통과', not problems(c)))
    ok.append(('출처 없는 후보를 잡음', bool(problems({**c, 'source': ''}))))
    ok.append(('빠진 번역을 잡음', bool(problems({**c, 'text': {**c['text'], 'ja': {}}}))))
    n = 0
    for slug in episodes():
        t = open(ep_path(slug), encoding='utf-8', newline='').read()
        for i, s in enumerate(json.loads(t)['scenes']):
            try: apply_one(t, {**c, 'ep': slug, 'scene': s.get('no', i + 1)}, True); n += 1
            except Exception as e: ok.append((f'{slug} {i + 1}장면 넣기: {e!r}', False))
    ok.append((f'모든 장면({n}개)에 다른 자리 변화 없이 넣기', n > 0))
    m = {'id': 't', 'ep': 'naval-battles-12-3d', 'item': 'salamis', 'source': 's', 'year': '1', 'url': 'u', 'orig': 'o', 'text': {l: {'who': 'w', 'text': 't', 'cap': 'c'} for l in LANGS}}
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
    s.add_parser('list').set_defaults(f=cmd_list); s.add_parser('check').set_defaults(f=cmd_check); s.add_parser('selftest').set_defaults(f=cmd_selftest)
    x = s.add_parser('propose'); x.add_argument('file'); x.set_defaults(f=cmd_propose)
    x = s.add_parser('apply'); x.add_argument('file'); x.add_argument('--approve', required=True); x.add_argument('--replace', action='store_true'); x.set_defaults(f=cmd_apply)
    x = s.add_parser('portrait'); x.add_argument('src'); x.add_argument('id')
    for k in ('by', 'year', 'url', 'license'): x.add_argument('--' + k, required=True)
    x.add_argument('--from', dest='src_from', required=True); x.add_argument('--kind', choices=['ok', 'im'], required=True, help='ok 당대 초상 · im 상상화'); x.add_argument('--cy', type=float, default=.38); x.set_defaults(f=cmd_portrait)
    a = p.parse_args(); return a.f(a)


if __name__ == '__main__': sys.exit(main())
