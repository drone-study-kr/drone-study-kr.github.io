"""절차적 질감 20종을 세로로 이은 한 장(R,G = 접선 공간 기울기, B = 높이)으로 굽는다. 사진은 쓰지 않는다.  python3 detail.py <내보낼 파일>"""
import numpy as np, sys, os
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
S = 512; rng = np.random.default_rng(220); v, u = np.meshgrid((np.arange(S) + .5) / S, (np.arange(S) + .5) / S, indexing='ij'); T = 2 * np.pi
G = lambda a, s: gf(a, s, mode='wrap')
def norm(a): return (a - a.min()) / (a.max() - a.min() + 1e-9)
def noise(su, sv=None): return norm(G(rng.standard_normal((S, S)), (sv or su, su)))
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
L = []
def add(h, k, sh=None): L.append((h, k))
add(noise(6) * .5 + noise(1.2) * .5, 1.2)                                                            # 0 plain
def twill(n, step=4):
    x = u * n; y = v * n; i = np.floor(x); j = np.floor(y); over = ((i + j) % step) < step / 2; fx, fy = x - i, y - j
    return np.where(over, np.sin(np.pi * fx) ** .6, .72 * np.sin(np.pi * fy) ** .6)
add(twill(64) * .8 + noise(9, 1.2) * .3, 1.6)                                                        # 1 silk
def spiral(cx, cy, r, turns, sgn, w):
    dx = (u - cx + .5) % 1 - .5; dy = (v - cy + .5) % 1 - .5; R = np.hypot(dx, dy) / r; a = np.arctan2(dy, dx) * sgn
    d = np.abs(((R * turns - a / T) % 1) - .5); return sm(.5 - w, .5 - w * .5, .5 - np.abs(d - 0) * 0 - np.abs(.5 - d)) * (R < 1)
def curl(cx, cy, r, sgn):        # 여의두 구름 한 송이
    dx = (u - cx + .5) % 1 - .5; dy = (v - cy + .5) % 1 - .5; R = np.hypot(dx, dy) / r; a = (np.arctan2(dy, dx * sgn) + T) % T
    ring = lambda q, w: np.exp(-((R - q) / w) ** 2); return np.maximum(ring(.9 - .55 * a / T, .085), np.exp(-(R / .16) ** 2)) * (R < 1.1)
br = np.zeros((S, S))
for cx, cy in ((.25, .25), (.75, .75)):
    dx = (u - cx + .5) % 1 - .5; dy = (v - cy + .5) % 1 - .5; R = np.hypot(dx, dy); a = np.arctan2(dy, dx)
    br = np.maximum(br, np.exp(-((R - .205) / .010) ** 2)); br = np.maximum(br, sm(.02, .0, R - .07 - .045 * np.abs(np.cos(a * 4)))* (R > .03)); br = np.maximum(br, np.exp(-((R - .155 - .012 * np.cos(a * 12)) / .008) ** 2))
for cx, cy in ((.75, .25), (.25, .75)):
    for ox, oy, s in ((-.09, .0, 1), (.09, .0, -1), (0, -.10, 1)): br = np.maximum(br, curl(cx + ox, cy + oy, .088, s))
br = np.clip(br, 0, 1); add(.34 * twill(96) + .62 * sm(.35, .65, br) + .04 * noise(3), 2.2)            # 2 brocade
def scales(nu, nv, pointy=.0):
    h = np.zeros((S, S)); best = np.zeros((S, S))
    for k in range(-1, nv + 1):       # 아래 줄부터 위 줄이 덮는다
        o = .5 * (k % 2); x = ((u * nu + o) % 1 - .5) * 2; y = v * nv - k       # y 0=위 1.6=아래끝
        edge = 1.62 - .62 * np.abs(x) ** (2.4 - pointy); ins = (y > 0) & (y < edge); d = edge - y
        hh = .25 + .42 * y / 1.6 + .16 * np.exp(-(x / .10) ** 2) * (y > .3) + .17 * np.exp(-((d - .12) / .075) ** 2) - .5 * (d < .03); pr = (nv - k)
        w = ins & (pr > best); h = np.where(w, hh, h); best = np.where(w, pr, best)
    return np.clip(h, 0, 1)
