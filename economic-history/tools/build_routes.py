#!/usr/bin/env python3
"""흐름선의 좌표를 만든다: tools/routes.src.json → data/routes.json. 저장소 맨 위에서 python3 economic-history/tools/build_routes.py (scikit-image 필요)
바닷길(sea)은 나라 그림(one-earth/tex/country-id.png, 한 칸 약 10km)의 바다 칸만 밟는 가장 짧은 길을 경유점 사이에서 찾고, 대권으로 이어도 땅에 닿지 않는 점만 남겨 줄인다.
육로(land)와 관계선(arc)은 적은 점을 그대로 쓴다. 결과는 손으로 고치지 않는다. 땅을 지나는지는 tools/check_data.py 가 따로 다시 본다"""
import json, math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from skimage.graph import route_through_array
H = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); R = os.path.dirname(H); sys.path.insert(0, os.path.dirname(__file__))
from geo import load_land, gc, km, land_at, open_box, W, HH
land = load_land(R)
def cell(p): return min(HH - 1, max(0, int((90 - p[1]) / 180 * HH))), int((p[0] + 180) / 360 * W) % W
def back(r, c): return [round((c + .5) / W * 360 - 180, 3), round(90 - (r + .5) / HH * 180, 3)]
def grid(canal):
    g = land > 0
    for b in open_box(canal):
        r0, c0 = cell((b[0], b[3])); r1, c1 = cell((b[2], b[1])); g[r0:r1 + 1, c0:c1 + 1] = False
    return g
def near(g, r, c):      # 경유점이 땅 칸이면 가장 가까운 바다 칸으로 옮긴다
    if not g[r, c]: return r, c
    for k in range(1, 30):
        best = [(abs(i) + abs(j), r + i, (c + j) % W) for i in range(-k, k + 1) for j in range(-k, k + 1) if not g[min(HH - 1, max(0, r + i)), (c + j) % W]]
        if best: return min(best)[1:]
    raise SystemExit('바다가 없다')
def clear(a, b, canal): return not any(land_at(land, q, canal) for q in gc(a, b, 1))
def sea(via, canal):
    g = grid(canal); out = []
    for a, b in zip(via, via[1:]):
        if out and clear(out[-1], b, canal): out.append(b); continue
        (r0, c0), (r1, c1) = near(g, *cell(a)), near(g, *cell(b)); dc = (c1 - c0 + W // 2) % W - W // 2; pad = 260
        x0, x1 = min(0, dc) - pad, max(0, dc) + pad; y0, y1 = max(0, min(r0, r1) - pad), min(HH, max(r0, r1) + pad)
        sub = np.take(g[y0:y1], range(c0 + x0, c0 + x1), axis=1, mode='wrap'); far = distance_transform_edt(~sub)
        cost = np.where(sub, -1., 1 + 2.2 * np.exp(-far / 3.)); path, _ = route_through_array(cost, (r0 - y0, -x0), (r1 - y0, dc - x0), fully_connected=True, geometric=True)
        q = [back(r + y0, (c + c0 + x0) % W) for r, c in path]; i = 0; out = out or [q[0]]
        while i < len(q) - 1:          # 줄이기: 대권으로 곧장 이어도 바다인 가장 먼 점으로 건너뛴다. 경유점은 남긴다
            j = len(q) - 1
            while j > i + 1 and not clear(q[i], q[j], canal): j -= max(1, (j - i) // 12)
            out.append(q[j]); i = j
    for _ in range(2): out = smooth(out, canal)
    return [[round(x, 3), round(y, 3)] for x, y in out]
def smooth(P, canal):      # 먼바다의 꺾인 곳만 둥글린다. 물길이 좁은 곳(둘레 150km 안에 다음 점이 있는 곳)은 그대로 둔다
    o = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = km(a, b), km(b, c)
        if min(u, v) < 150: o.append(b); continue
        k = min(.25 * u, .25 * v, 500.); e, f = gc(a, b, u / 200), gc(b, c, v / 200); q, r = e[-1 - round(k / u * (len(e) - 1))], f[round(k / v * (len(f) - 1))]
        o += [list(q), list(r)] if clear(o[-1], q, canal) and clear(q, r, canal) and clear(r, c, canal) else [b]
    return o + [P[-1]]
def main():
    src = json.load(open(os.path.join(H, 'tools/routes.src.json'), encoding='utf-8')); L = []
    for l in src['lanes']:
        q = {k: v for k, v in l.items() if k != 'p'}
        q['p'] = sea(l['p'], l.get('canal', [])) if l['mode'] == 'sea' else l['p']; L.append(q); print(f"{l['id']:12} {l['mode']:5} {len(q['p'])}")
    with open(os.path.join(H, 'data/routes.json'), 'w', encoding='utf-8') as f:
        f.write('{\n "_": "만든 자료. tools/routes.src.json 에서 tools/build_routes.py 가 만든다. 손으로 고치지 않는다. 모식 재현이며 실제 항적이나 물량의 크기가 아니다",\n "lanes": [\n' + ',\n'.join('  ' + json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in L) + '\n ]\n}\n')
if __name__ == '__main__': main()
