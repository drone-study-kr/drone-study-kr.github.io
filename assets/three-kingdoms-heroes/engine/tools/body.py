"""몸: 뼈대, 몸통, 소매, 갑옷판, 치마, 망토, 장화"""
import numpy as np
from kit import *
import hand as HD
from functools import lru_cache
import sdf as SD
import kit as K_
CM = .0108     # 머리와 손의 cm -> m
class Q:       # 현재 LOD
    q = 1.; lv = 0
def nq(x, lo=3): return max(lo, int(round(x * Q.q ** .5)))
def nt(x, lo=40): return max(lo, int(x * Q.q))
def W(**k): return k
def two_bone(a, c, l1, l2, pole):
    d = c - a; D = np.linalg.norm(d); D2 = min(D, (l1 + l2) * .9995); u = d / D; c = a + u * D2
    x = (l1*l1 - l2*l2 + D2*D2) / (2*D2); h = np.sqrt(max(l1*l1 - x*x, 0)); p = pole - u * (pole @ u); return a + u*x + unit(p)*h, c
class Rig0:
    U, FO, TH, SH = .292, .262, .462, .445
    def __init__(s, c):
        s.c = c; p = c['pose']; s.bulk = c.get('bulk', 1.); s.hip = np.array(p['hip'], float); s.Rp = euler(*p.get('pel', (0, 0, 0))); s.Rc = euler(*p.get('chest', (0, 0, 0))); s.Rh = euler(*p.get('head', (0, 0, 0)))
        # 척추 곡선
        H = np.linspace(-.2, .66, 87); a, b = s.Rp, s.Rc; Rs = []
        for h in H:
            t = sstep(.02, .36, h); M = a*(1-t) + b*t; U_, _, V_ = np.linalg.svd(M); Rs.append(U_ @ V_)
        s.H = H; s.Rs = np.array(Rs); C = np.zeros((len(H), 3)); i0 = np.argmin(np.abs(H)); dh = H[1] - H[0]
        for i in range(i0 + 1, len(H)): C[i] = C[i-1] + s.Rs[i] @ [0, dh, 0]
        for i in range(i0 - 1, -1, -1): C[i] = C[i+1] - s.Rs[i] @ [0, dh, 0]
        s.C = C + s.hip
        B = s.bones = {}; B['root'] = (np.zeros(3), None); B['hips'] = (s.hip, 'root'); B['spine'] = (s.at(.14), 'hips'); B['chest'] = (s.at(.32), 'spine'); B['neck'] = (s.at(.575), 'chest')
        s.headpos = s.at(.60) + s.Rh @ [0, .146, .030]; B['head'] = (s.at(.60) + s.Rh @ [0, .05, .0], 'neck'); s.HM = frame(s.headpos, s.Rh, CM * 1.09 * c.get('head_s', 1.))
        s.sh, s.el, s.wr, s.hm = {}, {}, {}, {}
        for k, sd in (('R', -1), ('L', 1)):
            h = p['hand' + k]; S_ = s.warp(np.array([[sd * .203 * s.bulk, .478, -.012]]))[0]; s.sh[k] = S_
            pole = np.array(p.get('elb' + k, (sd * .6, -.5, -.5)), float); rs = h.get('rs', 1.6) if h['kind'] == 'grip' else 0
            wl = np.array([-sd * 8.6, -.1, (-(rs + 1.2) if rs else -2.5)]); sc = CM * 1.02 * (1 + .25 * (s.bulk - 1)); best = None
            pos = np.array(h['pos'], float); ax = unit(h['axis'])
            for ph in (np.arange(0, 360, 5) if 'tw' not in h else [h['tw']]):
                R = axang(ax, ph) @ look(ax, h.get('ref', (0, 0, 1)) if abs(unit(h.get('ref', (0, 0, 1))) @ ax) < .97 else (1, 0, 0)); M = frame(pos, R, sc); w = xf(M, wl)
                e, w2 = two_bone(S_, w, s.U, s.FO, pole); miss = np.linalg.norm(w2 - w); sco = unit(w - e) @ (R @ [sd, 0, 0]) - miss * 40
                if best is None or sco > best[0]: best = (sco, M, e, w, miss)
            s.hm[k], s.el[k], s.wr[k] = best[1], best[2], best[3]
            if best[4] > .012: print('  ! 손이 닿지 않음', c['id'], k, round(best[4], 3))
            B['uarm' + k] = (S_, 'chest'); B['farm' + k] = (s.el[k], 'uarm' + k); B['hand' + k] = (s.wr[k], 'farm' + k)
        s.hj, s.kn, s.an, s.fy = {}, {}, {}, {}
        for k, sd in (('R', -1), ('L', 1)):
            f = p['foot' + k]; A = s.warp(np.array([[sd * .098, -.035, 0]]))[0]; yaw = f[2]; an = np.array([f[0], (f[3] if len(f) > 3 else 0) + .088, f[1]]); pole = np.array([np.sin(np.radians(yaw)), .15, np.cos(np.radians(yaw))])
            kn, an2 = two_bone(A, an, s.TH, s.SH, pole); s.hj[k], s.kn[k], s.an[k], s.fy[k] = A, kn, an, f
            if np.linalg.norm(an2 - an) > .012: print('  ! 발이 닿지 않음', c['id'], k, round(np.linalg.norm(an2 - an), 3))
            B['thigh' + k] = (A, 'hips'); B['shin' + k] = (kn, 'thigh' + k); B['foot' + k] = (an, 'shin' + k)
        s.springs = []; s.parts = []
    def at(s, h): return np.array([np.interp(h, s.H, s.C[:, i]) for i in range(3)])
    def Rat(s, h): return s.Rs[int(np.clip(round((h - s.H[0]) / (s.H[1] - s.H[0])), 0, len(s.H) - 1))]
    def warp(s, P):
        P = np.asarray(P, float); h = np.clip(P[:, 1], s.H[0], s.H[-1]); f = (h - s.H[0]) / (s.H[1] - s.H[0]); i = np.clip(f.astype(int), 0, len(s.H) - 2); t = (f - i)[:, None]
        v = np.stack([P[:, 0], P[:, 1] - h, P[:, 2]], 1); a = np.einsum('nij,nj->ni', s.Rs[i], v) + s.C[i]; b = np.einsum('nij,nj->ni', s.Rs[i+1], v) + s.C[i+1]; return a*(1-t) + b*t
    def torsoW(s, y):
        a = sstep(.0, .14, y); b = sstep(.16, .34, y); c = sstep(.55, .62, y); return dict(hips=1-a, spine=a*(1-b), chest=b*(1-c), neck=c)
    def T(s, part, rigid=None):
        """똑바로 선 몸통 좌표의 부품을 자세에 맞춘다"""
        P = part.P; y = P[:, 1]; e = 1e-3; Nn = s.warp(P + part.N * e) - s.warp(P); part.skin = s.torsoW(y) if rigid is None else rigid
        part.P = s.warp(P); part.N = unit(Nn); return s.add(part)
    def add(s, *ps):
        for p in ps:
            if p is None: continue
            if isinstance(p, (list, tuple)): s.add(*p)
            else: s.parts.append(p)
        return ps[0]
    def spring(s, name, pts, parent, stiff=.1, drag=.3, grav=.3, wind=1.):
        """스프링 뼈 사슬. 마지막 점은 끝점(뼈가 아니다)"""
        ns = []
        for i, p in enumerate(pts[:-1]): n = f'{name}_{i}'; s.bones[n] = (np.asarray(p, float), parent if i == 0 else ns[-1]); ns.append(n)
        s.springs.append(dict(bones=ns, tip=[round(float(x), 4) for x in pts[-1]], stiff=stiff, drag=drag, grav=grav, wind=wind)); return ns
    def chainW(s, f, fs, names, base):
        """0..1 매개변수 f 를 사슬 뼈에 나눈다. fs 는 뼈 위치"""
        f = np.asarray(f, float); w = {}; fs = list(fs); ends = fs + [1.3]; cur = np.ones_like(f)
        for k, n in enumerate(names):
            half = .5 * min(ends[k+1] - fs[k], fs[k] - (fs[k-1] if k else 0) + 1e-3, .3) + 1e-3; a = sstep(fs[k] - half, fs[k] + half, f)
            prev = names[k-1] if k else base; w[prev] = w.get(prev, 0) + cur * (1 - a); cur = cur * a
        w[names[-1]] = w.get(names[-1], 0) + cur; return w