add(G(scales(6, 8), .9), 5.)                                                                           # 3 scale
def lamellar():
    nu, nv = 8, 4; h = np.zeros((S, S))
    for k in range(nv):
        y = (v * nv - k) % nv; m = y < 1.0; x = (u * nu + .0) % 1
        slope = .45 + .28 * x; top = sm(0, .09, y - .16 * (2 * np.abs(x - .5)) ** 3); bot = sm(0, .05, 1 - y); side = sm(0, .07, x) * sm(0, .05, 1 - x)
        p = slope * top * bot * (.55 + .45 * side)
        for hx, hy in ((.3, .24), (.7, .24), (.3, .80), (.7, .80)): p = p - .35 * np.exp(-(((x - hx) / .07) ** 2 + ((y - hy) / .04) ** 2))
        lace = np.exp(-((y - .52) / .055) ** 2); p = np.maximum(p, lace * (.72 + .18 * np.sin(T * (u * nu * 3 + y * 3)))); h = np.where(m, p, h)
    return np.clip(h, 0, 1)
add(G(lamellar(), .8), 5.)                                                                             # 4 lamellar
def mountain():
    nu, nv = 6, 6; h = np.zeros((S, S)); top = -np.ones((S, S))
    for k in range(-1, nv + 1):
        for o2 in (0,):
            o = .5 * (k % 2); x = ((u * nu + o) % 1 - .5) * 2; y = (v * nv - k) * 1.15
            def arm(ax, ay, bx, by, w):
                px, py = x - ax, y - ay; dx, dy = bx - ax, by - ay; t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(px - t * dx, py - t * dy) - w * (1 - .35 * t)
            d = np.minimum(np.minimum(arm(0, .62, 0, 1.28, .26), arm(0, .62, -.72, .22, .26)), arm(0, .62, .72, .22, .26))
            hh = .35 + .55 * np.clip(-d / .26, 0, 1) ** .6 + .02 * k; w = (d < 0) & (hh > top); h = np.where(w, hh, h); top = np.where(w, hh, top)
    return np.clip(h, .05, 1)
add(G(mountain(), .8), 5.)                                                                             # 5 mountain
def cells(n):
    p = rng.random((n, 2)); d1 = np.full((S, S), 9.); d2 = d1.copy()
    for a, b in p:
        d = np.hypot((u - a + .5) % 1 - .5, (v - b + .5) % 1 - .5); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d2 - d1
add(sm(0, .012, cells(900)) * .7 + noise(14) * .3, 2.0)                                                # 6 leather
scr = np.zeros((S, S))
for _ in range(46):
    a = rng.random(2); th = rng.normal(0, .5) + np.pi / 2; l = rng.uniform(.04, .22); dx = (u - a[0] + .5) % 1 - .5; dy = (v - a[1] + .5) % 1 - .5; s = dx * np.cos(th) + dy * np.sin(th); t = -dx * np.sin(th) + dy * np.cos(th)
    scr = np.maximum(scr, np.exp(-(t / .0016) ** 2) * (np.abs(s) < l / 2) * rng.uniform(.3, 1))
add(.72 * norm(G(rng.standard_normal((S, S)), 11)) + .18 * noise(2.2) - .22 * scr + .1, 1.7)            # 7 hammered
st = norm(.45 * noise(1.1, 60) + .35 * noise(2.6, 80) + .2 * noise(6, 90)); add(st, 4.2)                 # 8 hair
add(noise(3.2, 70) * .7 + noise(1, 24) * .3, .8)                                                       # 9 wood
x = np.abs(u - .5) * 2; ph = (v * 30 + x * 9); add(np.clip(.45 + .3 * np.abs(np.sin(np.pi * ph)) ** .5 + .5 * np.exp(-(x / .05) ** 2) - .0, 0, 1), 2.6)    # 10 feather
em = np.zeros((S, S))
for i in range(2):
    for j in range(2):
        s = 1 if (i + j) % 2 else -1; em = np.maximum(em, curl(.25 + .5 * i, .25 + .5 * j, .20, s)); em = np.maximum(em, curl(.5 * i, .5 * j + .06, .10, -s))
add(G(.25 + .7 * sm(.2, .7, em), 1.6) + .05 * noise(2), 4.2)                                            # 11 emboss
add(norm(.6 * noise(2.4, 16) + .4 * noise(5, 22)), 5.)                                                 # 12 fur
def plain_weave(n):
    x = u * n; y = v * n; i = np.floor(x); j = np.floor(y); o = (i + j) % 2 == 0; return np.where(o, np.sin(np.pi * (x - i)) ** .5 * (.6 + .4 * np.sin(np.pi * (y - j))), np.sin(np.pi * (y - j)) ** .5 * (.5 + .4 * np.sin(np.pi * (x - i))))
