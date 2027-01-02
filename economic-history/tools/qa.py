#!/usr/bin/env python3
"""화면 검사. 저장소 맨 위에서: python3 economic-history/tools/qa.py [--shots]   하나라도 어긋나면 1 로 끝난다
① 세 화면(390×844 · 844×390 · 1440×900) × 5개국어 × (첫 화면 · 장면 33 · 길목 4 · 출처 창 · ⚙): 겹침 · 잘림 · 가로 넘침 · JS 오류 · 4xx 0, 지도 상자와 글 상자가 움직이지 않는다
② 경로: 장면마다 보이는 선 = 자료의 선, 아직 오지 않은 선과 운하는 안 보인다, 화살촉이 길이 나아가는 쪽과 25도 안(M05 ③), 돈의 권력 지도와 좌표가 같다
③ 재생 · 멈춤 · 키보드 · 손가락 · 연도 축 · 이어 보기 링크 ④ 뒤로 가기(S23) · clean · 3D 없는 기기 · 주소 ⑤ 태블릿 · 폴드 · 노트북 · 와이드 ⑥ 로딩 화면 캡처(H11, 눈으로 본다)"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'economic-history/captures'); SHOT = '--shots' in sys.argv
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/'; URL = BASE + 'economic-history/'; LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'); bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None, {}) else ''), flush=True)
    if not v: bad.append(name)
MEASURE = """()=>{const seen=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const c=getComputedStyle(x);if(x.hidden||c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},q=s=>[...document.querySelectorAll(s)].filter(seen),nm=e=>(e.id||e.className||e.tagName)+':'+e.textContent.trim().slice(0,16),o=[];
const clip=e=>{let r=e.getBoundingClientRect(),b={l:r.left,t:r.top,r:r.right,b:r.bottom};for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){if(getComputedStyle(p).overflow!=='visible'){const z=p.getBoundingClientRect();b={l:Math.max(b.l,z.left),t:Math.max(b.t,z.top),r:Math.min(b.r,z.right),b:Math.min(b.b,z.bottom)}}}return b};
const P=[...q('#home'),...q('#h1'),...q('#sub'),...q('#key span'),...q('.usn-find-b'),...q('.usn-gear-b'),...q('.lb'),...q('#cps .chip'),...q('#eras .chip'),...q('#bar button'),...q('#when'),...q('#cnt'),...q('#axis'),...q('#tT'),...q('#tB'),...q('.usn-wm')];
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=clip(P[i]),b=clip(P[j]),w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>1&&h>1)o.push(nm(P[i])+' × '+nm(P[j])+' '+Math.round(w)+'×'+Math.round(h))}
const cut=q('#h1,#sub,#when,#cnt,.chip,#tT,#key span,.lb,.go,.hb,.hb span,.hb b,.bars div').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(nm);if(document.querySelector('#tB').scrollWidth>document.querySelector('#tB').clientWidth+1)cut.push('#tB');
const out=q('#h1,#sub,#key span,.lb,.usn-wm,.usn-gear-b,#panel,#src').filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(nm);const B=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join()};
return {o,cut,out,x:document.documentElement.scrollWidth-innerWidth,box:[B('#stage'),B('#bar'),B('#axis'),B('#txt'),B('.usn-wm')].join(' '),lb:q('.lb').length,body:q('#tB p').length,nan:/NaN|undefined|null|\\{\\w+:/.test(document.body.innerText)}}"""
# 지금 그림에 실제로 켜진 선을 점 자료에서 읽는다
DRAWN = "(()=>{const a=ECO.G.models.children[0].geometry.attributes.aA,o={};for(const k in ECO.F.span){const v=a.getX(ECO.F.span[k][0]);if(v>0)o[k]=+v.toFixed(2)}return o})()"
ARROW = """(()=>{const G=ECO.G,T=THREE,R=[];for(const L of ECO.F.list){const V=L.V,e=V[V.length-1],P=v=>G.project(v);if(L.bare)continue;const c=e.clone().normalize();G.pose.lon=Math.atan2(-c.z,c.x)*180/Math.PI;G.pose.lat=Math.asin(c.y)*180/Math.PI;G.pose.d=.6;G.pose.pitch=0;G.place();const a=P(e),b=P(e.clone().addScaledVector(L.dir,.004));let i=V.length-1,len=0,q=V[i].clone();while(i>0&&len<.02){const h=V[i].distanceTo(V[i-1]);q=V[i].clone().lerp(V[i-1],Math.min(1,(.02-len)/h));len+=h;i--}const p=P(q),x=Math.atan2(b[1]-a[1],b[0]-a[0]),y=Math.atan2(a[1]-p[1],a[0]-p[0]);let g=Math.abs(x-y)*180/Math.PI;if(g>180)g=360-g;R.push([L.id,Math.round(g)])}return R})()"""
def clean(r): return not r['o'] and not r['cut'] and not r['out'] and r['x'] <= 0 and not r['nan'] and r['body'] > 0
def why(r): return {k: r[k][:4] if isinstance(r[k], list) else r[k] for k in ('o', 'cut', 'out', 'x', 'nan') if r[k]}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, q='', touch=False, init=None, wait=True, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        if init: pg.add_init_script(init)
        c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))   # 바깥 통계 서버는 빈 답으로 대신한다
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e)[:300])); pg.on('console', lambda m: pg.errs.append('console ' + m.text[:300]) if m.type == 'error' or m.text.startswith('eco') else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pg.goto(URL + '?' + q, wait_until='load' if wait else 'commit')
        if wait: pg.wait_for_function('!document.getElementById("usLoader")&&document.documentElement.classList.contains("ready")', timeout=120000); rest(pg)
        return pg
    def rest(pg, ms=250): pg.wait_for_timeout(80); pg.wait_for_function('ECO.idle()', timeout=90000); pg.wait_for_timeout(ms)
    shot = lambda pg, f: SHOT and (pg.wait_for_timeout(900), pg.screenshot(path=os.path.join(CAP, f), type='jpeg', quality=84))
    SH = {-1: '0-start', 2: '1-voc', 5: '2-silver', 11: '3-rail', 13: '4-suez', 20: '5-crash', 23: '6-dollar', 25: '7-oil', 31: '8-chokepoints'}
    for w, h, touch in ((390, 844, True), (844, 390, True), (1440, 900, False)):
        print(f'\n■ {w}×{h}'); pg = page(w, h, 'lang=ko', touch, reduced_motion='reduce'); N = pg.evaluate('ECO.EV.length'); CP = pg.evaluate('Object.keys(ECO.CP)')
        for l in LANGS:
            pg.evaluate('l=>ECO.lang(l)', l); Q, box = [], set()
            for v in list(range(-1, N)) + CP:
                pg.evaluate('v=>typeof v==="string"?ECO.point(v):ECO.pick(v)', v); rest(pg, 120); r = pg.evaluate(MEASURE); box.add(r['box'])
                if not clean(r) or not r['lb']: Q.append([v if isinstance(v, str) else v + 1, why(r), r['lb']])
                if l == 'ko' and v in SH: shot(pg, f'{w}x{h}-{SH[v]}.jpg')
            ok(f'{l}: 화면 {N + 1 + len(CP)}가지에서 겹침 · 잘림 · 넘침 0, 이름표 있음', not Q, Q[:4]); ok(f'{l}: 지구본 · 재생 바 · 축 · 글 · 서명 상자가 움직이지 않는다', len(box) == 1, sorted(box)[:3] if len(box) > 1 else '')
            pg.evaluate('ECO.sources("choke")'); pg.wait_for_timeout(150); z = pg.evaluate("(()=>{const b=document.getElementById('sB');return [b.scrollWidth-b.clientWidth,b.querySelectorAll('li').length,!!b.querySelector('.hit'),[...b.querySelectorAll('li')].every(e=>e.textContent.trim().length>8)]})()"); ok(f'{l}: 출처 창', z[0] == 0 and z[1] > 35 and z[2] and z[3], z)
            pg.keyboard.press('Escape'); pg.wait_for_timeout(150); ok(f'{l}: Esc 로 닫힌다', not pg.is_visible('#src'))
        pg.click('.usn-gear-b'); pg.wait_for_timeout(700); ok('⚙ 패널이 열린다', pg.is_visible('.oe-pan') and pg.evaluate("document.querySelector('.oe-pan').scrollWidth<=document.querySelector('.oe-pan').clientWidth")); ok('오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 경로'); pg = page(1440, 900, 'lang=ko', reduced_motion='reduce'); Q = []; S = json.load(open(os.path.join(ROOT, 'economic-history/data/story.json'), encoding='utf-8')); flat = [(k, s) for k, e in enumerate(S['eras']) for s in e['steps']]; old = pg.evaluate('Object.values(ECO.LN).filter(l=>l.old).map(l=>l.id)')
    for i, (era, s) in enumerate(flat):
        want = {}; j = i
        while flat[j][1].get('keep') != 0 and j and flat[j - 1][0] == era: j -= 1
        for k in range(j, i + 1):
            for x in flat[k][1]['lanes']: want[x] = .34 if x in old else 1 if k == i else .5
        pg.evaluate('i=>ECO.pick(i)', i); got = pg.evaluate(DRAWN); pins = pg.evaluate('ECO.vis().filter(q=>q.cp).map(q=>q.cp)')
        if got != want: Q.append([s['id'], got, want])
        if ('suez' in pins) != (s['d'] >= '1869-11') or ('panama' in pins) != (s['d'] >= '1914-08'): Q.append([s['id'], pins])
    ok('장면 33: 그린 선 = 자료의 선, 오지 않은 해의 선과 운하는 보이지 않는다', not Q, Q[:3]); z = pg.evaluate(ARROW); ok(f'화살촉 {len(z)}개가 길의 방향과 25도 안', all(a <= 25 for _, a in z), sorted(z, key=lambda q: -q[1])[:3]); z = pg.evaluate("(()=>{let g=0;for(const L of ECO.F.list){const s=ECO.F.span[L.id];if(s[1]-s[0]<4)g++}return g})()"); ok('점이 모자란 선 0', z == 0, z)
    e = json.load(open(os.path.join(ROOT, 'episodes/money-power/episode.json'), encoding='utf-8')); pins = {q['id']: q['ll'] for s in e['scenes'] for q in s['pins']}; z = pg.evaluate('Object.fromEntries(Object.values(ECO.PL).map(p=>[p.id,p.ll]))'); ok(f"돈의 권력 지도와 같은 곳 {sum('from' in v for v in S['places'].values())}개의 좌표가 같다", all(z[k] == pins[v['from']] for k, v in S['places'].items() if 'from' in v)); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 조작'); pg = page(1440, 900, 'lang=ko'); pg.click('#pl'); rest(pg); ok('▶ → 첫 장면부터 재생', pg.evaluate('ECO.S.play&&ECO.S.i===0') and pg.get_attribute('#pl', 'aria-label') == '일시정지'); pg.evaluate('ECO.S.left=.05'); pg.wait_for_timeout(1500); ok('시간이 되면 다음 장면으로 넘어간다', pg.evaluate('ECO.S.i') == 1 and pg.evaluate('ECO.S.play')); pg.click('#pl'); a = pg.evaluate('ECO.S.left'); pg.wait_for_timeout(700); ok('⏸ 로 멈추면 그 장면에 머문다', pg.evaluate('ECO.S.left') == a and pg.evaluate('ECO.S.i') == 1 and pg.get_attribute('#pl', 'aria-label') == '재생')
    pg.click('#pl'); ok('다시 ▶ 를 누르면 같은 장면에서 잇는다', pg.evaluate('ECO.S.i') == 1); pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); ok('화면을 벗어나면 멈춘다', not pg.evaluate('ECO.S.play')); pg.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"); ok('돌아와도 스스로 재생하지 않는다', not pg.evaluate('ECO.S.play')); pg.evaluate('ECO.pick(32);ECO.play(true)'); rest(pg); ok('끝에서 ▶ 는 처음부터', pg.evaluate('ECO.S.i') == 0); z = pg.evaluate('(()=>{const r=[];for(let i=0;i<33;i++){ECO.pick(i);r.push(ECO.dwell())}return [Math.min(...r),Math.max(...r)]})()'); ok('장면마다 6 ~ 17초', z[0] >= 6 and z[1] <= 17, z)
    pg.click('#eras [data-e="4"]'); rest(pg); ok('시대 칩 → 그 시대의 첫 장면', pg.inner_text('#when') == '1929년 10월 28일'); pg.focus('#axis'); pg.keyboard.press('ArrowRight'); ok('축에서 방향키로 장면을 옮긴다', pg.evaluate('ECO.S.i') == 16 and '1930년' in pg.get_attribute('#axis', 'aria-valuetext')); r = pg.evaluate("(()=>{const r=document.getElementById('axis').getBoundingClientRect(),c=[...document.querySelectorAll('#axis text')].find(e=>e.textContent==='1500').getBoundingClientRect();return [c.x+c.width/2,r.y+10]})()"); pg.mouse.click(*r); rest(pg); ok('축을 누르면 가까운 해의 장면으로', pg.evaluate('ECO.S.i') == 0, pg.evaluate('ECO.S.i'))
    pg.evaluate('ECO.pick(13)'); rest(pg); x, y = pg.evaluate("(()=>{const q=ECO.PINS.find(q=>q.cp==='suez'),r=document.getElementById('gl').getBoundingClientRect();return [q.p[0]+r.x,q.p[1]+r.y]})()"); pg.mouse.click(x, y); rest(pg); ok('지구본의 수에즈를 누르면 길목 카드', pg.inner_text('#tT') == '수에즈 운하' and pg.evaluate("document.querySelectorAll('.bars div').length") == 11); z = pg.evaluate("[...document.querySelectorAll('#tB .go')].map(e=>e.textContent)"); ok('길목 카드에서 그 길목이 나온 장면으로 간다', len(z) >= 4, z[:2]); pg.click('#tB .go'); rest(pg); ok('장면으로 돌아왔다', pg.evaluate('ECO.S.cp') == '' and pg.evaluate('ECO.S.i') == 13)
    L = pg.evaluate("(()=>{const o=[];for(let i=0;i<33;i++){ECO.pick(i);const a=document.querySelector('#tB a.go');if(a)o.push([ECO.EV[i].money,a.href,a.textContent])}return o})()"); ok('이어 보기 링크가 그 장면 번호와 언어를 가리킨다', len(L) >= 8 and all(u == f'{BASE}money-power-map.html?scene={k}&lang=ko' for k, u, _ in L), L[:1]); m = b.new_context(viewport={'width': 1440, 'height': 900}); m.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body='')); q = m.new_page(); E = []; q.on('pageerror', lambda e: E.append(str(e)[:200])); q.goto(f'{BASE}money-power-map.html?scene=7&lang=en', wait_until='load'); q.wait_for_function("window.USN&&document.body.innerText.includes('Nixon')", timeout=90000); ok('돈의 권력 지도가 7장 · 영어로 열린다', not E, E); m.close()
    a = pg.evaluate('ECO.G.pose.lon'); pg.mouse.move(300, 450); pg.mouse.down(); pg.mouse.move(200, 450, steps=5); pg.mouse.up(); ok('끌면 지구가 돈다', abs(pg.evaluate('ECO.G.pose.lon') - a) > .2); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    pg = page(390, 844, 'lang=ko&scene=1', True); pg.tap('#nx'); rest(pg); ok('손가락: 다음 장면', pg.inner_text('#when') == '1511년'); pg.tap('.ref'); pg.wait_for_timeout(300); ok('번호를 누르면 그 출처가 열린다', pg.is_visible('#src') and pg.evaluate("!!document.querySelector('#sB .hit')")); pg.go_back(); pg.wait_for_timeout(500); ok('뒤로 가기 = 창만 닫힌다(S23)', not pg.is_visible('#src') and '/economic-history/' in pg.url)
    small = pg.evaluate("[...document.querySelectorAll('.chip,#home,#bar button,.go,#axis,.usn-gear-b,.usn-find-b')].filter(e=>{const r=e.getBoundingClientRect(),b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute'?Math.max(0,-parseFloat(b.top)||0)*2:0;return r.width&&r.height+x<40}).length"); ok('누르는 자리 40px 이상', small == 0, small); pg.context.close()
    print('\n■ 다른 화면 크기')
    for w, h in ((360, 740), (768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (2560, 1440), (740, 360)):
        Q = []
        for l in ('ko', 'en'):
            pg = page(w, h, 'lang=' + l, w < 900, reduced_motion='reduce')
            for v in (-1, 5, 13, 23, 31, 32, 'panama'): pg.evaluate('v=>typeof v==="string"?ECO.point(v):ECO.pick(v)', v); rest(pg); r = pg.evaluate(MEASURE); (Q.append([l, v, why(r)]) if not clean(r) else None)
            pg.context.close()
        ok(f'{w}×{h}', not Q, Q[:3])
    print('\n■ 예비 길'); pg = page(390, 844, 'lang=ko&scene=14&clean=1', True); ok('?clean=1 에 조작 요소가 없다', pg.evaluate("['#top','#cps','#eras','#bar button','.usn-gear','.ref','.go'].every(s=>[...document.querySelectorAll(s)].every(e=>getComputedStyle(e).display==='none'))") and pg.is_visible('.usn-wm')); pg.context.close()
    pg = page(390, 844, 'lang=zh-TW&point=malacca', True); ok('주소로 바로 열린다', pg.inner_text('#tT') == '麻六甲海峽'); pg.context.close()
    pg = page(390, 844, 'lang=ko', True, "HTMLCanvasElement.prototype.getContext=(f=>function(t,...a){return /webgl/.test(t)?null:f.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)"); pg.tap('#eras [data-e="3"]'); pg.wait_for_timeout(300); r = pg.evaluate(MEASURE); ok('3D 를 못 그리는 기기에서도 시대 · 축 · 글로 본다', pg.inner_text('#tT') == '수에즈 운하 개통' and clean(r), why(r)); pg.tap('#pl'); pg.evaluate('ECO.S.left=.05'); pg.wait_for_timeout(600); ok('그때도 재생된다', pg.evaluate('ECO.S.i') == 14); pg.context.close()
    pg = page(390, 844, 'lang=ko', True, wait=False); pg.wait_for_selector('#usLoader', state='attached', timeout=30000); pg.wait_for_timeout(350); has = pg.evaluate("!!document.getElementById('usLoader')"); pg.screenshot(path=os.path.join(CAP, '390x844-loader.jpg') if SHOT else '/tmp/loader.jpg', type='jpeg', quality=86); ok('로딩 화면이 뜬다(모양은 캡처를 눈으로 본다)', has); pg.context.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
