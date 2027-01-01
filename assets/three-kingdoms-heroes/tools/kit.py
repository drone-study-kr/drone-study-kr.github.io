"""기하 도구: 격자 곡면, 관, 회전체, 칼날, 가닥. 단위 m, 위 +y, 인물 앞 +z, 인물의 왼쪽 +x."""
import numpy as np
PAT = dict(plain=0, silk=1, brocade=2, scale=3, lamellar=4, mountain=5, leather=6, hammered=7, hair=8, wood=9, feather=10, emboss=11, fur=12, linen=13, cord=14, blade=15)
TILE = dict(plain=.1, silk=.05, brocade=.22, scale=.13, lamellar=.15, mountain=.13, leather=.10, hammered=.14, hair=.05, wood=.12, feather=.06, emboss=.10, fur=.07, linen=.06, cord=.03, blade=.16)

def srgb(h):
    if isinstance(h, str): h = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    c = np.asarray(h, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
class Mat:
    """색(sRGB), 금속, 거칠기, 질감, 비단 광택"""
    def __init__(s, col, metal=0., rough=.6, pat='plain', sheen=0., tile=1.): s.col = srgb(col); s.m, s.r, s.pat, s.s, s.tile = metal, rough, pat, sheen, TILE[pat] * tile
    def but(s, col=None, **k):
        n = Mat('#000000', k.get('metal', s.m), k.get('rough', s.r), k.get('pat', s.pat), k.get('sheen', s.s), k.get('tile', 1.)); n.col = s.col if col is None else srgb(col); return n

def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def sstep(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rot(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1,0,0],[0,c,-s],[0,s,c]], 'y': [[c,0,s],[0,1,0],[-s,0,c]], 'z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax], float)
def euler(p, y, r): return rot('y', y) @ rot('x', p) @ rot('z', r)
def axang(ax, deg):
    x, y, z = unit(ax); a = np.radians(deg); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s], [y*x*C+z*s, c+y*y*C, y*z*C-x*s], [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])
def frame(pos, R=None, s=1.):
    M = np.eye(4); M[:3, :3] = (np.eye(3) if R is None else R) * s; M[:3, 3] = pos; return M
def look(y, z):
    """y축을 y, z축을 되도록 z 로 맞춘 회전"""
    y = unit(y); z = np.asarray(z, float); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
