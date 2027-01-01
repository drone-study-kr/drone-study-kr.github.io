"""상징 오브젝트 굽기 (로마 제국 · 대항해시대). 한 번만 돌리면 되고, 평소 생성에는 필요 없다.

  python3.13 -m venv .venv && .venv/bin/pip install bpy
  .venv/bin/python bake/bake_3d.py galleon   3000 96      → objects/galleon.png   (투명 배경)
  .venv/bin/python bake/bake_3d.py colosseum 3000 96      → objects/colosseum.png

갤리온은 저장소의 기존 모형 assets/usan-world/packs/ocean/galleon-fair.bin 을 읽기만 한다.
콜로세움은 여기서 만든다: 아치 80칸 × 3층 + 위층 벽, 바깥벽은 지금처럼 일부만 남은 모습(모식 재현).
"""
import math, os, struct, sys
import bpy, numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(HERE, '..', 'objects')


def reset(res, spp):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = spp
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.transparent_max_bounces = 96
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = res
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    return s, bg


def material(name, color=None, rough=.7, metal=0., attr=None, emit=None, trans=0., bump=0., scale=40.):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n.get('Principled BSDF'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    src = None
    if attr:
        a = n.new('ShaderNodeVertexColor'); a.layer_name = attr; src = a.outputs['Color']
    elif color:
        r = n.new('ShaderNodeRGB'); r.outputs[0].default_value = (*color, 1); src = r.outputs[0]
    if bump:                                    # 얼룩과 잔 요철
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 9
        co = n.new('ShaderNodeTexCoord'); l.new(co.outputs['Object'], t.inputs['Vector'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01
        l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
        t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = scale * .13; t2.inputs['Detail'].default_value = 7
        l.new(co.outputs['Object'], t2.inputs['Vector'])
        hsv = n.new('ShaderNodeHueSaturation'); rg = n.new('ShaderNodeMapRange')
        rg.inputs['From Min'].default_value = .3; rg.inputs['From Max'].default_value = .7
        rg.inputs['To Min'].default_value = .55; rg.inputs['To Max'].default_value = 1.15
        l.new(t2.outputs[0], rg.inputs['Value']); l.new(rg.outputs[0], hsv.inputs['Value']); l.new(src, hsv.inputs['Color']); src = hsv.outputs[0]
    l.new(src, b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1); b.inputs['Emission Strength'].default_value = emit[1]
    if trans:                                   # 돛: 뒤에서 온 빛이 비친다
        tr = n.new('ShaderNodeBsdfTranslucent'); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans
        l.new(src, tr.inputs['Color']); l.new(b.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2])
        l.new(mx.outputs[0], n.get('Material Output').inputs['Surface'])
    return m


def area(loc, to, size, power, color):
    d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.energy = power; d.color = color
    o = bpy.data.objects.new('a', d); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o); return o


def camera(loc, to, lens, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_x, c.shift_y = shift; c.clip_start = .01
    o = bpy.data.objects.new('c', c); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o


def mesh(name, v, f, mat, smooth=False):
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], f); m.update()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    for x in (mat if isinstance(mat, list) else [mat]): m.materials.append(x)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o


def fade(mat, r0, r1, sx=1., sy=1.):
    """가운데에서 멀어질수록 투명해지는 바닥"""
    n, l = mat.node_tree.nodes, mat.node_tree.links
    g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / sx, 1 / sy, 0)
    ln = n.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'
    r.inputs['From Min'].default_value = r0; r.inputs['From Max'].default_value = r1
    t = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); o = n.get('Material Output')
    old = o.inputs['Surface'].links[0].from_socket
    l.new(g.outputs['Position'], mp.inputs['Vector']); l.new(mp.outputs[0], ln.inputs[0]); l.new(ln.outputs['Value'], r.inputs['Value'])
    l.new(r.outputs[0], mx.inputs[0]); l.new(old, mx.inputs[1]); l.new(t.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs['Surface'])


def waterline(mat, z):
    """물에 잠긴 부분은 그리지 않는다(투명한 물 아래로 비치지 않게)"""
    n, l = mat.node_tree.nodes, mat.node_tree.links; g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); c = n.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = z
    t = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); o = n.get('Material Output'); old = o.inputs['Surface'].links[0].from_socket
    l.new(g.outputs['Position'], x.inputs[0]); l.new(x.outputs[2], c.inputs[0]); l.new(c.outputs[0], mx.inputs[0]); l.new(old, mx.inputs[1]); l.new(t.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs['Surface'])


