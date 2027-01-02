#!/usr/bin/env python3
"""8종 재질의 그림을 수식으로 굽는다. 외부 사진·내려받은 자료는 0개다.
쓰는 법: python3 assets/usan-materials/tools/bake_textures.py [--only stone,sand] [--sheet 미리보기.jpg]
결과: tex/<크기>/<재질>-c.webp   BaseColor (sRGB)
              <재질>-n.webp   Normal (OpenGL, +Y 가 위)
              <재질>-orm.webp R=AO G=Roughness B=Metalness (glTF 와 같은 차례)
              <재질>-h.webp   높이(재질끼리 섞을 때 쓴다)
      tex/noise.webp          반복을 지우는 큰 얼룩 3층
모든 그림은 좌우·위아래가 이어진다. 높이의 단위는 m 이고, 노멀은 실제 기울기(높이차/거리)에서 나온다."""
import argparse, json, pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

HERE = pathlib.Path(__file__).resolve().parents[1]
N = 2048
SIZES = (2048, 1024, 512)
QUAL = {'c': 74, 'n': 78, 'orm': 64, 'h': 64, 'noise': 84}                    # 그림 종류마다 압축 정도
Y, X = np.mgrid[0:N, 0:N] / N
fx = np.fft.fftfreq(N) * N
FX, FY = np.meshgrid(np.fft.rfftfreq(N) * N, fx)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(seed, lo, hi, slope=1.0, ax=1.0, ay=1.0):
    """주파수 lo~hi(타일 하나에 몇 번) 잡음. slope 가 클수록 부드럽다. ax·ay 로 한 방향으로 늘인다. 평균 0, 표준편차 1"""
    r = np.random.default_rng(seed)
    f = np.hypot(FX * ax, FY * ay)
    with np.errstate(divide='ignore', invalid='ignore'):
        a = np.where((f >= lo) & (f <= hi), f ** -slope, 0)
    a *= np.clip((hi - f) / (hi * .25), 0, 1)
    s = np.fft.irfft2(a * np.exp(2j * np.pi * r.random(f.shape)), s=(N, N))
    return ((s - s.mean()) / s.std()).astype(np.float32)


def warp(a, dx, dy):
    """dx·dy(타일 단위)만큼 밀어 읽는다"""
    return map_coordinates(a, [(Y + dy) * N, (X + dx) * N], order=1, mode='grid-wrap').astype(np.float32)


def cells(seed, n, jx=0, jy=0, k=2, ay=1.0):
    """보로노이: 가장 가까운 점과 그다음 점까지의 거리, 번호. 이음매 없음. ay 로 세로로 눌린 모양"""
    r = np.random.default_rng(seed)
    p = r.random((n, 2)); p[:, 1] *= ay
    q = np.stack([((X + jx) % 1).ravel(), (((Y + jy) % 1) * ay).ravel()], 1)
    d, i = cKDTree(p, boxsize=[1, ay]).query(np.minimum(q, [1 - 1e-9, ay - 1e-9]), k=k, workers=-1)
    return [d[:, j].reshape(N, N).astype(np.float32) for j in range(k)] + [i[:, 0].reshape(N, N), r]


def pebbles(seed, n, size, lo=.5, flat=.55):
    """흩어진 알갱이. (높이 0~1, 번호마다 다른 수)"""
    wx, wy = noise(seed + 1, 4, 60, 1.2) * size * .16, noise(seed + 2, 4, 60, 1.2) * size * .16
    d, _, i, r = cells(seed, n, wx, wy)
    R = size * (lo + (1 - lo) * r.random(n) ** 2)[i]
    t = np.clip(1 - (d / R) ** 2, 0, 1)
    return np.minimum(np.sqrt(t), flat) / flat, r.random(n)[i].astype(np.float32)


