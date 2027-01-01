"""호로관 배경: 병사(군중용 두 단계), 관문과 성벽. 사진과 외부 모형 없이 만든다.  python3 scenery.py"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B, body, heroes as HR, kit, face as FC, sdf as SD
from kit import *
from glb import GLB
M_ = HR.M_
class R0: hip = np.array([0, 1., 0])
def save(name, lods, ground=None, extras={}):
    G = GLB(); j = G.j; j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.7))]; ids = []; tr = []
    for i, (ps, dist) in enumerate(lods):
        A = B.pack(ps, {'root': None}); A['r'] = R0; A['head'] = dict(P=np.zeros((3, 3)), N=np.tile([0, 1., 0], (3, 1)), F=np.array([[0, 1, 2]])); a1, _, _ = B.ao(A, 48, dist, ground=False); at = B.attrs(G, A, a1); at.pop('JOINTS_0'); at.pop('WEIGHTS_0'); j['meshes'].append(dict(name=f'{name}{i}', primitives=[dict(attributes=at, indices=G.acc(A['F'].ravel().astype('u4'), target=34963), material=0)])); j['nodes'].append(dict(name=f'{name}_lod{i}', mesh=i)); ids.append(i); tr.append(len(A['F']))
    j['scenes'][0]['nodes'] = ids; j['scenes'][0]['extras'] = dict(tris=tr, **extras); G.save(f'{B.OUT}/{name}.glb'); print(name, tr)
def soldier():
    out = []; HR.ALL['soldier'] = HR.soldier
    for lv, tgt in ((2, 1900), (2, 230)):
        body.Q.lv = 2; body.Q.q = (.10, .05)[tgt < 1000]; A = B.assemble('soldier', 2); H = A['head']; s = HR.soldier.cfg['height']/1.86; mk = lambda P, N, F, C, mat, uv: Part(P*s, N, uv, F, mat, 'root', C); ps = []
        for p in A['r'].parts: p.skin = 'root'; p.P = p.P*s; ps.append(p)
        sk = M_('#b98868', 'plain', 0, .6); v, f = H['P'], H['F']; ps.append(mk(v, H['N'], f, None, sk, np.zeros((len(v), 2))))
        if tgt:       # 멀리서 보는 병사는 부품마다 줄인다
            tot = sum(len(p.F) for p in ps); q = []
            for p in ps:
                k = max(6, int(len(p.F)*tgt/tot)); v2, f2 = SD.decimate(p.P*100, p.F, k)
                if len(f2) < 3: continue
                v2 = v2/100.; d = ((v2[:, None] - p.P[None])**2).sum(2).argmin(1); q.append(Part(v2, p.N[d], p.UV[d], f2, p.mat, 'root', p.C[d]))
            ps = q
        for p in ps: p.skin = 'root'
        out.append((ps, .4))
    save('soldier', out)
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
def gate():
    st = M_('#8a7f70', 'leather', 0, .9, 0, 22.); br = M_('#7c7264', 'lamellar', 0, .92, 0, 26.); wd = M_('#5a2c1e', 'wood', 0, .6, 0, 8.); wd2 = M_('#3a2018', 'wood', 0, .65, 0, 8.); tl = M_('#3b3f45', 'scale', .05, .55, 0, 16.); rg = M_('#2d3036', 'plain', .05, .5); ir = M_('#3a3630', 'hammered', .6, .5, 0, 6.); pl = M_('#c9b692', 'plain', 0, .9, 0, 10.); H = 13.; ps = []
    for s in (-1, 1):
        ps += bx((s*56, H/2, 0), (50, H/2, 5.2), br, .10)
        for i in range(34): ps += bx((s*(7.6 + i*2.9), H + .75, 4.4), (.95, .75, .34), br)
        ps += bx((s*56, H - .1, 4.4), (49.6, .22, .5), st)
        for k in range(1, 4): ps += bx((s*(k*26 + 2), H/2 + .6, 5.2), (4.2, H/2 + .6, 2.0), br, .08)
    ps += bx((0, 15.4/2 + 0, 0), (13, 7.7, 7.0), br, .09)       # 문루 받침
    n = 18; a = np.linspace(0, np.pi, n); arc = np.stack([-3.1*np.cos(a), 4.6 + 3.1*np.sin(a), 0*a], 1); arc = np.vstack([[-3.1, 0, 0], arc, [3.1, 0, 0]]); zf = 7.06
    for k, (q, z, m) in enumerate(((1.16, zf, st), (1., zf - .35, ir))): A = arc*[q, q if k == 0 else 1, 1]; c = np.array([0, 3.4, 0]); g = np.stack([np.repeat((c + [0, 0, z])[None], len(A), 0), A + [0, 0, z]], 0); ps.append(grid(g, m, 'root', ref=np.array([0, 3, z - 5])))
    ps.append(tube(arc*[1.08, 1.05, 1] + [0, 0, zf + .05], .34, st, 'root', sides=6, caps=False)); ps += bx((0, 3.6, zf + .03 - .2), (.07, 3.6, .16), wd2)
    for y in range(6):
        for x in range(-4, 5):
            if x: ps.append(lathe([(0, .16), (.10, .11), (.13, 0)], M_('#8a6a34', 'plain', .8, .45), 'root', seg=6).move(frame([x*.62, .8 + y*.95, zf + .02 - .30], rot('x', 90))))
    for i in range(9): ps += bx(((i - 4)*2.9, 15.4 + .8, 6.2), (.9, .8, .3), br)
    y = 15.4
    for fl, (w, d, h_) in enumerate(((20, 8.6, 4.4), (14.5, 6.2, 3.6))):
        ps += bx((0, y + h_/2, 0), (w/2 - 1.3, h_/2, d/2 - 1.1), pl)
        for i in range(8 if fl == 0 else 6):
            N = 7 if fl == 0 else 5
            for s in (-1, 1): x = (i/N - .5)*(w - .6); ps.append(tube(np.array([[x, y, s*d/2], [x, y + h_, s*d/2]]), .24, wd, 'root', sides=8)); ps += bx((x, y + h_ - .2, s*(d/2 + .25)), (.34, .18, .5), wd2)
        for s in (-1, 1): ps += bx((0, y + h_ - .35, s*d/2), (w/2, .22, .16), wd2); ps += bx((0, y + .9, s*d/2), (w/2, .07, .07), wd); ps += bx((0, y + .45, s*d/2), (w/2, .05, .05), wd)
        ps += roof((0, y + h_ - .05, 0), w, d, 2.6 if fl == 0 else 3.6, 1.9, tl, rg, 1.15); y += h_ + 1.25
    for p in ps: p.skin = 'root'; p.P = p.P*1.0
    save('hulao', [(ps, 9.)])
if __name__ == '__main__': soldier(); gate()
