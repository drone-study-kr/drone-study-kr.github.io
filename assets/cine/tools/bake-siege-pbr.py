"""공성 무대(war-cine.js) 석조 · 사막 · 목재 · 천 PBR 텍스처 굽기. 이어 붙여도 이음매가 없다
   python3 assets/cine/tools/bake-siege-pbr.py [assets/cine/tex]
   <이름>-c.webp  색(그늘까지 구워 넣음)          sRGB
   <이름>-n.webp  R,G = 노멀 x,y · B = 거칠기      선형. 노멀 z 는 셰이더가 되살린다"""
import sys, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image
out = sys.argv[1] if len(sys.argv) > 1 else 'assets/cine/tex'
os.makedirs(out, exist_ok=True)
R = np.random.default_rng(1099)


def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')


def noise(n, beta, lo=1, hi=None, st=(1, 1)):
    """주파수에서 만든 잡음(1/f^beta). 저절로 이어진다. st = 세로·가로로 늘이는 비율"""
    f = np.fft.fft2(R.standard_normal((n, n)))
    y = np.fft.fftfreq(n)[:, None] * n * st[0]; x = np.fft.fftfreq(n)[None] * n * st[1]
    k = np.hypot(x, y); k[0, 0] = 1
    g = k ** (-beta) * (k >= lo)
    if hi: g = g * np.exp(-(k / hi) ** 2)
    g[0, 0] = 0
    a = np.fft.ifft2(f * g).real
    return a / a.std()


