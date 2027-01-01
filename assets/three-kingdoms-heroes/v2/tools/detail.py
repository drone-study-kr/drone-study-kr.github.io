"""원본 질감 16장 뒤에 4장을 덧붙인다: 16 쇠의 흠집과 손때, 17 천의 큰 주름, 18 잔올, 19 살결·가죽결"""
import numpy as np, sys, os
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
import v1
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
old = np.asarray(Image.open(os.path.join(v1.HERE, '..', '..', 'textures', 'detail.webp')).convert('RGB')); new = (np.vstack(out)*255 + .5).astype('u1'); k = old.shape[1]
if k != S: old = np.asarray(Image.fromarray(old).resize((S, S*16), 1))
os.makedirs(os.path.dirname(sys.argv[1]), exist_ok=True); Image.fromarray(np.vstack([old, new])).save(sys.argv[1], 'WEBP', quality=88, method=6); print(os.path.getsize(sys.argv[1])//1000, 'KB')
