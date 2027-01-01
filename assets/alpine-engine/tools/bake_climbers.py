#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""USAN_ALPINE 등반가·장비 굽기 → assets/alpine-engine/climbers.bin   (python3 bake_climbers.py --out ../climbers.bin)

거리 함수(SDF)로 몸·옷·장비를 부드럽게 이어 붙이고 marching cubes 로 면을 뽑는다. 특정 사진이나 인물을 본뜨지 않은, 시대 복장의 일반 등반가다.
몸은 선 자세로 굽고, 걸음은 assets/usan-world/motion.js 가 뼈마다 행렬로 준다.
단위 m, 앞 = -z, 발바닥 y=0. 한 점 16바이트: 자리 i16×3(±4 m) · 뼈 i16(뼈 A 4비트, 뼈 B 4비트, B 의 몫 7비트) / 법선 i8×3 · 광택 i8 / 색 u8×3 · 그늘 u8
파일 = 'ALP1' + 길이 u32 + JSON{parts:[{id,v0,nv,i0,ni}]} + 압축(deflate)(점, u32 색인)
"""
import argparse, json, struct, zlib
import numpy as np
from skimage import measure

V = lambda *a: np.array(a, 'f8')


class Body:
    def __init__(s, lo, hi, d=.020):
        s.lo, s.d = V(*lo), d; n = np.ceil((V(*hi) - s.lo) / d).astype(int); s.P = np.stack(np.meshgrid(*[s.lo[i] + np.arange(n[i]) * d for i in range(3)], indexing='ij'), -1); s.f = np.full(n, 9.); s.c = np.zeros((*n, 3)); s.w = np.zeros(n); s.g = np.zeros(n)

    def add(s, d, col, k=.03, w=0., gl=.1):
        """k = 이어 붙는 부드러움"""
        h = np.clip(.5 + .5 * (s.f - d) / max(k, 1e-6), 0, 1); near = d < s.f; s.f = s.f + (d - s.f) * h - k * h * (1 - h)
        m = near[..., None]; s.c = np.where(m, col, s.c); s.w = np.where(near, w, s.w); s.g = np.where(near, gl, s.g)

    def cone(s, a, b, r0, r1, col, flat=1., **kw):
        a, b = V(*a), V(*b); q = s.P - a; ab = b - a; t = np.clip((q @ ab) / (ab @ ab), 0, 1); v = q - t[..., None] * ab; v = v * V(1, 1, 1 / flat); s.add(np.sqrt((v * v).sum(-1)) - (r0 + (r1 - r0) * t), col, **kw)

    def ell(s, c, r, col, **kw):
        q = (s.P - V(*c)) / V(*r); n = np.sqrt((q * q).sum(-1)); s.add((n - 1) * min(r), col, **kw)

    def box(s, c, r, col, rd=.02, tilt=0., **kw):
        q = s.P - V(*c); ca, sa = np.cos(tilt), np.sin(tilt); q = np.stack([q[..., 0], q[..., 1] * ca - q[..., 2] * sa, q[..., 1] * sa + q[..., 2] * ca], -1); q = np.abs(q) - (V(*r) - rd); s.add(np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - rd, col, **kw)

    def folds(s, amp, y0, y1):
        x, y, z = s.P[..., 0], s.P[..., 1], s.P[..., 2]; m = np.clip((y - y0) / .08, 0, 1) * np.clip((y1 - y) / .08, 0, 1); a = np.arctan2(x, z)
        s.f = s.f + m * amp * (np.sin(a * 7 + y * 9 + np.sin(y * 23) * .8) * .6 + np.sin(y * 46 + np.sin(a * 3 + y * 8) * 2.2) * .5)

    def mesh(s):
        v, t, n, _ = measure.marching_cubes(s.f, 0, spacing=(s.d,) * 3, gradient_direction='ascent'); i = np.clip(np.round(v / s.d).astype(int), 0, V(*s.f.shape).astype(int) - 1); ix = tuple(i.T); p = v + s.lo; ao = np.ones(len(p))
        g = np.stack(np.gradient(s.f, s.d), -1)[ix]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        for k, r in enumerate((.04, .09, .17)):
            j = np.clip(np.round((v + g * r) / s.d).astype(int), 0, V(*s.f.shape).astype(int) - 1); ao -= np.clip(1 - s.f[tuple(j.T)] / r, 0, 1) * (.42, .30, .2)[k]
        return p, g, s.c[ix], s.g[ix], s.w[ix], np.clip(ao, .12, 1), t


# 뼈 번호는 motion.js 의 사람과 같다: 골반0 몸통1 머리2 · 왼 허벅지3 종아리4 발5 · 오른 6 7 8 · 왼팔 9 10 · 오른팔 11 12 · 지팡이13.  앞이 -z 이므로 이 모형의 -x 가 왼쪽이다
BODY, LEGL, LEGR, HEAD, ARML, ARMR, GEAR = range(7)
RIGID = lambda k: 100. + k          # 통째로 뼈 k 를 따르는 물건


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def bones(p, tag, arms, hold=()):
    """부위 표시와 자리 → (뼈 A, 뼈 B, B 의 몫)"""
    n = len(p); A = np.ones(n); B = np.ones(n); W = np.zeros(n); x, y, z = p.T; tag = np.round(tag)
    def put(m, a, b, w):
        A[m], B[m], W[m] = np.broadcast_to(a, n)[m], np.broadcast_to(b, n)[m], np.broadcast_to(w, n)[m]
    left = x < 0; th = np.where(left, 3, 6); body = tag == BODY
    put(body, 0, 1, ramp(.96, 1.10, y)); put(body & (y < .99), 0, th, ramp(.99, .78, y) * .80 * ramp(-.03, .15, np.abs(x))); put(body & (y > 1.44) & (np.abs(x) < .11), 1, 2, ramp(1.46, 1.54, y))
    put(tag == HEAD, 1, 2, ramp(1.45, 1.53, y))
    for t, b in ((LEGL, 3), (LEGR, 6)):
        m = tag == t; put(m & (y > .30), b, b + 1, ramp(.57, .44, y)); put(m & (y <= .30), b + 1, b + 2, ramp(.185, .125, y))
    for t, b, (sh, el, ha) in ((ARML, 9, arms[0]), (ARMR, 11, arms[1])):
        m = tag == t; u, v = el - sh, ha - el; s = ((p - sh) @ u) / (u @ u); d = np.linalg.norm(p - sh, axis=1); e = ((p - el) @ v) / np.linalg.norm(v)
        if t in hold:
            put(m, 1, 1, 0.); continue
        put(m, 1, b, ramp(.0, .13, d) * ramp(-.35, .10, s)); k = e > -.06; put(m & k, b, b + 1, ramp(-.06, .05, e))
    r = tag >= 100; put(r, tag - 100, 0, 0.); return A, B, W


def tube(a, b, r0, r1, col, gl=.3, n=8, w=0.):
    a, b = V(*a), V(*b); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0)); u /= np.linalg.norm(u); q = np.cross(d, u); an = np.arange(n) * 2 * np.pi / n
    o = np.cos(an)[:, None] * u + np.sin(an)[:, None] * q; p = np.vstack([a + o * r0, b + o * r1, [a], [b]]); g = np.vstack([o, o, [-d], [d]]); t = []
    for i in range(n):
        j = (i + 1) % n; t += [(i, j, n + i), (j, n + j, n + i), (2 * n, j, i), (2 * n + 1, n + i, n + j)]
    k = len(p); return p, g, np.tile(col, (k, 1)).astype('f8'), np.full(k, gl), np.full(k, w), np.ones(k), np.array(t)


def slab(c, r, col, gl=.3, ax=None):
    c, r = V(*c), V(*r); P, G, T = [], [], []; R = np.eye(3) if ax is None else ax
    for a in range(3):
        for s in (-1, 1):
            e = np.zeros(3); e[a] = s; u, v = np.eye(3)[(a + 1) % 3], np.eye(3)[(a + 2) % 3]; b = len(P); P += [(R @ ((e + x * u + y * v) * r)) + c for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; G += [R @ e] * 4; T += [(b, b + 1, b + 2), (b, b + 2, b + 3)] if s > 0 else [(b, b + 2, b + 1), (b, b + 3, b + 2)]
    k = len(P); return np.array(P), np.array(G), np.tile(col, (k, 1)).astype('f8'), np.full(k, gl), np.zeros(k), np.ones(k), np.array(T)


def join(*M):
    o = [[] for _ in range(7)]; b = 0
    for m in M:
        for i in range(6):
            o[i].append(m[i])
        o[6].append(m[6] + b); b += len(m[0])
    return [np.concatenate(x) for x in o]


SKIN = (150, 104, 80)
METAL, LEATHER, ROPE = (168, 170, 172), (70, 46, 30), (176, 150, 104)


class Skin:
    """다 구운 몸의 겉면을 더듬어 그 위에 작은 부품을 얹는다(울트라에서 가까울 때만 그리는 '-d' 모형)"""
    def __init__(s, M, bulk=1.):
        s.p, s.w = M[0], np.round(M[4]); s.M = []; s.bulk = bulk

    def front(s, x, y, back=False, tag=BODY):
        m = (s.w == tag) & (np.abs(s.p[:, 0] - x) < .022) & (np.abs(s.p[:, 1] - y) < .022)
        if not m.any():
            return None
        z = s.p[m, 2]; return V(x, y, z.max() if back else z.min())

    def top(s, x, z):
        m = (s.w == BODY) & (np.abs(s.p[:, 0] - x) < .020) & (np.abs(s.p[:, 2] - z) < .020) & (s.p[:, 1] < 1.60) & (s.p[:, 1] > 1.25)
        return V(x, s.p[m, 1].max(), z) if m.any() else None

    def around(s, y, a, tag=BODY, c=(0., 0.)):
        q = s.p[(s.w == tag) & (np.abs(s.p[:, 1] - y) < .020)]; x, z = q[:, 0] - c[0], q[:, 2] - c[1]; d = np.abs((np.arctan2(x, -z) - a + np.pi) % (2 * np.pi) - np.pi); m = d < .16
        if not m.any():
            return None
        r = np.hypot(x, z)[m].max()
        if tag == BODY and np.cos(a) < .35:
            r = min(r, 1 / np.hypot(np.sin(a) / (.216 * s.bulk), np.cos(a) / (.140 * s.bulk)) + .004)          # 등에서는 배낭·산소통 안쪽으로 지난다
        return V(c[0] + np.sin(a) * r, y, c[1] - np.cos(a) * r)

    def line(s, P, r, col, gl=.15, tag=BODY, n=6, lift=.6, c=(0., 0.)):
        P = [q for q in P if q is not None]
        if len(P) < 2:
            return
        o = []
        for q in P:
            e = V(q[0] - c[0], 0, q[2] - c[1]); e = V(0, 1, 0) if tag == BODY and q[1] > 1.45 and abs(q[2]) < .07 and abs(q[0]) > .08 else e / (np.linalg.norm(e) + 1e-9); o.append(q + e * r * lift)
        for a, b in zip(o[:-1], o[1:]):
            if np.linalg.norm(b - a) > 1e-4:
                s.M.append(tube(a, b, r, r, col, gl, n, tag))

    def loop(s, fy, r, col, gl=.15, tag=BODY, k=30, c=(0., 0.), **kw):
        P = [s.around(fy(a), a, tag, c) for a in np.linspace(-np.pi, np.pi, k + 1)]; s.line(P, r, col, gl, tag, c=c, **kw)

    def disc(s, q, r, h, col, gl=.5, tag=BODY):
        if q is not None:
            s.M.append(tube(q + V(0, 0, .004), q - V(0, 0, h), r, r * .86, col, gl, 9, tag))

    def patch(s, q, r, col, gl=.6, tag=BODY):
        if q is not None:
            M = list(slab(q - V(0, 0, r[2] * .4), r, col, gl)); M[4] = np.full(len(M[0]), float(tag)); s.M.append(tuple(M))


def straps(k, col):
    for sx in (-1, 1):
        T = [k.top(sx * x, z) for x, z in ((.112, .10), (.112, .06), (.112, .02), (.112, -.02), (.112, -.055))]; P = T + [k.front(sx * x, y) for x, y in ((.114, 1.43), (.118, 1.38), (.124, 1.32), (.130, 1.26), (.136, 1.20), (.142, 1.14), (.150, 1.09))]
        for d in (-.011, 0., .011):
            k.line([None if q is None else q + V(d, 0, 0) for q in P], .0085, col, .2)
        k.patch(k.front(sx * .128, 1.28), (.024, .019, .007), METAL, .85); k.patch(k.front(sx * .137, 1.19), (.021, .012, .006), LEATHER, .3)


def coil(k, col, turns=4):
    for i in range(turns):
        o = (i - (turns - 1) / 2) * .019; k.loop(lambda a: 1.235 + o + .165 * np.sin(a), .0088, col, .12, k=34)


def waist(k, col, y=1.015):
    for o in (-.011, .011):
        k.loop(lambda a: y + o + .006 * np.sin(a * 3), .0092, col, .12)
    q = k.front(.035, y)
    if q is not None:
        k.M += [tube(q + V(-.030, .016, -.010), q + V(.030, -.016, -.014), .014, .014, col, .12, 7, BODY), tube(q + V(-.024, -.018, -.012), q + V(.024, .018, -.016), .013, .013, col, .12, 7, BODY), tube(q + V(.020, -.01, -.012), q + V(.045, -.15, -.020), .008, .007, col, .12, 6, BODY)]


def buttons(k, col, ys, x=0.):
    for y in ys:
        k.disc(k.front(x, y), .0115, .008, col, .8)


def wraps(k, col, y0=.17, y1=.44):
    """종아리에 감은 천 각반"""
    for sx, tag in ((-1, LEGL), (1, LEGR)):
        for i in range(int((y1 - y0) / .034)):
            y = y0 + i * .034; k.loop(lambda a: y + .012 * np.sin(a), .0066, col, .08, tag, 16, (sx * .113, -.015), lift=.15)


def crampons(k):
    for sx, tag in ((-1, LEGL), (1, LEGR)):
        for z in (-.185, -.13, -.07, .0, .05):
            for d in (-.040, .040):
                k.M.append(tube((sx * .115 + d, .012, z), (sx * .115 + d * 1.1, -.030, z - (.02 if z < -.15 else 0)), .008, .002, METAL, .9, 5, tag))
        for d in (-.046, .046):
            k.M.append(tube((sx * .115 + d, .010, -.19), (sx * .115 + d, .010, .06), .006, .006, METAL, .9, 5, tag))
        for z in (-.13, -.045):
            P = [V(sx * .115 + .067 * np.cos(a), .012 + .098 * max(np.sin(a), 0) * (1. if z > -.1 else .82), z) for a in np.linspace(0, np.pi, 9)]; k.line(P, .0062, LEATHER, .25, tag, 5, 0.)


def fur(k, col):
    """얼굴 둘레의 털"""
    rs = np.random.RandomState(3); z0 = k.p[(np.round(k.w) == BODY) & (k.p[:, 1] > 1.60) & (np.abs(k.p[:, 0]) < .11) & (np.abs(k.p[:, 0]) > .07), 2].min()
    P = [V(.081 * np.cos(a), 1.648 + .101 * np.sin(a), z0 + .012) for a in np.linspace(0, 2 * np.pi, 31)]; k.line(P, .0135, tuple(np.array(col) * .8), .05, BODY, 6, 0.)
    for i in range(520):
        a = rs.rand() * 2 * np.pi; e = V(np.cos(a), np.sin(a), 0); f = rs.rand() * 2 - 1; b = V(0, 1.648, z0 + .012 - .010 * (1 - abs(f))) + e * V(.081, .101, 0) * (1 + .10 * f); d = e * (.010 * f + .004) + V(rs.rand() * .012 - .006, rs.rand() * .012 - .006, -.011 - .008 * rs.rand()); k.M.append(tube(b, b + d, .0055, .0016, tuple(np.array(col) * (.70 + .5 * rs.rand())), .05, 4, BODY))


def band(k, y, rx, rz, z, r, col, gl=.2):
    P = [V(np.sin(a) * rx, y, z - np.cos(a) * rz) for a in np.linspace(-np.pi, np.pi, 25)]; k.line(P, r, col, gl, BODY, 5, 0., (0., z))


def extras(name, M):
    k = Skin(M, {'climber1924': 1.06, 'climber1953': 1.24, 'climber1953b': 1.24, 'climber1950s': 1.18, 'lantern': 1.2}.get(name, 1.)); hz = -.03 * .72 / .6 - .02
    if name == 'guide1786':
        straps(k, LEATHER); buttons(k, (150, 128, 84), (1.10, 1.19, 1.28, 1.37)); coil(k, ROPE, 3); band(k, 1.742, .112, .122, hz, .0085, (30, 22, 18)); wraps(k, (150, 138, 112))
    elif name == 'doctor1786':
        buttons(k, (196, 164, 92), (1.08, 1.16, 1.24, 1.32, 1.40), -.045); buttons(k, (196, 164, 92), (1.08, 1.16, 1.24, 1.32, 1.40), .045); straps(k, LEATHER); wraps(k, (186, 180, 164), .20, .42)
    elif name == 'climber1924':
        straps(k, (96, 78, 54)); buttons(k, (60, 46, 34), (1.08, 1.18, 1.28, 1.37)); waist(k, ROPE, 1.06); wraps(k, (134, 118, 86)); [k.patch(k.front(sx * .085, 1.33), (.046, .007, .006), (104, 92, 64), .1) for sx in (-1, 1)]
    elif name in ('climber1953', 'climber1953b'):
        straps(k, (74, 70, 62)); waist(k, ROPE); crampons(k); fur(k, (150, 128, 98)); k.line([k.front(0, y) for y in np.arange(1.06, 1.45, .035)], .0055, (150, 152, 154), .7); k.patch(k.front(0., 1.33), (.060, .010, .007), (74, 70, 62), .2)
    elif name in ('climber1950s', 'lantern'):
        straps(k, (82, 72, 52)); waist(k, ROPE); crampons(k); fur(k, (138, 112, 82)); buttons(k, (64, 50, 36), (1.10, 1.20, 1.30))
    return join(*k.M)


ARMS = {}          # 마지막으로 만든 사람의 어깨·팔꿈치·손
REST = (-.275, .955, -.10)   # 늘어뜨린 왼손


def person(coat, legs, boots, hat, glove, bulk=1., hood=None, skirt=0., pack=None, o2=0, lean=.03, hands=(REST, (.34, 1.20, -.34)), scarf=None, goggles=True):
    """선 자세. 걸음·기울임은 motion.js 가 준다"""
    B = Body((-.62, -.03, -.72), (.62, 2.02, .66)); L = lambda y: -lean * max(0, y - .9) / .6        # 허리 위로 앞으로 숙임
    hip = .93
    for sx, w in ((-1, LEGL), (1, LEGR)):
        knee = (sx * .11, .50, -.035); foot = (sx * .115, .09, 0.)
        B.cone((sx * .09, hip, 0), knee, .100 * bulk, .074 * bulk, legs, w=w, k=.04); B.cone(knee, foot, .070 * bulk, .052 * bulk, legs, w=w, k=.03)
        B.ell((foot[0], foot[1] - .03, foot[2] - .06), (.062, .062, .150), boots, w=w, k=.02, gl=.35); B.cone((foot[0], foot[1] + .10, foot[2]), foot, .062, .060, boots, w=w, k=.02, gl=.35)
    B.ell((0, hip, 0), (.165 * bulk, .12, .125 * bulk), coat, k=.05)
    B.cone((0, hip + .04, 0), (0, 1.38, L(1.38)), .145 * bulk, .175 * bulk, coat, flat=.78, k=.06)
    B.cone((-.155, 1.42, L(1.42)), (.155, 1.42, L(1.42)), .085 * bulk, .085 * bulk, coat, k=.06)
    if skirt:
        x, y, z = B.P[..., 0], B.P[..., 1], B.P[..., 2]; t = np.clip((1.02 - y) / skirt, 0, 1); r = .175 + .10 * t; q = np.sqrt((x / 1.) ** 2 + ((z - .02) / .95) ** 2) + np.sin(np.arctan2(x, z) * 9) * .007 * t
        d = np.maximum(np.abs(q - r) - .027, np.maximum(y - 1.04, (1.02 - skirt) - y)); front = (z < -.05) & (np.abs(x) < .045 + .09 * t); B.add(np.where(front, .1, d), coat, k=.03, w=.0)
    for i, sx in enumerate((-1, 1)):
        h = V(*hands[i]); sh = V(sx * .20, 1.40, L(1.40)); el = (sh + h) / 2 + (V(sx * .07, -.09, .05) if h[1] > 1.0 else V(sx * .035, 0., .055)); w = (ARML, ARMR)[i]; ARMS[w] = (sh, el, h); B.cone(sh, el, .068 * bulk, .056 * bulk, coat, k=.05, w=w); B.cone(el, h, .056 * bulk, .046 * bulk, coat, k=.03, w=w); B.ell(h, (.05, .055, .055), glove, k=.015, w=w)
    hz = L(1.62) - .02; B.cone((0, 1.44, L(1.44)), (0, 1.56, hz), .062, .058, scarf or coat, k=.03); B.ell((0, 1.655, hz), (.088, .115, .102), SKIN, k=.01)
    if hood:
        B.ell((0, 1.675, hz + .018), (.125, .145, .130), hood, k=.02); q = B.P - V(0, 1.645, hz - .12); d = np.sqrt((q * q / V(.07, .085, .06) ** 2).sum(-1)); B.f = np.maximum(B.f, -(d - 1) * .06); B.ell((0, 1.645, hz - .035), (.075, .095, .075), SKIN, k=.004)
    if goggles:
        B.ell((0, 1.675, hz - .088), (.068, .027, .030), (20, 22, 26), k=.004, gl=.95)
    if hat == 'tricorn':
        q = B.P - V(0, 1.735, hz); r = np.hypot(q[..., 0], q[..., 2] * .95); an = np.arctan2(q[..., 0], -q[..., 2]); up = .030 + .075 * np.clip(r / .2, 0, 1) ** 2 * (np.cos(an * 3 + np.pi) * .5 + .5); B.add(np.maximum(np.abs(q[..., 1] - up + .03) - .019, r - .205 - .022 * np.cos(an * 3)), (34, 28, 25), k=.01, gl=.15); B.ell((0, 1.765, hz), (.098, .085, .108), (34, 28, 25), k=.02)
        B.ell((0, 1.60, hz + .105), (.030, .075, .030), (70, 52, 38), k=.02)
    elif hat == 'brim':
        q = B.P - V(0, 1.725, hz); r = np.hypot(q[..., 0], q[..., 2] * .95); B.add(np.maximum(np.abs(q[..., 1] + .10 * (r / .2) ** 2 * .35) - .019, r - .215), (58, 44, 32), k=.012, gl=.1); B.ell((0, 1.745, hz), (.105, .088, .115), (58, 44, 32), k=.015)
    elif hat == 'cap':
        B.ell((0, 1.70, hz + .012), (.110, .105, .122), (84, 66, 46), k=.012); B.cone((-.095, 1.66, hz + .01), (-.085, 1.56, hz), .034, .03, (84, 66, 46), k=.02); B.cone((.095, 1.66, hz + .01), (.085, 1.56, hz), .034, .03, (84, 66, 46), k=.02)
    if pack:
        B.box((0, 1.24, L(1.24) + .225), (.155, .20, .085), pack, rd=.05, tilt=.12, k=.02); B.box((0, 1.47, L(1.47) + .20), (.15, .045, .08), pack, rd=.04, k=.02)
    for i in range(o2):
        x = (i - (o2 - 1) / 2) * .115; B.cone((x, 1.02, L(1.0) + .215), (x, 1.50, L(1.50) + .215), .047, .047, (142, 150, 156) if o2 > 2 else (62, 92, 120), k=.004, gl=.8); B.cone((x, 1.52, L(1.52) + .215), (x, 1.57, L(1.57) + .215), .018, .018, (120, 110, 80), k=.01, gl=.8)
    if o2:
        B.ell((0, 1.60, hz - .105), (.042, .045, .040), (52, 50, 48), k=.006, gl=.4); B.cone((0, 1.57, hz - .11), (.16, 1.30, L(1.3) - .14), .017, .017, (58, 54, 50), k=.006); B.cone((.16, 1.30, L(1.3) - .14), (.21, 1.05, .14), .017, .017, (58, 54, 50), k=.006)
    B.folds(.0065 * bulk, .25, 1.47); p, g, c, gl, w, ao, t = B.mesh(); m = (np.round(w) == BODY) & (p[:, 1] < 1.0) & ((g[:, 0] * p[:, 0] + g[:, 2] * p[:, 2]) / np.maximum(np.hypot(p[:, 0], p[:, 2]), .03) < .35)
    c = c.copy(); c[m] = V(*coat) * .5; ao = np.where(m, ao * .45, ao); return p, g, c, gl, w, ao, t          # 외투 안쪽과 밑단은 그늘지게


def axe(h, tip):
    """지팡이처럼 짚는 긴 피켈. 손은 머리를 쥐고 끝은 눈에 박힌다"""
    a, b = V(*tip), V(*h); d = (b - a) / np.linalg.norm(b - a); a = a + d * .06; b = b + d * .02; f = V(0, d[2], -d[1]); f /= np.linalg.norm(f)
    return [tube(*q, w=RIGID(13)) for q in ((a, b, .013, .016, (122, 84, 48), .3), (a - d * .06, a, .002, .013, (150, 154, 160), .9), (b, b + f * .17 - d * .035, .013, .004, (150, 154, 160), .9, 6), (b, b - f * .11, .012, .020, (150, 154, 160), .9, 6))]


def ladder(n=3, sec=1.83, w=.36):
    """1.83 m 짜리 금속 사다리를 이어 묶은 다리. 길이는 z 방향, 가운데가 원점"""
    L = n * sec; M = []; col = (176, 182, 188)
    for sx in (-1, 1):
        M.append(slab((sx * w / 2, 0, 0), (.012, .032, L / 2), col, .85))
    for i in range(int(L / .30)):
        z = -L / 2 + .15 + i * .30; M.append(tube((-w / 2, 0, z), (w / 2, 0, z), .014, .014, col, .85, 6))
    for i in range(1, n):
        for sx in (-1, 1):
            M.append(slab((sx * w / 2, 0, -L / 2 + i * sec), (.03, .045, .09), (108, 92, 66), .2))
    return join(*M)


def lantern(h):
    x, y, z = h; y -= .17; w = RIGID(1)
    return [tube((x, y - .085, z), (x, y - .060, z), .052, .052, (60, 50, 36), .6, 10, w), tube((x, y - .060, z), (x, y + .050, z), .040, .040, (255, 214, 140), 1.27, 10, w), tube((x, y + .050, z), (x, y + .095, z), .054, .018, (60, 50, 36), .6, 10, w), tube((x, y + .09, z), (x, y + .17, z), .004, .004, (60, 50, 36), .6, 5, w)] + \
           [tube((x + .043 * np.cos(a), y - .06, z + .043 * np.sin(a)), (x + .043 * np.cos(a), y + .05, z + .043 * np.sin(a)), .004, .004, (60, 50, 36), .6, 4, w) for a in (0, 1.57, 3.14, 4.71)]


def parts():
    """이름, 모형, 팔(어깨·팔꿈치·손), 몸에 붙여 드는 팔. 지팡이 끝과 손 자리는 film.js 의 RIGS 와 같아야 한다"""
    hR = (.36, 1.24, -.34); pole = [tube((.40, .0, -.52), (.345, 2.15, -.22), .017, .014, (112, 78, 46), .25, w=RIGID(13)), tube((.40, -.07, -.535), (.40, .0, -.52), .003, .016, (120, 122, 126), .8, w=RIGID(13))]
    yield 'guide1786', join(person((74, 48, 34), (104, 92, 74), (44, 32, 24), 'brim', (92, 66, 46), skirt=.30, pack=(86, 72, 52), goggles=False, hands=(REST, hR), scarf=(150, 140, 120)), *pole), dict(ARMS), ()
    yield 'doctor1786', join(person((46, 54, 78), (126, 116, 98), (38, 28, 22), 'tricorn', (70, 56, 46), skirt=.44, goggles=False, hands=(REST, hR), scarf=(176, 170, 156), pack=(70, 50, 36)), *pole), dict(ARMS), ()
    hA = (.34, .99, -.30); tip = (.36, -.03, -.40)
    yield 'climber1924', join(person((132, 118, 84), (112, 98, 70), (58, 42, 30), 'cap', (88, 70, 50), bulk=1.06, o2=3, scarf=(120, 92, 66), skirt=.16, hands=(REST, hA)), *axe(hA, tip)), dict(ARMS), ()
    yield 'climber1953', join(person((54, 68, 92), (62, 74, 94), (76, 72, 66), '', (52, 50, 52), bulk=1.24, hood=(54, 68, 92), o2=2, skirt=.14, hands=(REST, hA)), *axe(hA, tip)), dict(ARMS), ()
    yield 'climber1953b', join(person((116, 66, 50), (88, 78, 66), (76, 72, 66), '', (52, 50, 52), bulk=1.24, hood=(116, 66, 50), o2=2, skirt=.14, hands=(REST, hA)), *axe(hA, tip)), dict(ARMS), ()
    yield 'climber1950s', join(person((120, 94, 48), (74, 70, 64), (70, 62, 54), '', (52, 46, 42), bulk=1.18, hood=(120, 94, 48), pack=(92, 88, 70), skirt=.16, hands=(REST, hA)), *axe(hA, tip)), dict(ARMS), ()
    hL = (-.40, 1.20, -.40)
    yield 'lantern', join(person((88, 62, 44), (66, 62, 58), (60, 52, 46), '', (52, 46, 42), bulk=1.2, hood=(88, 62, 44), pack=(80, 74, 60), skirt=.16, hands=(hL, hA)), *axe(hA, tip), *lantern(hL)), dict(ARMS), (ARML,)
    yield 'ladder', ladder(), None, ()


def pack(out, L):
    vb, ib, head, nv, ni = [], [], [], 0, 0
    for n, (q, g, c, gl, w, ao, t), arms, hold in L:
        A, B, K = bones(q, w, [arms[ARML], arms[ARMR]], hold) if arms else (np.zeros(len(q)),) * 3
        o = np.zeros(len(q), dtype=[('p', '<i2', 3), ('w', '<i2'), ('n', 'i1', 3), ('g', 'i1'), ('c', 'u1', 3), ('a', 'u1')]); o['p'] = np.round(q / 4 * 32767); o['w'] = (A * 2048 + B * 128 + np.round(np.clip(K, 0, 1) * 127)).astype(int); o['n'] = np.round(g * 127); o['g'] = np.clip(np.round(gl * 100), 0, 127); o['c'] = c; o['a'] = np.round(ao * 255)
        vb.append(o.tobytes()); ib.append((t[:, [0, 1, 2]]).astype('<u4').tobytes()); head.append(dict(id=n, v0=nv, nv=len(q), i0=ni, ni=int(t.size))); nv += len(q); ni += int(t.size); print('%-13s 점 %6d  삼각형 %6d' % (n, len(q), len(t)))
    j = json.dumps(dict(v=1, parts=head), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); z = zlib.compress(b''.join(vb) + b''.join(ib), 9); open(out, 'wb').write(b'ALP1' + struct.pack('<I', len(j)) + j + z); print(out, len(z) // 1024, 'KB')


def main():
    """climbers.bin 과, 울트라에서만 내려받는 climbers-d.bin(끈·버클·단추·로프·각반·아이젠·털)"""
    p = argparse.ArgumentParser(); p.add_argument('--out', required=True); a = p.parse_args(); L = list(parts()); pack(a.out, L); pack(a.out.replace('.bin', '-d.bin'), [(n, extras(n, M), arms, hold) for n, M, arms, hold in L if arms])


if __name__ == '__main__':
    main()