def ao_of(h, tile, reach):
    """높이에서 틈의 그늘을 셈한다: 16방향 지평선"""
    px = tile / N; occ = np.zeros_like(h); D = 12
    steps = np.unique(np.geomspace(1, max(2, reach / px), 7).astype(int))
    for a in np.arange(D) * 2 * np.pi / D:
        m = np.zeros_like(h)
        for s in steps:
            m = np.maximum(m, (np.roll(h, (int(round(np.sin(a) * s)), int(round(np.cos(a) * s))), (0, 1)) - h) / (s * px))
        occ += m / np.sqrt(1 + m * m)
    return np.clip(1 - occ / D, 0, 1)


def col(*rgb):
    return np.array(rgb, np.float32) / 255.


def lerp(a, b, t):
    return a + (b - a) * t[..., None]


def U(x):
    """잡음(평균 0) → 0~1"""
    return np.clip(.5 + x * .22, 0, 1)


# ── 재질 8종: (BaseColor sRGB, 높이 m, 거칠기, 금속, 타일 크기 m, AO 거리 m) ──
def stone():
    """풍화한 석회암·사암: 쪼개진 면, 얕은 층, 패인 구멍, 가는 금"""
    a, b, g = noise(11, 2, 40, 1.5), noise(12, 12, 300, 1.15), noise(13, 200, 900, .35)
    w = noise(14, 2, 16, 1.4) * .025
    bed = noise(15, 6, 260, 1.15, ax=7)                                         # 가로 층
    bed = warp(bed, 0 * w, w)
    d1, d2, _, _ = cells(16, 26, noise(17, 2, 60, 1.75) * .020, noise(18, 2, 60, 1.75) * .020)
    crack = 1 - ss(0, .0034, d2 - d1); crack *= ss(.2, 1.3, noise(19, 2, 10, 1))
    f1, f2, fi, r = cells(20, 260, noise(21, 4, 120, 1.2) * .012, noise(22, 4, 120, 1.2) * .012)
    facet = (r.random(260) - .5)[fi] * ss(0, .012, f2 - f1)
    pit = ss(.9, 1.9, noise(23, 40, 260, .8)) * ss(-.4, 1.2, noise(24, 3, 30, 1.2))
    h = .0052 * a + .0026 * b + .0028 * bed + .0044 * facet + .00042 * g - .0060 * pit - .0075 * crack
    t = np.clip(.5 + .15 * a + .12 * bed + .10 * b, 0, 1)
    c = lerp(col(139, 127, 108), col(202, 189, 163), t)
    c = lerp(c, col(165, 138, 102), .55 * ss(.3, 2.0, noise(25, 2, 30, 1.3)))     # 철분 얼룩
    c = lerp(c, col(120, 117, 106), .50 * ss(.6, 2.2, noise(26, 5, 90, 1.1)))     # 회색 때
    c *= (1 + .035 * g - .34 * pit - .46 * crack + .09 * facet)[..., None]
    return c, h, .86 + .035 * g - .05 * a * .5 + .07 * pit, 0 * h, 3.0, .05


def soil():
    """마른 흙길: 뭉친 흙, 자갈, 갈라진 땅, 지푸라기"""
    a, b, g = noise(31, 2, 30, 1.5), noise(32, 20, 420, 1.25), noise(33, 200, 1000, .25)
    d1, d2, i, r = cells(34, 420, noise(35, 4, 130, 1.2) * .012, noise(36, 4, 130, 1.2) * .012)
    crust = ss(-.3, 1.0, noise(37, 2, 14, 1.3)); crack = (1 - ss(0, .0042, d2 - d1)) * crust
    p1, n1 = pebbles(41, 900, .0105); p2, n2 = pebbles(44, 9000, .0036)
    keep = (n1 > .55) * ss(-1.2, .6, noise(47, 2, 18, 1.2)); p1 = p1 * keep; p2 = p2 * (n2 > .45)
    h = .0070 * a + .0030 * b + .0004 * g - .0055 * crack + .0100 * p1 + .0026 * p2
    t = np.clip(.5 + .16 * a + .14 * b + .06 * g, 0, 1)
    c = lerp(col(92, 70, 50), col(158, 129, 96), t)
    c = lerp(c, col(128, 92, 62), .5 * ss(.2, 2, noise(48, 2, 20, 1.3)))
    c *= (1 - .42 * crack)[..., None]
    for p, n in ((p2, n2), (p1, n1)):
        c = lerp(c, lerp(col(112, 102, 88), col(184, 171, 150), n) * (1 + .05 * g)[..., None], np.clip(p * 1.6, 0, 1) * .85)
    return c, h, .93 + .03 * g - .10 * p1, 0 * h, 2.4, .04


