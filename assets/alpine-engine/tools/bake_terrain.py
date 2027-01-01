#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""USAN_ALPINE 지형 굽기: 표고 자료 → assets/alpine-engine/terrain/<이름>.alp, <이름>.<빛>.sun

  python3 bake_terrain.py --src <원자료 폴더> --out ../terrain [--only everest,k2,montblanc,annapurna] [--preview <폴더>]

원자료(저장소에는 넣지 않는다)
  everest   SRTM 1초(NASA, 공개 자료) N27E086 · N27E087 · N28E086 · N28E087 (.lzma 로 묶은 .hgt)
  k2        SRTM 1초 N35E076 · N35E077 · N36E076 · N36E077. 남벽 일부(정상 남쪽 0.1~1.3 km)는 원자료가 잘못 메워져 있어 둘레 값으로 다시 이었다
  montblanc mb.png = EU-DEM(Copernicus, EU) 기반 회색 높이 그림. 한 칸 49.6 m, 21 m 계단이라 큰 형태만 쓰고 잔결은 만든 것이다
  annapurna 구할 수 있는 표고 자료가 없어 봉우리의 실제 자리와 높이를 잇는 능선으로 재구성한다 (화면에도 '재구성'이라고 적는다)
30 m 보다 작은 바위 결, 눈 골, 크레바스, 세락은 네 산 모두 만든 것이다.

.alp = 'ALP1' + 길이 u32 + JSON + 압축(deflate) 한 덩어리
  단계마다: 높이 u16 N×N (옆 칸과의 차이, 위·아래 바이트를 나눠 담음) · 그늘(AO) u8 M×M · 얼음 u8 M×M · 눈 u8 M×M
