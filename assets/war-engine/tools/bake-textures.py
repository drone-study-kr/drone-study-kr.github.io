#!/usr/bin/env python3
"""War Engine 재질 무늬. 층마다 두 장: c<n>.webp = 색 배율(가운데 .5) · n<n>.webp = 법선 x, 법선 y, 거칠기
   층 순서는 tools/kit.mjs 의 L 과 같다: 0 도장 강판 · 1 맨 금속 · 2 나무 갑판 · 3 콘크리트 · 4 벽돌 · 5 천 · 6 흙 · 7 무늬 없음(고운 얼룩)
   쓰는 법: python3 bake-textures.py <나갈 폴더>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
N = 1024
out = sys.argv[1]
rs = np.random.default_rng(1944)
def fbm(f0, oct=6, p=.5, seed=0, ax=(1, 1)):
    """타일이 이어지는 잡음"""
    r = np.random.default_rng(seed * 7919 + 13); a = np.zeros((N, N)); amp = 1; tot = 0
    for o in range(oct):
        fx, fy = int(f0 * ax[0] * 2 ** o), int(f0 * ax[1] * 2 ** o)
        if max(fx, fy) > N // 2: break
        g = r.normal(0, 1, (max(1, fy), max(1, fx)))
        z = ndi.zoom(np.pad(g, 3, mode='wrap'), (N / g.shape[0], N / g.shape[1]), order=3, mode='grid-wrap', grid_mode=True)
        oy, ox = int(round(3 * N / g.shape[0])), int(round(3 * N / g.shape[1]))
        a += amp * z[oy:oy + N, ox:ox + N]; tot += amp * amp; amp *= p
    return a / np.sqrt(tot) / .75
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; l = np.sqrt(gx * gx + gy * gy + 1); return -gx / l, -gy / l
def save(i, col, h, k, rough):
    Image.fromarray((np.clip(col, 0, 1) * 255).astype('uint8')).save(f'{out}/c{i}.webp', quality=82, method=6)
    nx, ny = normal(h, k); Image.fromarray((np.clip(np.stack([nx * .5 + .5, ny * .5 + .5, np.clip(rough, 0, 1)], 2), 0, 1) * 255).astype('uint8')).save(f'{out}/n{i}.webp', quality=86, method=6)
g3 = lambda x, t=(1, 1, 1): np.stack([x * t[0], x * t[1], x * t[2]], 2)
Y, X = np.mgrid[0:N, 0:N] / N
def scratches(n, ln, seed, w=1):
    r = np.random.default_rng(seed); a = np.zeros((N, N))
    for _ in range(n):
        x, y, t, l = r.random() * N, r.random() * N, r.normal(0, .5) + (r.random() < .3) * 1.5, r.random() * ln + 10
        s = np.arange(0, l, .5); px, py = (x + np.cos(t) * s).astype(int) % N, (y + np.sin(t) * s + 3 * np.sin(s / 40)).astype(int) % N; a[py, px] = np.maximum(a[py, px], r.random())
    return ndi.gaussian_filter(a, .6 * w, mode='wrap') * 1.6
# 0 도장 강판: 눌린 자국, 세로로 흘러내린 얼룩, 벗겨진 점
big, mid, fine = fbm(3, 5, .55, 1), fbm(12, 5, .6, 2), fbm(96, 3, .6, 3); run = fbm(20, 5, .6, 4, (1, .08)); chip = ss(1.9, 2.2, fbm(48, 4, .62, 5) + .35 * big); sc = scratches(170, 150, 6)
c = .50 + .022 * big + .022 * mid + .018 * fine + .026 * run; col = g3(c, (1, .99, .97)); rust = ss(.8, 1.9, run + .5 * mid)[..., None] * .16; col = col * (1 - rust) + np.array([.46, .33, .23]) * rust; col = col * (1 - .55 * chip[..., None]) + np.array([.30, .26, .24]) * .55 * chip[..., None]; col += sc[..., None] * .09
save(0, col, .6 * big + .35 * mid + .16 * fine - .9 * chip - .5 * sc, 1.1, .50 + .07 * mid + .06 * run + .05 * fine + .12 * chip - .10 * sc)
# 1 맨 금속: 결, 녹, 긁힘
br = fbm(256, 2, .7, 11, (.06, 1)); pit = fbm(64, 4, .7, 12); ru = ss(.1, 1.5, fbm(6, 6, .6, 13)); sc = scratches(420, 220, 14)
col = g3(.50 + .06 * br + .05 * pit) * (1 - .5 * ru[..., None]) + np.stack([.50 + .05 * pit, .38 + .05 * pit, .29 + .04 * pit], 2) * .5 * ru[..., None]; col += sc[..., None] * .16
save(1, col, .35 * br + .7 * pit * (.4 + ru) - .5 * sc, 1.3, .42 + .25 * ru + .06 * pit - .1 * sc)
# 2 나무: 판자 8줄
pl = 8; v = X * pl; k = np.floor(v).astype(int) % pl; f = v - np.floor(v); tone = rs.normal(0, .07, pl)[k]; jn = rs.random(pl)[k]; jy = np.minimum(np.abs(((Y - jn + .5) % 1) - .5), np.abs(((Y - jn - .45 + .5) % 1) - .5)) * N
gr = fbm(64, 4, .65, 21, (1, .05)); gr2 = fbm(10, 5, .55, 22, (1, .12)); gap = np.maximum(ss(.035, .008, np.minimum(f, 1 - f)), ss(3, .8, jy)); st = fbm(4, 5, .6, 23); nail = np.zeros((N, N))
col = np.stack([.52 + .06 * gr + .05 * gr2 + tone, .49 + .06 * gr + .05 * gr2 + tone, .45 + .055 * gr + .045 * gr2 + tone], 2) + .05 * st[..., None]; col *= 1 - .78 * gap[..., None]
save(2, col, .5 * gr + .4 * gr2 + tone * 6 - 6 * gap, .9, .66 + .07 * gr + .06 * st + .2 * gap)
# 3 콘크리트: 거푸집 자국, 구멍, 물자국
a, b2, s2 = fbm(4, 6, .6, 31), fbm(40, 4, .65, 32), fbm(128, 2, .7, 33); hole = ss(1.75, 2.1, fbm(48, 3, .5, 34)); bd = (Y * 6) % 1; seam = ss(.02, .004, np.minimum(bd, 1 - bd)); crack = ss(.05, .012, np.abs(fbm(5, 6, .55, 35))) * ss(.2, .9, fbm(3, 3, .5, 36)); dr = fbm(16, 5, .6, 37, (1, .07))
col = g3(.50 + .05 * a + .04 * b2 + .03 * s2 + .04 * dr, (1.0, .985, .95)); col *= 1 - .5 * hole[..., None] - .28 * seam[..., None] - .55 * crack[..., None]
save(3, col, .5 * a + .5 * b2 + .3 * s2 - 2.5 * hole - 1.6 * seam - 2.4 * crack, 1.1, .82 + .05 * b2 + .04 * a)
# 4 벽돌: 16단 × 8장, 모서리 깨짐
R, B = 16, 8; r = np.floor(Y * R).astype(int); xx = (X + (r % 2) * .5 / B) % 1; cb = np.floor(xx * B).astype(int); fy, fx = Y * R - r, xx * B - cb; w1, w2 = fbm(40, 4, .6, 41) * .018, fbm(40, 4, .6, 42) * .03
ed = np.minimum(np.minimum(fx, 1 - fx) * 2.1 + w1, np.minimum(fy, 1 - fy) + w2); mort = ss(.085, .035, ed); h_ = rs.random((R, B))[r % R, cb % B]; h2 = rs.random((R, B))[r % R, cb % B]; miss = (h2 > .955); ns, nf = fbm(24, 5, .6, 43), fbm(120, 3, .7, 44); soot = ss(-.2, 1.6, fbm(3, 5, .6, 45))
brick = np.stack([.52 + .13 * (h_ - .5), .355 + .11 * (h_ - .5), .30 + .09 * (h_ - .5)], 2) + (.05 * ns + .035 * nf)[..., None]; brick = np.where((h_ > .86)[..., None], brick * .62, brick); mor = np.stack([.50 + .05 * ns, .47 + .05 * ns, .42 + .05 * ns], 2); mort = np.maximum(mort, miss * .8)
col = brick * (1 - mort[..., None]) + mor * mort[..., None]; col *= 1 - .45 * soot[..., None]
save(4, col, (1 - mort) * 5 + .5 * ns + .35 * nf + (h_ - .5) * 1.5 - miss * 5, .75, .84 + .06 * ns)
# 5 천: 짜임과 주름
we = np.sin(X * N * np.pi / 2) * np.sin(Y * N * np.pi / 2); wr = fbm(5, 5, .55, 51, (1, .5)); d = fbm(20, 4, .6, 52); ridge = -np.abs(fbm(4, 4, .5, 53))
save(5, g3(.50 + .035 * we + .06 * wr + .045 * d), .25 * we + 2.2 * wr + 2.6 * ridge, .8, .88 + .04 * d)
# 6 흙 · 진흙 · 잔돌
a, b2, f2 = fbm(5, 6, .62, 61), fbm(30, 5, .65, 62), fbm(160, 2, .8, 63); st = ss(1.2, 1.5, fbm(70, 2, .5, 64))
col = np.stack([.52 + .07 * a + .06 * b2 + .03 * f2, .49 + .07 * a + .06 * b2 + .03 * f2, .44 + .06 * a + .055 * b2 + .03 * f2], 2); col = col * (1 - .4 * st[..., None]) + .62 * .4 * st[..., None]
save(6, col, 1.3 * a + 1.3 * b2 + .5 * f2 + 1.6 * st, 1.3, .84 - .06 * a)
# 7 무늬 없음
a, b2 = fbm(6, 6, .55, 71), fbm(90, 3, .7, 72); save(7, g3(.5 + .035 * a + .03 * b2), .4 * a + .35 * b2, .7, .5 + .06 * a + .05 * b2)
# 지구본 땅결(soil.webp 512×512): 법선 x·y, 틈새 그늘. 영토 색 밑에 깔려 가까이 가도 결이 남는다
r1, r2 = 1 - np.abs(fbm(4, 6, .55, 81)), fbm(9, 6, .6, 82); h = 1.5 * r1 + .8 * r2; nx, ny = normal(h, 3.2); cav = np.clip(.5 + .22 * (h - ndi.gaussian_filter(h, 18, mode='wrap')) + .09 * r2, 0, 1)
Image.fromarray((np.clip(np.stack([nx * .5 + .5, ny * .5 + .5, cav], 2), 0, 1) * 255).astype('uint8')).resize((512, 512), Image.LANCZOS).save(f'{out}/../soil.webp', quality=88, method=6)
