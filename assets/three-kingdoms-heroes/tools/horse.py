"""군마: 몸통은 SDF 로 깎고, 다리 네 개는 마디마다 뼈를 둔다. 단위 cm, 앞 +z."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sdf as SD
from kit import *
from body import Q, nq, nt, beast_mask, ring_tube
FR = [(14, 112, 40), (14, 90, 36), (13, 52, 41), (13, 17, 41), (13, 5, 46)]; HN = [(12, 126, -46), (16, 97, -33), (14, 56, -63), (14, 17, -60), (14, 5, -54)]
NECK = [(0, 128, 40), (0, 155, 62), (0, 180, 82)]; HEAD0 = (0, 186, 86)
def sdf(p):
    x, y, z = p; q = (np.abs(x), y, z); sm = SD.smin
    d = SD.ell(q, (0, 114, -6), (26.5, 29, 52)); d = sm(d, SD.ell(q, (0, 117, 36), (21.5, 26, 23)), 12); d = sm(d, SD.ell(q, (0, 126, -48), (24, 23, 24)), 12); d = sm(d, SD.ell(q, (0, 139, 24), (9, 12, 20)), 14)
    d = sm(d, SD.ell(q, (8.5, 131, -52), (14, 16, 19)), 7); d = sm(d, SD.ell(q, (9.5, 109, 50), (10.5, 13, 11)), 6)      # 엉덩이 두 쪽, 가슴 근육
    nx = (q[0]*1.45, y, z); n = SD.path(nx, [(0, 127, 36), (0, 152, 62), (0, 178, 81)], [28, 20, 14.2], 6)/1.2; d = sm(d, n, 11); d = sm(d, SD.path(q, [(0, 152, 40), (0, 174, 60), (0, 192, 78)], [3, 3.2, 3], 3), 7)
    h = SD.ell(q, (0, 186, 89), (8.2, 10.5, 12)); h = sm(h, SD.path((q[0]*1.12, y, z), [(0, 183, 95), (0, 170, 109), (0, 158.5, 118.5)], [9.2, 6.7, 6.2], 3), 4); h = sm(h, SD.ell(q, (4.0, 175, 92), (4.2, 9, 8.5)), 4); h = sm(h, SD.ell(q, (0, 154.5, 117), (4.8, 4.2, 5.2)), 2.5)
    h = sm(h, SD.cone(q, (6.4, 191, 97), (4.9, 176, 110), 1.9, 1.0), 2.6); h = SD.smax(h, -SD.ell(q, (8.6, 187.3, 98), (2.2, 2.0, 2.7)), 1.6); h = np.minimum(h, SD.ell(q, (6.55, 187.2, 98), (1.7, 1.9, 2.2))); h = SD.smax(h, -SD.ell(q, (4.6, 161, 121.6), (1.5, 1.8, 1.4)), 1.); h = h + SD.crease(q, [(5.8, 157.2, 112), (4.2, 157, 121)], .7, .55)
    ear = SD.cone(q, (4.2, 196, 85), (5.0, 210, 88.5), 2.9, .5); ear = sm(ear, SD.ell(q, (4.7, 202, 87), (2.5, 6.5, 2.0)), 1.5); ear = SD.smax(ear, -SD.ell(q, (5.6, 203, 89.6), (1.4, 5.4, 1.6)), .8); d = sm(d, sm(h, ear, 2), 5)
    f = SD.path(q, [(11.5, 122, 36), FR[1], FR[2], FR[3]], [14, 9.2, 5.3, 4.0], 3.5); f = sm(f, SD.ell(q, FR[2], (5.1, 6, 5.5)), 2.5); f = sm(f, SD.sph(q, FR[3], 4.6), 2); f = sm(f, SD.cone(q, FR[3], (13, 9.5, 45), 3.7, 4.3), 1.5); f = sm(f, SD.ell(q, (13.5, 79, 38), (6.6, 15, 7)), 4)
    b = SD.path(q, [(11, 124, -44), HN[1], HN[2], HN[3]], [19, 12, 5.6, 4.3], 4.5); b = sm(b, SD.ell(q, (14, 80, -45), (7.0, 19, 8.5)), 7); b = sm(b, SD.cone(q, (14, 61, -65.5), (14, 50, -62.5), 2.9, 4.2), 4); b = sm(b, SD.sph(q, HN[3], 4.8), 2); b = sm(b, SD.cone(q, HN[3], (14, 9.5, -56), 3.9, 4.5), 1.5)
    d = sm(d, f, 5.5); d = sm(d, b, 6.5)
    for c in ((13, 0, 47.5), (14, 0, -53)):     # 발굽
        k = SD.smax(SD.cone(q, (c[0], 1, c[2] + 1), (c[0], 11, c[2] - 3.5), 7.2, 4.5), -(y - .3), .8); d = np.minimum(d, SD.smax(k, y - 9.5, .8))
    return d
BONES = dict(hbody=((0, 120, -5), None), hneck=(NECK[0], 'hbody'), hneck2=(NECK[1], 'hneck'), hhead=(HEAD0, 'hneck2'), hrump=((0, 124, -28), 'hbody'))
for s, sd in (('L', 1), ('R', -1)):
    m = lambda p: (p[0]*sd, p[1], p[2]); BONES |= {f'F{s}0': (m(FR[0]), 'hbody'), f'F{s}1': (m(FR[2]), f'F{s}0'), f'F{s}2': (m(FR[3]), f'F{s}1'), f'H{s}0': (m(HN[0]), 'hrump'), f'H{s}1': (m(HN[1]), f'H{s}0'), f'H{s}2': (m(HN[2]), f'H{s}1'), f'H{s}3': (m(HN[3]), f'H{s}2')}
SEG = dict(hbody=[(0, 122, 30), (0, 122, -12), 22], hrump=[(0, 125, -36), (0, 124, -58), 20], hneck=[(0, 134, 44), (0, 154, 61), 14], hneck2=[(0, 158, 64), (0, 177, 80), 11], hhead=[(0, 188, 88), (0, 160, 116), 8])
for s, sd in (('L', 1), ('R', -1)):
    m = lambda p: (p[0]*sd, p[1], p[2]); SEG |= {f'F{s}0': [m((14, 98, 38)), m(FR[2]), 7], f'F{s}1': [m(FR[2]), m(FR[3]), 4.5], f'F{s}2': [m((13, 13, 43)), m(FR[4]), 5], f'H{s}0': [m((14, 114, -40)), m(HN[1]), 13], f'H{s}1': [m(HN[1]), m(HN[2]), 8], f'H{s}2': [m(HN[2]), m(HN[3]), 4.6], f'H{s}3': [m((14, 13, -58)), m(HN[4]), 5]}
def skinW(v, soft=3.2):
    W = {}; D = {}; 
    for b, (a, c, r) in SEG.items():
        e, _ = SD.seg((v[:, 0], v[:, 1], v[:, 2]), a, c); D[b] = e - r
        if b[0] in 'FH' and b[1] in 'LR': D[b] = D[b] + np.where(v[:, 0]*(1 if b[1] == 'L' else -1) < 0, 30, 0)
    m = np.min(list(D.values()), 0); 
    k = 3. + 11.*sstep(76, 108, v[:, 1])
    for b in D: W[b] = np.exp(-np.clip(D[b] - m, 0, 60)/k)
    t = sum(W.values()); return {b: w/t for b, w in W.items()}
class Rider0:     # build.ao 가 쓰는 최소한의 틀
    hip = np.array([0, 1., 0])
def make(name, cfg, lv):
    Q.lv = lv; Q.q = (1., .36, .12)[lv]; c = 1/100.; parts = []; bones = {'root': (np.zeros(3), None)}; springs = []
    for b, (p, par) in BONES.items(): bones[b] = (np.array(p, float)*c, par or 'root')
    add = lambda p, sk: (setattr(p, 'skin', sk), parts.append(p))[1]
    def near(p): add(p, {b: w for b, w in skinW(p.P/c).items()})
    def proj(pts, off=.8):       # 표면으로 붙인다
        p = np.asarray(pts, 'f4').copy()
        for _ in range(12): d = sdf((p[:, 0], p[:, 1], p[:, 2])) - off; p -= SD.grad(sdf, p, .4)*np.clip(d, -6, 6)[:, None]*.8
        return p.astype(float)
    v, f = SD.mesh(sdf, (-38, -1, -84), (38, 216, 130), 1.25 if lv == 0 else 1.6); v, f = SD.decimate(v, f, (17000, 5600, 1700)[lv])
    for _ in range(2): d = sdf((v[:, 0], v[:, 1], v[:, 2])); v = v - SD.grad(sdf, v, .4)*np.clip(d, -1.5, 1.5)[:, None]
    n = SD.grad(sdf, v, .35); coat = M_(cfg['coat'], 'fur', 0, .40, .25); dk = srgb(cfg['dark']); y, z = v[:, 1], v[:, 2]; col = np.broadcast_to(coat.col, (len(v), 3)).copy(); w = np.clip(sstep(64, 30, y) + .9*sstep(112, 121, z)*(y < 176) + .25*sstep(108, 88, y), 0, 1)*cfg.get('points', .9); col = col*(1-w[:, None]) + dk*w[:, None]
    hf = (y < 9.6); col[hf] = srgb('#2a2019'); ey = np.linalg.norm(np.stack([np.abs(v[:, 0]) - 6.9, y - 187.2, z - 98], 1)/[1.7, 1.9, 2.2], axis=1) < 1.05; col[ey] = srgb('#0a0605')
    if cfg.get('blaze'): b = (np.abs(v[:, 0]) < 2.2 + .5*np.sin(y*.3))*(z > 92 + (186 - y)*.62)*(y > 160)*(y < 192); col[b] = srgb('#e9e1d2')
    u = np.where((np.abs(n[:, 0]) > .6)[:, None], v[:, [2, 1]], np.where((np.abs(n[:, 1]) > .6)[:, None], v[:, [0, 2]], v[:, [0, 1]]))*c/.11; p = Part(v*c, n, u, f, coat, None, col); near(p)
    lea = M_(cfg['tack'], 'leather', 0, .45); met = M_(cfg['metal'], 'plain', .95, .30); emb = M_(cfg['metal'], 'emboss', .95, .32); cl = M_(cfg['cloth'], 'brocade', 0, .5, .7); tr = M_(cfg['metal'], 'brocade', .5, .42, .3, .5)
    # 안장 깔개, 안장, 등자
    th = np.radians(np.linspace(-104, 104, nq(34, 11))); zz = np.linspace(-34, 24, nq(16, 7)); G = np.array([np.stack([np.sin(th)*40, 118 + np.cos(th)*40, np.full(len(th), q)], 1) for q in zz]); G = proj(G.reshape(-1, 3), 1.5).reshape(G.shape)
    for i, q in enumerate(zz): G[i, :, 2] = q
    L = np.abs(th) > np.radians(78); G[:, L, 1] -= (np.abs(th[L]) - np.radians(78))*46; add(grid(G*c, cl, ref=np.array([0, 1.15, -.05])), 'hbody'); B = np.vstack([G[:, 0], G[-1], G[:, -1][::-1], G[0][::-1]]); add(tube(crv(B, nq(90, 24))*c, .011, tr, sides=nq(7, 4), caps=False), 'hbody')
    zz = np.linspace(-26, 20, nq(20, 8)); th = np.radians(np.linspace(-72, 72, nq(22, 9))); S_ = []
    for q in zz:
        e = (q + 3)/23; up = 2.0 + 7.5*max(0, abs(e) - .55)**1.4*(1.25 if q > 0 else 1.5)/.33**.4*1.0; S_.append(np.stack([np.sin(th)*(31 + 2*(1 - e*e)), 118 + np.cos(th)*29, np.full(len(th), q) + np.sign(q)*np.cos(th)**6*abs(e)**3*5], 1)); pr = proj(S_[-1], 3.2); pr[:, 2] = S_[-1][:, 2]; pr[:, 1] += up*np.cos(th)**4; S_[-1] = pr
    G = np.array(S_); add(grid(G*c, lea.but(cfg.get('saddle', '#4a2415')), ref=np.array([0, 1.1, -.03])), 'hbody')
    for i in (0, -1): add(tube(G[i]*c, .017, emb, sides=nq(9, 5)), 'hbody')
    for s in (-1, 1): add(tube(crv([(s*29, 128, 2), (s*35, 105, 5), (s*36.5, 86, 8)], nq(8, 4))*c, .011, lea, sides=5, ry=.004), 'hbody'); a = np.linspace(0, 2*np.pi, nq(22, 8)+1); add(tube(np.stack([s*36.5 + 7*np.sin(a), 79 + 7.5*np.cos(a), 10 + 0*a], 1)*c, .008, met, sides=nq(7, 4), caps=False), 'hbody')
    def strap(pts, w, m, off=1.2, n_=40, close=False, rr=None):
        k = crv(np.array(pts, float), nq(n_, 10)); k = proj(k, off); q = tube(k*c, w, m, sides=6, caps=not close, ry=(rr or w*.35), up=(0, 1, 0)); near(q); return k
    for s in (-1, 1):     # 가슴걸이와 엉덩이걸이
        k = strap([(s*27, 128, 20), (s*22, 120, 46), (s*8, 113, 61), (0, 111, 62)], .019, lea, 1.3); strap([(s*25, 130, -30), (s*26, 118, -58), (s*12, 113, -73), (0, 114, -74)], .017, lea, 1.3); strap([(s*4, 149, -40), (s*22, 133, -52), (s*26, 118, -60)], .014, lea, 1.3)
        if lv < 2:
            for j in np.linspace(2, len(k) - 2, 4).astype(int): q = k[j]; g = SD.grad(sdf, q[None].astype('f4'), .5)[0]; near(lathe([(0, .030), (.020, .027), (.030, .010), (.032, 0)], met, seg=nq(16, 8)).move(frame(q*c, look(g, [0, 1, 0])))); R = np.random.default_rng(j + 9); m_ = nt(22, 6); a = R.uniform(0, 6.28, m_); P = np.stack([np.stack([q[0]*c + np.cos(a)*.012*(1 + t_), q[1]*c - .02 - t_*.13 + 0*a, q[2]*c + g[2]*.02 + np.sin(a)*.012*(1 + t_)], 1) for t_ in np.linspace(0, 1, 5)], 1); near(cards(P, .0055/Q.q**.35, M_(cfg['tassel'], 'hair', 0, .55), None))
    # 굴레
    H = 'hhead'
    def hs(pts, w=.011): k = proj(crv(np.array(pts, float), nq(26, 8)), .7); add(tube(k*c, w, lea, sides=6, ry=w*.4, up=(0, 1, 0)), H); return k
    for s in (-1, 1): hs([(s*5.5, 197, 82), (s*8, 184, 88), (s*7.4, 168, 104), (s*6, 158, 115)]); k = crv([(s*6.4, 158, 114), (s*12, 154, 92), (s*13, 146, 60), (s*7, 148, 22)], nq(20, 7)); q = tube(k*c, .007, lea, None, sides=5, caps=False); t_ = np.repeat(np.linspace(0, 1, len(k)), 6); add(q, {'hhead': np.clip(1 - t_*2.2, 0, 1), 'hneck2': np.clip(1 - np.abs(t_ - .5)*2.2, 0, 1), 'hbody': np.clip(t_*2 - .9, 0, 1)}); add(lathe([(0, .012), (.014, .010), (.020, 0)], met, seg=10).move(frame(np.array([s*8.6, 184, 89])*c, rot('z', -s*90))), H)
    a = np.linspace(0, 2*np.pi, nq(26, 9)); add(tube(proj(np.stack([8*np.sin(a), 170 + 3*np.cos(a), 105 + 8*np.cos(a)], 1), .7)*c, .011, lea, H, sides=6, caps=False, ry=.005), H); hs([(-8, 191, 91), (-4, 196, 96), (0, 197.5, 97), (4, 196, 96), (8, 191, 91)], .012)
    add(beast_mask(emb).move(frame(np.array([0, 193, 101.])*c, rot('x', -38), .0052 if cfg.get('big') else .0042)), H)
    # 갈기와 꼬리: 스프링 뼈
    mane = M_(cfg['mane'], 'hair', 0, .48); R = np.random.default_rng(cfg['seed']); cr = crv([(0, 150, 30), (0, 168, 50), (0, 185, 66), (0, 197, 78), (0, 201, 88)], 40); cr = proj(cr, -.2); ch = []
    for i, j in enumerate((6, 18, 30)):
        b0 = cr[j]; P = [b0*c, (b0 + [9, -4, -3])*c, (b0 + [13, -17, -4])*c, (b0 + [13.5, -31, -5])*c]; nm = [f'mane{i}_{k}' for k in range(3)]; par = ('hneck', 'hneck2', 'hneck2')[i]
        for k in range(3): bones[nm[k]] = (P[k], par if k == 0 else nm[k-1])
        springs.append(dict(bones=nm, tip=[round(float(x), 4) for x in P[3]], stiff=.10, drag=.22, grav=.45, wind=1.3)); ch.append((j, nm, par))
    m_ = nt(210, 40); j = R.uniform(0, 39, m_); L_ = R.uniform(20, 34, m_)*(1 - .35*(j/39)**3); sd = np.where(R.uniform(0, 1, m_) < .84, 1., -1.); base = cr[j.astype(int)] + R.normal(0, .8, (m_, 3)); s_ = np.linspace(0, 1, nq(8, 5)); P = np.array([b + np.stack([d*(15*np.sin(np.minimum(s_*2.1, 1.57)) ), 3.5*np.sin(s_*3.1)*(1 - s_) - l*s_**1.5, -5*s_ + 2*np.sin(s_*5 + l)], 1) for b, d, l in zip(base, sd, L_)]); q = cards(P*c, .0125/Q.q**.35, mane, None, sides=4 if lv == 0 else 3, tips=.25); k_ = (4 if lv == 0 else 3) + 1; W = {}; ss = np.tile(np.repeat(s_, k_), m_); jj = np.repeat(j, len(s_)*k_)
    for (c_, nm, par), lo, hi in zip(ch, (0, 6, 18), (18, 30, 40)):
        g = np.clip(1 - np.abs(jj - c_)/12., 0, 1); g = np.where((c_ == 6) & (jj < 6), 1, g); g = np.where((c_ == 30) & (jj > 30), 1, g); cur = np.ones_like(ss)
        for k in range(3): a = sstep(k/3 - .12, k/3 + .12, ss); pv = nm[k-1] if k else par; W[pv] = W.get(pv, 0) + g*cur*(1 - a); cur = cur*a
        W[nm[2]] = W.get(nm[2], 0) + g*cur
    add(q, W); m2 = nt(26, 8); P = np.array([cr[-1] + np.stack([a_*s_*3, 2.5*np.sin(s_*3) - 15*s_**1.4, 9*np.sin(s_*1.6)], 1) for a_ in R.uniform(-1, 1, m2)]); add(cards(P*c, .010/Q.q**.35, mane, None, sides=3), 'hhead')
    T_ = crv([(0, 139, -67), (0, 138, -80), (0, 122, -92), (0, 96, -97), (0, 66, -98), (0, 38, -96)], 41); nm = [f'tail_{k}' for k in range(5)]
    for k in range(5): bones[nm[k]] = (T_[k*8]*c, 'hrump' if k == 0 else nm[k-1])
    springs.append(dict(bones=nm, tip=[round(float(x), 4) for x in T_[40]*c], stiff=.07, drag=.16, grav=.35, wind=1.1)); m_ = nt(130, 24); a = R.uniform(0, 6.283, m_); e = np.sqrt(R.uniform(0, 1, m_)); s_ = np.linspace(0, 1, nq(13, 7)); ln = R.uniform(.72, 1, m_); idx = lambda s: np.stack([np.interp(s*40, np.arange(41), T_[:, i]) for i in range(3)], 1); rad = smooth_prof(s_, [0, .12, .45, .8, 1], [2.2, 4.5, 8.5, 7, 2.5]); P = np.array([idx(s_*l) + np.stack([np.cos(q)*r_*rad, 0*s_, np.sin(q)*r_*rad*.8], 1) for q, r_, l in zip(a, e, ln)]); q = cards(P*c, .016/Q.q**.35, mane, None, sides=4 if lv == 0 else 3, tips=.2); ss = np.repeat(s_[None]*ln[:, None], k_, axis=1).reshape(m_, k_, -1).transpose(0, 2, 1).ravel() if False else np.repeat((s_[None]*ln[:, None]).ravel(), k_); W = {}; cur = np.ones_like(ss)
    for k in range(5): A = sstep(k/5 - .07, k/5 + .07, ss); pv = nm[k-1] if k else 'hrump'; W[pv] = W.get(pv, 0) + cur*(1 - A); cur = cur*A
    W[nm[4]] = W.get(nm[4], 0) + cur; add(q, W); return parts, bones, springs
def M_(c, pat='plain', metal=0., rough=.6, sheen=0., tile=1.): return Mat(c, metal, rough, pat, sheen, tile)
HORSES = dict(
  redhare=dict(coat='#82321a', dark='#35130b', mane='#94391a', tack='#3a120d', metal='#e0ae45', cloth='#8f1512', tassel='#c01a12', saddle='#5a1a10', seed=3, points=.55, big=1),
  horse_guan=dict(coat='#4a2a1a', dark='#120c0a', mane='#15100e', tack='#33201a', metal='#c9983c', cloth='#1f5a38', tassel='#1f7a48', seed=5, points=.95, blaze=1),
  horse_zhang=dict(coat='#1f1c1e', dark='#0c0b0c', mane='#0f0d0e', tack='#2b1b12', metal='#a06c30', cloth='#5a1815', tassel='#7c1d17', seed=7, points=.9),
  horse_liu=dict(coat='#c9a878', dark='#7c6040', mane='#d9a63c', tack='#5a3a22', metal='#c49a4c', cloth='#5f6236', tassel='#c9952e', seed=9, points=.6))