.sun = 같은 머리 + 단계마다 해 쪽 지평선의 기울기 u8 M×M. 값 v → tan = 2·(v/255)²
좌표: x 동쪽 m, z 남쪽 m, 높이는 해발 m. 원점은 그 산의 기준점
"""
import argparse, json, lzma, os, struct, sys, zlib
import numpy as np
from scipy import ndimage as ni

N, M = 1024, 512


# ───────── 무늬 ─────────
def h2(i, j, s):
    i = np.asarray(i, np.int64); j = np.asarray(j, np.int64)
    n = (i * 374761393 + j * 668265263 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 16777216.0


def gn(x, z, s=0):
    """기울기 잡음 -1~1"""
    X, Z = np.floor(x), np.floor(z); fx, fz = x - X, z - Z
    u, v = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fz * fz * fz * (fz * (fz * 6 - 15) + 10)
    def g(a, b):
        t = h2(X + a, Z + b, s) * 2 * np.pi
        return np.cos(t) * (fx - a) + np.sin(t) * (fz - b)
    return ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v) * 1.5


def fbm(x, z, o, s=0, g=.5):
    r, a, t = 0, 1, 0
    for i in range(o):
        r = r + gn(x * 2 ** i, z * 2 ** i, s + i * 7) * a; t += a; a *= g
    return r / t


def ridged(x, z, o, s=0):
    r, a, t = 0, 1, 0
    for i in range(o):
        r = r + (1 - np.abs(gn(x * 2 ** i, z * 2 ** i, s + i * 7)) * 2) * a; t += a; a *= .5
    return r / t


def worley(x, z, s=0):
    """가장 가까운 두 점까지의 거리와 그 칸의 값"""
    X, Z = np.floor(x), np.floor(z); f1 = np.full(x.shape, 9.); f2 = np.full(x.shape, 9.); idv = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cz = X + a, Z + b; d = np.hypot(cx + h2(cx, cz, s) - x, cz + h2(cx, cz, s + 5) - z)
            c = d < f1; f2 = np.where(c, f1, np.minimum(f2, d)); idv = np.where(c, h2(cx, cz, s + 9), idv); f1 = np.where(c, d, f1)
    return f1, f2, idv


def gully(x, z, dx, dz, s=0):
    """비탈을 따라 내려가는 골. (dx,dz)=비탈과 직각인 방향 × 골의 촘촘함"""
    X, Z = np.floor(x), np.floor(z); A = 0; W = 0
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cz = X + a, Z + b; vx, vz = x - cx - h2(cx, cz, s), z - cz - h2(cx, cz, s + 3)
            w = np.exp(-2.2 * (vx * vx + vz * vz)); A = A + np.cos((vx * dx + vz * dz) * 2 * np.pi) * w; W = W + w
    return A / W


ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t


def slope(h, c):
    gz, gx = np.gradient(h, c); return gx, gz, np.hypot(gx, gz)


def carve(h, X, Z, c, waves, amp, glacier, seed, flute=0.0):
    """큰 형태 위에 바위 골과 결을 새긴다. waves = 파장(m) 목록, amp = 파장에 대한 높이 비율. 빙하와 눈밭은 매끈하게 둔다"""
    for k, wl in enumerate(waves):
        gx, gz, g = slope(ni.gaussian_filter(h, max(1.0, wl * .22 / c)), c)
        st = ss(.35, 1.05, g) * (1 - glacier)
        dx, dz = -gz / (g + 1e-3), gx / (g + 1e-3)
        q = gully(X / wl, Z / wl, dx * 1.15, dz * 1.15, seed + k * 11)
        q = np.where(q < 0, q * 1.25, q * .8)                       # 골은 깊게, 등은 둥글지 않게
        r = ridged(X / wl * 1.3, Z / wl * 1.3, 2, seed + 50 + k) - .45
        fl = flute * ss(1.0, 1.7, g)
        h = h + wl * amp * (st * (q * (.75 + fl) + r * .55 * (1 - fl * .5)) + .05 * (1 - st) * fbm(X / wl / 1.7, Z / wl / 1.7, 2, seed + 90 + k))
    return h


# ───────── 원자료 ─────────
class Hgt:
    def __init__(self, src, names, lat0, lon0):
        self.t = {}; self.la, self.lo = lat0, lon0
        for n in names:
            a = np.frombuffer(lzma.decompress(open(os.path.join(src, n + '.lzma'), 'rb').read()), '>i2').reshape(3601, 3601).astype('f4')
            if (a < 0).any():
                i = ni.distance_transform_edt(a < 0, return_distances=False, return_indices=True); a = a[tuple(i)]
            self.t[int(n[1:3]), int(n[4:])] = a
        la = sorted({k[0] for k in self.t}); lo = sorted({k[1] for k in self.t}); self.top, self.left = la[-1] + 1, lo[0]
        self.a = np.vstack([np.hstack([self.t[y, x][:3600, :3600] for x in lo]) for y in la[::-1]])
        self.kx = 111320 * np.cos(np.radians(lat0)); self.kz = 110950

    def mend(self, spots):
        """원자료에서 잘못 메워진 구멍(가짜 낭떠러지)을 둘레 값으로 다시 잇는다. spots = [(x, z, 가로 반지름, 세로 반지름)] m"""
        from skimage.restoration import inpaint_biharmonic
        for x, z, rx, rz in spots:
            r0, c0 = (self.top - self.la + z / self.kz) * 3600, (self.lo + x / self.kx - self.left) * 3600; a, b = rz / self.kz * 3600, rx / self.kx * 3600; i0, j0 = int(r0 - a - 6), int(c0 - b - 6); q = self.a[i0:int(r0 + a + 7), j0:int(c0 + b + 7)]
            I, J = np.mgrid[i0:i0 + q.shape[0], j0:j0 + q.shape[1]]; m = ((I - r0) / a) ** 2 + ((J - c0) / b) ** 2 < 1; lo = q.min(); k = np.ptp(q); q[:] = inpaint_biharmonic((q - lo) / k, m) * k + lo
        return self

    def fan(self, x, z, rx, rz, top):
        """정상(원점)에 붙은 구멍: 정상에서 구멍 바깥 가장자리까지 부챗살로 곧게 잇는다"""
        r0, c0 = (self.top - self.la) * 3600, (self.lo - self.left) * 3600; n = int(1.1 * (abs(z) + rz) / self.kz * 3600) + 8; i0, j0 = int(r0) - n, int(c0) - n
        I, J = np.mgrid[i0:i0 + 2 * n, j0:j0 + 2 * n]; X, Z = (J - c0) / 3600 * self.kx, (I - r0) / 3600 * self.kz; q = self.a[i0:i0 + 2 * n, j0:j0 + 2 * n]; src = ni.gaussian_filter(self.a[i0 - 9:i0 + 2 * n + 9, j0 - 9:j0 + 2 * n + 9], 1.5)
        d = np.hypot(X, Z) + 1e-6; ux, uz = X / d, Z / d; A = (ux / rx) ** 2 + (uz / rz) ** 2; B = -2 * (ux * x / rx ** 2 + uz * z / rz ** 2); C = (x / rx) ** 2 + (z / rz) ** 2 - 1; e = (-B + np.sqrt(np.maximum(B * B - 4 * A * C, 0))) / (2 * A) + 45
        hb = ni.map_coordinates(src, [r0 + uz * e / self.kz * 3600 - i0 + 9, c0 + ux * e / self.kx * 3600 - j0 + 9], order=1, mode='nearest'); t = np.clip(d / e, 0, 1); f = top + (hb - top) * t - 90 * np.sin(np.pi * t) * t
        m = ss(1.0, .86, 0) if False else 1 - ss(.86, 1.0, ((X - x) / rx) ** 2 + ((Z - z) / rz) ** 2); q[:] = mix(q, f, m); return self

    def __call__(self, X, Z):
        lat, lon = self.la - Z / self.kz, self.lo + X / self.kx
        return ni.map_coordinates(self.a, [(self.top - lat) * 3600, (lon - self.left) * 3600], order=3, mode='nearest')


class Gray:
    def __init__(self, f):
        from PIL import Image
        Image.MAX_IMAGE_PIXELS = None
        m = np.asarray(Image.open(f))[..., 0].astype('f4'); self.x, self.z = 3343, 2297
        m = m[self.z - 500:self.z + 500, self.x - 500:self.x + 500]; self.a = ni.gaussian_filter(1035 + (m - 60) * 21.07, 1.15)

    def __call__(self, X, Z):
        return ni.map_coordinates(self.a, [500 + Z / 49.6, 500 + X / 49.6], order=3, mode='nearest')


def sharpen(h, c, top, r=170., k=.55):
    """위성 자료는 뾰족한 능선을 뭉갠다. 볼록한 곳을 되살리고 정상은 알려진 높이에 맞춘다. top = [(x,z,해발)]"""
    for s in (110., 45.):
        if s / c > .8:
            d = h - ni.gaussian_filter(h, s / c); h = h + np.where(d > 0, d, d * .35) * k
    return h


def grid(cx, cz, c):
    a = (np.arange(N) - N / 2 + .5) * c
    return np.meshgrid(cx + a, cz + a)


def peak(h, X, Z, tops, r=150.):
    """정상을 알려진 높이에 맞추고, 되살린 능선이 정상보다 높아지지 않게 누른다"""
    D = [np.hypot(X - x, Z - z) for x, z, _ in tops]
    cap = np.max([y - 12 - np.minimum(d, 900.) * .30 + np.maximum(d - 900, 0) * 9 for d, (_, _, y) in zip(D, tops)], 0); h = np.minimum(h, cap)
    for d, (x, z, y) in zip(D, tops):
        if d.min() > 60:
            continue
        now = h[d < 30 + (X[0, 1] - X[0, 0])].max(); h = h + (y - now) * np.exp(-(d / r) ** 2)
    return h


# ───────── 빙하 ─────────
def crevasses(h, X, Z, c, mask, flow, wl=46., depth=24., wide=.16, seed=3):
    """흐름과 직각으로 벌어진 틈. mask 0~1 = 틈이 많은 정도"""
    fx, fz = flow; n = np.hypot(fx, fz); fx, fz = fx / n, fz / n
    w1, w2 = fbm(X / 260, Z / 260, 2, seed) * 52, fbm(X / 34, Z / 34, 3, seed + 4) * 5
    u = (X * fx + Z * fz + w1 + w2) / wl; v = (X * -fz + Z * fx) / 150
    i = np.floor(u); f = u - i; off = h2(i, 0 * i, seed + 1) * 7
    len_ = ss(.34, .62, gn(v + off, i * .37, seed + 2) * .5 + .5 + mask * .16)
    wd = wide * (.35 + .9 * h2(i, 0 * i + 3, seed)) * len_ * ss(.02, .35, mask)
    e = np.abs(f - .5); cut = 1 - ss(wd * .6, wd + .034, e); cut = np.where(wd < .012, 0, cut)
    lip = np.exp(-((e - wd - .03) / .03) ** 2) * (wd > .012)
    return h - cut * depth * (.55 + .6 * h2(i, 0 * i + 7, seed)) + lip * .9, cut


def seracs(h, X, Z, mask, seed=21, cell=21., tall=15.):
    """얼음 기둥 밭: 칸마다 높이가 다른 덩어리와 그 사이의 깊은 틈"""
    wx, wz = fbm(X / 40, Z / 40, 3, seed) * 11, fbm(X / 40, Z / 40, 3, seed + 31) * 11
    f1, f2, idv = worley((X + wx) / cell, (Z + wz) / (cell * .72), seed)
    e = f2 - f1; a1, a2, id2 = worley((X + wz) / 7.5, (Z + wx) / 6.5, seed + 70)
    top = (idv - .42) * tall + (id2 - .5) * 3.2 * (1 - ss(.0, .18, .18 - (a2 - a1))) + gn(X / 9, Z / 9, seed + 2) * 1.1
    gap = 1 - ss(.02, .17, e)
    return h + mask * (top * ss(.03, .2, e) - gap * tall * .85), gap * mask


def slot(h, X, Z, x0, x1, zc, half, depth, seed):
    """카메라가 지나가거나 사다리를 걸 큰 크레바스 하나. x0→x1 로 길게 벌어지고 양 끝은 좁아진다"""
    t = (X - x0) / (x1 - x0); tp = ss(0, .16, t) * (1 - ss(.84, 1, t)); z0 = zc + 9 * np.sin((X - x0) / 62) + fbm(X / 46, 0 * X + seed, 2, seed) * 5
    w = half * tp * (1 + .35 * fbm(X / 21, 0 * X + 3, 2, seed + 1)) + fbm(X / 7.5, Z / 7.5, 2, seed + 2) * .9 * tp; d = np.abs(Z - z0); cut = (1 - ss(w - 1.3, w + 1.3, d)) * (tp > .01)
    flat = np.exp(-((Z - z0) / (half + 26)) ** 4) * ss(-.12, .06, t) * (1 - ss(.94, 1.12, t)); h = mix(h, ni.gaussian_filter(h, 11), flat); dp = depth * tp * (.82 + .18 * (1 - np.clip(d / np.maximum(w, .1), 0, 1) ** 2)) * (.9 + .2 * fbm(X / 30, Z / 9, 2, seed + 5))
    return h - cut * dp + np.exp(-((d - w - 1.6) / 1.3) ** 2) * .7 * tp, np.maximum(cut, .55 * np.exp(-((d - w) / 1.6) ** 2) * tp)


# ───────── 산마다 ─────────
def everest(src):
    D = Hgt(src, ['N27E086', 'N27E087', 'N28E086', 'N28E087'], 27.98808, 86.92528).mend([(3180, 2150, 420, 420)])
    tops = [(0, 0, 8848.9), (*ll(D, 27.9617, 86.9333), 8516), (*ll(D, 27.9633, 86.8894), 7861)]
    ice_c = ll(D, 27.9925, 86.8709); out = []
    for cx, cz, c, w in ((0, 0, 32, ()), (-900, 300, 8, (190, 90, 44)), (420, -260, 2, (190, 90, 44, 21, 10, 5)), (*ice_c, 1, (44, 21, 10, 5))):
        X, Z = grid(cx, cz, c); h = sharpen(D(X, Z), c, tops); g0 = slope(ni.gaussian_filter(D(X, Z), 60 / c if c < 60 else 1), c)[2]
        gl = ss(.50, .30, g0) if False else 1 - ss(.30, .52, g0); ice = gl * ss(4800, 5300, h)
        if c < 32:
            h = carve(h, X, Z, c, w, .115, ice, 100)
        h = peak(h, X, Z, tops, 120.); blue = np.zeros_like(h)
        if c in (2, 8):                                                   # 정상 → 힐러리 스텝 → 남봉(8,749 m)
            h = spine(h, X, Z, [(0, 0, 8848.9), (16, 42, 8834), (38, 96, 8806), (52, 128, 8788), (66, 172, 8768), (92, 236, 8749), (122, 306, 8700), (160, 392, 8600), (214, 500, 8450), (270, 600, 8300)])
        if c == 1:
            ix, iz = X - cx, Z - cz; fl = (.12, 1.)                            # 빙폭은 남쪽(웨스턴 쿰)에서 북쪽(베이스캠프)으로 쏟아진다
            m = ice * (1 - ss(330, 480, np.hypot(ix, iz))); low = 1 - ss(-60, 110, iz)   # 아래(북)=세락, 위(남)=크레바스가 벌어진 설원
            h = mix(h, ni.gaussian_filter(h, 16), ice)
            h, a = seracs(h, X, Z, m * low); h, b = crevasses(h, X, Z, c, m * (1 - low) * (1 - .9 * np.exp(-((iz - 235) / 62) ** 4)), fl, 58., 30., .13)
            h, e1 = slot(h, X, Z, cx - 190, cx + 190, cz + 205, 8.5, 46., 61); h, e2 = slot(h, X, Z, cx - 120, cx + 130, cz + 268, 1.9, 34., 62)
            blue = np.maximum(np.maximum(a, b), np.maximum(e1, e2)); META['ice'] = [round(v, 1) for v in ice_c]; META['slot'] = [-190, 190, 205, 8.5]; META['gap'] = [-120, 130, 268, 1.9]
        elif c <= 8:
            fl = (-1, .25); h, blue = crevasses(h, X, Z, c, ice * ss(.10, .28, g0) * .8 * (1 - ss(7300, 7700, h)), fl, 70. if c > 2 else 52., 9., .10)
        out.append((cx, cz, c, h, blue, ice))
    return out


def k2(src):
    D = Hgt(src, ['N35E076', 'N35E077', 'N36E076', 'N36E077'], 35.88194, 76.51333).fan(-280, 690, 820, 680, 8560).mend([(-1120, -470, 560, 330)]); tops = [(0, 0, 8611)]; out = []
    for cx, cz, c, w in ((0, 0, 32, ()), (200, 900, 8, (230, 110, 52)), (560, 620, 2, (230, 110, 52, 25, 12, 6))):
        X, Z = grid(cx, cz, c); d = D(X, Z); h = sharpen(d, c, tops); g0 = slope(ni.gaussian_filter(d, 60 / c), c)[2]; ice = (1 - ss(.26, .46, g0)) * ss(4500, 4900, h)
        if c < 32:
            h = carve(h, X, Z, c, w, .125, ice, 300, flute=.35)
        h = peak(h, X, Z, tops, 130.); blue = np.zeros_like(h)
        if c < 32:
            h, blue = crevasses(h, X, Z, c, ice * ss(.10, .28, g0) * .8, (.45, 1), 78. if c > 2 else 50., 7., .08)
        out.append((cx, cz, c, h, blue, ice))
    return out


def montblanc(src):
    D = Gray(os.path.join(src, 'mb.png')); i = np.unravel_index(D.a[470:530, 470:530].argmax(), (60, 60)); D0 = ((i[1] - 30) * 49.6, (i[0] - 30) * 49.6)
    R = lambda X, Z: D(X + D0[0], Z + D0[1]); tops = [(0, 0, 4808)]; out = []; gp = (-250., -3550.)                # 보송 빙하의 갈라지는 곳(라 종크시옹) 부근
    for cx, cz, c, w in ((0, 0, 32, ()), (0, -1700, 8, (210, 100, 48)), (*gp, 2, (100, 48, 23, 11, 5.5))):
        X, Z = grid(cx, cz, c); d = R(X, Z); h = sharpen(d, c, tops, k=.35); g0 = slope(ni.gaussian_filter(d, 90 / c), c)[2]
        hi = ss(2150, 2700, h); ice = np.clip((1 - ss(.50, .72, g0)) * hi + ss(3900, 4250, h) * (1 - ss(.8, 1.1, g0)), 0, 1)
        if c < 32:
            h = carve(h, X, Z, c, w, .12, ice, 500)
        h = peak(h, X, Z, tops, 400.); blue = np.zeros_like(h)
        if c < 32:
            fl = (-.25, -1.); m = ice * ss(.22, .50, g0) * (1 - ss(3950, 4250, h)); h = mix(h, ni.gaussian_filter(h, 24 / c), ice * .8)
            h, a = (h, 0) if c > 2 else seracs(h, X, Z, m * ss(.42, .56, g0), 41, 24., 13.)
            h, b = crevasses(h, X, Z, c, m, fl, 74. if c > 2 else 48., 11. if c > 2 else 20., .13); blue = np.maximum(a, b)
        out.append((cx, cz, c, h, blue, ice))
    return out


def annapurna(src):
    """재구성. 봉우리 자리와 높이는 실제 값, 그 사이의 능선과 벽은 만든 것"""
    la, lo = 28.5961, 83.8203; kx, kz = 111320 * np.cos(np.radians(la)), 110950
    P = {k: ((x - lo) * kx, -(y - la) * kz, e) for k, (y, x, e) in dict(A1=(28.5961, 83.8203, 8091), C=(28.5948, 83.8290, 8051), E=(28.5935, 83.8370, 8010), F=(28.5720, 83.7980, 7647), RN=(28.5880, 83.8680, 7485),
         GD=(28.6020, 83.9030, 7150), GP=(28.6070, 83.9650, 7455), A3=(28.5850, 83.9900, 7555), TI=(28.6840, 83.8360, 7134), NS=(28.6400, 83.7300, 6839), NN=(28.6860, 83.7480, 7061), AS=(28.5330, 83.8060, 7219), HI=(28.4350, 83.8490, 6441), MA=(28.4950, 83.9490, 6993), GS=(28.6350, 83.8730, 6400), NW=(28.6250, 83.7900, 6250)).items()}
    E = [('A1', 'C', 60), ('C', 'E', 50), ('E', 'RN', 430), ('RN', 'GD', 330), ('GD', 'GP', 420), ('GP', 'A3', 350), ('A1', 'F', 420), ('F', 'AS', 700), ('AS', 'HI', 900), ('A3', 'MA', 1300), ('NS', 'NN', 500), ('NN', 'TI', 800), ('F', 'NW', 900), ('NW', 'NS', 700), ('GD', 'GS', 300), ('GS', 'TI', 700)]
    SP = [((0, 0), (-520, -3600), 5050), ((240, -40), (900, -3500), 5000), ((1640, 290), (2300, -3300), 5000), ((-1100, 1500), (-2500, -1500), 5200), ((0, 0), (300, 3600), 4700), ((1640, 290), (1900, 3800), 4600)]
    out = []
    for cx, cz, c, w in ((0, 0, 32, ()), (200, -1900, 8, (1500, 700, 330, 150, 70, 36)), (150, -650, 2, (1500, 700, 330, 150, 70, 33, 15, 7))):
        X, Z = grid(cx, cz, c); wx, wz = X + fbm(X / 2600, Z / 2600, 4, 1) * 420 + fbm(X / 420, Z / 420, 3, 5) * 60, Z + fbm(X / 2600, Z / 2600, 4, 2) * 420 + fbm(X / 420, Z / 420, 3, 6) * 60
        near = np.exp(-(np.hypot(X, Z) / 700) ** 2); wx, wz = mix(wx, X, near), mix(wz, Z, near)
        h = 3650 + ridged(wx / 5200 + 3, wz / 5200, 5, 11) * 1700 + fbm(X / 900, Z / 900, 3, 13) * 90; h = mix(h, 4650 + fbm(X / 700, Z / 700, 3, 14) * 40, np.exp(-((X - 500) / 2300) ** 4 - ((Z + 4700) / 1500) ** 4))
        def seg(a, b, ya, yb, sag, h, k):
            vx, vz = b[0] - a[0], b[1] - a[1]; L = vx * vx + vz * vz; t = np.clip(((wx - a[0]) * vx + (wz - a[1]) * vz) / L, 0, 1); d = np.hypot(wx - a[0] - vx * t, wz - a[1] - vz * t)
            y = ya + (yb - ya) * t - sag * 4 * t * (1 - t) + ridged(t * np.sqrt(L) / 520, 0 * t + sag, 3, 9) * 60 * np.sin(np.pi * t)
            drop = (1 - np.exp(-d / 900)) * 900 * k + d * .52 * k
            return np.logaddexp(h / 55, (y - drop) / 55) * 55
        for a, b, s in E:
            h = seg(P[a], P[b], P[a][2], P[b][2], s, h, 1.28)
        for a, b, y in SP:
            h = seg(a, b, 7900 if abs(a[0]) < 300 else 7600, y, 260, h, 1.05)
        # 북벽 중간의 낫 모양 얼음 벽(시클)과 아래 눈밭
        r = np.hypot(X - 250, Z + 300); ang = np.arctan2(-(Z + 300), X - 250); sick = np.exp(-((r - 980) / 120) ** 2) * ss(.5, 1.0, ang) * (1 - ss(2.3, 2.8, ang)); h = h + sick * 95
        g0 = slope(ni.gaussian_filter(h, 70 / c), c)[2]; ice = np.clip((1 - ss(.30, .55, g0)) * ss(4300, 4800, h) + sick * .7, 0, 1)
        h = carve(h, X, Z, c, w if c < 32 else (1500, 700, 330), .125 if c < 32 else .14, ice, 700, flute=.9)
        h = peak(h, X, Z, [P['A1'], P['C'], P['E']], 120.); blue = np.zeros_like(h)
        if c < 32:
            h, blue = crevasses(h, X, Z, c, ice * ss(.10, .30, g0), (0, -1), 72. if c > 2 else 50., 10., .11); blue = np.maximum(blue, ss(.45, .9, sick) * ss(.9, 1.4, slope(h, c)[2]))
        out.append((cx, cz, c, h, blue, ice))
    return out


def ll(D, lat, lon):
    return ((lon - D.lo) * D.kx, -(lat - D.la) * D.kz)


def spine(h, X, Z, P, side=1.05, seed=81):
    """위성 자료가 뭉갠 칼날 능선을 되살린다. P = [(x, z, 해발)] 을 잇는 등마루"""
    for (x0, z0, y0), (x1, z1, y1) in zip(P, P[1:]):
        vx, vz = x1 - x0, z1 - z0; t = np.clip(((X - x0) * vx + (Z - z0) * vz) / (vx * vx + vz * vz), 0, 1); q = np.hypot(X - x0 - vx * t, Z - z0 - vz * t); d = np.abs(q + fbm(X / 30, Z / 30, 2, seed) * 2.5)
        h = np.maximum(h, y0 + (y1 - y0) * t - np.maximum(d - 2.2, 0) * side - np.maximum(d - 70, 0) * .7)
    return h


# ───────── 그늘과 지평선 ─────────
def half(a):
    return a.reshape(M, N // M, M, N // M).mean((1, 3))


def sampler(L):
    def f(X, Z):
        r = None
        for cx, cz, c, h in L:
            u, v = (X - cx) / c + N / 2 - .5, (Z - cz) / c + N / 2 - .5; s = ni.map_coordinates(h, [v, u], order=1, mode='nearest')
            if r is None:
                r = s
            else:
                e = np.maximum(np.abs(u - N / 2), np.abs(v - N / 2)); r = mix(s, r, ss(N * .44, N * .49, e))
        return r
    return f


def horizon(f, cx, cz, c, h, az, far=15000, n=64):
    X, Z = grid(cx, cz, c); X, Z, y = half(X), half(Z), half(h); dx, dz = np.sin(np.radians(az)), -np.cos(np.radians(az)); t = np.zeros_like(y)
    d = c * 1.6
    k = (far / d) ** (1 / (n - 1))
    for i in range(n):
        t = np.maximum(t, (f(X + dx * d, Z + dz * d) - y - c * .12) / d); d *= k
    return np.clip(t, 0, 2)


def occlusion(f, cx, cz, c, h):
    X, Z = grid(cx, cz, c); X, Z, y = half(X), half(Z), half(h); A = 0
    for a in range(10):
        t = np.zeros_like(y); d = c * 1.5; dx, dz = np.cos(a * np.pi / 5), np.sin(a * np.pi / 5)
        for _ in range(13):
            t = np.maximum(t, (f(X + dx * d, Z + dz * d) - y) / d); d *= 1.75
        A = A + 1 - t / np.sqrt(1 + t * t)
    return A / 10


def pack(path, head, planes):
    z = zlib.compress(b''.join(planes), 9); j = json.dumps(head, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(b'ALP1' + struct.pack('<I', len(j)) + j + z)
    print('%-34s %5.0f KB' % (os.path.basename(path), os.path.getsize(path) / 1024))


def u8(a):
    return (np.clip(a, 0, 1) * 255 + .5).astype('u1')


def residual(q):
    """위·왼쪽·왼쪽 위로 짐작한 값과의 차이(65536 나머지)"""
    a = q.astype('i4'); p = np.zeros_like(a); p[1:, 1:] = a[:-1, 1:] + a[1:, :-1] - a[:-1, :-1]; p[0, 1:] = a[0, :-1]; p[1:, 0] = a[:-1, 0]
    d = ((a - p + 32768) & 65535).astype('u2'); return (d >> 8).astype('u1').tobytes() + (d & 255).astype('u1').tobytes()


META = {}
WORKS = dict(everest=(everest, dict(morning=78, day=122, gold=304)), k2=(k2, dict(dusk=258)), montblanc=(montblanc, dict(day=248)), annapurna=(annapurna, dict(dusk=292)))
SRC = dict(everest='NASA SRTM 1″', k2='NASA SRTM 1″', montblanc='EU-DEM (Copernicus)', annapurna='')


def main():
    p = argparse.ArgumentParser(); p.add_argument('--src', required=True); p.add_argument('--out', required=True); p.add_argument('--only', default=''); p.add_argument('--preview'); a = p.parse_args(); os.makedirs(a.out, exist_ok=True)
    for name in (a.only.split(',') if a.only else WORKS):
        META.clear(); fn, suns = WORKS[name]; T = fn(a.src); f = sampler([t[:4] for t in T]); head = dict(v=1, name=name, n=N, m=M, src=SRC[name], levels=[], **META); P = []; S = {k: [] for k in suns}
        for cx, cz, c, h, blue, ice in T:
            lo, hi = float(h.min()), float(h.max()); st = {1: .04, 2: .08, 8: .25}.get(c, .8); P.append(residual(np.round((h - lo) / st).astype('u2')))
            gx, gz, g = slope(ni.gaussian_filter(h, 1.2), c); cv = ni.gaussian_filter(h, 22 / c if c < 22 else 1) - h
            snow = np.clip(1 - ss(.95, 1.55, g - np.clip(cv / 14, -.45, .55) - .25 * fbm(grid(cx, cz, c)[0] / 130, grid(cx, cz, c)[1] / 130, 4, 17)) + ice * .5, 0, 1)
            P += [(u8(ni.gaussian_filter(occlusion(f, cx, cz, c, h), .6)) & 254).tobytes(), u8(half(blue)).tobytes(), u8(half(snow)).tobytes()]
            for k, az in suns.items():
                S[k].append((u8(np.sqrt(ni.gaussian_filter(horizon(f, cx, cz, c, h, az), .6) / 2)) & 254).tobytes())
            head['levels'].append(dict(x=round(cx, 2), z=round(cz, 2), c=c, lo=round(lo, 3), st=st)); print(name, c, 'm', round(lo), round(hi), 'z%', round(float(ice.mean()), 2))
            if a.preview:
                from PIL import Image
                os.makedirs(a.preview, exist_ok=True); az = np.radians(list(suns.values())[0]); n = 1 / np.sqrt(1 + gx * gx + gz * gz); l = np.clip((-gx * np.sin(az) * .8 + gz * np.cos(az) * .8 + .6) * n, 0, 1); Image.fromarray(u8(l * (.5 + .5 * snow))).save(os.path.join(a.preview, '%s_%d.png' % (name, c)))
        pack(os.path.join(a.out, name + '.alp'), head, P)
        for k, az in suns.items():
            pack(os.path.join(a.out, '%s.%s.sun' % (name, k)), dict(v=1, name=name, m=M, az=az, n=len(T)), S[k])


if __name__ == '__main__':
    main()
