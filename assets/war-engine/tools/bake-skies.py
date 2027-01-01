#!/usr/bin/env python3
"""War Engine 하늘 파노라마(4096×1024, 위쪽 반구). 가로 = 방위각, 세로 = (고도/90°)^.625. 값 = sqrt(밝기)
   python3 bake-skies.py <나갈 폴더> [이름...]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
N = 1024; W, H = 4096, 1024
def noise(f0, oct, p, seed):
    a = np.zeros((N, N)); amp = 1; r = np.random.default_rng(seed)
    for o in range(oct):
        f = f0 * 2 ** o
        if f > N // 2: break
        g = r.normal(0, 1, (f, f)); z = ndi.zoom(np.pad(g, 3, mode='wrap'), N / f, order=3, mode='grid-wrap', grid_mode=True); k = int(round(3 * N / f)); a += amp * z[k:k + N, k:k + N]; amp *= p
    a -= a.mean(); return (a / a.std()).astype('float32')
def samp(T, x, y): return ndi.map_coordinates(T, [(y % 1) * N, (x % 1) * N], order=1, mode='grid-wrap').reshape(x.shape)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
v = 1 - (np.arange(H) + .5) / H; el = np.power(v, 1 / .625) * np.pi / 2; az = ((np.arange(W) + .5) / W - .5) * 2 * np.pi
AZ, EL = np.meshgrid(az, el); D = np.stack([np.cos(EL) * np.cos(AZ), np.sin(EL), np.cos(EL) * np.sin(AZ)], -1).astype('float32')
def clouds(h, sc, off, T, T2, cov, soft, sun, steps, ext, warp=.05):
    """평면 구름층: 덮임, 해 쪽으로 몇 걸음 나아가며 그늘을 잰다"""
    y = np.maximum(D[..., 1], 0) + .045; px, pz = D[..., 0] / y * sc + off, D[..., 2] / y * sc + off * 1.7
    wx, wz = samp(T2, px * .7, pz * .7) * warp, samp(T2, px * .7 + .37, pz * .7 + .11) * warp
    den = lambda a, b: ss(cov, cov + soft, samp(T, a + wx, b + wz) + .38 * samp(T2, a * 3.1, b * 3.1))
    d = den(px, pz); acc = 0; L = np.array([sun[0], sun[2]]) / max(sun[1], .12) * h * sc
    for i in range(1, steps + 1): acc = acc + den(px + L[0] * i / steps, pz + L[1] * i / steps) * (1.0 / steps)
    return d, np.exp(-acc * ext), np.exp(-acc * ext * .3)
nrm = lambda a: np.array(a, float) / np.linalg.norm(a)
def save(n, c): Image.fromarray((np.clip(np.sqrt(np.maximum(c, 0)), 0, 1) * 255 + np.random.default_rng(1).random(c.shape) * .9).clip(0, 255).astype('uint8')).save(f'{sys.argv[1]}/sky-{n}.webp', quality=84, method=6)
up = D[..., 1:2]
def day():
    sun = nrm([-.55, .62, -.45]); c = (D @ sun)[..., None]; base = np.array([.10, .235, .47]) * (1 - up) ** 1.2 * 1.0 + np.array([.045, .115, .30]) * (1 - (1 - up) ** 1.2); hz = np.exp(-up * 9); base = base * (1 - hz) + np.array([.40, .47, .52]) * hz; base += np.array([1, .9, .7]) * (np.clip(c, 0, 1) ** 40 * .22 + np.clip(c, 0, 1) ** 6 * .05)
    T, T2 = noise(5, 7, .52, 7), noise(9, 7, .56, 8); d, t, t2 = clouds(.30, .16, .13, T, T2, .38, .85, sun, 7, 2.0); d, t, t2 = d[..., None], t[..., None], t2[..., None]
    col = np.array([1.0, .95, .86]) * (.14 + .80 * t) + np.array([.20, .25, .33]) * (.5 + .5 * t2); col *= .80; col += np.clip(c, 0, 1) ** 12 * .5 * (1 - d) * t; d = d * (1 - np.exp(-up * 26) * .55)
    d2, a, b = clouds(.1, .045, .7, noise(4, 7, .6, 17), T2, .2, 1.9, sun, 3, .8); d2 = d2[..., None] * .42; base = base * (1 - d2) + np.array([.62, .65, .68]) * d2
    o = base * (1 - d) + col * d; hz = np.exp(-up * 13) * .8; save('day', (o * (1 - hz) + np.array([.47, .52, .55]) * hz))
def over(n, sun, zen, hor, bright, glow, gc, seed, con):
    c = (D @ nrm(sun))[..., None]; T, T2 = noise(4, 8, .56, seed), noise(8, 7, .6, seed + 1); d, t, t2 = clouds(.35, .20, .31, T, T2, -.55, 2.1, nrm(sun), 6, 2.1, .09); e, s, _ = clouds(.2, .075, .77, noise(5, 7, .55, seed + 2), T2, -.2, 1.6, nrm(sun), 5, 1.8, .06); d, t, e, s = d[..., None], t[..., None], e[..., None], s[..., None]
    k = (1 - up) ** 2.4; o = np.array(zen) * (1 - k) + np.array(hor) * k; o = o * (1 + con * (t - .42) * 1.5) * (1 - con * .55 * (d - .5)) * (1 + con * .8 * (s - .5) * e); o = o * bright + np.array(gc) * glow * (np.clip(c, 0, 1) ** 5 * .5 + np.clip(c, 0, 1) ** 26 * 1.0) * (.35 + .9 * t) * np.exp(-up * 2.2); hz = np.exp(-up * 15) * .7; save(n, o * (1 - hz) + (np.array(hor) * bright * 1.05 + np.array(gc) * glow * .5 * np.clip(c, 0, 1) ** 4) * hz)
S = dict(day=day, channel=lambda: over('channel', [-.6, .5, -.62], [.155, .170, .180], [.335, .345, .335], 1, .16, [1, .93, .8], 31, .58), winter=lambda: over('winter', [.55, .16, -.8], [.145, .155, .175], [.300, .285, .270], 1, .55, [1, .62, .36], 53, .85), dawn=lambda: over('dawn', [.86, .10, .5], [.060, .078, .105], [.145, .165, .190], 1, .62, [1, .56, .30], 71, 1.05))
for n in sys.argv[2:] or S: S[n]()
