#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""USAN_ALPINE 바위·굳은 눈의 세부 그림 → assets/alpine-engine/detail.webp   (python3 bake_detail.py --out ../detail.webp)
2048×2048, 이어 붙는 그림. R·G = 기울기(x, y), B = 밝기(갈라진 틈은 어둡다). 층리, 갈라진 면, 부스러기를 겹쳐 만든 것이고 사진을 쓰지 않는다"""
import argparse
import numpy as np
from scipy import ndimage as ni
N = 2048


def h(i, j, p, s):
    n = ((i % p).astype(np.int64) * 374761393 + (j % p).astype(np.int64) * 668265263 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777216.


def gn(x, y, p, s):
    X, Y = np.floor(x), np.floor(y); fx, fy = x - X, y - Y; u, v = fx ** 3 * (fx * (fx * 6 - 15) + 10), fy ** 3 * (fy * (fy * 6 - 15) + 10)
    def g(a, b):
        t = h(X + a, Y + b, p, s) * 2 * np.pi; return np.cos(t) * (fx - a) + np.sin(t) * (fy - b)
    return ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v) * 1.5


def fbm(U, V, p, o, s, g=.5):
    r, a = 0, 1.
    for i in range(o):
        r = r + gn(U * (p << i), V * (p << i), p << i, s + i * 7) * a; a *= g
    return r


def plates(U, V, px, s, wx, wy):
    """갈라진 면: 칸마다 기울기와 높이가 다른 조각, 그리고 조각 사이의 틈"""
    x, y = U * px + wx, V * px + wy; X, Y = np.floor(x), np.floor(y); f1 = np.full(x.shape, 9.); f2 = f1.copy(); H = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cy = X + a, Y + b; dx, dy = cx + h(cx, cy, px, s) - x, cy + h(cx, cy, px, s + 1) - y; d = np.abs(dx) * .8 + np.abs(dy) * 1.1 + np.hypot(dx, dy) * .4; z = h(cx, cy, px, s + 2) + dx * (h(cx, cy, px, s + 3) - .5) * 1.5 + dy * (h(cx, cy, px, s + 4) - .5) * 1.1
            c = d < f1; f2 = np.where(c, f1, np.minimum(f2, d)); H = np.where(c, z, H); f1 = np.where(c, d, f1)
    return H, np.clip(1 - (f2 - f1) / .085, 0, 1)


def main():
    from PIL import Image
    p = argparse.ArgumentParser(); p.add_argument('--out', required=True); a = p.parse_args(); t = (np.arange(N) + .5) / N; U, V = np.meshgrid(t, t)
    wx, wy = fbm(U, V, 4, 5, 3) * .55, fbm(U, V, 4, 5, 9) * .55; A, c1 = plates(U, V, 9, 20, wx * 2, wy * 2); B, c2 = plates(U, V, 27, 40, wx * 3, wy * 3); C, c3 = plates(U, V, 80, 60, wx * 4, wy * 4)
    bed = np.sin((V * 26 + fbm(U, V, 3, 5, 31) * 1.7) * 2 * np.pi); bed = np.sign(bed) * np.abs(bed) ** .6
    hgt = A * 20 + B * 8.5 + C * 2.6 + bed * 2.6 + fbm(U, V, 6, 8, 70, .56) * 9 - c1 * 9 - c2 * 4.2 - c3 * 1.3 + ni.gaussian_filter(np.random.default_rng(5).random((N, N)), .8, mode='wrap') * 1.6
    gx, gy = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * .5, (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * .5; occ = np.clip((ni.gaussian_filter(hgt, 14, mode='wrap') - hgt) / 16, -.35, .6)
    b = .56 + (A - .5) * .20 + (B - .5) * .16 + (C - .5) * .10 + fbm(U, V, 5, 8, 90, .6) * .17 - occ * .42 - c1 * .18 - c2 * .11 - c3 * .05; im = np.stack([.5 + np.clip(gx * .24, -.5, .5), .5 + np.clip(gy * .24, -.5, .5), np.clip(b, 0, 1)], -1)
    Image.fromarray((im * 255 + .5).astype('u1')).save(a.out, quality=82, method=6); import os; print(os.path.getsize(a.out) // 1024, 'KB', im.mean((0, 1)), im.std((0, 1)))


if __name__ == '__main__':
    main()
