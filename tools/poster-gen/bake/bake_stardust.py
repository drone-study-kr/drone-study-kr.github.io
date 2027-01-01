"""별의 먼지 오브젝트 굽기: 별가루로 이루어진 지문 은하 (numpy 만 쓴다)
  python3 bake/bake_stardust.py 3000 objects/fingerprint-galaxy.png

지문 융선은 방향장(중심 2개 · 삼각주 2개인 소용돌이형) 위에서 가버 필터를 되풀이해 길러 낸다. 실제 사람의 지문을 쓰지 않는다."""
import sys
import numpy as np
from PIL import Image

R = int(sys.argv[1]); OUT = sys.argv[2]; rg = np.random.default_rng(20270101)
n = 560; y, x = np.mgrid[0:n, 0:n].astype(float); u = (x - n / 2) / n * 2; v = (y - n / 2) / n * 2       # -1 ~ 1, v 는 아래로
z = u - 1j * v
loops, deltas = [.02 + .10j, -.02 - .10j], [-.66 - .74j, .66 - .74j]
th = np.mod(.5 * (sum(np.angle(z - c) for c in loops) - sum(np.angle(z - d) for d in deltas)), np.pi)
# 가버 필터 묶음
K, lam, sg = 40, 14.0, 6.0; half = 20; gy, gx = np.mgrid[-half:half + 1, -half:half + 1].astype(float); H = []
for k in range(K):
    a = k * np.pi / K + np.pi / 2; pr = gx * np.cos(a) - gy * np.sin(a); g = np.exp(-(gx ** 2 + gy ** 2) / 2 / sg ** 2) * np.cos(2 * np.pi * pr / lam); g -= g.mean()
    pad = np.zeros((n, n)); pad[:2 * half + 1, :2 * half + 1] = g; H.append(np.fft.rfft2(np.roll(pad, (-half, -half), (0, 1))))
idx = np.round(th / np.pi * K).astype(int) % K
f = rg.normal(0, 1, (n, n)) * .05
for it in range(46):
    F = np.fft.rfft2(f); o = np.zeros((n, n))
    for k in range(K):
        m = idx == k
        if m.any(): o[m] = np.fft.irfft2(F * H[k], (n, n))[m]
    f = np.tanh(o / (np.abs(o).mean() * 1.2 + 1e-9))
