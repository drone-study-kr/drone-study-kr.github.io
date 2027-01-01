"""얼굴만 빨리 만들어 보는 시험대.  python3 lab.py lvbu,guanyu /tmp/lab"""
import sys, os, numpy as np, io, time
import v1, skin as SK, face as FC, headgear_v1_fn, kit
from glb import GLB
from PIL import Image
PAINT = __import__('paints').PAINT
class H: pass
def webp(a, q=90): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=4); return b.getvalue()
def write(name, out):
    t = time.time(); r = H(); r.face = H(); r.face.P = FC.params(name); r.face.f = FC.face_sdf(r.face.P); r.face.M = kit.frame([0, 0, 0], None, .0118); r.headcut = lambda v: v[:, 1] < 99; h = SK.head(r, 0); e = SK.eyes(r, 0); a, b = SK.bake(name, PAINT[name]['paint'], 1024); G = GLB(); j = G.j; j['textures'] = [dict(source=G.image(webp(a))), dict(source=G.image(webp(b)))]; j['materials'] = [dict(name='head', pbrMetallicRoughness=dict(metallicFactor=0, baseColorTexture=dict(index=0)), emissiveTexture=dict(index=1)), dict(name='eye')]
    for nm, m, k in (('head', h, 0), ('eyes', e, 1)): at = dict(POSITION=G.acc(m['P'].astype('f4'), mm=True), NORMAL=G.acc(m['N'].astype('f4')), TEXCOORD_0=G.acc(m['UV'].astype('f4'))); j['meshes'].append(dict(name=nm, primitives=[dict(attributes=at, indices=G.acc(m['F'].ravel().astype('u4'), target=34963), material=k)])); j['nodes'].append(dict(name=nm, mesh=k))
    j['scenes'][0]['nodes'] = [0, 1]; G.save(f'{out}/{name}.glb'); print(name, len(h['F']), f'{time.time()-t:.0f}s', flush=True)
if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as x: list(x.map(write, sys.argv[1].split(','), [out]*9))