def galleon(res, spp):
    s, bg = reset(res, spp)
    bg.inputs[0].default_value = (.10, .16, .30, 1); bg.inputs[1].default_value = .55
    b = open(os.path.join(ROOT, 'assets/usan-world/packs/ocean/galleon-fair.bin'), 'rb').read()
    nv, ni = struct.unpack('<II', b[4:12])
    V = np.frombuffer(b, dtype=np.dtype([('p', '<i2', 3), ('w', '<i2'), ('n', 'i1', 3), ('m', 'i1'), ('c', 'u1', 3), ('ao', 'u1')]), count=nv, offset=16)
    I = np.frombuffer(b, dtype='<u2', count=ni, offset=16 + nv * 16).reshape(-1, 3)
    P = V['p'] / 32000. * 10; P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)          # y 위 → z 위, 뱃머리 +y
    N = V['n'] / 127.; N = np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1); M = V['m'] // 4
    C = (V['c'] / 255.) ** 2.2; hull = np.isin(M, (0, 10, 12, 18)); C[hull] = C[hull] * .9 + np.array([.022, .012, .006])      # 새까만 선체에 타르 칠한 나무색을 더한다
    mats = {0: material('wood', attr='c', rough=.55, bump=.5, scale=30), 1: material('sail', attr='c', rough=.9, trans=.45, bump=.25, scale=14),
            3: material('lamp', (1, .5, .15), emit=((1, .48, .14), 14)), 5: material('flag', (.45, .03, .03), rough=.8, trans=.3),
            8: material('gilt', (.95, .58, .17), rough=.28, metal=1), 9: material('rope', attr='c', rough=.9), 10: material('deck', attr='c', rough=.7, bump=.3),
            11: material('iron', (.060, .036, .022), rough=.5, bump=.5, scale=18), 12: material('paint', attr='c', rough=.5),
            14: material('glass', (1, .6, .25), emit=((1, .50, .16), 7)), 18: material('spar', attr='c', rough=.6, bump=.3)}
    for m in mats.values(): waterline(m, -.10)
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); tri = np.where(((fn * N[I].sum(1)).sum(1) < 0)[:, None], I[:, ::-1], I)      # 법선과 반대로 감긴 면을 바로 감는다
    order = sorted(mats)
    o = mesh('ship', P.tolist(), tri.tolist(), [mats[k] for k in order], True); me = o.data
    me.polygons.foreach_set('material_index', [order.index(int(k)) for k in M[tri[:, 0]]])
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(nv)].ravel())
    me.normals_split_custom_set_from_vertices([tuple(x) for x in N / np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True))])
    o.rotation_euler = (math.radians(3.0), math.radians(-4.0), 0); o.location = (0, 0, -.30)
    # 바다: 결정적 파도의 합
    n = 420; L = 20.; xs = np.linspace(-L / 2, L / 2, n); X, Y = np.meshgrid(xs, xs); Z = np.zeros_like(X); rg = np.random.default_rng(20270101)
    for k in range(70):
        lam = 7 * (.045 ** (k / 70)); an = math.radians(205) + rg.normal(0, .55); ph = rg.uniform(0, 6.28); w = 2 * math.pi / lam
        q = np.sin(w * (X * math.cos(an) + Y * math.sin(an)) + ph); Z += (lam * .0125 * (1 - np.abs(q)) * 1.35 - lam * .006) * .62
    Z += .30 * np.exp(-((np.abs(X) - .75 - .22 * np.clip(6 - Y, 0, 99)) / .34) ** 2) * (Y < 6.2) * np.exp(-np.clip(5.5 - Y, 0, 99) * .16)   # 뱃머리 물결
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]
    sea = material('sea', (.006, .020, .045), rough=.10); fade(sea, .62, 1.0, 5.6, 8.6)
    mesh('sea', np.stack([X, Y, Z], -1).reshape(-1, 3).tolist(), f, sea, True)
    area((-9, 10, 13), (0, 0, 4), 5, 3600, (1., .74, .44))         # 주광: 왼쪽 앞, 따뜻한 빛
    area((11, -9, 11), (0, 0, 5), 7, 2600, (.45, .64, 1.))         # 뒤쪽 윤곽광: 푸른 빛
    area((-15, 8, 2.5), (0, 0, 1.5), 8, 1500, (.80, .84, 1.))      # 선체를 드러내는 낮은 보조광
    camera((-11.2, 15.8, 2.3), (-.12, .50, 3.70), 55)