def sand():
    """바람 맞은 모래: 잔물결, 낱알, 조개 부스러기"""
    w = noise(51, 1, 9, 1.5); ph = Y * 17 + w * .34 + noise(52, 3, 30, 1.5) * .07
    s = ph - np.floor(ph); rip = np.where(s < .68, s / .68, (1 - s) / .32); rip = gaussian_filter(rip, 5, mode='wrap') * (.55 + .45 * U(noise(53, 2, 8, 1.2) * 1.5))
    a, g, g2 = noise(54, 2, 24, 1.5), noise(55, 260, 1020, .0), noise(56, 60, 400, .7)
    sh, n = pebbles(57, 2600, .0034); sh = sh * (n > .90)
    h = .0058 * rip + .0052 * a + .00034 * g + .0006 * g2 + .0022 * sh
    t = np.clip(.48 + .10 * a + .20 * (rip - .4) + .075 * g + .05 * g2, 0, 1)
    c = lerp(col(168, 138, 99), col(222, 197, 156), t)
    dark = ss(1.7, 2.6, noise(58, 300, 1020, 0)); c *= (1 - .38 * dark)[..., None]
    c = lerp(c, col(236, 226, 205), sh * .8)
    return c, h, .90 + .035 * g, 0 * h, 1.8, .03


def wood():
    """오래 쓴 참나무: 나이테 결(가로), 옹이, 마른 금, 닳은 회색"""
    y = Y + noise(61, 1, 7, 1.6, ax=1.0, ay=2.2) * .010
    for kx, ky, R, k in ((.27, .31, .030, .030), (.74, .80, .022, .022), (.58, .08, .017, .016)):                     # 옹이를 돌아가는 결
        dx, dy = (X - kx + .5) % 1 - .5, (Y - ky + .5) % 1 - .5; q = np.exp(-(dx / (R * 4)) ** 2 - (dy / (R * 1.9)) ** 2); y = y + k * np.sign(dy) * (1 - np.exp(-np.abs(dy) / R)) * q
    band = noise(62, 5, 200, .75, ax=60); fib = noise(63, 90, 1000, .35, ax=34); fine = noise(64, 300, 1020, .1, ax=16)
    look = lambda a: map_coordinates(a, [y * N, X * N], order=1, mode='grid-wrap').astype(np.float32)
    band, fib = look(band), look(fib)
    crack = ss(2.0, 3.0, look(noise(65, 20, 420, .55, ax=45))) * ss(-.5, 1, noise(66, 2, 12, 1, ax=.6))
    knot = np.zeros((N, N), np.float32)
    for kx, ky, R in ((.27, .31, .024), (.74, .80, .017), (.58, .08, .013)):
        dx, dy = (X - kx + .5) % 1 - .5, (Y - ky + .5) % 1 - .5; d = np.hypot(dx * .62, dy) / R + noise(67, 3, 40, 1.2) * .05; knot = np.maximum(knot, (1 - ss(.55, 1.05, d)) * (.78 + .22 * np.sin(d * 26)))
    h = .00050 * band + .00036 * fib + .00010 * fine - .0030 * crack + .0006 * knot
    t = np.clip(.52 + .17 * band + .12 * fib, 0, 1)
    c = lerp(col(84, 56, 35), col(164, 121, 80), t)
    c = lerp(c, col(146, 133, 114), .42 * ss(-.2, 1.9, noise(68, 2, 40, 1.1, ax=5)))         # 햇볕에 바랜 회색
    c = lerp(c, col(58, 36, 23), knot * .78); c *= (1 - .62 * crack + .035 * fine)[..., None]
    return c, h, .70 + .05 * band * .6 + .05 * fib - .05 * knot + .18 * crack, 0 * h, 1.6, .012


