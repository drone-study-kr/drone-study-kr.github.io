#!/usr/bin/env python3
"""USAN WAR GLOBE 화면 검사. 저장소 맨 위에서: python3 war-globe/tools/qa.py [--shots] [--only 844x390]   하나라도 어긋나면 1 로 끝난다
세 화면(390×844 · 844×390 · 1440×900) × 5개국어에서 메뉴, 작전 첫 화면, 사건 · 부대 · 제원 카드, 목록, ⚙ 의 겹침 · 잘림 · 화면 밖 · 가로 넘침 · JS 오류 · 4xx 를 재고,
슬라이더, 재생과 멈춤, 세 층 켜고 끄기, 실제 터치와 마우스, 뒤로 가기, 주소로 열기, 소리 훅, ?clean=1, 로딩 화면을 본다. --shots 는 captures/ 의 그림도 다시 찍는다"""
import functools, http.server, io, os, re, sys, threading
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'war-globe/captures'); SHOT = '--shots' in sys.argv
class Sv(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass   # 쪽을 닫을 때 끊기는 소리 파일
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = Sv(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HOST = f'http://127.0.0.1:{srv.server_port}'; URL = HOST + '/war-globe/'; LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'); SCR = tuple(x for x in ((390, 844), (844, 390), (1440, 900)) if '--only' not in sys.argv or f'{x[0]}x{x[1]}' == sys.argv[-1]); bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1
    if not v: bad.append(name)
    if not v or info: print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None) else ''), flush=True)
