"""개선판 인물을 GLB 로 쓴다.  python3 build.py 이름[,이름]   환경값: HEROES_OUT 내보낼 곳, FAST=1 가까운 단계만, FACE 얼굴 그림 크기"""
import sys, os, io, json, time, numpy as np
import v1
import face as FC, kit, body, headgear as HG, heroes as HR, skin as SK, sdf as SD
_o = v1.load('build')
from glb import GLB
OUT = os.environ.get('HEROES_OUT', '/tmp/heroes-v2'); FAST = os.environ.get('FAST') == '1'; FACE = int(os.environ.get('FACE', 1536)); webp = _o.webp
def convex(P, N, F):
    """모서리 0~1 (.5 평평, 1 볼록한 끝, 0 오목한 틈)"""
    _, inv = np.unique((P*4000).round().astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1; e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); d = P[e[:, 0]] - P[e[:, 1]]; L = np.linalg.norm(d, axis=1) + 1e-9; a = np.zeros(n); w = np.zeros(n)
    for k, s in ((0, 1), (1, -1)): v = (N[e[:, k]]*d).sum(1)/L*s; np.add.at(a, inv[e[:, k]], v); np.add.at(w, inv[e[:, k]], 1)
    return np.clip(.5 + (a/np.maximum(w, 1))[inv]*1.35, 0, 1)
def assemble(name, lv):
    body.Q.lv = lv; body.Q.q = (1., .34, .11)[lv]; fn = HR.ALL[name]; cfg = dict(fn.cfg, id=name); r = body.Rig(cfg)
    for k in 'RL': h = cfg['pose']['hand' + k]; ax = kit.unit(h['axis']); ref = np.array(h.get('wref', cfg.get('weapon_ref', (0, 0, 1))), float); ref = ref if abs(kit.unit(ref) @ ax) < .97 else np.array([1., 0, 0]); r.hm[k + '_w'] = kit.frame(h['pos'], kit.look(ax, ref))
    fn(r); H = [p for p in r.parts if p.tag == 'hair']; B = [p for p in r.parts if p.tag != 'hair']; A = _o.pack(B, r.bones); K = _o.pack(H, r.bones) if H else None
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
        a1, a2, g = _o.ao(A, (16 if FAST else 80, 48, 32)[i], ground=i == 0) if not (FAST and i) else ca; ca = (a1, a2, g); gr = g if i == 0 else gr
        cv = convex(A['P'], A['N'], A['F']); at = _o.attrs(G, A, a1); at['COLOR_0'] = G.acc(u16(np.hstack([A['C'], cv[:, None]])), True); mesh(f'body{i}', at, A['F'], 0)
        H = A['head']; c = np.stack([a2**.72, a2**1.02, a2**1.12, a2*0 + 1], 1); mesh(f'head{i}', dict(POSITION=G.acc((H['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(H['N'].astype('f4')), TEXCOORD_0=G.acc(H['UV'].astype('f4')), COLOR_0=G.acc(u16(c), True)), H['F'], 1, hi, prim=dict(targets=[dict(POSITION=G.acc(H['D'].astype('f4'), mm=True))]), extras=dict(targetNames=['blink']), weights=[0])
        E = A['eyes']; mesh(f'eyes{i}', dict(POSITION=G.acc((E['P']-hb).astype('f4'), mm=True), NORMAL=G.acc(E['N'].astype('f4')), TEXCOORD_0=G.acc(E['UV'].astype('f4'))), E['F'], 2, hi)
        K = A['hair']; mesh(f'hair{i}', dict(POSITION=G.acc(K['P'].astype('f4'), mm=True), NORMAL=G.acc(K['N'].astype('f4')), TEXCOORD_0=G.acc(K['UV'].astype('f4')), COLOR_0=G.acc(u16(np.hstack([K['C'], K['A'][:, None]])), True), TANGENT=G.acc(np.hstack([(K['T']*127).round(), np.full((len(K['T']), 1), 127)]).astype('i1'), True), JOINTS_0=G.acc(K['J'].astype('u1')), WEIGHTS_0=G.acc(K['W'].astype('u1'), True)), K['F'], 4); tris.append([len(A['F']), len(H['F']), len(E['F']), len(K['F'])]); verts.append(sum(len(x['P']) for x in (A, H, E, K)))
    _o.contact(G, gr, r.hip, 3, 2, top); pz = cfg['pose']; rnd = lambda v: [round(float(x), 4) for x in np.ravel(v)]; ec = FC.eye_c(r.face.P); eyeW = [kit.xf(r.HM, ec*[sd, 1, 1]) - hb for sd in (-1, 1)]
    ex = dict(id=name, v=2, iris=cfg['iris'], springs=r.springs, tris=[sum(t) for t in tris], parts=tris, verts=verts, head=rnd(r.headpos), eyes=[rnd(e) for e in eyeW], headR=rnd(r.Rh), lidRest=0, ground=[pz['footR'][0], pz['footR'][1], pz['footL'][0], pz['footL'][1]], patterns=kit.PAT, grips={k: dict(pos=rnd(pz['hand'+k]['pos']), axis=rnd(kit.unit(pz['hand'+k]['axis'])), ref=rnd(pz['hand'+k].get('wref', (0, 0, 1)))) for k in 'RL'}, hands={k: dict(grip=pz['hand'+k]['kind'] == 'grip', on=pz['hand'+k].get('on', 'weapon' if pz['hand'+k]['kind'] == 'grip' else None)) for k in 'RL'}, torso=rnd([r.bulk]))
    nodes.append(dict(name='hero_' + name, children=top, scale=[round(s, 4)]*3, extras=ex)); j['scenes'][0]['nodes'] = [len(nodes)-1]; os.makedirs(OUT, exist_ok=True); G.save(f'{OUT}/{name}.glb'); print(name, 'tris', tris, 'bones', len(names), f'{os.path.getsize(f"{OUT}/{name}.glb")/1e6:.1f}MB', f'모형 {t1-t0:.0f}s 그림 {t2-t1:.0f}s 전체 {time.time()-t0:.0f}s', flush=True); return ex
def kit_resize(a, n): from PIL import Image; return Image.fromarray(a).resize((n, n), 1)
if __name__ == '__main__':
    ns = sys.argv[1].split(',') if len(sys.argv) > 1 else list(HR.ALL)
    if len(ns) == 1: write(ns[0])
    else:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(2) as x: list(x.map(write, ns))