def xf(M, p): return p @ M[:3, :3].T + M[:3, 3]
def crv(pts, n):
    """캐트멀롬 곡선을 길이 고르게 n점으로"""
    p = np.asarray(pts, float); q = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); o = []
    for i in range(len(p) - 1):
        t = np.linspace(0, 1, 24, endpoint=False)[:, None]; a, b, c, d = q[i:i+4]
        o.append(.5*((2*b) + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    o = np.vstack(o + [p[-1:]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]
    u = np.linspace(0, L[-1], n); return np.stack([np.interp(u, L, o[:, k]) for k in range(o.shape[1])], 1)
def prof(x, ks, vs): return np.interp(x, ks, vs)
def smooth_prof(x, ks, vs):
    from scipy.interpolate import PchipInterpolator as P; return P(ks, vs)(np.clip(x, ks[0], ks[-1]))

class Part:
    """정점 묶음. skin 은 (정점 위치, 매개변수) -> [(뼈이름, 가중치배열)] 또는 뼈 이름 하나"""
    def __init__(s, P, N, UV, F, mat, skin='hips', col=None, tag=''):
        s.P = np.asarray(P, float); s.N = unit(N); s.UV = np.asarray(UV, float); s.F = np.asarray(F, np.int64); s.mat = mat; s.skin = skin; s.tag = tag
        s.C = np.broadcast_to(mat.col, (len(s.P), 3)).copy() if col is None else np.asarray(col, float)
        s.R = None     # 정점별 거칠기(선택)
    def move(s, M):
        L = M[:3, :3]; s.P = xf(M, s.P); s.N = unit(s.N @ np.linalg.inv(L))
        if np.linalg.det(L) < 0: s.F = s.F[:, ::-1]
        return s
    def bind(s, sk): s.skin = sk; return s
    def tint(s, fn): s.C = s.C * np.asarray(fn(s)).reshape(len(s.P), -1); return s

def gridF(m, n, closed):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij'); a = (i * n + j).ravel()
    return np.concatenate([np.stack([a, a + 1, a + n + 1], 1), np.stack([a, a + n + 1, a + n], 1)])
def grid(G, mat, skin='hips', closed=False, ref=None, uv=None, uoff=0., flat=False):
    """G[m,n,3] 곡면. closed 면 n 방향이 고리(끝 점을 한 번 더 둔다). 법선은 ref(중심점들) 바깥쪽."""
    G = np.asarray(G, float); m, n = G.shape[:2]
    if closed: G = np.concatenate([G, G[:, :1]], 1); n += 1
    du = np.gradient(G, axis=1) if n > 1 else 0; dv = np.gradient(G, axis=0)
    if closed: du[:, 0] = du[:, -1] = (G[:, 1] - G[:, -2]) / 2
    N = np.cross(dv, du); z = np.linalg.norm(N, axis=2) < 1e-12
    if z.any():     # 한 점으로 모인 고리
        for i in range(m):
            if z[i].all(): N[i] = N[1 if i == 0 else i - 1]
    N = unit(N)
    if ref is None: ref = G[:, :-1].mean(1, keepdims=True) if closed else None
    sgn = 1.
    if ref is not None and np.ndim(ref) == 3 and closed and np.shape(ref)[1] == n - 1 and n > 2: ref = np.concatenate([ref, ref[:, :1]], 1)
    if ref is not None: sgn = np.sign((N * unit(G - np.asarray(ref, float))).sum(2).mean()) or 1.
    F = gridF(m, n, closed); a = G.reshape(-1, 3); fn = np.cross(a[F[:, 1]] - a[F[:, 0]], a[F[:, 2]] - a[F[:, 0]])
    N = N * sgn
    if (fn * N.reshape(-1, 3)[F[:, 0]]).sum(1).mean() < 0: F = F[:, ::-1]
    if uv is None:
        U = np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); mid = np.median(U[:, -1]) + 1e-9
        if closed: k = max(1, round(mid / mat.tile)) * mat.tile; U = U / (U[:, -1:] + 1e-9) * k
        else: U = (U - U[:, -1:] / 2)
        V = np.concatenate([np.zeros((1, n)), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2), 0)], 0); V = np.broadcast_to(np.median(V, 1)[:, None], (m, n))
        uv = np.stack([U, V], 2) / mat.tile
    return Part(a, N.reshape(-1, 3), np.asarray(uv).reshape(-1, 2), F, mat, skin)
def merge_uv(p, sx, sy): p.UV = p.UV * [sx, sy]; return p

def framing(C, up=None):
    """곡선을 따라 뒤틀림이 적은 틀(회전 최소 틀)"""
    C = np.asarray(C, float); T = unit(np.gradient(C, axis=0)); n = len(C); X = np.zeros((n, 3))
    u = np.array([0, 0, 1.]) if up is None else np.asarray(up, float)
    if abs(T[0] @ unit(u)) > .95: u = np.array([1., 0, 0])
    X[0] = unit(u - T[0] * (u @ T[0]))
    for i in range(1, n): X[i] = unit(X[i-1] - T[i] * (X[i-1] @ T[i]))
    return T, X, np.cross(T, X)
def tube(C, r, mat, skin='hips', sides=8, caps=True, up=None, ry=None, phase=0., twist=0.):
    """C[n,3] 둘레 반지름 r(스칼라/배열), ry 를 주면 납작한 타원"""
    C = np.asarray(C, float); n = len(C); r = np.broadcast_to(np.asarray(r, float), (n,)).copy(); ry = r if ry is None else np.broadcast_to(np.asarray(ry, float), (n,)).copy()
    T, X, Y = framing(C, up); a = np.linspace(0, 2*np.pi, sides, endpoint=False) + phase
    if caps: C = np.vstack([C[:1], C, C[-1:]]); X = np.vstack([X[:1], X, X[-1:]]); Y = np.vstack([Y[:1], Y, Y[-1:]]); r = np.r_[0, r, 0]; ry = np.r_[0, ry, 0]
    tw = np.linspace(0, twist, len(C))[:, None]
    G = C[:, None] + X[:, None] * (np.cos(a + tw) * r[:, None])[..., None] + Y[:, None] * (np.sin(a + tw) * ry[:, None])[..., None]
    p = grid(G, mat, skin, closed=True, ref=C[:, None])
    return p
