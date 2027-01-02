"""머리에 얹는 것과 털, 무기. 털은 큰 다발, 중간 갈래, 잔털의 세 단계 리본"""
import numpy as np
from kit import *
from body import *
import face as FC, sdf as SD
rng = lambda s: np.random.default_rng(s)
def ray(f, o, d, far=17.):
    """바깥에서 안쪽으로 구면 추적"""
    d = unit(d).astype('f4'); o = np.broadcast_to(np.asarray(o, 'f4'), d.shape); t = np.full(len(d), far, 'f4')
    for _ in range(46): p = o + d*t[:, None]; t -= np.clip(f((p[:, 0], p[:, 1], p[:, 2])), -1, 4)*.72
    return t
class Head0:
    O = np.array([0, 2.2, -1.2])
    def __init__(s, r, face):
        s.r, s.P, s.name = r, FC.params(face), face; s.f = FC.face_sdf(s.P); s.M = r.HM
    def front(s, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); d = np.tile([0, 0, 1.], (x.size, 1)); o = np.stack([x.ravel(), y.ravel(), 0*x.ravel()], 1).astype('f4'); t = np.full(x.size, 14., 'f4')
        for _ in range(46): p = o + d*t[:, None]; t -= np.clip(s.f((p[:, 0].astype('f4'), p[:, 1].astype('f4'), p[:, 2].astype('f4'))), -1, 4)*.72
        return t.reshape(x.shape)
    def add(s, p, skin='head'):
        for q in (p if isinstance(p, list) else [p]):
            if q is None: continue
            q.move(s.M); q.skin = skin if skin is not None else q.skin; s.r.add(q)
        return p
    def rimdir(s, th, y): # 테두리 높이 y 를 지나는 방향
        R = 8.6; return unit(np.stack([np.sin(th)*R*.86, y - s.O[1], np.cos(th)*R - s.O[2]*.0], -1))
    def wrap(s, rim, crown=(0, 1, -.28), off=.3, m=12, n=48, top=None, t1=1.):
        """테두리 rim(도 -> y)에서 정수리까지 머리를 감싼 곡면 [m,n,3] (cm)"""
        th = np.linspace(-np.pi, np.pi, nq(n, 14), endpoint=False); a = np.degrees(th); yy = smooth_prof(np.abs(a), *rim); D0 = s.rimdir(th, yy); K = unit(np.array(crown, float)); t = np.linspace(0, t1, nq(m, 6)); G = []
        for q in t:
            w = np.arccos(np.clip(D0 @ K, -1, 1)); D = (np.sin((1-q)*w)[:, None]*D0 + np.sin(q*w)[:, None]*K)/np.sin(w)[:, None]; G.append(D)
        D = np.array(G); r_ = ray(s.f, s.O, D.reshape(-1, 3)).reshape(D.shape[:2]); o = off(t[:, None], a[None]) if callable(off) else off; G = s.O + D*(r_ + o)[..., None]; 
        if top is not None: G = top(G, t, th)
        return G, t, th
    def hair(s, mat, rim=([0, 14, 30, 46, 60, 74, 84, 98, 135, 180], [7.5, 7.9, 7.6, 5.4, 2.9, -1.8, -.6, -2.2, -6.0, -8.0]), off=.34, crown=(0, 1, -.30), m=14, n=72, vol=.25, seed=3, widow=0.):
        rr = (rim[0], [v - (widow if i == 0 else 0) for i, v in enumerate(rim[1])]); o = lambda t, a: off*np.sqrt(np.clip(t*9, 0, 1)) + vol*np.sin(np.pi*np.clip(t, 0, 1)) + .10*np.sin(np.radians(a)*17 + seed)*np.clip(t*5, 0, 1)
        G, t, th = s.wrap(rr, crown, o, m, n); uv = np.stack(np.meshgrid(np.linspace(0, 9, G.shape[1] + 1), t*3.2), 2); p = grid(G, mat, closed=True, ref=s.O, uv=uv); s.add(p); return G
    def knot(s, mat, c=(0, 11.6, -3.6), r=2.1, h=2.6, tilt=-20, band=None):
        pf = [(0, h*1.0), (r*.55, h*.93), (r*.92, h*.62), (r, h*.28), (r*.86, -.05*h), (r*.62, -.30*h)]; M = frame(c, rot('x', tilt)); p = lathe(pf, mat, seg=nq(22, 8)); p.UV = p.UV*[1, .5]; s.add(p.move(M))
        if band is not None: s.add(lathe([(r*.66, -.30*h), (r*.82, -.34*h), (r*.86, -.14*h), (r*.80, -.02*h)], band, seg=nq(22, 8)).move(M))
        return M
    def rimtube(s, G, rad, mat, off=0.): c = s.O + (G - s.O)*(1 + off); s.add(ring_tube(c, rad, mat, 'head', 8))
    def paths(s, root, d0, length, n=7, grav=.5, curl=0., seed=0, keep=.22):
        """뿌리에서 자라 나오는 가닥. 얼굴 안으로 파고들지 않게 민다"""
        R = rng(seed); p = np.asarray(root, 'f4').copy(); d = unit(d0).astype('f4'); L = np.broadcast_to(length, (len(p),)); o = [p.copy()]; ph = R.uniform(0, 6.28, len(p))
        for i in range(n - 1):
            d = unit(d + np.array([0, -grav/n*2, 0]) + curl*np.stack([np.sin(ph + i*1.9), 0*ph, np.cos(ph + i*1.9)], 1)).astype('f4'); p = p + d*(L/(n-1))[:, None]; dd = s.f((p[:, 0], p[:, 1], p[:, 2])); g = SD.grad(s.f, p, .1); p = (p + g*np.clip(keep - dd, 0, 2)[:, None]).astype('f4'); o.append(p.copy())
        return np.stack(o, 1)
    def roots(s, pts): x, y = np.asarray(pts, float).T; z = s.front(x, y); return np.stack([x, y, z - .08], 1)
    def strands(s, root, d0, length, w, mat, **k): return s.add(cards(s.paths(root, d0, length, **k), w, mat, 'head', sides=4 if Q.lv == 0 else 3))
    def brows(s, pts, mat, n=46, L=1.0, w=.055, lift=.35, seed=5, rise=.9):
        """눈썹 털. pts 는 (x,y) 중심선"""
        n = nt(n, 10); R = rng(seed); c = crv(np.array(pts), 40); o = []; 
        for sd in (-1, 1):
            i = R.uniform(0, 36, n); j = i.astype(int); p = c[j].copy(); T = unit(np.gradient(c, axis=0))[j]; u = i/36; th = .26*np.sin(np.pi*np.clip(u*.9 + .12, 0, 1)); q = R.uniform(-1, 1, n); p[:, 1] += q*th; r0 = s.roots(np.stack([p[:, 0]*sd, p[:, 1]], 1)); d = np.stack([(T[:, 0]*(.4 + u))*sd, T[:, 1] + rise*(1 - u) - q*.25, np.full(n, lift)], 1); o.append(s.paths(r0, d, L*R.uniform(.7, 1.1, n), n=4, grav=.35, seed=seed + sd, keep=.05))
        s.add(cards(np.vstack(o), w/Q.q**.35, mat, 'head', sides=3, tips=.2))