def colosseum(res, spp):
    s, bg = reset(res, spp)
    bg.inputs[0].default_value = (.30, .20, .22, 1); bg.inputs[1].default_value = .30
    A, B, N = 9.4, 7.8, 80; V, F, MI = [], [], []
    def quad(a, b, c, d, m=0):
        k = len(V); V.extend([a, b, c, d]); F.append((k, k + 1, k + 2, k + 3)); MI.append(m)
    def pt(t, off, z):                          # 타원 벽 위의 점. off = 바깥쪽 법선으로 나간 거리
        th = t / N * 2 * math.pi; x, y = A * math.cos(th), B * math.sin(th); nx, ny = x / A / A, y / B / B; l = math.hypot(nx, ny)
        return (x + nx / l * off, y + ny / l * off, z)
    def block(t0, t1, o0, o1, z0, z1, m=0):     # 벽을 따라 휘는 상자
        p = [pt(t, o, z) for z in (z0, z1) for t, o in ((t0, o1), (t1, o1), (t1, o0), (t0, o0))]
        for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)): quad(*[p[i] for i in q], m)
    def bay(i, o0, o1, z0, h, hw=.30, spring=.56, seg=10, back=1):     # 아치 한 칸
        c = i + .5; r = hw; sp = z0 + h * spring; rise = h * .30; arc = [(c - r * math.cos(math.pi * k / seg), sp + rise * math.sin(math.pi * k / seg)) for k in range(seg + 1)]
        top = z0 + h
        for a, b in ((i, c - r), (c + r, i + 1)):
            quad(pt(a, o1, z0), pt(b, o1, z0), pt(b, o1, sp), pt(a, o1, sp))
        quad(pt(i, o1, sp), pt(c - r, o1, sp), pt(c - r, o1, top), pt(i, o1, top)); quad(pt(c + r, o1, sp), pt(i + 1, o1, sp), pt(i + 1, o1, top), pt(c + r, o1, top))
        for (t0, y0), (t1, y1) in zip(arc, arc[1:]):
            quad(pt(t0, o1, y0), pt(t1, o1, y1), pt(t1, o1, top), pt(t0, o1, top)); quad(pt(t0, o0, y0), pt(t1, o0, y1), pt(t1, o1, y1), pt(t0, o1, y0))
        quad(pt(c - r, o0, z0), pt(c - r, o1, z0), pt(c - r, o1, sp), pt(c - r, o0, sp)); quad(pt(c + r, o1, z0), pt(c + r, o0, z0), pt(c + r, o0, sp), pt(c + r, o1, sp))
        for d in range(seg):                    # 아치 둘레 테
            (t0, y0), (t1, y1) = arc[d], arc[d + 1]; g = 1.20
            e0, e1 = (c + (t0 - c) * g, sp + (y0 - sp) * g), (c + (t1 - c) * g, sp + (y1 - sp) * g)
            quad(pt(t0, o1 + .035, y0), pt(t1, o1 + .035, y1), pt(e1[0], o1 + .035, e1[1]), pt(e0[0], o1 + .035, e0[1])); quad(pt(e0[0], o1 + .035, e0[1]), pt(e1[0], o1 + .035, e1[1]), pt(e1[0], o1, e1[1]), pt(e0[0], o1, e0[1]))
        if back: quad(pt(i, o0 - .55, z0), pt(i + 1, o0 - .55, z0), pt(i + 1, o0 - .55, top), pt(i, o0 - .55, top), 1)
    def column(t, o, z0, h, r=.115):            # 반기둥
        k = 9
        for z, hh, rr in ((z0, .10, r * 1.45), (z0 + .10, h - .28, r), (z0 + h - .18, .18, r * 1.5)):
            ring = []
            for j in range(k + 1):
                a = math.pi * j / k; dt = math.cos(a) * rr / (2 * math.pi * 8.6 / N); ring.append((t + dt, o + math.sin(a) * rr))
            for (t0, u0), (t1, u1) in zip(ring, ring[1:]): quad(pt(t1, u1, z), pt(t0, u0, z), pt(t0, u0, z + hh), pt(t1, u1, z + hh))
            for (t0, u0), (t1, u1) in zip(ring, ring[1:]): quad(pt(t, o, z + hh), pt(t1, u1, z + hh), pt(t0, u0, z + hh), pt(t, o, z + hh))
    LV = [(0.25, 1.52), (1.95, 1.50), (3.63, 1.48)]; rg = np.random.default_rng(80)
    O0, O1 = 15, 60                                # 바깥벽이 남은 구간(칸 번호)
    def outer(i): return O0 <= i < O1
    for i in range(N):
        if outer(i):
            edge = min(i - O0, O1 - 1 - i)
            lv = 3 if edge >= 3 else edge + 1 if edge < 2 else 3
            for z, h in LV[:lv]:
                bay(i, -.55, 0, z, h); column(i, 0, z, h); block(i, i + 1, -.55, .10, z + h, z + h + .10); block(i, i + 1, -.55, .19, z + h + .10, z + h + .20)
            if lv == 3 and edge >= 4:           # 위층: 막힌 벽, 벽기둥, 한 칸 건너 작은 창
                z, h = 5.31, 1.62
                if i % 2: bay(i, -.45, 0, z, h, hw=.11, spring=.52, seg=4)
                else: block(i, i + 1, -.45, 0, z, z + h)
                block(i - .09, i + .09, 0, .09, z, z + h); block(i, i + 1, -.50, .13, z + h, z + h + .10); block(i, i + 1, -.50, .22, z + h + .10, z + h + .21)
                for q in (.2, .5, .8): block(i + q - .03, i + q + .03, .0, .11, z + h * .68, z + h * .73)
        # 안쪽 벽: 두 층. 바깥벽이 없는 쪽에서 겉으로 드러난다. 위쪽은 들쭉날쭉
        for z, h in LV[:2]:
            bay(i, -2.15, -1.55, z, h, hw=.31); block(i, i + 1, -2.15, -1.47, z + h, z + h + .18)
        j = rg.uniform(.0, .85) if not outer(i) else .9 + rg.uniform(0, .5); block(i, i + 1, -2.15, -1.60, 3.63, 3.63 + j)
        for u in (0, 1): block(i - .06, i + .06, -5.4, -2.15, .25, 3.2 - u * 1.2)        # 방사 벽
    for i in range(N):                          # 계단식 관람석(무너진 정도가 칸마다 다르다)
        for q in range(15):
            o1 = -2.15 - q * .245; z = 3.62 - q * .205; d = 0 if rg.random() > .16 else rg.uniform(.05, .35); block(i, i + 1, o1 - .245, o1, z - .55 - d, z - d)
    st = material('travertine', (.58, .44, .29), rough=.82, bump=1., scale=7.5); dk = material('inner', (.20, .12, .07), rough=.95)
    o = mesh('colosseum', V, F, [st, dk]); o.data.polygons.foreach_set('material_index', MI)
    def disc(f, z, m, n=160, jag=0):
        vv = [(0, 0, z)] + [(A * f * math.cos(k / n * 2 * math.pi), B * f * math.sin(k / n * 2 * math.pi), z) for k in range(n)]
        return mesh('d', vv, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], m)
    disc(.50, .42, material('sand', (.50, .35, .20), rough=.95, bump=.6, scale=8))
    for k in range(-9, 10):                     # 경기장 아래 통로 벽
        y = k * .36; x = A * .47 * math.sqrt(max(0, 1 - (y / (B * .47)) ** 2)); vv = [(-x, y - .05, .42), (x, y - .05, .42), (x, y + .05, .42), (-x, y + .05, .42)]; vv += [(a, b, .78) for a, b, _ in vv]
        mesh('w', vv, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], st)
    gr = material('ground', (.20, .135, .095), rough=.9, bump=1, scale=3); fade(gr, .80, 1.17, A * 1.02, B * 1.06); disc(1.7, .0, gr); disc(1.035, .25, st)
    for i in range(O0, O1):                     # 아치 안의 따뜻한 불빛
        for z in (.75, 2.45, 4.1):
            if (i + int(z)) % 2: continue
            d = bpy.data.lights.new('p', 'POINT'); d.energy = 9; d.color = (1, .50, .17); d.shadow_soft_size = .12
            p = bpy.data.objects.new('p', d); p.location = pt(i + .5, -.80, z); bpy.context.collection.objects.link(p)
    for i in list(range(0, O0)) + list(range(O1, 80)):
        for z in (.75, 2.45):
            if (i + int(z)) % 2: continue
            d = bpy.data.lights.new('p', 'POINT'); d.energy = 6; d.color = (1, .50, .17); d.shadow_soft_size = .12
            p = bpy.data.objects.new('p', d); p.location = pt(i + .5, -2.38, z); bpy.context.collection.objects.link(p)
    area((-26, -14, 19), (0, 0, 2), 6, 15500, (1., .76, .48))      # 주광: 왼쪽에서 비스듬히
    area((22, 16, 17), (0, 0, 3), 9, 9800, (1., .46, .34))
    area((16, -26, 9), (0, 0, 2), 10, 2300, (1., .62, .46))        # 오른쪽 앞 보조광         # 뒤쪽 붉은 윤곽광
    camera((-7.5, -31, 15.5), (.2, -.35, 2.55), 54)


if __name__ == '__main__':
    name, res, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    {'galleon': galleon, 'colosseum': colosseum}[name](res, spp)
    bpy.context.scene.render.filepath = os.path.abspath(sys.argv[4] if len(sys.argv) > 4 else os.path.join(OUT, name + '.png'))
    bpy.ops.render.render(write_still=True)