add(plain_weave(44) * .8 + noise(7) * .2, 2.2)                                                         # 13 linen
add(np.abs(np.sin(np.pi * (u * 3 + v * 6))) ** .7, 3.)                                                  # 14 cord
add(noise(.8, 40) * .55 + noise(20) * .35 + .1 * noise(1.5), .55)                                       # 15 blade
o = []
for h, k in L:
    h = h.astype(float); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k * 1.6; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k * 1.6; l = np.sqrt(gx * gx + gy * gy + 1)
    o.append(np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, np.clip(h, 0, 1)], 2))
# ───────── 16 쇠의 흠집과 손때, 17 천의 큰 주름, 18 잔올, 19 살결과 가죽결
S = 512; rng = np.random.default_rng(1206); v, u = np.meshgrid((np.arange(S) + .5)/S, (np.arange(S) + .5)/S, indexing='ij'); T = 2*np.pi; G = lambda a, s: gf(a, s, mode='wrap')
norm = lambda a: (a - a.min())/(a.max() - a.min() + 1e-9); noise = lambda a, b=None: norm(G(rng.standard_normal((S, S)), (b or a, a)))
def scratch(n, lmin, lmax, w):
    h = np.zeros((S, S))
    for _ in range(n):
        x, y, a, l, d = rng.uniform(0, S), rng.uniform(0, S), rng.normal(.5, .55)*np.pi/2, rng.uniform(lmin, lmax), rng.uniform(.25, 1); k = int(l*1.6); t = np.linspace(0, 1, k); b = rng.normal(0, .12); xs = x + np.cos(a + b*t)*l*t; ys = y + np.sin(a + b*t)*l*t; f = d*np.sin(np.pi*t)**.5
        for o in range(-1, 2):
            np.maximum.at(h, ((ys + o*.6*abs(np.cos(a))).astype(int) % S, (xs + o*.6*abs(np.sin(a))).astype(int) % S), f*(1 if o == 0 else .45)*w)
    return h
sm = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(np.clip((x - a)/(b - a), 0, 1))
def pits(n, r0, r1):
    h = np.zeros((S, S))
    for _ in range(n): x, y, r, d = rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(r0, r1), rng.uniform(.3, 1); q = ((u - x + .5) % 1 - .5)**2 + ((v - y + .5) % 1 - .5)**2; h = np.maximum(h, d*np.exp(-q/r**2))
    return h
L = [(.62*noise(26)*.6 + .4*noise(7) - .30*G(scratch(420, 14, 120, 1), .55) - .22*pits(70, .004, .011) + .05*noise(1.), 5.)]
def folds():
    a = norm(G(rng.standard_normal((S, S)), (95, 15)))*1.0 + norm(G(rng.standard_normal((S, S)), (60, 7)))*.55 + norm(G(rng.standard_normal((S, S)), (22, 22)))*.35       # 세로로 흘러내리는 주름
    return norm(1 - np.abs(norm(a)*2 - 1)**1.3)
L.append((G(folds(), 1.6), 8.)); x, y = u*48, v*48; i, j = np.floor(x), np.floor(y); fx, fy = x - i, y - j; over = (i + j) % 2 < 1; L.append((np.where(over, np.sin(np.pi*fx)**.7*(.75 + .25*np.sin(np.pi*fy)), .85*np.sin(np.pi*fy)**.7*(.75 + .25*np.sin(np.pi*fx)))*(.75 + .5*noise(3)) + .25*noise(14, 1.1) + .25*noise(1.1, 14), 1.7))
def cells(n):
    p = rng.uniform(0, 1, (n, 2)); d1 = np.full((S, S), 9.); d2 = d1.copy()
    for a, b in p: q = np.hypot((u - a + .5) % 1 - .5, ((v - b + .5) % 1 - .5)*1.15); m = q < d1; d2 = np.where(m, d1, np.minimum(d2, q)); d1 = np.where(m, q, d1)
    return np.clip((d2 - d1)*np.sqrt(n), 0, 1)
L.append((sm(0, .42, cells(900))*.7 + .2*sm(0, .5, cells(260)) + .15*noise(2.2), 2.6))
out = []
for h, k in L:
    h = norm(h); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))*k; out.append(np.stack([np.clip(.5 - gx*.5, 0, 1), np.clip(.5 - gy*.5, 0, 1), h], 2))
o += out; im = (np.vstack(o)*255 + .5).astype('u1'); os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])), exist_ok=True); Image.fromarray(im).save(sys.argv[1], 'WEBP', quality=88, method=6); print(im.shape, os.path.getsize(sys.argv[1])//1000, 'KB')
