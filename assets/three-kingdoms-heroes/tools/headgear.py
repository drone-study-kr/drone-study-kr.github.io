"""머리카락, 수염, 관과 투구, 무기, 얼굴 채색. 머리 쪽은 cm(머리 좌표)에서 만들고 뼈대로 옮긴다."""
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
class Head:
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
def moustache(h, mat, n=26, L=4.5, out=1., droop=.5, w=.085, x1=2.3, seed=21, lift=.25, y=None, n_pts=7, keep=.16, up=0.):
    R = rng(seed); n = nt(n, 8); my = h.P['mouth_y'] + (h.P['open']*.55 if h.P['open'] else 0); o = []; 
    for sd in (-1, 1):
        x = R.uniform(.12, x1, n); yy = (my + .78 if y is None else y) + R.uniform(-.20, .28, n) - .16*(x/x1)**2; rt = h.roots(np.stack([x*sd, yy], 1)); d = np.stack([np.full(n, out)*sd, -.35 + up + 0*x, lift + 0*x], 1); o.append(h.paths(rt, d, L*R.uniform(.75, 1.05, n)*(1.05 - .25*x/x1), n=n_pts, grav=droop, seed=seed + sd, keep=keep))
    h.add(cards(np.vstack(o), w/Q.q**.35, mat, 'head', sides=4 if Q.lv == 0 else 3))
