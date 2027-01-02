"""호로관 배경: 체형과 자세, 장비가 다른 병사 다섯 가지, 고르지 않은 성벽과 성루.  CAST=. python3 scenery.py [soldiers|gate]"""
import sys, os, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'tools')]
import build as B, body, kit, sdf as SD, heroes as HR
from kit import *
from body import *
from headgear import *
from stock import *
from glb import GLB
class R0: hip = np.array([0, 1., 0])
def save(name, lods, ground=None, extras={}):
    G = GLB(); j = G.j; j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.7))]; ids = []; tr = []
    for i, (ps, dist) in enumerate(lods):
        A = B.pack(ps, {'root': None}); A['r'] = R0; A['head'] = dict(P=np.zeros((3, 3)), N=np.tile([0, 1., 0], (3, 1)), F=np.array([[0, 1, 2]])); a1, _, _ = B.ao(A, 48, dist, ground=False); at = B.attrs(G, A, a1); at['COLOR_0'] = G.acc(B.u16(np.hstack([A['C'], B.convex(A['P'], A['N'], A['F'])[:, None]])), True); at.pop('JOINTS_0'); at.pop('WEIGHTS_0'); j['meshes'].append(dict(name=f'{name}{i}', primitives=[dict(attributes=at, indices=G.acc(A['F'].ravel().astype('u4'), target=34963), material=0)])); j['nodes'].append(dict(name=f'{name}_lod{i}', mesh=i)); ids.append(i); tr.append(len(A['F']))
    j['scenes'][0]['nodes'] = ids; j['scenes'][0]['extras'] = dict(tris=tr, **extras); G.save(f'{B.OUT}/{name}.glb'); print(name, tr)
def bx(c, h, mat, taper=0., R=None):
    """모서리를 살린 상자. taper 는 위로 갈수록 좁아지는 비율"""
    c = np.array(c, float); h = np.array(h, float); o = []
    for ax in range(3):
        for s in (-1, 1):
            u, v = [(1, 2), (2, 0), (0, 1)][ax]; P = []
            for a, b in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                p = np.zeros(3); p[ax] = s; p[u] = a; p[v] = b; k = 1 - taper*(p[1] + 1)/2; P.append(p*h*[k, 1, k])
            g = np.array(P).reshape(2, 2, 3); n = np.zeros(3); n[ax] = s; q = grid(g, mat, 'root', ref=np.zeros(3)); w = [h[2] if ax == 0 else h[0], h[1] if ax != 1 else h[2]]; q.UV = q.UV; o.append(q)
    for q in o:
        if R is not None: q.move(frame([0, 0, 0], R))
        q.P = q.P + c
    return o
def roof(c, w, d, hgt, over, tile, ridge, lift=1.0):
    """처마가 들린 팔작지붕"""
    n = 30; m = 9; o = []; a = np.linspace(0, 2*np.pi, n*4, endpoint=False); rows = []
    for t in np.linspace(0, 1, m):
        W, D = (w/2 + over)*(1-t) + (w/2*.72)*t, (d/2 + over)*(1-t) + .25*t; y = hgt*(t**1.45); cs, sn = np.cos(a), np.sin(a); k = 1/np.maximum(np.abs(cs), np.abs(sn)); cor = (np.minimum(np.abs(cs), np.abs(sn))*k)**7; rows.append(np.stack([cs*k*W, y + cor*lift*(1-t)**2.2, sn*k*D], 1))
    G = np.array(rows) + c; o.append(grid(G, tile, 'root', closed=True, ref=np.array(c) - [0, 4, 0])); o.append(tube(np.vstack([G[0], G[0][:1]]), .22, ridge, 'root', sides=6, caps=False)); o.append(tube(np.array([[-w/2*.74, hgt + .25, 0], [0, hgt + .05, 0], [w/2*.74, hgt + .25, 0]]) + c, [.34, .28, .34], ridge, 'root', sides=8))
    for s in (-1, 1): o.append(lathe([(.5, 0), (.34, .5), (.12, 1.1), (0, 1.3)], ridge, 'root', seg=10).move(frame(np.array([s*w/2*.74, hgt + .3, 0]) + c)))
    return o
