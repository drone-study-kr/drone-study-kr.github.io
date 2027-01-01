"""영웅을 LOD 3단으로 만들어 GLB 로 쓴다.  python3 build.py [id,...]  (그다음 node pack.mjs 로 압축)"""
import sys, os, io, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import kit, body, headgear as HG, heroes as HR, face as FC, sdf as SD
from glb import GLB
OUT = os.environ.get('HEROES_OUT', '/tmp/heroes-raw')

def head_mesh(r, lv):
    h = r.face; P = h.P; v, f = SD.mesh(h.f, (-9.6, -23.5, -11.6), (9.6, 12.6, 12.4), .115 if lv == 0 else .15)
    keep = r.headcut(v) & (v[:, 1] > -22.); f = f[keep[f].any(1)]
    n0, n1 = ((13000, 3000), (4000, 1000), (1100, 300))[lv]
    u, i = np.unique(f, return_inverse=True); vv = v[u]; ff = i.reshape(-1, 3)
    v2, f2 = SD.decimate(vv, ff, n0 + n1)
    for _ in range(2):     # 표면에 다시 붙인다
        d = h.f((v2[:, 0], v2[:, 1], v2[:, 2])); g = SD.grad(h.f, v2, .05); v2 = v2 - g*np.clip(d, -.15, .15)[:, None]
    nr = SD.grad(h.f, v2, .035); uv = HG.head_uv(v2); fn = np.cross(v2[f2[:, 1]] - v2[f2[:, 0]], v2[f2[:, 2]] - v2[f2[:, 0]]); 
    U = uv[f2, 0]; s = (U.max(1) - U.min(1)) > .5     # 뒤통수 이음매
    if s.any():
        q = f2[s]; lo = U[s] < .5; ids = np.unique(q[lo]); mp = np.full(len(v2), -1); mp[ids] = len(v2) + np.arange(len(ids)); q = np.where(lo, mp[q], q); f2[s] = q; v2 = np.vstack([v2, v2[ids]]); nr = np.vstack([nr, nr[ids]]); uv = np.vstack([uv, uv[ids] + [1, 0]])
    # 눈 깜빡임: 윗눈꺼풀을 눈알을 따라 내린다
    E = FC.eye_c(P); ax = np.abs(v2[:, 0]); a_, eu, ev, yu, yl = FC.aperture(P, ax, v2[:, 1]); yl2 = -P['eye_lo']*np.clip(1 - (eu/P['eye_w'])**2, 0, 1)*.9; R = np.linalg.norm(np.stack([ax - E[0], v2[:, 1] - E[1], v2[:, 2] - E[2]], 1), axis=1); k = np.clip(1 - (ev - yu + .02)/.95, 0, 1)*(ev > yu - .10)*(np.abs(eu) < P['eye_w']*1.0)*(v2[:, 2] > 5.8)*np.clip((P['eye_r'] + .75 - R)/.3, 0, 1); dy = (yl2 + .03 - yu)*k; nv = v2.copy(); nv[:, 1] += dy; zz = np.sqrt(np.maximum((np.maximum(R, P['eye_r'] + .08))**2 - (ax - E[0])**2 - (nv[:, 1] - E[1])**2, .1)) + E[2]; nv[:, 2] = np.where(k > .01, v2[:, 2]*(1-k) + zz*k, v2[:, 2])
    M = h.M; return dict(P=kit.xf(M, v2), N=kit.unit(nr @ M[:3, :3].T), UV=uv, F=f2, D=(nv - v2) @ M[:3, :3].T)