# ───────── 몸통
TY = [-.10, .03, .13, .25, .36, .44, .49, .535, .57]; TA = [.172, .156, .156, .180, .197, .192, .158, .100, .074]; TF = [.130, .118, .120, .143, .150, .132, .104, .080, .072]; TB = [.122, .104, .104, .118, .124, .114, .096, .082, .074]
class Torso:
    def __init__(s, r, belly=0., off=0.): s.r, s.b, s.belly, s.off = r, r.bulk, belly, off
    def prof(s, y):
        g = s.belly * np.exp(-((y - .10) / .11) ** 2); return smooth_prof(y, TY, TA) * s.b + g * .5 + s.off, smooth_prof(y, TY, TF) * s.b ** .7 + g + s.off, smooth_prof(y, TY, TB) * s.b ** .6 + g * .2 + s.off
    def pt(s, th, y, off=0.):
        """th 0=앞, +는 인물 왼쪽"""
        a, f, b = s.prof(y); e = 2 / 2.35; sx, cz = np.sin(th), np.cos(th); d = np.where(cz > 0, f + off, b + off); return np.stack([np.sign(sx)*np.abs(sx)**e*(a + off), np.broadcast_to(y, np.broadcast(sx, y).shape), np.sign(cz)*np.abs(cz)**e*d], -1)
    def zf(s, x, y):
        a, f, _ = s.prof(y); return f * (1 - np.clip(np.abs(x / a), 0, .98) ** 2.35) ** (1/2.35)
    def shell(s, y0, y1, mat, off=0., m=16, n=44, th0=None, th1=None, fold=0., seed=0):
        y = np.linspace(y1, y0, nq(m))[:, None]
        if th0 is None: th = np.linspace(-np.pi, np.pi, nq(n, 12), endpoint=False)[None] + np.pi; cl = True
        else:      # 앞이 열린 옷. 여는 각도가 높이에 따라 달라지면 함수로 준다
            k = np.linspace(0, 1, nq(n, 5))[None]; e = [f(y) if callable(f) else f for f in (th0, th1)]; th = e[0] + (e[1] - e[0])*k; cl = False
        o = off + (fold * np.sin(th * 9 + seed + y * 14) * np.sin(y * 31 + th * 2 + seed) if fold else 0); G = s.pt(th, y, o); C = np.stack([0*y, y, 0*y], -1)
        return grid(G, mat, closed=cl, ref=C)
    def line(s, pts, off=0., n=24):
        """(th, y) 꺾은선을 몸 표면 위 곡선으로"""
        p = crv(np.array([(a, b) for a, b in pts]), n); return s.pt(p[:, 0], p[:, 1], off)
    def strip(s, pts, w, mat, off=.006, n=26, k=5, bulge=.004):
        p = crv(np.array([(a, b) for a, b in pts]), nq(n, 8)); c = s.pt(p[:, 0], p[:, 1]); C0 = np.stack([0*p[:, 1], p[:, 1], 0*p[:, 1]], 1); nr = unit(c - C0); t = unit(np.gradient(c, axis=0)); b = unit(np.cross(nr, t)); w = np.broadcast_to(w, (len(p),)) if np.ndim(w) == 0 else np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(w)), w)
        u = np.linspace(-1, 1, k); G = c[:, None] + b[:, None] * (u[None] * w[:, None] / 2)[..., None] + nr[:, None] * (off + bulge * (1 - u[None] ** 2))[..., None]; return grid(G, mat, ref=C0[:, None])
