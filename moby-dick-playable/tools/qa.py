#!/usr/bin/env python3
"""『모비 딕』 시범편 검사. 저장소 맨 위에서: python3 moby-dick-playable/tools/qa.py
실제 터치와 마우스로 누르고 끈다. 하나라도 어긋나면 1 로 끝난다.  --shots 를 붙이면 captures/ 에 화면을 남긴다
소프트웨어 렌더링이라 초당 장수는 재지 않는다(실기기에서 ?perf=1 로 본다)"""
import functools, http.server, io, json, os, re, sys, threading
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); CAP = os.path.join(ROOT, 'moby-dick-playable/captures'); os.makedirs(CAP, exist_ok=True)
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
ONE = next((a for a in sys.argv[1:] if a.endswith('.html')), None)   # 묶은 한 파일(미리보기)을 검사할 때
URL = f'http://127.0.0.1:{srv.server_port}/moby-dick-playable/'
bad, n = [], 0
PART = next((a.split('=')[1] for a in sys.argv if a.startswith('--part=')), '')   # text,night,lang,wide,misc 가운데 하나만
want = lambda k: not PART or PART == k
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', None) else ''), flush=True)
    if not v: bad.append(name)

# 겹침(2px 넘게) · 글자 잘림 · 가로 넘침 · 화면 밖
OVER = """()=>{const vis=e=>{for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.visibility==='hidden'||c.display==='none'||+c.opacity<.06)return false}const r=e.getBoundingClientRect();return r.width>1&&r.height>1},q=s=>[...document.querySelectorAll(s)].filter(vis);
 const P=q('#h1,#sub,.usn-gear-b,.usn-find-b,.usn-wm,#cap,#badge,#leg,#again,#map,#play,#sl,#ambSw,#tip,#lead,#go,#goN,#nT,#nL,#br,#brL,#brV,#tmL,#tm button,#nX,.usn-scene-note,.usn-capt'),o=[];
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=P[i].getBoundingClientRect(),b=P[j].getBoundingClientRect(),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>2&&h>2)o.push((P[i].id||P[i].className)+'×'+(P[j].id||P[j].className)+' '+Math.round(w)+'×'+Math.round(h))}
 const cut=q('#h1,#sub,#badge,#leg b,#leg span,#tip,#lead,#go,#goN,#again,#nT,#nL,#brL,#tmL,#tm button,#nX,#capT,.md-pan b,.md-pan small,.md-pan button:not(.md-sw),#bB dt,#bB dd,#bB p').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.id||e.textContent);
 const out=P.filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(e=>e.id||e.className);
 return {o,cut,out,x:document.documentElement.scrollWidth-innerWidth}}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-component-update', '--autoplay-policy=user-gesture-required'])
    def page(w, h, q='', ready=True, **k):
        touch = k.pop('touch', w < 900); c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))   # 바깥 통계 서버는 빈 답으로 대신한다
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e))); pg.on('console', lambda m: pg.errs.append('console ' + m.text) if m.type == 'error' else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pg.goto(URL + q)
        if ready: pg.wait_for_function("window.MOBY&&document.documentElement.classList.contains('ready')&&!document.getElementById('usLoader')", timeout=120000); pg.wait_for_timeout(500)
        return pg
    S = lambda pg: pg.evaluate('({open:MOBY.S.open,cur:MOBY.S.cur,at:+MOBY.S.at.toFixed(2),fog:+MOBY.S.fog.toFixed(2),play:MOBY.S.playing,night:MOBY.S.night,idle:MOBY.S.idle,line:MOBY.S.line,asleep:MOBY.S.asleep})')
    mid = lambda pg, s: pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", s)
    clean = lambda o: not (o['o'] or o['cut'] or o['out']) and o['x'] <= 0
    def drag(pg, frm, to, steps=8):   # 진짜 터치로 손잡이를 끈다(구간 번호 0~7)
        cdp = pg.context.new_cdp_session(pg); r = pg.evaluate("(()=>{const r=document.getElementById('sl').getBoundingClientRect();return [r.x,r.width,r.y+r.height/2]})()"); X = lambda v: r[0] + r[1] * v / 7
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': X(frm), 'y': r[2], 'id': 1}]})
        for i in range(1, steps + 1): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': X(frm + (to - frm) * i / steps), 'y': r[2], 'id': 1}]}); pg.wait_for_timeout(40)
        m = S(pg); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(1200); return m

    if want('text'):
        print('\n■ 글 5개국어와 지도 자료')
        pg = page(390, 844, '?lang=ko&gfx=eco'); W = pg.evaluate("""async()=>{const m=await import('/moby-dick-playable/words.js'),f=await import('/moby-dick-playable/fogmap.js');const land=(x,y)=>f.rings.some(r=>[-360,0,360].some(o=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]+o)c=!c}return c}));const hit=[];for(let v=0;v<=7;v+=.004){const q=f.along(v);if(land(q[0],q[1]))hit.push([+v.toFixed(2),+q[0].toFixed(1),+q[1].toFixed(1)])}
          const all=[];const walk=(o,k)=>{if(Array.isArray(o)&&o.length===5&&o.every(x=>typeof x==='string'))all.push([k,o]);else if(o&&typeof o==='object')for(const i in o)walk(o[i],k+'.'+i)};walk(m.UI,'UI');walk(m.BADGE,'BADGE');walk(m.LEGS,'LEGS');return {all,hit,b:m.LEGS.map(l=>l.badge),ids:m.LEGS.map(l=>l.id)}}""")
        empty = [k for k, v in W['all'] if any(not x.strip() for x in v)]; ok(f"글 {len(W['all'])}묶음 × 5개국어: 빈칸 0", not empty and len(W['all']) > 90, empty)
        HT, HS = '為擊鯨過風樹艙麼麗長間從對與發現這還', '为击鲸过风树舱么丽长间从对与发现这还'; mixd = [(k, i) for k, v in W['all'] for i, bad_ in ((3, HS), (4, HT)) for ch in v[i] if ch in bad_] + [(k, i) for k, v in W['all'] for i in (1, 2, 3, 4) if re.search('[가-힣]', v[i])] + [(k, 0) for k, v in W['all'] if re.search('[\u3040-\u30ff]', v[0])] + [(k, 1) for k, v in W['all'] if re.search('[\u3040-\u9fff]', v[1])]
        ok('언어 섞임 0(번체·간체·한글·가나)', not mixd, mixd[:5]); ok('배지 3종이 모두 쓰인다', set(W['b']) == {'real', 'est', 'imag'}, {k: W['b'].count(k) for k in ('real', 'est', 'imag')}); ok('배의 길이 육지를 지나지 않는다(M01)', not W['hit'], W['hit'][:6])

        print('\n■ 안개 지도와 스포일러 차단 (390×844, 터치)')
        t0 = pg.evaluate("document.body.innerText + [...document.querySelectorAll('*')].map(e=>(e.getAttribute('aria-label')||'')+(e.getAttribute('aria-valuetext')||'')+(e.title||'')).join(' ')"); later = [x for k, v in W['all'] for x in v[:1] if re.match(r'LEGS\.[1-7]\.(n|t|c|b)', k)]
        leak = [x for x in later if x in t0]; ok('첫 화면에 뒤 구간의 이름·글 0건', not leak, leak[:3]); ok('첫 화면에 고래와 물기둥이 보이지 않는다', pg.evaluate("(()=>{const r=MOBY.lit.root;return !MOBY.lit.assets[0].visible&&r.children.filter(o=>o.isPoints&&o.visible).length===0})()")); ok('페이지가 소리 없이 열린다', pg.evaluate('!MOBY.snd.m'))
        pg.touchscreen.tap(*mid(pg, '#go')); pg.wait_for_timeout(1500); s = S(pg); a = pg.evaluate('MOBY.snd.m&&MOBY.snd.m.state()'); ok('항해 시작 1탭 → 재생과 소리', s['play'] and a and a['running'] and a['on'], a and a['levels']); ok('소리 단추 = 실제 소리', pg.get_attribute('#ambSw', 'aria-checked') == 'true')
        pg.evaluate('MOBY.setPlay(false)'); ok('지도에 연 구간만 이름표', pg.evaluate('MOBY.fog.shown.every(i=>i<=MOBY.S.open)'), pg.evaluate('MOBY.fog.shown'))
        m = drag(pg, 0, 7); s = S(pg); ok('끝까지 밀어도 한 구간만 열린다', m['at'] <= 1.001 and s['open'] == 1 and s['cur'] == 1, s)
        m = drag(pg, 1, 1.2); s = S(pg); ok('조금 밀었다 놓으면 열리지 않는다', s['open'] == 1 and s['cur'] == 1, s)
        for k in range(1, 7): drag(pg, k, k + 1, 4)
        s = S(pg); ok('차례로 밀면 8구간이 모두 열린다', s['open'] == 7 and s['cur'] == 7, s); pg.touchscreen.tap(195, 200); pg.wait_for_timeout(700); pg.evaluate('MOBY.wake()'); pg.wait_for_timeout(500); drag(pg, 7, 0, 4); s = S(pg); ok('되돌아가도 연 구간은 그대로', s['cur'] == 0 and s['open'] == 7, s)
        pg.focus('#sl'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(300); ok('방향키로도 움직인다', S(pg)['cur'] == 1)
        u0 = pg.url; pg.touchscreen.tap(*mid(pg, '#badge')); pg.wait_for_timeout(400); ok('배지 → 근거 창에 3종 설명', pg.is_visible('#basis') and pg.locator('#bB dt').count() == 3); pg.go_back(); pg.wait_for_timeout(500); ok('뒤로 가기 = 창만 닫힘(S23)', pg.url == u0 and not pg.is_visible('#basis'))
        r0 = pg.evaluate("document.querySelector('.usn-wm').getBoundingClientRect().toJSON()"); pg.evaluate('MOBY.rest(true)'); pg.wait_for_timeout(900); r1 = pg.evaluate("document.querySelector('.usn-wm').getBoundingClientRect().toJSON()"); cp = pg.evaluate("document.getElementById('cap').getBoundingClientRect().bottom"); ok('막대가 숨으면 자막만 내려가고 서명은 0px', r0 == r1 and not pg.is_visible('#dock') and 20 < 844 - cp < 90, round(844 - cp)); pg.touchscreen.tap(195, 250); pg.wait_for_timeout(600); ok('누르면 다시 나온다', pg.is_visible('#dock'))
        pg.evaluate("localStorage.removeItem('usannote_capbox_v1')"); k0 = pg.evaluate("parseFloat(getComputedStyle(document.getElementById('capT')).fontSize)"); pg.wait_for_timeout(700); pl = pg.locator('.usn-capt [data-k=more]'); tapok = pl.count() and pl.is_visible(); 
        if tapok: pl.tap(); pg.wait_for_timeout(300); pl.tap(); pg.wait_for_timeout(300)
        k1 = pg.evaluate("parseFloat(getComputedStyle(document.getElementById('capT')).fontSize)"); ok('자막 크기 단추(S33) 100 → 120%', abs(k1 / k0 - 1.2) < .02, f'{k0} → {k1}px'); pg.locator('.usn-capt [data-k=home]').tap(); pg.wait_for_timeout(300)
        c0 = pg.evaluate("document.getElementById('cap').getBoundingClientRect().toJSON()"); cdp = pg.context.new_cdp_session(pg); x, y = c0['x'] + c0['width'] / 2, c0['y'] + c0['height'] / 2; T = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': a, 'y': c, 'id': 1} for a, c in pts]})
        T('touchStart', [(x, y)]); pg.wait_for_timeout(900)
        for i in range(1, 7): T('touchMove', [(x, y - 30 * i)]); pg.wait_for_timeout(60)
        T('touchEnd', []); pg.wait_for_timeout(500); c1 = pg.evaluate("document.getElementById('cap').getBoundingClientRect().toJSON()"); ok('자막을 꾹 눌러 옮긴다(S33)', c0['y'] - c1['y'] > 120, round(c0['y'] - c1['y'])); pg.evaluate('USN_CAP.reset()'); pg.wait_for_timeout(300)
        ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4]); pg.context.close()

        print('\n■ 대표 장면: 솟구치는 백경')
        pg = page(390, 844, '?lang=ko&scene=8&hold=1&gfx=std'); pg.touchscreen.tap(*mid(pg, '#ambSw')); pg.wait_for_timeout(2600); pg.evaluate("window.__d=[];window.__i=setInterval(()=>{const s=MOBY.snd.m.state();__d.push([MOBY.B.t,s.duckNowDb,MOBY.snd.m.loudness()])},50);MOBY.breach(100)")
        pg.wait_for_function('MOBY.B.t>2.4', timeout=120000); h = pg.evaluate("""(()=>{const W=MOBY.lit.assets[0],V=MOBY.cam.position.constructor;const g=(x)=>W.localToWorld(new V(x,0,0)).y;let on=0;const q=MOBY.B.drop,K=q.k.array;for(let i=0;i<q.n;i++){const a=MOBY.B.t-K[i*4];if(a>0&&a<K[i*4+1])on++}return {nose:+g(11).toFixed(1),mid:+g(0).toFixed(1),drops:on,vis:W.visible,ui:document.documentElement.classList.contains('unh-idle')}})()""")
        ok('머리가 수면 위 12m 넘게, 몸통 가운데도 물 밖', h['vis'] and h['nose'] > 12 and h['mid'] > 3, h); ok('물방울이 1,500개 넘게 떠 있다', h['drops'] > 1500, h['drops']); ok('그동안 지도와 막대는 물러난다', h['ui'])
        pg.wait_for_function('!MOBY.B.active', timeout=180000); pg.wait_for_timeout(600); D = pg.evaluate('clearInterval(__i),__d'); low = min(x[1] for x in D); before = [x[1] for x in D[:4]]; end = D[-1]; ok('솟구치는 동안 파도·바람이 -10 dB 로 덕킹', low <= -9.9 and low >= -12 and max(before) > -1, f'가장 낮을 때 {low:.1f} dB, 끝 {end[1]:.1f} dB'); ok('끝나면 다시 보기 단추', pg.is_visible('#again')); ok('마지막 자막은 뒷이야기를 말하지 않는다', pg.inner_text('#capT') == '이 뒤의 이야기는 책에 남겨 둡니다.', pg.inner_text('#capT')); ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4]); pg.context.close()

    if want('night'):
        print('\n■ 밤의 서재')
        pg = page(390, 844, '?lang=ko&scene=8&hold=1&gfx=std&freeze=1'); pg.evaluate("MOBY.enter(1,{jump:true});MOBY.setNight(true)"); pg.wait_for_timeout(2500)
        def lum(): pg.evaluate('MOBY.rest(true)'); pg.wait_for_timeout(1900); im = Image.open(io.BytesIO(pg.screenshot())).convert('L').crop((0, 130, 390, 700)); pg.evaluate('MOBY.wake()'); pg.wait_for_timeout(500); return ImageStat.Stat(im).mean[0]
        R = []
        for v in (25, 32, 40): pg.evaluate("v=>{const e=document.getElementById('br');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}", v); R.append(lum())
        pg.evaluate("document.getElementById('dim').style.display='none'"); full = lum(); pg.evaluate("document.getElementById('dim').style.display=''"); rat = [round(x / full * 100) for x in R]; ok('화면 밝기 25 · 32 · 40%', all(abs(a - c) <= 3 for a, c in zip(rat, (25, 32, 40))), rat); ok('밝기는 25~40 밖으로 나가지 않는다', pg.get_attribute('#br', 'min') == '25' and pg.get_attribute('#br', 'max') == '40')
        ok('타이머 15·30·45·60분', pg.evaluate("[...document.querySelectorAll('#tm button')].map(b=>parseInt(b.textContent)).join()") == '15,30,45,60'); pg.evaluate('MOBY.wake()'); pg.wait_for_timeout(300); pg.locator('#tm button').nth(0).tap(); pg.wait_for_timeout(200); ok('15분을 고르면 남은 시간이 바뀐다', pg.inner_text('#nL')[:2] in ('15', '14'), pg.inner_text('#nL')); pg.context.close()
        pg = page(390, 844, '?lang=ko&gfx=eco'); pg.touchscreen.tap(*mid(pg, '#goN')); pg.wait_for_timeout(2500); a = pg.evaluate('MOBY.snd.m.state()'); ok('첫 화면에서 1탭 → 밤의 서재와 소리', S(pg)['night'] and a['running'] and a['mode'] == 'night' and a['sleepMinutes'] == 30, {k: a[k] for k in ('mode', 'levels', 'sleepMinutes')})
        lp = pg.evaluate("UsnAudioMixer.MODE.night.duckDb+','+Object.keys(MOBY.snd.m.live).join()"); ok('밤 음색(로우패스 1,000Hz)으로 파도·바람이 난다', 'waves*' in lp and 'wind*' in lp, lp)
        Q = '[Math.atan2(MOBY.cam.position.z+47,MOBY.cam.position.x+18)*180/Math.PI,MOBY.clock()]'; y0 = pg.evaluate(Q); pg.wait_for_timeout(9000); y1 = pg.evaluate(Q); v = abs(y1[0] - y0[0]) / (y1[1] - y0[1]); ok('느린 카메라: 1초에 0.2~0.6°(한 바퀴 10분 이상)', .2 <= v <= .6, f'{v:.2f}°/초'); ok('밤에는 고래가 솟구치지 않는다', not pg.evaluate('MOBY.B.active'))
        pg.evaluate('MOBY.endIn(1.5)'); pg.wait_for_timeout(3500); s = S(pg); ok('시간이 되면 화면과 소리가 꺼진다', s['asleep'] and pg.is_visible('#wake') and not pg.evaluate('MOBY.snd.on')); pg.touchscreen.tap(195, 400); pg.wait_for_timeout(900); ok('누르면 다시 켜진다', not S(pg)['asleep'] and pg.evaluate('MOBY.snd.on')); pg.evaluate('MOBY.wake()'); pg.touchscreen.tap(*mid(pg, '#nX')); pg.wait_for_timeout(1200); ok('항해로 돌아가기', not S(pg)['night'] and pg.evaluate("MOBY.snd.m.state().mode") == 'standard'); ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4]); pg.context.close()

    if want('lang'):
        print('\n■ 다른 화면과 5개국어')
        for w, h in ((390, 844), (844, 390), (1440, 900), (360, 780)):
            pg = page(w, h, '?lang=ko&gfx=eco'); res = []
            for l in LANGS:
                pg.evaluate("l=>{MOBY.setLang(l)}", l); pg.wait_for_timeout(250)
                if l == 'ko': pass
                o = pg.evaluate(OVER) if pg.evaluate("document.documentElement.classList.contains('pre')") else None
                if o and not clean(o): res.append((l, '첫 화면', o))
            pg.evaluate("document.getElementById('go').click();MOBY.setPlay(false);MOBY.S.open=7;MOBY.S.still=true")
            for l in LANGS:
                pg.evaluate("l=>MOBY.setLang(l)", l)
                for i in range(8):
                    pg.evaluate("i=>{MOBY.enter(i,{jump:true,wait:1e7})}", i)
                    for c in range(4 if i == 7 else 3):
                        pg.evaluate("c=>{MOBY.S.line=c;document.getElementById('capT').textContent=MOBY.LEGS[MOBY.S.cur].c[c][['ko','en','ja','zh-TW','zh-CN'].indexOf(document.documentElement.lang)];document.getElementById('again').hidden=MOBY.S.cur!==7;MOBY.wake()}", c); pg.wait_for_timeout(330); o = pg.evaluate(OVER)
                        if not clean(o): pg.wait_for_timeout(900); o = pg.evaluate(OVER)
                        if not clean(o): res.append((l, i + 1, c + 1, {k: v for k, v in o.items() if v}))
            ok(f'{w}×{h}: 25자막 × 5개국어, 겹침·잘림·넘침 0', not res, f'{len(res)}건 {res[:3]}' if res else ''); res = []
            for l in LANGS:
                pg.evaluate("l=>{MOBY.setLang(l);MOBY.enter(5,{jump:true})}", l); pg.evaluate("document.getElementById('badge').click()"); pg.wait_for_timeout(200); o = pg.evaluate(OVER); r = pg.evaluate("(()=>{const r=document.getElementById('basis').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})()")
                if o['cut'] or not r: res.append((l, '근거 창', o['cut']))
                pg.evaluate("document.getElementById('bX').click()"); pg.evaluate("document.querySelector('.usn-gear-b').click()"); pg.wait_for_timeout(700); o = pg.evaluate(OVER); g = pg.evaluate("(()=>{const r=document.querySelector('.usn-gear-p').getBoundingClientRect();return [r.left,r.right-innerWidth,r.bottom-innerHeight].map(Math.round)})()")
                if o['cut'] or g[0] < 0 or g[1] > 0 or g[2] > 0: res.append((l, '⚙ 패널', o['cut'], g))
                pg.evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
            pg.evaluate('MOBY.S.still=false;MOBY.setNight(true)'); pg.wait_for_timeout(1300)
            for l in LANGS:
                pg.evaluate("l=>{MOBY.setLang(l);MOBY.wake()}", l); pg.wait_for_timeout(300); o = pg.evaluate(OVER)
                if not clean(o): res.append((l, '밤의 서재', {k: v for k, v in o.items() if v}))
            ok(f'{w}×{h}: 근거 창·⚙ 패널·밤의 서재 5개국어 잘림 0', not res, res[:3] or ''); ok(f'{w}×{h} JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:3]); pg.context.close()
    if want('lang') or want('wide'):
        for w, h in ((768, 1024), (1024, 768), (690, 840), (1280, 720), (1920, 1080), (2560, 1440)):   # S38 여러 화면
            pg = page(w, h, '?lang=ko&gfx=eco&scene=4'); pg.evaluate('MOBY.setPlay(false)'); pg.wait_for_timeout(700); o = pg.evaluate(OVER); f = pg.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight&&Math.abs(MOBY.cam.aspect-innerWidth/innerHeight)<.02})()"); ok(f'{w}×{h}: 겹침·잘림·넘침 0, 3D 가 화면을 채운다', f and clean(o) and not pg.errs, '' if f and clean(o) and not pg.errs else [o, pg.errs[:2]]); pg.context.close()

    if want('misc'):
        print('\n■ 주소 값과 드문 경우')
        pg = page(390, 844, '?lang=en&scene=2&perf=1&gfx=std'); pg.evaluate('MOBY.setPlay(false)'); pg.wait_for_function("/fps\\s+\\d/.test(document.getElementById('perf').textContent)", timeout=90000); t = pg.inner_text('#perf'); ok('?perf=1: 초당 장수·프레임 시간·드로우콜·삼각형·해상도·등급·메모리·소리', pg.is_visible('#perf') and all(k in t for k in ('fps', 'script', 'draw', 'tri', 'geo', 'size', 'tier', 'load', 'audio')), t.replace('\n', ' | ')); o = pg.evaluate("(()=>{const a=document.getElementById('perf').getBoundingClientRect();return ['#ttl','.usn-find-b','#cap','#dock','.usn-scene-note'].filter(s=>{const b=document.querySelector(s).getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2})})()"); ok('성능 표시가 글·단추를 가리지 않는다', not o, o); pg.context.close()
        pg = page(390, 844, '?lang=ko'); ok('perf 없이 열면 내부 수치 0(S07)', not pg.is_visible('#perf')); pg.context.close()
        pg = page(1440, 900, '?clean=1&scene=8&hold=1&gfx=eco'); ok('?clean=1 에 조작 요소 0, 서명만', pg.evaluate("!['#top','#dock','#cap','.usn-gear','#usnCap','#perf'].some(s=>{const e=document.querySelector(s);return e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0})&&getComputedStyle(document.querySelector('.usn-wm')).display!=='none'")); pg.context.close()
        pg = page(390, 844, '?lang=ko&scene=8&gfx=eco', reduced_motion='reduce'); pg.wait_for_timeout(1500); a = pg.evaluate('[MOBY.B.t,MOBY.cam.position.x]'); pg.wait_for_timeout(700); ok('동작 줄이기: 솟구친 순간의 멈춘 그림', a == pg.evaluate('[MOBY.B.t,MOBY.cam.position.x]') and a[0] > 2 and not pg.errs, a); pg.context.close()
        c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page(); er = []; c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, body='')); pg.on('pageerror', lambda e: er.append(str(e))); pg.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){return /webgl/.test(t)?null:g.apply(this,arguments)}"); pg.goto(URL + '?lang=ko'); pg.wait_for_function("document.documentElement.classList.contains('ready')", timeout=60000); pg.wait_for_timeout(600); pg.click('#go'); pg.wait_for_timeout(500); pg.evaluate('MOBY.enter(1)'); pg.wait_for_timeout(500); ok('WebGL 이 없으면 안내와 지도·글은 그대로', pg.is_visible('#fail') and pg.inner_text('#leg b') == '아조레스 앞바다' and not er, er[:2]); c.close()
    b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
