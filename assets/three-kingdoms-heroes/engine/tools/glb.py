"""GLB(바이너리 glTF) 쓰기. 정점 속성은 numpy 배열을 그대로 받는다."""
import json, struct, numpy as np
CT = {np.dtype('float32'): 5126, np.dtype('uint8'): 5121, np.dtype('int8'): 5120, np.dtype('uint16'): 5123, np.dtype('uint32'): 5125}
TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
class GLB:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='three-kingdoms-heroes'), buffers=[], bufferViews=[], accessors=[], meshes=[], nodes=[], scenes=[dict(nodes=[])], scene=0, materials=[])
    def view(s, raw, target=None, stride=None):
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(raw)); s.b += raw
        if target: v['target'] = target
        if stride: v['byteStride'] = stride
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, norm=False, target=34962, mm=False):
        a = np.ascontiguousarray(a); n = 1 if a.ndim == 1 else a.shape[1]
        c = dict(bufferView=s.view(a.tobytes(), target), componentType=CT[a.dtype], count=len(a), type=TY[n])
        if norm: c['normalized'] = True
        if mm: c['min'] = a.min(0).tolist() if n > 1 else [float(a.min())]; c['max'] = a.max(0).tolist() if n > 1 else [float(a.max())]
        s.j['accessors'].append(c); return len(s.j['accessors']) - 1
    def image(s, raw, mime='image/webp'):
        s.j.setdefault('images', []).append(dict(bufferView=s.view(raw), mimeType=mime)); return len(s.j['images']) - 1
    def save(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        j = json.dumps({k: v for k, v in s.j.items() if v != []}, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s.b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))
CT[np.dtype('int16')] = 5122
