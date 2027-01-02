#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 '아홉 세계' 대륙의 지형을 만든다(가상의 땅. 실제 지리도, 다른 작품의 지도도 쓰지 않는다)

  python3 scripts/build_myth_norse_world.py             assets/myth-norse/atlas/ 의 지형 자료를 쓴다(약 5분)
  필요한 것: numpy scipy pillow numba contourpy (만들 때만. 화면은 아무것도 더 부르지 않는다)

순서: 대륙의 자리(WORLDS) → 산줄기(RIDGES)를 따라 땅을 밀어 올림 → 비가 깎은 골짜기(하천 침식) → 화산·고원·빙상
      → 해안선과 강은 선으로, 높이는 엔진의 높이 그림으로, 색·음영·용암과 얼음은 그림으로 굽는다
땅의 배치만 에다를 따른다: 사람의 땅을 바다가 두르고 거인은 그 바깥 기슭에 산다(길피의 속임 8절), 요툰헤임은 동쪽(46절), 무스펠헤임은 남쪽, 헬은 북쪽 아래(52절).
산·강·해안의 모양은 모두 모식이다.
"""
import json, math, os, sys
import numpy as np
from scipy import ndimage as ND
from PIL import Image
from numba import njit, prange
import contourpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'assets', 'myth-norse', 'atlas')
BOX = (-34.0, -26.0, 34.0, 26.0)
SX, SY = BOX[2] - BOX[0], BOX[3] - BOX[1]
W0, H0 = 1536, 1175                    # 침식을 푸는 칸
W1, H1 = 4096, 3132                   # 굽는 그림
# 이름: 가운데 경도·위도, 반지름, 바닥 융기, 잔주름
WORLDS = {
    'midgard': (0.0, -5.0, 9.8, 6.0, .10), 'asgard': (0.6, 8.3, 4.8, 3.0, .05), 'tree': (-3.0, 2.7, 1.5, 1.25, .05),
    'niflheim': (-2.0, 20.2, 14.0, 5.0, .14), 'hel': (-21.5, 16.0, 9.2, 6.6, .12), 'alfheim': (19.0, 17.8, 10.4, 5.9, .08),
    'jotunheim': (24.0, 0.4, 9.2, 12.6, .15), 'muspelheim': (4.0, -21.0, 18.5, 5.0, .07), 'svartalfheim': (-22.0, -13.6, 10.4, 7.4, .13), 'vanaheim': (-24.6, 2.4, 8.6, 8.4, .08),
}
WILD = {'midgard': .30, 'asgard': 0, 'tree': 0, 'niflheim': .34, 'hel': .34, 'alfheim': .15, 'jotunheim': .62, 'muspelheim': .05, 'svartalfheim': .55, 'vanaheim': .18}   # 산줄기 밖의 들쭉날쭉함
RIDGES = [  # 점들, 세기, 폭(도)
    ([(-7.0, -.9), (-6.2, -4.2), (-4.6, -7.6), (-1.8, -9.8)], .84, 1.35), ([(1.6, -9.2), (4.8, -8.9), (7.6, -6.8)], .55, 1.0), ([(-3.0, -2.0), (-.2, -4.4)], .36, .8), ([(3.6, -1.2), (6.8, -2.4)], .34, .7),
    ([(20.5, 10.5), (22.2, 6.0), (24.8, 1.0), (24.0, -5.0), (21.8, -9.8)], 1.06, 2.2), ([(30.0, 8.0), (29.6, 1.0), (28.0, -6.5)], .86, 1.5), ([(17.2, 4.2), (20.8, 1.0)], .66, 1.1), ([(27.0, -9.0), (19.4, -13.4)], .74, 1.2),
    ([(-29.6, -9.0), (-24.4, -11.2), (-19.6, -14.4), (-15.2, -17.0)], 1.04, 1.75), ([(-27.6, -17.6), (-22.0, -16.2), (-18.4, -10.2)], .84, 1.25), ([(-26.0, -6.6), (-17.8, -7.4)], .55, 1.0),
    ([(-13.4, 23.0), (-14.4, 18.0), (-14.0, 12.8)], .98, 1.15), ([(-29.2, 19.4), (-27.6, 14.8), (-23.4, 11.2)], .62, 1.1), ([(-25.0, 21.4), (-18.4, 21.2)], .55, 1.0), ([(-30.0, 9.8), (-17.4, 9.6)], .66, 1.0),
    ([(-11.0, 20.8), (-4.0, 22.8), (3.0, 22.2), (8.6, 20.0)], .92, 1.35), ([(10.2, 23.0), (11.4, 19.0), (11.0, 14.6)], .80, 1.1), ([(-30.0, 7.0), (-28.0, 3.4), (-28.4, -2.4)], .56, 1.3), ([(-22.0, -.5), (-19.0, -3.5)], .30, .9),
    ([(21.0, 21.2), (25.0, 18.0), (24.4, 15.2)], .46, 1.1), ([(16.6, 12.6), (22.6, 12.0), (29.4, 12.8)], .78, 1.1), ([(-12.4, -20.4), (-12.8, -16.8)], .5, .8),
]
VOLCANO = [(-5.6, -20.2, .94, 1.5), (5.4, -19.7, 1.0, 1.75), (14.4, -20.6, .86, 1.35), (0.2, -22.8, .56, .95), (9.8, -23.0, .52, .9), (-10.4, -21.6, .52, .9), (19.2, -19.8, .46, .8)]
RING = (0.0, 0.8, 13.0, 13.6)         # 요르문간드가 눕는 바다: 가운데와 반지름. 땅이 들어오지 않게 비운다


@njit(cache=True)
def _h(ix, iy, s):
    n = (ix * 374761393 + iy * 668265263 + s * 974634777) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return n ^ (n >> 16)


@njit(parallel=True, cache=True)
def perlin(X, Y, s):
    o = np.empty(X.shape, np.float32)
    for j in prange(X.shape[0]):
        for i in range(X.shape[1]):
            x, y = X[j, i], Y[j, i]
            x0, y0 = math.floor(x), math.floor(y)
            fx, fy = x - x0, y - y0
            u, v = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)
            g = 0.0
            for b in range(2):
                for a in range(2):
                    q = _h(int(x0) + a, int(y0) + b, s) * 1.4629180792671596e-09
                    g += (math.cos(q) * (fx - a) + math.sin(q) * (fy - b)) * (u if a else 1 - u) * (v if b else 1 - v)
            o[j, i] = g * 1.45
    return o


def fbm(X, Y, f, n, s, gain=.5, ridge=False):
    o = np.zeros(X.shape, np.float32)
    a, t, prev = 1.0, 0.0, 1.0
    for k in range(n):
        p = perlin(X * f + k * 17.3, Y * f - k * 9.1, s + k)
        if ridge:
            p = (1 - np.abs(p) * 1.5).clip(0, 1) ** 2
            o += a * p * prev
            prev = p.clip(0, 1)
        else:
            o += a * p
        t += a
        a *= gain
        f *= 2.03
    return o / t


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def grid(w, h):
    x = BOX[0] + (np.arange(w, dtype=np.float32) + .5) * (BOX[2] - BOX[0]) / w
    y = BOX[3] - (np.arange(h, dtype=np.float32) + .5) * (BOX[3] - BOX[1]) / h
    return np.meshgrid(x, y)


def shape(X, Y):
    """세계마다의 모양값 f(1 가운데, 0 해안, 음수 바다)와 몫. 해안은 굵은 굽이와 잔 굽이를 함께 흔든다"""
    dx = fbm(X, Y, .115, 7, 11, .60) * 7.2
    dy = fbm(X, Y, .115, 7, 57, .60) * 6.0
    fine = fbm(X, Y, .9, 5, 91, .58)
    F = {}
    for k, (cx, cy, rx, ry, _) in WORLDS.items():
        s = .22 if k == 'tree' else .46 if k == 'asgard' else .86 if k == 'midgard' else 1.0
        r = np.hypot((X + dx * s - cx) / rx, (Y + dy * s - cy) / ry)
        F[k] = 1 - r + fine * (.06 if k == 'tree' else .13)
    # 피오르: 미드가르드 서쪽과 니플헤임 남쪽, 요툰헤임 서쪽의 해안에 좁고 깊은 만
    cut = ss(.72, .90, fbm(X, Y * .55, .55, 3, 133, .5, True))
    F['midgard'] -= cut * ss(-2.5, -6.5, X) * .30
    F['niflheim'] -= cut * ss(17.5, 15.0, Y) * .30
    F['jotunheim'] -= cut * ss(20.0, 15.5, X) * .24
    gulf = ss(.10, .42, fbm(X, Y, .15, 4, 163, .55)) * .55          # 큰 만과 내해
    for k in F:
        if k not in ('midgard', 'asgard', 'tree', 'muspelheim'):
            F[k] = F[k] - gulf
    gap = np.abs(np.hypot((X + dx * .22 - RING[0]) / RING[2], (Y + dy * .22 - RING[1]) / RING[3]) - 1) * 13.3 + fine * 1.1
    keep = ss(.85, 2.1, gap) * ss(.3, 2.2, np.minimum(SX / 2 - np.abs(X), SY / 2 - np.abs(Y)) + fine * 2.4 + dx * .55 - .2)
    for k in F:
        F[k] = np.minimum(F[k], keep * 1.3 - .30)
    f = np.maximum.reduce(list(F.values()))
    # 앞바다의 섬: 대륙붕 위에만
    isle = fbm(X, Y, .62, 4, 201, .5)
    f = np.where(f > -.34, np.maximum(f, (isle - .44) * .9 - .12 * ss(-.05, -.34, f)), f)
    f = np.where(keep < .6, np.minimum(f, -.05), f)
    K = list(WORLDS)
    d = np.stack([np.hypot((X - WORLDS[k][0]) / WORLDS[k][2], (Y - WORLDS[k][1]) / WORLDS[k][3]) for k in K])
    w = np.exp(-d * 7.0)
    w /= w.sum(0)
    return f.astype(np.float32), {k: w[i].astype(np.float32) for i, k in enumerate(K)}


def seg(X, Y, pts):
    """꺾은선까지의 거리와, 선 위의 위치(0~1)"""
    best = np.full(X.shape, 1e9, np.float32)
    along = np.zeros(X.shape, np.float32)
    n = len(pts) - 1
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]
        ux, uy = bx - ax, by - ay
        t = np.clip(((X - ax) * ux + (Y - ay) * uy) / (ux * ux + uy * uy), 0, 1)
        d = np.hypot(X - ax - ux * t, Y - ay - uy * t)
        m = d < best
        best = np.where(m, d, best)
        along = np.where(m, (i + t) / n, along)
    return best, along


@njit(cache=True)
def flood(z, land):
    """우선순위 채움: 물이 어디서나 바다로 빠지게 차례와 받는 칸을 정한다"""
    h, w = z.shape
    n = h * w
    rec = np.full(n, -1, np.int64)
    order = np.empty(n, np.int64)
    done = np.zeros(n, np.bool_)
    hk = np.empty(n * 2, np.float64)
    hv = np.empty(n * 2, np.int64)
    m = 0
    lev = z.ravel().astype(np.float64)
    L = land.ravel()

    def up(i):
        while i > 0:
            p = (i - 1) >> 1
            if hk[p] <= hk[i]:
                break
            hk[p], hk[i] = hk[i], hk[p]
            hv[p], hv[i] = hv[i], hv[p]
            i = p
    for i in range(n):
        if not L[i]:
            done[i] = True
            y, x = divmod(i, w)
            near = False
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    a, b = y + dy, x + dx
                    if 0 <= a < h and 0 <= b < w and L[a * w + b]:
                        near = True
            if near:
                hk[m] = -1.0
                hv[m] = i
                m += 1
                up(m - 1)
    c = 0
    while m:
        k, i = hk[0], hv[0]
        m -= 1
        hk[0], hv[0] = hk[m], hv[m]
        p = 0
        while True:
            q = 2 * p + 1
            if q >= m:
                break
            if q + 1 < m and hk[q + 1] < hk[q]:
                q += 1
            if hk[p] <= hk[q]:
                break
            hk[p], hk[q] = hk[q], hk[p]
            hv[p], hv[q] = hv[q], hv[p]
            p = q
        if L[i]:
            order[c] = i
            c += 1
        y, x = divmod(i, w)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a, b = y + dy, x + dx
                if 0 <= a < h and 0 <= b < w:
                    j = a * w + b
                    if not done[j]:
                        done[j] = True
                        rec[j] = i
                        if lev[j] <= k:
                            lev[j] = k + 1e-7
                        hk[m] = lev[j]
                        hv[m] = j
                        m += 1
                        up(m - 1)
    return order[:c], rec, lev


@njit(cache=True)
def steepest(z, land, rec, lev):
    """채운 높이에서 가장 가파른 이웃으로 받는 칸을 바꾼다(물길이 곧은 줄로 늘어서지 않게)"""
    h, w = z.shape
    L = land.ravel()
    for i in range(h * w):
        if not L[i]:
            continue
        y, x = divmod(i, w)
        b, g = rec[i], 0.0
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                p, q = y + dy, x + dx
                if (dy or dx) and 0 <= p < h and 0 <= q < w:
                    j = p * w + q
                    v = lev[j] if L[j] else -1e-3
                    s = (lev[i] - v) / math.sqrt(dx * dx + dy * dy)
                    if s > g:
                        g, b = s, j
        rec[i] = b
    return rec


@njit(cache=True)
def carve(z, up, order, rec, rain, dt, K, m, cell):
    """받는 칸부터 차례로 푸는 하천 침식(Braun·Willett 방식)"""
    f, w = z.ravel(), z.shape[1]
    A = rain.ravel().copy()
    for c in range(len(order) - 1, -1, -1):
        i = order[c]
        if rec[i] >= 0:
            A[rec[i]] += A[i]
    for c in range(len(order)):
        i = order[c]
        r = rec[i]
        d = abs(i // w - r // w) + abs(i % w - r % w)
        d = cell * (1.41421356 if d == 2 else 1.0)
        e = K * dt * A[i] ** m / d
        f[i] = (f[i] + dt * up.ravel()[i] + e * max(f[r], 0.0)) / (1 + e)
    return A


def relief():
    X, Y = grid(W0, H0)
    f, w = shape(X, Y)
    land = f > 0
    U = sum(w[k] * WORLDS[k][4] for k in WORLDS)
    wx, wy = X + fbm(X, Y, .45, 4, 301) * .9, Y + fbm(X, Y, .45, 4, 333) * .9
    brk = .72 + .5 * fbm(X, Y, .5, 4, 377, .5, True)
    for pts, amp, wid in RIDGES:
        d, a = seg(wx, wy, pts)
        U = U + amp * np.exp(-(d / wid) ** 2) * brk * (.55 + .45 * np.sin(np.pi * np.clip(a, .06, .94)))
    U = U + sum(w[k] * WILD[k] for k in WORLDS) * fbm(X + fbm(X, Y, .2, 4, 361) * 7, Y + fbm(X, Y, .2, 4, 367) * 7, .27, 5, 355, .55, True) ** 1.3 * 1.5
    U = U * ss(0, .10, f) + .02
    z = (ss(0, .5, f) * .05 + fbm(X, Y, 1.1, 5, 401) * .02 + .02).astype(np.float64)
    z[~land] = -.01
    rng = np.random.default_rng(5)
    rain = (.7 + .6 * rng.random(z.shape)) / 1000
    cell = SX / W0
    for it in range(70):
        order, rec, lev = flood(z, land)
        rec = steepest(z, land, rec, lev)
        A = carve(z, U * 1.0, order, rec, rain, .09, .62, .46, cell)
        # 비탈의 흙이 흘러내림
        z = np.where(land, z + .045 * (ND.gaussian_filter(z, .8) - z), -.01)
        if it % 10 == 0:
            print('침식', it, round(float(z.max()), 3), flush=True)
    # 들판에 남은 여덟 방향의 줄무늬를 고른다
    flat = ss(.55, .12, np.hypot(*np.gradient(ND.gaussian_filter(z, 2))) / cell / z.max() * 3)
    z = np.where(land, z * (1 - flat) + ND.gaussian_filter(z, 2.6) * flat, -.01)
    order, rec, lev = flood(z, land)
    rec = steepest(z, land, rec, lev)
    A = carve(z, U * 0, order, rec, rain, 1e-9, .6, .46, cell).reshape(z.shape) * 1000
    return X, Y, f, z, A, rec, order, land


def encode(rings, sc):
    AB = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
    def num(v):
        v = (v << 1) ^ (v >> 63)
        s = ''
        while True:
            d = v & 31
            v >>= 5
            s += AB[d | (32 if v else 0)]
            if not v:
                return s
    out = []
    for r in rings:
        q = np.round(np.asarray(r) / sc).astype(np.int64)
        q = q[np.r_[True, (np.diff(q, axis=0) != 0).any(1)]]
        if len(q) < 4:
            continue
        p, s = (0, 0), ''
        for x, y in q.tolist():
            s += num(x - p[0]) + num(y - p[1])
            p = (x, y)
        out.append(s)
    return ';'.join(out)


def thin(p, tol):
    """Douglas–Peucker"""
    p = np.asarray(p)
    keep = np.zeros(len(p), bool)
    keep[[0, -1]] = True
    st = [(0, len(p) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2:
            continue
        d = p[b] - p[a]
        n = math.hypot(*d)
        q = p[a + 1:b] - p[a]
        e = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / n if n > 1e-9 else np.hypot(q[:, 0], q[:, 1])
        i = int(e.argmax())
        if e[i] > tol:
            keep[a + 1 + i] = True
            st += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def smooth(p, n=2):
    p = np.asarray(p, float)
    for _ in range(n):
        q = np.empty((2 * len(p), 2))
        q[0], q[-1] = p[0], p[-1]
        q[1:-1:2] = p[:-1] * .75 + p[1:] * .25
        q[2:-1:2] = p[:-1] * .25 + p[1:] * .75
        p = q
    return p


def save(name, a, **k):
    im = Image.fromarray(a)
    im.save(os.path.join(OUT, name), 'WEBP', method=6, **k)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB', flush=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    cache = '/tmp/norse_relief.npz'
    if os.path.exists(cache) and '--fresh' not in sys.argv:
        q = np.load(cache)
        X0, Y0, f0, z0, A, rec, order, land0 = (q[k] for k in ('X', 'Y', 'f', 'z', 'A', 'rec', 'order', 'land'))
    else:
        X0, Y0, f0, z0, A, rec, order, land0 = relief()
        np.savez(cache, X=X0, Y=Y0, f=f0, z=z0, A=A, rec=rec, order=order, land=land0)
    X, Y = grid(W1, H1)
    f, w = shape(X, Y)
    up = lambda a, o=3: ND.map_coordinates(a, [(np.arange(H1) + .5) * H0 / H1 - .5, (np.arange(W1) + .5) * W0 / W1 - .5] if False else np.meshgrid((np.arange(H1) + .5) * H0 / H1 - .5, (np.arange(W1) + .5) * W0 / W1 - .5, indexing='ij'), order=o, mode='nearest').astype(np.float32)
    h = up((z0 / np.percentile(z0[land0], 99.9)).clip(0, 1.15) ** .74)
    sl = np.hypot(*np.gradient(ND.gaussian_filter(h, 3))) * W1 / SX
    # 큰 그림에만 드는 잔 능선: 비탈에서 세고 들판에서 약하다
    rough = ss(.05, .9, sl)
    fine = fbm(X, Y, 3.2, 5, 511, .55, True) - .42
    h = h + fine * (.055 * rough + .006) * ss(0, .08, f)
    # 아스가르드: 절벽 위의 고원
    pl = ss(.03, .17, f) * ss(.45, .62, w['asgard'])
    h = h * (1 - .7 * pl) + pl * (.50 + .035 * fbm(X, Y, .7, 4, 601) + .16 * np.exp(-(((X - .6) / 1.6) ** 2 + ((Y - 9.0) / 1.0) ** 2)))
    # 무스펠헤임: 화산
    hot = np.zeros_like(h)
    for cx, cy, a, r in VOLCANO:
        d = np.hypot(X - cx, Y - cy) * (1 + .16 * fbm(X, Y, 1.0, 4, int(700 + cx * 10)))
        gul = .5 + .5 * fbm(np.cos(np.arctan2(Y - cy, X - cx)) * 4 + cx, np.sin(np.arctan2(Y - cy, X - cx)) * 4 + d * .5, 1.7, 3, 733, .5, True)
        c = a * np.clip(1 - d / r, 0, 1) ** 1.25 * (.86 + .16 * gul)
        rim = r * .10
        c = np.where(d < rim, c.max() * .0 + a * (1 - rim / r) ** 1.25 * (.66 + .30 * (d / rim) ** 2), c)
        hot = np.maximum(hot, ss(rim * 1.05, rim * .6, d))
        h = np.maximum(h, c * ss(-.02, .06, f))
    # 니플헤임: 골짜기를 메운 빙상 위로 봉우리만 솟는다
    ice = ss(.42, .60, w['niflheim']) * ss(.02, .30, f)
    dome = .20 * ss(0, .55, f) + .30 * ss(.1, .9, f)
    h = np.where(ice > 0, h * (1 - ice) + ice * np.maximum(ND.gaussian_filter(h, 9) * .35 + dome, h * .98), h)
    h = np.where(f > 0, np.maximum(h, .0025), 0).astype(np.float32)
    # 헬: 걀라르강의 깊은 골
    gj, _ = seg(X + fbm(X, Y, .9, 3, 811) * .4, Y + fbm(X, Y, .9, 3, 822) * .4, [(-14.4, 15.4), (-17.6, 14.3), (-20.4, 14.6), (-23.6, 13.9), (-32.0, 14.6)])
    dell = np.exp(-(gj / .42) ** 2) * ss(.3, .5, w['hel'])
    h *= 1 - .86 * dell
    h = np.where(f > 0, np.maximum(h, .0025), 0)
    h = np.clip(h, 0, 1)

    # ── 해안선 ──
    cg = contourpy.contour_generator(X[0], Y[:, 0], ND.gaussian_filter(f, .8), name='serial', line_type=contourpy.LineType.Separate)
    rings = []
    for c in cg.lines(0.0):
        if len(c) < 24 or not np.allclose(c[0], c[-1]):
            continue
        a = abs(np.sum(c[:-1, 0] * c[1:, 1] - c[1:, 0] * c[:-1, 1])) / 2
        if a > .006:
            m = len(c) // 2
            rings.append(np.vstack([thin(c[:m + 1], .006)[:-1], thin(c[m:], .006)[:-1]]))
    rings.sort(key=len, reverse=True)
    print('해안선', len(rings), '고리', sum(map(len, rings)), '점', flush=True)
    # ── 강: 모인 물이 많은 물길만. 얼음과 불의 땅은 따로 ──
    n = W0 * H0
    w0 = {k: ND.zoom(v, (H0 / H1, W0 / W1), order=1)[:H0, :W0] for k, v in w.items()}
    cold, fire = w0['niflheim'] > .5, w0['muspelheim'] > .5
    big, fl = (A > np.where(fire, 900, 260)) & land0, A.ravel()
    child = np.zeros(n, bool)
    idx = np.flatnonzero(big.ravel())
    child[rec[idx][rec[idx] >= 0]] = True
    used, rivers = np.zeros(n, bool), []
    for s in sorted([i for i in idx if not child[i]], key=lambda i: -fl[i]):
        p, i = [], s
        while i >= 0:
            p.append((X0.ravel()[i], Y0.ravel()[i]))
            if used[i] or not land0.ravel()[i]:
                break
            used[i] = True
            i = rec[i]
        if len(p) > 12:
            m = (H0 * (BOX[3] - p[len(p) // 2][1]) / SY, W0 * (p[len(p) // 2][0] - BOX[0]) / SX)
            kind = 'ice' if cold[int(m[0]), int(m[1])] else 'lava' if fire[int(m[0]), int(m[1])] else 'water'
            rivers.append((kind, smooth(thin(ND.uniform_filter1d(np.asarray(p), 3, axis=0, mode='nearest'), .02), 2)))
    line = {}
    for k, p in rivers:
        if k == 'water':
            line['r%d' % len(line)] = [[round(float(a), 3), round(float(b), 3)] for a, b in thin(p, .008)]
    gy = [(-14.6, 15.3), (-16.2, 14.9), (-17.6, 14.3), (-19.0, 14.25), (-20.4, 14.6), (-22.0, 14.35), (-23.6, 13.9), (-25.6, 14.3), (-27.6, 14.1), (-29.6, 14.5), (-31.6, 14.4)]
    line['gjallar'] = [[round(float(a), 3), round(float(b), 3)] for a, b in smooth(gy, 3)]
    print('강', len(line), flush=True)

    # ── 용암·얼음·바다 깊이 ──
    lava = np.zeros((H1, W1), np.float32)
    from PIL import ImageDraw
    im = Image.new('L', (W1, H1), 0)
    dr = ImageDraw.Draw(im)
    for k, p in rivers:
        if k == 'lava':
            q = [((a - BOX[0]) * W1 / SX, (BOX[3] - b) * H1 / SY) for a, b in p]
            for i in range(len(q) - 1):
                dr.line([q[i], q[i + 1]], fill=255, width=3 + int(7 * (i / len(q)) ** .7))
    lava = ND.gaussian_filter(np.asarray(im, np.float32) / 255, 1.6)
    fl_ = ss(.35, .7, w['muspelheim'])
    crack = ss(.80, .93, fbm(X, Y, 1.5, 4, 901, .55, True)) * ss(.34, .05, h)
    lake = ss(.24, .40, fbm(X, Y, .75, 4, 955)) * ss(.16, .05, h) * ss(.05, .16, f)
    lava = np.clip(np.maximum.reduce([lava * 1.15, crack * .72, lake, hot]) * np.maximum(fl_, hot) * (f > .004), 0, 1)
    snowline = .72 - .30 * ss(12, 20, Y) * ss(12, 4, X) + .10 * ss(-10, -16, Y) + .6 * ss(.4, .7, w['alfheim']) + .6 * ss(.4, .7, w['vanaheim']) + .18 * fbm(X, Y, 1.4, 4, 977)
    steep = np.hypot(*np.gradient(ND.gaussian_filter(h, 1.2))) * W1 / SX
    snow = .92 * ss(-.06, .17, h - snowline) * (1 - .72 * ss(1.1, 2.6, steep)) * (1 - ss(.3, .6, w['muspelheim'])) * (1 - .55 * ss(.4, .6, w['asgard']))
    snow = np.maximum(snow, ice * (1 - .62 * ss(1.0, 2.2, steep)))
    sea = f <= 0
    dist = ND.distance_transform_edt(sea) * SX / W1
    depth = np.clip(np.sqrt(dist / 3.4), 0, 1) * (1 - .12 * fbm(X, Y, .5, 4, 990))

    # ── 색 ──
    c = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    PAL = {  # 낮은 들, 숲, 높은 풀밭, 바위
        'midgard': ('#6d7648', '#34482f', '#7d7a55', '#6b645a'), 'asgard': ('#8b8a52', '#4f6a36', '#a39a62', '#93836a'), 'tree': ('#55703f', '#2d4a2d', '#6f7d4c', '#625d4b'),
        'niflheim': ('#8397a2', '#51666e', '#9fb0b8', '#56636e'), 'hel': ('#45494a', '#2a3233', '#505356', '#3a3b43'), 'alfheim': ('#748a4b', '#3b5f35', '#93995f', '#7d7c68'),
        'jotunheim': ('#666a5d', '#32413a', '#74746a', '#5d5f65'), 'muspelheim': ('#4a3530', '#33241f', '#5c4036', '#43332f'), 'svartalfheim': ('#585443', '#2f3a2c', '#665c4e', '#544b48'), 'vanaheim': ('#7f8849', '#415a35', '#949059', '#7a7159')}
    dry = fbm(X, Y, .22, 4, 1401)
    moist = ND.gaussian_filter(up(np.log1p(A) / 8, 1), 10)
    wood = ss(-.10, .22, fbm(X, Y, .55, 5, 1101, .55) + moist * .35 - .16) * ss(.50, .30, h) * ss(2.6, 1.3, steep) * ss(.01, .05, f)
    wood *= 1 - .9 * ss(.3, .6, w['muspelheim'])
    wood = np.clip(wood * (1 - ice) + .55 * ss(.4, .6, w['alfheim']) * ss(.45, .3, h) * ss(.02, .08, f), 0, 1)
    wood = np.maximum(wood, np.exp(-(((X - 19.6) / 2.2) ** 2 + ((Y + 6.4) / 1.8) ** 2) * 1.2) * ss(.66, .42, h) * (f > .02))      # 철의 숲
    grove = ss(.10, .26, fbm(X, Y, 1.05, 4, 1501)) * pl * ss(.9, .4, steep)            # 아스가르드의 숲과 풀밭
    wood = np.maximum(wood, grove)
    rgb = np.zeros((H1, W1, 3), np.float32)
    hi, rock = ss(.18, .48, h), ss(.95, 2.5, steep)
    t1 = fbm(X, Y, 2.2, 5, 1201)[..., None]
    for k in WORLDS:
        a, b, g, r = map(c, PAL[k])
        q = a * (1 - hi[..., None]) + g * hi[..., None]
        q = q * (1 - wood[..., None] * .86) + b * wood[..., None] * .86
        q = q * (1 - rock[..., None] * .82) + r * rock[..., None] * .82
        rgb += q * w[k][..., None]
    rgb *= 1 + t1 * .22
    rgb = rgb * (1 + dry[..., None] * np.array([.26, .10, -.10]))
    wet = ss(.34, .62, moist)[..., None] * (1 - rock[..., None]) * (1 - snow[..., None]) * .22
    rgb = rgb * (1 - wet) + rgb * np.array([.70, .98, .66]) * wet
    shore = (ss(.030, .004, f) * ss(.25, .05, h))[..., None] * (1 - ss(.3, .6, w['muspelheim'] + w['niflheim']))[..., None] * .6
    rgb = rgb * (1 - shore) + c('#b9a77b') * shore
    sn = c('#e9eff2') * (1 - .22 * ss(.5, 1.6, steep)[..., None]) + np.array([-16, -6, 4]) * ss(-.1, .4, fbm(X, Y, 1.7, 4, 1301))[..., None]
    rgb = rgb * (1 - snow[..., None]) + sn * snow[..., None]
    char = (ND.gaussian_filter(lava, 5) * 1.5).clip(0, 1)[..., None]
    rgb = rgb * (1 - char * .5) + c('#1c1214') * char * .5
    near = ND.distance_transform_edt(sea, return_distances=False, return_indices=True)
    rgb = np.where(sea[..., None], rgb[near[0], near[1]], rgb)         # 해안 밖으로 땅 색을 이어 해안에 테가 생기지 않게
    # ── 산맥 음영: 엔진과 같은 북서쪽 해, 세 가지 굵기 ──
    k = W1 / SX
    sh = np.zeros_like(h)
    for sg, wt, ex in ((1.0, .46, .62), (3.2, .34, .95), (9.0, .20, 1.5)):
        gy_, gx_ = np.gradient(ND.gaussian_filter(h, sg))
        nx, ny, nz = -gx_ * k * ex, gy_ * k * ex, np.ones_like(h)
        q = np.sqrt(nx * nx + ny * ny + 1)
        sh += wt * ((nx * -.52 + ny * .46 + nz * .72) / q / .72 - 1)
    ao = np.clip((h - ND.gaussian_filter(h, 14)) * 2.2, -.45, .35)
    rel = np.where(sea, 0, np.clip(sh * .86 + ao * .5, -1, 1))
    save('albedo.webp', rgb.clip(0, 255).astype(np.uint8), quality=84)
    Image.open(os.path.join(OUT, 'albedo.webp')).resize((2048, 1566), Image.LANCZOS).save(os.path.join(OUT, 'albedo-m.webp'), 'WEBP', quality=82, method=6)
    save('relief.webp', (rel * 120 + 128).clip(0, 255).astype(np.uint8), quality=86)
    fx = np.stack([lava, snow, np.where(sea, depth, wood)], -1)
    fx = np.stack([ND.zoom(ND.gaussian_filter(fx[..., i], .9), (.5, .5), order=1) for i in range(3)], -1)
    save('fx.webp', (fx * 255).clip(0, 255).astype(np.uint8), quality=90)
    # ── 엔진의 높이 그림: 지구 전체 4096×2048, 값 = √(높이/7000) ──
    WW, WH = 4096, 2048
    lo = (np.arange(WW) + .5) / WW * 360 - 180
    la = 90 - (np.arange(WH) + .5) / WH * 180
    lo_, la_ = np.meshgrid(lo[(lo > BOX[0]) & (lo < BOX[2])], la[(la > BOX[1]) & (la < BOX[3])])
    soft = ND.gaussian_filter(h, 2.2)
    v = ND.map_coordinates(soft, [(BOX[3] - la_) * H1 / SY - .5, (lo_ - BOX[0]) * W1 / SX - .5], order=1, mode='nearest')
    big_ = np.zeros((WH, WW), np.float32)
    big_[np.ix_((la > BOX[1]) & (la < BOX[3]), (lo > BOX[0]) & (lo < BOX[2]))] = v
    save('height.webp', (np.sqrt(big_.clip(0, 1)) * 255 + .5).astype(np.uint8), lossless=True)
    # ── 나무를 세울 자리 ──
    rng = np.random.default_rng(23)
    px, py = rng.random(90000) * W1, rng.random(90000) * H1
    i, j = px.astype(int), py.astype(int)
    ok = (wood[j, i] > .5) & ((h[j, i] < .42) | (grove[j, i] > .6)) & (steep[j, i] < 2.0) & (snow[j, i] < .3) & (lava[j, i] < .05) & (f[j, i] > .02)
    T = []
    for a in np.flatnonzero(ok):
        k = max(w, key=lambda q: w[q][j[a], i[a]])
        if k in ('niflheim', 'muspelheim'):
            continue
        T.append((BOX[0] + px[a] * SX / W1, BOX[3] - py[a] * SY / H1, {'alfheim': 1, 'hel': 2, 'svartalfheim': 3, 'jotunheim': 3}.get(k, 0), rng.random()))
    T = T[:12000]
    t = np.array(T)
    np.column_stack([(t[:, 0] - BOX[0]) / SX * 65535, (t[:, 1] - BOX[1]) / SY * 65535, t[:, 2] * 16384 + t[:, 3] * 16383]).astype('<u2').tofile(os.path.join(OUT, 'trees.bin'))
    print('나무', len(T))
    # ── 요르문간드가 눕는 길: 안팎의 땅에서 가장 먼 자리를 이은 고리 ──
    th = np.linspace(0, 2 * math.pi, 241)[:-1]
    far, rr = ND.gaussian_filter(dist, 6), np.linspace(.86, 1.16, 61)
    px = lambda r, a: (np.clip(((RING[0] + np.cos(a) * RING[2] * r - BOX[0]) / SX * W1).astype(int), 0, W1 - 1), np.clip(((BOX[3] - RING[1] - np.sin(a) * RING[3] * r) / SY * H1).astype(int), 0, H1 - 1))
    best = np.array([rr[int(np.argmax([far[px(r, a)[1], px(r, a)[0]] - 2.2 * abs(r - 1) for r in rr]))] for a in th])
    best = ND.gaussian_filter1d(best, 4, mode='wrap')
    ring = [[round(float(RING[0] + math.cos(a) * RING[2] * r), 3), round(float(RING[1] + math.sin(a) * RING[3] * r), 3)] for a, r in zip(th, best)]
    print('뱀의 길에서 땅까지 가장 가까운 곳', round(float(min(dist[px(r, a)[1], px(r, a)[0]] for a, r in zip(th, best))), 2), '도')
    json.dump({'_': 'scripts/build_myth_norse_world.py 가 만든 파일', 'serpent': ring}, open(os.path.join(OUT, 'lines.json'), 'w'), separators=(',', ':'))
    Image.fromarray(np.full((4, 4), 128, np.uint8)).save(os.path.join(OUT, 'flat.webp'), 'WEBP', lossless=True)
    geo = {'_': 'scripts/build_myth_norse_world.py 가 만든 파일. 손으로 고치지 않는다', 'src': '가상의 땅(모식)', 'scale': .002, 'land': '|'.join(encode([r], .002) for r in rings), 'regions': {}, 'riverLines': line}
    json.dump(geo, open(os.path.join(OUT, 'geo.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('geo.json', os.path.getsize(os.path.join(OUT, 'geo.json')) // 1024, 'KB')
    # 눈으로 볼 미리 보기(저장소에는 넣지 않는다)
    sea_c = np.array([16, 34, 52]) + (1 - depth[..., None]) * np.array([22, 50, 52])
    pv = np.where(sea[..., None], sea_c, rgb * (1 + rel[..., None] * 1.25).clip(.2, 2)) * (1 - lava[..., None]) + np.array([255, 120, 30]) * lava[..., None]
    Image.fromarray(pv.clip(0, 255).astype(np.uint8)).resize((1600, 1280), Image.LANCZOS).save('/tmp/w/world.png')


if __name__ == '__main__':
    main()