def lathe(pf, mat, skin='hips', seg=24, M=None):
    """pf[(반지름, 높이)] 를 y축 둘레로 돌린다"""
    pf = np.asarray(pf, float); a = np.linspace(0, 2*np.pi, seg, endpoint=False)
    G = np.stack([pf[:, :1]*np.sin(a), np.broadcast_to(pf[:, 1:2], (len(pf), seg)), pf[:, :1]*np.cos(a)], 2)
    # 닫힌 단면도 바깥을 보도록 단면 방향으로 법선을 정한다
    p = grid(G, mat, skin, closed=True, ref=np.stack([np.zeros(len(pf)), np.full(len(pf), pf[:, 1].mean()), np.zeros(len(pf))], 1)[:, None])
    if M is not None: p.move(M)
    return p
def blade(L, R, th, mat, skin='weapon', ridge=.5, edge=0., M=None, nrm=(0, 0, 1)):
    """두 가장자리 곡선 L,R[n,3] 사이를 마름모 단면으로 채운 칼날. 면마다 모서리를 세운다"""
    L = np.asarray(L, float); R = np.asarray(R, float); n = len(L); nz = np.asarray(nrm, float); th = np.broadcast_to(np.asarray(th, float), (n,))[:, None]
    mid = L * (1 - ridge) + R * ridge; o = []
    for s in (1, -1):
        top = mid + nz * th * s
        for A, B in ((L, top), (top, R)):
            G = np.stack([A, A*.35 + B*.65, B], 1); q = grid(G, mat, skin); d = np.sign((q.N @ nz).mean()) * s
            if d < 0: q.N = -q.N
            a = q.P; fn = np.cross(a[q.F[:, 1]] - a[q.F[:, 0]], a[q.F[:, 2]] - a[q.F[:, 0]])
            if (fn * q.N[q.F[:, 0]]).sum(1).mean() < 0: q.F = q.F[:, ::-1]
            o.append(q)
    for q in o:
        if M is not None: q.move(M)
    return o
def cards(paths, w, mat, skin, face=None, sides=3, tips=.12):
    """머리카락·수염 가닥: paths[k,n,3], 폭 w[k] 인 뾰족한 관"""
    o = []; paths = np.asarray(paths, float); k, n, _ = paths.shape; w = np.broadcast_to(w, (k,))
    t = np.linspace(0, 1, n); pr = np.minimum(1, .45 + t * 3) * (1 - t ** 2.2) + tips * .12
    for i in range(k):
        q = tube(paths[i], w[i] * pr, mat, skin, sides=sides, caps=False, ry=w[i] * pr * .55, phase=i * 1.7); q.UV = q.UV * [1., .35] + [i * .37, i * .21]; o.append(q)
    return join(o)
def join(ps):
    ps = [p for p in ps if p is not None]
    if not ps: return None
    a = ps[0]; off = np.cumsum([0] + [len(p.P) for p in ps[:-1]])
    q = Part(np.vstack([p.P for p in ps]), np.vstack([p.N for p in ps]), np.vstack([p.UV for p in ps]), np.vstack([p.F + o for p, o in zip(ps, off)]), a.mat, a.skin, np.vstack([p.C for p in ps]))
    return q
def solid(v, f, n, mat, skin, scale=.01, M=None, col=None, uv=None):
    """SDF 에서 뽑은 입체(cm) -> Part(m). 질감 좌표는 법선의 큰 축으로 편다"""
    p = v * scale; a = np.abs(n)
    if uv is None:
        k = a.argmax(1); uv = np.where((k == 0)[:, None], p[:, [2, 1]], np.where((k == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])) / mat.tile
    q = Part(p, n, uv, f, mat, skin, col)
    if M is not None: q.move(M)
    return q
