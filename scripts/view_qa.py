#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""S38 여러 화면 크기 검사. 태블릿 · 폴드 · 노트북 · 와이드 PC 에서 모든 작품을 열어 본다.

    python3 scripts/view_qa.py --only ww1-map            한 편
    python3 scripts/view_qa.py                            공개한 작품 전편과 홈
    python3 scripts/view_qa.py --selftest                 판정 코드 자가 점검(브라우저 없이)

화면마다 다음을 위반으로 본다.
  ① 가로 넘침: 쪽이 화면보다 1px 넘게 넓거나, 화면에 고정한 것이 옆으로 나간다
  ② 겹침: 보이는 자막 글자가 단추·칩·범례 글자와, 단추가 다른 단추와 겹친다(가로·세로 3px 넘게)
     지도는 모든 장면에서 나라·바다·강·길 이름이 단추에 가려 글자가 잘리지 않는지도 본다(예: 🔍 뒤로 들어간 '러시아')
  ③ 검은 여백: 3D 그림판이 담긴 자리보다 작거나, 그림 가장자리에 아무것도 그리지 않은 띠가 5% 넘게 있다
  ④ 시야 왜곡: 그림판의 픽셀 비율이나 카메라의 가로세로 비율이 화면과 2% 넘게 다르다(원이 타원으로 보인다). 가로 시야가 115° 를 넘으면 가장자리가 늘어나므로 🟡
