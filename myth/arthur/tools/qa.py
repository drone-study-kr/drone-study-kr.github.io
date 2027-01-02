#!/usr/bin/env python3
"""아서왕 지도 화면 검사.  python3 myth/arthur/tools/qa.py [--shots 폴더]   (playwright 필요, 저장소를 스스로 띄운다)

A 구조  여덟 장면 × 전설·역사 × 5개국어 × 390×844 · 844×390 · 1440×900: 글 잘림·넘침, 지명표 겹침과 화면 밖, 판의 자리 변화, 가로 넘침, 오류
B 설명  지명표를 모두 눌러 연 까닭 글의 넘침
C 여러 화면 태블릿·폴드·노트북·와이드 PC 에서 A 와 같은 검사(한국어·영어)
D 조작  출처 창의 뒤로 가기·Esc·바깥, 재생 → 멈춤, 끌기·확대·처음 구도, 가만히 있을 때 그리는 장 수, 촬영 화면, 동작 줄이기, 로딩 화면을 부르지 않는지, 누르는 자리 44px
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); SHOT = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = 'http://127.0.0.1:%d/myth/arthur/index.html' % srv.server_port
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; MAIN = [(390, 844), (844, 390), (1440, 900)]; WIDE = [(360, 780), (768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (2560, 1440)]
bad, asked, count = [], [], {}
def ng(*a): bad.append(' '.join(map(str, a)))
def start(b, w, h, q='', **k):
    c = b.new_context(viewport={'width': w, 'height': h}, **k)
    def route(r):
        u = r.request.url; asked.append(u)
        r.continue_() if '127.0.0.1' in u or u.startswith(('data:', 'blob:')) else r.fulfill(status=204, body='')
    c.route('**/*', route); p = c.new_page()
    p.on('pageerror', lambda e: ng('pageerror', str(e)[:200])); p.on('console', lambda m: ng('console', m.text[:200]) if m.type == 'error' else None); p.on('response', lambda r: ng(r.status, r.url) if r.status >= 400 else None)
    p.goto(URL + q); p.wait_for_selector('html.ready', timeout=60000); return c, p
LOOK = '''()=>{const V=e=>{if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width&&c.visibility!=='hidden'&&c.display!=='none'?[r.left,r.top,r.right,r.bottom]:null},$=s=>document.querySelector(s),o={};
for(const[k,s]of Object.entries({name:'#name',gear:'.usn-gear-b',find:'.usn-find-b',head:'#head',tabs:'#tabs',text:'#text',when:'#when',bar:'#bar',wm:'.usn-wm'}))o[k]=V($(s));
const n=document.createRange();n.selectNodeContents($('#name'));const nr=n.getBoundingClientRect();o.name=[nr.left,nr.top,nr.right,nr.bottom];
const t=$('#text'),cut=[];for(const e of document.querySelectorAll('#ttl,#cells dt,#cells dd,#bSrc,.pill span'))if(V(e)&&(e.scrollWidth-e.clientWidth>1&&getComputedStyle(e).display!=='inline'||e.matches('#cells dd')&&e.scrollHeight-e.clientHeight>1))cut.push((e.id||e.className||e.tagName)+':'+e.textContent.slice(0,24));
return{box:o,panel:V($('#panel')),pill:[...document.querySelectorAll('.pill')].map(V),n:document.querySelectorAll('.pill').length,over:t.scrollHeight-t.clientHeight,cut,wide:document.documentElement.scrollWidth-innerWidth,free:ARTHUR.state.free}}'''
def hit(a, b): return a and b and min(a[2], b[2]) - max(a[0], b[0]) > .5 and min(a[3], b[3]) - max(a[1], b[1]) > .5
def see(p, at, w, h, allow=0):
    o = p.evaluate(LOOK); count['화면'] = count.get('화면', 0) + 1
    if o['over'] > 1 + allow: ng(at, '글 넘침', o['over'], 'px')
    for c in o['cut']: ng(at, '잘림', c)
    if o['wide'] > 0: ng(at, '가로 넘침', o['wide'])
    B = o['box']; K = [k for k in B if B[k]]
    for i, a in enumerate(K):
        for b in K[:i]:
            if hit(B[a], B[b]): ng(at, '겹침', b, a)
    L = [x for x in o['pill'] if x]
    if len(L) != o['n']: ng(at, '보이지 않는 지명표', o['n'] - len(L))
    for i, a in enumerate(L):
        if a[0] < -.5 or a[2] > w + .5 or a[1] < -.5 or a[3] > h + .5: ng(at, '지명표가 화면 밖')
        if hit(a, o['panel']): ng(at, '지명표가 판에 가림')
        for b in L[:i]:
            if hit(a, b): ng(at, '지명표끼리 겹침')
        for k in ('gear', 'find', 'wm', 'name'):
            if hit(a, B[k]): ng(at, '지명표와 겹침', k)
    return o
def scan(b, sizes, langs, tag):
    for w, h in sizes:
        c, p = start(b, w, h, reduced_motion='reduce'); low = h <= 520 and w > h
        for l in langs:
            p.evaluate('l=>ARTHUR.lang(l)', l); seat = None
            for i in range(8):
                for v in ('legend', 'history'):
                    p.evaluate('([i,v])=>ARTHUR.open(i,{now:true,view:v})', [i, v]); at = '%s %d×%d %s %d장면 %s' % (tag, w, h, l, i + 1, v); o = see(p, at, w, h)
                    s = {k: o['box'][k] for k in ('text', 'when', 'bar', 'wm')}
                    if seat and any(abs(x - y) > .5 for k in s for x, y in zip(s[k], seat[k])): ng(at, '자리가 움직임')
                    seat = s
                for k in p.evaluate('i=>ARTHUR.data().scenes[i].places.map(p=>p.id)', i):
                    p.evaluate('k=>ARTHUR.choose(k)', k); o = p.evaluate("()=>{const t=document.querySelector('#text');return [t.scrollHeight-t.clientHeight,document.querySelector('#basis').hidden,(()=>{const e=document.querySelector('.pill[aria-pressed=true]');if(!e)return 1;const l=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},a=l(getComputedStyle(e).color),b=l(getComputedStyle(e).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5})()]}"); count['설명'] = count.get('설명', 0) + 1
                    if o[0] > 1 or o[1] or o[2]: ng('B %d×%d %s %s' % (w, h, l, k), '설명 글', o)
                    p.evaluate('k=>ARTHUR.choose(k)', k)
        if SHOT and tag == 'A':
            p.evaluate("()=>ARTHUR.lang('ko')")
            for i in range(8): p.evaluate('i=>ARTHUR.open(i,{now:true})', i); p.wait_for_timeout(120); p.screenshot(path='%s/%dx%d-%d.png' % (SHOT, w, h, i + 1))
        c.close()
def hands(b):
    c, p = start(b, 390, 844, '?scene=3&lang=ko', has_touch=True); u = p.url
    gone = lambda: p.evaluate("()=>document.querySelector('#src').hidden")
    for how in ('back', 'esc', 'x', 'out'):
        p.click('#bSrc'); p.wait_for_timeout(120)
        if gone(): ng('D 출처 창이 열리지 않음')
        {'back': p.go_back, 'esc': lambda: p.keyboard.press('Escape'), 'x': lambda: p.click('#srcX'), 'out': lambda: p.mouse.click(195, 20)}[how](); p.wait_for_timeout(250)
        if not gone() or p.url != p.evaluate('()=>location.href') or 'scene=3' not in p.url: ng('D 출처 창 닫기', how, p.url)
    p.click('#bPlay'); p.wait_for_timeout(200); a = p.evaluate('()=>ARTHUR.state.playing'); p.click('#bPlay'); z = p.evaluate('()=>ARTHUR.state.playing')
    if not a or z: ng('D 재생과 멈춤', a, z)
    p.wait_for_timeout(1300); q = p.evaluate('()=>({...ARTHUR.map.cam})'); p.mouse.move(330, 390); p.mouse.down(); p.mouse.move(250, 430, steps=6); p.mouse.up(); r = p.evaluate('()=>({...ARTHUR.map.cam})')
    if abs(q['x'] - r['x']) < .1: ng('D 끌기가 안 됨')
    p.mouse.wheel(0, -300); p.wait_for_timeout(300); s = p.evaluate('()=>ARTHUR.map.cam.s')
    if s <= r['s']: ng('D 확대가 안 됨')
    p.click('#bHome'); p.wait_for_timeout(1400); r = p.evaluate('()=>({...ARTHUR.map.cam})')
    if abs(q['x'] - r['x']) + abs(q['s'] - r['s']) > .05: ng('D 처음 구도로 돌아오지 않음', q, r)
    n = p.evaluate("()=>new Promise(k=>{let n=0;const C=CanvasRenderingContext2D.prototype,f=C.clip;C.clip=function(){n+=this.canvas.id==='map';return f.apply(this,arguments)};setTimeout(()=>{C.clip=f;k(n)},1500)})")
    if n: ng('D 가만히 있는데 그림', n, '장')
    for s, w, h in p.evaluate("()=>[...document.querySelectorAll('#tabs button,#bar button,.pill,.usn-gear-b,.usn-find-b')].map(e=>{const r=e.getBoundingClientRect(),b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute';return[e.id||e.textContent.trim().slice(0,12)||e.className,r.width+(x?-(parseFloat(b.left)+parseFloat(b.right)):0),r.height+(x?-(parseFloat(b.top)+parseFloat(b.bottom)):0)]})"):
        if h < 43.5 or w < 27: ng('D 누르는 자리', s, round(w), round(h))
    p.click('.usn-gear-b'); p.wait_for_timeout(600); p.click('[data-lang=ja]'); p.wait_for_timeout(200)
    if p.evaluate('()=>document.documentElement.lang') != 'ja' or 'アーサー' not in p.title(): ng('D ⚙ 에서 언어 바꾸기')
    if SHOT: p.screenshot(path=SHOT + '/gear.png')
    c.close(); c, p = start(b, 390, 844, '?scene=3&lang=ko')
    p.click('#bSrc'); p.wait_for_timeout(150); SHOT and p.screenshot(path=SHOT + '/src.png'); c.close()
    for w, h in MAIN:
        c, p = start(b, w, h, '?scene=5&lang=ko&clean=1'); v = p.evaluate("()=>[...document.querySelectorAll('#panel,#top,.usn-gear,.usn-find-b,#src')].filter(e=>e.getClientRects().length).map(e=>e.id||e.className)")
        if v: ng('D 촬영 화면에 조작 요소', w, v)
        if not p.evaluate("()=>document.querySelector('.usn-wm').getClientRects().length"): ng('D 촬영 화면에 서명 없음')
        if SHOT: p.screenshot(path='%s/clean-%d.png' % (SHOT, w))
        c.close()
    c, p = start(b, 390, 844, '?scene=1&lang=ko', reduced_motion='reduce'); p.click('#bNext')
    if p.evaluate('()=>ARTHUR.map.moving'): ng('D 동작 줄이기에서 카메라가 미끄러짐')
    c.close()
with sync_playwright() as pw:
    b = pw.chromium.launch(); scan(b, MAIN, LANGS, 'A'); scan(b, WIDE, ['ko', 'en'], 'C'); hands(b); b.close()
if any('usannote-loader' in u for u in asked): ng('D 로딩 화면 파일을 부름')
if any(u.split('?')[0].endswith(('.mp3', '.m4a', '.ogg')) for u in asked): ng('D 소리 파일을 부름')
for x in sorted(set(bad))[:60]: print('🔴', x)
print(count, '🔴', len(set(bad))); sys.exit(bool(bad))