def beard_bones(r, name, P, n, **k): return r.spring(name, [P(f) for f in np.linspace(0, 1, n + 1)], 'head', **k)
def long_beard(h, t, mat, length=.62, w0=(.050, .066, .062, .040, .010), n=120, sw=.0052, zoff=.038, sides=True, base=True, seed=11, stiff=.055, tri=1.2, tc=5, follow=1.):
    """가슴 앞으로 흘러내리는 긴 수염: 가운데 사슬 1, 좌우 사슬 2"""
    r = h.r; M = h.M; P0 = h.P; cy = P0['chin_y']; chin = xf(M, np.array([0, cy - .4, P0['chin_z'] + .5])); R = rng(seed)
    def C(f, u=0.):        # 가운데 선과 폭
        f = np.asarray(f, float); y = chin[1] - length*f; can = (y - r.hip[1]); z = np.array([t.zf(np.array(0.), np.array(np.clip(v, -.05, .36))) for v in np.atleast_1d(can)]).reshape(np.shape(f)); front = r.warp(np.stack([0*np.atleast_1d(can), np.atleast_1d(can), np.atleast_1d(z) + zoff], 1)).reshape(np.shape(f) + (3,))
        g = sstep(.0, .24, f)[..., None]; a = np.stack([chin[0] + 0*f, y, chin[2] + .012*f], -1); b = np.stack([chin[0] + (front[..., 0] - chin[0])*follow, y, np.maximum(front[..., 2], chin[2] - .05)], -1); return a*(1-g) + b*g
    wd = lambda f: smooth_prof(f, [0, .22, .5, .8, 1], w0); lat = r.Rc @ [1., 0, 0]; lat = unit([lat[0], 0, lat[2]]); fwd = np.cross(lat, [0, 1, 0]); fwd = fwd*np.sign(fwd @ (r.Rc @ [0, 0, 1.]))
    N = 5; nm = {u: beard_bones(r, 'beard' + 'RCL'[u+1], lambda f, u=u: C(f) + lat*u*wd(f)*.62, N, stiff=stiff, drag=.22, grav=.30, wind=1.25) for u in ((-1, 0, 1) if sides else (0,))}
    fs = list(np.linspace(0, 1, N + 1)[:-1])
    def wt(f, u):
        w = {}
        for k, ns in nm.items():
            g = np.clip(1 - np.abs(np.clip(u, -1, 1) - k), 0, 1) if sides else np.ones_like(f)
            for a, v in r.chainW(np.clip(f, 0, 1), fs, ns, 'head').items(): w[a] = w.get(a, 0) + v*g
        return w
    if base:
        f = np.linspace(-.05, .985, nq(22, 8)); a = np.linspace(0, 2*np.pi, nq(26, 10), endpoint=False); c = C(np.clip(f, 0, 1)); c[:, 1] += np.clip(-f, 0, 1)*length; W_ = wd(np.clip(f, 0, 1)); gv = 1 + .16*np.abs(np.sin(a*tc))*sstep(0, .3, f)[:, None]; G = c[:, None] + lat*(np.cos(a)[None]*W_[:, None]*gv*.92)[..., None] + fwd*(np.sin(a)[None]*(W_[:, None]*.36 + .002)*gv)[..., None]
        uv = np.stack(np.meshgrid(np.linspace(0, 5, len(a)+1), f*length/.16), 2); ff = np.repeat(f, len(a)+1); uu = np.tile(np.r_[np.cos(a), 1.], len(f)); r.add(grid(G, mat, wt(ff, uu), closed=True, ref=c[:, None], uv=uv))
    n = nt(n, 22); u = np.linspace(-1, 1, n) + R.uniform(-.03, .03, n); R.shuffle(u); jaw = lambda u: np.stack([u*4.9, cy + .1 + 6.3*np.abs(u)**2.3, 0*u], 1)
    rt = jaw(u); rt[:, 1] += R.uniform(0, 1.9, n)*(1 - np.abs(u)**2)*.9; z = h.front(rt[:, 0], rt[:, 1]); rw = xf(M, np.stack([rt[:, 0], rt[:, 1], z - .12], 1)); fe = np.clip(R.uniform(.66, 1.0, n) - .16*np.abs(u)**tri, .3, 1); k = nq(12, 6); s = np.linspace(0, 1, k); dep = R.uniform(-.15, 1., n); Pp = np.empty((n, k, 3)); Ff = np.empty((n, k))
    f0 = np.clip((chin[1] - rw[:, 1])/length, -.3, .2)
    for i in range(n):
        f = f0[i] + (fe[i] - f0[i])*s; c = C(np.clip(f, 0, 1)); c[:, 1] = chin[1] - length*f; W_ = wd(np.clip(f, 0, 1)); q = c + lat*(u[i]*W_*(1.0 + .06*np.sin(s*7 + i)))[:, None] + fwd*((dep[i]*np.sqrt(max(1 - u[i]**2*.9, .05))*W_*.44 + .003) + .004*np.sin(s*5 + i*2.1))[:, None]; g = sstep(0, .30, s)[:, None]; st = rw[i] + np.array([0, -1., 0])*(length*(fe[i] - f0[i])*s)[:, None] + fwd*(.022*np.sin(np.clip(s*3.2, 0, np.pi)))[:, None]; Pp[i] = st*(1-g) + q*g; Ff[i] = f
    p = cards(Pp, sw*R.uniform(.7, 1.15, n)/Q.q**.35, mat, None, sides=4 if Q.lv == 0 else 3); S_ = (4 if Q.lv == 0 else 3) + 1; p.skin = wt(np.repeat(Ff.ravel(), S_), np.repeat(np.repeat(u, k), S_)); r.add(p); return wt, C, lat, fwd, wd, chin
def tails(r, h, root, pts, width, mat, name, n=10, stiff=.05, grav=.35, wind=1.4, nb=4, rim=None, bow=.1):
    """띠, 리본, 두건 자락: 머리 좌표 pts 를 지나는 천"""
    c = xf(h.M, crv(np.array(pts, float), nq(n*2, 7))); f = np.linspace(0, 1, len(c)); k = crv(c, nb + 1); nm = r.spring(name, list(k), root, stiff=stiff, drag=.25, grav=grav, wind=wind); T_ = unit(np.gradient(c, axis=0)); b = unit(np.cross(T_, r.Rh @ [0, 0, 1.])); wd = np.interp(f, np.linspace(0, 1, len(width)), width)*h.M[0:3, 0].__abs__().max()/1. if False else np.interp(f, np.linspace(0, 1, len(width)), width)*CM; u = np.linspace(-1, 1, 5); nz = np.cross(b, T_); G = c[:, None] + b[:, None]*(u[None]*wd[:, None]/2)[..., None] + nz[:, None]*(bow*wd[:, None]*np.cos(u*2.5)[None])[..., None]; p = grid(G, mat, None, ref=(c - nz*.1)[:, None]); p.skin = r.chainW(np.repeat(f, 5), np.linspace(0, 1, nb+1)[:-1], nm, root); r.add(p)
    if rim is not None: 
        for e in (0, -1): q = tube(G[:, e], .0022, rim, None, sides=4, caps=False); q.skin = r.chainW(np.repeat(f, 5), np.linspace(0, 1, nb+1)[:-1], nm, root); r.add(q)