# ───────── 병사
POSE = dict(hip=(0, 1.0, 0), pel=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), elbR=(-.6, -.8, -.4), elbL=(.7, -.5, -.5), footR=(-.12, 0, -18), footL=(.12, .04, 18), handR=dict(kind='grip', rs=1.5, pos=(-.34, 1.10, .22), axis=(0, 1, 0)), handL=dict(kind='cradle', pos=(.26, .92, .10), axis=(0, .5, 1), ref=(-1, 0, 0)))
KIND = dict(
  spear=dict(h=1.72, bulk=1.0, pose={}),
  lean=dict(h=1.75, bulk=.93, pose=dict(hip=(.03, .985, 0), pel=(0, 10, 3), chest=(4, 12, -3), head=(3, -8, 2), footR=(-.15, -.06, -30), footL=(.10, .10, 12), handR=dict(kind='grip', rs=1.5, pos=(-.28, 1.24, .28), axis=(.10, 1, -.06)))),
  shield=dict(h=1.69, bulk=1.14, pose=dict(hip=(0, .95, 0), pel=(3, -12, 0), chest=(8, -16, 0), head=(-2, 14, 0), footR=(-.17, -.15, -34), footL=(.16, .18, 10), handR=dict(kind='grip', rs=1.4, pos=(-.36, 1.02, .24), axis=(-.10, .86, .45)), handL=dict(kind='grip', rs=1.2, pos=(.18, 1.12, .40), axis=(1, 0, .1), on='free'))),
  bow=dict(h=1.70, bulk=.90, pose=dict(pel=(0, -6, 0), chest=(0, -4, 0), head=(0, 6, 0), handR=dict(kind='cradle', pos=(-.26, .90, .08), axis=(0, .5, 1), ref=(1, 0, 0)), handL=dict(kind='grip', rs=1.3, pos=(.34, .98, .22), axis=(.05, 1, .10), on='weapon'), elbL=(.7, -.7, -.3))),
  crouch=dict(h=1.74, bulk=1.06, pose=dict(hip=(0, .80, 0), pel=(10, 20, 0), chest=(20, 18, 0), head=(-10, -10, 0), footR=(-.16, -.30, -40), footL=(.15, .26, 10), handR=dict(kind='grip', rs=1.5, pos=(-.24, .92, .12), axis=(.30, .30, .90)), handL=dict(kind='grip', rs=1.5, pos=(-.115, 1.045, .495), axis=(.30, .30, .90), on='weapon'))))
