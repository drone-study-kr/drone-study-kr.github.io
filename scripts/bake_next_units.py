#!/usr/bin/env python3
"""다음 지도(assets/usan-world/webgl-maps/next/)가 쓰는 배와 유적을 지도 크기로 줄여 units.bin 한 장에 담는다.

원래 모형은 고치지 않는다. 시대 키트(assets/era-kit)의 지도용 모형과, 키트가 읽어 주는 한국사 · 몽골 · 공용 유적 모형을 그대로 읽어
삼각형을 줄이고 재질판의 평균 빛깔을 입힌다. 그래서 지도는 재질판(그래픽 메모리 11MB)을 올리지 않아도 된다.

  pip install playwright numpy pillow fast-simplification
  python3 scripts/bake_next_units.py

파일: uint32 머리말 길이 · JSON [{k 이름, n 삼각형 수}] · 삼각형마다 22바이트(자리 int16 × 9, 색 uint8 × 3(제곱근 부호), 편 색의 몫 uint8)
자리: 배는 길이 1 · 앞 +z · 물금 y 0, 유적은 너비와 높이 가운데 큰 쪽이 1 · 정면 +z · 바닥 y 0
"""
import base64, functools, http.server, json, os, struct, threading
from pathlib import Path
import fast_simplification, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/usan-world/webgl-maps/next/units.bin'
# 이름: [읽는 곳, 원래 이름, 줄인 뒤 삼각형, 켜는 부품(A 1 · B 2), 배인가]
LIST = {'panok': ['reuse', 'panok', 1500, 0, 1], 'turtle': ['reuse', 'turtle', 2200, 0, 1], 'atake': ['reuse', 'atake', 1500, 0, 1], 'seki': ['reuse', 'seki', 1200, 0, 1],
        'baochuan': ['kit', 'baochuan', 2600, 1, 1], 'qship': ['reuse', 'quanzhou-ship', 5200, 1, 1],
        'templo': ['kit', 'templo', 2400, 0, 0], 'hagia': ['kit', 'hagia', 2800, 0, 0], 'notredame': ['reuse', 'notre-dame', 2600, 0, 0], 'citadel': ['reuse', 'cairo-citadel', 2200, 0, 0],
        'trebuchet': ['reuse', 'trebuchet', 1400, 0, 0], 'sungnyemun': ['reuse', 'sungnyemun', 2200, 0, 0], 'stupa': ['reuse', 'dadu-white-stupa', 4200, 0, 0]}