def plume(r, h, pts, mat, name, w=3.6, seed=0, nb=7, rib=None, bands=True):
    """꿩깃(치미): 심과 양쪽 깃가지, 검은 가로 띠"""
    n = nq(54, 16); c = xf(h.M, crv(np.array(pts, float), n)); f = np.linspace(0, 1, n); nm = r.spring(name, list(crv(c, nb + 1)), 'head', stiff=.16, drag=.16, grav=.10, wind=.9); T_, X, Y = framing(c, up=r.Rh @ [1, 0, 0]); wd = smooth_prof(f, [0, .06, .3, .7, .93, 1], [.25, .8, 1, .82, .45, .04])*w*CM; fs = np.linspace(0, 1, nb+1)[:-1]
    for a in (0., np.pi/2) if Q.lv < 2 else (0.,):
        d = X*np.cos(a) + Y*np.sin(a); e = Y*np.cos(a) - X*np.sin(a); u = np.linspace(-1, 1, 5); G = c[:, None] + d[:, None]*(u[None]*wd[:, None]/2*(1 if a == 0 else .45))[..., None] + e[:, None]*(np.abs(u)[None]*wd[:, None]*.16)[..., None]; uv = np.stack(np.meshgrid(np.linspace(0, 1, 5), f*9), 2); p = grid(G, mat, None, ref=(c - e*.2)[:, None], uv=uv); p.skin = r.chainW(np.repeat(f, 5), fs, nm, 'head')
        if bands:
            ff = np.repeat(f, 5); b = sstep(.30, .55, np.abs(((ff*17) % 1) - .5)*2*(.75 + .25*ff)); dark = srgb('#1a0d08'); p.C = p.C*(b[:, None]) + dark*(1 - b[:, None]); tip = sstep(.90, 1., ff)[:, None]; p.C = p.C*(1-tip) + srgb('#f2e2bd')*tip
        r.add(p)
    S_ = nq(6, 4); p = tube(c, .0034*(1.2 - f), rib or mat.but('#e9d6a0', pat='plain'), None, sides=S_, caps=False); p.skin = r.chainW(np.repeat(f, S_+1), fs, nm, 'head'); r.add(p)
def tassel(r, M, mat, L=.16, n=46, rad=.018, name=None, parent='weapon', w=.0042, cap=None, seed=2, up=(0, 1, 0)):
    """M 자리에서 중력 쪽으로 늘어진 술"""
    R = rng(seed); n = nt(n, 9); p0 = M[:3, 3]; a = R.uniform(0, 6.283, n); rr = np.sqrt(R.uniform(0, 1, n)); k = nq(8, 5); s = np.linspace(0, 1, k); X, Y = M[:3, 0], M[:3, 2]; dn = np.array([0, -1., 0]); P = np.array([p0 + (X*np.cos(q) + Y*np.sin(q))*rad*(.55 + e*.5)*np.array([1 + .9*np.sin(t*2.4) for t in s])[:, None] + dn*(L*R.uniform(.8, 1.05)*s)[:, None] for q, e in zip(a, rr)]); p = cards(P, w/Q.q**.35, mat, parent, sides=3, tips=.5)
    if name: nm = r.spring(name, [p0, p0 + dn*L*.5, p0 + dn*L], parent, stiff=.05, drag=.25, grav=.5, wind=1.2); p.skin = r.chainW(np.tile(np.repeat(s, 4), n), [0, .5], nm, parent)
    r.add(p)
    if cap is not None: r.add(lathe([(0, .012), (rad*.7, .010), (rad*1.25, -.004), (rad*1.1, -.014)], cap, parent, seg=nq(14, 6)).move(frame(p0, M[:3, :3])))
# ───────── 무기. 좌표: y = 자루 방향, 원점 = 오른손
class Arms:
    def __init__(s, r, M, skin='weapon'): s.r, s.M, s.skin = r, M, skin; r.bones[skin] = (M[:3, 3].copy(), 'root' if skin.startswith('weapon') else skin)
    def put(s, p, L=None):
        for q in (p if isinstance(p, list) else [p]):
            if L is not None: q.move(L)
            q.move(s.M); q.skin = s.skin; s.r.add(q)
    def shaft(s, y0, y1, rad, mat, band=None, at=()):
        n = nq(14, 4); s.put(tube(np.stack([0*np.linspace(0, 1, n), np.linspace(y0, y1, n), 0*np.linspace(0, 1, n)], 1), rad, mat, sides=nq(14, 7)))
        for a, b in at: s.put(lathe([(rad*1.02, a), (rad*1.28, a + .004), (rad*1.34, (a+b)/2), (rad*1.28, b - .004), (rad*1.02, b)], band, seg=nq(14, 7)))
    def butt(s, y, rad, mat): s.put(lathe([(0, y - .11), (rad*.35, y - .08), (rad*1.1, y - .01), (rad*1.35, y + .012), (rad*1.25, y + .05), (rad*1.02, y + .055)], mat, seg=nq(14, 7)))
    def bl(s, L, R, th, mat, n=30, y=0., **k): n = nq(n, 8); z = np.array([0, y, 0]); f = lambda P: np.c_[crv(np.array(P, float), n), np.zeros(n)] + z; s.put(blade(f(L), f(R), np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(th)), th), mat, **k))
    def beast(s, y, mat, sc=.007, both=True, x=0., z=.012, up=True):
        for e in ((1, -1) if both else (1,)): s.put(beast_mask(mat), frame([x, y, e*z], rot('y', 0 if e > 0 else 180) @ rot('z', 0 if up else 180), sc))
def glaive(a, y, steel, gold, jade, dragon):
    """청룡언월도 날"""
    a.bl([(.030, 0), (.070, .07), (.118, .18), (.142, .31), (.126, .44), (.072, .56), (-.030, .665)], [(-.026, 0), (-.044, .07), (-.040, .15), (-.022, .25), (-.020, .38), (-.036, .52), (-.036, .665)], [.011, .012, .011, .010, .008, .005, .001], steel, y=y, n=38, ridge=.62)
    a.bl([(-.030, .215), (-.075, .262), (-.118, .345)], [(-.022, .300), (-.060, .318), (-.120, .350)], [.007, .005, .001], steel, y=y, n=10); a.bl([(-.036, .09), (-.066, .11), (-.088, .145)], [(-.030, .14), (-.055, .142), (-.090, .150)], [.006, .004, .001], steel, y=y, n=8)
    t = np.linspace(0, 1, nq(40, 10)); c = np.stack([.035 + .030*np.sin(t*9.5) + .014*t, y + .05 + t*.43, 0*t], 1); r_ = .0085*np.sin(np.pi*np.clip(t*.93 + .07, 0, 1))**.6
    for e in (1, -1):
        q = c.copy(); q[:, 2] = e*(.0105 - .004*t); a.put(tube(q, r_, dragon, sides=nq(7, 4), ry=r_*.7)); a.put(beast_mask(dragon), frame([q[-1, 0], q[-1, 1] + .012, e*.009], rot('y', 0 if e > 0 else 180) @ rot('z', -18*e), .0045))
        if Q.lv == 0:
            for i in range(6, 36, 4): d = unit(c[i+1] - c[i]); nrm = np.array([-d[1], d[0], 0])*(1 if i % 8 else -1); a.put(tube([q[i], q[i] + nrm*.016 + d*.006, q[i] + nrm*.022 + d*.018], [.0035, .0025, .0004], dragon, sides=5))
    a.put(lathe([(.019, y - .10), (.026, y - .095), (.022, y - .07), (.027, y - .03), (.034, y + .0), (.022, y + .02)], gold, seg=nq(18, 8))); a.beast(y + .012, gold, .0078, z=.010)
