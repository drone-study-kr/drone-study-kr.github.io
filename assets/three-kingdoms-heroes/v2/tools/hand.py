"""개선판 손: 손가락이 끝으로 갈수록 가늘어지고, 마디와 힘줄, 손등의 골이 드러난다. 파지 자세는 원본과 같다."""
import numpy as np
import v1
_o = v1.pull('hand', globals())
from sdf import *
def hand_sdf(J, th, rs=1.6, bulk=1.):
    zk = np.mean([j[0][2] for j in J]); b_ = bulk*.95
    def f(p):
        palm = None
        for j, y, r in zip(J, FY, FR): e = cone(p, j[0], (5.4, y*.60, zk + .20), r*1.02*b_, .92*b_); palm = e if palm is None else smin(palm, e, .9)
        palm = smin(palm, ell(p, (2.6, -2.0, zk + .55), (2.9, 1.45, 1.10*b_)), .9); palm = smin(palm, cone(p, th[0], th[1], 1.40*b_, .96*b_), 1.3); palm = smin(palm, cone(p, (5.0, 0, zk + .25), (9.5, -.1, zk + .40), 2.20*b_, 2.0*b_), 1.8); d = palm
        for j, r in zip(J, FR):
            r = r*b_; j = [np.array(q) for q in j]; m1, m2 = j[0]*.45 + j[1]*.55, j[1]*.5 + j[2]*.5
            fg = path(p, [j[0], m1, j[1], m2, j[2], j[3]], [r*1.02, r*.90, r*.93, r*.81, r*.83, r*.60], .18); fg = smin(fg, sph(p, j[1], r*.97), .18); fg = smin(fg, sph(p, j[2], r*.86), .15)
            for k, q in ((1, r), (2, r*.9)):                     # 마디 주름: 바깥쪽에 얕은 골 두 줄
                u = unit3(j[k+1] - j[k-1]); s = (p[0] - j[k][0])*u[0] + (p[1] - j[k][1])*u[1] + (p[2] - j[k][2])*u[2]; near = np.exp(-((p[0] - j[k][0])**2 + (p[1] - j[k][1])**2 + (p[2] - j[k][2])**2)/(1.15*q)**2); fg = fg + near*.085*(np.exp(-((s - .17)/.075)**2) + np.exp(-((s + .17)/.075)**2))
            d = smin(d, fg, .14); d = smin(d, sph(p, (j[0][0], j[0][1], j[0][2] - .28), r*.90), .45)
        for a, b in zip(J[:-1], J[1:]): g = (np.array(a[0]) + np.array(b[0]))/2; d = d + .16*np.exp(-(((p[0] - g[0] + .2)/1.1)**2 + ((p[1] - g[1])/.34)**2 + ((p[2] - g[2] + .75)/.8)**2))
        t = path(p, [th[1], th[2], th[3]], [.96*b_, .84*b_, .66*b_], .25); t = smin(t, sph(p, th[2], .90*b_), .2); t = smin(t, sph(p, th[1], 1.02*b_), .3); d = smin(d, t, .18)
        for q, r in [(j, r) for j, r in zip(J, FR)] + [(th, .95)]:
            a = np.array(q[-2]); b = np.array(q[-1]); u = unit3(b - a); c0 = np.array([0, b[1], 0.]) if rs else np.array([b[0], b[1], 0]); o = b - c0 - u*((b - c0) @ u) if rs else np.array([0, 0, -1.]) - u*(np.array([0, 0, -1.]) @ u); o = unit3(o) if np.linalg.norm(o) > .1 else np.array([0, 0, 1.]); n = b + o*r*.36 + u*r*.16; d = np.minimum(d, ell(p, n, (.30*r + .10, .30*r + .10, .30*r + .10)) + .02)
        for j in J: d = d - .12*np.exp(-(seg(p, (j[0][0] + .5, j[0][1], j[0][2] - .85), (5.2, j[0][1]*.5, zk - .78))[0]/.26)**2)
        return d
    return f
_o.hand_sdf = hand_sdf; hand_mesh = _o.hand_mesh