READ = """async ([src, id]) => { const m = src === 'kit' ? (await EraKit.map())[id] : await EraReuse.get(id), b = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); }; return { d: m.d, v: b(new Uint8Array(m.v)), i: b(new Uint8Array(m.i.buffer, m.i.byteOffset, m.i.byteLength)), w: m.i.BYTES_PER_ELEMENT }; }"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}/'


def tiles():
    """재질판 16칸의 평균 빛깔(선형)"""
    a = (np.asarray(Image.open(ROOT / 'assets/mongol-fx/tex/pbr-a.webp').convert('RGB')).astype(float) / 255) ** 2; s = a.shape[0] // 4
    t = [a[(k >> 2) * s:((k >> 2) + 1) * s, (k % 4) * s:(k % 4 + 1) * s].reshape(-1, 3).mean(0) for k in range(16)]
    return np.array(t + [[.17, .17, .17]])


def thin(V, G, goal, span):
    """밧줄과 못처럼 떨어져 있는 작은 조각이 많아 더 줄지 않는 모형: 넓이가 작은 조각부터 빼고(전체 넓이의 3%까지) 남은 큰 조각을 줄인다"""
    par = np.arange(len(V))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b, c in G:
        r = find(a)
        for j in (b, c): par[find(j)] = r
    root = np.array([find(i) for i in G[:, 0]]); g = V[G]; area = np.linalg.norm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]), axis=1) / 2; u, inv = np.unique(root, return_inverse=True); S = np.bincount(inv, area); o = np.argsort(S); cut = np.zeros(len(u), bool); cut[o[np.cumsum(S[o]) < S.sum() * .03]] = True
    F = G[~cut[inv]]
    for agg in (3, 5, 7):
        W2, F2 = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=max(0, 1 - goal / len(F)), agg=agg)
        if len(F2) <= goal * 1.3: break
    return W2, F2


def shrink(m, goal, parts, ship, T, src_is_korea=False):
    d = m['d']; v = base64.b64decode(m['v']); n = len(v) // 16
    a = np.frombuffer(v, dtype=np.dtype([('p', '<i2', 3), ('m', 'u1'), ('s', 'u1'), ('n', 'i1', 3), ('t', 'u1'), ('c', 'u1', 4)]), count=n)
    I = np.frombuffer(base64.b64decode(m['i']), dtype='<u4' if m['w'] == 4 else '<u2').astype(np.int64).reshape(-1, 3)
    P = a['p'] / 32767 * 1.0240234 * d['size']; mm = a['m'].astype(int); co = a['c'] / 255.
    col = T[np.where(mm & 32, 16, mm & 15)] * (co[:, :3] ** 2 * 2) * (.45 + .55 * co[:, 3:4]); team = np.where(mm & 16, .9, 0.)
    A, B = parts & 1, parts & 2; s = a['s']; hide = np.isin(s, [20, 24]) & (not A) | (s == 21) & bool(A) | np.isin(s, [22, 16]) & (not B) | (s == 23) & bool(B)
    I = I[~hide[I].any(1)]
    if d['id'] == 'trebuchet': I = I[~((col[I].mean(1)[:, 1] > col[I].mean(1)[:, 0] * 1.15) & (P[I][:, :, 1].max(1) < .12 * d['size']))]      # 딸려 온 풀밭 받침은 뺀다
    if d['id'] == 'trebuchet': col = np.clip(col * 2.2 + .02, 0, .9)
    if ship: col = np.clip(col * 1.7 + .015, 0, .9)     # 어두운 바다 위에서도 보이게
    if ship and src_is_korea: team = np.maximum(team, np.where(col.mean(1) > .34, .55, 0.))   # 밝은 천(돛)에 편 색을 반쯤 입힌다
    # 같은 자리의 점을 붙여야 줄일 때 구멍이 나지 않는다
    w0 = 260 if len(I) > 30000 and ship else 4000      # 조각이 너무 많은 모형은 성긴 칸으로 붙인다
    key, inv = np.unique(np.round(P / d['size'] * w0).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); F = inv[I]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; W = key / w0 * d['size']; F = F[np.unique(np.sort(F, 1), axis=0, return_index=True)[1]]
    fc = lambda f: W[f].mean(1)
    src_c, src_col, src_t = P[I].mean(1), col[I].mean(1), team[I].max(1)
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9; area = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1) / 2
    V, G = W, F
    if len(F) > goal:
        for agg in (4, 6, 8):
            V, G = fast_simplification.simplify(W.astype(np.float32), F.astype(np.int32), target_reduction=max(0, 1 - goal / len(F)), agg=agg)
            if len(G) <= goal * 1.15: break
        if len(G) > goal * 1.15: V, G = thin(W, F, goal, d['size'])
    g = V[G]; c = g.mean(1); gn = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); gn /= np.linalg.norm(gn, axis=1, keepdims=True) + 1e-9
    C, K = np.zeros((len(g), 3)), np.zeros(len(g))
    for i in range(len(g)):                       # 가까이 있고 같은 쪽을 보는 원래 면들의 색을 넓이로 고르게 섞는다
        q = np.linalg.norm(src_c - c[i], axis=1) / d['size'] + .12 * (1 - np.abs(fn @ gn[i])); j = np.argpartition(q, min(5, len(q) - 1))[:5]; w = (area[j] + 1e-6) / (q[j] + .004); w /= w.sum(); C[i] = w @ src_col[j]; K[i] = src_t[j[np.argmin(q[j])]]
    lo, hi = g.reshape(-1, 3).min(0), g.reshape(-1, 3).max(0)
    if ship and hi[2] - lo[2] > hi[0] - lo[0]: o = np.stack([-g[..., 0], g[..., 1], (lo[2] + hi[2]) / 2 - g[..., 2]], -1) / (hi[2] - lo[2])   # 한국사 편의 배는 뱃머리가 -z 다
    elif ship: o = np.stack([-g[..., 2], g[..., 1], g[..., 0] - (lo[0] + hi[0]) / 2], -1) / (hi[0] - lo[0])
    else: o = (g - [(lo[0] + hi[0]) / 2, max(0, lo[1]) if lo[1] > -1 else 0, (lo[2] + hi[2]) / 2]) / max(hi[0] - lo[0], hi[1] - lo[1])
    return o, C, K, len(I)


def main():
    url, T, head, body = serve(), tiles(), [], b''
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=next((x for x in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(x)), None), args=['--no-sandbox']); g = b.new_page(); g.goto(url + 'robots.txt')
        for s in ('era-kit.js', 'era-reuse.js'): g.add_script_tag(url=url + 'assets/era-kit/' + s)
        for k, (src, id, goal, parts, ship) in LIST.items():
            o, C, K, was = shrink(g.evaluate(READ, [src, id]), goal, parts, ship, T, id in ('panok', 'turtle', 'atake', 'seki')); n = len(o); r = np.zeros(n, dtype=np.dtype([('p', '<i2', 9), ('c', 'u1', 3), ('t', 'u1')]))
            r['p'] = np.clip(o.reshape(n, 9) * 20000, -32767, 32767).round(); r['c'] = (np.sqrt(np.clip(C, 0, 1)) * 255).round(); r['t'] = (K * 255).round(); body += r.tobytes(); head.append({'k': k, 'n': n}); print(f'{k:11s} 삼각형 {was:6,} → {n:5,}', np.round(o.reshape(-1, 3).min(0), 2), np.round(o.reshape(-1, 3).max(0), 2))
        b.close()
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); OUT.write_bytes(struct.pack('<I', len(h)) + h + body); print(OUT.relative_to(ROOT), OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__': main()
