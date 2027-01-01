"""말 4필을 GLB 로 쓴다. python3 build_horse.py [id,...]"""
import sys, os, time, numpy as np
import build as B, horse as H, kit
from glb import GLB
def write(name):
    t0 = time.time(); G = GLB(); j = G.j; nodes = j['nodes']; j['materials'] = [dict(name='uber', doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.6)), dict(name='contact', alphaMode='BLEND', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1, baseColorTexture=dict(index=0)))]; top = [0]; tris = []
    for lv in range(3):
        ps, bones, springs = H.make(name, H.HORSES[name], lv); A = B.pack(ps, bones); A['r'] = H.Rider0; A['head'] = dict(P=np.zeros((3, 3)), N=np.tile([0, 1., 0], (3, 1)), F=np.array([[0, 1, 2]])); names = A['names']
        if lv == 0:
            for b in names: p, par = bones[b]; q = bones[par][0] if par else np.zeros(3); nodes.append(dict(name=b, translation=[round(float(x), 5) for x in (p - q)]))
            for b in names:
                if bones[b][1]: nodes[names.index(bones[b][1])].setdefault('children', []).append(names.index(b))
            ibm = np.tile(np.eye(4, dtype='f4').T.ravel(), (len(names), 1)); ibm[:, 12:15] = -np.array([bones[b][0] for b in names]); j['skins'] = [dict(joints=list(range(len(names))), inverseBindMatrices=G.acc(ibm.astype('f4'), target=None), skeleton=0)]
        a1, _, g = B.ao(A, 64 if lv == 0 else 40, .7, ground=lv == 0); gr = g if lv == 0 else gr; at = B.attrs(G, A, a1); j['meshes'].append(dict(name=f'body{lv}', primitives=[dict(attributes=at, indices=G.acc(A['F'].ravel().astype('u4'), target=34963), material=0)])); nodes.append(dict(name=f'body_lod{lv}', mesh=len(j['meshes'])-1, skin=0)); top.append(len(nodes)-1); tris.append(len(A['F']))
    B.contact(G, gr, H.Rider0.hip, 1, 0, top); nodes.append(dict(name='horse_' + name, children=top, extras=dict(id=name, horse=1, springs=springs, tris=tris, patterns=kit.PAT))); j['scenes'][0]['nodes'] = [len(nodes)-1]; os.makedirs(B.OUT, exist_ok=True); G.save(f'{B.OUT}/{name}.glb'); print(name, tris, len(names), f'{time.time()-t0:.0f}s', flush=True)
if __name__ == '__main__':
    for n in (sys.argv[1].split(',') if len(sys.argv) > 1 else H.HORSES): write(n)
