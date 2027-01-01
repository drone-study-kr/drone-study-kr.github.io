"""개선판 몸: 목을 짧고 굵게, 머리를 몸에 맞는 크기로. 나머지 조립 함수는 원본을 쓴다."""
import numpy as np
import v1
_o = v1.pull('body', globals())
import kit as K_
class Rig(_o.Rig):
    def __init__(s, c):
        super().__init__(c); g = c.get('neck', {}); d = s.Rh @ np.array([0, .146 - g.get('drop', .030), .030 + g.get('fwd', .006)]); s.headpos = s.at(.60) + d; B = s.bones; B['head'] = (s.at(.60) + s.Rh @ [0, .032, 0], 'neck'); s.HM = frame(s.headpos, s.Rh, CM*1.055*c.get('head_s', 1.))
_o.Rig = Rig
def gorget(r, h, t, mat, edge=None, top=-15.6, fold=.35, y0=.47, cross=True):
    """목과 갑옷 사이를 메우는 속깃. 아래는 가슴 안쪽, 위는 목 살갗에 붙는다"""
    n = nq(56, 20); th = np.linspace(-np.pi, np.pi, n, endpoint=False); M = h.M; Mi = np.linalg.inv(M); cen = np.array([0, top, -4.0]); d = np.stack([np.sin(th), 0*th, np.cos(th)], 1); R = np.full(n, 14., 'f4')
    for _ in range(50): p = (cen + d*R[:, None]).astype('f4'); R -= np.clip(h.f((p[:, 0], p[:, 1], p[:, 2])), -1, 4)*.7
    rad = lambda o: xf(M, cen + d*(R + o)[:, None]); dip = .9*np.cos(th)*(np.cos(th) > 0); lift = lambda o, dy: xf(M, cen + d*(R + o)[:, None] + np.array([0, 1., 0])*(dy - dip)[:, None]); bot = r.warp(t.pt(th, np.full(n, y0), -.010)); mid = r.warp(t.pt(th, np.full(n, .525), -.004)); a = lift(.55, -.5 + 0*th); rows = [bot, mid, mid*.45 + a*.55, a, lift(.55, 1.2 + 0*th), lift(.30, 1.5 + 0*th), lift(-.25, 1.2 + 0*th), lift(-.35, -1.5 + 0*th)]; G = np.array(rows); f = np.repeat(np.array([0, .25, .6, .85, 1, 1, 1, 1.]), n + 1); ref = np.broadcast_to(xf(M, cen), G.shape).copy(); ref[..., 1] = G[..., 1]; p = grid(G, mat, None, closed=True, ref=ref); p.skin = {'chest': 1 - f*.75, 'neck': f*.75}; r.add(p)
    if edge is not None: e = ring_tube(G[5], .0042, edge, 'neck', 6); r.add(e)
    if cross:       # 오른쪽 여밈: 앞에서 겹치는 깃 두 폭
        for s, o in ((-1, .25), (1, .60)):
            q = np.linspace(0, 1, nq(16, 6)); ang = s*(np.pi*.78*(1 - q) - .16*q*1.); hh = 1.35 - 3.6*q**1.6; rr = np.interp(ang, th, R) + o + .55; c = cen + np.stack([np.sin(ang)*rr, hh - .9*np.cos(ang)*(np.cos(ang) > 0), np.cos(ang)*rr], 1); W_ = np.array([-.5, .5])*2.1; up = np.array([s*.10, 1., 0]); H_ = np.stack([c + up*w_ for w_ in (-1.25, 0, 1.0)], 0); H_[1] += unit(np.stack([np.sin(ang), 0*ang, np.cos(ang)], 1))*.12; g = grid(xf(M, H_), mat.but(rough=min(mat.r + .05, 1)), 'neck', ref=np.broadcast_to(xf(M, cen), H_.shape)); r.add(g)
            if edge is not None: r.add(tube(xf(M, H_[2]), .0034, edge, 'neck', sides=5, caps=False))
class Skirt(_o.Skirt):
    """주름을 깊고 불규칙하게"""
    def cloth(s, mat, *a, fold=.018, nf=11, sharp=1.5, **k): return super().cloth(mat, *a, fold=fold*1.45, nf=nf + 2, sharp=sharp*1.25, **k)
    def plate(s, *a, off=.02, **k): return super().plate(*a, off=off + .016, **k)
_o.Skirt = Skirt
def sash(r, sk, mat, side=1, f1=.62, th=24, w=.05, seed=0, off=.050): return _o.sash(r, sk, mat, side, f1, th, w, seed, off + .026)
def sleeve(r, k, mat, trim=None, rad=None, fold=.06, *a, **kw): return _o.sleeve(r, k, mat, trim, rad, fold*1.5, *a, **kw)
def cape(r, t, mat, *a, fold=.030, **kw): return _o.cape(r, t, mat, *a, fold=fold*1.35, **kw)
