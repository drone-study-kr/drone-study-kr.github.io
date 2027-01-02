#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""함락된 도시의 폐허와 연기(assets/usan-world/ruins.js) 검사. 저장소 맨 위에서 돌린다.

    python3 scripts/ruins_qa.py --pure           셈만(node, 1초): 되감기 일치, NaN, 단계의 차례, 마지막에 평화로 돌아옴
    python3 scripts/ruins_qa.py                  로마 지도와 One Earth: 되감기 그림 일치, 배속, 해설 시계, 끄기(?ruins=0), 오류
    python3 scripts/ruins_qa.py --all-maps       지도 전편: 자료에 fall 한 칸만 넣어(파일은 그대로, 받는 길에서만) 코드 수정 없이 나오는지
    python3 scripts/ruins_qa.py --perf           켬과 끔의 한 장 간격, 모듈이 쓰는 시간(검사 서버의 값은 참고다. 규격 F01)

그래픽카드가 없는 검사 서버의 속도는 실기기를 대신하지 못한다."""
import argparse, asyncio, functools, glob, http.server, json, os, re, statistics as st, subprocess, sys, threading
sys.dont_write_bytecode = True
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
INIT = "try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','watch');localStorage.setItem('docent_rate','%s');}catch(e){}"
READY = "window.ROME && window.USAN_DGATE && /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot')"
TAG = '<script src="assets/usan-world/ruins.js?v=1.0.0" defer></script>\n'
PURE = r"""const R=require(process.argv[1]),bad=[];for(const T of[5,9.79,14]){const r=a=>JSON.stringify([R.env(a,T),R.puffs(a,T,30).slice(),R.ashes(a,T,18).slice()]),at=[];for(let i=0;i<=900;i++)at.push(-.5+i*(T+1)/900);
const f=at.map(r),b=at.slice().reverse().map(r).reverse();if(f.some((x,i)=>x!==b[i]))bad.push('되감기가 다름 T='+T);if(f.some(x=>/null|NaN/.test(x)))bad.push('NaN T='+T);const ph=[];at.forEach(a=>{const p=R.env(a,T).phase;if(ph[ph.length-1]!==p)ph.push(p)});if(ph.join()!=='before,fall,ruin,rebuild,peace')bad.push('차례 '+ph);if(R.puffs(T,T,30).some(p=>p.a>.05))bad.push('평화로 돌아온 뒤에도 연기가 남음 T='+T);}
if(R.norm(true,{id:'a',ll:[1,2],y:1}).smoke!==.8||R.norm({ruin:'x',hurt:9},{ll:[1,2]}).hurt!==1||R.norm(0,{})||R.norm({},{}))bad.push('norm');if(R.fallOf({conquered:true})!==true)bad.push('conquered');console.log(bad.join('\n'));process.exit(bad.length?1:0)"""
SNAP = "() => { const c = document.querySelector('canvas.usan-ruin'); return c ? c.toDataURL() : ''; }"


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):   # 녹음의 시각을 옮기려면 나눠 받기(Range)가 있어야 한다
            m = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range', '')); f = self.translate_path(self.path)
            if not m or not os.path.isfile(f): return super().do_GET()
            n = os.path.getsize(f); a, z = int(m.group(1)), min(int(m.group(2) or n - 1), n - 1); self.send_response(206); self.send_header('Content-Type', self.guess_type(f)); self.send_header('Accept-Ranges', 'bytes'); self.send_header('Content-Range', 'bytes %d-%d/%d' % (a, z, n)); self.send_header('Content-Length', str(z - a + 1)); self.end_headers()
            with open(f, 'rb') as h: h.seek(a); self.wfile.write(h.read(z - a + 1))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/' % s.server_port


async def opened(b, base, url, view=(390, 844), rate=1, inject=None):
    c = await b.new_context(viewport=dict(width=view[0], height=view[1]), device_scale_factor=2, is_mobile=min(view) < 600, has_touch=min(view) < 600, locale='ko-KR'); await c.add_init_script(INIT % rate); p = await c.new_page(); p.errs = []
    p.on('pageerror', lambda e: p.errs.append('pageerror ' + str(e)[:160])); p.on('console', lambda m: p.errs.append('console ' + m.text[:160]) if m.type in ('error', 'warning') and ('[ruins]' in m.text or m.type == 'error' and 'Failed to load' not in m.text) else None)
    p.on('response', lambda r: p.errs.append('%d %s' % (r.status, r.url)) if r.status >= 400 and base in r.url else None)
    if inject: await inject(c)
    await p.goto(base + url, wait_until='load', timeout=180000); return p


async def look(p, q, ms=900):
    await p.evaluate('q => USAN_DGATE.seek(q)', q); await p.wait_for_timeout(ms); return (await p.evaluate('USAN_RUINS.state()'))[0]


async def rome(b, base, log):
    bad = []
    p = await opened(b, base, 'roman-empire-map.html?scene=2&ruins=high'); await p.wait_for_function(READY, timeout=120000); await p.wait_for_timeout(2500)
    grid, fwd, ph = [80, 81.5, 83, 86, 89, 92, 95, 98], [], []
    for q in grid: s = await look(p, q); fwd.append(await p.evaluate(SNAP)); ph.append(s['falls'][0]['phase'])
    log('카르타고 %s' % list(zip(grid, ph)))
    if ph[0] != 'before' or 'rebuild' not in ph or not any(fwd[2:5]): bad.append('카르타고: 차례 %s' % ph)
    for q, a in reversed(list(zip(grid, fwd))):
        await look(p, q)
        if await p.evaluate(SNAP) != a: bad.append('카르타고 %s%%: 되감은 그림이 다름' % q)
    log('카르타고 되감기 8곳: 그림 %s' % ('완전히 같음' if not bad else '다름')); bad += p.errs; await p.context.close()
    top = 4 if re.search(r'RATES = \[[^\]]*\b4\b', open(os.path.join(ROOT, 'assets/core-v3.js'), encoding='utf-8').read()) else 2   # 4배 단추는 feat/player-speed-4x 가 합쳐진 뒤에 생긴다
    for rate in (1, 2, 4)[:3 if top == 4 else 2]:
        p = await opened(b, base, 'roman-empire-map.html?scene=9&ruins=mid', rate=rate); await p.wait_for_function(READY, timeout=120000); await p.wait_for_timeout(1500); await look(p, 24)
        await p.evaluate("() => { const L = window.__L = [], t0 = performance.now(); USAN_DGATE.play(); window.__T = setInterval(() => { const s = USAN_RUINS.state()[0], f = s.falls[0]; if (f) L.push([performance.now() - t0, s.clock, f.age, f.phase, f.ruin]); }, 50); }"); await p.wait_for_timeout(int(19000 / rate) + 1200); L = await p.evaluate('() => { clearInterval(__T); return __L; }')
        M = [x for x in L if x[1] < L[-1][1] - .01] or L[:1]; back = sum(y[2] < x[2] - 1e-3 for x, y in zip(L, L[1:])); seen = list(dict.fromkeys(x[3] for x in L)); real = round((M[-1][1] - M[0][1]) / max(1, M[-1][0] - M[0][0]) * 1000, 2)
        log('배속 %d×: 시계 %.2f배, 차례 %s, 뒤로 감 %d' % (rate, real, '→'.join(seen), back)); want = ['before', 'fall', 'ruin', 'rebuild', 'peace']
        if seen != want or back: bad.append('배속 %d×: 차례 %s, 뒤로 감 %d' % (rate, seen, back))
        if not .6 * rate < real < 1.15 * rate: bad.append('배속 %d×: 시계가 %.2f배' % (rate, real))
        bad += p.errs; await p.context.close()
    # 해설 시계: 녹음이 "146년 카르타고는 불탔습니다"를 말할 때 시작하고, 녹음이 끝나면 잦아든다
    p = await opened(b, base, 'roman-empire-map.html?scene=2&ruins=low'); await p.wait_for_function(READY, timeout=120000); await p.wait_for_timeout(1500)
    r = await p.evaluate("""async () => { const a = document.getElementById('docentAudio'); USAN_DGATE.pause(); a.src = USN.slot(1, 'ko'); a.muted = true; await new Promise(f => { a.onloadedmetadata = f; a.load(); setTimeout(f, 8000); }); USAN_DGATE.seek(100); const o = []; for (const t of [36, 38.6, 39.6]) { a.currentTime = t; await a.play().catch(() => {}); await new Promise(f => setTimeout(f, 350)); const s = USAN_RUINS.state()[0], g = s.falls[0]; o.push([t, a.currentTime, s.clock, g && g.phase, g && g.t0]); } a.pause(); return [a.duration, o]; }""")
    log('해설 시계(길이 %.1f초): %s' % (r[0], r[1]));
    if any(x[2] is None or abs(x[1] - x[2]) > .4 for x in r[1]) or r[1][0][3] != 'before' or r[1][2][3] in (None, 'before'): bad.append('해설 시계: %s' % r[1])
    bad += p.errs; await p.context.close()
    p = await opened(b, base, 'roman-empire-map.html?scene=2&ruins=0'); await p.wait_for_function(READY, timeout=120000); await p.evaluate('USAN_DGATE.seek(87)'); await p.wait_for_timeout(1200)
    if await p.evaluate("document.querySelectorAll('.usan-ruin').length"): bad.append('?ruins=0 인데 그림판이 있음')
    bad += p.errs; await p.context.close(); return bad


async def earth(b, base, log):
    bad = []; p = await opened(b, base, 'one-earth/?ruins=mid'); await p.wait_for_function('window.OE && OE.M.ready >= 10 && USAN_RUINS.run.length', timeout=240000); await p.wait_for_timeout(1500)
    go = "([y, dt]) => { OE.seek(OE.yearU(y) + dt / OE.TL.T, true); OE.G.stop(); Object.assign(OE.G.pose, { lon: 12, lat: 39, d: .6, pitch: 20, head: 0 }); OE.G.touch(); }"; pts, one, ph = [(455, x) for x in (-.5, .2, .8, 1.5, 2.2, 3.4)], [], []
    for q in pts: await p.evaluate(go, list(q)); await p.wait_for_timeout(1500); one.append(await p.evaluate(SNAP)); s = (await p.evaluate('USAN_RUINS.state()'))[0]; ph.append([f['phase'] for f in s['falls'] if f['id'] == 'ev-rs9e'][0])
    for q, a in reversed(list(zip(pts, one))):
        await p.evaluate(go, list(q)); await p.wait_for_timeout(1500)
        if await p.evaluate(SNAP) != a: bad.append('One Earth %+.1f초: 되감은 그림이 다름' % q[1])
    log('One Earth 455년 %s, 되감기 %s' % (ph, '완전히 같음' if not bad else '다름'))
    if ph[0] != 'before' or ph[-1] != 'peace' or 'rebuild' not in ph: bad.append('One Earth: 차례 %s' % ph)
    await p.evaluate("OE.mode('travel')"); await p.wait_for_timeout(900)
    if await p.evaluate("document.querySelectorAll('.usan-ruin').length"): bad.append('여행 모드에 연기가 남음')
    bad += p.errs; await p.context.close(); return bad


async def maps(b, base, log):
    """자료에 fall 한 칸, 쪽에 script 한 줄만 더한 지도. 저장소의 파일은 바꾸지 않는다"""
    bad = []
    for f in sorted(glob.glob(os.path.join(ROOT, '*-map.html'))):
        name = os.path.basename(f); src = open(f, encoding='utf-8').read(); m = re.search(r'data-episode="([^"?]+)', src)
        if not m: continue
        ep = json.load(open(os.path.join(ROOT, m.group(1)), encoding='utf-8')); sc = min(1, len(ep['scenes']) - 1); pins = ep['scenes'][sc]['pins']; k = min(1, len(pins) - 1); I = json.load(open(os.path.join(ROOT, 'assets/monuments/data', name[:-5] + '.json'), encoding='utf-8'))['items'] if os.path.exists(os.path.join(ROOT, 'assets/monuments/data', name[:-5] + '.json')) else []
        for s in ep['scenes']:
            for q in s['pins']: q.pop('fall', None)
        pins[k]['conquered'] = {'ruin': True}; body = json.dumps(ep, ensure_ascii=False); page = src if 'ruins.js' in src else re.sub(r'(<script[^>]*monuments\.js)', lambda z: TAG + z.group(1), src, count=1)
        async def inject(c, body=body, page=page, name=name):
            await c.route('**/episode.json*', lambda r: r.fulfill(body=body, content_type='application/json')); await c.route('**/' + name + '*', lambda r: r.fulfill(body=page, content_type='text/html; charset=utf-8'))
        p = await opened(b, base, '%s?scene=%d&ruins=mid' % (name, sc + 1), inject=inject)
        try:
            await p.wait_for_function(READY, timeout=150000); await p.wait_for_timeout(1500); got, seen = 0, []
            for q in range(4, 97, 4):
                await p.evaluate('q => USAN_DGATE.seek(q)', q); await p.wait_for_timeout(260); s = await p.evaluate('USAN_RUINS.state()'); g = s and s[0]['falls']; seen.append(g[0]['phase'] if g else '-'); got = max(got, s[0]['ops'] if s else 0)
            seen = list(dict.fromkeys(seen)); ok = {'ruin', 'rebuild'} <= set(seen) and got > 3; log('%-24s %s장면 %s: %s, 그린 조각 %d%s' % (name, sc + 1, pins[k]['id'], '→'.join(seen), got, '' if ok else '  🔴'))
            if not ok: bad.append('%s: %s' % (name, seen))
        except Exception as e: bad.append('%s: %s' % (name, str(e)[:160])); log('%s 🔴 %s' % (name, str(e)[:160]))
        bad += ['%s: %s' % (name, x) for x in p.errs]; await p.context.close()
    return bad


async def perf(b, base, log):
    """같은 구간(로마 9장면 28~45%)을 켬과 끔으로 번갈아 세 번씩"""
    # 모듈만: 빈 쪽에 도시 셋을 붙이고(새 편이 쓰는 mount 그대로) 브라우저의 계산을 4배, 6배 느리게 한다
    for slow in (1, 4, 6):
        for q in ('mid', 'low', 'auto'):
            c = await b.new_context(viewport=dict(width=390, height=844), device_scale_factor=3, is_mobile=True); p = await c.new_page(); await p.route('**/blank.html*', lambda r: r.fulfill(body='<!DOCTYPE html><body style="margin:0;background:#0d2540;height:100vh"></body>', content_type='text/html')); await p.goto(base + 'blank.html?ruins=' + q); await p.add_script_tag(url=base + 'assets/usan-world/ruins.js'); cdp = await c.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': slow})
            r = await p.evaluate("""() => new Promise(done => { const t0 = performance.now(), F = [0, 1, 2].map(i => Object.assign(USAN_RUINS.norm({ ruin: 'x' }, { id: 'c' + i, ll: [i, 0] }), { t0: 0, T: 14 })), s = USAN_RUINS.mount({ host: document.body, falls: () => F, clock: () => 1 + (performance.now() - t0) / 1000, project: l => ({ x: 90 + l[0] * 100, y: 400, s: 1, f: 1 }) }); const L = []; let a = t0; (function k(n) { L.push(n - a); a = n; n - t0 < 6000 ? requestAnimationFrame(k) : done([L.slice(5), s.ms / s.draws, s.draws / 6]); })(t0); })"""); L = sorted(r[0]); log('모듈만 도시 3곳 · %-4s 계산 %d배 느리게: %.1f fps, 한 장 95%% %.1f ms, 도시 하나 %.2f ms, 그리기 %.0f회/초' % (q, slow, 1000 / (sum(L) / len(L)), L[int(len(L) * .95)], r[1], r[2]) + (' → ' + await p.evaluate('USAN_RUINS.tier()') if q == 'auto' else '')); await c.close()
    R = {}
    for turn in range(3):
        for q in ('0', 'mid', 'low'):
            p = await opened(b, base, 'roman-empire-map.html?scene=9&ruins=' + q); await p.wait_for_function(READY, timeout=120000); await p.wait_for_timeout(1500); await p.evaluate('USAN_DGATE.seek(28)'); await p.wait_for_timeout(3000)
            r = await p.evaluate("""() => new Promise(f => { const L = [], t0 = performance.now(); let a = t0; USAN_DGATE.play(); (function s(n) { L.push(n - a); a = n; n - t0 < 9000 ? requestAnimationFrame(s) : f([L.slice(3), window.USAN_RUINS && USAN_RUINS.state ? USAN_RUINS.state()[0] : null]); })(t0); })"""); R.setdefault(q, []).append(r); await p.context.close()
    for q, n in (('0', '끔'), ('mid', '켬 · 휴대폰 단계'), ('low', '켬 · LOW')):
        L = sorted(x for r in R[q] for x in r[0]); s = [r[1] for r in R[q] if r[1]]; log('%-16s 한 장 간격 중앙값 %.1f · 95%% %.1f ms (%d장)%s' % (n, L[len(L) // 2], L[int(len(L) * .95)], len(L), ' · 모듈 %.2f ms/회, %.0f회/초' % (st.mean(x['ms'] for x in s), st.mean(x['draws'] for x in s) / 9) if s else ''))
    return []


async def main(a):
    from playwright.async_api import async_playwright
    base, bad = serve(), []; log = lambda s: print('  ' + s, flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS, executable_path=os.environ.get('USAN_QA_CHROME') or None)
        for f in ([maps] if a.all_maps else [perf] if a.perf else [rome, earth]): bad += await f(b, base, log)
        await b.close()
    return bad


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--pure', action='store_true'); a.add_argument('--all-maps', action='store_true'); a.add_argument('--perf', action='store_true'); a = a.parse_args()
    r = subprocess.run(['node', '-e', PURE, os.path.join(ROOT, 'assets/usan-world/ruins.js')], capture_output=True, text=True); bad = [x for x in (r.stdout + r.stderr).split('\n') if x.strip()]; print('셈 %s' % ('통과' if not bad else '위반'))
    if not a.pure: bad += asyncio.run(main(a))
    print('\n'.join('🔴 ' + x for x in bad)); print('폐허와 연기: 위반 %d건' % len(bad)); sys.exit(1 if bad else 0)