def snake(a, y, steel, gold):
    """장팔사모의 뱀꼴 날"""
    t = np.linspace(0, 1, 30); c = .030*np.sin(t*np.pi*4.2)*(1 - .55*t); h = smooth_prof(t, [0, .06, .5, .86, 1], [.014, .034, .031, .024, 0]); a.bl(np.c_[c + h, t*.62], np.c_[c - h, t*.62], [.010, .010, .008, .006, .001], steel, y=y, n=46, ridge=.5)
    a.put(lathe([(.019, y - .13), (.030, y - .125), (.024, y - .10), (.022, y - .05), (.033, y - .02), (.026, y + .012), (.0, y + .02)], gold, seg=nq(18, 8))); a.beast(y - .015, gold, .0062, z=.014)
    for e in (-1, 1): a.bl([(e*.016, .0), (e*.060, .02), (e*.082, .075)], [(e*.016, .035), (e*.046, .045), (e*.083, .078)], [.006, .005, .001], steel, y=y - .02, n=8)
def spear(a, y, steel, silver, L=.34, w=.032, wings=True):
    t = np.linspace(0, 1, 24); h = smooth_prof(t, [0, .10, .30, .7, 1], [.011, .014, w, w*.55, 0]); a.bl(np.c_[h, t*L], np.c_[-h, t*L], [.010, .011, .009, .005, .001], steel, y=y, n=28); a.put(lathe([(.018, y - .13), (.025, y - .125), (.020, y - .09), (.021, y - .03), (.030, y - .008), (.018, y + .012), (0, y + .02)], silver, seg=nq(18, 8)))
    if wings:
        for e in (-1, 1): a.bl([(e*.012, .0), (e*.040, -.004), (e*.064, .034)], [(e*.012, .022), (e*.036, .018), (e*.065, .038)], [.006, .004, .001], silver, y=y - .02, n=8)
def halberd(a, y, steel, gold, red):
    """방천화극: 곧은 창날과 옆의 초승달 날"""
    spear(a, y + .02, steel, gold, .40, .034, False); n = 30
    for e in (1, -1):
        sc = 1. if e > 0 else .72; q = np.radians(np.linspace(-78, 78, n)); ro = .185*sc; cx = .012; out = np.c_[cx + ro*np.cos(q)*.92 + .020*sc, ro*1.12*np.sin(q)]; th = .052*sc*np.cos(q*1.08)**.75 + .001; inn = np.c_[cx + .020*sc + (ro*np.cos(q)*.92) - th, (ro*1.12 - .0)*np.sin(q)*(1 - .05*np.cos(q))]; out[:, 0] *= e; inn[:, 0] *= e; a.bl(out, inn, [.001, .006, .008, .006, .001], steel, y=y - .055, n=34, ridge=.62)
        for yy, k in ((.062, .5), (-.062, .5)): z = (ro*.92 - .030*sc)*1.0; a.put(tube([[e*.012, y - .055 + yy*sc*.8, 0], [e*(.05), y - .055 + yy*sc*.95, 0], [e*(.020 + ro*.92*np.cos(np.radians(20)) - .030), y - .055 + yy*sc, 0]], [.0085, .0065, .0085], gold, sides=nq(8, 4)))
    a.put(lathe([(.020, y - .20), (.029, y - .195), (.023, y - .17), (.023, y + .05), (.031, y + .06), (.018, y + .08)], gold, seg=nq(18, 8))); a.beast(y - .058, gold, .0068, z=.016)
def jian(a, mat, gold, grip, L=.80, w=.023, down=False, gl=.20, rad=.0148, gem=None, jew=None, wing=.062):
    """양날 검. down 이면 날이 새끼손가락 쪽으로 내려간다"""
    s = -1 if down else 1; F = np.diag([1., s, 1, 1]) if False else frame([0, 0, 0], rot('z', 180) if down else None); y0 = gl*.42; t = np.linspace(0, 1, 20); h = smooth_prof(t, [0, .05, .8, .93, 1], [w, w, w*.78, w*.62, 0]); n = nq(30, 8); f = lambda e: np.c_[crv(np.c_[e*h, y0 + .030 + t*L], n), np.zeros(n)]; a.put(blade(f(1), f(-1), np.interp(np.linspace(0, 1, n), [0, .8, 1], [.0058, .0045, .0008]), mat), F)
    a.put(lathe([(rad*.98, -gl*.56), (rad*1.04, -gl*.3), (rad, 0), (rad*1.04, gl*.2), (rad*.98, y0)], grip, seg=nq(14, 7)), F); a.put(lathe([(0, -gl*.56 - .040), (.012, -gl*.56 - .037), (.021, -gl*.56 - .022), (.022, -gl*.56 - .010), (rad*1.1, -gl*.56 + .006)], gold, seg=nq(16, 8)), F)
    def gd(p): x, y, z = p; q = (np.abs(x), y, z); d = SD.ell(q, (0, 0, 0), (2.9, 1.5, 1.35)); d = SD.smin(d, SD.path(q, [(1.5, .1, 0), (wing*70, .6, 0), (wing*100, 1.9, 0)], [1.15, .95, .35]), .5); return SD.smin(d, SD.sph(q, (wing*92, 2.0, 0), .62), .25)
    v, f_ = SD.mesh(gd, (-9.5, -3, -2.4), (9.5, 4, 2.4), .2); v, f_ = SD.decimate(v, f_, (1100, 400, 140)[Q.lv]); a.put(solid(v, f_, SD.grad(gd, v, .05), gold, a.skin), F @ frame([0, y0 + .016, 0]))
    if gem is not None:
        for e in (1, -1): a.put(lathe([(0, .0055), (.005, .0045), (.008, 0)], gem, seg=12), F @ frame([0, y0 + .016, e*.0135], rot('x', 90*e)))
    return F @ np.array([0, -gl*.56 - .038, 0, 1.])
def scabbard(r, t, mat, gold, side=1, L=.80, ang=(24, 10), w=.030):
    """허리에 찬 칼집"""
    R = rot('x', ang[0]) @ rot('z', side*ang[1]); M = frame([side*(t.prof(np.array(.03))[0] + .088), .02, .02], R); n = nq(8, 3); p = tube(np.c_[np.zeros(n), np.linspace(.05, -L, n), np.zeros(n)], w, mat, sides=nq(12, 6), ry=w*.45, up=(1, 0, 0)).move(M); r.T(p, 'hips')
    for y, h in ((.05, .05), (-.16, .03), (-.30, .03), (-L + .07, .10)): c = np.c_[np.zeros(4), np.linspace(y, y - h, 4), np.zeros(4)]; r.T(tube(c, w*np.array([1.0, 1.10, 1.10, 1.0]), gold, sides=nq(12, 6), ry=w*.5, up=(1, 0, 0)).move(M), 'hips')
