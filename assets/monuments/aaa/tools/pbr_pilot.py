#!/usr/bin/env python3
"""기자 1편의 공용 PBR 재질 시범을 재고, 점검하고, 전후 사진을 찍는다.
쓰는 법: 저장소 맨 위에서  python3 assets/monuments/aaa/tools/pbr_pilot.py [--only check,perf,shots]   (playwright, Pillow 필요)
결과: assets/monuments/aaa/pbr-pilot/ 의 사진과 perf.json
· 프레임 시간은 그래픽카드가 없는 서버에서 잰 값이라 전과 후를 견주는 데에만 쓴다(CLAUDE.md F01). 실제 폰은 tools/build_pilot_phone.py 로 만든 쪽에서 잰다
· 그래픽 메모리는 쪽이 WebGL 에 실제로 요청한 크기를 세어 더한 값이다(밉맵, 정점, 그림자 지도 포함. 브라우저가 따로 잡는 화면 버퍼는 전과 후가 같아 세지 않는다)"""
import argparse, functools, http.server, io, json, pathlib, statistics, sys, threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; ROOT = HERE.parents[2]; OUT = HERE / 'pbr-pilot'; OUT.mkdir(exist_ok=True)
ap = argparse.ArgumentParser(); ap.add_argument('--only', default='check,perf,shots'); ONLY = ap.parse_args().only.split(',')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f'http://127.0.0.1:{srv.server_port}/assets/monuments/gallery.html?lang=ko'
# WebGL 에 올린 그림·버퍼의 크기를 센다(검사할 때만 넣는다)
COUNT = """(() => { const P = WebGL2RenderingContext.prototype, M = window.__MEM = { tex: new Map(), buf: new Map(), rb: new Map() }, bind = {}, un = {}; let act = 0;
 const B = { 0x8058:4, 0x8C43:4, 0x8229:1, 0x822B:2, 0x881A:8, 0x8814:16, 0x822D:2, 0x822F:4, 0x81A5:2, 0x81A6:4, 0x8CAC:4, 0x88F0:4, 0x8CAD:8, 0x8C3A:4, 0x8D62:2, 0x1908:4, 0x1907:3, 0x1903:1, 0x1902:4, 0x1901:4 }, W = (n, f) => { const o = P[n]; P[n] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; };
 W('activeTexture', t => { act = t; }); const face = t => t >= 0x8515 && t <= 0x851A ? 0x8513 : t, cur = t => bind[act + ':' + face(t)];
 W('bindTexture', (t, x) => { bind[act + ':' + t] = x; }); W('deleteTexture', x => M.tex.delete(x)); W('bindBuffer', (t, x) => { un[t] = x; }); W('deleteBuffer', x => M.buf.delete(x)); W('bindRenderbuffer', (t, x) => { un.rb = x; }); W('deleteRenderbuffer', x => M.rb.delete(x));
 const mip = (w, h, d, l, v) => { let s = 0; for (let i = 0; i < l; i++) { s += w * h * d; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); if (v) d = Math.max(1, d >> 1); } return s; };
 W('texStorage2D', (t, l, f, w, h) => M.tex.set(cur(t), mip(w, h, 1, l) * (B[f] || 4) * (t === 0x8513 ? 6 : 1))); W('texStorage3D', (t, l, f, w, h, d) => M.tex.set(cur(t), mip(w, h, d, l, t === 0x806F) * (B[f] || 4)));
 W('texImage2D', (t, l, f, ...r) => { if (l) return; const s = r.length > 3 ? [r[0], r[1]] : [r[2].width, r[2].height]; if (s[0]) M.tex.set(cur(t), s[0] * s[1] * (B[f] || 4) * (t === 0x0DE1 ? 1 : 6)); });
 W('renderbufferStorage', (t, f, w, h) => M.rb.set(un.rb, w * h * (B[f] || 4))); W('renderbufferStorageMultisample', (t, n, f, w, h) => M.rb.set(un.rb, w * h * n * (B[f] || 4))); W('bufferData', (t, d) => M.buf.set(un[t], typeof d === 'number' ? d : d.byteLength));
 window.__mb = () => { const s = m => [...m.values()].reduce((a, b) => a + b, 0) / 1048576; return { tex: s(M.tex), buf: s(M.buf), rb: s(M.rb) }; }; })()"""