def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def save(name, col, h, rough, k, ak=1., q=(76, 82)):
    """h 높이(픽셀 단위) → 노멀, 오목한 곳 그늘"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    l = np.sqrt(dx * dx + dy * dy + 1)
    g = blur(h, 1.2); ao = np.clip(1 - ak * (.60 * np.clip(blur(h, 14) - g, 0, None) / 7 + .40 * np.clip(blur(h, 5) - g, 0, None) / 3), .30, 1)
    c = np.clip(col * ao[..., None], 0, 1)
    c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    Image.fromarray((c * 255 + .5).astype('uint8')).save('%s/%s-c.webp' % (out, name), quality=q[0], method=6)
    n = np.stack([-dx / l * .5 + .5, dy / l * .5 + .5, np.clip(rough, 0, 1)], -1)      # 그림의 위 = +v
    Image.fromarray((n * 255 + .5).astype('uint8')).save('%s/%s-n.webp' % (out, name), quality=q[1], method=6, use_sharp_yuv=True)
    print(name, col.shape[:2], os.path.getsize('%s/%s-c.webp' % (out, name)) // 1024, os.path.getsize('%s/%s-n.webp' % (out, name)) // 1024, 'KB', flush=True)


def stone(n=2048):
    """다듬은 석회암: 켜마다 높이와 길이가 다른 돌, 이 빠진 모서리, 줄눈, 물때"""
    yy, xx = np.mgrid[0:n, 0:n].astype('f4')
    warp = noise(n, 1.9, 2, 60) * 2.6; warp2 = noise(n, 1.9, 2, 60) * 2.6
    rows = []; y = 0
    H = R.uniform(.8, 1.25, 11); H = np.round(H / H.sum() * n).astype(int); H[-1] += n - H.sum()
    ids = np.zeros((n, n), 'i4'); d = np.full((n, n), 1e3, 'f4'); k = 0
    X = np.mod(xx + warp, n); Y = np.mod(yy + warp2, n)
    ys = np.concatenate([[0], np.cumsum(H)])
    row = np.clip(np.searchsorted(ys, Y, 'right') - 1, 0, len(H) - 1)
    for r in range(len(H)):
        m = R.integers(5, 8); w = R.uniform(.6, 1.45, m); w = w / w.sum() * n; o = R.uniform(0, n); xs = np.concatenate([[0], np.cumsum(w)])
        s = row == r; xr = np.mod(X[s] - o, n); c = np.clip(np.searchsorted(xs, xr, 'right') - 1, 0, m - 1)
        ex = np.minimum(xr - xs[c], xs[c + 1] - xr); ey = np.minimum(Y[s] - ys[r], ys[r + 1] - Y[s])
        rad = 20.                                                               # 둥글게 닳은 모서리
        qx = np.maximum(rad - ex, 0); qy = np.maximum(rad - ey, 0); d[s] = np.where((ex < rad) & (ey < rad), rad - np.hypot(qx, qy), np.minimum(ex, ey)); ids[s] = k + c; k += m
    tone = R.uniform(0, 1, k)[ids]; hue = R.uniform(0, 1, k)[ids]; lift = R.uniform(-1, 1, k)[ids]; tx = R.uniform(-1, 1, k)[ids]; ty = R.uniform(-1, 1, k)[ids]
    big = noise(n, 1.7, 2, 40); mid = noise(n, 1.35, 8, 400); fine = noise(n, .7, 60); pit = noise(n, 1.0, 30, 260); chip = noise(n, 1.4, 10, 200)
    e = d + chip * 3.4 - 1.5
    face = sm(1.5, 9, e)                                                       # 0 = 줄눈, 1 = 돌 얼굴
    pits = sm(1.5, 2.7, pit) * face
    tool = noise(n, .9, 40, 500, (1, .16)) * sm(.35, .7, hue)                    # 정 자국
    crack = np.exp(-(noise(n, 1.8, 3, 90) / .035) ** 2) * sm(.9, 1.5, noise(n, 1.8, 2, 14)) * face
    h = face * 11 + lift * 2.6 * face + (tx * (X / n - .5) + ty * (Y / n - .5)) * 3 + mid * 1.15 * (.5 + .5 * face) + fine * .42 + tool * .5 - pits * 5 - crack * 6 + big * 1.0
    base = np.stack([.47 + .10 * tone, .385 + .085 * tone, .272 + .060 * tone], -1)
    grey = np.array([.36, .345, .315]); base = base * (1 - .55 * sm(.55, 1, hue)[..., None]) + grey * (.55 * sm(.55, 1, hue)[..., None])
    c = base * (1 + .085 * mid + .055 * fine + .10 * big)[..., None]
    stain = sm(.5, 1.9, noise(n, 1.5, 3, 200, (.22, 1)) + .4 * big); c = c * (1 - .36 * stain[..., None] * np.array([.8, .95, 1.08]))
    lich = sm(1.15, 2.1, noise(n, 1.3, 8, 260)) * face; c = c * (1 - .30 * lich[..., None]) + lich[..., None] * .30 * np.array([.46, .43, .33])
    mort = np.array([.330, .272, .200]) * (1 + .16 * fine + .1 * mid)[..., None]
    c = mort * (1 - face[..., None]) + c * face[..., None]; c *= (1 - .55 * pits - .6 * crack)[..., None]
    save('stone', c, h, .80 + .08 * fine * .5 + .10 * (1 - face) - .10 * tone * face + .06 * stain, .30, .85)


def sand(n=2048):
    """다져진 사막 흙: 바람결, 자갈, 갈라진 틈"""
    big = noise(n, 1.9, 1, 14); mid = noise(n, 1.5, 6, 200); fine = noise(n, .8, 60); w = noise(n, 1.9, 1, 10)
    yy = np.mgrid[0:n, 0:n][0] / n
    ph = yy * 2 * np.pi * 26 + w * 2.6 + mid * .25; rip = (np.sin(ph) * .5 + .5) ** 1.6 * sm(-.6, .9, big)
    h = rip * 5.0 + mid * 1.7 + fine * .55 + big * 3
    c = np.stack([.50 + 0 * big, .365 + 0 * big, .225 + 0 * big], -1) * (1 + .10 * big + .09 * mid + .05 * fine + .10 * (rip - .4))[..., None]
    c = c * (1 - .22 * sm(.3, 1.7, noise(n, 1.7, 2, 60))[..., None] * np.array([.7, .95, 1.15]))
    rg = np.full((n, n), .93)
    for size, cnt in ((3.2, 5200), (6.5, 1500), (11, 170), (18, 22)):              # 자갈
        for _ in range(cnt):
            r = size * R.uniform(.6, 1.35); q = int(r * 1.7) + 3; cx, cy = R.integers(0, n, 2); a = R.uniform(0, 3.14); s = R.uniform(.55, .95)
            y, x = np.mgrid[-q:q + 1, -q:q + 1].astype('f4'); u = (x * np.cos(a) + y * np.sin(a)) / r; v = (-x * np.sin(a) + y * np.cos(a)) / (r * s)
            t = np.arctan2(v, u); rr = np.hypot(u, v) * (1 + .13 * np.sin(3 * t + a * 9) + .08 * np.sin(5 * t + a * 5)); m = sm(1.04, .86, rr)
            iy = np.mod(np.arange(cy - q, cy + q + 1), n)[:, None]; ix = np.mod(np.arange(cx - q, cx + q + 1), n)[None]
            dome = np.sqrt(np.clip(1 - rr * rr * .92, 0, 1)) * r * .62
            sh = np.exp(-np.clip(np.hypot(u - .32, v - .32) - .75, 0, 9) ** 2 * 7) * (1 - m); c[iy, ix] *= (1 - .42 * sh)[..., None]
            k = R.uniform(.72, 1.3); col = np.array([.44, .365, .275]) * k if R.random() < .7 else np.array([.31, .285, .26]) * k
            c[iy, ix] = c[iy, ix] * (1 - m[..., None]) + col * (m * (1 + .10 * R.standard_normal()))[..., None]; h[iy, ix] = h[iy, ix] * (1 - m) + (h[iy, ix] * .35 + dome) * m; rg[iy, ix] -= .14 * m
    cr = np.abs(noise(n, 1.7, 3, 60)); ck = np.exp(-(cr / .028) ** 2) * sm(.5, 1.3, -big); h -= ck * 4; c *= (1 - .45 * ck)[..., None]
    save('sand', c, h, rg + .03 * fine, .30, .55)


def wood(n=1024):
    """거친 널빤지: 세로 결(그림의 위아래가 결 방향), 널 여섯 장, 옹이와 못"""
    x = np.mgrid[0:n, 0:n][1]; m = 6; w = n / m; i = (x // w).astype(int).clip(0, m - 1); ex = np.minimum(x - i * w, (i + 1) * w - x)
    tone = R.uniform(0, 1, m)[i]; g1 = noise(n, 1.1, 3, 400, (1, .055)); g2 = noise(n, .8, 20, 500, (1, .05)); big = noise(n, 1.8, 1, 20); off = R.uniform(-1, 1, m)[i]
    # 결을 가로로 촘촘하게: st 는 (세로, 가로) 주파수 배율이므로 축을 바꾼다
    g1 = noise(n, 1.1, 3, 400, (9, .5)); g2 = noise(n, .75, 20, 700, (12, .6)); split = sm(1.7, 2.6, noise(n, 1.2, 6, 300, (10, .5)))
    gap = sm(1, 7, ex + g1 * .7); h = gap * 9 + off * 1.6 + g1 * 1.5 + g2 * .55 - split * 5
    c = np.stack([.225 + .07 * tone, .150 + .046 * tone, .092 + .030 * tone], -1) * (1 + .20 * g1 + .10 * g2 + .12 * big)[..., None]
    gr = sm(.2, 1.6, big + .6 * g1)[..., None] * .34; c = c * (1 - gr) + np.array([.225, .200, .170]) * gr                     # 볕에 바랜 회색
    for k in range(m):
        for _ in range(2):                                                    # 옹이
            cx = (k + R.uniform(.28, .72)) * w; cy = R.uniform(0, n); y, xx = np.mgrid[0:n, 0:n]; dy = np.mod(y - cy + n / 2, n) - n / 2; q = np.hypot((xx - cx) / 13, dy / 21); z = np.exp(-q ** 2)
            c = c * (1 - .62 * z)[..., None]; h += np.sin(q * 7) * np.exp(-q * .9) * 1.2
        for cy in (n * .06, n * .56):                                         # 쇠못
            for sx in (.2, .8):
                cx = (k + sx) * w; y, xx = np.mgrid[0:n, 0:n]; z = sm(7.5, 5.5, np.hypot(xx - cx, y - cy)); c = c * (1 - z[..., None]) + np.array([.055, .050, .048]) * z[..., None]; h += z * 3
    c *= (.30 + .70 * gap)[..., None] * (1 - .6 * split)[..., None]
    save('wood', c, h, .86 + .05 * g2 - .06 * tone, .36)


def cloth(n=1024):
    """삼베 천막: 씨실과 날실, 얼룩, 바느질 줄"""
    y, x = np.mgrid[0:n, 0:n]; T = 2 * np.pi * 128 / n; a = noise(n, 1.2, 4, 300, (6, .5)); b = noise(n, 1.2, 4, 300, (.5, 6)); big = noise(n, 1.8, 1, 24)
    we = np.sin(x * T + a * .5) * np.sin(y * T + b * .5); h = we * 1.3 + a * .5 + b * .5 + big * 1.8
    seam = np.exp(-((x - n * .5) / 5.) ** 2); st = seam * (np.sin(y * T * .5) > 0); h += seam * 2 + st * 1.5
    c = np.stack([.60 + 0 * big, .53 + 0 * big, .41 + 0 * big], -1) * (1 + .055 * we + .06 * a + .06 * b + .08 * big)[..., None]
    dirt = sm(.5, 2.1, noise(n, 1.6, 2, 80) + .3 * big)[..., None]; c = c * (1 - .42 * dirt * np.array([.75, .95, 1.15])); c *= (1 - .22 * seam)[..., None]
    save('cloth', c, h, .92 + .02 * we, .40)


stone(); sand(); wood(); cloth()