def mirror_plate(r, t, x, y, rad, mat, rim):
    """호심경"""
    z = t.zf(np.array(x), np.array(y)) + .004; n = unit([x * 2.2, .10, .16]); M = frame([x, y, z], look([0, 1, 0], n) @ rot('x', 90)); h = .020 * rad / .06
    a = lathe([(0, h*.95), (rad*.35, h*.92), (rad*.62, h*.70), (rad*.80, h*.35), (rad*.86, h*.2)], mat, seg=nq(30, 10)); b = tube([[rad*.9*np.sin(q), h*.25, rad*.9*np.cos(q)] for q in np.linspace(0, 2*np.pi, nq(30, 10) + 1)], .0055, rim, sides=nq(6, 4), caps=False)
    bump = [lathe([(0, .004 + h*.2), (.0035, h*.2 + .002), (.005, h*.2 - .002)], rim, seg=6).move(frame([rad*.9*np.sin(q), .002, rad*.9*np.cos(q)])) for q in np.linspace(0, 2*np.pi, 12, endpoint=False)] if Q.lv == 0 else []
    c = lathe([(0, h*1.35), (rad*.10, h*1.25), (rad*.16, h*.95)], rim, seg=nq(12, 6))
    for q in [a, b, c, *bump]: q.move(M); r.T(q)
def arm_curve(r, k, n, ext=0.):
    S, E, Wr = r.sh[k], r.el[k], r.wr[k]; d = unit(Wr - E); p = np.vstack([S + (S - E) * .0, S*.5 + E*.5, E + (unit(S-E) + unit(Wr-E)) * .012, E*.5 + Wr*.5, Wr + d * ext]); return crv(p, n)
def armW(r, k, f, fe):
    """f 0=어깨 1=손목. fe 팔꿈치 위치"""
    a = sstep(-.02, .16, f); b = sstep(fe - .14, fe + .14, f); return {'chest': 1-a, 'uarm'+k: a*(1-b), 'farm'+k: a*b}
def limb(r, k, f0, f1, rad, mat, m=18, n=18, fold=0., seed=0, drop=None, ext=0., squash=1.):
    """팔을 감싼 소매나 덮개. rad 는 f 에 대한 (위치, 반지름) 표. drop 은 아래로 처지는 넓은 소매"""
    A = arm_curve(r, k, 65, ext); T, X, Y = framing(A, up=(0, 1, 0)); f = np.linspace(f0, f1, nq(m, 5)); idx = f * 64; i = np.clip(idx.astype(int), 0, 63); t = (idx - i)[:, None]
    L = lambda Z: Z[i]*(1-t) + Z[i+1]*t; c, tx, ty, tt = L(A), unit(L(X)), unit(L(Y)), unit(L(T)); R = smooth_prof(f, *rad)
    a = np.linspace(0, 2*np.pi, nq(n, 8), endpoint=False); d = tx[:, None]*np.cos(a)[None, :, None] + ty[:, None]*np.sin(a)[None, :, None]; rr = R[:, None] * np.ones_like(a)[None]
    fe = .527
    if fold: 
        el = np.exp(-((f - fe) / .16) ** 2)[:, None]; rr = rr * (1 + fold * ((.5 + el) * np.sin(f[:, None] * 62 + 2.2*np.sin(a[None] + seed) + seed) * (.55 + .45*np.cos(a[None] - 1. + seed)) + .6*np.sin(a[None]*5 + seed + f[:, None]*7)))
    G = c[:, None] + d * rr[..., None]
    if drop is not None:
        dn = np.array([0, -1., 0]); dv = dn[None] - tt * (tt @ dn)[:, None]; dv = unit(dv + 1e-6); amt = smooth_prof(f, *drop); low = np.clip(d @ dn, 0, 1) if False else np.clip(np.einsum('mnk,mk->mn', d, dv), 0, 1) ** 1.3
        G = G + (dn[None, None] * (low * amt[:, None] * (1 + .10*np.sin(a*9 + seed)[None]))[..., None]); side = np.cross(tt, dv); G = G + side[:, None] * (.016 * np.sin(f[:, None]*26 + seed) * low * (amt[:, None] > .02))[..., None]
    w = armW(r, k, np.repeat(f, len(a) + 1), fe); return grid(G, mat, w, closed=True, ref=c[:, None]), G, c
def ring_tube(G, rad, mat, skin, sides=6):
    return tube(np.vstack([G, G[:1]]), rad, mat, skin, sides=nq(sides, 4), caps=False)
def rimW(p, r, k, f): w = armW(r, k, np.full(len(p.P), f), .527); p.skin = w; return p
def sleeve0(r, k, mat, trim=None, rad=None, fold=.06, f1=.97, drop=None, cuff=.012, ext=0.):
    rad = rad or ([0, .12, .3, .5, .7, .9, 1.], [.082, .080, .070, .064, .060, .050, .044]); rad = (rad[0], [v * r.bulk ** .8 for v in rad[1]])
    p, G, c = limb(r, k, 0, f1, rad, mat, m=30 if drop else 24, n=30 if drop else 20, fold=fold, seed=1.3 if k == 'R' else 4.1, drop=drop, ext=ext); r.add(p)
    if trim is not None:
        n = len(G); j = max(1, int(n * .09)); Z = G[-1-j:]; ce = c[-1-j:]; Z = ce[:, None] + (Z - ce[:, None]) * 1.02; f = np.linspace(0, f1, n)[-1-j:]; q = grid(Z, trim, armW(r, k, np.repeat(f, Z.shape[1] + 1), .527), closed=True, ref=ce[:, None]); r.add(q); r.add(rimW(ring_tube(G[-1], cuff*.45, trim, None), r, k, f1))
    return G, c
