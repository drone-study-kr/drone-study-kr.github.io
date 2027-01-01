#!/usr/bin/env python3
"""우산노트 PWA 검사. 병합한 뒤의 저장소에서 돌린다(약 4분).

  python3 pwa/test_pwa.py                       병합한 저장소를 검사
  python3 pwa/test_pwa.py --old 옛저장소         옛 서비스 워커(v7.1)에서 넘어오는 길까지 검사
  python3 pwa/test_pwa.py --only card --shots 폴더

GitHub Pages 처럼 답하는 서버(max-age=600 · ETag · 304 · 구간 요청)를 이 파일이 직접 띄우고, 서버를 정말로 끊어 오프라인을 본다.
바깥 주소(GA · 유튜브)는 막는다. 실제 휴대폰의 설치 창은 여기서 확인할 수 없다.
"""
import argparse, asyncio, email.utils, gzip, hashlib, mimetypes, os, re, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--root', default=ROOT); ap.add_argument('--old'); ap.add_argument('--only', default=''); ap.add_argument('--shots')
args = ap.parse_args()
AND = 'Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
KAKAO = AND + ' KAKAOTALK 11.0.0'
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
mimetypes.add_type('application/geo+json', '.geojson'); mimetypes.add_type('font/woff2', '.woff2'); mimetypes.add_type('image/webp', '.webp')


class S:                      # 서버 상태: root 를 바꾸면 배포, down 이면 끊김, over 는 바꿔치기한 파일, log 는 받은 요청
    root, down, over, log = os.path.abspath(args.root), False, {}, []


class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def handle_one_request(self):
        try: super().handle_one_request()
        except (ConnectionError, ValueError): self.close_connection = True
    def do_GET(self):
        if S.down: self.close_connection = True; self.connection.close(); return
        u = urlsplit(self.path); p = unquote(u.path)
        S.log.append(self.path)
        f = os.path.normpath(S.root + p)
        if os.path.isdir(f): f = os.path.join(f, 'index.html')
        code = 200
        if p in S.over: b = S.over[p]
        elif f.startswith(S.root) and os.path.isfile(f): b = open(f, 'rb').read()
        elif os.path.isfile(f + '.html'): f += '.html'; b = open(f, 'rb').read()
        else: code = 404; f = os.path.join(S.root, '404.html'); b = open(f, 'rb').read()
        tag = '"%s"' % hashlib.md5(b).hexdigest()[:16]
        h = {'content-type': mimetypes.guess_type(f)[0] or 'application/octet-stream', 'cache-control': 'max-age=600', 'etag': tag, 'accept-ranges': 'bytes'}
        m = re.match(r'bytes=(\d+)-(\d*)', self.headers.get('range') or '')
        if code == 200 and self.headers.get('if-none-match') == tag: code, b = 304, b''
        elif m and code == 200:
            a, e = int(m[1]), int(m[2] or len(b) - 1); h['content-range'] = 'bytes %d-%d/%d' % (a, e, len(b)); code, b = 206, b[a:e + 1]
        elif re.search(r'\.(html|js|css|json|svg|geojson)$', f) and 'gzip' in (self.headers.get('accept-encoding') or ''): b = gzip.compress(b, 4); h['content-encoding'] = 'gzip'
        self.send_response(code)
        for k, v in h.items(): self.send_header(k, v)
        if code != 304: self.send_header('content-length', str(len(b)))
        self.end_headers()
        if self.command != 'HEAD': self.wfile.write(b)
    do_HEAD = do_GET


res = []
def ok(name, cond, more=''):
    res.append((bool(cond), name)); print('%s %s%s' % ('✅' if cond else '❌', name, ' · ' + str(more) if more != '' else ''), flush=True)


CACHES = """async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).map(r => r.url.slice(location.origin.length)); return o; }"""
INFO = "() => USAN_PWA.info()"


