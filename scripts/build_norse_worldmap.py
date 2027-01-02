#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 · 아홉 세계 대륙 지도의 지형 만들기

  python3 scripts/build_norse_worldmap.py            assets/myth-norse/world/ 를 다시 만든다(약 2분)
  python3 scripts/build_norse_worldmap.py --preview DIR   확인용 그림도 함께

필요한 것: numpy, scipy, Pillow, numba (만들 때만. 화면은 만들어진 파일만 읽는다)

바깥 지도나 그림을 쓰지 않는다. 대륙의 자리는 assets/myth-norse/worldmap.json 의 lands 한 곳에서 읽고,
땅의 굴곡은 잡음 → 물 침식 → 강의 차례로 셈한다. 같은 자료이면 언제나 같은 땅이 나온다.

만드는 파일
  relief-4k.webp · relief-2k.webp  R,G = 땅의 기울기(동서, 남북) B = 골짜기 그늘
  ground.webp                      땅의 색(그늘 없음)
  mask.webp                        R = 해안까지의 거리(.5 = 해안선) G = 용암 B = 강과 호수
  height.bin                       uint16 높이 격자(화면의 입체 그물)
  trees.bin                        나무와 불씨의 자리 uint16 × 4 (x, y, 크기, 종류. 9 = 불씨)
