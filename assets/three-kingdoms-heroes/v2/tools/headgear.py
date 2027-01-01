"""개선판 털: 큰 다발 → 중간 갈래 → 잔털의 세 단계 리본. 관, 투구, 무기는 원본 함수를 그대로 쓴다."""
import numpy as np
import v1
_o = v1.pull('headgear', globals())
from kit import *
from body import *
import face as FC, sdf as SD
COL = ((0, 1, 2), (3, 4, 5), (6, 7))       # 붓 그림의 세로줄: 다발, 갈래, 잔털
def ribbons(P, w, kind, col, ctr, R, sides=3, roll=.35, arch=.18, root=(.25, .30), s0=0., tipw=.55, vmax=1.):
    """P[k,n,3] 가운데 선, w[k] 폭, ctr 덩어리의 가운데(법선이 여기서 바깥을 본다)"""
    P = np.asarray(P, float); k, n, _ = P.shape; w = np.broadcast_to(w, (k,)).astype(float); T = np.gradient(P, axis=1); T = unit(T); ctr = np.asarray(ctr, float); O = unit(P - (ctr if ctr.ndim == 3 else ctr[None, None] if ctr.ndim == 1 else ctr[:, None])); O = unit(O - T*(O*T).sum(2, keepdims=True)); B = np.cross(T, O); a = R.uniform(-roll, roll, k)[:, None, None]; B2 = B*np.cos(a) + O*np.sin(a); O2 = O*np.cos(a) - B*np.sin(a)
    t = np.linspace(0, 1, n); pr = np.minimum(1, .62 + t*2.2)*(1 - (1 - tipw)*t**1.6); m = sides; u = np.linspace(-1, 1, m); V = P[:, :, None] + B2[:, :, None]*(u[None, None]*w[:, None, None]/2*pr[None, :, None])[..., None] + O2[:, :, None]*((1 - u[None, None]**2)*w[:, None, None]*arch*pr[None, :, None])[..., None]
    N_ = unit(O2[:, :, None]*.55 + O[:, :, None]*.45 + B2[:, :, None]*(u[None, None, :, None]*.55)); c = np.array(COL[kind])[R.integers(0, len(COL[kind]), k)]; fl = R.random(k) < .5; uu = np.where(fl[:, None], 1 - (u*.5 + .5)[None], (u*.5 + .5)[None]); UV = np.stack([np.broadcast_to(((c[:, None] + .03 + .94*uu)/8)[:, None], (k, n, m)), np.broadcast_to((s0 + t*(vmax - s0)*.985 + .004)[None, :, None], (k, n, m))], -1)
    base = np.arange(k)[:, None]*n*m; i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); q = (i*m + j).ravel(); f = np.vstack([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)]); F = (base[:, :, None] + f.ravel()[None, None]).reshape(-1, 3)
    sh = R.uniform(.72, 1.25, k); C = np.broadcast_to((srgb(col) if isinstance(col, str) else np.asarray(col))[None]*sh[:, None], (k, 3)); C = np.repeat(C, n*m, 0); p = Part(V.reshape(-1, 3), N_.reshape(-1, 3), UV.reshape(-1, 2), F, Mat('#000000', 0, .5, 'hair'), 'head', C, 'hair'); p.A = np.broadcast_to((root[0] + (1 - root[0])*sstep(0, root[1], t))[None, :, None], (k, n, m)).ravel().copy(); p.S = np.broadcast_to(t[None, :, None], (k, n, m)).ravel(); p.T = np.broadcast_to(T[:, :, None], (k, n, m, 3)).reshape(-1, 3).copy(); p.shape = (k, n, m); return p
class Head(_o.Head):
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
    lv = Q.lv; wt, C, lat, fwd, wd, chin = _o.long_beard(h, t, mat.but('#0b0807', pat='plain', rough=.95), length, tuple(v*.70 for v in w0), n=1, zoff=zoff, base=True, seed=seed, stiff=stiff); r = h.r; del r.parts[-1]; M = h.M; P0 = h.P; cy = P0['chin_y']; R = rng(seed + 1); W_ = lambda f: smooth_prof(f, [0, .22, .5, .8, 1], w0); q = (1, .5, .24)[lv]
    for kind in range(3):
        m = max(int(n[kind]*q), 8)
        if lv == 2 and kind == 2: continue
        u = np.linspace(-1, 1, m) + R.uniform(-.04, .04, m); R.shuffle(u); u = np.clip(u, -1, 1); rt = np.stack([u*(P0['gon_x'] + .1), cy + .1 + 5.6*np.abs(u)**2.3 + R.uniform(0, 1.9, m)*(1 - np.abs(u)**2)*.9, 0*u], 1); z = h.front(rt[:, 0], rt[:, 1]); rw = xf(M, np.stack([rt[:, 0], rt[:, 1], z - .12], 1)); fe = np.clip(R.uniform((.80, .62, .72)[kind], (1., 1., 1.06)[kind], m) - .20*np.abs(u)**1.4, .3, 1.06); k = nq(13, 7); s = np.linspace(0, 1, k); dep = R.uniform((.15, .35, .7)[kind], 1.05, m); P = np.empty((m, k, 3)); Ff = np.empty((m, k)); f0 = np.clip((chin[1] - rw[:, 1])/length, -.3, .2); ph = R.uniform(0, 6.3, m)
        for i in range(m):
            f = f0[i] + (fe[i] - f0[i])*s; fc = np.clip(f, 0, 1); c = C(fc); c[:, 1] = chin[1] - length*f; Wf = W_(fc); wav = (.10 + .06*kind)*np.sin(s*5.5 + ph[i])*s; bump = .034*np.exp(-((f - .13)/.10)**2); cp = c + lat*((u[i] + wav)*Wf)[:, None] + fwd*(bump + dep[i]*np.sqrt(max(1 - u[i]**2*.88, .06))*Wf*.50 + .004*np.sin(s*6 + ph[i]))[:, None]; g = sstep(0, .30, s)[:, None]; st = rw[i] + np.array([0, -1., 0])*(length*(fe[i] - f0[i])*s)[:, None] + fwd*(.020*np.sin(np.clip(s*3.2, 0, np.pi)) + bump)[:, None]; P[i] = st*(1-g) + cp*g; Ff[i] = f
        p = ribbons(P, w[kind]/q**.45*R.uniform(.75, 1.2, m), kind, col, (P.mean(0)[None] - fwd*.05), R, sides=3 if lv == 0 else 2, root=(.35, .12), tipw=(.45, .5, .7)[kind], roll=.30); S_ = p.shape[2]; p.skin = wt(np.repeat(Ff.ravel(), S_), np.repeat(np.repeat(u, k), S_)); r.add(p)
