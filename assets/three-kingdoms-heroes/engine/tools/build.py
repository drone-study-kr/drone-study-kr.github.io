"""인물을 GLB 로 쓴다.  CAST=<작품의 cast 폴더> python3 build.py [이름,이름]
환경값: HEROES_OUT 내보낼 곳, FAST=1 가까운 단계만(미리 보기), FACE 얼굴 그림 크기, REBAKE=1 얼굴 그림 다시 굽기"""
import sys, os, io, json, time, numpy as np
CAST = os.path.abspath(os.environ.get('CAST') or os.getcwd())
for p in (CAST, os.path.dirname(os.path.abspath(__file__))):
    if p not in sys.path: sys.path.insert(0, p)
from PIL import Image
import face as FC, kit, body, headgear as HG, skin as SK, sdf as SD
import heroes as HR                       # 작품의 cast/heroes.py
from glb import GLB
OUT = os.environ.get('HEROES_OUT', '/tmp/heroes'); FAST = os.environ.get('FAST') == '1'; FACE = int(os.environ.get('FACE', 1536))
def pack(ps, bones):
    n0 = np.cumsum([0] + [len(p.P) for p in ps]); P = np.vstack([p.P for p in ps]); N = np.vstack([p.N for p in ps]); UV = np.vstack([p.UV for p in ps]); C = np.vstack([p.C for p in ps]); F = np.vstack([p.F + o for p, o in zip(ps, n0)])
    mt = np.vstack([np.tile([p.mat.m*255, p.mat.r*255, kit.PAT[p.mat.pat]*16 + round(p.mat.s*15)], (len(p.P), 1)) for p in ps]); names = list(bones); ix = {b: i for i, b in enumerate(names)}; Wm = np.zeros((len(P), len(names)), 'f4')
    for p, o in zip(ps, n0):
        sk = p.skin if isinstance(p.skin, dict) else {p.skin: 1.}
        for b, w in sk.items(): Wm[o:o + len(p.P), ix[b]] += w
    J = np.argsort(-Wm, 1)[:, :4]; Wv = np.take_along_axis(Wm, J, 1); Wv /= Wv.sum(1, keepdims=True) + 1e-9; w8 = np.floor(Wv*255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    return dict(P=P, N=N, UV=UV, C=C, F=F, mt=mt, J=J, W=w8, names=names)
def ao(A, rays=72, dist=.55, ground=True):
    """반구로 쏜 광선으로 정점마다 가려진 정도를 굽는다"""
    import trimesh
    V = np.vstack([A['P'], A['head']['P']]); F = np.vstack([A['F'], A['head']['F'] + len(A['P'])]); g = np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9.]]); V2 = np.vstack([V, g]); F2 = np.vstack([F, [[0, 2, 1], [0, 3, 2]] + np.array(len(V))]); tm = trimesh.Trimesh(V2, F2, process=False); I = trimesh.ray.ray_pyembree.RayMeshIntersector(tm) if hasattr(trimesh.ray, 'ray_pyembree') and trimesh.ray.ray_pyembree is not None else tm.ray
    rs = np.random.default_rng(7); i = np.arange(rays) + .5; ph = np.pi*(1 + 5**.5)*i; z = np.sqrt(1 - i/rays); q = np.sqrt(i/rays); S = np.stack([q*np.cos(ph), q*np.sin(ph), z], 1)
    def run(Pv, Nv, dist):
        o = np.zeros(len(Pv)); t = np.where(np.abs(Nv[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); t = kit.unit(np.cross(Nv, t)); b = np.cross(Nv, t); a = rs.uniform(0, 6.283, len(Pv)); ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; t, b = t*ca + b*sa, b*ca - t*sa; org = Pv + Nv*.0035
        sc = I._scale if hasattr(I, '_scale') else 1.
        for s in S:
            d = t*s[0] + b*s[1] + Nv*s[2]; h = I.intersects_first(org + d*.0005, d); loc = h >= 0; 
            if loc.any():   # 거리 감쇠
                tri = tm.triangles[h[loc]]; n = tm.face_normals[h[loc]]; dn = (n*d[loc]).sum(1); D = ((tri[:, 0] - org[loc])*n).sum(1)/np.where(np.abs(dn) < 1e-6, 1e-6, dn); o[loc] += np.clip(1 - D/dist, 0, 1)**.8
        return 1 - o/len(S)
    a1 = run(A['P'], A['N'], dist); a2 = run(A['head']['P'], A['head']['N'], .16); gr = None
    if ground: n = 128; x, zz = np.meshgrid(np.linspace(-1.3, 1.3, n), np.linspace(-1.3, 1.3, n)); c = A['r'].hip; gr = run(np.stack([x.ravel() + c[0], 0*x.ravel() + .002, zz.ravel() + c[2]], 1), np.tile([0, 1., 0], (n*n, 1)), .9).reshape(n, n)
    return a1, a2, gr
def webp(a, q=86): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def attrs(G, A, a1):
    mt = np.hstack([A['mt'], np.clip(a1, 0, 1)[:, None]*255]).round().astype('u1')
    return dict(POSITION=G.acc(A['P'].astype('f4'), mm=True), NORMAL=G.acc(A['N'].astype('f4')), TEXCOORD_0=G.acc(A['UV'].astype('f4')), COLOR_0=G.acc((np.clip(np.hstack([A['C'], np.ones((len(A['C']), 1))]), 0, 1)*65535).astype('u2'), True), _MAT=G.acc(mt, True), JOINTS_0=G.acc(A['J'].astype('u1')), WEIGHTS_0=G.acc(A['W'].astype('u1'), True))
def contact(G, gr, c, mat, tex, top):
    j = G.j; nodes = j['nodes']
    lo = gr[0].mean(); al = np.clip((lo - gr)/max(lo, .01)*1.05, 0, 1); rg = np.zeros((128, 128, 4), 'u1'); d = np.hypot(*np.meshgrid(np.linspace(-1, 1, 128), np.linspace(-1, 1, 128))); rg[..., 3] = (al*np.clip((1 - d)*3, 0, 1)*255).astype('u1'); j.setdefault('textures', []).append(dict(source=G.image(webp(rg, 85)))); q = 1.3
    j['meshes'].append(dict(name='contact', primitives=[dict(attributes=dict(POSITION=G.acc(np.array([[c[0]-q, .003, c[2]-q], [c[0]+q, .003, c[2]-q], [c[0]+q, .003, c[2]+q], [c[0]-q, .003, c[2]+q]], 'f4'), mm=True), NORMAL=G.acc(np.tile(np.array([0, 1, 0], 'f4'), (4, 1))), TEXCOORD_0=G.acc(np.array([[0, 0], [1, 0], [1, 1], [0, 1]], 'f4'))), indices=G.acc(np.array([0, 2, 1, 0, 3, 2], 'u4'), target=34963), material=mat)])); nodes.append(dict(name='contact', mesh=len(j['meshes'])-1)); top.append(len(nodes)-1)
def convex(P, N, F):
    """모서리 0~1 (.5 평평, 1 볼록한 끝, 0 오목한 틈)"""
    _, inv = np.unique((P*4000).round().astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1; e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); d = P[e[:, 0]] - P[e[:, 1]]; L = np.linalg.norm(d, axis=1) + 1e-9; a = np.zeros(n); w = np.zeros(n)
    for k, s in ((0, 1), (1, -1)): v = (N[e[:, k]]*d).sum(1)/L*s; np.add.at(a, inv[e[:, k]], v); np.add.at(w, inv[e[:, k]], 1)
    return np.clip(.5 + (a/np.maximum(w, 1))[inv]*1.35, 0, 1)
def assemble(name, lv):
    body.Q.lv = lv; body.Q.q = (1., .34, .11)[lv]; fn = HR.ALL[name]; cfg = dict(fn.cfg, id=name); r = body.Rig(cfg)
    for k in 'RL': h = cfg['pose']['hand' + k]; ax = kit.unit(h['axis']); ref = np.array(h.get('wref', cfg.get('weapon_ref', (0, 0, 1))), float); ref = ref if abs(kit.unit(ref) @ ax) < .97 else np.array([1., 0, 0]); r.hm[k + '_w'] = kit.frame(h['pos'], kit.look(ax, ref))
    fn(r); H = [p for p in r.parts if p.tag == 'hair']; B = [p for p in r.parts if p.tag != 'hair']; A = pack(B, r.bones); K = pack(H, r.bones) if H else None
    if K: K['A'] = np.concatenate([p.A for p in H]); K['T'] = np.concatenate([p.T for p in H])
    return dict(A, r=r, hair=K, head=SK.head(r, lv), eyes=SK.eyes(r, lv), cfg=cfg)
u16 = lambda a: (np.clip(a, 0, 1)*65535).astype('u2')
def write(name):
    t0 = time.time(); L = [assemble(name, i) for i in ((0, 0, 0) if FAST else (0, 1, 2))] if not FAST else [assemble(name, 0)]*3; G = GLB(); j = G.j; A0 = L[0]; r = A0['r']; cfg = A0['cfg']; s = cfg['height']/1.86; names = A0['names']; assert all(x['names'] == names for x in L); t1 = time.time()
    base = name.replace('_ride', ''); cf = f'{OUT}/_{base}_{FACE}.npz'
    if os.path.exists(cf) and os.environ.get('REBAKE') != '1': z_ = np.load(cf); col, aux = z_['a'], z_['b']
    else: col, aux = SK.bake(base, cfg['paint'], FACE); os.makedirs(OUT, exist_ok=True); np.savez(cf, a=col, b=aux)
    aux = aux if FACE <= 1024 else np.asarray(kit_resize(aux, 1024)); j['textures'] = [dict(source=G.image(webp(col, 84))), dict(source=G.image(webp(aux, 84)))]; t2 = time.time()
    pb = lambda m, r_, **k: dict(metallicFactor=m, roughnessFactor=r_, **k); G.j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=pb(.3, .6)), dict(name='head', pbrMetallicRoughness=pb(0, .55, baseColorTexture=dict(index=0))), dict(name='eye', pbrMetallicRoughness=pb(0, .1)), dict(name='contact', alphaMode='BLEND', pbrMetallicRoughness=pb(0, 1, baseColorTexture=dict(index=2))), dict(name='hair', doubleSided=True, alphaMode='MASK', pbrMetallicRoughness=pb(0, .5))]; nodes = j['nodes']
    for b in names: p, par = r.bones[b]; q = r.bones[par][0] if par else np.zeros(3); nodes.append(dict(name=b, translation=[round(float(x), 5) for x in (p - q)]))
    for b in names:
        if r.bones[b][1]: nodes[names.index(r.bones[b][1])].setdefault('children', []).append(names.index(b))
    ibm = np.tile(np.eye(4, dtype='f4').T.ravel(), (len(names), 1)); ibm[:, 12:15] = -np.array([r.bones[b][0] for b in names]); j['skins'] = [dict(joints=list(range(len(names))), inverseBindMatrices=G.acc(ibm.astype('f4'), target=None), skeleton=0)]
    tris = []; top = [0]; gr = None; hb = r.bones['head'][0]; hi = names.index('head'); verts = []
    def mesh(nm, at, F, mat, child=None, **kw): j['meshes'].append(dict(name=nm, primitives=[dict(attributes=at, indices=G.acc(F.ravel().astype('u4'), target=34963), material=mat, **kw.pop('prim', {}))], **kw)); nodes.append(dict(name=nm.rstrip('012') + '_lod' + nm[-1], mesh=len(j['meshes']) - 1, **(dict(skin=0) if child is None else {}))); (top if child is None else nodes[child].setdefault('children', [])).append(len(nodes) - 1)
    for i, A in enumerate(L):
        a1, a2, g = ao(A, (16 if FAST else 80, 48, 32)[i], ground=i == 0) if not (FAST and i) else ca; ca = (a1, a2, g); gr = g if i == 0 else gr
        cv = convex(A['P'], A['N'], A['F']); at = attrs(G, A, a1); at['COLOR_0'] = G.acc(u16(np.hstack([A['C'], cv[:, None]])), True); mesh(f'body{i}', at, A['F'], 0)
        H = A['head']; c = np.stack([a2**.72, a2**1.02, a2**1.12, a2*0 + 1], 1); mesh(f'head{i}', dict(POSITION=G.acc((H['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(H['N'].astype('f4')), TEXCOORD_0=G.acc(H['UV'].astype('f4')), COLOR_0=G.acc(u16(c), True)), H['F'], 1, hi, prim=dict(targets=[dict(POSITION=G.acc(H['D'].astype('f4'), mm=True))]), extras=dict(targetNames=['blink']), weights=[0])
        E = A['eyes']; mesh(f'eyes{i}', dict(POSITION=G.acc((E['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(E['N'].astype('f4')), TEXCOORD_0=G.acc(E['UV'].astype('f4'))), E['F'], 2, hi)
        K = A['hair']; mesh(f'hair{i}', dict(POSITION=G.acc(K['P'].astype('f4'), mm=True), NORMAL=G.acc(K['N'].astype('f4')), TEXCOORD_0=G.acc(K['UV'].astype('f4')), COLOR_0=G.acc(u16(np.hstack([K['C'], K['A'][:, None]])), True), TANGENT=G.acc(np.hstack([(K['T']*127).round(), np.full((len(K['T']), 1), 127)]).astype('i1'), True), JOINTS_0=G.acc(K['J'].astype('u1')), WEIGHTS_0=G.acc(K['W'].astype('u1'), True)), K['F'], 4); tris.append([len(A['F']), len(H['F']), len(E['F']), len(K['F'])]); verts.append(sum(len(x['P']) for x in (A, H, E, K)))
    contact(G, gr, r.hip, 3, 2, top); pz = cfg['pose']; rnd = lambda v: [round(float(x), 4) for x in np.ravel(v)]; ec = FC.eye_c(r.face.P); eyeW = [kit.xf(r.HM, ec*[sd, 1, 1]) - hb for sd in (-1, 1)]
    ex = dict(id=name, v=2, iris=cfg['iris'], springs=r.springs, tris=[sum(t) for t in tris], parts=tris, verts=verts, head=rnd(r.headpos), eyes=[rnd(e) for e in eyeW], headR=rnd(r.Rh), lidRest=0, ground=[pz['footR'][0], pz['footR'][1], pz['footL'][0], pz['footL'][1]], patterns=kit.PAT, grips={k: dict(pos=rnd(pz['hand'+k]['pos']), axis=rnd(kit.unit(pz['hand'+k]['axis'])), ref=rnd(pz['hand'+k].get('wref', (0, 0, 1)))) for k in 'RL'}, hands={k: dict(grip=pz['hand'+k]['kind'] == 'grip', on=pz['hand'+k].get('on', 'weapon' if pz['hand'+k]['kind'] == 'grip' else None)) for k in 'RL'}, torso=rnd([r.bulk]), **(dict(flame=rnd(r.flame)) if hasattr(r, 'flame') else {}))
    nodes.append(dict(name='hero_' + name, children=top, scale=[round(s, 4)]*3, extras=ex)); j['scenes'][0]['nodes'] = [len(nodes)-1]; os.makedirs(OUT, exist_ok=True); G.save(f'{OUT}/{name}.glb'); print(name, 'tris', tris, 'bones', len(names), f'{os.path.getsize(f"{OUT}/{name}.glb")/1e6:.1f}MB', f'모형 {t1-t0:.0f}s 그림 {t2-t1:.0f}s 전체 {time.time()-t0:.0f}s', flush=True); return ex
def kit_resize(a, n): from PIL import Image; return Image.fromarray(a).resize((n, n), 1)
if __name__ == '__main__':
    ns = sys.argv[1].split(',') if len(sys.argv) > 1 else list(HR.ALL)
    if len(ns) == 1: write(ns[0])
    else:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(2) as x: list(x.map(write, ns))