def metal():
    """단조한 철: 망치 자국, 긁힘, 물기 따라 번진 녹"""
    d1, _, _, _ = cells(71, 300, noise(72, 3, 40, 1.3) * .012, noise(73, 3, 40, 1.3) * .012); ham = gaussian_filter(np.clip(d1 / .034, 0, 1) ** 2, 7, mode='wrap')
    g, b = noise(74, 250, 1020, .15), noise(75, 30, 500, .8)
    m = noise(76, 2, 60, 1.25) + .45 * noise(77, 40, 500, .8); rust = ss(.35, 1.25, m)
    scr = np.zeros((N, N), np.float32); r = np.random.default_rng(78)
    for _ in range(420):                                                                                        # 긁힌 자국
        L, a, x, yy = r.uniform(.03, .28) * N, r.normal(.35, .6), r.random() * N, r.random() * N; n = int(L); q = np.arange(n); px = (x + np.cos(a) * q).astype(int) % N; py = (yy + np.sin(a) * q + 3 * np.sin(q / L * 3) * r.normal()).astype(int) % N
        v = np.sin(np.pi * q / L) * r.uniform(.3, 1); scr[py, px] = np.maximum(scr[py, px], v)
    scr = gaussian_filter(scr, .8, mode='wrap') * 2 * (1 - rust)
    h = .00085 * ham + .00005 * g - .00022 * scr + rust * (.00030 + .00034 * b + .00022 * g)
    steel = lerp(col(126, 127, 130), col(176, 176, 177), np.clip(.5 + .16 * noise(79, 2, 50, 1.2) + .05 * g, 0, 1))
    steel = lerp(steel, col(214, 213, 210), np.clip(scr, 0, 1) * .5)
    rc = lerp(col(72, 38, 24), col(158, 88, 46), np.clip(.45 + .22 * b + .10 * g, 0, 1))
    c = lerp(steel, rc, rust)
    return c, h, np.clip(.38 + .05 * noise(80, 3, 80, 1.1) + .02 * g - .10 * scr, .2, .6) * (1 - rust) + rust * (.84 + .05 * g), 1 - ss(.15, .75, rust), 1.0, .008


def cloth():
    """평직 아마천: 실이 오르내리는 짜임, 굵기가 고르지 않은 실, 구김"""
    K = 96; w1, w2 = noise(81, 2, 30, 1.2) * .0010, noise(82, 2, 30, 1.2) * .0010
    u, v = (X + w1) * K, (Y + w2) * K; iu, iv = np.floor(u).astype(int) % K, np.floor(v).astype(int) % K; fu, fv = u - np.floor(u) - .5, v - np.floor(v) - .5
    r = np.random.default_rng(83); tu, tv = r.normal(0, 1, K), r.normal(0, 1, K); slu, slv = noise(84, 3, 60, .9, ay=.06), noise(85, 3, 60, .9, ax=.06)
    wu, wv = np.clip(.44 + .025 * tu[iu] + .03 * slu, .34, .5), np.clip(.44 + .025 * tv[iv] + .03 * slv, .34, .5)
    even = (iu + iv) % 2 == 0
    warpY = np.sqrt(np.clip(1 - (fu / wu) ** 2, 0, 1)) * (.55 + .45 * np.cos(np.pi * fv) * np.where(even, 1, -1))
    weft = np.sqrt(np.clip(1 - (fv / wv) ** 2, 0, 1)) * (.55 + .45 * np.cos(np.pi * fu) * np.where(even, -1, 1))
    th = np.maximum(warpY, weft); top = warpY > weft
    fib = np.where(top, noise(86, 300, 1020, .1, ay=.14), noise(87, 300, 1020, .1, ax=.14)); fold = noise(88, 1, 8, 1.7)
    h = .00042 * th + .00003 * fib + .0006 * fold
    tone = np.where(top, .5 + .09 * tu[iu] + .08 * slu, .47 + .09 * tv[iv] + .08 * slv) + .05 * fib
    c = lerp(col(158, 144, 120), col(218, 206, 182), np.clip(tone, 0, 1)) * (.50 + .50 * ss(.05, .7, th))[..., None]
    c = lerp(c, col(150, 132, 104), .26 * ss(.5, 2, noise(89, 2, 24, 1.3)))
    return c, h, .88 + .03 * fib, 0 * h, .24, .003