def man(kind):
    def f(r):
        arm = M_('#6a5f50', 'lamellar', .55, .5); iron = M_('#55524e', 'hammered', .8, .5); cl = M_('#ffffff', 'linen', 0, .85); dk = M_('#2b2420', 'leather', 0, .6); skin = M_('#a87e62', 'plain', 0, .62); wood = M_('#4a3220', 'wood', 0, .6)
        t = Torso(r, .02 if kind == 'shield' else 0); h = Head(r, 'soldier'); sk = Skirt(r, t, hem=.46 if kind != 'bow' else .34, flare=.05); legs(r, dk.but('#3a322b'), None, None, dk); sk.cloth(cl, off=.0, fold=.012, nf=6, n=40, m=8, seed=1.)
        if kind != 'bow':
            r.T(t.shell(-.04, .53, arm, .012, m=10, n=28))
            for a, b in ((20, 86), (-86, -20), (104, 170), (190, 256)): sk.plate(a, b, .02, .40, arm, dk, off=.012, flare=.004, shape='flat')
        else: r.T(t.shell(-.04, .53, cl, .008, m=8, n=24)); r.T(t.shell(.10, .44, dk, .014, m=6, n=24))
        belt(r, t, dk, dk)
        for k in 'RL':
            sleeve(r, k, cl, None, None, .03); hand(r, k, skin)
            if kind != 'bow': pauldron(r, k, arm, dk, 2, r0=.090, L=.14, dome=True)
        if kind in ('bow', 'lean'):        # 머리띠와 상투
            hm = M_('#15110f', 'hair', 0, .6); h.hair(hm, off=.3, m=6, n=20); h.knot(hm, (0, 11.6, -3.2), 2.0, 2.4, -12); G, _, _ = h.wrap(([0, 60, 130, 180], [5.4, 3.8, .4, -.6]), (0, 1, -.3), .8, 4, 22, t1=.22); h.add(grid(G, cl, closed=True, ref=h.O))
        else:
            G, _, _ = h.wrap(([0, 40, 62, 84, 110, 180], [4.8, 4.4, .0, -3.5, -5, -7]), (0, 1, -.2), .9, 8, 24); h.add(grid(G, iron, closed=True, ref=h.O)); h.add(lathe([(.5, 12.4), (.35, 15), (0, 17.5)], iron, seg=8))
            if kind == 'crouch': h.add(lathe([(0, 24), (1.2, 20), (.9, 16.5), (.3, 16)], M_('#7a2018', 'hair', 0, .7), seg=7))
        if kind == 'bow':
            M = r.hm['L_w']; a = Arms(r, M); q = np.linspace(-1, 1, 9); a.put(tube(np.stack([0*q, q*.62, -.16*(1 - np.abs(q)**1.7) + .16], 1), .013*(1.15 - .5*np.abs(q)), wood, sides=5)); a.put(tube([[0, -.62, .16], [0, .62, .16]], .0028, M_('#cfc3a4', 'plain', 0, .7), sides=3))
            r.T(tube(np.array([[-.10, .50, -.15], [.02, .20, -.17], [.12, -.02, -.16]]), .055, dk, sides=7)); [r.T(tube(np.array([[-.10 + e, .48, -.15 + g], [-.16 + e, .70, -.14 + g]]), .006, M_('#b8a98a', 'plain', 0, .8), sides=3)) for e, g in ((0, 0), (.03, .02), (-.03, .01), (.01, -.03))]
        else:
            a = Arms(r, r.hm['R_w'])
            if kind == 'shield': jian(a, STEEL, dk, dk, L=.62, w=.022)
            else: a.shaft(-1.02 if kind != 'crouch' else -.55, 1.28 if kind != 'crouch' else 1.75, .016, wood, dk); spear(a, 1.30 if kind != 'crouch' else 1.77, STEEL, iron, .24, .026, False)
            if kind == 'shield':
                y = np.linspace(.60, -.62, 7)[:, None]; x = np.linspace(-1, 1, 7)[None]; w = .27*(1 - .30*np.clip(np.abs(y)/.62, 0, 1)**4); G = np.stack([x*w, y + 0*x, .07*(1 - x*x) + 0*y], 2); R_ = rot('y', 6); p = grid(G, M_('#8a4a34', 'leather', 0, .7), 'handL', ref=np.array([0, 0, -1.])); p.move(frame([.18, 1.02, .46], R_)); r.add(p); e = tube(np.vstack([G[:, 0], G[-1], G[:, -1][::-1], G[0][::-1]]), .010, iron, 'handL', sides=4, caps=False); e.move(frame([.18, 1.02, .46], R_)); r.add(e); e = lathe([(0, .05), (.05, .035), (.075, 0)], iron, 'handL', seg=10); e.move(frame([.18, 1.02, .53], R_ @ rot('x', 90))); r.add(e)
        put_head(h, lambda v: (v[:, 1] < 6.) & (v[:, 2] > -3) & (v[:, 1] > -15))
    return f