usan_qa.py 가 이 파일을 불러 전편 검사와 --spec(대표 작품)에 함께 쓴다."""
import argparse, asyncio, glob, io, os, sys
sys.dont_write_bytecode = True

VIEWS = [(768, 1024, '태블릿 세로'), (1024, 768, '태블릿 가로'), (690, 840, '폴드'), (1280, 720, '노트북'), (1440, 900, 'PC'), (1920, 1080, '와이드 PC'), (2560, 1440, '와이드 PC')]
NAMES = {(1024, 768), (1280, 720), (1440, 900)}                  # 지도 이름이 단추에 가리는지 모든 장면을 넘겨 보는 화면
OVER, BAND, RATIO, FOV = 3, .05, .02, 115

# 카메라: 셰이더에 넘기는 투영 행렬과 그때의 viewport 를 적는다. three.js 와 직접 짠 WebGL 을 가리지 않는다
HOOK = """(() => { const S = window.__viewQA = { m: [] }; for (const K of ['WebGLRenderingContext', 'WebGL2RenderingContext']) { const P = window[K] && window[K].prototype; if (!P) continue; const u = P.uniformMatrix4fv, v = P.viewport, f = P.bindFramebuffer;
  P.viewport = function (x, y, w, h) { this.__vp = [w, h]; return v.call(this, x, y, w, h); };
  P.uniformMatrix4fv = function (l, t, a) { try { if (S.on && a && a.length === 16 && Math.abs(a[11] + 1) < 1e-4 && Math.abs(a[15]) < 1e-4 && a[0] > 0 && a[5] > 0 && Math.abs(a[1]) + Math.abs(a[4]) < 1e-5) { const V = this.__vp || [this.drawingBufferWidth, this.drawingBufferHeight]; if (V[0] > 200 && V[1] > 120 && S.m.length < 400) S.m.push([a[0], a[5], V[0], V[1]]); } } catch (e) {} return u.apply(this, arguments); }; } })();"""

LOOK = r"""() => { const W = innerWidth, H = innerHeight, out = { over: [], lap: [], cv: [], cam: [] }, D = document;
  const roots = [D]; D.querySelectorAll('*').forEach(e => e.shadowRoot && roots.push(e.shadowRoot)); const all = s => roots.flatMap(r => [...r.querySelectorAll(s)]);
  const up = e => e.parentElement || (e.getRootNode().host || null);
  const alpha = e => { let o = 1; for (; e && e.nodeType === 1; e = up(e)) { const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none') return 0; o *= +c.opacity; } return o; };
  const name = e => (e.id ? '#' + e.id : e.className && e.className.baseVal === undefined && e.className ? '.' + String(e.className).trim().split(/\s+/)[0] : e.tagName.toLowerCase()) + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 14) + '"';
  /* 넘치는 조상이 잘라 낸 만큼 뺀 자리 */
  const clip = (e, r) => { let a = [r.left, r.top, r.right, r.bottom]; for (let n = e; n && n !== D.body; n = up(n)) { const c = getComputedStyle(n); if (/hidden|auto|scroll|clip/.test(c.overflowX + c.overflowY)) { const q = n.getBoundingClientRect(); a = [Math.max(a[0], q.left), Math.max(a[1], q.top), Math.min(a[2], q.right), Math.min(a[3], q.bottom)]; } if (c.position === 'fixed') break; } return [Math.max(a[0], 0), Math.max(a[1], 0), Math.min(a[2], W), Math.min(a[3], H)]; };
  const ok = a => a[2] - a[0] > 4 && a[3] - a[1] > 4;
  const sw = D.scrollingElement.scrollWidth; if (sw > W + 1) { out.over.push('쪽 너비 ' + sw + 'px'); }
  all('button,a,input,nav,header,footer,p,h1,h2').forEach(e => { const c = getComputedStyle(e); if (c.position !== 'fixed') return; const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && r.top < H && r.bottom > 0 && (r.left < -2 && r.right > 2 || r.right > W + 2 && r.left < W - 2) && alpha(e) > .3) out.over.push(name(e) + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); });
  /* 글자가 놓인 줄 */
  const ink = e => { const g = D.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 3 && r.height > 3).map(r => clip(e, r)).filter(ok); };
  const top = (e, a) => { const x = (a[0] + a[2]) / 2, y = (a[1] + a[3]) / 2; let n = D.elementFromPoint(x, y); while (n && n.shadowRoot) { const q = n.shadowRoot.elementFromPoint(x, y); if (!q || q === n) break; n = q; } return n; };
  const caps = all('#gvCapMain,#gvCapSub,#cap,.mhud-cc,#caption,.cap-text,.subtitle,[data-caption]').filter(e => alpha(e) > .5 && (e.textContent || '').trim()).map(e => ({ e, r: ink(e), n: '자막 "' + e.textContent.trim().slice(0, 14) + '"' })).filter(x => x.r.length);
  const open = all('[role=dialog],dialog[open]').some(e => alpha(e) > .5 && e.getBoundingClientRect().width > W * .3);
  const btn = all('button,[role=button],a[href]').filter(e => { const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.width < W * .9 && alpha(e) > .35 && getComputedStyle(e).pointerEvents !== 'none' | alpha(e) > .5; }).map(e => ({ e, r: [clip(e, e.getBoundingClientRect())].map(a => e.classList.contains('gpin') ? [a[0] + 7, a[1] + 7, a[2] - 7, a[3] - 7] : a).filter(ok), n: name(e) })).filter(x => x.r.length && (x.e.textContent.trim() || x.e.querySelector('svg,img,canvas,i,span')));   /* 핀은 누르는 자리가 보이는 원보다 7px 크다. 글도 그림도 없는 것은 카드 전체를 누르게 깔아 둔 판이다 */
  const hit = (p, q) => { for (const a of p.r) for (const b of q.r) { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w > OVER && h > OVER) return Math.round(w) + '×' + Math.round(h) + 'px'; } return null; };
  const rel = (a, b) => a.contains(b) || b.contains(a);
  if (!open) { const lg = all('#legend .lg,#legend li,.legend li').filter(e => alpha(e) > .5).map(e => ({ e, r: ink(e), n: '범례 ' + name(e) })).filter(x => x.r.length);
    for (const c of caps) for (const o of btn.concat(lg, caps)) { if (o === c || rel(c.e, o.e)) continue; if (o.r[0] && caps.includes(o) && caps.indexOf(o) < caps.indexOf(c)) continue; const k = hit(c, o); if (k) out.lap.push(c.n + ' ↔ ' + o.n + ' ' + k); }
    for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const a = btn[i], b = btn[j]; if (rel(a.e, b.e)) continue; const k = hit(a, b); if (!k) continue; const ta = top(a.e, a.r[0]), tb = top(b.e, b.r[0]), va = ta && rel(a.e, ta), vb = tb && rel(b.e, tb); if (va && vb) out.lap.push(a.n + ' ↔ ' + b.n + ' ' + k); } }
  const cs = all('canvas').map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width * x.r.height > W * H * .2 && alpha(x.e) > .5 && x.r.top < H).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height);
  const c = cs[0]; if (c) { const b = c.e, k = (b.width / b.height) / (c.r.width / c.r.height); out.cv = [c.r.left, c.r.top, c.r.width, c.r.height].map(Math.round).concat([b.width, b.height]); out.rot = D.documentElement.classList.contains('ux-land'); out.k = k;
    const fit = getComputedStyle(b).objectFit; if (/cover|contain/.test(fit)) out.k = 1; const q = b.parentElement.getBoundingClientRect(); out.short = [q.width - c.r.width, q.height - c.r.height].map(Math.round);
    /* 3D 영상은 16:9 한 장면이 정해진 틀이다. 위아래(또는 양옆)에 똑같이 남는 자리는 정상이다 */ if (Math.abs(c.r.width / c.r.height / (16 / 9) - 1) < .01 && Math.abs((c.r.left - q.left) - (q.right - c.r.right)) < 3 && Math.abs((c.r.top - q.top) - (q.bottom - c.r.bottom)) < 3) out.short = [0, 0]; }
  return out; }""".replace('OVER', str(OVER))


# 지도 이름이 단추 뒤로 들어가 글자가 잘리는지. 이름은 단추보다 아래에 그려지므로 겹친 만큼 읽히지 않는다
HIDDEN = r"""() => { const M = document.getElementById('mapbox'); if (!M) return []; const m = M.getBoundingClientRect(), op = e => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none') return 0; o *= +c.opacity; } return o; };
  const B = [...document.querySelectorAll('button')].filter(e => !e.closest('#globeOverlay,.mon-l') && e.getClientRects().length && op(e) > .3).map(e => [e, e.getBoundingClientRect()]), out = [];
  document.querySelectorAll('#globeOverlay > div:not(.gpin), #globeOverlay .gpin-lbl').forEach(e => { const s = e.textContent.trim(); if (!s || op(e) < .2) return; const g = document.createRange(); g.selectNodeContents(e); for (const r of g.getClientRects()) { if (r.width < 4 || r.right < m.left || r.left > m.right || r.bottom < m.top || r.top > m.bottom) continue;
      for (const [b, k] of B) { const w = Math.min(r.right, k.right) - Math.max(r.left, k.left), h = Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top); if (w > OVER && h > OVER) { out.push('지도 이름 "' + s.slice(0, 14) + '" 이 단추 ' + (b.id ? '#' + b.id : '.' + String(b.className).trim().split(/\s+/)[0]) + ' 에 가림 ' + Math.round(w) + '×' + Math.round(h) + 'px'); return; } } } });
  return out; }""".replace('OVER', str(OVER))


def both(a, b):
    """두 번 본 것에서 모두 나온 것만 남긴다"""
    import re
    key = lambda x: re.sub(r'\s*-?\d+[×~]-?\d+(?:px)?$', '', x)
    return dict(b, over=[x for x in b['over'] if key(x) in {key(y) for y in a['over']}], lap=[x for x in b['lap'] if key(x) in {key(y) for y in a['lap']}])


def cam_bad(M):
    """투영 행렬 [[m0, m5, vw, vh], …] → (왜곡 글, 시야 글)"""
    import math
    bad, yel = None, None
    for a, b, w, h in M:
        k = (b / a) / (w / h)
        if abs(k - 1) > RATIO and (bad is None or abs(k - 1) > abs(bad - 1)):
            bad = k
        f = math.degrees(2 * math.atan(1 / a))
        if f > FOV and (yel is None or f > yel):
            yel = f
    return ('카메라 가로세로 비율이 화면과 %.1f%% 다름' % (abs(bad - 1) * 100) if bad else None, '가로 시야 %.0f° (가장자리가 늘어나 보임)' % yel if yel else None)


def band_bad(im, box):
    """그림판 자리에서 한 가지 색(거의 검정)으로 비어 있는 가장자리 띠"""
    x, y, w, h = [int(v) for v in box[:4]]
    a = im.convert('RGB').crop((max(0, x), max(0, y), min(im.width, x + w), min(im.height, y + h)))
    if a.width < 60 or a.height < 60:
        return None
    a = a.resize((160, 120))
    px = a.load()
    def flat(line):
        c = [px[p] for p in line]
        return max(max(v) for v in c) <= 6 and max(max(v[i] for v in c) - min(v[i] for v in c) for i in range(3)) <= 2
    n = dict(왼쪽=0, 오른쪽=0, 위=0, 아래=0)
    while n['왼쪽'] < 160 and flat([(n['왼쪽'], j) for j in range(120)]): n['왼쪽'] += 1
    if n['왼쪽'] == 160:
        return '그림 전체가 비어 있음'
    while flat([(159 - n['오른쪽'], j) for j in range(120)]): n['오른쪽'] += 1
    while flat([(i, n['위']) for i in range(160)]): n['위'] += 1
    while flat([(i, 119 - n['아래']) for i in range(160)]): n['아래'] += 1
    o = ['%s %d%%' % (k, v * 100 // (160 if k in ('왼쪽', '오른쪽') else 120)) for k, v in n.items() if v / (160 if k in ('왼쪽', '오른쪽') else 120) > BAND]
    return '빈 검은 띠: ' + ' · '.join(o) if o else None


def judge(d, im=None, M=()):
    """(심각, 확인)"""
    red, yel = [], []
    red += ['가로 넘침: ' + x for x in d['over'][:4]] + ['겹침: ' + x for x in dict.fromkeys(d['lap'])]
    if d.get('cv') and not d.get('rot'):
        if abs(d['k'] - 1) > RATIO:
            red.append('시야 왜곡: 그림판 %d×%d 이 %d×%d 로 늘어남' % (d['cv'][4], d['cv'][5], d['cv'][2], d['cv'][3]))
        if max(d['short']) > 4:
            red.append('검은 여백: 그림판이 담긴 자리보다 %dpx · %dpx 작음' % tuple(max(0, v) for v in d['short']))
        b = im is not None and band_bad(im, d['cv'])
        if b:
            yel.append('검은 여백: ' + b)
    a, b = cam_bad(M)
    if a and not d.get('rot'):
        red.append('시야 왜곡: ' + a)
    if b:
        yel.append('시야 왜곡: ' + b)
    return red, yel


async def page_scan(pw, base, path, chrome='', shot=None, log=None, views=VIEWS, beats=3):
    """돌려주는 값: (심각 목록, 확인 목록). beats: 화면마다 재생하며 몇 번 볼지"""
    from PIL import Image
    red, yel = [], []
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=chrome or None)
    try:
        for touch in (True, False):
            V = [v for v in views if (v[0] < 1100) == touch]
            if not V:
                continue
            c = await b.new_context(viewport=dict(width=V[0][0], height=V[0][1]), locale='ko-KR', is_mobile=touch, has_touch=touch)
            await c.add_init_script(HOOK)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko')}catch(e){}")
            p = await c.new_page()
            p.set_default_timeout(120000)
            await p.goto(base.rstrip('/') + '/' + path, wait_until='load', timeout=180000)
            try:
                await p.wait_for_function("window.__qaStub || !document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot')", timeout=120000)
            except Exception:
                pass
            if await p.evaluate('!!window.__qaStub'):
                B = await p.evaluate('window.__viewBad || null')
                return judge(B) if B else ([], [])
            await p.wait_for_timeout(2500)
            for w, h, ko in V:
                await p.set_viewport_size(dict(width=w, height=h))
                await p.wait_for_timeout(1500)
                R, Y, im = [], [], None
                for k in range(beats):
                    if k:
                        # 조작 막대가 떠 있는 때와 숨은 때를 모두 본다
                        await p.evaluate("k => { const s = document.querySelector('#seek,input[type=range].seek'); if (s && s.max) { s.value = +s.min + (+s.max - +s.min) * (k === 1 ? .37 : .71); ['input', 'change'].forEach(t => s.dispatchEvent(new Event(t, { bubbles: true }))); } const n = document.querySelector('#gvNext'); if (n) n.click(); }", k)
                        await p.wait_for_timeout(1200 if k == 1 else 6500)
                    await p.evaluate('() => { const S = window.__viewQA; if (S) { S.m = []; S.on = 1; } }')
                    await p.wait_for_timeout(350)
                    d = await p.evaluate(LOOK)
                    if d['over'] or d['lap'] or d.get('cv') and (abs(d['k'] - 1) > RATIO or max(d['short']) > 4):
                        await p.wait_for_timeout(1100)            # 옮겨 가는 도중(자막이 내려가고 단추가 사라지는 0.25초)은 뺀다. 1초 뒤에도 그대로일 때만
                        d = both(d, await p.evaluate(LOOK))
                        for _ in range(8):                        # 느린 검사 서버: 그림판은 다음 장을 그릴 때 새 크기가 된다
                            if not d.get('cv') or abs(d['k'] - 1) <= RATIO and max(d['short']) <= 4:
                                break
                            await p.wait_for_timeout(1000)
                            d = both(d, await p.evaluate(LOOK))
                    M = await p.evaluate('() => { const S = window.__viewQA; if (!S) return []; S.on = 0; return S.m; }')
                    im = Image.open(io.BytesIO(await p.screenshot(timeout=90000)))
                    r, y = judge(d, im, M)
                    if shot and (r or y):
                        im.convert('RGB').save(os.path.join(shot, '%s_%d_%d.jpg' % (os.path.basename(path)[:-5], w, k)), quality=82)
                    R += r; Y += y
                if (w, h) in NAMES and await p.evaluate("!!document.getElementById('mapbox') && !!window.ROME"):
                    for i in range(await p.evaluate('ROME.N')):
                        await p.evaluate("i => { const s = document.querySelectorAll('#steps .step')[i]; if (s && ROME.cur() !== i) s.click(); }", i)
                        await p.wait_for_timeout(5200)            # 카메라가 자리 잡고 나라 이름이 모두 나타날 때까지
                        x = await p.evaluate(HIDDEN)
                        if x:
                            await p.wait_for_timeout(1400)
                            y = await p.evaluate(HIDDEN)
                            key = lambda v: v.rsplit(' ', 1)[0]
                            x = [v for v in y if key(v) in {key(z) for z in x}]
                        R += ['%d장면 %s' % (i + 1, v) for v in x]
                        if x and shot:
                            await p.screenshot(path=os.path.join(shot, '%s_%d_s%d.png' % (os.path.basename(path)[:-5], w, i + 1)))
                R, Y = list(dict.fromkeys(R)), list(dict.fromkeys(Y))
                red += ['%d×%d %s: %s' % (w, h, ko, x) for x in R]
                yel += ['%d×%d %s: %s' % (w, h, ko, x) for x in Y]
                if log:
                    log('    %d×%d %s %s' % (w, h, ko, ' · '.join(R + ['(확인) ' + x for x in Y]) or '통과'))
            await c.close()
    finally:
        await b.close()
    return red, yel


# usan_qa.py --selftest 가 나쁜 지도에 심는 기록
BAD = dict(over=['쪽 너비 900px'], lap=['자막 "가" ↔ 단추 "나" 20×9px'], cv=[0, 0, 400, 300, 800, 300], k=2, short=[0, 0])


def selftest():
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (400, 300), (40, 60, 90)); ImageDraw.Draw(im).rectangle((0, 0, 59, 299), fill=(0, 0, 0))
    d = lambda **k: dict(dict(over=[], lap=[], cv=[0, 0, 400, 300, 800, 600], k=1, short=[0, 0]), **k)
    f = lambda d, im=None, M=(): ' '.join(sum(judge(d, im, M), []))
    ok = Image.new('RGB', (400, 300), (40, 60, 90))
    cases = [('정상', not f(d(), ok, [[1.3, 1.7333, 800, 600]])), ('넘침', '가로 넘침' in f(d(over=['쪽 너비 900px']))), ('겹침', '겹침' in f(d(lap=['자막 ↔ 단추 9×9px']))), ('검은 띠', '왼쪽 1' in f(d(), im)), ('작은 그림판', '작음' in f(d(short=[120, 0]), ok)),
             ('늘어난 그림', '늘어남' in f(d(k=1.2), ok)), ('카메라 비율', '카메라' in f(d(), ok, [[1.3, 1.3, 800, 600]])), ('넓은 시야', '가로 시야' in f(d(), ok, [[.5, .6667, 800, 600]]))]
    a, b = d(lap=['자막 ↔ 칩 9×9px', '자막 ↔ 단추 5×5px']), d(lap=['자막 ↔ 칩 30×4px'])
    cases.append(('지나가는 겹침', both(a, b)['lap'] == ['자막 ↔ 칩 30×4px'] and both(b, d())['lap'] == []))
    fail = [n for n, v in cases if not v]
    print('S38 자가 점검 %s' % ('실패: ' + ', '.join(fail) if fail else '통과 (%d종)' % len(cases)))
    return not fail


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--shot', default='')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--view', default='', help='예: 768x1024,1920x1080')
    a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        return 0 if selftest() else 1
    import usan_qa as Q
    from playwright.async_api import async_playwright
    root = os.path.abspath(a.root)
    srv, base = Q.serve(root)
    P = ['index.html'] + sorted(os.path.relpath(f, root) for x in ('*-map.html', '*-3d.html', 'museum/*.html', 'specials/*-3d.html') for f in glob.glob(os.path.join(root, x)))
    views = [(int(x.split('x')[0]), int(x.split('x')[1]), '') for x in a.view.split(',')] if a.view else VIEWS
    if a.shot:
        os.makedirs(a.shot, exist_ok=True)
    n = 0
    async with async_playwright() as pw:
        for x in P:
            if a.only and not any(o in x for o in a.only.split(',')):
                continue
            print(x, flush=True)
            try:
                red, yel = await page_scan(pw, base, x, a.chrome, a.shot, lambda s: print(s, flush=True), views)
            except Exception as e:
                red, yel = ['확인하지 못함: %s %s' % (type(e).__name__, str(e)[:160])], []
            n += len(red)
            print('%s %s 위반 %d · 확인 %d' % ('🔴' if red else '🟡' if yel else '🟢', x, len(red), len(yel)), flush=True)
    return 1 if n else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