def bracer(r, k, mat, rim, f0=.60, f1=.965, sc=1., knob=True):
    b = r.bulk ** .8 * sc; p, G, c = limb(r, k, f0, f1, ([f0, f0+.06, .78, .92, f1], [.078*b, .074*b, .066*b, .057*b, .058*b]), mat, m=10, n=20); r.add(p)
    for i, f in ((0, f0), (-1, f1)): r.add(rimW(ring_tube(G[i], .0055, rim, None), r, k, f))
    j = len(G) // 2; r.add(rimW(ring_tube(c[j] + (G[j] - c[j]) * 1.03, .0035, rim, None), r, k, .78))
def hand(r, k, skin, kind=None, glove=None):
    h = r.c['pose']['hand' + k]; kind = h['kind']; v, f, n, J, th = HD.hand_mesh(kind, h.get('rs', 1.6), round(r.c.get('hand_b', 1.), 2), (3600, 1500, 500)[Q.lv]); S = np.diag([-1., 1, 1]) if k == 'L' else np.eye(3)
    col = np.broadcast_to(skin.col, (len(v), 3)).copy(); nm = HD.nail_mask(J, th, v); 
    kn = np.zeros(len(v))
    for j in J:
        for q in j[:3]: kn = np.maximum(kn, np.exp(-(np.linalg.norm(v - np.array(q), axis=1) / 1.15) ** 2))
    col *= 1 - kn[:, None] * [.06, .22, .24]
    for q, rr in [(j, x) for j, x in zip(J, HD.FR)] + [(th, .95)]:
        a, b = np.array(q[-2]), np.array(q[-1]); u = HD.unit3(b - a); c0 = np.array([0, b[1], 0.]); o = (b - c0) if kind == 'grip' else np.array([0, 0, -1.]); o = HD.unit3(o - u * (o @ u)); d = v - b; m = (d @ o > rr*.30) & (d @ u > -rr*.5) & (np.abs(d @ np.cross(o, u)) < rr*.62); col[m] = col[m] * .55 + srgb('#e9c4b0') * .45
    p = solid(v, f, n, skin, 'hand' + k, 1., None, col); M = r.hm[k].copy(); L = np.eye(4); L[:3, :3] = S; p.move(M @ L); r.add(p)
# ───────── 어깨 갑옷
def pauldron(r, k, mat, rim, lames=5, r0=.098, dr=.006, L=.19, span=205, beast=None, dome=True, flare=.016, tilt=0.):
    sd = -1 if k == 'R' else 1; S, E = r.sh[k], r.el[k]; ax = unit(E - S); out = unit(r.Rc @ [sd * 1., .55, .05]); o = unit(out - ax * (out @ ax)); q = np.cross(ax, o); b = r.bulk; sk = lambda f: {'uarm'+k: np.clip(f, 0, 1)*.85, 'chest': 1 - np.clip(f, 0, 1)*.85}
    a = np.radians(np.linspace(-span/2, span/2, nq(18, 7))); hgt = L / lames
    for i in range(lames):
        s0 = -.012 + i*hgt*.92; s1 = s0 + hgt*1.28; R0 = (r0 + dr*i)*b; rows = []
        for t in np.linspace(0, 1, 4):
            s = s0 + (s1 - s0)*t; R = R0 + flare*t*t; rows.append(S + ax*s + (o*np.cos(a)[:, None] + q*np.sin(a)[:, None]) * (R * (1 + .05*np.cos(a)))[:, None] + o*.004)
        G = np.array(rows); g = (i + .5) / lames; p = grid(G, mat, None, ref=(S + ax*(s0 + s1)/2)[None, None]); p.skin = {n: np.full(len(p.P), v) for n, v in sk(.25 + .75*g).items()}; r.add(p)
        ed = np.vstack([G[0, :1], G[1:, 0], G[-1], G[1:, -1][::-1], G[0, -1:]]) if Q.lv < 2 else G[-1]; e = tube(crv(ed, nq(40, 12)), .0042, rim, None, sides=nq(6, 3), caps=False); e.skin = {n: np.full(len(e.P), v) for n, v in sk(.25 + .75*g).items()}; r.add(e)
    if dome:
        el = np.radians(np.linspace(4, 92, nq(9, 5))); az = np.linspace(0, 2*np.pi, nq(26, 10), endpoint=False); up = -ax; R = r0*1.03*b; c = S + ax*.008
        G = c + (up*np.cos(el)[:, None, None] * .62 + (o*np.cos(az)[:, None] + q*np.sin(az)[:, None])[None] * np.sin(el)[:, None, None]) * R + o*.004; p = grid(G, mat, None, closed=True, ref=c[None, None]); p.skin = {n: np.full(len(p.P), v) for n, v in sk(.2).items()}; r.add(p); e = ring_tube(G[-1], .0052, rim, None); e.skin = {n: np.full(len(e.P), v) for n, v in sk(.2).items()}; r.add(e)
    if beast: 
        bm, sc, fw = beast; F = unit(o*.80 + r.Rc @ [sd*.1, .1, fw]); M = frame(S + F*(r0*b - .012) + ax*.018, look(-ax, F), sc); p = beast_mask(bm); p.move(M); p.skin = {n: np.full(len(p.P), v) for n, v in sk(.3).items()}; r.add(p)
@lru_cache(None)
def _beast(tr):
    f = lambda p: _bs(p)
    v, t = SD.mesh(f, (-7, -7.5, -3), (7, 7.5, 7), .17); v, t = SD.decimate(v, t, tr); return v, t, SD.grad(f, v, .05)