"""
import json, os, sys
import numpy as np
from numba import njit
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC = os.path.join(ROOT, 'assets', 'myth-norse', 'worldmap.json')
OUT = os.path.join(ROOT, 'assets', 'myth-norse', 'world')
W, H = 2048, 1344                 # 셈하는 격자. 16 × 10.5 칸, 한 칸 128점
U = W / 16.0
GW, GH = 640, 420                 # 입체 그물
HMAX = 1.6                        # height.bin 의 65535 가 뜻하는 높이(칸)


@njit(cache=True)
def _perm(seed):
    s = seed
    p = np.arange(256)
    for i in range(255, 0, -1):
        s = (s * 48271) % 2147483647
        j = s % (i + 1)
        p[i], p[j] = p[j], p[i]
    return np.concatenate((p, p))


@njit(cache=True, fastmath=True)
def perlin(X, Y, seed):
    p = _perm(seed)
    o = np.empty(X.shape, np.float32)
    for a in range(X.shape[0]):
        for b in range(X.shape[1]):
            x, y = X[a, b], Y[a, b]
            xi, yi = int(np.floor(x)), int(np.floor(y))
            fx, fy = x - xi, y - yi
            u = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
            v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
            r = 0.0
            for cy in range(2):
                for cx in range(2):
                    h = p[p[(xi + cx) & 255] + ((yi + cy) & 255)]
                    ang = h * 0.0245436926
                    g = np.cos(ang) * (fx - cx) + np.sin(ang) * (fy - cy)
                    r += g * (u if cx else 1 - u) * (v if cy else 1 - v)
            o[a, b] = r * 1.5
    return o


def fbm(X, Y, f, n, seed, gain=.5):
    s, a, t = 0, 1.0, 0.0
    for i in range(n):
        s = s + a * perlin(X * f + i * 7.3, Y * f - i * 3.1, seed + i * 17)
        t += a
        a *= gain
        f *= 2.03
    return s / t


def ridged(X, Y, f, n, seed, gain=.52):
    """산줄기: 앞 겹의 능선 위에만 다음 겹의 능선을 얹는다"""
    s, a, t, w = 0, 1.0, 0.0, 1.0
    for i in range(n):
        v = 1 - np.abs(perlin(X * f + i * 5.7, Y * f + i * 9.2, seed + i * 31)) * 1.35
        v = np.clip(v, 0, 1) ** 2 * w
        s = s + a * v
        t += a
        w = np.clip(v * 1.9, 0, 1)
        a *= gain
        f *= 2.07
    return s / t


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


@njit(cache=True, fastmath=True)
def erode(h, hard, n, seed):
    """물방울 침식. h 는 점 단위 높이"""
    np.random.seed(seed)
    R, C = h.shape
    for _ in range(n):
        x, y = np.random.random() * (C - 3) + 1, np.random.random() * (R - 3) + 1
        if h[int(y), int(x)] <= 0:
            continue
        dx = dy = 0.0
        v, w, s = 1.0, 1.0, 0.0
        for _s in range(56):
            xi, yi = int(x), int(y)
            fx, fy = x - xi, y - yi
            a, b, c, d = h[yi, xi], h[yi, xi + 1], h[yi + 1, xi], h[yi + 1, xi + 1]
            gx = (b - a) * (1 - fy) + (d - c) * fy
            gy = (c - a) * (1 - fx) + (d - b) * fx
            z = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy
            dx = dx * .12 - gx * .88
            dy = dy * .12 - gy * .88
            l = (dx * dx + dy * dy) ** .5
            if l < 1e-6:
                break
            dx /= l
            dy /= l
            x += dx
            y += dy
            if x < 1 or y < 1 or x >= C - 2 or y >= R - 2:
                break
            xj, yj = int(x), int(y)
            gx2, gy2 = x - xj, y - yj
            z2 = h[yj, xj] * (1 - gx2) * (1 - gy2) + h[yj, xj + 1] * gx2 * (1 - gy2) + h[yj + 1, xj] * (1 - gx2) * gy2 + h[yj + 1, xj + 1] * gx2 * gy2
            dz = z2 - z
            cap = max(-dz, .01) * v * w * 5.0
            if dz > 0 or s > cap:
                q = min(dz, s) if dz > 0 else (s - cap) * .25
                s -= q
            else:
                q = -min((cap - s) * .30 * hard[yi, xi], -dz)
                s -= q
            h[yi, xi] += q * (1 - fx) * (1 - fy)
            h[yi, xi + 1] += q * fx * (1 - fy)
            h[yi + 1, xi] += q * (1 - fx) * fy
            h[yi + 1, xi + 1] += q * fx * fy
            v = max(.1, v * v - dz * .9) ** .5
            w *= .985
            if z2 <= 0:
                break
    return h


@njit(cache=True)
def drain(h, rain, jit):
    """바다에서부터 낮은 차례로 거슬러 올라가며(우선순위 채움) 물길을 정하고, 높은 데서부터 물을 모은다"""
    R, C = h.shape
    N = R * C
    to = np.full(N, -1, np.int64)
    done = np.zeros(N, np.uint8)
    hk = np.empty(N * 2, np.float32)
    hi = np.empty(N * 2, np.int64)
    n = 0
    order = np.empty(N, np.int64)
    m = 0
    for i in range(N):
        r, c = i // C, i % C
        if h[r, c] <= 0 or r == 0 or c == 0 or r == R - 1 or c == C - 1:
            done[i] = 1
            edge = False
            for a in range(-1, 2):
                for b in range(-1, 2):
                    rr, cc = r + a, c + b
                    if 0 <= rr < R and 0 <= cc < C and h[rr, cc] > 0:
                        edge = True
            if edge:
                hk[n] = h[r, c]
                hi[n] = i
                j = n
                n += 1
                while j > 0 and hk[(j - 1) >> 1] > hk[j]:
                    k = (j - 1) >> 1
                    hk[j], hk[k] = hk[k], hk[j]
                    hi[j], hi[k] = hi[k], hi[j]
                    j = k
    while n:
        z, i = hk[0], hi[0]
        n -= 1
        hk[0], hi[0] = hk[n], hi[n]
        j = 0
        while True:
            k = 2 * j + 1
            if k >= n:
                break
            if k + 1 < n and hk[k + 1] < hk[k]:
                k += 1
            if hk[j] <= hk[k]:
                break
            hk[j], hk[k] = hk[k], hk[j]
            hi[j], hi[k] = hi[k], hi[j]
            j = k
        order[m] = i
        m += 1
        r, c = i // C, i % C
        for a in range(-1, 2):
            for b in range(-1, 2):
                rr, cc = r + a, c + b
                if (a or b) and 0 <= rr < R and 0 <= cc < C:
                    q = rr * C + cc
                    if not done[q]:
                        done[q] = 1
                        to[q] = i
                        hk[n] = max(z + 2e-3 * (.2 + jit[rr, cc]) * (1.4 if a and b else 1.0), h[rr, cc])
                        hi[n] = q
                        j = n
                        n += 1
                        while j > 0 and hk[(j - 1) >> 1] > hk[j]:
                            k = (j - 1) >> 1
                            hk[j], hk[k] = hk[k], hk[j]
                            hi[j], hi[k] = hi[k], hi[j]
                            j = k
    acc = rain.copy().ravel()
    for k in range(m - 1, -1, -1):
        i = order[k]
        if to[i] >= 0:
            acc[to[i]] += acc[i]
    return acc.reshape(R, C), to


def stroke(acc, lo, k, cap):
    """물길의 굵기: 모인 물이 많을수록 넓다"""
    on = acc > lo
    w = np.where(on, np.minimum(k * np.log2(np.maximum(acc / lo, 1) + 1), cap), 0).astype(np.float32)
    o = np.zeros_like(w)
    for lv in np.linspace(.5, cap, 7):
        m = w >= lv
        if m.any():
            o = np.maximum(o, np.clip(lv + .6 - nd.distance_transform_edt(~m), 0, 1))
    return o


def build():
    J = json.load(open(SRC, encoding='utf-8'))
    L = J['lands']
    jj, ii = np.meshgrid(np.arange(W), np.arange(H))
    X, Y = ((jj + .5) / U).astype(np.float32), ((ii + .5) / U).astype(np.float32)
    wx = X + .34 * fbm(X, Y, .75, 4, 11) + .07 * fbm(X, Y, 3.6, 3, 12)
    wy = Y + .34 * fbm(X, Y, .75, 4, 23) + .07 * fbm(X, Y, 3.6, 3, 24)
    M = {}
    for k, o in L.items():
        a = np.radians(o.get('rot', 0))
        dx, dy = wx - o['at'][0], wy - o['at'][1]
        u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
        M[k] = 1 - np.sqrt((u / o['r'][0]) ** 2 + (v / o['r'][1]) ** 2) + o.get('rough', .2) * (1.15 * fbm(X, Y, .85, 3, 40 + len(k)) + .75 * fbm(X, Y, 2.4, 5, 60 + len(k)))
    # 요르문간드가 눕는 바닷길은 비운다
    S = J['serpent']
    rd = np.abs(np.sqrt(((X - S['at'][0]) / S['r'][0]) ** 2 + ((Y - S['at'][1]) / S['r'][1]) ** 2) - 1) * min(S['r'])
    rag = fbm(X, Y, 1.1, 5, 47)
    gap = np.maximum(1 - smooth(.17, .24, rd), 1 - smooth(.10, .58, rd - .8 * np.clip(rag + .10, -.1, 1)))
    isle = fbm(X, Y, 2.3, 5, 91) - .25
    near = np.log(np.sum(np.exp(np.stack([M[k] for k in M if k != 'asgard']) * 4.5), 0)) / 4.5   # 이웃한 땅은 지협으로 이어진다
    near = np.maximum(near - 1.6 * smooth(-.52, -.26, M['asgard']), M['asgard'])   # 아스가르드만 바다로 둘러싸인다: 땅과는 비프로스트로만 이어진다
    isle = np.where(near > -.55, isle, -1) * 1.1
    allm = np.maximum(near, isle) - gap * 1.4
    edge = np.minimum(np.minimum(X, 16 - X), np.minimum(Y, 10.5 - Y))
    allm -= (1 - smooth(.08, .75, edge + .9 * np.clip(rag, -.25, .6))) * 1.3 + (edge < .06) * 9
    land = allm > 0
    # 점 몇 개짜리 섬과 웅덩이는 지운다
    lb, n = nd.label(land)
    sz = nd.sum(land, lb, range(n + 1))
    land &= sz[lb] > 90
    lb, n = nd.label(~land)
    sz = nd.sum(~land, lb, range(n + 1))
    land |= (sz[lb] < 1500) & (lb > 0)
    din = nd.distance_transform_edt(land) / U
    dout = nd.distance_transform_edt(~land) / U
    # 세계마다의 몫
    K = list(L)
    st = np.stack([M[k] for k in K]) * 9
    st = np.exp(st - st.max(0))
    st /= st.sum(0)
    Q = {k: st[i].astype(np.float32) for i, k in enumerate(K)}
    shore = smooth(0, .34, din)
    F = fbm(X, Y, 1.7, 6, 61)
    R1 = ridged(wx, wy, .95, 6, 71)
    R2 = ridged(wx, wy, 1.7, 6, 83)
    P = {}
    spine = np.exp(-((wy - 4.05 - .22 * np.sin(wx * 1.3)) / .42) ** 2) * smooth(5.2, 6.1, wx) * (1 - smooth(9.9, 10.9, wx))
    spine = np.maximum(spine, .8 * np.exp(-(((wx - 6.1) / .5) ** 2 + ((wy - 5.4) / .75) ** 2)))
    P['midgard'] = .050 + .055 * (F + .35) + .47 * R1 * spine + .05 * R2
    P['niflheim'] = .11 + .20 * smooth(0, .75, din) + .30 * R1 * smooth(.1, .5, din) * (1 - .75 * smooth(.45, .95, din)) + .03 * F
    P['hel'] = .05 + .36 * R2 * (1 - smooth(.30, .72, din)) * smooth(.04, .2, din) + .05 * R2
    P['jotunheim'] = .07 + .74 * R1 ** 1.25 + .10 * R2
    P['alfheim'] = .050 + .10 * (F + .4) + .09 * R2
    P['vanaheim'] = .042 + .07 * (F + .4) + .05 * R2
    P['svartalfheim'] = .08 + .46 * R2 ** 1.1 + .16 * R1
    P['muspelheim'] = .05 + .20 * R2 + .06 * F
    for cx, cy, r, z in J['volcanoes']:
        d = np.hypot(X - cx, Y - cy) * (1 + .14 * F) + .05 * fbm(X, Y, 5, 3, 5)
        cone = z * np.exp(-d / r * 1.9) * (1 + .10 * R2)
        rim = z * np.exp(-.17 * 1.9)
        P['muspelheim'] = np.maximum(P['muspelheim'], np.where(d < r * .17, rim * (.62 + .38 * (d / (r * .17)) ** 2), cone) + .04)
    # 아스가르드: 둘레가 절벽인 높은 대지
    mesa = smooth(.16, .34, din + .05 * fbm(X, Y, 4, 4, 77)) * .48 + smooth(.34, .52, din + .07 * F) * .24
    P['asgard'] = .03 + mesa + .05 * F * (mesa > .3) + .05 * R2 * smooth(.05, .2, din)
    h = sum(Q[k] * P[k] for k in K) * shore
    for cx, cy, r in J['flats']:                     # 세계수와 성채가 앉는 평평한 자리
        d = np.hypot(X - cx, Y - cy)
        w = 1 - smooth(r * .55, r, d)
        ring = h[(d < r) & land]
        h = h * (1 - w) + (np.median(ring) if ring.size else .05) * w
    h = np.where(land, np.maximum(h, .004), 0).astype(np.float64)
    hard = np.ones_like(h) * .8
    hard *= 1 - .75 * Q['asgard']
    hard *= 1 - .45 * Q['niflheim']
    h = erode(h * U, hard, 1500000, 5) / U
    h = np.where(land, np.maximum(nd.gaussian_filter(h, .7), .003), 0)
    rain = np.where(land, 1.0, 0) * (1 + .6 * Q['midgard'] + .8 * Q['niflheim'])
    jit = np.abs(fbm(X, Y, 9, 3, 211)) * 2.4
    acc, _ = drain(((h + .010 * fbm(X, Y, 5, 4, 212) * land) * U).astype(np.float32), rain, jit)
    acc = np.where(land, acc, 0)
    mx, my = 3.4 * fbm(X, Y, 6.5, 3, 221), 3.4 * fbm(X, Y, 6.5, 3, 222)
    def bend(a): return nd.map_coordinates(a, [ii + my * 1.6, jj + mx * 1.6], order=1, mode='nearest')   # 곧은 물길을 굽이지게
    fire = Q['muspelheim']
    river = bend(stroke(np.where(fire < .4, acc, 0), 3000, .46, 2.6))
    # 흐베르겔미르: 니플헤임 가운데의 샘
    for cx, cy, r in J['lakes']:
        d = np.hypot(X - cx, Y - cy) + .05 * fbm(X, Y, 5, 3, 9)
        lake = 1 - smooth(r - .016, r + .016, d)
        river = np.maximum(river, lake)
        h = h * (1 - lake) + np.minimum(h, np.median(h[d < r])) * lake
    # 헬로 가는 길목의 굘 강: 자리를 정해 두고 긋는다
    for ln in J.get('rivers', []):
        d = np.full((H, W), 9.0, np.float32)
        px, py = X + .10 * fbm(X, Y, 2.6, 4, 15), Y + .10 * fbm(X, Y, 2.6, 4, 16)
        for (x0, y0), (x1, y1) in zip(ln, ln[1:]):
            t = np.clip(((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
            d = np.minimum(d, np.hypot(px - x0 - t * (x1 - x0), py - y0 - t * (y1 - y0)))
        river = np.maximum(river, 1 - smooth(.014, .030, d))
        h = np.where(land, np.minimum(h, .035 + .9 * np.maximum(d - .03, 0) ** 1.15), h)   # 강이 산을 타넘지 않게 골짜기를 판다
    river = np.where(land, river, 0)
    h = np.maximum(h - .010 * nd.gaussian_filter(river.astype(np.float64), 1.2), np.where(land, .002, 0))
    # 용암: 분화구에서 흘러내리는 물길과 갈라진 틈
    lava = bend(stroke(np.where(fire > .5, acc, 0), 620, .60, 3.6))
    for cx, cy, r, z in J['volcanoes']:
        d = np.hypot(X - cx, Y - cy) + .02 * fbm(X, Y, 9, 2, 3)
        lava = np.maximum(lava, 1 - smooth(r * .11, r * .16, d))
    crack = 1 - np.abs(perlin(wx * 5.2, wy * 5.2, 301))
    crack2 = 1 - np.abs(perlin(wx * 11.3, wy * 11.3, 302))
    lava = np.maximum(lava, smooth(.955, .992, crack) * .75 * smooth(.0, .25, F + .1))
    lava = np.maximum(lava, smooth(.975, .997, crack2) * .40)
    lava = lava * smooth(.45, .8, fire) * land
    forge = smooth(.972, .995, crack) * smooth(.5, .85, Q['svartalfheim']) * (h > .10) * .5
    lava = np.maximum(lava, forge)

    gy, gx = np.gradient(nd.gaussian_filter(h, .8) * U)
    slope = np.hypot(gx, gy)
    # 색: 낮은 채도의 밤빛. 밝기는 화면의 빛이 정한다
    def C(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
    n1, n2 = fbm(X, Y, 3.1, 5, 130) * .5 + .5, fbm(X, Y, 14, 4, 140) * .5 + .5
    one = np.ones((H, W, 3), np.float32)
    rock = mix(C('#6d6a66') * one, C('#8b8478') * one, n2)
    steep = smooth(.30, .85, slope)
    col = np.zeros((H, W, 3), np.float32)
    def realm(k, low, mid, high, lo, hi, rk=1.0, rc=None):
        g = mix(C(low) * one, C(mid) * one, np.clip(n1 * 1.3 - .15, 0, 1))
        g = mix(g, C(high) * one, smooth(lo, hi, h + .05 * (n2 - .5)))
        g = mix(g, (C(rc) * one if rc else rock), steep * rk)
        return g * Q[k][..., None]
    col += realm('midgard', '#5f7350', '#848a5c', '#8f8a78', .17, .34)
    col += realm('asgard', '#a6944f', '#bda561', '#d9c489', .55, .85, .9, '#8f8578')
    col += realm('alfheim', '#84a07a', '#aab583', '#cfd2a6', .14, .30, .5, '#a9a88e')
    col += realm('vanaheim', '#7f9160', '#b0a368', '#959c74', .12, .26, .7)
    col += realm('jotunheim', '#56625e', '#68736f', '#8b95a0', .16, .40, .95, '#737c8a')
    col += realm('svartalfheim', '#4a4452', '#5b5160', '#756a74', .14, .36, .8, '#5f5766')
    col += realm('niflheim', '#a9c3d2', '#c6dbe4', '#e6f1f5', .10, .30, .55, '#7f9db2')
    col += realm('hel', '#46565a', '#56686a', '#66777b', .10, .30, .8, '#4f5b66')
    col += realm('muspelheim', '#332a2b', '#43322f', '#5a3f36', .12, .42, .6, '#2b2427')
    cold = smooth(5.6, 2.4, Y) * .10
    snow = smooth(.30, .44, h + cold + .05 * (n2 - .5)) * (1 - .55 * steep) * (1 - Q['muspelheim']) * (1 - Q['asgard']) * (1 - .8 * Q['svartalfheim'])
    snow = np.maximum(snow, Q['niflheim'] * smooth(.05, .18, h) * (1 - .6 * steep))
    col = mix(col, C('#e9f0f3') * one, np.clip(snow, 0, 1))
    sand = (1 - smooth(.012, .05, din)) * (1 - Q['niflheim']) * (1 - Q['muspelheim'])
    col = mix(col, C('#9d9072') * one, sand * .6)
    # 빙하의 갈라진 틈
    cv = smooth(.93, .985, 1 - np.abs(perlin(wx * 7.5 + 3, wy * 3.2, 401))) * Q['niflheim'] * smooth(.12, .3, h)
    col = mix(col, C('#5f9dbf') * one, cv * .65)
    col *= (.90 + .20 * n2)[..., None]
    # 바다 밑 색은 화면이 정하므로 해안의 색을 바깥으로 이어 둔다(가장자리에 어두운 띠가 생기지 않게)
    idx = nd.distance_transform_edt(~land, return_distances=False, return_indices=True)
    col = col[idx[0], idx[1]]

    # 나무: 숲의 결을 따라 흩뿌린다
    rg = np.random.default_rng(8)
    dens = np.zeros((H, W), np.float32)
    kind = np.zeros((H, W), np.uint8)
    grove = smooth(.44, .60, n1)
    def wood(k, d, kd, hi):
        nonlocal dens
        a = Q[k] * d * grove * (1 - smooth(hi * .7, hi, h)) * (1 - smooth(.35, .6, slope)) * smooth(.03, .07, din)
        kind[a > dens] = kd
        dens = np.maximum(dens, a)
    wood('midgard', .9, 0, .30)
    wood('jotunheim', .75, 1, .34)
    wood('alfheim', 1.0, 2, .40)
    wood('vanaheim', .75, 0, .28)
    wood('asgard', .22, 2, .9)
    wood('hel', .25, 3, .2)
    dens *= (river < .1) * (lava < .1)
    for cx, cy, r in J['flats']:
        dens *= smooth(r * .55, r * .9, np.hypot(X - cx, Y - cy))
    pts, cell = [], {}
    cand = rg.random((260000, 2)) * [W - 1, H - 1]
    for x, y in cand:
        xi, yi = int(x), int(y)
        if dens[yi, xi] < rg.random():
            continue
        g = (int(x // 5), int(y // 5))
        if any((x - q[0]) ** 2 + (y - q[1]) ** 2 < 20 for a in range(-1, 2) for b in range(-1, 2) for q in cell.get((g[0] + a, g[1] + b), ())):
            continue
        cell.setdefault(g, []).append((x, y))
        pts.append((x / W, y / H, .55 + .45 * rg.random(), kind[yi, xi]))
        if len(pts) >= 15000:
            break
    T = np.array(pts)
    rg.shuffle(T)
    ly, lx = np.nonzero(lava * smooth(.5, .8, fire) > .7)   # 불씨가 오르는 자리(종류 9)
    pk = rg.choice(len(lx), 900, replace=False)
    T = np.vstack([T, np.column_stack([lx[pk] / W, ly[pk] / H, rg.random(900), np.full(900, 9)])])
    T = np.column_stack([T[:, 0] * 65535, T[:, 1] * 65535, T[:, 2] * 65535, T[:, 3]]).astype('<u2')

    os.makedirs(OUT, exist_ok=True)
    T.tofile(os.path.join(OUT, 'trees.bin'))
    # 그물의 꼭짓점은 칸의 가장자리까지 닿는다
    gyy, gxx = np.meshgrid(np.linspace(0, H - 1, GH), np.linspace(0, W - 1, GW), indexing='ij')
    hg = nd.map_coordinates(nd.gaussian_filter(h, 1.1), [gyy, gxx], order=1)
    (np.clip(hg / HMAX, 0, 1) * 65535).astype('<u2').tofile(os.path.join(OUT, 'height.bin'))
    # 기울기: 두 배로 늘리며 바위 결을 더한다
    Z = 2
    big = nd.zoom(h, Z, order=3)
    jx, iy = np.meshgrid(np.arange(W * Z), np.arange(H * Z))
    bx, by = ((jx + .5) / U / Z).astype(np.float32), ((iy + .5) / U / Z).astype(np.float32)
    rough = nd.zoom(smooth(.08, .6, slope) + .14, Z, order=1)
    big += (ridged(bx, by, 9.0, 4, 501) - .35) * .020 * rough * nd.zoom(shore, Z, order=1) * nd.zoom((1 - .75 * Q['niflheim']), Z, order=1)
    by2, bx2 = np.gradient(big * U * Z)
    sc = .62
    nx, ny = np.tanh(bx2 * sc), np.tanh(by2 * sc)
    ao = sum(w * (nd.gaussian_filter(h, s) - h) / q for s, q, w in ((3, .014, .35), (9, .035, .4), (26, .08, .25)))
    ao = nd.zoom(np.clip(ao, -1, 1), Z, order=1)
    rel = np.stack([nx, ny, ao], -1)
    rel = np.clip(rel * 127 + 128, 0, 255).astype(np.uint8)
    im = Image.fromarray(rel)
    save = dict(method=6, use_sharp_yuv=True)
    im.save(os.path.join(OUT, 'relief-4k.webp'), quality=82, **save)
    im.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, 'relief-2k.webp'), quality=86, **save)
    gr = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))
    gr.save(os.path.join(OUT, 'ground.webp'), quality=84, **save)
    sd = np.clip(np.where(land, din - .5 / U, -(dout - .5 / U)), -1, 1)
    sdf = np.sign(sd) * np.sqrt(np.abs(sd))          # 해안 가까이를 촘촘하게
    sdf = nd.gaussian_filter(sdf, .8)
    mk = np.stack([sdf * .5 + .5, nd.gaussian_filter(lava, .6), nd.gaussian_filter(river, .5)], -1)
    Image.fromarray((np.clip(mk, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'mask.webp'), quality=90, **save)
    print('땅 %.1f%% · 가장 높은 곳 %.2f칸 · 나무 %d' % (land.mean() * 100, h.max(), len(T)))
    for f in sorted(os.listdir(OUT)):
        print('  %-16s %7.1f KB' % (f, os.path.getsize(os.path.join(OUT, f)) / 1024))
    if '--preview' in sys.argv:
        D = sys.argv[sys.argv.index('--preview') + 1]
        sh = np.clip(1 + (nx[::Z, ::Z] * .72 + ny[::Z, ::Z] * .70) * -1.0 * -1, .2, 2.2)
        pv = col * sh[..., None] * (1 - .45 * np.clip(ao[::Z, ::Z], 0, 1))[..., None] * .8
        sea = C('#0d2136') * one * (1 + .6 * np.exp(-dout * 5))[..., None]
        pv = np.where(land[..., None], pv, sea)
        pv = mix(pv, C('#4f8fb0') * one, river)
        pv = mix(pv, C('#ff7a2a') * one, lava)
        Image.fromarray((np.clip(pv, 0, 1) * 255).astype(np.uint8)).save(os.path.join(D, 'terrain.png'))


if __name__ == '__main__':
    build()