def fan(a, white, tipc, wood, gold, n=11):
    """백우선"""
    a.put(lathe([(0, -.115), (.010, -.112), (.0125, -.09), (.0115, 0), (.013, .06), (.018, .085), (.010, .10)], wood, seg=nq(12, 6))); a.put(lathe([(0, -.012), (.026, -.010), (.034, 0), (.026, .010), (0, .012)], gold, seg=nq(20, 8)), frame([0, .098, 0], rot('x', 90)))
    R = rng(8)
    for lay, (m, L0, w0, z) in enumerate(((n, .300, .040, 0), (n - 2, .175, .036, .006), (n - 2, .175, .036, -.006))):
        for i in range(m):
            an = (i/(m-1) - .5)*2; th = an*(1.02 if lay == 0 else .9); L = L0*(1 - .20*an*an)*R.uniform(.96, 1.04); k = nq(16, 6); s = np.linspace(0, 1, k); d = np.array([np.sin(th), np.cos(th), 0]); q = np.array([np.cos(th), -np.sin(th), 0]); c = np.array([0, .085, z]) + d*(L*s)[:, None] + q*(an*.030*s**2)[:, None] + np.array([0, 0, 1])*(((-1)**i*.0022 + z*.4)*np.ones(k) + .012*s**2*np.sin(i*2.1))[:, None]; w = smooth_prof(s, [0, .18, .6, .9, 1], [.12, .55, 1, .78, .08])*w0; u = np.linspace(-1, 1, 5); G = c[:, None] + q*(u[None]*w[:, None]/2)[..., None] + np.array([0, 0, 1.])*(-np.abs(u)[None]*w[:, None]*.10)[..., None]; p = grid(G, white, uv=np.stack(np.meshgrid(np.linspace(0, 1, 5), s*L/.06), 2), ref=c[:, None] - [0, 0, .1]); b = sstep(.70, .93, np.repeat(s, 5))[:, None]
            if lay == 0: p.C = p.C*(1-b) + srgb(tipc)*b
            a.put(p)
            if lay == 0: a.put(tube(c[:int(k*.9)] + [0, 0, .0006], .0016*(1.1 - s[:int(k*.9)]), white.but('#e8dcc0', pat='plain'), sides=4, caps=False))
def torch(r, M, wood, iron, cloth, skin='handL'):
    a = Arms.__new__(Arms); a.r, a.M, a.skin = r, M, skin; a.shaft(-.20, .24, .0165, wood, iron, ((-.20, -.17), (.19, .22))); a.put(lathe([(.016, .22), (.032, .25), (.040, .31), (.034, .36), (.018, .385), (0, .39)], cloth, seg=nq(16, 8)))
    for i in range(6): q = i*np.pi/3; a.put(tube([[np.sin(q)*e, y, np.cos(q)*e] for e, y in ((.017, .21), (.036, .245), (.046, .32), (.050, .385), (.040, .425))], .0036, iron, sides=5))
    for y, e in ((.262, .041), (.345, .050)): a.put(tube([[np.sin(q)*e, y, np.cos(q)*e] for q in np.linspace(0, 2*np.pi, nq(20, 8)+1)], .0034, iron, sides=5, caps=False))
    return xf(M, np.array([0, .37, 0]))
# ───────── 얼굴 채색
def value3(p, s=1., seed=0):
    p = p/s; i = np.floor(p).astype(np.int64); f = p - i; f = f*f*(3 - 2*f); o = 0.
    for c in np.ndindex(2, 2, 2):
        q = i + np.array(c); h = (q[:, 0]*73856093 ^ q[:, 1]*19349663 ^ q[:, 2]*83492791 ^ seed*2654435761) & 0xffffffff; h = ((h ^ (h >> 13))*1274126177) & 0xffffffff; v = ((h ^ (h >> 16)) & 0xffff)/65535.; w = np.prod([f[:, k] if c[k] else 1 - f[:, k] for k in range(3)], 0); o = o + v*w
    return o
def fbm(p, s, n=4, seed=0): return sum(value3(p, s/2**k, seed + k)*.5**(k+1) for k in range(n))/(1 - .5**n)
UF, UU = .42, .76
def head_uv(v):
    a = np.arctan2(v[:, 0], v[:, 2])/np.pi; t = np.abs(a); g = np.where(t < UF, t/UF*UU, UU + (t - UF)/(1 - UF)*(1 - UU)); return np.stack([.5 + .5*np.sign(a)*g, (13. - v[:, 1])/36.], 1)
COL = ((0, 1, 2), (3, 4, 5), (6, 7))       # 붓 그림의 세로줄: 다발, 갈래, 잔털
def ribbons(P, w, kind, col, ctr, R, sides=3, roll=.35, arch=.18, root=(.25, .30), s0=0., tipw=.55, vmax=1.):
    """P[k,n,3] 가운데 선, w[k] 폭, ctr 덩어리의 가운데(법선이 여기서 바깥을 본다)"""
    P = np.asarray(P, float); k, n, _ = P.shape; w = np.broadcast_to(w, (k,)).astype(float); T = np.gradient(P, axis=1); T = unit(T); ctr = np.asarray(ctr, float); O = unit(P - (ctr if ctr.ndim == 3 else ctr[None, None] if ctr.ndim == 1 else ctr[:, None])); O = unit(O - T*(O*T).sum(2, keepdims=True)); B = np.cross(T, O); a = R.uniform(-roll, roll, k)[:, None, None]; B2 = B*np.cos(a) + O*np.sin(a); O2 = O*np.cos(a) - B*np.sin(a)
    t = np.linspace(0, 1, n); pr = np.minimum(1, .62 + t*2.2)*(1 - (1 - tipw)*t**1.6); m = sides; u = np.linspace(-1, 1, m); V = P[:, :, None] + B2[:, :, None]*(u[None, None]*w[:, None, None]/2*pr[None, :, None])[..., None] + O2[:, :, None]*((1 - u[None, None]**2)*w[:, None, None]*arch*pr[None, :, None])[..., None]
    N_ = unit(O2[:, :, None]*.55 + O[:, :, None]*.45 + B2[:, :, None]*(u[None, None, :, None]*.55)); c = np.array(COL[kind])[R.integers(0, len(COL[kind]), k)]; fl = R.random(k) < .5; uu = np.where(fl[:, None], 1 - (u*.5 + .5)[None], (u*.5 + .5)[None]); UV = np.stack([np.broadcast_to(((c[:, None] + .03 + .94*uu)/8)[:, None], (k, n, m)), np.broadcast_to((s0 + t*(vmax - s0)*.985 + .004)[None, :, None], (k, n, m))], -1)
    base = np.arange(k)[:, None]*n*m; i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); q = (i*m + j).ravel(); f = np.vstack([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)]); F = (base[:, :, None] + f.ravel()[None, None]).reshape(-1, 3)
    sh = R.uniform(.72, 1.25, k); C = np.broadcast_to((srgb(col) if isinstance(col, str) else np.asarray(col))[None]*sh[:, None], (k, 3)); C = np.repeat(C, n*m, 0); p = Part(V.reshape(-1, 3), N_.reshape(-1, 3), UV.reshape(-1, 2), F, Mat('#000000', 0, .5, 'hair'), 'head', C, 'hair'); p.A = np.broadcast_to((root[0] + (1 - root[0])*sstep(0, root[1], t))[None, :, None], (k, n, m)).ravel().copy(); p.S = np.broadcast_to(t[None, :, None], (k, n, m)).ravel(); p.T = np.broadcast_to(T[:, :, None], (k, n, m, 3)).reshape(-1, 3).copy(); p.shape = (k, n, m); return p