def eyes_mesh(r, lv):
    P = r.face.P; E = FC.eye_c(P); R = P['eye_r']; o = []; n = (22, 14, 8)[lv]; el = np.linspace(0, np.radians(78), n//2 + 1); az = np.linspace(0, 2*np.pi, n*2, endpoint=False); V, N, U, F = [], [], [], []
    for sd in (-1, 1):
        d = np.stack([np.sin(el)[:, None]*np.cos(az), np.sin(el)[:, None]*np.sin(az), np.broadcast_to(np.cos(el)[:, None], (len(el), len(az)))], 2); cor = .07*np.exp(-(el/.36)**4)[:, None, None]; G = E*[sd, 1, 1] + d*(R + cor); uv = .5 + .5*(el/np.radians(78))[:, None, None]*np.stack(np.broadcast_arrays(np.cos(az)[None], np.sin(az)[None]), 2)*np.ones((len(el), 1, 1)); b = sum(len(x) for x in V); m = len(az)
        V.append(G.reshape(-1, 3)); N.append(d.reshape(-1, 3)); U.append(uv.reshape(-1, 2))
        for i in range(len(el)-1):
            for j in range(m): a, c = i*m + j, i*m + (j+1) % m; F += [[b+a, b+a+m, b+c], [b+c, b+a+m, b+c+m]]
    M = r.face.M; V = np.vstack(V); return dict(P=kit.xf(M, V), N=kit.unit(np.vstack(N) @ M[:3, :3].T), UV=np.vstack(U), F=np.array(F))

def pack(ps, bones):
    n0 = np.cumsum([0] + [len(p.P) for p in ps]); P = np.vstack([p.P for p in ps]); N = np.vstack([p.N for p in ps]); UV = np.vstack([p.UV for p in ps]); C = np.vstack([p.C for p in ps]); F = np.vstack([p.F + o for p, o in zip(ps, n0)])
    mt = np.vstack([np.tile([p.mat.m*255, p.mat.r*255, kit.PAT[p.mat.pat]*16 + round(p.mat.s*15)], (len(p.P), 1)) for p in ps]); names = list(bones); ix = {b: i for i, b in enumerate(names)}; Wm = np.zeros((len(P), len(names)), 'f4')
    for p, o in zip(ps, n0):
        sk = p.skin if isinstance(p.skin, dict) else {p.skin: 1.}
        for b, w in sk.items(): Wm[o:o + len(p.P), ix[b]] += w
    J = np.argsort(-Wm, 1)[:, :4]; Wv = np.take_along_axis(Wm, J, 1); Wv /= Wv.sum(1, keepdims=True) + 1e-9; w8 = np.floor(Wv*255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    return dict(P=P, N=N, UV=UV, C=C, F=F, mt=mt, J=J, W=w8, names=names)
def assemble(name, lv):
    body.Q.lv = lv; body.Q.q = (1., .34, .11)[lv]; fn = HR.ALL[name]; cfg = dict(fn.cfg, id=name); r = body.Rig(cfg)
    for k in 'RL':
        h = cfg['pose']['hand' + k]      # 무기 틀: 자루 축은 손과 같고, 날의 면은 ref 쪽을 본다
        ax = kit.unit(h['axis']); ref = np.array(h.get('wref', cfg.get('weapon_ref', (0, 0, 1))), float); ref = ref if abs(kit.unit(ref) @ ax) < .97 else np.array([1., 0, 0]); r.hm[k + '_w'] = kit.frame(h['pos'], kit.look(ax, ref))
    fn(r); A = pack(r.parts, r.bones)
    hd, ey = head_mesh(r, lv), eyes_mesh(r, lv); return dict(A, r=r, head=hd, eyes=ey, cfg=cfg)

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
def write(name):
    t0 = time.time(); L = [assemble(name, i) for i in range(3)]; G = GLB(); j = G.j; A0 = L[0]; r = A0['r']; cfg = A0['cfg']; s = cfg['height']/1.86; names = A0['names']; assert all(x['names'] == names for x in L)
    rgb, hgt = HG.bake_face(name, cfg['paint'], int(os.environ.get('FACE', 1024))); j['textures'] = [dict(source=G.image(webp(rgb, 88))), dict(source=G.image(webp(hgt, 80)))]
    G.j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=.3, roughnessFactor=.6)), dict(name='head', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.55, baseColorTexture=dict(index=0)), extras=dict(height=1)), dict(name='eye', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.1)), dict(name='contact', alphaMode='BLEND', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1, baseColorTexture=dict(index=2)))]
    nodes = j['nodes']; 
    for b in names: p, par = r.bones[b]; q = r.bones[par][0] if par else np.zeros(3); nodes.append(dict(name=b, translation=[round(float(x), 5) for x in (p - q)]))
    for b in names:
        par = r.bones[b][1]
        if par: nodes[names.index(par)].setdefault('children', []).append(names.index(b))
    ibm = np.tile(np.eye(4, dtype='f4').T.ravel(), (len(names), 1)); ibm[:, 12:15] = -np.array([r.bones[b][0] for b in names]); j['skins'] = [dict(joints=list(range(len(names))), inverseBindMatrices=G.acc(ibm.astype('f4'), target=None), skeleton=0)]
    tris = []; top = [0]; gr = None; hb = r.bones['head'][0]; hi = names.index('head')
    for i, A in enumerate(L):
        a1, a2, g = ao(A, 72 if i == 0 else 48, ground=i == 0); gr = g if i == 0 else gr; at = attrs(G, A, a1)
        j['meshes'].append(dict(name=f'body{i}', primitives=[dict(attributes=at, indices=G.acc(A['F'].ravel().astype('u4'), target=34963), material=0)])); nodes.append(dict(name=f'body_lod{i}', mesh=len(j['meshes'])-1, skin=0)); top.append(len(nodes)-1)
        H = A['head']; c = np.clip(np.stack([a2**.75, a2**1.05, a2**1.15, a2*0+1], 1), 0, 1); j['meshes'].append(dict(name=f'head{i}', extras=dict(targetNames=['blink']), weights=[0], primitives=[dict(attributes=dict(POSITION=G.acc((H['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(H['N'].astype('f4')), TEXCOORD_0=G.acc(H['UV'].astype('f4')), COLOR_0=G.acc((c*65535).astype('u2'), True)), targets=[dict(POSITION=G.acc(H['D'].astype('f4'), mm=True))], indices=G.acc(H['F'].ravel().astype('u4'), target=34963), material=1)])); nodes.append(dict(name=f'head_lod{i}', mesh=len(j['meshes'])-1)); nodes[hi].setdefault('children', []).append(len(nodes)-1)
        E = A['eyes']; j['meshes'].append(dict(name=f'eyes{i}', primitives=[dict(attributes=dict(POSITION=G.acc((E['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(E['N'].astype('f4')), TEXCOORD_0=G.acc(E['UV'].astype('f4'))), indices=G.acc(E['F'].ravel().astype('u4'), target=34963), material=2)])); nodes.append(dict(name=f'eyes_lod{i}', mesh=len(j['meshes'])-1)); nodes[hi]['children'].append(len(nodes)-1)
        tris.append(len(A['F']) + len(H['F']) + len(E['F']))
    contact(G, gr, r.hip, 3, 2, top)
    pz = cfg['pose']; rnd = lambda v: [round(float(x), 4) for x in np.ravel(v)]
    ex = dict(id=name, iris=cfg['iris'], springs=r.springs, tris=tris, verts=[len(A['P']) + len(A['head']['P']) + len(A['eyes']['P']) for A in L], head=rnd(r.headpos), eye=rnd(FC.eye_c(r.face.P)*kit.np.linalg.norm(r.HM[:3, 0])), flame=rnd(r.flame) if hasattr(r, 'flame') else None, ground=[pz['footR'][0], pz['footR'][1], pz['footL'][0], pz['footL'][1]], patterns=kit.PAT, grips={k: dict(pos=rnd(pz['hand'+k]['pos']), axis=rnd(kit.unit(pz['hand'+k]['axis'])), ref=rnd(pz['hand'+k].get('wref', (0, 0, 1)))) for k in 'RL'}, hands={k: dict(grip=pz['hand'+k]['kind'] == 'grip', on=pz['hand'+k].get('on', 'weapon' if pz['hand'+k]['kind'] == 'grip' else None)) for k in 'RL'})
    nodes.append(dict(name='hero_' + name, children=top, scale=[round(s, 4)]*3, extras=ex)); j['scenes'][0]['nodes'] = [len(nodes)-1]; os.makedirs(OUT, exist_ok=True); G.save(f'{OUT}/{name}.glb'); print(name, 'tris', tris, 'verts', ex['verts'], 'bones', len(names), f'{os.path.getsize(f"{OUT}/{name}.glb")/1e6:.1f}MB', f'{time.time()-t0:.0f}s', flush=True); return ex
if __name__ == '__main__':
    ns = sys.argv[1].split(',') if len(sys.argv) > 1 else list(HR.ALL)
    if len(ns) == 1: write(ns[0])
    else:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(2) as x: list(x.map(write, ns))