def _bs(p):
    x, y, z = p; q = (np.abs(x), y, z); d = SD.ell(q, (0, 0, 0), (4.3, 4.2, 2.2)); d = SD.smin(d, SD.ell(q, (0, -.9, 2.3), (2.1, 1.5, 2.3)), .9)      # 얼굴, 주둥이
    d = SD.smin(d, SD.ell(q, (0, -.1, 4.3), (.95, .62, .6)), .5); d = SD.smin(d, SD.path(q, [(.5, 1.6, 2.6), (2.0, 2.3, 2.4), (3.5, 2.0, 1.0)], [.55, .75, .4]), .4)   # 코, 눈썹
    d = np.minimum(d, SD.sph(q, (1.65, 1.0, 2.15), .78)); d = SD.smax(d, -SD.sph(q, (1.72, 1.0, 2.95), .24), .1)
    d = SD.smax(d, -SD.ell(q, (0, -2.5, 3.0), (1.75, .95, 2.6)), .3); d = SD.smin(d, SD.ell(q, (0, -3.7, 1.9), (1.75, .7, 1.9)), .4)     # 벌린 입, 아래턱
    for a, b, r in (((1.25, -1.7, 3.5), (1.15, -3.0, 3.6), .36), ((.45, -1.75, 4.05), (.45, -2.25, 4.1), .22), ((1.05, -3.5, 3.1), (1.05, -2.4, 3.25), .28)): d = np.minimum(d, SD.cone(q, a, b, r, .05))
    d = SD.smin(d, SD.path(q, [(2.7, 3.0, .8), (3.6, 4.6, .6), (3.2, 6.2, .9)], [.75, .5, .08]), .4)                                       # 뿔
    for i, an in enumerate(np.linspace(-100, 62, 7)):                                                                                       # 갈기 소용돌이
        a = np.radians(an); cx, cy = 4.4*np.cos(a), 4.3*np.sin(a) ; d = SD.smin(d, SD.ell(q, (max(cx, .5), cy, .2), (1.15, 1.05, .95)), .18); d = SD.smax(d, -SD.sph(q, (max(cx, .5), cy, 1.25), .34), .2)
    return d
