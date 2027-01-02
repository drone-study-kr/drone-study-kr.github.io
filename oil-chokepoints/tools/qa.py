#!/usr/bin/env python3
"""화면 검사. 저장소 맨 위에서: python3 oil-chokepoints/tools/qa.py [--shots]   하나라도 어긋나면 1 로 끝난다
① 세 화면(390×844 · 844×390 · 1440×900) × 5개국어 × (첫 화면 · 사건 9 · 길목 4 · 출처 창 · ⚙): 겹침 · 잘림 · 가로 넘침 · JS 오류 · 4xx 0, 지도 상자와 차트 상자가 움직이지 않는다
② 연동: 사건 → 차트와 지구본, 차트 → 지구본의 상태, 길목 → 차트. 마우스 · 손가락 · 키보드로 ③ 시나리오 셈 ④ 뒤로 가기(S23) · clean · 3D 없는 기기 · 주소 ⑤ 태블릿 · 폴드 · 노트북 · 와이드 ⑥ 로딩 화면 캡처(H11, 눈으로 본다)"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'oil-chokepoints/captures'); SHOT = '--shots' in sys.argv
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/oil-chokepoints/'; LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'); bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None, {}) else ''), flush=True)
    if not v: bad.append(name)
MEASURE = """()=>{const seen=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const c=getComputedStyle(x);if(x.hidden||c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},q=s=>[...document.querySelectorAll(s)].filter(seen),nm=e=>(e.id||e.className||e.tagName)+':'+e.textContent.trim().slice(0,16),o=[];
const clip=e=>{let r=e.getBoundingClientRect(),b={l:r.left,t:r.top,r:r.right,b:r.bottom};for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){if(getComputedStyle(p).overflow!=='visible'){const z=p.getBoundingClientRect();b={l:Math.max(b.l,z.left),t:Math.max(b.t,z.top),r:Math.min(b.r,z.right),b:Math.min(b.b,z.bottom)}}}return b};
const P=[...q('#home'),...q('#h1'),...q('#sub'),...q('#lane'),...q('.usn-find-b'),...q('.usn-gear-b'),...q('.lb'),...q('#cps .chip'),...q('#evs .chip'),...q('#read'),...q('#chart'),...q('#keys'),...q('#tT'),...q('#tH button'),...q('#tB'),...q('.usn-wm')];
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=clip(P[i]),b=clip(P[j]),w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>1&&h>1)o.push(nm(P[i])+' × '+nm(P[j])+' '+Math.round(w)+'×'+Math.round(h))}
const cut=q('#h1,#sub,#rM,#rP,#rS,.chip,#tT,#keys span,.lb,.seg button,.legend div,.rel,.bars div').filter(e=>e.scrollWidth>e.clientWidth+1).map(nm);if(document.querySelector('#tB').scrollWidth>document.querySelector('#tB').clientWidth+1)cut.push('#tB');
const ct=document.querySelector('#chart'),cr=ct.getBoundingClientRect();for(const t of ct.querySelectorAll('text')){const r=t.getBoundingClientRect();if(r.left<cr.left-4||r.right>cr.right+4||r.top<cr.top-6||r.bottom>cr.bottom+2)cut.push('차트 글 '+t.textContent)}const T=[...ct.querySelectorAll('text')].map(t=>[t.textContent,t.getBoundingClientRect()]);for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i][1],b=T[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)o.push('차트 글 '+T[i][0]+' × '+T[j][0])}
const out=q('#h1,#sub,.lb,.usn-wm,.usn-gear-b,#panel,#src').filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(nm);const B=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join()};
return {o,cut,out,x:document.documentElement.scrollWidth-innerWidth,box:[B('#stage'),B('#plot'),B('#chart'),B('#txt'),B('.usn-wm')].join(' '),lb:q('.lb').length,nan:/NaN|undefined|null/.test(document.body.innerText+ct.innerHTML)}}"""
def clean(r): return not r['o'] and not r['cut'] and not r['out'] and r['x'] <= 0 and not r['nan']
def why(r): return {k: r[k][:4] if isinstance(r[k], list) else r[k] for k in ('o', 'cut', 'out', 'x', 'nan') if r[k]}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, q='', touch=False, init=None, wait=True, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        if init: pg.add_init_script(init)
        c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))   # 바깥 통계 서버는 빈 답으로 대신한다
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e)[:300])); pg.on('console', lambda m: pg.errs.append('console ' + m.text[:300]) if m.type == 'error' or m.text.startswith('oil') else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pg.goto(URL + '?' + q, wait_until='load' if wait else 'commit')
        if wait: pg.wait_for_function('!document.getElementById("usLoader")&&document.documentElement.classList.contains("ready")', timeout=120000); rest(pg)
        return pg
    def rest(pg): pg.wait_for_timeout(150); pg.wait_for_function('OIL.idle()', timeout=90000); pg.wait_for_timeout(450)
    shot = lambda pg, f: SHOT and pg.screenshot(path=os.path.join(CAP, f), type='jpeg', quality=86)
    for w, h, touch in ((390, 844, True), (844, 390, True), (1440, 900, False)):
        print(f'\n■ {w}×{h}'); pg = page(w, h, 'lang=ko', touch, reduced_motion='reduce'); EV = pg.evaluate('Object.keys(OIL.EV)'); CP = pg.evaluate('Object.keys(OIL.CP)'); shots = {'': '1-overview', '1973': '2-1973', '2026': '3-2026', 'scenario': '4-scenario', 'hormuz': '5-hormuz'}
        for l in LANGS:
            pg.evaluate('l=>OIL.lang(l)', l); R, box = [], set()
            for v in [''] + EV + CP:
                pg.evaluate('v=>OIL.CP[v]?OIL.point(v):OIL.pick(v)', v); rest(pg); r = pg.evaluate(MEASURE); box.add(r['box'])
                if not clean(r) or not r['lb'] and v not in ('2014', '2020'): R.append([v or '첫 화면', why(r), r['lb']])
                if l == 'ko' and v in shots: shot(pg, f'{w}x{h}-{shots[v]}.jpg')
            ok(f'{l}: 화면 {1 + len(EV) + len(CP)}가지에서 겹침 · 잘림 · 넘침 0', not R, R[:3]); ok(f'{l}: 지구본 · 차트 · 글 · 서명 상자가 움직이지 않는다', len(box) == 1, sorted(box)[:3])
            pg.evaluate('OIL.sources("choke")'); pg.wait_for_timeout(200); z = pg.evaluate("(()=>{const b=document.getElementById('sB');return [b.scrollWidth-b.clientWidth,b.querySelectorAll('li').length,b.querySelectorAll('table').length,!!b.querySelector('.hit')]})()"); ok(f'{l}: 출처 창', z == [0, pg.evaluate('document.querySelectorAll("#sB li").length'), 2, True], z)
            if l == 'ko': shot(pg, f'{w}x{h}-6-sources.jpg')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200); ok(f'{l}: Esc 로 닫힌다', not pg.is_visible('#src'))
        pg.click('.usn-gear-b'); pg.wait_for_timeout(700); ok('⚙ 패널이 열린다', pg.is_visible('.oe-pan') and pg.evaluate("document.querySelector('.oe-pan').scrollWidth<=document.querySelector('.oe-pan').clientWidth")); ok('오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 연동'); pg = page(1440, 900, 'lang=ko'); G = 'OIL.G.pose'
    pg.click('#evs [data-e="1990"]'); rest(pg); z = pg.evaluate("[OIL.G.pose.lon,OIL.G.pose.lat,document.getElementById('rP').textContent,document.querySelectorAll('#chart .span').length,document.querySelector('.lb.pl').textContent]"); ok('사건 → 지구본이 쿠웨이트로, 차트가 1990년 10월로', abs(z[0] - 49) < .1 and z[2] == '36.02달러' and z[3] == 1 and '쿠웨이트' in z[4], z)
    pg.click('#evs [data-e=""]'); rest(pg); r = pg.evaluate("(()=>{const c=document.getElementById('chart').getBoundingClientRect();return [c.x,c.y,c.height,OIL.C.px(OIL_MONTH.num('1974-06')),OIL.C.px(OIL_MONTH.num('2024-03')),OIL.C.px(OIL_MONTH.num('2026-05'))]})()"); lab = "Object.fromEntries([...document.querySelectorAll('.lb')].filter(e=>!e.hidden).map(e=>[e.firstChild.textContent,e.lastChild.textContent]))"; got = []
    for i in (3, 4, 5): pg.mouse.move(r[0] + r[i], r[1] + r[2] / 2); pg.wait_for_timeout(500); got.append(pg.evaluate(lab))
    ok('차트 1974년 → 수에즈 닫힘, 나머지는 자료 없음', got[0].get('수에즈') == '닫힘' and got[0].get('호르무즈') == '통행량 자료 없음', got[0]); ok('차트 2024년 → 바브엘만데브 선박 공격 · 410만', got[1].get('바브엘만데브') == '선박 공격 · 하루 410만 배럴', got[1]); ok('차트 2026년 5월 → 호르무즈 통행 차질 · 510만', got[2].get('호르무즈') == '통행 차질 · 하루 510만 배럴', got[2])
    x, y = pg.evaluate("(()=>{const q=OIL.PINS.find(q=>q.cp==='suez'),r=document.getElementById('gl').getBoundingClientRect();return [q.p[0]+r.x,q.p[1]+r.y]})()"); pg.mouse.click(x, y); rest(pg); z = pg.evaluate("[OIL.S.cp,document.getElementById('tT').textContent,[...document.querySelectorAll('#chart .cutl')].map(e=>e.textContent),document.querySelectorAll('.bars div').length]"); ok('지구본의 수에즈를 누르면 차트에 닫힌 기간과 막힌 때가 나온다', z == ['suez', '수에즈 운하', ['닫힘', '엿새 막힘'], 11], z)
    pg.focus('#chart'); a = pg.evaluate('OIL.S.cur'); pg.keyboard.press('ArrowLeft'); pg.keyboard.press('PageUp'); ok('방향키로 달을 옮긴다', pg.evaluate('OIL.S.cur') in (a + 11, pg.evaluate('OIL.C.last'))); ok('읽어 주는 글에 달 · 값 · 길목 상태가 있다', all(k in pg.get_attribute('#chart', 'aria-valuetext') for k in ('년', '달러', '호르무즈 해협'))); pg.click('#nx'); rest(pg); ok('다음 사건 단추', pg.evaluate('OIL.S.ev') != '' and pg.evaluate('OIL.S.cp') == '')
    a = pg.evaluate(G + '.lon'); pg.mouse.move(400, 450); pg.mouse.down(); pg.mouse.move(250, 450, steps=5); pg.mouse.up(); ok('끌면 지구가 돈다', abs(pg.evaluate(G + '.lon') - a) > .5); a = pg.evaluate(G + '.d'); pg.mouse.wheel(0, 300); pg.wait_for_timeout(200); ok('휠로 확대 · 축소', pg.evaluate(G + '.d') > a); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    z = None; pg = page(390, 844, 'lang=ko', True); pg.tap('#cps [data-p=malacca]'); rest(pg); ok('손가락: 말라카 칩', pg.inner_text('#tT') == '말라카 해협'); pg.tap('.ref'); pg.wait_for_timeout(300); ok('번호를 누르면 그 출처가 열린다', pg.is_visible('#src') and pg.evaluate("!!document.querySelector('#sB .hit')")); u = pg.url; pg.go_back(); pg.wait_for_timeout(500); ok('뒤로 가기 = 창만 닫힌다(S23)', not pg.is_visible('#src') and '/oil-chokepoints/' in pg.url)
    small = pg.evaluate("[...document.querySelectorAll('.chip,#home,#tH button,.usn-gear-b,.usn-find-b')].filter(e=>{const r=e.getBoundingClientRect(),b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute'?Math.max(0,-parseFloat(b.top)||0)*2:0;return r.width&&r.height+x<40}).length"); ok('누르는 자리 40px 이상', small == 0, small)
    print('\n■ 시나리오 셈'); z = pg.evaluate("[[0,1],[25,1],[76,1],[100,1],[100,0]].map(q=>{const r=OIL.calc(q[0],!!q[1]);return [r.left,r.pipe,r.gap].map(v=>+v.toFixed(3))})"); ok('20.9 − 통행 − 4.7 이 맞고 세 몫의 합은 늘 20.9', z == [[20.9, 0, 0], [15.675, 4.7, .525], [5.016, 4.7, 11.184], [0, 4.7, 16.2], [0, 0, 20.9]] and all(abs(sum(q) - 20.9) < .002 for q in z), z)
    pg.evaluate("OIL.pick('scenario')"); rest(pg); z = pg.evaluate("[document.getElementById('cut').value,document.querySelector('.legend .k3 b').textContent,document.querySelectorAll('#tB .est').length,document.querySelector('#tT .est').textContent]"); ok('화면의 값과 [추정] 표시', z == ['76', '하루 1,118만 배럴', 3, '[추정]'], z); pg.evaluate("(()=>{const i=document.getElementById('cut');i.value=100;i.dispatchEvent(new Event('input'))})()"); ok('밀면 바로 바뀐다', pg.inner_text('.legend .k3 b') == '하루 1,620만 배럴'); ok('유가 예측이 없다: 마지막 자료 뒤로 선이 없다', pg.evaluate("OIL.C.at(OIL.C.last+1)===null")); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    print('\n■ 다른 화면 크기')
    for w, h in ((360, 740), (768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (2560, 1440), (740, 360)):
        R = []
        for l in ('ko', 'en'):
            pg = page(w, h, 'lang=' + l, w < 900, reduced_motion='reduce')
            for v in ('', '1973', '2022', 'scenario', 'suez'): pg.evaluate('v=>OIL.CP[v]?OIL.point(v):OIL.pick(v)', v); rest(pg); r = pg.evaluate(MEASURE); (R.append([l, v, why(r)]) if not clean(r) else None)
            pg.context.close()
        ok(f'{w}×{h}', not R, R[:3])
    print('\n■ 예비 길'); pg = page(390, 844, 'lang=ko&event=2026&clean=1', True); ok('?clean=1 에 조작 요소가 없다', pg.evaluate("['#top','#cps','#evs','#tH button','.usn-gear','.ref'].every(s=>[...document.querySelectorAll(s)].every(e=>getComputedStyle(e).display==='none'))") and pg.is_visible('.usn-wm')); pg.context.close()
    pg = page(390, 844, 'lang=ja&point=bab&month=2024-02', True); ok('주소로 바로 열린다', pg.inner_text('#tT') == 'バブ・エル・マンデブ海峡' and '2024年2月' in pg.inner_text('#rM')); pg.context.close()
    pg = page(390, 844, 'lang=ko', True, "HTMLCanvasElement.prototype.getContext=(f=>function(t,...a){return /webgl/.test(t)?null:f.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)"); pg.tap('#cps [data-p=hormuz]'); pg.wait_for_timeout(300); ok('3D 를 못 그리는 기기에서도 칩 · 차트 · 글로 본다', pg.inner_text('#tT') == '호르무즈 해협' and pg.evaluate("document.querySelectorAll('#chart path').length>=2")); pg.screenshot(path='/tmp/nogl.png'); r = pg.evaluate(MEASURE); ok('그때는 지구본 자리에 네 길목의 상태가 글로 나온다', '통행 차질 · 하루 910만 배럴' in pg.inner_text('#cps') and clean(r), why(r)); pg.context.close()
    pg = page(390, 844, 'lang=ko', True, wait=False); pg.wait_for_selector('#usLoader', state='attached', timeout=30000); pg.wait_for_timeout(350); has = pg.evaluate("!!document.getElementById('usLoader')"); pg.screenshot(path=os.path.join(CAP, '390x844-0-loader.jpg') if SHOT else '/tmp/loader.jpg', type='jpeg', quality=86); ok('로딩 화면이 뜬다(모양은 캡처를 눈으로 본다)', has); pg.context.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
