#!/usr/bin/env python3
"""world.json 을 4096×2048 그림으로 칠한다. 화소 값 = world.json 의 c 차례 + 1, 바다 = 0. 누른 자리의 나라를 찾고 고른 나라를 비추는 데 쓴다"""
import json, os
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = json.load(open(H + '/data/world.json')); s, t = W['transform']['scale'], W['transform']['translate']; arcs = []
for a in W['arcs']:
    x = y = 0; o = []
    for p in a: x += p[0]; y += p[1]; o.append((x * s[0] + t[0], y * s[1] + t[1]))
    arcs.append(o)
def ring(R):
    o = []
    for i in R:
        L = arcs[i] if i >= 0 else arcs[~i][::-1]; o += L[1:] if o else L
    return [((x + 180) / 360 * 4096 - .5, (90 - y) / 180 * 2048 - .5) for x, y in o]
area = lambda R: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(R, R[1:] + R[:1])))
P = sorted(((ring(p[0]), [ring(h) for h in p[1:]], i + 1) for i, (c, ps) in enumerate(W['c']) for p in ps), key=lambda q: -area(q[0])); im = Image.new('L', (4096, 2048)); d = ImageDraw.Draw(im); assert len(W['c']) < 255
for o, hs, i in P: d.polygon(o, fill=i)   # 큰 나라부터 칠하므로 그 안의 작은 나라(레소토, 산마리노)는 위에 덮인다
im.save(H + '/tex/country-id.png', optimize=True); print('country-id.png', os.path.getsize(H + '/tex/country-id.png') // 1024, 'KB')
