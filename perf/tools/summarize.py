#!/usr/bin/env python3
"""원자료(JSON)를 모아 쪽마다 한 줄로 줄인다.  python3 summarize.py <원자료 폴더> <내보낼 summary.json>
TBT 창: FCP 부터 '작품이 보인 때 + 5초'(로딩 화면이 없는 쪽은 load + 5초). 50ms 를 넘은 부분만 더한다.
두 번 잰 값은 평균이고 lo/hi 에 두 값을 남긴다."""
import json, os, sys
D, OUT = sys.argv[1] + '/', sys.argv[2]
def L(*fs):
    o = {}
    for f in fs:
        if os.path.exists(D + f):
            for r in json.load(open(D + f)):
                if 'error' not in r: o.setdefault(r['page'], []).append(r)
    return o
def vit(r):
    end = (r['ready'] or r['nav']['load']) + 5000
    return {'fcp': r['fcp'], 'lcp': r['lcp']['t'] if r['lcp'] else None, 'cls': r['cls'], 'ready': r['ready'] or r['nav']['load'],
            'tbt': sum(max(0, min(s + d, end) - max(s, r['fcp']) - 50) for s, d in r['long'] if s + d > r['fcp'] and s < end and d > 50),
            'long': max([d for s, d in r['long']] or [0]), 'kb': sum(q['n'] for q in r['req']) / 1024, 'n': len(r['req']),
            'kbReady': sum(q['n'] for q in r['req'] if q.get('e', 1e9) * 1000 <= (r['ready'] or r['nav']['load']) + 300) / 1024, 'heap': r['heapMB']}
def agg(rs):
    v = [vit(r) for r in rs]; o = {}
    for k in v[0]:
        x = sorted(a[k] for a in v if a[k] is not None)
        if x: o[k] = sum(x) / len(x); o[k + '_lo'], o[k + '_hi'] = x[0], x[-1]
    return o
def gl(r):
    def g(x):
        c = x['ctx']; f = lambda k: sum(a[k] for a in c)
        return {'draw': x['drawMed'], 'drawMax': x['drawMax'], 'tri': x['triMed'], 'triMax': max(x['triMax'], 0), 'texMB': f('texMB'), 'rtMB': f('rtMB'), 'rbMB': f('rbMB'), 'bufMB': f('bufMB'), 'nTex': f('nTex'), 'ctx': x['contexts'], 'prog': x['programs'],
                'vram': f('texMB') + f('rbMB') + f('bufMB'), 'top': sorted([t for a in c for t in a['top']], key=lambda t: -t['b'])[:10], 'canvas': [a['canvas'] for a in c]}
    o = g(r['gl'])
    if r.get('play'): o['play'] = g(r['play']); o['playKB'] = sum(q['n'] for q in r.get('playReq', [])) / 1024
    o['btn'] = r.get('playBtn'); o['kb'] = sum(q['n'] for q in r['req']) / 1024
    return o
B, O, G, X, OG = L('base1.json', 'base2.json'), L('ov1.json', 'ov2.json'), L('gl.json'), L('extra.json'), L('ov-gl.json')
S = {}
for p in list(B) + list(X):
    S[p] = {'base': agg(B.get(p) or X[p]), 'runs': len(B.get(p) or X[p])}
    if p in O: S[p]['patch'] = agg(O[p])
    if p in G: S[p]['gl'] = gl(G[p][0])
    if p in OG: S[p]['patchGl'] = gl(OG[p][0])
    m = {}
    for r in (B.get(p) or X[p]) + G.get(p, []):
        for q in r['req']: m[q['u']] = max(m.get(q['u'], 0), q['n'])
    S[p]['req'] = sorted(([u, round(n / 1024, 1)] for u, n in m.items()), key=lambda x: -x[1])[:25]
    b = max((B.get(p) or X[p]), key=lambda r: r['ready'] or 0); S[p]['lcpEl'] = b['lcp'] and [b['lcp']['el'], b['lcp']['txt']]; S[p]['shifts'] = b['shifts'][:3]; S[p]['longTop'] = sorted(b['long'], key=lambda x: -x[1])[:5]
json.dump(S, open(OUT, 'w'), ensure_ascii=False)
f = lambda v: '  -  ' if v is None else '%5.1f' % (v / 1000)
print('%-34s %5s %5s %5s %5s %5s %5s| %6s → %6s %4s | ready→ %5s lcp→ %5s tbt→' % ('page', 'FCP', 'LCP', 'READY', 'CLS', 'TBT', 'ms', 'KB', 'KB', '%', '', ''))
for p, s in S.items():
    b, q, g = s['base'], s.get('patch', {}), s.get('gl', {})
    print('%-34s %s %s %s %.3f %s [%s-%s]| %6.0f → %6.0f %4.0f%% | %s %s %s cls %.3f | d%s t%s tex%.0f vram%.0f' % (p[-34:], f(b['fcp']), f(b.get('lcp')), f(b['ready']), b['cls'], f(b['tbt']), f(b['ready_lo']), f(b['ready_hi']), b['kb_hi'], q.get('kb_hi', 0), 100 * (q.get('kb_hi', 0) / b['kb_hi'] - 1), f(q.get('ready')), f(q.get('lcp')), f(q.get('tbt')), q.get('cls', 0), g.get('draw'), g.get('tri'), g.get('texMB', 0), g.get('vram', 0)))