async def main():
    from playwright.async_api import async_playwright
    srv = ThreadingHTTPServer(('127.0.0.1', 0), H); srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    B = 'http://127.0.0.1:%d' % srv.server_address[1]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'], proxy=None)   # route() 로 막으면 브라우저 캐시까지 꺼져 저장 전략을 볼 수 없다
        async def ctx(ua=AND, size=(390, 844), lang='ko', init='', **k):
            c = await b.new_context(viewport=dict(width=size[0], height=size[1]), user_agent=ua, is_mobile=k.pop('mobile', True), has_touch=True, locale='ko-KR', **k)
            await c.add_init_script("try{localStorage.getItem('usan_lang')||localStorage.setItem('usan_lang','%s')}catch(e){};%s" % (lang, init))
            p = await c.new_page(); p.err = []; p.on('pageerror', lambda e: p.err.append(str(e)[:160]))
            return c, p
        want = lambda n: not args.only or args.only == n
        reset = lambda: (setattr(S, 'down', False), S.over.clear(), S.log.clear(), setattr(S, 'root', os.path.abspath(args.root)))

        if want('update'):
            print('\n■ 새 버전 적용')
            reset()
            new = S.root
            if args.old: S.root = os.path.abspath(args.old)
            c, p = await ctx()
            await p.goto(B + '/', wait_until='load'); await p.wait_for_function('navigator.serviceWorker.controller', timeout=30000)
            await p.wait_for_timeout(1500); before = list((await p.evaluate(CACHES)).keys())
            if args.old: S.root = new
            else: S.over['/sw.js'] = open(os.path.join(new, 'sw.js'), 'rb').read().replace(b"var VERSION = '8.0'", b"var VERSION = '8.0-next'")
            loads = []; p.on('load', lambda _: loads.append(1))
            await p.reload(wait_until='load')     # 배포 직후 10분 동안은 브라우저가 옛 HTML 을 다시 쓸 수 있어 새로고침으로 연다
            await p.evaluate('navigator.serviceWorker.getRegistration().then(r => r.update())')
            await p.wait_for_selector('.upw-toast', timeout=30000); await p.wait_for_timeout(3000)
            ok('알림이 뜨고, 누르기 전에는 저절로 새로 읽지 않음', len(loads) == 1, '옛 저장소 %s' % before)
            bx = await p.evaluate("() => [...document.querySelectorAll('.upw-toast .upw-b')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })")
            ok('[나중에] 와 [새 버전 적용] 의 크기가 같음', bx[0] == bx[1] and bx[0][1] >= 44, bx)
            if args.shots: await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000); await p.wait_for_timeout(800); await p.screenshot(path=args.shots + '/toast.png')
            await p.click('.upw-toast .upw-b:not(.upw-go)'); ok('[나중에] 로 닫힘', await p.locator('.upw-toast').count() == 0)
            await p.goto(B + '/', wait_until='load'); await p.wait_for_selector('.upw-toast', timeout=30000); loads.clear()
            await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000)
            await p.click('.upw-toast .upw-go'); await p.wait_for_event('load', timeout=30000); await p.wait_for_timeout(5500)
            i = await p.evaluate(INFO); ks = list((await p.evaluate(CACHES)).keys())
            ok('적용하면 한 번만 새로 읽고 새 워커가 켜짐', len(loads) == 1 and i['version'].startswith('8.0'), '버전 %s · 새로 읽기 %d회' % (i['version'], len(loads)))
            ok('이름이 다른 옛 저장소는 지워짐', all(k.endswith('-s8') for k in ks), ks)
            ok('적용 뒤에는 알림이 없음', await p.locator('.upw-toast').count() == 0); ok('pageerror 0', not p.err, p.err)
            await c.close()

        if want('offline'):
            print('\n■ 저장 전략과 오프라인 (작품으로 바로 들어온 첫 방문)')
            reset(); c, p = await ctx()
            await p.goto(B + '/exploration-map.html', wait_until='load', timeout=120000); await p.wait_for_timeout(16000)
            ca = await p.evaluate(CACHES); have = {u.split('?')[0] for v in ca.values() for u in v}
            used = set(await p.evaluate("() => performance.getEntriesByType('resource').filter(e => e.name.startsWith(location.origin)).map(e => new URL(e.name).pathname)"))
            miss = [u for u in used if u not in have and not re.search(r'\.(mp3|mp4)$', u)]
            ok('첫 방문에 부른 파일이 모두 저장됨', not miss, '%d개 · 빠진 것 %s' % (len(used), miss))
            ok('소리·영상·PDF 저장 0건', not [u for u in have if re.search(r'\.(mp3|mp4|pdf)$', u)])
            await p.close(); S.log.clear(); p = await c.new_page(); p.err = []; p.on('pageerror', lambda e: p.err.append(str(e)[:160]))
            await p.goto(B + '/exploration-map.html', wait_until='load', timeout=120000); await p.wait_for_timeout(9000)
            ver = [u for u in S.log if '?v=' in u]; html = [u for u in S.log if u.endswith('-map.html')]
            ok('두 번째 방문: HTML 은 서버에 물음(Network-First)', len(html) >= 1, html)
            ok('두 번째 방문: ?v= 파일은 서버 요청 0건(Cache-First)', not [u for u in ver if not u.startswith('/episodes')], '요청 전체 %d건 %s' % (len(S.log), S.log[:8]))
            S.log.clear(); g = '/assets/fx-modules/data/ottoman_1453_borders.geojson'
            await p.evaluate("async u => { await (await fetch(u)).json(); }", g); await p.wait_for_timeout(600); await p.evaluate("async u => { await (await fetch(u)).json(); }", g)
            ok('GeoJSON 은 Cache-First', S.log.count(g) <= 1 and g in {u for v in (await p.evaluate(CACHES)).values() for u in v}, '서버 요청 %d건' % S.log.count(g))
            i = await p.evaluate(INFO); ok('두 번 연 지도를 자주 본 지도로 기억', i['pins'] == ['/exploration-map.html'], i['pins'])
            # 새 배포: 지도를 열지 않고 홈에만 들른다
            src = open(os.path.join(S.root, 'exploration-map.html'), encoding='utf-8').read(); v = re.search(r'exploration/episode\.json\?v=(\w+)', src)[1]
            S.over['/exploration-map.html'] = src.replace(v, 'newbuild').replace('</title>', '</title><meta name="newbuild">', 1).encode()
            await p.goto(B + '/', wait_until='load'); await p.wait_for_timeout(1000)
            await p.evaluate("() => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; navigator.serviceWorker.controller.postMessage({ type: 'USAN_WARM', force: true }, [c.port2]); })")
            S.down = True
            await p.goto(B + '/exploration-map.html?scene=3', wait_until='load', timeout=120000); await p.wait_for_timeout(9000)
            ok('홈에만 들렀는데도 끊긴 뒤 새 판 지도가 열림(사전 저장)', await p.locator('meta[name=newbuild]').count() == 1)
            d = await p.evaluate("() => ({ boot: document.documentElement.classList.contains('us-boot'), cv: [...document.querySelectorAll('canvas')].some(c => c.width > 200 && c.getClientRects().length), play: !!document.getElementById('gvPlay') })")
            ok('끊긴 상태에서 지도 장면까지 그려짐', not d['boot'] and d['cv'] and d['play'], d); ok('끊긴 상태 pageerror 0', not p.err, p.err)
            if args.shots: await p.screenshot(path=args.shots + '/offline-map.png')
            await p.goto(B + '/', wait_until='load'); ok('끊긴 상태에서 홈이 열림', await p.locator('#astraFooter').count() == 1)
            await p.goto(B + '/exploration-map', wait_until='load'); ok('.html 없는 주소도 저장본으로 열림', await p.locator('meta[name=newbuild]').count() == 1)
            await p.goto(B + '/privacy.html', wait_until='load'); ok('연 적 없는 쪽은 오프라인 안내', await p.locator('#go').count() == 1)
            await c.close()

        if want('pin'):
            print('\n■ 저장 한도와 자주 본 지도')
            reset(); c, p = await ctx()
            await p.goto(B + '/', wait_until='load'); await p.wait_for_function('navigator.serviceWorker.controller', timeout=30000)
            for _ in range(2): await p.goto(B + '/blog/ko/' + sorted(x for x in os.listdir(S.root + '/blog/ko') if x.endswith('.html') and x != 'index.html')[0], wait_until='load'); await p.evaluate("() => navigator.serviceWorker.controller.postMessage({ type: 'USAN_KEEP', urls: [], visit: true })"); await p.wait_for_timeout(900)
            pin = (await p.evaluate("() => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data.pins); navigator.serviceWorker.controller.postMessage({ type: 'USAN_INFO' }, [c.port2]); })"))
            for q in sorted(x for x in os.listdir(S.root + '/blog/en') if x.endswith('.html'))[:28]: await p.goto(B + '/blog/en/' + q, wait_until='load')
            await p.wait_for_timeout(800); pg = (await p.evaluate(CACHES))['usan-pages-s8']
            ok('화면 저장은 24쪽까지, 자주 본 글과 홈은 남음', len(pg) <= 25 and len(pin) == 1 and pin[0] in pg and '/' in pg and '/offline.html' in pg, '%d쪽 · 고정 %s' % (len(pg), pin))
            await c.close()

        if want('card'):
            print('\n■ 설치 카드')
            FIRE = "window.__n=0;addEventListener('load',()=>setTimeout(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__n++;return Promise.resolve()};e.userChoice=Promise.resolve({outcome:window.__out||'dismissed'});dispatchEvent(e)},300));"
            async def card(ua, init='', **k):
                reset(); c, p = await ctx(ua, init=init, **k); await p.goto(B + '/', wait_until='load'); await p.wait_for_timeout(1500); return c, p, await p.locator('#usanInstall').count()
            c, p, n = await card(AND, FIRE); ok('안드로이드: 설치 신호가 오면 카드 한 장', n == 1)
            q = await p.evaluate("""() => { const c = document.getElementById('usanInstall'), r = c.getBoundingClientRect(), b = [...c.querySelectorAll('.upw-b')].map(e => { const x = e.getBoundingClientRect(); return [Math.round(x.width), Math.round(x.height), Math.round(x.top)]; });
              return { pos: getComputedStyle(c).position, next: c.nextElementSibling.id, b, fold: r.top > innerHeight, cls: performance.getEntriesByType('layout-shift').length }; }""")
            ok('본문을 덮지 않고 푸터 바로 위, 첫 화면 아래', q['pos'] == 'static' and q['next'] == 'astraFooter' and q['fold'], q)
            ok('[닫기] 와 [홈 화면에 추가] 가 같은 크기 같은 줄, 44px 이상', q['b'][0] == q['b'][1] and q['b'][0][1] >= 44, q['b'])
            await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000)
            await p.click('#usanInstall .upw-go'); await p.wait_for_timeout(500)
            off = await p.evaluate("() => (+localStorage.usannote_install_off_v1 - Date.now()) / 864e5")
            ok('추가를 누르면 브라우저 설치 창 1회, 거절하면 닫히고 30일 숨김', await p.evaluate('window.__n') == 1 and await p.locator('#usanInstall').count() == 0 and 29.9 < off <= 30, '%.2f일' % off)
            for day, exp in ((29.9, 0), (30.1, 1)):
                await p.evaluate("d => localStorage.setItem('usannote_install_off_v1', String(Date.now() + (30 - d) * 864e5))", day)
                await p.reload(wait_until='load'); await p.wait_for_timeout(1200); ok('닫은 지 %s일: %s' % (day, '다시 나옴' if exp else '나오지 않음'), await p.locator('#usanInstall').count() == exp)
            await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000)
            await p.click('#usanInstall .upw-b:not(.upw-go)'); ok('[닫기] 한 번에 닫힘', await p.locator('#usanInstall').count() == 0 and await p.evaluate("() => +localStorage.usannote_install_off_v1 > Date.now() + 29 * 864e5")); ok('pageerror 0', not p.err, p.err); await c.close()
            c, p, n = await card(AND); ok('안드로이드: 설치 신호가 없으면(이미 설치 등) 나오지 않음', n == 0); await c.close()
            c, p, n = await card(IOS); ok('iOS: 카드 한 장', n == 1)
            await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000); await p.click('#usanInstall .upw-go')
            ok('iOS: 누르면 공유 메뉴 세 단계 안내', await p.locator('#usanInstall .upw-steps li:visible').count() == 3, await p.locator('#usanInstall .upw-steps').inner_text()); await c.close()
            for name, u, i, k in (('카카오톡 안', KAKAO, FIRE, {}), ('PC', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36', FIRE, dict(mobile=False, size=(1440, 900))), ('앱으로 연 화면', IOS, "Object.defineProperty(navigator,'standalone',{value:true});", {})):
                c, p, n = await card(u, i, **k); ok('%s: 나오지 않음' % name, n == 0); await c.close()
            c, p = await ctx(AND, init=FIRE); await p.goto(B + '/ww1-map.html', wait_until='load', timeout=120000); await p.wait_for_timeout(2500); ok('작품 화면: 카드·알림 0개', await p.locator('#usanInstall,.upw-toast').count() == 0); await c.close()
            bad, FIT = [], """() => { const c = document.getElementById('usanInstall'), o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('가로 넘침'); const R = c.getBoundingClientRect(); if (R.left < 0 || R.right > innerWidth) o.push('카드 밖'); c.querySelectorAll('h2,p,li,button,b').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) o.push('잘림 ' + e.textContent.slice(0, 20)); });
              const lum = s => { const m = s.match(/[\\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
              const bg = getComputedStyle(c).backgroundColor; c.querySelectorAll('h2,.upw-p,.upw-l,.upw-n,li,.upw-b').forEach(e => { const s = getComputedStyle(e), g = e.classList.contains('upw-go') ? s.backgroundColor : bg, a = lum(s.color), b = lum(g), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (k < 4.5) o.push('대비 ' + k.toFixed(2) + ' ' + e.className); }); return o; }"""
            for l in LANGS:
                for size in ((320, 640), (390, 844), (844, 390)):
                    for th in ('light', 'dark'):
                        c, p, n = await card(IOS, "try{localStorage.setItem('usan_theme','%s')}catch(e){}" % th, size=size, lang=l)
                        await p.wait_for_function("!document.getElementById('usanSplash')", timeout=60000); await p.evaluate("() => document.querySelector('#usanInstall .upw-go').scrollIntoView({ block: 'center' })")
                        if args.shots and size == (390, 844): await p.wait_for_timeout(2600); await p.locator('#usanInstall').screenshot(path='%s/card-%s-%s.png' % (args.shots, l, th))
                        bad += ['%s %s %s: %s' % (l, size, th, x) for x in await p.evaluate(FIT)]
                        await p.click('#usanInstall .upw-go'); await p.wait_for_timeout(150); bad += ['%s %s %s 안내: %s' % (l, size, th, x) for x in await p.evaluate(FIT)]
                        if args.shots and size == (390, 844) and th == 'light': await p.locator('#usanInstall').screenshot(path='%s/steps-%s.png' % (args.shots, l))
                        await c.close()
            ok('5개국어 × 3화면 × 2테마 × 안내 펼침: 넘침·잘림 0, 글자 대비 4.5:1 이상', not bad, bad[:8])
        await b.close()
    n = sum(not x for x, _ in res); print('\n%d개 검사 · 실패 %d개' % (len(res), n)); sys.exit(1 if n else 0)

asyncio.run(main())