big = np.asarray(Image.fromarray(f.astype('f4')).resize((R, R), Image.BICUBIC))
Y, X = np.mgrid[0:R, 0:R].astype('f4'); U = (X - R / 2) / R * 2; V = (Y - R / 2) / R * 2
def smooth(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(c, s):
    o = np.zeros((R, R), 'f4'); w = 1.
    for k in range(5):
        q = np.random.default_rng(s + k).random((c * 2 ** k + 3,) * 2).astype('f4'); o += w * np.asarray(Image.fromarray(q).resize((R, R), Image.BICUBIC)); w *= .55
    return (o - o.min()) / (o.max() - o.min())
E0 = np.sqrt((U / .66) ** 2 + ((V - .0) / .90) ** 2); nz = noise(5, 5); edge = E0 + (nz - .5) * .42             # 손가락 끝 모양, 가장자리는 흩어진다
ridge = smooth(-.10, .75, big); finger = 1 - smooth(.70, 1.02, edge); rad = np.sqrt((U / .78) ** 2 + V ** 2)
core = np.exp(-(rad / .115) ** 2); halo = np.exp(-(rad / .36) ** 1.5); cloud = noise(4, 31)
# 색: 중심 흰빛 → 금빛 → 보랏빛
def ramp(t, st):
    t = np.clip(t, 0, 1); o = np.zeros(t.shape + (3,), 'f4')
    for c in range(3): o[..., c] = np.interp(t, [s[0] for s in st], [s[1][c] for s in st])
    return o
pal = ramp(rad, [(0, (1, .96, .86)), (.16, (1, .84, .50)), (.48, (1, .66, .28)), (.72, (.86, .47, .50)), (.95, (.58, .44, .86))])
img = pal * (ridge * finger * (.34 + .95 * halo) )[..., None]
img += np.array([1, .70, .34], 'f4') * (halo * .15 * (.4 + 1.1 * cloud))[..., None] * (1 - smooth(.5, 1.0, rad))[..., None] + np.array([.46, .33, .74], 'f4') * (np.exp(-(rad / .62) ** 3) * .11 * cloud)[..., None]
# 융선 위의 별가루: 점을 뿌려 더한다
def splat(px, py, col, sz):
    global img
    for s in np.unique(sz):
        m = sz == s; r = int(np.ceil(s * 3)); ky, kx = np.mgrid[-r:r + 1, -r:r + 1]; k = np.exp(-(kx ** 2 + ky ** 2) / 2 / s ** 2)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                w = k[dy + r, dx + r]
                if w < .03: continue
                yy, xx = py[m] + dy, px[m] + dx; ok = (yy >= 0) & (yy < R) & (xx >= 0) & (xx < R); np.add.at(img, (yy[ok], xx[ok]), col[m][ok] * w)
sc = R / 3000; N = 900000; px = rg.integers(0, R, N); py = rg.integers(0, R, N); keep = rg.random(N) < (ridge * finger * (.35 + .65 * halo))[py, px]; px, py = px[keep], py[keep]; N = len(px)
b = rg.pareto(2.6, N) * .28 + .06; splat(px, py, (pal[py, px] * .7 + .3) * np.clip(b, 0, 1.7)[:, None], np.round(rg.choice([.8, 1.1, 1.5], N, p=[.6, .3, .1]) * sc, 2))
N = 70000; a = rg.uniform(0, 2 * np.pi, N); q = rg.normal(.86, .15, N); px = ((np.cos(a) * q * .66 + 1) * R / 2).astype(int); py = ((np.sin(a) * q * .90 + 1) * R / 2).astype(int)      # 둘레로 흩어지는 가루
ok = (px > 9) & (py > 9) & (px < R - 9) & (py < R - 9); px, py = px[ok], py[ok]; N = len(px); splat(px, py, pal[py, px] * np.clip(rg.pareto(2.4, N) * .25 + .04, 0, 1.3)[:, None], np.round(rg.choice([.8, 1.2, 1.9], N, p=[.6, .32, .08]) * sc, 2))
N = 160; a = rg.uniform(0, 2 * np.pi, N); q = np.sqrt(rg.random(N)) * .95; px = ((np.cos(a) * q * .7 + 1) * R / 2).astype(int); py = ((np.sin(a) * q * .92 + 1) * R / 2).astype(int); splat(px, py, (pal[py, px] * .4 + .6) * 1.2, np.round(rg.choice([3, 4.5, 6.5], N, p=[.6, .3, .1]) * sc, 2))
img += np.array([1, .93, .78], 'f4') * (core * 1.25 + np.exp(-(rad / .035) ** 2) * 1.4)[..., None]
img += np.array([1, .86, .6], 'f4') * (np.exp(-(V / .004) ** 2) * np.exp(-(U / .26) ** 2) * .45)[..., None]        # 중심의 가로 빛줄기
# 번짐
sm = Image.fromarray((np.clip(img, 0, 2) * 127).astype('u1')).resize((R // 8, R // 8), Image.BOX)
from PIL import ImageFilter
for r, g in ((5, .22), (18, .20)): img += np.asarray(sm.filter(ImageFilter.GaussianBlur(r * sc)).resize((R, R), Image.BICUBIC)).astype('f4') / 127 * g
img = 1 - np.exp(-img * 1.25)
e = np.minimum(np.minimum(X, R - 1 - X), np.minimum(Y, R - 1 - Y)) / R; img *= smooth(0, .05, e)[..., None]
g = img.mean(-1, keepdims=True); img = np.clip(g + (img - g) * 1.28, 0, 1); al = img.max(-1); rgb = img / np.maximum(al, 1e-4)[..., None]                                                  # 빛만 있는 그림 → 투명도
Image.fromarray((np.dstack([rgb, al]) * 255 + .5).clip(0, 255).astype('u1'), 'RGBA').save(OUT); print(OUT, R)