def skin():
    """살갗: 땀구멍, 잔주름 그물, 붉은 기와 잡티. 색은 중간 톤이고 쓰는 쪽에서 tint 로 바꾼다"""
    d1, d2, i, _ = cells(91, 15000, noise(92, 6, 160, 1) * .0016, noise(93, 6, 160, 1) * .0016, ay=.8); net = 1 - ss(0, .0040, d2 - d1)
    p1, _, _, _ = cells(94, 5200); r = np.random.default_rng(95); pore = np.exp(-(p1 / .0027) ** 2) * U(noise(96, 2, 20, 1.2) * 1.4)
    line = ss(1.2, 2.6, noise(97, 14, 220, .75, ay=4.5)); g, a = noise(98, 120, 900, .4), noise(99, 2, 40, 1.3)
    h = -.000022 * net - .00008 * pore - .00004 * line + .00012 * a * .4 + .000012 * g
    c = lerp(col(182, 128, 101), col(216, 166, 137), np.clip(.5 + .15 * a + .05 * g, 0, 1))
    c = lerp(c, col(196, 112, 92), .34 * ss(0, 2, noise(100, 3, 60, 1.1)))
    spot = ss(2.5, 3.3, noise(101, 20, 130, .7)); c = lerp(c, col(138, 88, 62), spot * .55); c *= (1 - .030 * net - .07 * pore)[..., None]
    return c, h, .50 + .05 * a * .6 + .13 * net + .08 * g * .3 - .04 * pore, 0 * h, .16, .0009


def water():
    """물결: 바람 방향으로 눌린 잔물결. 높이는 거품이 앉을 자리, 색은 얕은 물"""
    a, b, c_ = noise(111, 2, 14, 2.1, ax=.75), noise(112, 9, 50, 2.6, ax=.8), noise(113, 40, 220, 2.6)
    pk = lambda q: 1 - np.abs(np.tanh(q * .75))
    h = .036 * a + .014 * b + .0036 * c_ + .010 * pk(b) + .003 * pk(c_)
    d1, d2, _, _ = cells(114, 900, noise(115, 2, 40, 1.9) * .034, noise(116, 2, 40, 1.9) * .034); lace = 1 - ss(.0, .012, d2 - d1)
    foam = np.clip(lace * .7 * U(noise(117, 30, 500, .8) * 2.2) * 1.6 + .5 * ss(.6, 2, noise(120, 20, 400, .9)), 0, 1) * ss(.2, 1.8, noise(118, 2, 16, 1.2, ax=.6))
    c = lerp(col(38, 66, 66), col(74, 112, 104), U(a)); c = lerp(c, col(226, 232, 228), foam * .9)
    return c, h, .05 + .03 * U(c_) + .55 * foam, 0 * h, 6.0, .2, foam


ALL = dict(stone=stone, soil=soil, sand=sand, wood=wood, metal=metal, cloth=cloth, skin=skin, water=water)


