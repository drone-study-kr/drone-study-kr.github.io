#!/usr/bin/env python3
"""모비 딕 모형(assets/literary-assets/models/moby-dick.js)에서 고래 몸만 떼어 whale.bin · whale-skin.webp 로 굽는다.

  git fetch origin feat/one-earth-museum-pins
  mkdir /tmp/lit && git archive origin/feat/one-earth-museum-pins assets/literary-assets | tar x -C /tmp/lit
  python3 assets/usan-whale/tools/bake_whale.py --src /tmp/lit

새로 만든 모양은 없다. 원본의 몸통 · 턱 · 눈 · 가슴지느러미 · 꼬리를 그대로 쓰고, 소설에만 있는 것(작살 · 밧줄 · 꼬리의 구멍 셋)은 뺀다.
벌어진 아래턱은 다문다. 무늬는 원본이 그리는 피부 그림(흉터와 주름 포함)을 512px 로 줄인 것이다.

whale.bin: 'WHL1' | 점 수 u32 | 번호 수 u32 | 0 | 점마다 16바이트 [자리 i16×3 (1m = 1800) · 눈 i16 · 법선 i8×3 · 그늘 u8 · 무늬 u16×2] | 번호 u16…
"""
import argparse, asyncio, base64, functools, http.server, pathlib, threading
from playwright.async_api import async_playwright

OUT = pathlib.Path(__file__).resolve().parent.parent
JS = r'''async () => {
  const L = await import('/assets/literary-assets/index.js'), { Kit } = await import('/assets/literary-assets/lib/geo.js'), T = L.T;
  const r = new T.WebGLRenderer({ canvas: document.createElement('canvas') }), cam = new T.PerspectiveCamera(40, 1, .1, 500);
  const l = new L.Literary({ renderer: r, scene: new T.Scene(), camera: cam, tier: 0 }); await l.open('moby-dick');
  const k = new Kit(.25, l.mats), grid = k.grid, torus = k.torus, lathe = k.lathe; let n = 0, jaw = null;
  /* 격자를 부르는 차례: 1 몸통 · 2 아래턱 · 그다음 지느러미와 꼬리 */
  k.grid = function (m, ...a) { const b = this.buf(m), s = b.p.length / 3, out = grid.call(this, m, ...a); if (m === 'whale' && ++n === 2) jaw = [s, b.p.length / 3]; return out; };
  k.torus = function (m, R, t, ...a) { return m === 'whale' && t === .026 ? this : torus.call(this, m, R, t, ...a); };
  k.lathe = function (m, ...a) { return m === 'whale' ? this : lathe.call(this, m, ...a); };
  l.assets.find(x => x.key === 'whale').o.build(k); const names = new Map(Object.entries(l.mats).map(([a, b]) => [b, a])), g = k.finish({});
  const P = [], I = []; let jawed = 0;
  for (const m of g.children) { const q = names.get(m.material); if (q !== 'whale' && q !== 'wEye') continue; const a = m.geometry.attributes, base = P.length, ix = m.geometry.index;
    for (let i = 0; i < a.position.count; i++) { let x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), nx = a.normal.getX(i), ny = a.normal.getY(i), nz = a.normal.getZ(i);
      if (q === 'whale' && i >= jaw[0] && i < jaw[1]) { const c = Math.cos(.17), s = Math.sin(.17), X = x - 4.4, Y = y + 1.42; x = 4.4 + X * c - Y * s; y = -1.42 + X * s + Y * c; z -= .5 * Math.pow(Math.max(0, X / 5.75), 2.2); [nx, ny] = [nx * c - ny * s, nx * s + ny * c]; jawed++; }
      const col = (a.color.getX(i) + a.color.getY(i) + a.color.getZ(i)) / 3; P.push([x, y, z, q === 'wEye' ? 1 : 0, nx, ny, nz, Math.min(1, col), a.uv.getX(i), a.uv.getY(i)]); }
    for (let i = 0; i < ix.count; i++) I.push(base + ix.getX(i)); }
  const im = l.mats.whale.map.image, S = im.width, c = document.createElement('canvas'); c.width = c.height = S; const cx = c.getContext('2d');
  /* 작살을 뺐으니 작살이 낸 검붉은 상처도 지운다 */
  const D = new Uint8ClampedArray(im.data); for (let i = 0; i < D.length; i += 4) { const w = Math.max(0, Math.min(1, (D[i] - D[i + 2] - 16) / 16)) * (D[i] < 226 ? 1 : 0); for (let j = 0; j < 3; j++) D[i + j] += ([206, 205, 199][j] - D[i + j]) * w; }
  cx.putImageData(new ImageData(D, S, S), 0, 0); const d = document.createElement('canvas'); d.width = d.height = 512; const dx = d.getContext('2d'); dx.imageSmoothingQuality = 'high'; dx.drawImage(c, 0, 0, 512, 512);
  return { P, I, jawed, skin: d.toDataURL('image/webp', .82) };
}'''

async def main(a):
    import struct
    h = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *_: None}), directory=a.src)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        p = await b.new_page(); p.set_default_timeout(300000); await p.goto(f'http://127.0.0.1:{s.server_port}/assets/literary-assets/README.md'); o = await p.evaluate(JS); await b.close()
    P, I = o['P'], o['I']; assert len(P) < 65536 and o['jawed'] > 50
    c = lambda v, lo, hi: max(lo, min(hi, int(round(v)))); body = bytearray(struct.pack('<4sIII', b'WHL1', len(P), len(I), 0))
    for x, y, z, e, nx, ny, nz, ao, u, v in P:   # 자리는 1m = 1800
        body += struct.pack('<hhhhbbbBHH', *(c(q * 1800, -32767, 32767) for q in (x, y, z)), int(e), *(c(q * 127, -127, 127) for q in (nx, ny, nz)), c(ao * 255, 0, 255), c((u % 1 if not 0 <= u <= 1 else u) * 65535, 0, 65535), c((v % 1 if not 0 <= v <= 1 else v) * 65535, 0, 65535))
    body += struct.pack(f'<{len(I)}H', *I); (OUT / 'whale.bin').write_bytes(body); (OUT / 'whale-skin.webp').write_bytes(base64.b64decode(o['skin'].split(',')[1]))
    X = [q[0] for q in P]; Y = [q[1] for q in P]; Z = [q[2] for q in P]
    print(f'점 {len(P)} · 삼각형 {len(I)//3} · whale.bin {len(body)/1024:.0f} KB · 무늬 {(OUT/"whale-skin.webp").stat().st_size/1024:.0f} KB · x {min(X):.1f}~{max(X):.1f} y {min(Y):.1f}~{max(Y):.1f} z {min(Z):.1f}~{max(Z):.1f}')

if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('--src', required=True, help='assets/literary-assets 가 들어 있는 폴더'); asyncio.run(main(q.parse_args()))
