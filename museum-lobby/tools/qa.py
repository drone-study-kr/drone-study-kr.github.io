#!/usr/bin/env python3
"""디지털 박물관 로비 검사. 저장소 맨 위에서: python3 museum-lobby/tools/qa.py
진짜 키보드·마우스·터치로 걷고 누른다. 끝나면 captures/ 에 화면을 남기고, 하나라도 어긋나면 1 로 끝난다.
중앙 전시 12점은 tools/qa_exhibits.py 가 따로 본다."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'museum-lobby/captures'); os.makedirs(CAP, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/museum-lobby/'
bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info != '' else ''), flush=True)
    if not v: bad.append(name)

OVER = """()=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').filter(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width&&r.height&&c.visibility!=='hidden'&&+c.opacity>.05});
 const P=[...q('#h1'),...q('#sub'),...q('.usn-gear-b'),...q('.usn-find-b'),...q('#stick'),...q('.usn-wm'),...q('#card'),...q('#hint'),...q('#perf')],o=[];
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=P[i].getBoundingClientRect(),b=P[j].getBoundingClientRect(),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1)o.push((P[i].id||P[i].className)+'×'+(P[j].id||P[j].className))}
 const cut=q('#h1,#zones button span,#cT,#cO,.lb-pan b,.lb-pan button').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.id||e.textContent);
 return {o,cut,x:document.documentElement.scrollWidth-innerWidth}}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, q='', **k):
        touch = k.pop('touch', False); c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        # 바깥 통계 서버는 검사 환경에서 막혀 있어 빈 답으로 대신한다
        c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e))); pg.on('console', lambda m: pg.errs.append('console ' + m.text) if m.type == 'error' else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None); pg.on('requestfailed', lambda r: pg.errs.append('failed ' + r.url) if r.failure and 'ABORTED' not in r.failure else None)
        pg.goto(URL + '?lang=ko&' + q); pg.wait_for_function('window.LOBBY&&!document.getElementById("usLoader")&&(!LOBBY.ex||LOBBY.ex.ready)', timeout=170000); pg.wait_for_timeout(700); return pg
    st = lambda pg: pg.evaluate('LOBBY.state()')
    def rest(pg): pg.wait_for_timeout(250); pg.wait_for_function('!LOBBY.state().go', timeout=120000); pg.wait_for_timeout(1800)
    shot = lambda pg, f: pg.screenshot(path=os.path.join(CAP, f + '.jpg'), type='jpeg', quality=86)
    def turn(pg, want):  # 눈길을 돌리는 데 쓰는 진짜 끌기가 아니라, 정해진 자리에서 시작하기 위한 준비
        pg.evaluate(f'LOBBY.jump({want})'); pg.wait_for_timeout(500)

    print('\n■ 1440×900 (PC)'); pg = page(1440, 900, 'gfx=ultra')
    ok('공개작 29편, 구역 6개, 시험 공개작 0편', pg.evaluate('[LOBBY.works.length,LOBBY.zones.length,LOBBY.works.filter(w=>/storm-sea/.test(w.id)).length].join()') == '29,6,0')
    ok('구역 색 = theme-map.json 6색', pg.evaluate("fetch('../assets/theme-map.json').then(r=>r.json()).then(m=>{const s=new Set(Object.values(m.categories).map(c=>c.color));return LOBBY.zones.every(z=>s.has(z.color))&&new Set(LOBBY.zones.map(z=>z.color)).size===6&&LOBBY.works.every(w=>Object.values(m.categories).some(c=>c.color===w.color&&c.works.includes(w.id)))})"))
    r0 = pg.evaluate('LOBBY.hall.spin.rotation.y'); pg.wait_for_timeout(900); ok('지구본이 돈다', pg.evaluate('LOBBY.hall.spin.rotation.y') > r0)
    shot(pg, 'pc-1440x900-hall'); a = st(pg)
    pg.focus('#gl'); pg.keyboard.down('d'); pg.wait_for_function('a=>Math.abs(LOBBY.state().x-a[0])+Math.abs(LOBBY.state().z-a[1])>.5', arg=[a['x'], a['z']], timeout=30000); pg.keyboard.up('d'); pg.wait_for_timeout(600); c = st(pg); ok('D 키로 옆걸음', abs(c['x'] - a['x']) + abs(c['z'] - a['z']) > .5)
    pg.keyboard.down('w'); pg.wait_for_timeout(1800); pg.keyboard.up('w'); pg.wait_for_timeout(500); e = st(pg); ok('W 키로 전진', (e['x']**2 + e['z']**2) < (c['x']**2 + c['z']**2)); pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(1200); pg.keyboard.up('ArrowDown'); pg.wait_for_timeout(400); g = st(pg); ok('↓ 키로 후진', (g['x']**2 + g['z']**2) > (e['x']**2 + e['z']**2))
    pg.mouse.move(800, 500); pg.mouse.down(); pg.mouse.move(600, 460, steps=6); pg.mouse.up(); h = st(pg); ok('끌어서 둘러보기', abs(h['yaw'] - g['yaw']) > .1)
    turn(pg, '0,-5,Math.PI,0'); pg.keyboard.down('w'); pg.wait_for_timeout(4200); pg.keyboard.up('w'); q = st(pg); ok('지구본 단을 뚫고 지나가지 않는다', (q['x']**2 + q['z']**2)**.5 > 3.6, round((q['x']**2 + q['z']**2)**.5, 2))
    turn(pg, '0,9,Math.PI,0'); pg.keyboard.down('Shift'); pg.keyboard.down('w'); pg.wait_for_timeout(5000); pg.keyboard.up('w'); pg.keyboard.up('Shift'); q = st(pg); ok('벽을 뚫고 지나가지 않는다', q['z'] < 14.2, round(q['z'], 2))
    pg.click('#zones button:nth-child(2)'); rest(pg); ok('구역 칩 → 그 벽 앞으로', st(pg)['zone'] == 1); shot(pg, 'pc-1440x900-war')
    x, y, _ = pg.evaluate("LOBBY.screen('roman-empire-map')"); pg.mouse.move(x, y); pg.wait_for_timeout(300); ok('포스터 위에서 손 모양', pg.evaluate("document.getElementById('gl').classList.contains('hit')")); pg.mouse.click(x, y); rest(pg)
    ok('포스터 클릭 → 로마 제국 카드', pg.inner_text('#cT') == '로마 제국' and pg.is_visible('#card')); ok('카드에 연도·소개·그림', bool(pg.inner_text('#cY')) and len(pg.inner_text('#cD')) > 10 and pg.evaluate("document.getElementById('cI').naturalWidth>100")); shot(pg, 'pc-1440x900-card')
    u0 = pg.url; pg.go_back(); pg.wait_for_timeout(500); ok('뒤로 가기 = 카드만 닫힘(S23)', pg.url == u0 and not pg.is_visible('#card'))
    pg.click('#zones button:nth-child(4)'); rest(pg); x, y, _ = pg.evaluate("LOBBY.screen('money-power-map',true)"); pg.mouse.click(x, y); rest(pg); ok('미니 모형 클릭 → 카드', pg.inner_text('#cT') == '돈의 권력 이동사'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(300); ok('→ 키로 다음 작품', pg.inner_text('#cT') != '돈의 권력 이동사'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); ok('Esc 로 닫기', not pg.is_visible('#card'))
    pg.click('.usn-gear-b'); pg.wait_for_timeout(700); pg.click('#nightSw'); pg.wait_for_timeout(600); shot(pg, 'pc-1440x900-gear'); pg.wait_for_function('LOBBY.state().nk===1', timeout=120000); ok('⚙ 패널의 밤의 서재 스위치', st(pg)['night'])
    turn(pg, '-6.3,-10.9,Math.PI*7/6,.05'); pg.keyboard.press('Escape'); pg.wait_for_timeout(4500); shot(pg, 'pc-1440x900-night'); pg.focus('#gl'); pg.keyboard.press('l'); pg.wait_for_timeout(300); ok('L 키로 관람 조명', not st(pg)['night'])
    turn(pg, '-5.2,9,Math.atan2(-5.2+6.85,9-11.86),-.2'); d = pg.evaluate("(()=>{const v=LOBBY.hall.desk.hit.getWorldPosition(LOBBY.cam.position.clone()).project(LOBBY.cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})()"); pg.mouse.click(*d); pg.wait_for_timeout(300); ok('책상 등을 눌러도 조명이 바뀐다', st(pg)['night']); pg.keyboard.press('l')
    turn(pg, '0,-10,Math.PI,0'); pg.mouse.click(720, 400); pg.wait_for_timeout(3500); ok('지구본 클릭 → 아무 작품으로', pg.is_visible('#card')); rest(pg); pg.keyboard.press('Escape')
    bads = []
    for w in pg.evaluate('LOBBY.works.map(w=>w.id)'):
        pg.evaluate('i=>LOBBY.open(LOBBY.by[i])', w); pg.wait_for_function("document.getElementById('cI').complete", timeout=20000); r = pg.evaluate("async()=>{const o=document.getElementById('cO'),i=document.getElementById('cI'),r=await fetch(o.href,{method:'HEAD'});return [r.status,i.naturalWidth,document.getElementById('cT').textContent,document.getElementById('cD').textContent.length]}")
        if r[0] != 200 or not r[1] or not r[2] or not r[3]: bads.append((w, r))
    ok('29편 모두 카드·그림·주소 200', not bads, bads or ''); ok('구경한 작품 수를 센다', '29편 중 29편' in pg.inner_text('#sub')); rest(pg)
    pg.evaluate("LOBBY.open(LOBBY.by['stardust-3d'])"); rest(pg)
    with pg.expect_navigation(wait_until='commit'): pg.click('#cO')
    ok('바로 열기 → 작품 화면', 'specials/stardust-3d.html?lang=ko' in pg.url, pg.url.split('/', 3)[3]); ok('JS 오류 0 · 실패 요청 0', not [e for e in pg.errs if 'stardust' not in e], pg.errs[:4] or ''); pg.context.close()

    print('\n■ 390×844 (휴대폰, 터치)'); pg = page(390, 844, 'gfx=std', touch=True, device_scale_factor=2); cdp = pg.context.new_cdp_session(pg)
    T = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    ok('조이스틱이 보인다', pg.is_visible('#stick')); shot(pg, 'mobile-390x844-hall'); r = pg.evaluate("(()=>{const r=document.getElementById('stick').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); a = st(pg)
    T('touchStart', [(1, *r)]); T('touchMove', [(1, r[0], r[1] - 45)]); pg.wait_for_timeout(1500); c = st(pg); ok('조이스틱으로 전진', (c['x']**2 + c['z']**2) < (a['x']**2 + a['z']**2) - 1)
    T('touchStart', [(1, r[0], r[1] - 45), (2, 300, 500)]); T('touchMove', [(1, r[0], r[1] - 45), (2, 240, 500)]); T('touchMove', [(1, r[0], r[1] - 45), (2, 180, 500)]); pg.wait_for_timeout(300); e = st(pg); ok('걸으면서 다른 손가락으로 둘러보기', abs(e['yaw'] - c['yaw']) > .1); T('touchEnd', []); pg.wait_for_timeout(1600); f = st(pg); pg.wait_for_timeout(500); g = st(pg); ok('손을 떼면 멈춘다', abs(f['x'] - g['x']) + abs(f['z'] - g['z']) < .05)
    turn(pg, '-6.3,-10.9,Math.PI*7/6,-.3'); a = st(pg); pg.touchscreen.tap(330, 640); rest(pg); c = st(pg); ok('바닥을 누르면 그곳으로 걸어간다', abs(a['x'] - c['x']) + abs(a['z'] - c['z']) > .5)
    pg.touchscreen.tap(*pg.evaluate("(()=>{const r=document.querySelector('#zones button:nth-child(2)').getBoundingClientRect();return [r.x+20,r.y+15]})()")); rest(pg); shot(pg, 'mobile-390x844-war'); x, y, _ = pg.evaluate("LOBBY.screen('roman-empire-map')"); pg.touchscreen.tap(x, y); rest(pg); ok('포스터 탭 → 카드', pg.inner_text('#cT') == '로마 제국'); shot(pg, 'mobile-390x844-card')
    s = pg.evaluate("[...document.querySelectorAll('#cA button,#cO,#cX,#home')].map(e=>{const r=e.getBoundingClientRect();return Math.min(r.width,r.height)})"); ok('누르는 자리 44px 이상', min(s) >= 44, min(s)); ok('카드가 포스터를 가리지 않는다', pg.evaluate("LOBBY.screen('roman-empire-map')[1]<document.getElementById('card').getBoundingClientRect().top")); o = pg.evaluate(OVER); ok('카드 화면 겹침 0', not o['o'], o['o'] or '')
    pg.touchscreen.tap(*pg.evaluate("(()=>{const r=document.getElementById('cX').getBoundingClientRect();return [r.x+22,r.y+22]})()")); pg.wait_for_timeout(400); ok('× 로 닫기', not pg.is_visible('#card'))
    pg.evaluate("LOBBY.jump(-6.3,-10.9,Math.PI*7/6,.05)"); g = pg.evaluate("(()=>{const r=document.querySelector('.usn-gear-b').getBoundingClientRect();return [r.x+15,r.y+15]})()"); pg.touchscreen.tap(*g); pg.wait_for_timeout(700); ok('⚙ 패널이 화면 안에 있다', pg.evaluate("(()=>{const r=document.querySelector('.lb-pan').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()")); q = pg.evaluate("(()=>{const r=document.getElementById('nightSw').getBoundingClientRect();return [r.x+26,r.y+22]})()"); pg.touchscreen.tap(*q); pg.wait_for_timeout(500); shot(pg, 'mobile-390x844-gear'); ok('밤의 서재 켜짐', st(pg)['night']); pg.wait_for_function('LOBBY.state().nk===1', timeout=120000); pg.wait_for_timeout(5200); shot(pg, 'mobile-390x844-night')
    ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4] or ''); pg.context.close()

    print('\n■ 다른 화면과 5개국어')
    for w, h, t in ((390, 844, True), (844, 390, True), (1440, 900, False), (360, 780, True)):
        for l in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
            pg = page(w, h, 'gfx=eco&perf=1&work=first-ocean-crossings-3d', touch=t) if l == 'ko' else pg
            if l != 'ko': pg.evaluate("l=>{const i=['ko','en','ja','zh-TW','zh-CN'].indexOf(l);document.querySelectorAll('.lb-seg')[1].children[i].click()}", l); pg.wait_for_timeout(350)
            o = pg.evaluate(OVER); ok(f'{w}×{h} {l}: 겹침·잘림·가로 넘침 0', not o['o'] and not o['cut'] and o['x'] <= 0 and pg.evaluate('document.documentElement.lang') == l, o if o['o'] or o['cut'] or o['x'] > 0 else '')
        if w == 844: shot(pg, 'mobile-844x390-card')
        ok(f'{w}×{h} JS 오류 0', not pg.errs, pg.errs[:3] or ''); pg.context.close()
    for w, h in ((768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (2560, 1440)):  # S38 여러 화면
        pg = page(w, h, 'gfx=eco'); o = pg.evaluate(OVER); pg.evaluate("LOBBY.open(LOBBY.by['money-power-map'])"); pg.wait_for_timeout(900); q = pg.evaluate(OVER); f = pg.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight})()")
        ok(f'{w}×{h}: 겹침·잘림·가로 넘침 0, 3D 가 화면을 채운다', f and not (o['o'] or o['cut'] or q['o'] or q['cut']) and o['x'] <= 0 and q['x'] <= 0 and not pg.errs, '' if f and not (o['o'] or q['o'] or o['cut'] or q['cut'] or pg.errs) else (o, q, f, pg.errs[:2])); pg.context.close()
    pg = page(1440, 900, 'clean=1&gfx=eco'); ok('?clean=1 에 조작 요소 0, 서명만', pg.evaluate("!['#top','#zones','#stick','.usn-gear','#hint','#card'].some(s=>{const e=document.querySelector(s);return e&&getComputedStyle(e).display!=='none'})&&getComputedStyle(document.querySelector('.usn-wm')).display!=='none'")); pg.context.close()
    pg = page(390, 844, 'gfx=eco', touch=True, reduced_motion='reduce'); r0 = pg.evaluate('LOBBY.hall.spin.rotation.y'); pg.wait_for_timeout(800); ok('동작 줄이기: 지구본 정지', pg.evaluate('LOBBY.hall.spin.rotation.y') == r0); ok('동작 줄이기 JS 오류 0', not pg.errs, pg.errs[:3] or ''); pg.context.close()
    c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page(); er = []; c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, body='')); pg.on('pageerror', lambda e: er.append(str(e))); pg.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}"); pg.goto(URL + '?lang=ko'); pg.wait_for_selector('#lB a', timeout=60000); ok('WebGL 이 없으면 작품 29편 목록', pg.evaluate("document.querySelectorAll('#lB a').length") == 29 and not er, er[:2] or '')
    for w, h in ((390, 844), (844, 390), (600, 900), (1440, 900)):
        pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(300); ok(f'{w}×{h}: 목록이 서명과 안내 글을 덮지 않는다', pg.evaluate("(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),l=r('#list');return l.bottom<=r('.usn-wm').top+1&&l.top>=r('#fail p').bottom&&l.height>90})()"))
    c.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
