#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""USAN_ALPINE 세락 정리: 이미 구운 지형에서 잘게 쪼개진 세락 밭만 크고 둥근 얼음 덩어리로 바꾼다 (원자료 없이 된다)

  python3 soften_ice.py --src <고치기 전 terrain 폴더> --out ../terrain

까닭: 세락 한 칸이 21~24 m, 그 안의 잔칸이 7 m 라 휴대폰에서는 한 칸이 몇 화소뿐이어서 자글거리고 눈이 아팠다(2027-01-02).
칸을 50 m 안팎으로 키우고, 잔칸을 없애고, 윗면을 둥글게, 틈을 넓고 얕게 한다. 세락이 아닌 곳(등반로, 사다리를 건 크레바스, 바위, 정상)의 높이는 그대로다.
두 번 돌리지 않는다: --src 에는 늘 고치기 전 파일을 준다. bake_terrain.py 로 처음부터 다시 구웠으면 그 결과에 한 번 돌린다"""
import argparse, json, os, struct, zlib
import numpy as np
from scipy import ndimage as ni
import bake_terrain as B
from bake_terrain import N, M, ss, mix

# 단계 번호, 옛 세락의 (씨앗, 칸 m), 새 덩어리의 (칸 m, 높이 m), 크레바스로 보고 셈에서 빼는 파랑의 윗선, 비켜 갈 길 [(x, z)…], 손대지 않는 남쪽 선(가운데에서 m)
JOBS = dict(everest=(3, (21, 21.), (46., 17.), 1.1, [], 150),
            montblanc=(2, (41, 24.), (56., 15.), .42, [(-176, -3700), (-172, -3690), (-150, -3640), (-128, -3590), (-112, -3540), (-96, -3480), (-70, -3400)], 9e9))


def read(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; return json.loads(b[8:8 + n]), np.frombuffer(zlib.decompress(b[8 + n:]), 'u1')


def up(a):
    return ni.zoom(a.astype('f4'), N // M, order=1, mode='nearest', grid_mode=True)


def main():
    p = argparse.ArgumentParser(); p.add_argument('--src', required=True); p.add_argument('--out', required=True); a = p.parse_args()
    for name, (li, (seed, cell0), (cell, tall), top, way, south) in JOBS.items():
        H, D = read(os.path.join(a.src, name + '.alp')); S = N * N * 2 + M * M * 3; L = []; P = []
        for i, l in enumerate(H['levels']):
            d = D[i * S:(i + 1) * S]; hi, lo = (d[k * N * N:(k + 1) * N * N].astype('i8').reshape(N, N) for k in (0, 1))
            q = np.cumsum(np.cumsum((hi << 8 | lo) - 32768, 0), 1) & 65535; L.append([l['x'], l['z'], l['c'], l['lo'] + q * l['st']]); P.append(d)
        cx, cz, c, h = L[li]; X, Z = B.grid(cx, cz, c); ao, bl, sn = (P[li][2 * N * N + k * M * M:2 * N * N + (k + 1) * M * M].reshape(M, M) for k in range(3)); blue = up(bl) / 255
        # 옛 세락 틈의 무늬를 그대로 다시 셈해, 파란 얼음 그림에 그 무늬가 들어 있는 만큼을 세락 밭으로 본다
        gap = B.seracs(np.zeros_like(h), X, Z, 1., seed, cell0)[1]; g = lambda x: ni.gaussian_filter(x, 26 / c); o = (ni.maximum_filter(blue, 5) < top) * 1.; m = np.clip(g(o * blue * gap) / (g(o * gap * gap) + 1e-3) - g(o * blue * (1 - gap)) / (g(o * (1 - gap)) + 1e-3), 0, 1); m = ni.gaussian_filter(m, 18 / c); k = ss(.025, .12, m); m = ss(.02, .30, m)
        e = np.maximum(np.abs(X - cx), np.abs(Z - cz)) / (c * N); k = k * (1 - ss(.44, .49, e)) * (1 - ss(south - 50, south, Z - cz))
        for (x0, z0), (x1, z1) in zip(way, way[1:]):
            vx, vz = x1 - x0, z1 - z0; t = np.clip(((X - x0) * vx + (Z - z0) * vz) / (vx * vx + vz * vz), 0, 1); k = k * ss(14, 46, np.hypot(X - x0 - vx * t, Z - z0 - vz * t))
        # 새 덩어리: 칸마다 높이가 다르고 윗면이 둥근 큰 얼음. 틈은 넓고 얕다
        wx, wz = B.fbm(X / 95, Z / 95, 2, seed) * 20, B.fbm(X / 95, Z / 95, 2, seed + 31) * 20; f1, f2, idv = B.worley((X + wx) / cell, (Z + wz) / (cell * .74), seed + 200); w = f2 - f1
        cut = 1 - ss(.045, .17, w); lump = ((idv - .45) * tall + 3.0 * ss(.1, .9, w) + B.fbm(X / 30, Z / 30, 2, seed + 9) * 1.6) * ss(.04, .20, w) - cut * tall * .72
        new = ni.gaussian_filter(mix(h, ni.gaussian_filter(h, 15 / c) + lump * mix(.55, 1, m), k), 1.5 / c); h1 = np.where(k > .002, mix(h, new, ss(0, .25, k)), h)
        L[li][3] = h1; f = B.sampler([tuple(x) for x in L]); lv = H['levels'][li]; lo, st = float(h1.min()), lv['st']; lv['lo'] = round(lo, 3)
        near = ss(.0, .25, B.half(ni.maximum_filter(k, int(60 / c))))                       # 그늘은 바뀐 곳과 그 둘레만 갈아 끼운다
        gx, gz, gr = B.slope(ni.gaussian_filter(h1, 1.2), c); cv = ni.gaussian_filter(h1, 22 / c) - h1; s1 = np.clip(1 - ss(.95, 1.55, gr - np.clip(cv / 14, -.45, .55) - .25 * B.fbm(X / 130, Z / 130, 4, 17)) + .5, 0, 1)
        kh = B.half(k); put = lambda old, v, w: np.where(w > .002, mix(old / 255., v, w) * 255 + .5, old).clip(0, 255).astype('u1')
        P[li] = np.frombuffer(B.residual(np.round((h1 - h1.min()) / st).astype('u2')) + (put(ao, ni.gaussian_filter(B.occlusion(f, cx, cz, c, h1), .6), near) & 254).tobytes()
                              + put(bl, B.half(ni.gaussian_filter(1 - ss(.05, .21, w), 1.5 / c) * .85 * mix(.6, 1, m)), kh).tobytes() + put(sn, B.half(s1), kh).tobytes(), 'u1')
        B.pack(os.path.join(a.out, name + '.alp'), H, [x.tobytes() for x in P])
        print(name, '세락 밭 %.1f%% · 높이 차이 최대 %.1f m · 그 밖의 높이 차이 %.3f m' % (k.mean() * 100, np.abs(h1 - h).max(), np.abs(h1 - h)[k <= .002].max()))
        for fn in sorted(os.listdir(a.src)):
            if fn.startswith(name + '.') and fn.endswith('.sun'):
                h0, d = read(os.path.join(a.src, fn)); d = d.reshape(-1, M, M).copy(); v = np.sqrt(ni.gaussian_filter(B.horizon(f, cx, cz, c, h1, h0['az']), .6) / 2); d[li] = put(d[li], v, near) & 254; B.pack(os.path.join(a.out, fn), h0, [d.tobytes()])


if __name__ == '__main__':
    main()
