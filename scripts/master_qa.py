#!/usr/bin/env python3
"""공용 허브(assets/usan-master/) 검사. 작품 파일은 고치지 않는다.

  python3 scripts/master_qa.py                 이어진 편(works.json 의 on) × 세 화면: 오류 · 창 공통 3종 · 뒤로 가기 · 재생 끊김 · 끄기 스위치
  python3 scripts/master_qa.py --tiers         이어진 편을 LOW · MEDIUM 휴대폰과 PC 로 열어 내려받은 것과 시작 시각을 잰다
  python3 scripts/master_qa.py --all           아직 잇지 않은 편까지, 열 때만 태그를 끼워 넣어 본다(파일은 그대로). 오류가 나면 태그 없이 한 번 더 열어 견준다
  python3 scripts/master_qa.py --all --patch   설정 한 곳(hub.json 의 창 밝기 단계)만 바꿔 보내고 모든 편이 그 값을 쓰는지 본다
느린 검사 서버에서 잰 시각은 견주는 데에만 쓴다(CLAUDE.md F01과 같은 기준)."""
import argparse, functools, http.server, json, os, re, socketserver, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
OUTSIDE = ('googletagmanager', 'clarity.ms', 'google-analytics', 'youtube', 'ytimg', 'accounts.google')
VIEW = ((390, 844), (844, 390), (1440, 900))
HEAVY = ('usan-engine-gpt/', 'usan-human/', 'usan-materials/', 'usan-master/stages/', 'usan-world/vendor/three', 'usan-audio/', 'assets/sfx/')
TAG = re.compile(r'\n?<script src="[^"]*assets/usan-master/usan-master\.js[^>]*></script>')
SPY = """(()=>{window.__P=0;const p=HTMLMediaElement.prototype,f=p.pause;p.pause=function(){if(window.__arm)window.__P++;return f.apply(this,arguments)}})()"""
WIN = {'one-earth': ("()=>{const c=document.getElementById('card');return !!c&&!c.hidden}", None, '?item=ev-rs2b', 'card'),
       'roman-empire-map': ("()=>!!window.USN_HERITAGE&&!!window.USN_PEOPLE&&USN_HERITAGE.open('p:caesar')", 1, '?scene=3', 'heritage'),
       'ww2-3d': ("()=>!!window.USN_HERITAGE&&!!window.USN_PEOPLE&&USN_HERITAGE.open('p:eisenhower')", 1, '?t=436', 'heritage')}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; request_queue_size = 128
    def handle_error(self, *a): pass                              # 쪽을 닫으며 끊긴 내려받기는 오류가 아니다


