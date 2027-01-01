"""부호거리장(SDF) 조각 도구. 단위는 호출하는 쪽이 정한다(얼굴과 손은 cm)."""
import numpy as np
from skimage.measure import marching_cubes
F = np.float32

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)

def ell(p, c, r):
    x, y, z = p; c = np.asarray(c, F); r = np.asarray(r, F)
    a = (x - c[0]) / r[0]; b = (y - c[1]) / r[1]; d = (z - c[2]) / r[2]
    k0 = np.sqrt(a*a + b*b + d*d) + 1e-6
    k1 = np.sqrt((a/r[0])**2 + (b/r[1])**2 + (d/r[2])**2) + 1e-6
    return k0 * (k0 - 1) / k1
def sph(p, c, r):
    return np.sqrt((p[0]-c[0])**2 + (p[1]-c[1])**2 + (p[2]-c[2])**2) - r
def seg(p, a, b):
    """선분까지의 거리와 매개변수"""
    a = np.asarray(a, F); b = np.asarray(b, F); ba = b - a
    px, py, pz = p[0]-a[0], p[1]-a[1], p[2]-a[2]
    h = np.clip((px*ba[0] + py*ba[1] + pz*ba[2]) / (float(ba @ ba) + 1e-9), 0, 1)
    return np.sqrt((px-h*ba[0])**2 + (py-h*ba[1])**2 + (pz-h*ba[2])**2), h
def cone(p, a, b, ra, rb):
    d, h = seg(p, a, b); return d - (ra + (rb - ra) * h)
def path(p, pts, rad, k=.0):
    d = None
    for i in range(len(pts) - 1):
        e = cone(p, pts[i], pts[i+1], rad[i], rad[i+1])
        d = e if d is None else (smin(d, e, k) if k else np.minimum(d, e))
    return d
def crease(p, pts, w, a):
    """주름: 꺾은선 둘레를 폭 w, 깊이 a 로 판다(a<0 이면 돋운다)"""
    d = None
    for i in range(len(pts) - 1):
        e, _ = seg(p, pts[i], pts[i+1]); d = e if d is None else np.minimum(d, e)
    return a * np.exp(-(d / w) ** 2)
def box(p, c, h, r=0.):
    q = [np.abs(p[i] - c[i]) - (h[i] - r) for i in range(3)]
    return np.sqrt(sum(np.maximum(v, 0)**2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

def mesh(fn, lo, hi, step, normals=True):
    """거친 격자로 표면 근처를 찾고 그 둘레만 촘촘히 계산한 뒤 표면을 뽑는다"""
    lo = np.array(lo, F); hi = np.array(hi, F); B = 8
    n = (np.ceil((hi - lo) / step / B).astype(int)) * B + 1
    ax = [lo[i] + step * np.arange(n[i], dtype=F) for i in range(3)]
    V = np.empty(tuple(n), F)
    cn = (n - 1) // B
    cc = [lo[i] + step * B * (np.arange(cn[i], dtype=F) + .5) for i in range(3)]
    G = np.meshgrid(*cc, indexing='ij'); cv = fn(tuple(g.ravel() for g in G)).reshape(cn)
    V[:] = 1
    up = np.repeat(np.repeat(np.repeat(cv, B, 0), B, 1), B, 2); V[:-1, :-1, :-1] = up
    act = np.argwhere(np.abs(cv) < step * B * 1.9)
    o = np.arange(B + 1)
    for s in range(0, len(act), 400):
        a = act[s:s+400] * B
        ix = a[:, 0, None] + o; iy = a[:, 1, None] + o; iz = a[:, 2, None] + o
        X = np.broadcast_to(ax[0][ix][:, :, None, None], (len(a), B+1, B+1, B+1))
        Y = np.broadcast_to(ax[1][iy][:, None, :, None], X.shape); Z = np.broadcast_to(ax[2][iz][:, None, None, :], X.shape)
        v = fn((X.ravel(), Y.ravel(), Z.ravel())).reshape(X.shape)
        V[np.broadcast_to(ix[:, :, None, None], X.shape), np.broadcast_to(iy[:, None, :, None], X.shape), np.broadcast_to(iz[:, None, None, :], X.shape)] = v
    v, f, _, _ = marching_cubes(V, 0., spacing=(step,)*3, gradient_direction='ascent')
    v = v.astype(F) + lo
    return v, f[:, ::-1].astype(np.int64)

def grad(fn, v, e=.03):
    v = v.astype(F); g = np.empty_like(v)
    for i in range(3):
        a = v.copy(); b = v.copy(); a[:, i] += e; b[:, i] -= e
        g[:, i] = fn((a[:, 0], a[:, 1], a[:, 2])) - fn((b[:, 0], b[:, 1], b[:, 2]))
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

def decimate(v, f, target):
    import fast_simplification as fs
    v, f = v.astype(F), f.astype(np.int32)
    for agg in (5, 6, 7, 8):
        if len(f) <= target * 1.08: break
        v, f = fs.simplify(v, f, target_count=int(target), agg=agg)
    return v.astype(F), f.astype(np.int64)