def jaw_beard(h, mat, n=160, L=2.4, w=.09, spread=.35, out=.5, grav=.6, curl=.1, x1=5.6, top=6.0, chinL=1.3, seed=31, soul=True, side=0., keep=.18, n_pts=6):
    """턱선을 따라 난 수염. L 길이, out 바깥으로 뻗는 정도, chinL 턱끝 배율"""
    R = rng(seed); n = nt(n, 30); cy = h.P['chin_y'] - h.P['open']*.8; u = R.uniform(-1, 1, n); u = np.sign(u)*np.abs(u)**.85; x = u*x1*(h.P['jaw_w']/5.5); y = cy - .3 + top*np.abs(u)**2.6 + R.uniform(0, 1.7, n)*(1 - .5*np.abs(u)); rt = h.roots(np.stack([x, y], 1)); g = SD.grad(h.f, rt.astype('f4'), .1); d = g*out + np.stack([u*(spread + side), np.full(n, -1.), 0*u + .12], 1); ln = L*(1 + (chinL - 1)*(1 - np.abs(u))**1.2)*R.uniform(.7, 1.1, n); h.add(cards(h.paths(rt, d, ln, n=n_pts, grav=grav, curl=curl, seed=seed, keep=keep), w/Q.q**.35, mat, 'head', sides=4 if Q.lv == 0 else 3))
    if soul:
        m = nt(16, 5); x = R.uniform(-.75, .75, m); y = h.P['mouth_y'] - h.P['open']*1.1 - 1.15 - R.uniform(0, .7, m); rt = h.roots(np.stack([x, y], 1)); h.add(cards(h.paths(rt, np.stack([x*.15, -1 + 0*x, .45 + 0*x], 1), 1.7*R.uniform(.8, 1.2, m), n=5, grav=.5, seed=seed+1), w/Q.q**.35, mat, 'head', sides=3))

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
def bake_face(name, paint, size=1024):
    """원통으로 펼친 색과 높이(모공, 주름, 눈썹 결)"""
    P = FC.params(name); f = FC.face_sdf(P); S = size; uu, vv = np.meshgrid((np.arange(S)+.5)/S, (np.arange(S)+.5)/S); g = (uu.ravel() - .5)*2; t = np.abs(g); a = np.sign(g)*np.where(t < UU, t/UU*UF, UF + (t - UU)/(1 - UU)*(1 - UF))*np.pi; y = 13. - 36.*vv.ravel(); d = np.stack([np.sin(a), 0*a, np.cos(a)], 1).astype('f4'); o = np.stack([0*a, y, 0*a], 1).astype('f4'); T_ = np.full(len(a), 15., 'f4')
    for _ in range(30): p = o + d*T_[:, None]; T_ -= np.clip(f((p[:, 0], p[:, 1], p[:, 2])), -.8, 4)*.8; T_ = np.maximum(T_, .2)
    p = (o + d*T_[:, None]).astype(float); ax = np.abs(p[:, 0]); x, y, z = p.T; fr = z > 3
    sk = srgb(paint['skin']); C = np.tile(sk, (len(p), 1)); H = np.full(len(p), .5); G = lambda cx, cy, sx, sy: np.exp(-((ax - cx)/sx)**2 - ((y - cy)/sy)**2)*fr
    mul = lambda w, c: C.__imul__(1 - w[:, None]*(1 - np.asarray(c)))
    n1 = fbm(p, 3.5, 4, 3); n2 = fbm(p, .55, 3, 9); mul(.5*np.clip(n1 - .35, 0, 1), [.80, .68, .62]); mul(.25*n2, [.86, .78, .74]); rd = paint.get('ruddy', .35)
    mul(rd*G(4.3, -3.2, 2.1, 1.7), [.90, .62, .56]); mul(rd*.9*G(0, P['nose_y'] - .2, 1.5, 1.1), [.92, .62, .56]); mul(rd*.7*(ax > 6.6)*np.exp(-((y+1.5)/3.5)**2), [.95, .60, .54]); mul(.30*G(P['eye_x'], .0, 2.2, 1.15), paint.get('lidc', [.70, .52, .50])); mul(.22*G(0, 6, 9, 3), [1.0, .96, .90])
    H += .16*(fbm(p, .16, 2, 21) - .5) + .10*(fbm(p, .42, 2, 5) - .5)
    # 입술
    my, mw = P['mouth_y'], P['mouth_w']; op = P['open']; cyo = my + P['mouth_curve']; u = np.clip(ax/mw, 0, 1.15); ym = my + (cyo - my)*u**2 + (P['smirk']*np.clip(x/2.6, -1, 1)*np.exp(-((y-my)/1.3)**2) if P['smirk'] else 0); uh = op*.42*np.sqrt(np.clip(1-u**2, 0, 1)); lh = op*.95*np.sqrt(np.clip(1-u**2, 0, 1)); top = ym + uh + (P['lip_up']*1.75*(1 - u**2.2) + .10*np.exp(-((ax-.5)/.45)**2) - .12*np.exp(-(ax/.25)**2)); bot = ym - lh - P['lip_lo']*1.85*(1 - u**2.4); lip = sstep(.10, -.06, np.maximum(y - top, bot - y))*(ax < mw*1.04)*(z > 6.5)
    lc = srgb(paint.get('lip', '#a85a50')); C = C*(1 - lip[:, None]*.82) + lc*lip[:, None]*.82*(.82 + .3*n2[:, None]); H += lip*(.10*np.sin(ax*26 + n2*7)*.5 - .0); line = np.exp(-((y - ym)/.085)**2)*(ax < mw*1.05)*(z > 6.5)*(op == 0); C *= 1 - .72*line[:, None]
    if op: inside = (y < ym + uh - .03)*(y > ym - lh + .05)*(ax < mw*.84)*(z > 4); hole = inside & (z < 7.95); C[hole] = srgb('#3a0f0c')
    if op:
        uy, ly = my + .08 + op*.42, my - .10 - op*.95; dt = FC.mouth_in(P, (ax.astype('f4'), y.astype('f4'), z.astype('f4')), uy, ly); tg = (np.abs(y - ly - .1) < .62)*(z < 7.7)*(ax < 1.7); th_ = (dt < .07) & inside & ~(tg & (y < ly + .62) & (ax < 1.55) & (z < 7.3)); C[th_] = srgb('#e6dcc4'); C[(dt < .07) & inside & ~th_] = srgb('#8a3a38')
    # 눈 둘레: 속눈썹 선
    aa, eu, ev, yu, yl = FC.aperture(P, ax, y); ew = P['eye_w']; lash = np.exp(-((ev - yu - .03)/.10)**2)*(np.abs(eu) < ew*1.12)*fr; C *= 1 - .86*lash[:, None]; lsh = np.exp(-((ev - yl + .03)/.06)**2)*(np.abs(eu) < ew)*fr; C *= 1 - .45*lsh[:, None]*np.array([.7, 1, 1]); wing = np.exp(-((ev - .10*(eu - ew)/.5 - .02)/.07)**2)*(eu > ew*.9)*(eu < ew + .42)*fr; C *= 1 - .55*wing[:, None]; cru = np.exp(-((ev - yu - .36)/.09)**2)*(np.abs(eu) < ew)*fr; C *= 1 - .30*cru[:, None]
    # 눈썹: 결을 따라 짧은 털
    b = paint['brow']; c = crv(np.array(b['pts'], float), 60); asx = np.where(x > 0, P['asym'], 0) if P['asym'] else 0; yy = y - asx; i = np.abs(c[None, :, 0] - ax[:, None]).argmin(1) if len(ax) < 2e5 else np.clip(np.searchsorted(c[:, 0], ax), 0, 59); t = i/59.; cw = np.interp(t, np.linspace(0, 1, len(b['w'])), b['w']); ds = (yy - c[i, 1])/cw; ins = (ax > c[0, 0] - .12)*(ax < c[-1, 0] + .1)*fr; flow = b.get('flow', .9)*(1 - t); q = np.stack([(ax*1.0 - ds*.5*(1 - flow))*(1.1 + 5*flow*.9), (yy - ax*flow*.1)*(9 - 5*flow), 0*ax + np.sign(x)*9], 1); hr = value3(q*1.25, .32, 77); dens = np.clip(1.15 - np.abs(ds)**2.2, 0, 1)*sstep(-.15, .28, ax - c[0, 0])*ins; m = np.clip(dens*1.55 - hr*.95, 0, 1)**.7*b.get('a', .95); C = C*(1 - m[:, None]) + srgb(b['col'])*m[:, None]; H += .20*m
    # 수염 자국
    st = paint.get('stubble', 0)
    if st:
        jw = sstep(-1.5, -4.5, y - 1.2*(ax > 5.2)*np.clip(ax - 5.2, 0, 2))*sstep(-16.5, -13, y)*fr; up = np.exp(-((y - my - 1.0)/.55)**2)*(ax < mw + .7); region = np.maximum(up, jw*sstep(0, 1.2, np.maximum(ax - 2.9 + (y + 8)*.15*-1, my - 1.2 - y)))*(1 - lip); dots = .55 + .45*(value3(p, .11, 5) > .45); w = np.clip(region*st*dots, 0, 1); C = C*(1 - w[:, None]) + srgb(paint.get('stubc', '#2a211d'))*w[:, None]
    # 머리털 경계
    hl = paint.get('hairline'); 
    if hl is not None: a_ = np.degrees(np.abs(np.arctan2(x, z))); yl_ = np.interp(a_, *hl) + paint.get('hl_up', 0.)*np.exp(-(a_/34)**2); w = sstep(-.9, .75, y - yl_ + 1.5*(value3(np.stack([a_*.9, y*.35, 0*y], 1), .6, 3) - .5))*paint.get('hair_a', .9); C = C*(1 - w[:, None]) + srgb(paint['hairc'])*w[:, None]
    w = paint.get('scar')
    if w: e, _ = SD.seg((x, y, z*0 + 7), (*w[0], 7), (*w[1], 7)); m = np.exp(-(e/.09)**2)*fr; C = C*(1 - .5*m[:, None]) + srgb('#d99a86')*.5*m[:, None]; H -= .25*m
    lin = np.clip(C, 0, 1); s8 = np.where(lin <= .0031308, lin*12.92, 1.055*lin**(1/2.4) - .055); return (s8.reshape(S, S, 3)*255 + .5).astype('u1'), (np.clip(H, 0, 1).reshape(S, S)*255 + .5).astype('u1')