class Head(Head0):
    def wrap(s, rim, crown=(0, 1, -.28), off=.3, m=12, n=48, top=None, t1=1.):
        """원본과 같되, 귀를 따라 울퉁불퉁해지지 않게 둘레를 다듬는다"""
        from scipy.ndimage import gaussian_filter1d as g1, maximum_filter1d as m1
        G, t, th = super().wrap(rim, crown, 0., m, n, None, t1); d = G - s.O; r_ = np.linalg.norm(d, axis=2); k = max(3, len(th)//12); r2 = g1(m1(r_, k, axis=1, mode='wrap'), k*.55, axis=1, mode='wrap'); r2 = np.maximum(r2, r_); a = np.degrees(th); o = off(t[:, None], a[None]) if callable(off) else off; return s.O + unit(d)*(r2 + o)[..., None], t, th
    def __init__(s, r, face): s.r, s.P, s.name = r, FC.params(face), face; s.f = FC.face_sdf(s.P); s.M = r.HM
    def over(s, A, B, gap):
        """띠 A 를 덮개 B 바로 바깥에 고르게 얹는다"""
        a = A - s.O; ra = np.linalg.norm(a, axis=2); u = a/ra[..., None]; b = (B - s.O).reshape(-1, 3); rb = np.linalg.norm(b, axis=1); w = np.exp((u.reshape(-1, 3) @ (b/rb[:, None]).T - 1)*900); r = ((w @ rb)/(w.sum(1) + 1e-9)).reshape(ra.shape); n = len(A); return s.O + u*np.maximum(r + gap + .35*np.linspace(0, 1, n)[:, None], ra*0)[..., None]
    def rib(s, paths, w, kind, col, ctr=None, seed=0, skin='head', **k): p = ribbons(paths, w, kind, col, s.O if ctr is None else ctr, rng(seed + 77), sides=3 if Q.lv == 0 else 2, **k); p.move(s.M); p.T = unit(p.T @ s.M[:3, :3].T); p.skin = skin; s.r.add(p); return p
    def groom(s, root, d, L, col, n=(40, 70, 40), w=(1.1, .62, .55), pts=8, grav=.6, curl=.12, keep=.14, jit=.28, ctr=None, seed=0, root_=(.25, .30), fly=1.15, skin=None, dj=1.):
        """뿌리 표본에서 세 단계로 심는다. root[K,3], d[K,3], L[K]"""
        R = rng(seed + 5); K = len(root); out = []; q = (1, .5, .22)[Q.lv]
        for kind in range(3):
            m = max(int(n[kind]*q), 4 if kind < 2 else 0)
            if Q.lv == 2 and kind == 2 or m == 0: continue
            i = (np.arange(m)*K/m + R.uniform(0, K/m, m)).astype(int) % K if kind else np.linspace(0, K - 1, m).round().astype(int); rt = root[i] + R.normal(0, jit*(.3 if kind == 0 else .6), (m, 3))*[1, 1, .25]; dd = d[i] + R.normal(0, (.10, .20, .42)[kind]*dj, (m, 3)); ln = np.broadcast_to(L, (K,))[i]*R.uniform(*((.82, 1.0), (.70, 1.06), (.75, fly))[kind], m); ps = s.paths(rt, dd, ln, n=nq(pts, 4), grav=grav*((1., .95, .75)[kind]), curl=curl*(.6, 1., 1.9)[kind], seed=seed + kind, keep=keep*(.5, 1., 1.3)[kind])
            p = s.rib(ps, w[kind]/q**.45*R.uniform(.75, 1.2, m), kind, col, ctr, seed + kind*9, root=root_ if kind < 2 else (.7, .2)); out.append((p, i, ps))
            if skin is not None: p.skin = skin(p.P, np.clip(p.S, 0, 1))
        return out
    def scalp(s, G, col, n=(90, 60), w=(1.5, 1.0), seed=1, t0=0., t1=1.):
        """머리 덮개 격자의 세로줄을 따라 빗어 넘긴 머리"""
        R = rng(seed + 31); m, c, _ = G.shape; q = (1, .55, .28)[Q.lv]
        for kind in (0, 1):
            k = max(int(n[kind]*q), 10); a = (np.arange(k) + R.uniform(0, 1, k))/k*c; i = a.astype(int) % c; f = (a % 1)[:, None, None]; g = G[:, i].transpose(1, 0, 2)*(1 - f) + G[:, (i + 1) % c].transpose(1, 0, 2)*f; i0 = int(t0*(m - 1)); g = g[:, i0:max(i0 + 3, int(t1*(m - 1)) + 1)]; g = g[:, np.linspace(0, g.shape[1] - 1, min(g.shape[1], 8)).round().astype(int)]; o = unit(g - s.O); g = g + o*(R.uniform(.04, .22 + .12*kind, k)[:, None, None]); s.rib(g, w[kind]/q**.5*R.uniform(.8, 1.25, k), kind, col, None, seed + kind, root=(.72, .12), tipw=.5, roll=.12, arch=.10)
    def pulled(s, mat, col, rim, n=(140, 200, 330), crown=(0, 1, -.30), off=.34, vol=.25, t1=1., seed=3):
        """이마에서 정수리로 빗어 올린 머리. 덮개는 살갗 밑에서 시작하고, 뿌리는 경계를 따라 촘촘히 박힌다"""
        sm = lambda t, a=0., b=1.: np.clip((t - a)/(b - a), 0, 1)**2*(3 - 2*np.clip((t - a)/(b - a), 0, 1)); o = lambda t, a: -.45 + (off + .45)*sm(t, 0, .16) + vol*np.sin(np.pi*np.clip(t, 0, 1)) + .07*np.sin(np.radians(a)*23 + seed)*sm(t, .1, .4)
        nh, nv = 84, 18; G, t, th = Head0.wrap(s, rim, crown, o, nv, nh, None, t1); uv = np.stack(np.meshgrid(np.linspace(0, 9, G.shape[1] + 1), t*3.2), 2); s.add(grid(G, mat, closed=True, ref=s.O, uv=uv))
        R = rng(seed + 31); q = (1, .5, .25)[Q.lv]; m, c, _ = G.shape; r0 = np.linalg.norm(G - s.O, axis=2) - o(t[:, None], np.degrees(th)[None]); D = unit(G - s.O)
        for kind, w, L0, L1, up in ((0, 1.15, .75, 1., .05), (1, .70, .35, .9, .12), (2, .36, .10, .34, .08)):
            k = max(int(n[kind]*q), 12); a = (np.arange(k) + R.uniform(0, 1, k))/k*c; st = R.uniform((.045, .0, -.03)[kind], (.11, .10, .05)[kind], k) + (kind == 2)*R.choice([0, 0, .12, .3], k); ln = R.uniform(L0, L1, k); u = np.linspace(0, 1, 8)[None]*ln[:, None] + st[:, None]; u = np.clip(u, 0, 1)*(m - 1); i = np.minimum(u.astype(int), m - 2); f = u - i; ax = a[:, None] + R.uniform(-.5, .5, k)[:, None]*np.linspace(0, 1, 8)[None]; j = np.floor(ax).astype(int); g = (ax - j)[..., None]; j0, j1 = j % c, (j + 1) % c
            def S(A): A = A if A.ndim == 3 else A[..., None]; return (A[i, j0]*(1 - g) + A[i, j1]*g)*(1 - f[..., None]) + (A[i + 1, j0]*(1 - g) + A[i + 1, j1]*g)*f[..., None]
            tt = (u/(m - 1)); e = np.linspace(0, 1, 8)[None]; lift = np.where(tt < .2, -.06 + (off + .06)*sm(tt, 0, .18), off) + vol*np.sin(np.pi*tt) + (R.uniform(.02, .10 + up, k)[:, None])*sm(e, 0, .35); P = s.O + unit(S(D))*(S(r0) + lift[..., None]); s.rib(P, w/q**.5*R.uniform(.75, 1.25, k), kind, col, None, seed + kind, root=(.62, .14), tipw=.5, roll=.10, arch=.08)
        return G
    def rimhair(s, rim, col, n=70, L=1.5, seed=3, off=.0, up=1.):
        """이마 경계의 짧은 잔머리"""
        if Q.lv == 2: return
        R = rng(seed); n = int(n*(1, .5)[Q.lv]); a = R.uniform(-105, 105, n); y = np.interp(np.abs(a), *rim) + off + R.uniform(-.3, .25, n); th = np.radians(a); D = s.rimdir(th, y); t = ray(s.f, s.O, D); rt = s.O + D*(t[:, None] - .05); d = np.stack([np.sin(th)*.35, np.full(n, up), -np.cos(th)*.55 + .25], 1); s.rib(s.paths(rt, d, L*R.uniform(.6, 1.2, n), n=5, grav=-.1, seed=seed, keep=.05), .55, 1, col, None, seed, root=(.55, .2), vmax=.9)
    def brows(s, pts, col, n=60, L=1.15, w=.34, lift=.16, seed=5, rise=.7, th=.24, flare=0.):
        n = int(n*1.9); w *= .62
        R = rng(seed); n = max(int(n*(1, .5, .25)[Q.lv]), 8); c = crv(np.array(pts), 40); o = []
        for sd in (-1, 1):
            i = np.sort(R.uniform(0, 36, n)); j = i.astype(int); p = c[j].copy(); T = unit(np.gradient(c, axis=0))[j]; u = i/36; q = R.uniform(-1, 1, n); p[:, 1] += q*th*np.sin(np.pi*np.clip(u*.80 + .16, 0, 1)); r0 = s.roots(np.stack([p[:, 0]*sd, p[:, 1]], 1)); d = np.stack([(T[:, 0]*(.35 + u*1.2))*sd, T[:, 1]*(.6 + .5*u) + rise*(1 - u)**1.4 - q*.30 + flare*u, np.full(n, lift)], 1); o.append(s.paths(r0, d, L*R.uniform(.70, 1.1, n)*(1 + .2*u), n=5, grav=.22, seed=seed + sd, keep=.035))
        o = np.vstack(o); k = np.arange(len(o)) % 3 == 0; s.rib(o[~k], w/(1, .5, .25)[Q.lv]**.5, 1, col, None, seed, root=(.75, .15), arch=.06, roll=.4); s.rib(o[k], w*1.5/(1, .5, .25)[Q.lv]**.5, 2, col, None, seed + 1, root=(.8, .15), arch=.06, roll=.4)
    def lashes(s, col='#0c0807', seed=8):
        if Q.lv == 2: return
        P = s.P; E = FC.eye_c(P); w = P['eye_w']; c, q = np.cos(P['eye_tilt']), np.sin(P['eye_tilt']); k = np.linspace(-.80, .97, (17, 9)[Q.lv]); g = 1 - k*k; u = k*w; v = P['eye_up']*g**.62*(1 - .16*k)*(1 - P['lid_in']*np.clip(.15 - k, 0, 1)**1.2)*1.02 + .01; o = []
        for sd in (-1, 1):
            x = E[0] + u*c - v*q; y = u*q + v*c; z = E[2] + np.sqrt(np.maximum((P['eye_r'] + .13)**2 - (x - E[0])**2 - y**2, .05)); a = np.stack([x*sd, y, z], 1); d = np.stack([(k*.55)*sd, .10 + 0*k, 1 - .35*np.abs(k)], 1); L = (.34 + .16*np.clip(k, 0, 1)); o.append(np.stack([a, a + d*L[:, None]*.5 + [0, -.05, 0], a + d*L[:, None] + [0, .03, 0]], 1))
        s.rib(np.vstack(o), .30*(1, 1.8)[Q.lv], 1, col, None, seed, root=(.6, .1), arch=0., roll=.1, vmax=.8)
def tash(h, col, n=(10, 20, 10), L=5., out=1., droop=.6, w=(.85, .5, .5), x1=2.2, lift=.22, up=0., seed=21, keep=.12, pts=8, thick=.25, skin=None):
    """콧수염. 인중에서 입꼬리 쪽으로 눕는다"""
    R = rng(seed); K = 60; P = h.P; _, _, _, uy, _, top, _ = FC.mouth_lines({**P, 'smirk': 0}, np.linspace(.16, x1, K), np.linspace(.16, x1, K)); x = np.linspace(.16, x1, K)
    for sd in (-1, 1):
        y = top + .14 + thick*R.uniform(0, 1, K)*(1 - .5*x/x1); rt = h.roots(np.stack([x*sd, y], 1)); d = np.stack([np.full(K, out)*sd, -.42 + up - .25*x/x1, np.full(K, lift)], 1); h.groom(rt, d, L*(1.05 - .25*x/x1), col, n, w, pts, droop, .04, keep, .10, None, seed + sd*3, (.5, .25), fly=1.02, skin=skin, dj=.45)
def jawbeard(h, col, n=(60, 110, 60), L=6., chinL=1.25, w=(1.25, .7, .65), x1=1.03, top=5.4, out=.55, spread=.4, grav=.55, curl=.14, pts=8, keep=.16, seed=31, lo=0., hi=1.7, springs=None, soul=True):
    """턱선을 따라 난 수염. springs 가 있으면 턱 아래 사슬에 묶어 고개 짓에 늦게 따라온다"""
    R = rng(seed); K = 420; P = h.P; cy = P['chin_y'] - P['open']*.8; u = R.uniform(-1, 1, K); u = np.sign(u)*np.abs(u)**.8; x = u*(P['gon_x'] + .55)*x1; y = cy - .1 + top*np.abs(u)**2.5 + R.uniform(lo, hi, K)*(1 - .25*np.abs(u)); rt = h.roots(np.stack([x, y], 1)); g = SD.grad(h.f, rt.astype('f4'), .1); d = g*out + np.stack([u*spread, np.full(K, -1.), 0*u + .05], 1); ln = L*(1 + (chinL - 1)*(1 - np.abs(u))**1.1); sk = None; o = np.argsort(u); rt, d, ln, u = rt[o], d[o], ln[o], u[o]
    if springs:
        r = h.r; M = h.M; nm = {}
        for k, nn in ((-1, 'jbR'), (0, 'jbC'), (1, 'jbL')): a = np.array([k*P['gon_x']*.72, cy + (1.9 if k else -.2), 5.0 if k else 7.6]); b = a + np.array([k*1.1, -L*(.85 if k else chinL), .9]); nm[k] = r.spring(nn, list(xf(M, np.linspace(a, b, 3))), 'head', **springs)
        X = lambda p: np.clip(((p - h.M[:3, 3]) @ h.r.Rh[:, 0])/np.linalg.norm(M[:3, 0])/(P['gon_x']*.72), -1, 1)
        def sk(p, s):
            w_ = {}; q = X(p)
            for k, ns in nm.items():
                g_ = np.clip(1 - np.abs(q - k), 0, 1)
                for a, v in r.chainW(np.clip(s, 0, 1), [.05, .5], ns, 'head').items(): w_[a] = w_.get(a, 0) + v*g_
            return w_
    h.groom(rt, d, ln, col, n, w, pts, grav, curl, keep, .30, np.array([0, cy + 2.5, 3.0]), seed, (.22, .35), skin=sk)
    if soul: m = 24; xs = R.uniform(-.8, .8, m); ys = P['mouth_y'] - P['open']*1.05 - P['lip_lo'] - .35 - R.uniform(0, .6, m); rs = h.roots(np.stack([xs, ys], 1)); h.groom(rs, np.stack([xs*.15, -1 + 0*xs, .4 + 0*xs], 1), np.full(m, 1.9), col, (0, 14, 8), (.6, .34, .36), 5, .5, .08, .1, .1, None, seed + 3, (.5, .2))
def long_beard2(h, t, col, mat, length=.56, w0=(.046, .062, .060, .040, .012), zoff=.06, n=(54, 84, 46), seed=11, stiff=.055, w=(.030, .016, .014)):
    """가슴 앞의 긴 수염: 사슬 셋(가운데, 좌, 우). 속은 어두운 덩어리, 겉은 리본 세 단계"""
    lv = Q.lv; wt, C, lat, fwd, wd, chin = long_beard(h, t, mat.but('#0b0807', pat='plain', rough=.95), length, tuple(v*.70 for v in w0), n=1, zoff=zoff, base=True, seed=seed, stiff=stiff); r = h.r; del r.parts[-1]; M = h.M; P0 = h.P; cy = P0['chin_y']; R = rng(seed + 1); W_ = lambda f: smooth_prof(f, [0, .22, .5, .8, 1], w0); q = (1, .5, .24)[lv]
    for kind in range(3):
        m = max(int(n[kind]*q), 8)
        if lv == 2 and kind == 2: continue
        u = np.linspace(-1, 1, m) + R.uniform(-.04, .04, m); R.shuffle(u); u = np.clip(u, -1, 1); rt = np.stack([u*(P0['gon_x'] + .1), cy + .1 + 5.6*np.abs(u)**2.3 + R.uniform(0, 1.9, m)*(1 - np.abs(u)**2)*.9, 0*u], 1); z = h.front(rt[:, 0], rt[:, 1]); rw = xf(M, np.stack([rt[:, 0], rt[:, 1], z - .12], 1)); fe = np.clip(R.uniform((.80, .62, .72)[kind], (1., 1., 1.06)[kind], m) - .20*np.abs(u)**1.4, .3, 1.06); k = nq(13, 7); s = np.linspace(0, 1, k); dep = R.uniform((.15, .35, .7)[kind], 1.05, m); P = np.empty((m, k, 3)); Ff = np.empty((m, k)); f0 = np.clip((chin[1] - rw[:, 1])/length, -.3, .2); ph = R.uniform(0, 6.3, m)
        for i in range(m):
            f = f0[i] + (fe[i] - f0[i])*s; fc = np.clip(f, 0, 1); c = C(fc); c[:, 1] = chin[1] - length*f; Wf = W_(fc); wav = (.10 + .06*kind)*np.sin(s*5.5 + ph[i])*s; bump = .034*np.exp(-((f - .13)/.10)**2); cp = c + lat*((u[i] + wav)*Wf)[:, None] + fwd*(bump + dep[i]*np.sqrt(max(1 - u[i]**2*.88, .06))*Wf*.50 + .004*np.sin(s*6 + ph[i]))[:, None]; g = sstep(0, .30, s)[:, None]; st = rw[i] + np.array([0, -1., 0])*(length*(fe[i] - f0[i])*s)[:, None] + fwd*(.020*np.sin(np.clip(s*3.2, 0, np.pi)) + bump)[:, None]; P[i] = st*(1-g) + cp*g; Ff[i] = f
        p = ribbons(P, w[kind]/q**.45*R.uniform(.75, 1.2, m), kind, col, (P.mean(0)[None] - fwd*.05), R, sides=3 if lv == 0 else 2, root=(.35, .12), tipw=(.45, .5, .7)[kind], roll=.30); S_ = p.shape[2]; p.skin = wt(np.repeat(Ff.ravel(), S_), np.repeat(np.repeat(u, k), S_)); r.add(p)
def hairlock(r, h, pts, width, col, name, n=(10, 16, 8), stiff=.07, wind=1., root='head', seed=0, nb=4, kinds=(0, 1, 2)):
    """어깨 뒤로 늘어지는 머리채: 가운데 선 둘레에 리본을 세 단계로 두르고 사슬 하나에 묶는다"""
    R = rng(seed + 90); c = crv(np.array(pts, float), nq(18, 8)); k = xf(h.M, crv(c, nb + 1)); nm = r.spring(name, list(k), root, stiff=stiff, drag=.25, grav=.35, wind=wind); t = np.linspace(0, 1, len(c)); q = (1, .5, .25)[Q.lv]; X = np.array([1., 0, 0]); T_ = unit(np.gradient(c, axis=0)); Y = unit(np.cross(T_, X))
    for kind in kinds:
        m = max(int(n[kind]*q), 3 if kind < 2 else 0)
        if m == 0 or Q.lv == 2 and kind == 2: continue
        a = R.uniform(0, 6.283, m); e = np.sqrt(R.uniform(.05, 1, m)); L = R.uniform((.86, .70, .80)[kind], (1., 1., 1.05)[kind], m); ph = R.uniform(0, 6.28, m); rad = np.interp(t, np.linspace(0, 1, len(width)), width)/2; P = np.stack([np.stack([np.interp(t*l, t, c[:, i]) for i in range(3)], 1) + X*(np.cos(b)*g*rad + .35*np.sin(t*5 + f)*t)[:, None] + Y*((np.sin(b)*g*rad*.55 + .35*np.cos(t*4 + f)*t)[:, None]) for b, g, l, f in zip(a, e, L, ph)]); p = ribbons(P, np.mean(width)*(.62, .40, .42)[kind]/q**.45*R.uniform(.8, 1.2, m), kind, col, c[None], R, sides=3 if Q.lv == 0 else 2, root=(.6, .12), tipw=(.5, .6, .8)[kind], roll=.5); p.move(h.M); p.T = unit(p.T @ h.M[:3, :3].T); p.skin = r.chainW(np.clip(p.S*np.repeat(L, p.shape[1]*p.shape[2]), 0, 1), np.linspace(0, 1, nb + 1)[:-1], nm, root); r.add(p)
def sideburn(h, col, L=(1., 2.2), y=(1.4, -2.2), n=(0, 26, 18), seed=40):
    K = 50; R = rng(seed)
    for s in (-1, 1): yy = np.linspace(*y, K); d = unit(np.stack([np.full(K, s*1.), 0*yy, R.uniform(-.02, .34, K)], 1)); o = np.stack([0*yy, yy, 0*yy], 1); h_ = ray(h.f, o, d); h.groom(o + d*(h_ - .05)[:, None], np.stack([s*.15 + 0*yy, -1 + 0*yy, .10 + 0*yy], 1), R.uniform(*L, K), col, n, (.9, .40, .40), 6, .3, .05, .06, .12, None, seed + s, (.6, .2))
