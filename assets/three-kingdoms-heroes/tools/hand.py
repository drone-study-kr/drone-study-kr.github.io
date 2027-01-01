"""손: 손바닥, 엄지, 네 손가락을 마디마다 세운다. 단위 cm.
오른손 기준 틀: 자루는 y축, 손바닥은 -z 쪽에서 자루에 닿고, 손목은 +x, 검지가 위(+y)다."""
import numpy as np
from functools import lru_cache
from sdf import *
FY = (2.75, .92, -.92, -2.62); FR = (.84, .88, .84, .73); FL = (1., 1.06, 1., .84)

def grip_joints(rs):
    """반지름 rs 인 자루를 감아쥔 손가락 마디 자리"""
    J = []
    for y, r, l in zip(FY, FR, FL):
        R = rs + r
        def at(deg, e, yy): a = np.radians(deg); return (-np.sin(a)*(R + e), yy, -np.cos(a)*(R + e))
        g = 2.5 / max(R, 1.6)          # 가는 자루일수록 더 깊이 감긴다
        J.append([at(-6, .70, y), at(66*min(g, 1.25), .85, y*.97), at(128*min(g, 1.3), .42, y*.95), at(176*min(g, 1.32), .04, y*.93)])
    R = rs + .95
    th = [(4.6, 1.5, -R + .35), (3.1 + rs*.25, 3.1, -.1), (1.0, 3.55, R + .95), (-1.15, 2.55, R + 1.12)]
    return J, th
def free_joints(curl, spread=.0, thumb=(0, 0)):
    """힘을 뺀 손. curl 은 손가락마다 (뿌리, 가운데, 끝) 굽힘 각"""
    J = []
    for i, (y, l) in enumerate(zip(FY, FL)):
        p = np.array([-.9, y, -2.5]); o = [p]; a = 0.; s = np.radians(spread * (1.5 - i))
        for L, c in zip((4.3*l, 2.6*l, 2.1*l), curl[i]):
            a += np.radians(c); p = p + L * np.array([-np.cos(a)*np.cos(s), np.cos(a)*np.sin(s), np.sin(a)]); o.append(p)
        J.append([tuple(q) for q in o])
    a, b = np.radians(thumb[0]), np.radians(thumb[1]); p0 = np.array([4.4, 1.7, -2.2]); d = np.array([-np.cos(a)*np.cos(b), np.sin(a), np.cos(a)*np.sin(b)])
    d2 = unit3(d + [-.35, -.05, .1]); d3 = unit3(d + [-.75, -.15, .15]); p1 = p0 + 3.0*d; p2 = p1 + 2.9*d2; p3 = p2 + 2.3*d3
    return J, [tuple(p0), tuple(p1), tuple(p2), tuple(p3)]
def unit3(v): return v / np.linalg.norm(v)

def hand_sdf(J, th, rs=1.6, bulk=1.):
    zk = np.mean([j[0][2] for j in J])
    def f(p):
        palm = None
        for j, y, r in zip(J, FY, FR):
            e = cone(p, j[0], (5.4, y*.62, zk + .15), r*1.10*bulk, .98*bulk); palm = e if palm is None else smin(palm, e, 1.0)
        palm = smin(palm, ell(p, (2.6, -2.0, zk + .55), (2.9, 1.5, 1.15*bulk)), .9)             # 새끼 쪽 두덩
        palm = smin(palm, cone(p, th[0], th[1], 1.42*bulk, 1.02*bulk), 1.3)                       # 엄지 두덩
        palm = smin(palm, cone(p, (5.0, 0, zk + .2), (9.5, -.1, zk + .35), 2.35*bulk, 2.25*bulk), 1.7)
        d = palm
        for j, r in zip(J, FR):
            r = r * bulk
            fg = path(p, j, [r*1.04, r*.98, r*.88, r*.74], .25)
            fg = smin(fg, sph(p, j[1], r*1.05), .25); fg = smin(fg, sph(p, j[2], r*.93), .2)      # 마디
            d = smin(d, fg, .16) if False else np.minimum(d, fg) + 0 if False else smin(d, fg, .22)
            d = smin(d, sph(p, (j[0][0], j[0][1], j[0][2] - .22), r*.98), .5)                     # 주먹 뼈
        t = path(p, th[1:], [1.0*bulk, .93*bulk, .78*bulk], .3); t = smin(t, sph(p, th[2], .98*bulk), .2)
        d = smin(d, t, .22)
        for q, r in [(j, r) for j, r in zip(J, FR)] + [(th, .95)]:                                  # 손톱
            a = np.array(q[-2]); b = np.array(q[-1]); u = unit3(b - a); c0 = np.array([0, b[1], 0.]) if rs else np.array([b[0], b[1], 0])
            o = b - c0 - u * ((b - c0) @ u) if rs else np.array([0, 0, -1.]) - u * (np.array([0, 0, -1.]) @ u); o = unit3(o) if np.linalg.norm(o) > .1 else np.array([0, 0, 1.])
            n = b + o * r * .55 + u * r * .18
            dn = ell(p, n, (.34*r + .12, .34*r + .12, .34*r + .12)); d = np.minimum(d, smax(dn, -(d + .03), .05) if False else dn + .02)
        for j in J:                                                                                # 힘줄
            d = d - .07 * np.exp(-(seg(p, (j[0][0] + .6, j[0][1], j[0][2] - .9), (4.6, j[0][1]*.6, zk - .85))[0] / .32) ** 2)
        return d
    return f
def nail_mask(J, th, v):
    m = np.zeros(len(v))
    for q, r in [(j, r) for j, r in zip(J, FR)] + [(th, .95)]:
        b = np.array(q[-1]); m = np.maximum(m, np.linalg.norm(v - b, axis=1) < r * 1.25)
    return m
@lru_cache(None)
def hand_mesh(kind, rs, bulk, tris):
    if kind == 'grip': J, th = grip_joints(rs)
    elif kind == 'cradle': J, th = free_joints(((28, 34, 18), (34, 38, 20), (42, 42, 22), (52, 44, 24)), 5, (38, 52))
    elif kind == 'point': J, th = free_joints(((4, 6, 4), (62, 84, 40), (74, 88, 42), (80, 88, 42)), 2, (10, 62))
    elif kind == 'open': J, th = free_joints(((6, 10, 6), (10, 14, 8), (16, 18, 10), (24, 22, 12)), 7, (48, 20))
    f = hand_sdf(J, th, rs if kind == 'grip' else 0, bulk)
    v, t = mesh(f, (-11.8, -6, -7), (9.3, 7.5, 7.5), .17); v, t = decimate(v, t, tris); return v, t, grad(f, v, .05), J, th
WRIST = lambda rs: np.array([8.6, -.1, -(rs + .85 + .70) + .35])