def put_head(h, cut): h.r.headcut = cut; h.r.face = h
def soldiers():
    for kind, k in KIND.items():
        f = man(kind); f.cfg = dict(height=k['h'], bulk=k['bulk'], hand_b=1., pose={**POSE, **k['pose']}, paint={}, iris='#201008'); out = []
        for lv, tgt in ((2, 1750), (2, 300)):
            body.Q.lv = 2; body.Q.q = (.10, .05)[tgt < 1000]; cfg = dict(f.cfg, id='soldier'); r = body.Rig(cfg)
            for s_ in 'RL': hh = cfg['pose']['hand' + s_]; ax = kit.unit(hh['axis']); ref = np.array([0, 0, 1.]) if abs(ax[2]) < .9 else np.array([1., 0, 0]); r.hm[s_ + '_w'] = kit.frame(hh['pos'], kit.look(ax, ref))
            f(r); H = B.SK.head(r, 2); s = k['h']/1.86; ps = []
            for p in r.parts: p.skin = 'root'; p.P = p.P*s; ps.append(p)
            sk = M_('#a87e62', 'plain', 0, .62); v2, f2 = SD.decimate(H['P']*100, H['F'], 300); d = ((v2[:, None]/100 - H['P'][None])**2).sum(2).argmin(1); eye = np.zeros(len(v2)); q = (np.linalg.inv(r.HM) @ np.c_[v2/100, np.ones(len(v2))].T).T; col = np.tile(sk.col, (len(v2), 1)); dark = (q[:, 2] > 4)*(np.exp(-((q[:, 1] - 1.0)/1.5)**2) + .7*np.exp(-((q[:, 1] + 9)/2.6)**2)); col = col*(1 - .55*np.clip(dark, 0, 1))[:, None]; ps.append(Part(v2/100*s, H['N'][d], np.zeros((len(v2), 2)), f2, sk, 'root', col)); tot = sum(len(p.F) for p in ps); o = []
            for p in ps:
                kk = max(6, int(len(p.F)*tgt/tot)); v, ff = SD.decimate(p.P*100, p.F, kk)
                if len(ff) < 3: continue
                v = v/100.; d = ((v[:, None] - p.P[None])**2).sum(2).argmin(1); o.append(Part(v, p.N[d], p.UV[d], ff, p.mat, 'root', p.C[d]))
            out.append((o, .4))
        save('soldier_' + kind, out)
# ───────── 성벽과 성루
def wallface(x0, x1, y1, z0, z1, mat, rs, batter=.5):
    """앞면을 잘게 나눠 물때, 그을음, 고쳐 쌓은 자리를 칠한다"""
    nx = max(3, int((x1 - x0)/1.6)); ny = 9; X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(0, y1, ny)); Z = z1 - (Y/y1)*batter + .10*np.sin(X*1.7 + Y*.6)*np.sin(Y*.9 + X*.3); G = np.stack([X, Y, Z], 2); p = grid(G, mat, 'root', ref=np.array([(x0 + x1)/2, y1/2, z0 - 3])); x, y = p.P[:, 0], p.P[:, 1]; n = .5 + .5*np.sin(x*.43 + 1.3*np.sin(y*.5) + rs)*np.sin(y*.7 + x*.21); streak = np.clip(np.sin(x*2.3 + np.sin(x*.7)*3 + rs), 0, 1)**4*sstep(0, y1, y); damp = sstep(3.2, 0, y); c = (.80 + .30*n - .34*streak)[:, None]*(1 - damp[:, None]*np.array([.30, .24, .26])); p.C = p.C*c; return p