MEASURE = """()=>{const seen=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const c=getComputedStyle(x);if(x.hidden||c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},q=s=>[...document.querySelectorAll(s)].filter(seen),nm=e=>e.id||(e.dataset.u?'기호 '+e.dataset.u:e.textContent.trim().slice(0,18))||e.className,cats=document.getElementById('cats').getBoundingClientRect();
const P=[...q('#home'),...q('#h1'),...q('#sub'),...q('.chip').filter(e=>e.parentElement.id==='cats'),...q('.usn-find-b'),...q('.usn-gear-b'),...q('#hint'),...q('.pane'),...q('#bar'),...q('.usn-wm'),...q('.un:not(.dot)'),...q('.nmd .nm'),...q('.pl'),...q('.lb'),...q('.usn-scene-note')],o=[],R=e=>{const r=e.getBoundingClientRect();return e.parentElement&&e.parentElement.id==='cats'?{left:Math.max(r.left,cats.left),right:Math.min(r.right,cats.right),top:r.top,bottom:r.bottom}:r};
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=R(P[i]),b=R(P[j]),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1&&!(P[i].classList.contains('un')&&P[j].classList.contains('un')&&Math.min(w,h)<=(P[i].classList.contains('hq')&&P[j].classList.contains('hq')?6:3.5)))o.push(nm(P[i])+' × '+nm(P[j])+' '+Math.round(w)+'×'+Math.round(h))}
for(const s of ['#bY>*','#bD>*','#bS>*','#cA>*','.ph>*','#cB>*','#xB dl>*','#xB>*']){const L=q(s);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i].getBoundingClientRect(),b=L[j].getBoundingClientRect(),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1)o.push(nm(L[i])+' × '+nm(L[j]))}}
const cut=q('#h1,#sub,.chip span,#bY b,#bY i,#bE span,#sT,#sS,#cT,#cY,#cD,#cC,.it b,.it span,.ob b,.ob span,.ob em,.wk span,.rb span,#xB dt,#xB dd,.sr a,.nt,.au,.oe-pan button,.oe-pan b,.nm,.pl span').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||['H1','H2'].includes(e.tagName)&&e.scrollWidth>e.clientWidth+1).map(nm).concat(q('#bB').filter(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect().width>e.clientWidth-8}).map(nm)).concat(q('.lb').filter(e=>e.lastElementChild.getBoundingClientRect().right>e.getBoundingClientRect().right-3).map(nm)).concat(q('#bE span,#bY').filter(e=>e.getBoundingClientRect().right>document.getElementById('bT').getBoundingClientRect().right+1).map(nm));
const out=q('#h1,#sub,.pane,#hint,#bar,.un,.nmd .nm,.lb,.usn-wm,.usn-gear-b').filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(nm);
const box=document.querySelector('.pane:not([hidden])'),thin=box&&box.querySelector('#cB')&&box.querySelector('#cB').clientHeight<80?['카드 본문이 너무 낮음']:[];
return {o,cut:cut.concat(thin),out,x:document.documentElement.scrollWidth-innerWidth,un:q('.un').length}}"""
FAST = MEASURE.replace('()=>{', "async()=>{if(!document.getElementById('qaS')){const s=document.createElement('style');s.id='qaS';s.textContent='.un,.un *,.pl,.lb{transition:none!important}';document.head.appendChild(s)}WG.settle();WG.G.touch();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));WG.settle();", 1)   # 카드를 아주 빨리 넘길 때: 옅어지는 사이를 건너뛰고 자리 잡은 모습을 본다
def clean(r): return not r['o'] and not r['cut'] and not r['out'] and r['x'] <= 0
def why(r): return {k: r[k][:5] if isinstance(r[k], list) else r[k] for k in ('o', 'cut', 'out', 'x') if r[k] and r[k] != 0} or ''
def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'])
        def page(w, h, q='', touch=None, **k):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000 if touch is None else touch, **k); c.route(lambda u: not u.startswith(HOST), lambda r: r.abort()); pg = c.new_page(); pg.err = []
            pg.on('pageerror', lambda e: pg.err.append('pageerror ' + str(e)[:200])); pg.on('console', lambda m: pg.err.append('console ' + m.text[:200]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None); pg.on('response', lambda r: pg.err.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            pg.goto(URL + q); pg.wait_for_function("window.WG&&document.documentElement.classList.contains('ready')", timeout=90000); rest(pg); return pg
        def rest(pg): pg.wait_for_function('WG.idle()', timeout=60000); pg.wait_for_timeout(900)
        for w, h in SCR:
            print(f'{w}×{h}', flush=True); pg = page(w, h, '?lang=ko'); tag = f'{w}×{h}'
            for L in LANGS:
                pg.evaluate(f"WG.lang('{L}')"); pg.wait_for_timeout(500); r = pg.evaluate(MEASURE); ok(f'{tag} {L} 작전 메뉴', clean(r), why(r))
            pg.evaluate("WG.lang('ko')"); (pg.tap if w < 1000 else pg.click)('.ob[type=button]'); rest(pg); pg.wait_for_timeout(1500); ok(f'{tag} 메뉴에서 작전으로 들어감', pg.evaluate("WG.S.op&&!document.getElementById('bar').hidden&&document.getElementById('sheet').hidden"))
            if SHOT: pg.evaluate("document.getElementById('hint').hidden=true"); pg.wait_for_timeout(300); pg.screenshot(path=f'{CAP}/{tag.replace("×", "x")}-1-dday.jpg', type='jpeg', quality=84)
            for L in LANGS:
                pg.evaluate(f"WG.lang('{L}')"); B = []
                for e in pg.evaluate('WG.D.events.map(e=>[e.id,e.day])'):
                    pg.evaluate(f"WG.close();WG.event('{e[0]}')"); rest(pg) if L == 'ko' else pg.evaluate('WG.G.stop()'); pg.wait_for_timeout(480); r = pg.evaluate(FAST); B += [(e[0], why(r))] if not clean(r) else []
                ok(f'{tag} {L} 사건 카드 13장', not B, B[:3])
                B = []
                for u in pg.evaluate('WG.D.units.map(u=>u.id)'):
                    pg.evaluate(f"WG.unit('{u}');WG.G.stop()"); pg.wait_for_timeout(60); r = pg.evaluate(FAST); B += [(u, why(r))] if not clean(r) else []
                ok(f'{tag} {L} 부대 카드 41장', not B, B[:3]); B = []
                for u in ('m4', 'p4', 'panther', 'lcvp', 'texas', 'belfast', 'c47', 'p47', 'fw190'):
                    pg.evaluate(f"WG.wpn('{u}')"); pg.wait_for_timeout(60); r = pg.evaluate(MEASURE); B += [(u, why(r))] if not clean(r) else []
                ok(f'{tag} {L} 제원 카드 9장', not B, B[:3]); pg.evaluate('WG.close()')
                for k in ('oob', 'wpn', 'menu'):
                    pg.evaluate(f"WG.sheet('{k}')"); pg.wait_for_timeout(200); r = pg.evaluate(MEASURE); ok(f'{tag} {L} 목록 {k}', clean(r), why(r)); pg.evaluate('WG.close()')
                pg.evaluate("WG.day(3)"); pg.evaluate("document.getElementById('bB').click()"); pg.wait_for_timeout(200); r = pg.evaluate(MEASURE); ok(f'{tag} {L} 전선 근거 카드([추정])', clean(r) and pg.evaluate("document.getElementById('bB').className==='est'"), why(r)); pg.evaluate('WG.close()')
                pg.click('.usn-gear-b'); pg.wait_for_timeout(700); ok(f'{tag} {L} ⚙ 패널', pg.evaluate("(()=>{const p=document.querySelector('.oe-pan'),r=p.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&p.scrollWidth<=p.clientWidth+1&&[...p.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)})()")); pg.mouse.click(w * .2, h * .6); pg.wait_for_timeout(500)
            pg.evaluate("WG.lang('ko');WG.close();WG.day(0)"); pg.wait_for_timeout(300)
            # 슬라이더
            bx = pg.locator('#rg').bounding_box(); pg.mouse.click(bx['x'] + bx['width'] * .5, bx['y'] + bx['height'] / 2); pg.wait_for_timeout(300); v = pg.evaluate('WG.S.day'); ok(f'{tag} 슬라이더를 누르면 그 날짜로', 44 <= v <= 52, f'D+{v:.0f}'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(150); ok(f'{tag} 방향키로 하루', pg.evaluate('WG.S.day') == v + 1); ok(f'{tag} 날짜 글이 따라 바뀜', pg.evaluate("document.querySelector('#bY i').textContent") == f'D+{v + 1:.0f}')
            pg.click('#bN'); rest(pg); ok(f'{tag} 다음 사건', pg.evaluate("WG.D.events.some(e=>e.day===WG.S.day)")); pg.click('#bL'); rest(pg)
            # 전선이 실제로 움직이는가, 층이 화면에서 사라지는가 (화소)
            def px(): return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
            def diff(a, c): return sum(ImageChops.difference(a, c).convert('L').histogram()[15:]) / (w * h)
            pg.evaluate("WG.day(0);WG.G.fly({lon:-.7,lat:49.35,d:Math.min(.05,WG.G.pose.d*.33/WG.kmpx()),pitch:30},0)"); pg.wait_for_timeout(900); a = px(); pg.evaluate('WG.day(25)'); pg.wait_for_timeout(900); c = px(); ok(f'{tag} 날짜를 옮기면 전선이 움직임', diff(a, c) > .03, f'{diff(a, c):.1%}'); pg.evaluate('WG.day(0)'); pg.wait_for_timeout(700)
            for k, nm in (('land', '육상'), ('sea', '해상'), ('air', '공중')):
                a = px(); cnt = pg.evaluate(f"document.querySelectorAll('.un.{k}:not(.off)').length"); pg.evaluate(f"document.querySelector('.chip[data-k={k}]').click()"); pg.wait_for_timeout(1200); c = px(); left = pg.evaluate(f"document.querySelectorAll('.un.{k}:not(.off)').length"); ok(f'{tag} {nm} 층 끄기', cnt > 0 and left == 0 and diff(a, c) > .004, f'{cnt} → {left}, {diff(a, c):.1%}'); pg.evaluate(f"document.querySelector('.chip[data-k={k}]').click()"); pg.wait_for_timeout(1000)
            # 기호는 제 좌표에 붙고, 멀리서는 군단과 집단군만, 경계에서는 바뀌지 않는다
            AT = "(()=>{let m=0;WG.labels().forEach(e=>{const u=WG.D.units.find(u=>u.id===e.dataset.u);if(!u)return;const q=WG.pos(u,WG.S.day),p=WG.G.project(WG.G.xyz(q[0],q[1])),r=e.getBoundingClientRect();m=Math.max(m,Math.hypot(r.left+r.width/2-p[0],r.top+r.height/2-p[1]))});return m})()"
            KM = lambda k: pg.evaluate(f"WG.G.fly({{lon:-.5,lat:49,d:WG.G.pose.d*{k}/WG.kmpx(),pitch:15}},0)") or pg.wait_for_timeout(1100)
            pg.evaluate('WG.day(62)'); rest(pg); KM(.25); v = pg.evaluate(AT); ok(f'{tag} 기호가 제 좌표에 붙음', v < 1, f'{v:.2f}px'); ok(f'{tag} 가까이서는 사단', pg.evaluate("!WG.far()&&!document.querySelector('.un.hq:not(.off)')"))
            KM(.42); a = pg.evaluate('WG.far()'); KM(.55); c = pg.evaluate("[WG.far(),document.querySelectorAll('.un.hq:not(.off)').length,document.querySelectorAll('.un:not(.hq):not(.off)').length]"); KM(.42); ok(f'{tag} 멀리서는 군단과 집단군 5~7', not a and c[0] and 5 <= c[1] <= 7 and c[2] == 0, c); ok(f'{tag} 경계에서 그대로 둠(히스테리시스)', pg.evaluate('WG.far()')); KM(.3); ok(f'{tag} 지시선 없음', pg.evaluate("!document.querySelector('#lead')"))
            pg.evaluate("WG.unit('us1')"); rest(pg); ok(f'{tag} 고른 부대의 이름', pg.evaluate("(e=>!!e&&e.textContent==='미 1보병사단'&&getComputedStyle(e).opacity==='1')(document.querySelector('.un.on.nmd .nm'))")); pg.evaluate('WG.close()')
            # 재생과 멈춤(S37)
            pg.evaluate("WG.day(1)"); pg.click('#bP'); pg.wait_for_timeout(1500); t1 = pg.evaluate('WG.S.day'); pg.click('#bP'); t2 = pg.evaluate('WG.S.day'); pg.wait_for_timeout(700); t3 = pg.evaluate('WG.S.day'); pg.click('#bP'); pg.wait_for_timeout(1500); t4 = pg.evaluate('WG.S.day'); ok(f'{tag} 재생 · 멈춤 · 이어서', 1 < t1 and t2 == t3 and t4 > t3, f'{t1:.1f} {t2:.1f} {t3:.1f} {t4:.1f}'); ok(f'{tag} 아이콘과 이름이 상태와 같음', pg.evaluate("document.getElementById('bP').title===(WG.S.play?'일시정지':'재생')")); pg.evaluate("WG.S.play&&document.getElementById('bP').click()")
            # 부대를 실제로 눌러 카드, 뒤로 가기로 카드만 닫힘(S23)
            pg.evaluate("WG.day(20);WG.G.fly({lon:-1,lat:49.3,d:Math.min(.06,WG.G.pose.d*.33/WG.kmpx()),pitch:30},0)"); pg.wait_for_timeout(1000); q = pg.evaluate("(()=>{const e=WG.labels().filter(e=>e.classList.contains('un')&&e.classList.contains('land'))[0].getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]})()"); (pg.touchscreen.tap if w < 1000 else pg.mouse.click)(*q); pg.wait_for_timeout(700); ok(f'{tag} 부대를 누르면 편제 카드', pg.evaluate("WG.S.view&&WG.S.view.k==='unit'")); u0 = pg.url.split('?')[0]; pg.go_back(); pg.wait_for_timeout(500); ok(f'{tag} 뒤로 가기는 카드만 닫음', pg.evaluate("document.getElementById('card').hidden") and pg.url.split('?')[0] == u0)
            pg.evaluate("WG.sheet('oob')"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('#sL .it').click()"); pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); ok(f'{tag} 카드를 닫으면 목록으로', pg.evaluate("!document.getElementById('sheet').hidden")); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); ok(f'{tag} 오류 0', not pg.err, pg.err[:4]); s = pg.evaluate('WG.G.stats'); ok(f'{tag} 그리는 횟수', s['calls'] <= 14, f"{s['calls']}회 · 삼각형 {s['tris']:,}")
            if SHOT:
                for i, (x, js) in enumerate(((49, "WG.close()"), (74, "WG.unit('pl1')"), (80, "WG.wpn('m4')"), (96, "WG.close()"))):
                    pg.evaluate(f"WG.close();WG.day({x});WG.event(WG.D.events.filter(e=>e.day==={x})[0].id);WG.close()"); rest(pg); pg.evaluate(js); rest(pg); pg.wait_for_timeout(600); pg.screenshot(path=f'{CAP}/{tag.replace("×", "x")}-{i + 2}-d{x}.jpg', type='jpeg', quality=84)
            pg.context.close()
        print('그 밖의 화면과 주소', flush=True)
        for w, h in ((768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (740, 360), (360, 780)):
            pg = page(w, h, '?op=normandy-1944&day=12&lang=en'); r = pg.evaluate(MEASURE); pg.evaluate("WG.unit('us1')"); rest(pg); r2 = pg.evaluate(MEASURE); ok(f'{w}×{h} 겹침 · 잘림', clean(r) and clean(r2) and not pg.err, why(r) or why(r2) or pg.err[:3] or '0'); pg.context.close()
        pg = page(1440, 900, '?op=normandy-1944&day=49&layer=la&wpn=panther&lang=ja'); ok('주소로 열기(날짜 · 층 · 제원 · 언어)', pg.evaluate("WG.S.day===49&&!WG.S.lay.sea&&WG.S.view.id==='panther'&&document.documentElement.lang==='ja'")); pg.context.close()
        pg = page(1440, 900, '?op=normandy-1944&day=49&clean=1'); ok('촬영 화면에 조작 요소 0', pg.evaluate("[...document.querySelectorAll('#top,#cats,#bar,.usn-gear,.pane,#hint,.usn-scene-note')].every(e=>!e.getClientRects().length)") and pg.evaluate("document.querySelector('.usn-wm').getClientRects().length>0")); pg.context.close()
        pg = page(390, 844, '?op=normandy-1944&lang=ko'); pg.tap('.usn-gear-b'); pg.wait_for_timeout(700); pg.tap('.sk-color'); pg.wait_for_timeout(600); ok('폰에서 색을 누르면 패널이 물러남', pg.evaluate("document.querySelector('.oe-pan').getBoundingClientRect().height<200&&document.documentElement.classList.contains('oe-col')")); pg.context.close()
        pg = page(390, 844, '?op=normandy-1944&event=dday&lang=ko'); pg.evaluate("document.querySelector('.au').scrollIntoView()"); pg.tap('.au'); pg.wait_for_timeout(1500); ok('해설 훅: 한 번 눌러 녹음이 재생됨', pg.evaluate("WG_HOOKS.talking()&&document.querySelector('.au').textContent==='해설 멈춤'")); pg.tap('.au'); pg.wait_for_timeout(400); ok('해설 훅: 다시 누르면 멈춤', pg.evaluate("!WG_HOOKS.talking()&&document.querySelector('.au').textContent==='해설 재생'")); pg.evaluate("WG.lang('en')"); pg.wait_for_timeout(200); ok('해설이 없는 언어는 준비 중', pg.evaluate("document.querySelector('.au').disabled&&!WG_HOOKS.talking()")); ok('효과음 훅: 엔진이 없으면 조용히 넘어감', pg.evaluate("WG_HOOKS.armed=true,WG_HOOKS.sfx('sea_shore_wave')===false") and not pg.err, pg.err[:3]); pg.context.close()
        pg = page(390, 844, '?op=normandy-1944', reduced_motion='reduce'); pg.evaluate("WG.day(1);WG.play()"); pg.wait_for_timeout(2600); v = pg.evaluate('WG.S.day'); ok('동작 줄이기: 하루씩 넘어감', v >= 2 and v == int(v), f'D+{v}'); pg.context.close()
        # 이어지는 작품의 주소가 그 장면으로 열리는가
        for h in pg_links(b): ok('이어지는 작품 ' + h[0], h[1], h[2])
        c = b.new_context(viewport={'width': 390, 'height': 844}); c.route(lambda u: not u.startswith(HOST), lambda r: r.abort()); pg = c.new_page(); pg.goto(HOST + '/one-earth/?lang=ko'); pg.wait_for_function("document.documentElement.classList.contains('ready')", timeout=90000); pg.click('.usn-gear-b'); pg.wait_for_timeout(600); pg.evaluate("(b=>{if(!b.getClientRects().length)throw 0;setTimeout(()=>b.click(),0)})([...document.querySelectorAll('.oe-go')].find(b=>/USAN WAR GLOBE/.test(b.textContent)))"); pg.wait_for_url('**/war-globe/**', timeout=20000); ok('One Earth 박물관의 ⚙ 에서 들어옴', True); c.close(); b.close()
def pg_links(b):
    import json; L = json.load(open(os.path.join(ROOT, 'war-globe/data/hooks.json')))['links']; out = []
    for k, v in L.items():
        if 'h' not in v: continue
        c = b.new_context(viewport={'width': 1280, 'height': 720}); c.route(lambda u: not u.startswith(HOST), lambda r: r.abort()); pg = c.new_page(); e = []; pg.on('response', lambda r: e.append(r.status) if r.status >= 400 else None); pg.goto(HOST + '/' + v['h'][3:] + '&lang=ko', wait_until='load', timeout=90000); pg.wait_for_timeout(1500); out.append((k, not e, pg.title()[:40])); c.close()
    return out
if __name__ == '__main__':
    if SHOT: os.makedirs(CAP, exist_ok=True)
    run(); print(f'\n{n - len(bad)}/{n}'); [print('  ✗ ' + x) for x in bad]; sys.exit(1 if bad else 0)