def srgb2lin(c):
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def save(a, name, mode='RGB'):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), mode)
    q = QUAL[name.split('-')[-1]]
    for S in SIZES:
        d = HERE / 'tex' / str(S); d.mkdir(parents=True, exist_ok=True)
        (im if S == N else im.resize((S, S), Image.BOX)).save(d / (name + '.webp'), quality=q, method=6)


def seam(a):
    """이음매: 가장자리를 건너는 차이 ÷ 안쪽 이웃 차이 (1 이면 구분되지 않음)"""
    a = a if a.ndim == 3 else a[..., None]
    k = lambda ax: float(np.abs(a.take(0, ax) - a.take(-1, ax)).mean() / np.abs(np.diff(a, axis=ax)).mean())
    return max(k(0), k(1))


def bake(name):
    r = ALL[name](); c, h, ro, me, tile, reach = r[:6]; c = np.clip(c, 0, 1).astype(np.float32); h = h.astype(np.float32)
    px = tile / N; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    L = 1 / np.sqrt(gx * gx + gy * gy + 1); nrm = np.stack([-gx * L, gy * L, L], -1) * .5 + .5
    ao = ao_of(h, tile, reach); ro = np.clip(ro, .03, 1); hi = r[6] if len(r) > 6 else (h - np.quantile(h, .002)) / (np.quantile(h, .998) - np.quantile(h, .002))
    save(c, name + '-c'); save(nrm, name + '-n'); save(np.stack([ao, ro, me], -1), name + '-orm'); save(np.clip(hi, 0, 1), name + '-h', 'L')
    lin = srgb2lin(c).reshape(-1, 3); mean = lin.mean(0); Yl = lin @ np.array([.2126, .7152, .0722])
    info = dict(tile=tile, mean=[round(float(v), 4) for v in mean], albedo=[round(float(np.quantile(Yl, q)), 3) for q in (.02, .5, .98)], relief_mm=round(float(np.quantile(h, .998) - np.quantile(h, .002)) * 1000, 2),
                slope=round(float(np.sqrt((gx * gx + gy * gy).mean())), 3), rough=round(float(ro.mean()), 3), metal=round(float(me.mean()), 3), ao=round(float(ao.mean()), 3), seam=round(max(seam(c), seam(h)), 2))
    print(name, info, flush=True); return info, c, nrm, ao


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only'); ap.add_argument('--sheet'); a = ap.parse_args(); names = a.only.split(',') if a.only else list(ALL)
    p = HERE / 'tex' / 'bake.json'; rec = json.loads(p.read_text()) if p.exists() else {}; rows = []
    for n in names:
        i, c, nr, ao = bake(n); rec[n] = i
        if a.sheet:
            l = np.array([-.55, .5, .67]); sh = np.clip(((nr * 2 - 1) @ l), 0, 1) * 1.5; lit = np.clip((srgb2lin(c) * (sh * ao + .12)[..., None]), 0, 1) ** (1 / 2.2)
            rows.append(np.concatenate([x[:1024, :1024] if k else x[::2, ::2] for k, x in ((0, lit), (1, lit))], 1))
    save(np.stack([U(noise(1, 1, 90, 1.25)), U(noise(2, 3, 250, .95)), U(noise(3, 2, 250, .9, ay=.10))], -1), 'noise')
    for S in (2048, 1024): (HERE / 'tex' / str(S) / 'noise.webp').unlink()
    (HERE / 'tex/512/noise.webp').replace(HERE / 'tex/noise.webp')
    p.write_text(json.dumps(rec, ensure_ascii=False, indent=1) + '\n')
    if a.sheet:
        g = [np.concatenate(rows[i:i + 2], 1) for i in range(0, len(rows) - len(rows) % 2, 2)] or [rows[0]]; Image.fromarray((np.concatenate(g, 0) * 255).astype(np.uint8)).resize((2048, 512 * len(g)) if len(rows) > 1 else (2048, 1024), Image.LANCZOS).save(a.sheet, quality=90)


if __name__ == '__main__':
    main()