def gate():
    R = np.random.default_rng(190); st = M_('#8a7f70', 'leather', 0, .9, 0, 22.); br = M_('#7c7264', 'lamellar', 0, .92, 0, 26.); rub = M_('#857762', 'leather', 0, .95, 0, 14.); wd = M_('#5a2c1e', 'wood', 0, .6, 0, 8.); wd2 = M_('#3a2018', 'wood', 0, .65, 0, 8.); tl = M_('#3b3f45', 'scale', .05, .55, 0, 16.); rg = M_('#2d3036', 'plain', .05, .5); ir = M_('#3a3630', 'hammered', .6, .5, 0, 6.); pl = M_('#c9b692', 'plain', 0, .9, 0, 10.); ps = []
    def tint(q, lo=.82, hi=1.12): k = R.uniform(lo, hi); [setattr(p, 'C', p.C*k*R.uniform(.96, 1.04, 3)) for p in (q if isinstance(q, list) else [q])]; return q
    def merlons(x0, x1, y, z, gap=2.9):
        x = x0
        while x < x1:
            w = R.uniform(.78, 1.12); h = R.uniform(.62, .84); d = R.random()
            if d < .10: h *= .42           # 무너진 자리
            if d > .06: ps.extend(tint(bx((x, y + h, z + R.uniform(-.05, .05)), (w, h, .34), br, .03 if d > .2 else .25)))
            x += gap + R.uniform(-.25, .30)
    # 성벽은 길이와 높이가 다른 구간으로 잇는다
    for s in (-1, 1):
        x = 11.5; segs = [(17, 13.0), (4, 15.6), (24, 12.4), (5, 14.4), (19, 11.6), (4.5, 13.2), (22, 10.8)] if s < 0 else [(22, 12.8), (5, 14.8), (15, 13.4), (4, 16.4), (26, 11.9), (5, 13.6), (18, 11.0)]
        for i, (L, H) in enumerate(segs):
            a, b = (x, x + L) if s > 0 else (-x - L, -x); tw = i % 2; zf = 5.3 + (1.9 if tw else 0) + R.uniform(-.25, .25); ps.append(wallface(a, b, H, 0, zf, br if (i + (s > 0)) % 3 else rub, i*2.1 + s, .75 if tw else .6)); ps += tint(bx(((a + b)/2, H/2, -1.0 + (zf - 1.2)/2 - .35), (L/2, H/2, (zf + .2)/2 + 1.0), br, .04)); ps += tint(bx(((a + b)/2, H + .06, zf - .95), (L/2 + .15, .20, .62), st)); merlons(a + 1.1, b - .5, H + .2, zf - .95)
            if tw and i in (1, 3):           # 망루가 선 치성과 깃대만 있는 치성을 섞는다
                if (i == 1) == (s > 0):
                    y = H + .3; [ps.extend([tube(np.array([[(a+b)/2 + e*1.7, y, zf - 3.0 + g*1.5], [(a+b)/2 + e*1.6, y + 3.2, zf - 3.0 + g*1.4]]), .14, wd, 'root', sides=6)]) for e in (-1, 1) for g in (-1, 1)]; ps += bx(((a+b)/2, y + 1.0, zf - 3.0), (1.8, .5, 1.6), wd2); ps += roof(((a+b)/2, y + 3.1, zf - 3.0), 4.2, 3.6, 1.8, 1.0, tl, rg, .6)
                else: ps += tint(bx(((a+b)/2, H + 1.1, zf - 2.8), (1.3, .9, 1.1), rub, .15))
            if not tw:
                for xx in np.arange(a + 3, b - 2, R.uniform(4.6, 6.4)): ps += bx((xx, H*.68, zf - .45), (.16, .62, .10), M_('#15110e', 'plain', 0, 1))        # 쏘는 구멍
                if i in (0, 4): xx = R.uniform(a + 4, b - 4); ps += tint(bx((xx, H*.32, zf + .05), (R.uniform(1.6, 2.6), H*.20, .22), rub), 1.02, 1.2)       # 고쳐 쌓은 자리
                if i == 2:                  # 나무 덧집
                    m = (a + b)/2; ps += bx((m, H + 1.5, zf + .3), (4.2, 1.0, .9), wd2, .04); ps += roof((m, H + 2.5, zf + .2), 8.6, 2.0, 1.0, .35, tl, rg, .25); [ps.append(tube(np.array([[m + e, H + .6, zf + 1.0], [m + e, H - 1.3, zf - .3]]), .11, wd, 'root', sides=5)) for e in (-3.4, -1.1, 1.2, 3.5)]
            x += L
        for k in range(7):                   # 성 밑의 돌무더기
            xx = s*R.uniform(13, 90); ps += tint(bx((xx, .25, 7.4 + R.uniform(0, 1.6)), (R.uniform(.3, .9), R.uniform(.2, .5), R.uniform(.3, .7)), rub, .4, rot('y', R.uniform(0, 90))), .7, 1.)
    ps.append(wallface(-12.6, 12.6, 15.4, 0, 7.05, br, 4.4, .9)); ps += bx((0, 15.4/2, -.6), (12.6, 7.7, 6.6), br, .05)
    n = 18; a = np.linspace(0, np.pi, n); arc = np.stack([-3.1*np.cos(a), 4.6 + 3.1*np.sin(a), 0*a], 1); arc = np.vstack([[-3.1, 0, 0], arc, [3.1, 0, 0]]); zf = 7.16
    for k, (q, z, m) in enumerate(((1.16, zf, st), (1., zf + .03, ir))): A = arc*[q, q if k == 0 else 1, 1]; c = np.array([0, 3.4, 0]); g = np.stack([np.repeat((c + [0, 0, z])[None], len(A), 0), A + [0, 0, z]], 0); ps.append(grid(g, m, 'root', ref=np.array([0, 3, z - 5])))
    ps.append(tube(arc*[1.08, 1.05, 1] + [0, 0, zf + .05], .34, st, 'root', sides=6, caps=False)); ps += bx((0, 3.6, zf + .03), (.07, 3.6, .10), wd2)
    for y in range(6):
        for x in range(-4, 5):
            if x: ps.append(lathe([(0, .16), (.10, .11), (.13, 0)], M_('#8a6a34', 'plain', .8, .45), 'root', seg=6).move(frame([x*.62, .8 + y*.95, zf + .05], rot('x', 90))))
    ps += bx((0, 9.6, zf + .02), (2.7, .72, .14), M_('#2b2a30', 'wood', 0, .5)); ps += bx((0, 9.6, zf + .10), (2.5, .54, .10), M_('#8f6f36', 'emboss', .7, .5)); merlons(-12., 12., 15.5, 6.1); y = 15.4
    for fl, (w, d, h_) in enumerate(((20, 8.6, 4.4), (14.5, 6.2, 3.6))):
        N = 7 if fl == 0 else 5; ps += bx((0, y + h_/2, 0), (w/2 - 1.3, h_/2, d/2 - 1.1), pl)
        for i in range(N):                  # 칸마다 창살, 널문, 흙벽을 바꾼다
            xx = ((i + .5)/N - .5)*(w - 2.8); k = (i*5 + fl*3) % 4; zz = d/2 - 1.02
            if k != 1: ps += bx((xx, y + h_*.50, zz), (.95, h_*.30, .05), wd2)
            if k in (0, 2): [ps.extend(bx((xx + e, y + h_*.50, zz + .05), (.05, h_*.29, .05), wd)) for e in np.linspace(-.8, .8, 6)]
        for i in range(N + 1):
            for s in (-1, 1): x = (i/N - .5)*(w - .6); ps.append(tube(np.array([[x, y, s*d/2], [x, y + h_, s*d/2]]), .24, wd, 'root', sides=8)); ps += bx((x, y + h_ - .2, s*(d/2 + .25)), (.34, .18, .5), wd2)
        for s in (-1, 1): ps += bx((0, y + h_ - .35, s*d/2), (w/2, .22, .16), wd2); ps += bx((0, y + .9, s*d/2), (w/2, .07, .07), wd); ps += bx((0, y + .45, s*d/2), (w/2, .05, .05), wd)
        ps += roof((0, y + h_ - .05, 0), w, d, 2.6 if fl == 0 else 3.6, 1.9, tl, rg, 1.15); y += h_ + 1.25
    for p in ps: p.skin = 'root'
    save('hulao', [(ps, 9.)])
if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if w != 'gate': soldiers()
    if w != 'soldiers': gate()
