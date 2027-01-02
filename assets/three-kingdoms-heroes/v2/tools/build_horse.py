"""개선판 말 3필: 마구(uber), 몸 털(coat), 갈기와 꼬리(hair)를 나눠 쓴다.  python3 build_horse.py [id,...]"""
import sys, os, time, numpy as np
import v1, kit, headgear, heroes
import build as B2, horse as H
import glb; from glb import GLB
glb.CT[np.dtype('int16')] = 5122
B = B2._o; u16 = B2.u16; i8 = lambda a: (np.clip(a, -1, 1)*127).round().astype('i1')
def write(name):
    t0 = time.time(); G = GLB(); j = G.j; nodes = j['nodes']; pb = lambda r, **k: dict(metallicFactor=0, roughnessFactor=r, **k); j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=pb(.6)), dict(name='contact', alphaMode='BLEND', pbrMetallicRoughness=pb(1, baseColorTexture=dict(index=0))), dict(name='coat', pbrMetallicRoughness=pb(.6)), dict(name='hair', doubleSided=True, alphaMode='MASK', pbrMetallicRoughness=pb(.5))]; top = [0]; tris = []
    for lv in range(3):
        ps, bones, springs = H.make(name, H.HORSES[name], lv); ct = [p for p in ps if p.tag == 'coat']; hr = [p for p in ps if p.tag == 'hair']; tk = [p for p in ps if p.tag not in ('coat', 'hair')]; A = B.pack(ct + tk, bones); K = B.pack(hr, bones); A['r'] = H.Rider0; A['head'] = dict(P=np.zeros((3, 3)), N=np.tile([0, 1., 0], (3, 1)), F=np.array([[0, 1, 2]])); names = A['names']
        if lv == 0:
            for b in names: p, par = bones[b]; q = bones[par][0] if par else np.zeros(3); nodes.append(dict(name=b, translation=[round(float(x), 5) for x in (p - q)]))
            for b in names:
                if bones[b][1]: nodes[names.index(bones[b][1])].setdefault('children', []).append(names.index(b))
            ibm = np.tile(np.eye(4, dtype='f4').T.ravel(), (len(names), 1)); ibm[:, 12:15] = -np.array([bones[b][0] for b in names]); j['skins'] = [dict(joints=list(range(len(names))), inverseBindMatrices=G.acc(ibm.astype('f4'), target=None), skeleton=0)]
        a1, _, g = B.ao(A, 64 if lv == 0 else 40, .7, ground=lv == 0); gr = g if lv == 0 else gr; n = len(ct[0].P); m = len(ct[0].F); cv = B2.convex(A['P'], A['N'], A['F'])
        def mesh(nm, at, F, mat): j['meshes'].append(dict(name=f'{nm}{lv}', primitives=[dict(attributes=at, indices=G.acc(F.ravel().astype('u4'), target=34963), material=mat)])); nodes.append(dict(name=f'{nm}_lod{lv}', mesh=len(j['meshes']) - 1, skin=0)); top.append(len(nodes) - 1)
        T = {k: (A[k][n:] if k != 'F' else A['F'][m:] - n) for k in ('P', 'N', 'UV', 'C', 'mt', 'J', 'W', 'F')}; at = B.attrs(G, T, a1[n:]); at['COLOR_0'] = G.acc(u16(np.hstack([T['C'], cv[n:, None]])), True); mesh('body', at, T['F'], 0)
        mesh('coat', dict(POSITION=G.acc(A['P'][:n].astype('f4'), mm=True), NORMAL=G.acc(A['N'][:n].astype('f4')), TANGENT=G.acc(np.hstack([i8(ct[0].T), np.full((n, 1), 127, 'i1')]), True), TEXCOORD_0=G.acc(ct[0].UV.astype('f4')), COLOR_0=G.acc(u16(np.hstack([A['C'][:n], a1[:n, None]])), True), _RST=G.acc(np.hstack([(A['P'][:n]/2.5*32767).round().astype('i2'), np.zeros((n, 1), 'i2')]), True), JOINTS_0=G.acc(A['J'][:n].astype('u1')), WEIGHTS_0=G.acc(A['W'][:n].astype('u1'), True)), A['F'][:m], 2)
        KA = np.concatenate([p.A for p in hr]); KT = np.concatenate([p.T for p in hr]); mesh('hair', dict(POSITION=G.acc(K['P'].astype('f4'), mm=True), NORMAL=G.acc(K['N'].astype('f4')), TANGENT=G.acc(np.hstack([i8(KT), np.full((len(KT), 1), 127, 'i1')]), True), TEXCOORD_0=G.acc(K['UV'].astype('f4')), COLOR_0=G.acc(u16(np.hstack([K['C'], KA[:, None]])), True), JOINTS_0=G.acc(K['J'].astype('u1')), WEIGHTS_0=G.acc(K['W'].astype('u1'), True)), K['F'], 3); tris.append([len(T['F']), m, len(K['F'])])
    B.contact(G, gr, H.Rider0.hip, 1, 0, top); nodes.append(dict(name='horse_' + name, children=top, extras=dict(id=name, horse=1, v=2, springs=springs, tris=[sum(t) for t in tris], parts=tris, patterns=kit.PAT))); j['scenes'][0]['nodes'] = [len(nodes)-1]; os.makedirs(B2.OUT, exist_ok=True); G.save(f'{B2.OUT}/{name}.glb'); print(name, tris, len(names), f'{os.path.getsize(f"{B2.OUT}/{name}.glb")/1e6:.1f}MB {time.time()-t0:.0f}s', flush=True)
if __name__ == '__main__':
    for n in (sys.argv[1].split(',') if len(sys.argv) > 1 else H.HORSES): write(n)