TIME = """async ([n]) => { const g = GALLERY.renderer.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); GALLERY.shot(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; }; for (let i = 0; i < 4; i++) one(); const a = []; for (let i = 0; i < n; i++) { a.push(one()); if (i % 5 === 4) await new Promise(r => setTimeout(r, 0)); } return a; }"""
bad = []


def main(p):
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])
    PHONE = {**{k: v for k, v in p.devices['Pixel 7'].items() if k != 'default_browser_type'}, 'device_scale_factor': 1.5}

    def page(w, h, phone, q, count=False, quiet=False):
        c = b.new_context(**({**PHONE, 'viewport': dict(width=w, height=h)} if phone else dict(viewport=dict(width=w, height=h)))); g = c.new_page(); g.urls = []
        if count: g.add_init_script(COUNT)
        g.on('request', lambda r: g.urls.append(r.url))
        if not quiet:
            g.on('pageerror', lambda e: bad.append(f'{w}x{h} {q} pageerror {str(e)[:300]}')); g.on('console', lambda m: bad.append(f'{w}x{h} {q} 콘솔 {m.text[:300]}') if m.type == 'error' or '공용 재질을 쓰지 못해' in m.text else None); g.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        g.goto(U + '&' + q); ready(g); return g

    def ready(g): g.wait_for_function('window.GALLERY&&GALLERY.ready', timeout=240000)
    TIER = '() => GALLERY.cur.pbr ? GALLERY.cur.pbr.tier : "없음"'; sizes = lambda g: sorted({u.split('/tex/')[1].split('/')[0] for u in g.urls if '/usan-materials/tex/' in u and 'noise' not in u}, key=int)

    if 'check' in ONLY:
        def want(name, got, exp):
            print(('✓' if got == exp else '✗'), name, got)
            if got != exp: bad.append(f'{name}: {got} (바라는 값 {exp})')
        for name, w, h, ph, q, tier, sz in (('폰 세로', 390, 844, 1, '', 'LOW', ['512']), ('폰 가로', 844, 390, 1, '', 'LOW', ['512']), ('폰에서 ?um=cinematic', 390, 844, 1, '&um=cinematic', 'LOW', ['512']), ('컴퓨터', 1440, 900, 0, '', 'MEDIUM', ['1024']), ('끄기 ?pbr=0', 390, 844, 1, '&pbr=0', '없음', [])):
            g = page(w, h, ph, 'm=giza&view=front&perf=1' + q); g.wait_for_timeout(400); want(name + ' 등급', g.evaluate(TIER), tier); want(name + ' 받은 그림 크기', sizes(g), sz)
            for i, l in enumerate(('한', 'EN', '日', '繁', '简')):
                g.evaluate("t => [...document.querySelectorAll('#foot button')].find(b => b.textContent === t).click()", l); g.wait_for_timeout(80)
                o = g.evaluate("() => { const o = [], s = document.getElementById('sign').getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth) o.push('가로 넘침'); const p = document.getElementById('perf'); if (p.scrollWidth > p.clientWidth + 1) o.push('성능 줄 잘림'); for (const e of document.querySelectorAll('#perf,#light button,#view button,#lod button')) { const r = e.getBoundingClientRect(); if (r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top) o.push('서명과 겹침 ' + e.textContent); } return o; }"); bad.extend(f'{name} {l}: {x}' for x in o)
            g.context.close()
        g = page(390, 844, 1, 'm=colosseum&view=front'); want('다른 유적은 원래 재질', [g.evaluate(TIER), sizes(g)], ['없음', []])
        # 유적을 오가며 자원이 쌓이지 않는지: 기자를 메모리에서 밀어냈다가 다시 연다
        pick = "k => { const b = document.querySelectorAll('#list button')[GALLERY.order.indexOf(k)]; b.click(); }"; seen = []
        for _ in range(4):
            for k in ('giza', 'parthenon', 'petra', 'machu'): g.evaluate(pick, k); ready(g); g.wait_for_timeout(60)
            seen.append(g.evaluate('() => { const i = GALLERY.renderer.info; return [i.memory.geometries, i.memory.textures, i.programs.length]; }'))
        want('유적 네 곳을 네 바퀴 돈 뒤 늘어난 자원', [y - x for x, y in zip(seen[1], seen[-1])], [0, 0, 0])
        g.evaluate(pick, 'giza'); g.evaluate(pick, 'parthenon'); g.evaluate(pick, 'giza'); g.evaluate(pick, 'petra'); ready(g); g.wait_for_timeout(2500)
        want('빠르게 바꿔 눌렀을 때', g.evaluate("() => { let n = 0; GALLERY.cur.object.parent.children.forEach(o => { if (o.visible && o.children.some(c => c.isLOD)) n++; }); return [GALLERY.cur.id, n]; }"), ['petra', 1])
        g.evaluate(pick, 'giza'); ready(g); want('다시 연 기자', g.evaluate(TIER), 'LOW')
        for l in ('noon', 'night', 'golden'): g.evaluate('l => GALLERY.set({ light: l })', l)
        g.evaluate("() => { window.OLD = 1; const x = GALLERY.renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 300); }"); g.wait_for_function('!window.OLD&&window.GALLERY&&GALLERY.ready', timeout=240000); print('✓ WebGL 이 끊긴 뒤 다시 그림'); g.context.close()
        c = b.new_context(**{**PHONE, 'viewport': dict(width=390, height=844)}); g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.route('**/usan-materials/tex/**', lambda r: r.abort()); g.goto(U + '&m=giza'); ready(g); want('그림을 못 받으면 원래 재질로 엶', [g.evaluate(TIER), er], ['없음', []]); c.close()

    if 'perf' in ONLY:
        # uma=auto: 서버의 소프트웨어 렌더러에서만 켜지는 '손으로 나눠 읽기'(그림을 네 배 읽음)를 끄고 실제 그래픽카드와 같은 셰이더로 잰다
        res = {}; C = [('폰 390×844 ×1.5', 390, 844, 1), ('컴퓨터 1440×900 ×1', 1440, 900, 0)]
        for name, w, h, ph in C:
            for v in ('front', 'close'):
                g = {k: page(w, h, ph, f'still=1&clean=1&dpr={1.5 if ph else 1}&m=giza&view={v}{q}', count=True) for k, q in (('before', '&pbr=0'), ('after', '&uma=auto'))}; row = res.setdefault(name, {})[v] = {}; T = {k: [] for k in g}
                for _ in range(5):      # 번갈아 재어 서버의 들쭉날쭉을 고르게 나눈다
                    for k in g: T[k] += g[k].evaluate(TIME, [8])
                for k in g:
                    cd = g[k].context.new_cdp_session(g[k]); cd.send('HeapProfiler.collectGarbage'); hp = cd.send('Runtime.getHeapUsage'); m = g[k].evaluate('__mb()')
                    row[k] = dict(tier=g[k].evaluate(TIER), ms=round(statistics.median(T[k]), 1), gpuMB={i: round(x, 1) for i, x in m.items()}, gpuTotalMB=round(sum(m.values()), 1), jsMB=round((hp['usedSize'] + hp.get('backingStorageSize', 0)) / 1048576, 1), calls=g[k].evaluate('GALLERY.renderer.info.render.calls'), pbrMB=g[k].evaluate('GALLERY.cur.pbr&&GALLERY.cur.pbr.mb')); g[k].context.close()
                row['ratio'] = round(row['after']['ms'] / row['before']['ms'], 2); print(name, v, json.dumps(row, ensure_ascii=False), flush=True)
        kb = lambda s: round(sum((ROOT / f'assets/usan-materials/tex/{s}/{k}-{m}.webp').stat().st_size for k in ('stone', 'sand', 'soil') for m in ('c', 'n', 'orm', 'h')) / 1024 + (ROOT / 'assets/usan-materials/tex/noise.webp').stat().st_size / 1024)
        (OUT / 'perf.json').write_text(json.dumps(dict(note='그래픽카드가 없는 서버(SwiftShader). ms 는 전과 후를 견주는 데에만 쓴다', downloadKB=dict(LOW=kb(512), MEDIUM=kb(1024)), result=res), ensure_ascii=False, indent=1) + '\n')

    if 'shots' in ONLY:
        # 서버의 소프트웨어 렌더러는 비스듬한 면의 선명도(비등방)를 무시하므로 사진만 손으로 나눠 읽어 실제 기기에 맞춘다
        def shot(w, h, ph, q):
            g = page(w, h, ph, f'still=1&clean=1&dpr={1.5 if ph else 1}&m=giza&uma=manual&{q}'); g.wait_for_timeout(3600); im = Image.open(io.BytesIO(g.screenshot(timeout=240000))).convert('RGB'); g.context.close(); return im
        F = next((f for f in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc') if pathlib.Path(f).exists()), None); font = lambda s: ImageFont.truetype(F, s) if F else ImageFont.load_default(s)

        def pair(name, title, w, h, ph, rows, tier, crop=None):
            ims = [(t, [shot(w, h, ph, q + x) for x in ('&pbr=0', '')]) for t, q in rows]; ims = [(t, [i.crop(crop(i)) if crop else i for i in two]) for t, two in ims]; W, H = ims[0][1][0].size; gap = 12; top = 92; lab = 46
            side = ph and len(rows) > 1; o = Image.new('RGB', ((W * 2 + gap) * (len(rows) if side else 1) + (gap * 3 * (len(rows) - 1) if side else 0) + gap * 2, top + (1 if side else len(rows)) * (H + lab) + gap), (16, 18, 23)); d = ImageDraw.Draw(o); d.text((gap, 20), title, font=font(34), fill=(236, 231, 219))
            for n, (t, two) in enumerate(ims):
                x0 = gap + (n * (W * 2 + gap * 4) if side else 0); y0 = top + (0 if side else n * (H + lab))
                for k, im in enumerate(two): x = x0 + k * (W + gap); d.text((x, y0 + 4), f'{t} · ' + (f'후 · 공용 PBR ({tier})' if k else '전 · 원래 재질'), font=font(22), fill=(217, 180, 106) if k else (163, 163, 150)); o.paste(im, (x, y0 + lab - 6))
            o.save(OUT / name, quality=88, optimize=True, progressive=True); print(name, o.size, round((OUT / name).stat().st_size / 1024), 'KB')
        pair('01-phone-low.jpg', '이집트 기자 · 폰 390×844 · LOW', 390, 844, 1, [('정면', 'view=front'), ('근접', 'view=close')], 'LOW')
        pair('02-phone-light.jpg', '이집트 기자 · 폰 390×844 · LOW · 조명', 390, 844, 1, [('한낮', 'view=close&light=noon'), ('야간 횃불', 'view=close&light=night')], 'LOW')
        pair('03-pc-medium.jpg', '이집트 기자 · 컴퓨터 1440×900 · MEDIUM', 1440, 900, 0, [('정면', 'view=front'), ('근접', 'view=close')], 'MEDIUM')
    b.close()


with sync_playwright() as p: main(p)
print('\n'.join('✗ ' + x for x in dict.fromkeys(bad)) or '통과'); sys.exit(bool(bad))