def serve(root):
    s = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=root)); threading.Thread(target=s.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/' % s.server_port


def works(): return json.load(open(os.path.join(ROOT, 'assets/usan-master/works.json'), encoding='utf-8'))['works']


def page(b, w, h, tagger=None, patch=None, phone=None, mem=None):
    ph = min(w, h) < 500 if phone is None else phone
    c = b.new_context(viewport=dict(width=w, height=h), has_touch=ph, is_mobile=ph, service_workers='block', locale='ko-KR')
    if mem: c.add_init_script("Object.defineProperty(navigator,'deviceMemory',{get:()=>%d});Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>%d})" % mem)
    c.add_init_script(SPY); g = c.new_page(); E = []; N = []

    def route(r):
        u = r.request.url
        if any(x in u for x in OUTSIDE): return r.fulfill(status=200, body='', content_type='text/javascript')
        if patch and u.split('?')[0].endswith('usan-master/hub.json'): return r.fulfill(status=200, body=patch, content_type='application/json')
        if tagger and r.request.resource_type == 'document' and r.request.frame == g.main_frame:
            q = r.fetch(); return r.fulfill(response=q, body=tagger(q.text()))
        return r.continue_()
    c.route('**/*', route)
    g.on('pageerror', lambda e: E.append('pageerror ' + str(e)[:200])); g.on('console', lambda m: E.append('console ' + m.text[:200]) if m.type == 'error' else None)
    g.on('response', lambda r: (N.append(r.url), E.append('HTTP %d %s' % (r.status, r.url)) if r.status >= 400 else None))
    return c, g, E, N


def until(g, js, sec):
    t = time.time()
    while time.time() - t < sec:
        try:
            if g.evaluate(js): return True
        except Exception: pass
        g.wait_for_timeout(300)
    return False


def check_windows(base, w, view, b):
    bad = []; i = w['id']; opener, hist, q, kind = WIN[i]; c, g, E, N = page(b, *view); tag = '%s %d×%d' % (i, *view)
    def ok(x, t):
        if not x: bad.append(tag + ' · ' + t)
    try:
        g.goto(base + w['page'] + q, wait_until='load', timeout=120000)
        ok(until(g, "()=>window.USAN_WINDOW&&USAN_MASTER.report().modules.some(m=>m.id==='people'&&(m.state==='on'||m.state==='page'))", 60), '허브가 켜지지 않음')
        g.wait_for_timeout(2500); ok(until(g, opener, 40), '창이 열리지 않음')
        one = "USAN_WINDOW.list().filter(x=>x.id==='%s'&&x.on)[0]" % kind; ok(until(g, '()=>!!' + one, 15), '창에 3종이 붙지 않음')
        g.wait_for_timeout(600); g.evaluate('()=>{window.__arm=1;window.__W=[...document.querySelectorAll(".usw-g")].map(x=>x.closest("#card,.usn-her")).filter(e=>e&&e.getClientRects().length)[0]}')
        R = lambda: g.evaluate('()=>{const r=__W.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}'); B = lambda n: g.evaluate('n=>{const r=__W.querySelectorAll(n)[0].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]}', n)
        for n in ('.usw-b', '.usw-b+.usw-b', '.usw-f button'):
            x, y, ww, hh = B(n); ok(ww >= 44 and hh >= 36, n + ' 누르는 자리가 작음'); ok(g.evaluate('([x,y,n])=>{const e=document.elementFromPoint(x,y);return !!e&&!!e.closest(n)}', [x, y, n]), n + ' 이 다른 것에 가림')
        x, y, _, _ = B('.usw-b'); g.mouse.click(x, y); g.wait_for_timeout(200); ok(g.evaluate('()=>__W.style.filter') == 'brightness(1.2)', '명도가 바뀌지 않음')
        a = R(); x, y, _, _ = B('.usw-f button'); g.mouse.move(x - 10, y + 8); g.mouse.down(); g.mouse.move(x + 30, y - 30, steps=4); g.mouse.move(x + 50, y - 62, steps=4); g.mouse.up(); g.wait_for_timeout(250); z = R()
        ok(z[2] - z[0] < a[2] - a[0] - 30 and z[3] - z[1] < a[3] - a[1] - 30, '크기가 줄지 않음 %s → %s' % (a, z)); ok(abs(z[2] - a[2]) <= 2 and (abs(z[1] - a[1]) <= 2 or abs(z[3] - a[3]) <= 2), '크기를 바꾸는 동안 못 박은 모서리가 움직임 %s → %s' % (a, z))
        ok(z[0] >= 0 and z[1] >= 0 and z[2] <= view[0] + 1 and z[3] <= view[1] + 1, '창이 화면 밖으로 나감')
        ok(g.evaluate("()=>{const o=JSON.parse(localStorage.getItem('usannote_win_v1')||'{}')['%s'];return !!o&&o.b===1.2&&!!(o.p||o.l||o.w)}" % kind), '밝기와 크기를 기억하지 않음')
        x, y, _, _ = B('.usw-b+.usw-b'); g.mouse.click(x, y); g.wait_for_timeout(250); m = R(); ok(m[3] - m[1] <= 60, '최소화되지 않음'); ok(g.evaluate('()=>!!__W.querySelector(".usw-s span").textContent'), '접은 창에 제목이 없음')
        over = g.evaluate("""()=>{const a=__W.getBoundingClientRect();return USAN_MASTER.conf.window.under.flatMap(q=>[...document.querySelectorAll(q)]).filter(e=>{const b=e.getBoundingClientRect(),c=getComputedStyle(e);return b.width&&b.height<innerHeight*.4&&+c.opacity>.05&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1}).map(e=>e.className||e.id)}"""); ok(not over, '접은 창이 서명이나 재생 막대를 덮음 %s' % over)
        # One Earth 는 땅을 누르면 그 나라를 여는 것이 원래 동작이므로 끌어서 본다
        g.mouse.move(view[0] * .30, view[1] * .5); g.mouse.down()
        if i == 'one-earth': g.mouse.move(view[0] * .30 + 60, view[1] * .5 + 10, steps=5)
        g.mouse.up(); g.wait_for_timeout(500); ok(g.evaluate('()=>__W.isConnected&&__W.getClientRects().length>0'), '바깥을 누르자 접은 창이 사라짐')
        g.evaluate("()=>__W.querySelector('.usw-s button').click()"); g.wait_for_timeout(300); z2 = R(); ok(abs((z2[3] - z2[1]) - (z[3] - z[1])) < 6, '펼쳤을 때 크기가 돌아오지 않음 %s → %s' % (z, z2))
        u = g.url; g.evaluate('()=>history.back()'); g.wait_for_timeout(900); ok(g.url.split('?')[0] == u.split('?')[0] and not g.evaluate('()=>!!(window.__W&&__W.isConnected&&__W.getClientRects().length)'), '뒤로 가기가 창 하나만 닫지 않음(S23)')
        ok(g.evaluate('()=>window.__P') == 0, 'pause() 를 부름(S35)'); ok(g.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+1'), '가로 넘침')
        for s in ('?master=0', '?clean=1'):
            g.goto(base + w['page'] + s, wait_until='load', timeout=120000); g.wait_for_timeout(1500); ok(not g.evaluate("()=>!!window.USAN_MASTER||!!document.querySelector('.usw-g,.c2d-layer')"), s + ' 에서도 붙음')
    except Exception as e: bad.append(tag + ' · 검사가 끝나지 않음 ' + str(e)[:200])
    bad += [tag + ' · ' + e for e in E]; c.close(); print(('🔴 ' if bad else '🟢 ') + tag, flush=True); return bad


def tiers(base, b):
    out = []
    for w in [x for x in works() if x['state'] == 'on']:
        for name, view, mem in (('휴대폰 LOW', (390, 844), (4, 4)), ('휴대폰 MEDIUM', (390, 844), (8, 8)), ('PC MEDIUM', (1440, 900), (4, 4))):
            row = {}
            for off in (1, 0):
                c, g, E, N = page(b, *view, mem=mem); g.goto(base + w['page'] + ('?master=0' if off else ''), wait_until='load', timeout=120000); g.wait_for_timeout(14000)
                S = {u: os.path.getsize(f) for u in set(N) if u.startswith(base) for f in [os.path.join(ROOT, u[len(base):].split('?')[0])] if os.path.isfile(f)}      # 압축 전 파일 크기
                row['off' if off else 'on'] = dict(kb=round(sum(S.values()) / 1024), n=len(S), heavy=sorted({u.split('?')[0].replace(base, '') for u in N if any(h in u for h in HEAVY)}), err=E, master=g.evaluate("()=>window.USAN_MASTER?USAN_MASTER.report():null"), load=g.evaluate('()=>Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd)')); c.close()
            r = row['on']['master'] or {}; first = min([m['ms'] for m in r.get('modules', [])] or [0]); new = [h for h in row['on']['heavy'] if h not in row['off']['heavy']]
            o = dict(work=w['id'], view=name, tier=r.get('tier'), before_kb=row['off']['kb'], after_kb=row['on']['kb'], before_n=row['off']['n'], after_n=row['on']['n'], load=row['on']['load'], hub_start=first, heavy=new, err=row['on']['err']); out.append(o); print(json.dumps(o, ensure_ascii=False), flush=True)
    return out


def sweep(base, w, patch):
    def tagger(s):
        p = w['page'].split('?')[0]; t = '\n<script src="%sassets/usan-master/usan-master.js?v=1" data-work="%s" data-family="%s" defer></script>' % ('../' * p.count('/'), w['id'], w['family']); s = TAG.sub('', s); k = s.rfind('</body>'); return s[:k] + t + s[k:] if k > 0 else s + t
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS); r = []
        for on in (1, 0):
            c, g, E, N = page(b, 390, 844, tagger if on else (lambda s: TAG.sub('', s)), patch if on else None)
            try:
                g.goto(base + w['page'], wait_until='load', timeout=150000)
                if on:
                    up = until(g, "()=>window.USAN_WINDOW&&!!USAN_MASTER.conf", 60); g.wait_for_timeout(5000); info = g.evaluate("()=>({r:window.USAN_MASTER&&USAN_MASTER.report(),L:window.USAN_MASTER&&USAN_MASTER.conf&&USAN_MASTER.conf.window.light,o:document.documentElement.scrollWidth-innerWidth})"); v = sorted({re.search(r'v=(\w+)', u).group(1) for u in N if 'usan-window.js?v=' in u})
                else: g.wait_for_timeout(9000); info = None
            except Exception as e: E.append('검사 ' + str(e)[:160]); up = False; info = info if on and 'info' in dir() else None; v = []
            r.append((E, info if on else None)); c.close()
            if on: on_r = dict(up=up, info=info, v=v)
            if on and not E: break
        b.close()
    E1 = r[0][0]; E0 = r[1][0] if len(r) > 1 else []; new = [e for e in E1 if e not in E0]
    o = dict(id=w['id'], family=w['family'], up=on_r['up'], light=(on_r['info'] or {}).get('L'), v=on_r['v'], fail=[m['id'] for m in ((on_r['info'] or {}).get('r') or {}).get('modules', []) if m['state'] == 'fail'], over=(on_r['info'] or {}).get('o'), new=new, old=len(E0)); print(json.dumps(o, ensure_ascii=False), flush=True); return o


def main():
    a = argparse.ArgumentParser(); a.add_argument('--tiers', action='store_true'); a.add_argument('--all', action='store_true'); a.add_argument('--patch', action='store_true'); a.add_argument('--workers', type=int, default=2); a.add_argument('--only', default=''); a.add_argument('--out', default=''); o = a.parse_args()
    base = serve(ROOT); W = [w for w in works() if w['state'] != 'branch' and (not o.only or w['id'] in o.only.split(','))]
    if o.all:
        h = json.load(open(os.path.join(ROOT, 'assets/usan-master/hub.json'), encoding='utf-8'))
        if o.patch: h['window']['light'] = [1, 1.3, 1.6, .7]; h['modules']['window']['v'] = 'onechange'
        with ThreadPoolExecutor(o.workers) as x: R = list(x.map(lambda w: sweep(base, w, json.dumps(h) if o.patch else None), W))
        bad = [r['id'] for r in R if not r['up'] or r['new'] or r['fail'] or (r['over'] or 0) > 1 or o.patch and (r['light'] != [1, 1.3, 1.6, .7] or r['v'] != ['onechange'])]
        print('%d편 가운데 %d편 통과%s' % (len(R), len(R) - len(bad), (' · 확인: ' + ', '.join(bad)) if bad else ''))
    else:
        with sync_playwright() as p:
            b = p.chromium.launch(args=ARGS)
            if o.tiers: R = tiers(base, b); bad = [r for r in R if r['heavy'] or r['err'] or r['hub_start'] < r['load']]; print('위반 %d건' % len(bad))
            else:
                bad = [x for w in W if w['state'] == 'on' for v in VIEW for x in check_windows(base, w, v, b)]; R = bad; print('\n'.join(['위반 %d건' % len(bad)] + bad))
            b.close()
    if o.out: json.dump(R, open(o.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
