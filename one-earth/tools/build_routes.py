#!/usr/bin/env python3
"""배경화면에 그리는 이동 경로(화살표)를 만든다. 저장소 맨 위에서: python3 one-earth/tools/build_routes.py [--check]

새 길을 여기서 적지 않는다. 공개된 작품이 지금 쓰는 좌표를 그대로 옮긴다.
  지도 11편      episodes/<편>/episode.json 의 scenes[].arrows[].ll
  명작관 3편     first-ocean-crossings-3d(항로) · human-migration-3d(이동) · silkroad-trade-3d(LANES · ROUTES)
나오는 파일: one-earth/data/routes.json   routes: [{ w: 작품, s: 장면 번호, y: 차례를 세우는 해, p: [[경도, 위도], …], road?: 뭍으로 가는 구간 }]
y 는 재생할 때의 차례에만 쓰고 화면에 적지 않는다. --check 는 만들지 않고 지금 파일이 원본과 같은지만 본다"""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'one-earth/data/routes.json')
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()

def year(s, prev):
    """장면의 때를 적은 글에서 시작하는 해. 여러 세기를 아우르는 장면과 비교 장면은 앞 장면 뒤에 둔다(아직 다다르지 않은 길을 미리 보이지 않게)"""
    if re.match(r'\d+[~–-]\d+\s*세기', s): return prev
    m = re.search(r'(BC\s*)?(\d+)(세기)?', s)
    if not m: return prev
    n = int(m[2])
    if m[3]: n = n * 100 if m[1] else (n - 1) * 100 + 1
    return max(prev, -n if m[1] else n)

def literal(src, head, what):
    """src 의 head 바로 뒤에서 시작하는 [ … ] 또는 { … } 한 덩이"""
    at = src.find(head)
    if at < 0 or src.find(head, at + 1) >= 0: raise SystemExit(f'{what}: "{head}" 를 한 곳에서 찾지 못함. 작품이 바뀌었으면 이 도구도 고친다')
    i = at + len(head); close = {'[': ']', '{': '}'}[src[i]]; n = 0; q = ''
    for j in range(i, len(src)):
        c = src[j]
        if q: q = '' if c == q and src[j - 1] != '\\' else q
        elif c in '"\'': q = c
        elif c == src[i]: n += 1
        elif c == close:
            n -= 1
            if not n: return src[i:j + 1]
    raise SystemExit(what + ': 끝을 찾지 못함')

def js(s):  # 줄인 JS 의 배열과 객체를 JSON 으로
    s = re.sub(r"'([^'\"]*)'", r'"\1"', s); s = re.sub(r'([{,])\s*(\w+):', r'\1"\2":', s); s = re.sub(r'(?<![\d\w])(-?)\.(\d)', r'\g<1>0.\2', s); return json.loads(re.sub(r',\s*([\]}])', r'\1', s))

def build():
    R = []; items = {i['id']: i for i in json.loads(rd('one-earth/data/items.json'))['items']}
    def add(w, s, y, p, road=None):
        p = [[round(a, 3), round(b, 3)] for a, b in p]; p = [q for i, q in enumerate(p) if not i or q != p[i - 1]]
        if len(p) < 2: return
        assert not road or road[-1][1] < len(p), (w, s, road)
        assert all(-270 <= a <= 270 and -90 <= b <= 90 for a, b in p), (w, s)
        r = {'w': w, 's': s, 'y': y, 'p': p}
        if road: r['road'] = road
        if r not in R: R.append(r)
    for f in sorted(glob.glob(os.path.join(ROOT, 'episodes/*/episode.json'))):
        e = json.load(open(f, encoding='utf-8')); prev = -3500
        for s in e['scenes']:
            prev = year(s['year'], prev)
            for a in s.get('arrows') or []: add(e['slug'], s['no'], prev, a['ll'], a.get('road'))
    w = 'first-ocean-crossings-3d'; prev = None
    for i, x in enumerate(js(literal(rd(f'museum/{w}.html'), ',Dl=', w))):
        prev = items[f'ocean-s{i}']['year'] if f'ocean-s{i}' in items else prev
        for p in x['r']: add(w, i + 1, prev, [[b, a] for a, b in p])
    w = 'human-migration-3d'; prev = None
    for x in js(literal(rd(f'museum/{w}.html'), '_1=Gn.places,x1=', w)):
        k = f'migr-s{x[1]}'; prev = items[k]['year'] if k in items else prev; add(w, x[1] + 1, prev, [[b, a] for a, b in x[5]])
    w = 'silkroad-trade-3d'; src = rd(f'museum/{w}.html'); lanes = js(literal(src, 'const LANES=', w)); first = {}
    for r in js(literal(src, 'const ROUTES=', w)): first[r[0]] = min(first.get(r[0], 9999), r[2])
    for k, y in sorted(first.items(), key=lambda q: (q[1], q[0])): add(w, 0, y, lanes[k])
    R.sort(key=lambda r: (r['y'], r['w'], r['s'])); return R

if __name__ == '__main__':
    R = build(); s = '{"_":"만든 자료. one-earth/tools/build_routes.py 로 다시 만든다","routes":[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in R) + '\n]}\n'
    if '--check' in sys.argv:
        ok = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == s; print('routes.json', '원본과 같음' if ok else '원본과 다름: build_routes.py 를 다시 돌린다'); sys.exit(0 if ok else 1)
    open(OUT, 'w', encoding='utf-8').write(s); n = {}
    for r in R: n[r['w']] = n.get(r['w'], 0) + 1
    print(len(R), n, len(s.encode()), 'B')