def beast_mask(mat): v, t, n = _beast((2600, 900, 260)[Q.lv]); return solid(v, t, n, mat, 'chest', 1.)
# ───────── 허리와 치마
class Skirt0:
    """두 다리를 감싸는 치마 곡면 S(각도, 내려온 비율)"""
    def __init__(s, r, torso, top=.02, hem=.12, flare=.06, rl=.115):
        if r.c.get('ride'): hem, flare = max(hem, .50), .02      # 말을 탔을 때는 무릎 아래까지만 드리운다
        s.r, s.t, s.top, s.hem, s.flare, s.rl = r, torso, top, hem, flare, rl
        s.ang = [0, 60, 120, 180, 240, 300]; s.names = []
        for i, a in enumerate(s.ang): P = [s.S(np.radians(a), f)[0] for f in (.18, .58, 1.)]; s.names.append(r.spring(f'sk{i}', P, 'hips', stiff=.34, drag=.42, grav=.25, wind=.55))
    def leg(s, k, y):
        r = s.r; a, b, c = r.hj[k], r.kn[k], r.an[k]; ys = [c[1], b[1], a[1]] if b[1] > c[1] else [c[1], c[1]+1e-3, a[1]]; return np.stack([np.interp(y, ys, [c[i], b[i], a[i]]) for i in (0, 2)], -1)
    def S(s, th, f, off=0.):
        th, f = np.broadcast_arrays(np.atleast_1d(np.asarray(th, float)), np.asarray(f, float)); sh = th.shape; th, f = th.ravel(), f.ravel(); r = s.r
        top = r.warp(s.t.pt(th, np.full(len(th), s.top), .012)); y = top[:, 1]*(1-f) + s.hem*f; d = np.stack([np.sin(th), np.cos(th)], 1); yaw = np.arctan2(r.Rp[0, 2], r.Rp[2, 2]); c, q = np.cos(yaw), np.sin(yaw); d = np.stack([d[:, 0]*c + d[:, 1]*q, -d[:, 0]*q + d[:, 1]*c], 1)
        L, R = s.leg('L', y), s.leg('R', y); C = (L + R)/2; rl = s.rl*r.bulk + s.flare*f; a = ((L - C)*d).sum(1) + rl; b = ((R - C)*d).sum(1) + rl; rr = np.logaddexp(a*22, b*22)/22 - .012; P = np.stack([C[:, 0] + d[:, 0]*rr, y, C[:, 1] + d[:, 1]*rr], 1)
        g = sstep(.0, .42, f)[:, None]; P2 = np.stack([top[:, 0], y, top[:, 2]], 1); P = P2*(1-g) + P*g; P[:, [0, 2]] += d * np.asarray(off if np.ndim(off) == 0 else np.broadcast_to(off, sh).ravel()[:, None]); s.d = d; return P.reshape(sh + (3,))
    def weights(s, th, f):
        th = np.degrees(np.asarray(th, float).ravel()) % 360; f = np.broadcast_to(f, np.shape(f)).ravel() if np.size(f) > 1 else np.full(len(th), float(f)); w = {}
        for i, a in enumerate(s.ang):
            d = np.abs((th - a + 180) % 360 - 180); g = np.clip(1 - d/60, 0, 1); cw = s.r.chainW(f, [.18, .58], s.names[i], 'hips')
            for n, v in cw.items(): w[n] = w.get(n, 0) + v*g
        return w
    def cloth(s, mat, th0=-180, th1=180, f0=0., f1=1., off=0., fold=.018, nf=11, m=20, n=90, seed=0., sharp=1.5, trim=None, tw=.07, hemwave=.0, rim=None, edge=True, pinch=0.):
        """주름진 치마폭. th 각도(도)"""
        full = th1 - th0 >= 359.9; f = np.linspace(f0, f1, nq(m, 6))[:, None]; N = nq(n, 8)
        th = np.radians(np.linspace(th0, th1, N, endpoint=not full))[None]; th = np.broadcast_to(th, (len(f), N)); tt = th + .10*np.sin(th*3 + seed) 
        def sf(f, th, extra=0.):
            tt = th + .12*np.sin(th*3 + seed); w = np.sin(tt*nf + seed + .6*np.sin(f*4 + tt*2)); w = np.sign(w)*np.abs(w)**(1/sharp); g = sstep(.0, .5, f)*(1 + .5*f); ff = f*(1 - hemwave*(.5 + .5*np.sin(tt*nf*.5 + seed))*f) - pinch*np.exp(-(th/.25)**2)*f*f*.0
            return s.S(th, ff, off + extra + fold*g*w + fold*.45*g*np.sin(tt*nf*2.3 + 1 + seed))
        F = np.broadcast_to(f, th.shape); G = sf(F, th); c = G.mean(1, keepdims=True); c = np.broadcast_to(c, G.shape).copy(); p = grid(G, mat, None, closed=full, ref=c)
        ex = (lambda A: np.concatenate([A, A[:, :1]], 1)) if full else (lambda A: A); p.skin = s.weights(ex(th), ex(F)); s.r.add(p)
        if trim is not None:
            f2 = np.linspace(f1 - tw, f1, 4)[:, None]; F2 = np.broadcast_to(f2, (4, N)); G2 = sf(F2, th[:4], .0035); q = grid(G2, trim, None, closed=full, ref=c[:4]); q.skin = s.weights(ex(th[:4]), ex(F2)); s.r.add(q)
            if edge and not full:
                for e in (0, -1):
                    fw = np.linspace(f0, f1, nq(m, 6))[:, None]; da = np.radians(tw*62)*(1 if e == 0 else -1); th3 = th[0, e] + da*np.linspace(0, 1, 4)[None]*(1.3 - .6*fw); G3 = sf(np.broadcast_to(fw, (len(fw), 4)), np.broadcast_to(th3, (len(fw), 4)), .004); q = grid(G3, trim, None, ref=np.broadcast_to(c[:, :1], G3.shape)); q.skin = s.weights(np.broadcast_to(th3, (len(fw), 4)), np.broadcast_to(fw, (len(fw), 4))); s.r.add(q)
        if rim is not None:
            e = tube(np.vstack([G[-1], G[-1][:1]]) if full else G[-1], .0045, rim, None, sides=nq(5, 3), caps=False); e.skin = s.weights(np.repeat(np.r_[th[-1], th[-1][:1]] if full else th[-1], nq(5, 3) + 1), np.full(len(e.P), f1)); s.r.add(e)
        return G
    def plate(s, th0, th1, f0, f1, mat, rim, off=.02, m=12, n=12, flare=.02, shape='round', rr=.0055, band=None, tass=None):
        off = off + .012
        """치마 위에 드리운 갑옷판"""
        a = np.linspace(0, 1, nq(m, 5)); u = np.linspace(-1, 1, nq(n, 5)); A, U = np.meshgrid(a, u, indexing='ij'); wid = (th1 - th0)/2; mid = (th0 + th1)/2; w = wid*(1 + .10*A)
        bot = {'round': 1 - .14*np.abs(U)**3, 'point': 1 - .22*np.abs(U)**1.2, 'flat': np.ones_like(U), 'ruyi': 1 - .10*(np.cos(U*np.pi*1.5)*.5 + .5) + .0*U}[shape]; F = f0 + (f1 - f0)*A*bot; TH = np.radians(mid + U*w); G = s.S(TH, F, off + flare*A*A); p = grid(G, mat, None, ref=np.broadcast_to(G.mean((0, 1)) - .25*unit(np.r_[np.sin(np.radians(mid)), 0, np.cos(np.radians(mid))])*1., G.shape)); p.skin = s.weights(TH, F*.86); s.r.add(p)
        ed = lambda Z: np.concatenate([Z[:, 0], Z[-1, 1:-1], Z[:, -1][::-1]]); c = crv(ed(G), nq(44, 12)); tx = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(ed(TH))), ed(TH)); fx = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(ed(F))), ed(F)); S_ = nq(6, 3); e = tube(c, rr, rim, None, sides=S_, caps=False); e.skin = s.weights(np.repeat(tx, S_+1), np.repeat(fx, S_+1)*.86); s.r.add(e)
        if band is not None:
            j = max(2, len(a)//3); z = G[-j:]; p2 = grid(z + unit(p.N.reshape(G.shape)[-j:])*.003, band, None, ref=np.broadcast_to(G.mean((0, 1)) - .25*unit(np.r_[np.sin(np.radians(mid)), 0, np.cos(np.radians(mid))]), z.shape)); p2.skin = s.weights(TH[-j:], F[-j:]*.86); s.r.add(p2)
        return G
def belt(r, t, mat, rim, y0=-.005, y1=.065, off=.016, buckle=None, bsc=.0100, by=None):
    r.T(t.shell(y0, y1, mat, off, m=4, n=48)); th = np.linspace(-np.pi, np.pi, nq(48, 16))
    for y in (y0, y1): r.T(tube(t.pt(th, np.full(len(th), y), off), .0065, rim, sides=nq(6, 4), caps=False))
    if buckle is not None: p = beast_mask(buckle); y = (y0+y1)/2 if by is None else by; p.move(frame([0, y, t.zf(np.array(0.), np.array(y)) + off + .006], None, bsc)); r.T(p)
def sash0(r, sk, mat, side=1, f1=.62, th=24, w=.05, seed=0, off=.050):
    """허리끈 자락"""
    a = np.linspace(0, 1, nq(14, 5))[:, None]; u = np.linspace(-1, 1, 5)[None]; F = np.broadcast_to(.03 + a*(f1 - .03), (len(a), 5)); TH = np.radians(side*th) + .03*np.sin(a*5 + seed) + u*(w*(1 + .5*a)); G = sk.S(TH, F, off + .006*np.sin(a*7 + u*2 + seed) + .012*a); p = grid(G, mat, None, ref=G.mean((0, 1))[None, None] - .3*unit(np.r_[np.sin(np.radians(side*th)), 0, np.cos(np.radians(side*th))])); p.skin = sk.weights(TH, F); r.add(p)
# ───────── 다리
def legs(r, mat, greave=None, rim=None, boot=None, sole=None, ground=True):
    for k, sd in (('R', -1), ('L', 1)):
        A, K, N, f = r.hj[k], r.kn[k], r.an[k], r.fy[k]; C = crv([A, K + (K - (A+N)/2)*.06, N], nq(18, 7)); t = np.linspace(0, 1, len(C)); b = r.bulk ** .7; R = smooth_prof(t, [0, .25, .48, .62, .88, 1], [.092*b, .088*b, .068*b, .072*b, .056*b, .05*b]); S_ = nq(14, 7); R = R*(1 + .03*np.sin(t*40)); p = tube(C, R, mat, None, sides=S_, caps=False, up=(0, 0, 1)); w = sstep(.40, .60, np.repeat(t, S_+1)); p.skin = {'thigh'+k: 1-w, 'shin'+k: w}; r.add(p)
        if greave is not None:
            d = unit(N - K); fw = unit(np.array([np.sin(np.radians(f[2])), 0, np.cos(np.radians(f[2]))])); fw = unit(fw - d*(fw@d)); q = np.cross(d, fw); L = np.linalg.norm(N - K); a = np.radians(np.linspace(-112, 112, nq(14, 7))); s = np.linspace(.0, .84, nq(9, 5)); rr = smooth_prof(s, [0, .1, .35, .7, .84], [.074*b, .080*b, .084*b, .068*b, .070*b]); G = K + d*(s*L)[:, None, None] + (fw*np.cos(a)[:, None] + q*np.sin(a)[:, None])[None]*(rr[:, None]*(1 + .10*np.cos(a)**6))[..., None]; r.add(grid(G, greave, 'shin'+k, ref=(K + d*(s*L)[:, None])[:, None]))
            r.add(tube(np.vstack([G[:, 0], G[-1], G[:, -1][::-1], G[0][::-1]]), .0042, rim, 'shin'+k, sides=nq(5, 3), caps=False)); el = np.radians(np.linspace(0, 88, 6)); az = np.linspace(0, 2*np.pi, nq(16, 8), endpoint=False); G = K + fw*.055*b + (fw*np.cos(el)[:, None, None]*.55 + (q*np.cos(az)[:, None] + d*np.sin(az)[:, None])[None]*np.sin(el)[:, None, None])*.066*b; r.add(grid(G, greave, 'shin'+k, closed=True, ref=K[None, None])); r.add(ring_tube(G[-1], .004, rim, 'shin'+k, 5))
        M = frame([N[0], N[1] - .088, N[2]], rot('y', f[2]), .0106); v, t_, n = _boot((1500, 600, 200)[Q.lv]); col = np.where((v[:, 1:2] < 1.5), srgb('#16120f')[None] if sole is None else sole.col[None], boot.col[None]); p = solid(v, t_, n, boot, 'foot'+k, 1., M, col); r.add(p)
@lru_cache(None)
def _boot(tr):
    def f(p):
        x, y, z = p; d = SD.cone(p, (0, 16, -2.2), (0, 7, -1.8), 5.3, 4.2); d = SD.smin(d, SD.cone(p, (0, 5.2, -2.8), (0, 4.2, 8.5), 4.0, 3.5), 2.2); d = SD.smin(d, SD.cone(p, (0, 4.0, 11.5), (0, 6.4, 18.4), 3.3, 1.2), 2.4); d = SD.smax(d, -(y - 1.2), .5)
        so = SD.smin(SD.box(p, (0, .75, -2.5), (4.1, .75, 4.6), .7), SD.box(p, (0, .75, 7.5), (4.5, .75, 6.8), .7), 2.); d = np.minimum(d, so); return d + .10*np.sin(y*1.7 + z*.4)*np.exp(-((y - 9)/3.5)**2)
    v, t = SD.mesh(f, (-7, -.6, -9), (7, 21.5, 21), .32); v, t = SD.decimate(v, t, tr); return v, t, SD.grad(f, v, .08)
# ───────── 망토
def cape0(r, t, mat, lining=None, trim=None, rim=None, hem=.16, width=.42, wind=(0, 0, -.10), fold=.030, nf=6.5, top=.475, back=.03, chains=3, clasp=None, seed=0., y_off=0., wtop=.205):
    if r.c.get('ride'): hem, width, wind = .70, min(width, .46), (0, .20, -.52)
    U0 = wtop*r.bulk; yw = r.Rc; 
    def S(u, f, extra=0.):
        u, f = np.broadcast_arrays(np.asarray(u, float), np.asarray(f, float)); yt = top + y_off + .050*(1 - np.abs(u)**1.6); zb = t.prof(np.minimum(yt, .5))[2]; x0 = u*U0; z0 = -(zb*(1 - .55*np.abs(u)**2.6)) - back; P0 = r.warp(np.stack([x0.ravel(), yt.ravel(), z0.ravel()], 1)).reshape(u.shape + (3,))
        g = f**1.25; lat = yw @ [1., 0, 0]; lat = unit([lat[0], 0, lat[2]]); bk = unit(np.cross([0, 1., 0], lat))*-1 if False else unit(np.array([-lat[2]*-1, 0, -lat[0]])); 
        y = P0[..., 1]*(1 - f) + hem*f; sp = (width - U0)*g*u; out = (.055*sstep(0, .25, f) + .16*g) - .10*np.abs(u)**2*g; fl = fold*sstep(.0, .55, f)*(np.sin(u*nf*np.pi/1.0 + seed + .8*np.sin(f*3)) + .4*np.sin(u*nf*6.1 + 2 + seed))
        P = P0.copy(); P[..., 1] = y; P = P + lat*sp[..., None] + bk*(out + fl + extra)[..., None] + np.asarray(wind, float)*(g**1.3)[..., None]*(1 + .25*np.sin(u*3 + seed))[..., None]; P[..., 1] += .03*np.sin(u*5 + seed)*g; return P
    us = np.linspace(-.82, .82, chains); nm = []
    for i, u in enumerate(us): nm.append(r.spring(f'cape{i}', [S(u, f).reshape(3) for f in (.06, .30, .54, .78, 1.)], 'chest', stiff=.10, drag=.30, grav=.35, wind=1.))
    def wt(u, f):
        u, f = u.ravel(), f.ravel(); w = {}; x = np.clip((u + .82)/1.64*(chains - 1), 0, chains - 1)
        for i in range(chains):
            g = np.clip(1 - np.abs(x - i), 0, 1)
            for n, v in r.chainW(f, [.06, .30, .54, .78], nm[i], 'chest').items(): w[n] = w.get(n, 0) + v*g
        return w
    f, u = np.meshgrid(np.linspace(0, 1, nq(26, 8)), np.linspace(-1, 1, nq(54, 11)), indexing='ij'); ref = np.broadcast_to(r.hip + [0, .2, 0], f.shape + (3,))
    for m_, ex, flip in ((mat, .0, 1), (lining, -.006, -1)):
        if m_ is None: continue
        p = grid(S(u, f, ex), m_, None, ref=ref); p.skin = wt(u, f)
        if flip < 0: p.N = -p.N; p.F = p.F[:, ::-1]
        r.add(p)
    if trim is not None:
        for uu, ff in ((np.linspace(-1, 1, nq(54, 11))[None].repeat(3, 0), np.linspace(.93, 1, 3)[:, None].repeat(nq(54, 11), 1)), *[(np.linspace(e, e*.90, 3)[None].repeat(nq(26, 8), 0), np.linspace(0.02, 1, nq(26, 8))[:, None].repeat(3, 1)) for e in (-1, 1)]): p = grid(S(uu, ff, .004), trim, None, ref=np.broadcast_to(ref[0, 0], uu.shape + (3,))); p.skin = wt(uu, ff); r.add(p)
    if rim is not None:
        uu = np.r_[np.full(nq(26, 8), -1.), np.linspace(-1, 1, nq(54, 11)), np.full(nq(26, 8), 1.)]; ff = np.r_[np.linspace(0, 1, nq(26, 8)), np.ones(nq(54, 11)), np.linspace(1, 0, nq(26, 8))]; sd = nq(5, 3); p = tube(S(uu, ff), .0045, rim, None, sides=sd, caps=False); p.skin = wt(np.repeat(uu, sd+1), np.repeat(ff, sd+1)); r.add(p)
    # 어깨의 주름 뭉치와 고정 장식
    uu = np.linspace(-1.06, 1.06, nq(30, 10)); c = S(uu, np.zeros_like(uu) + .005); c[:, 1] += .010; p = tube(c, .026 + .006*np.sin(uu*17), mat, None, sides=nq(10, 5), ry=.018); r.add(p); p.skin = 'chest'
    if clasp is not None:
        for e in (-1, 1): r.add(beast_mask(clasp).move(frame(c[0 if e < 0 else -1] + r.Rc @ [e*-.004, .0, .022], r.Rc @ rot('y', e*24), .0052)).bind('chest'))
    return S
def scarf(r, mat, R=.088, y=.560, rad=.026, seed=0., turns=2, drop=0):
    for i in range(turns):
        a = np.linspace(np.pi - .02, 3*np.pi + .02, nq(40, 12)); rr = R + .008*i; c = np.stack([rr*1.08*np.sin(a), y - .024*i + .018*np.cos(a + .3*i) * -1 + .005*np.sin(a*3 + seed), rr*np.cos(a)*1.0 + .004], 1); p = tube(c, rad*(1 + .16*np.sin(a*7 + seed + i*2)), mat, sides=nq(12, 6), caps=False, ry=rad*.85); r.T(p, 'chest')
def collar(r, t, mat, edge=None, w=.05, off=.012, y0=.10, rim=None):
    """오른쪽 여밈 깃. 왼쪽 깃이 위로 온다"""
    for s, o in ((-1, off), (1, off + .005)):
        pts = [(s*2.3, .565), (s*1.55, .555), (s*.72, .50), (s*.22, .36), (-s*.30, .22), (-s*.62, y0)]; r.T(t.strip(pts, w, mat, o))
        if edge is not None: r.T(t.strip([(a + s*.0, b) for a, b in pts], w*.34, edge, o + .005))
class Rig(Rig0):
    def __init__(s, c):
        super().__init__(c); g = c.get('neck', {}); d = s.Rh @ np.array([0, .146 - g.get('drop', .030), .030 + g.get('fwd', .006)]); s.headpos = s.at(.60) + d; B = s.bones; B['head'] = (s.at(.60) + s.Rh @ [0, .032, 0], 'neck'); s.HM = frame(s.headpos, s.Rh, CM*1.055*c.get('head_s', 1.))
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
class Skirt(Skirt0):
    """주름을 깊고 불규칙하게"""
    def cloth(s, mat, *a, fold=.018, nf=11, sharp=1.5, **k): return super().cloth(mat, *a, fold=fold*1.45, nf=nf + 2, sharp=sharp*1.25, **k)
    def plate(s, *a, off=.02, **k): return super().plate(*a, off=off + .016, **k)
def sash(r, sk, mat, side=1, f1=.62, th=24, w=.05, seed=0, off=.050): return sash0(r, sk, mat, side, f1, th, w, seed, off + .026)
def sleeve(r, k, mat, trim=None, rad=None, fold=.06, *a, **kw): return sleeve0(r, k, mat, trim, rad, fold*1.5, *a, **kw)
def cape(r, t, mat, *a, fold=.030, **kw): return cape0(r, t, mat, *a, fold=fold*1.35, **kw)
