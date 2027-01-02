#!/usr/bin/env python3
"""One Earth 박물관 검사. 저장소 맨 위에서: python3 one-earth/tools/qa.py [--shots]   하나라도 어긋나면 1 로 끝난다
세 화면(390×844 · 844×390 · 1440×900) × 5개국어에서 처음 화면, 카테고리 7개, 나라 창, 모형 카드, ⚙ 패널의 겹침 · 잘림 · 가로 넘침 · JS 오류 · 4xx 를 재고,
카메라가 닿기 전에 카드가 먼저 뜨지 않는지, 배지 셋과 지구본 색 셋을 보고,
근현대 랜드마크 12점이 그 해에만 나타나는지(타임랩스), 겹치는 이웃이 벌어져 서는지, 키 큰 모형이 화면 안에 드는지 재고,
실제 마우스와 터치로 두 방향 탐색, 확대, 모형 돌리기, 뒤로 가기를 해 본다. 모든 항목의 카드와 나라 목록은 언어마다 모두 열어 본다. --shots 는 captures/ 의 그림도 다시 찍는다"""
import functools, http.server, io, json, os, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'one-earth/captures'); SHOT = '--shots' in sys.argv
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/one-earth/'; LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'); CATS = ('', 'heritage', 'art', 'literature', 'battle', 'science', 'exploration'); bad, n = [], 0
DATA = json.load(open(os.path.join(ROOT, 'one-earth/data/items.json'), encoding='utf-8'))['items']; ALL, MN = len(DATA), sum('m' in x for x in DATA); MODERN = [x['id'] for x in json.load(open(os.path.join(ROOT, 'one-earth/data/modern.json'), encoding='utf-8'))['items']]
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None) else ''), flush=True)
    if not v: bad.append(name)
# 겹침: 화면에 떠 있는 것끼리 1px 넘게 포개진 짝. 잘림: 글이 제 상자보다 긴 것(밀어서 보는 줄은 그 안의 낱칸만 잰다)
MEASURE = """()=>{const seen=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const c=getComputedStyle(x);if(x.hidden||c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false}const r=e.getBoundingClientRect();return r.width>0&&r.height>0},q=s=>[...document.querySelectorAll(s)].filter(seen);
const P=[...q('#home'),...q('#h1'),...q('#sub'),...q('.usn-find-b'),...q('.usn-gear-b'),...q('#cats'),...q('#lands'),...q('#hint'),...q('.pane'),...q('.usn-wm'),...q('.lb'),...q('#aT'),...q('#aM'),...q('#yN'),...q('#yT'),...q('#yH')],o=[],R=e=>{const r=e.getBoundingClientRect();if(e.id==='cats'||e.id==='lands'){const k=[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(b=>b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom);return {left:Math.max(r.left,Math.min(...k.map(b=>b.left))),right:Math.min(r.right,Math.max(...k.map(b=>b.right))),top:Math.max(r.top,Math.min(...k.map(b=>b.top))),bottom:Math.min(r.bottom,Math.max(...k.map(b=>b.bottom)))}}return r},nm=e=>e.id||e.textContent.trim().slice(0,18)||e.className;
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=R(P[i]),b=R(P[j]),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1)o.push(nm(P[i])+' × '+nm(P[j])+' '+Math.round(w)+'×'+Math.round(h))}
const inner=[['#cB>*:not(img)','#cB'],['#cA>*','#cA'],['.ph>*','.ph']];for(const [s] of inner){const L=q(s);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i].getBoundingClientRect(),b=L[j].getBoundingClientRect(),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1)o.push(nm(L[i])+' × '+nm(L[j]))}}
const cut=q('#yT,#yH,#h1,#sub,#landB span,#cE,#cM,#cW span,.land em,.chip span,.chip small,.land span,.land small,.lb span,.lb small,#sT,#sS,#cT,#cY,#cD,#cG span,#cC,#cO,.it b,.it span,.it em,.oe-pan button,.oe-pan b').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||['H1','H2'].includes(e.tagName)&&e.scrollWidth>e.clientWidth+1).map(nm).concat(q('.lb').filter(e=>{const k=[...e.children].filter(seen).pop().getBoundingClientRect(),z=e.getBoundingClientRect();return k.right>z.right-4}).map(nm));
const out=q('#year,#aT,#aM,#landB,#h1,#sub,.pane,#hint,.lb,.usn-wm,.usn-gear-b').filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(nm);
return {o,cut,out,x:document.documentElement.scrollWidth-innerWidth,lb:q('.lb').length}}"""
def clean(r): return not r['o'] and not r['cut'] and not r['out'] and r['x'] <= 0
def why(r): return {k: r[k][:4] if isinstance(r[k], list) else r[k] for k in ('o', 'cut', 'out', 'x') if r[k] and r[k] != 0} or ''
# 모든 카드와 나라 목록을 그리지 않고 차례로 열어 글이 넘치거나 겹치는 것을 센다
EVERY = """async f=>{const g=eval('('+f+')'),B=[];document.getElementById('labels').style.display='none';let n=0;for(const x of OE.items){OE.open(x.id);const r=g();n++;const c=document.getElementById('cO'),t=i=>document.getElementById(i).textContent;const p=r.o;if(p.length||r.cut.length||r.out.length||r.x>0||!t('cT')||!t('cD')||!t('cG')||document.querySelector('#cB').scrollWidth>document.querySelector('#cB').clientWidth+1)B.push(x.id+': '+JSON.stringify([p,r.cut,r.out,r.x]))}OE.close();let m=0;for(const b of [...document.querySelectorAll('.land')].map(b=>b.dataset.c)){OE.land(b,'');const r=g();m++;const want=OE.items.filter(x=>x.country===b||(x.also||[]).includes(b)).length,have=document.querySelectorAll('#sL .it').length;if(r.cut.length||r.out.length||r.x>0||want!==have||r.o.length)B.push(b+': '+want+'/'+have+JSON.stringify([r.o,r.cut,r.out]))}OE.close();document.getElementById('labels').style.display='';return [n,m,B]}"""

# 가독성: 이름표는 글자를 지운 화면의 바탕과 글자색의 명암비, 핀은 그린 화면과 지운 화면의 차이로 땅과의 명암비를 화소에서 잰다
def lum(c): return sum(k * (v / 3294.6 if v <= 10.03 else ((v / 255 + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), c))
def cr(a, b): return (max(a, b) + .05) / (min(a, b) + .05)
VIEWS = (('아시아', 95, 28, 0), ('아프리카', 22, 24, 0), ('북극', -30, 70, 0), ('남북미', -80, 10, 0), ('이집트 가까이', 31, 27, .35), ('알프스 가까이', 9, 46, .3))
LB = """()=>[...document.querySelectorAll('.lb')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent,r:[r.left,r.top,r.right,r.bottom],c:[e,...e.children].map(x=>getComputedStyle(x).color.match(/[\\d.]+/g).slice(0,3).map(Number))}})"""
PN = """()=>{const u=[...document.querySelectorAll('#top,#cats,#lands,.usn-gear,.usn-wm,#hint,.usn-find-b')].map(e=>e.getBoundingClientRect());return OE.items.filter(x=>!x.m).map(x=>{const v=OE.G.xyz(x.lon,x.lat),p=OE.G.project(v);return OE.G.horizon(v)>.3&&p[0]>11&&p[1]>11&&p[0]<innerWidth-11&&p[1]<innerHeight-11&&!u.some(r=>p[0]>r.left-8&&p[0]<r.right+8&&p[1]>r.top-8&&p[1]<r.bottom+8)?[x.id,...p]:0}).filter(Boolean)}"""
def legible(pg):
    W, H = pg.viewport_size['width'], pg.viewport_size['height']; im = lambda: Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); lb, pn = [], []
    for nm, lon, lat, d in VIEWS:
        pg.evaluate('([a,b,c])=>{OE.G.fly({lon:a,lat:b,d:c||OE.G.home()},0)}', [lon, lat, d]); pg.wait_for_timeout(1500); L = pg.evaluate(LB); pg.evaluate("()=>{const s=document.createElement('style');s.id='tr';s.textContent='.lb,.lb *{color:transparent!important}';document.head.appendChild(s)}"); a = im()
        for q in L:
            x0, y0, x1, y1 = [round(v) for v in q['r']]
            if x0 < 0 or y0 < 0 or x1 > W or y1 > H: continue
            c = a.crop((x0 + 3, y0 + 3, x1 - 3, y1 - 3)); P = c.load(); v = sorted(lum(P[i, j]) for i in range(c.width) for j in range(c.height)); hi = v[int(len(v) * .97)]; lb.append((round(min(cr(lum(k), hi) for k in q['c']), 2), nm + ' ' + q['t']))
        pg.evaluate("()=>{document.getElementById('tr').remove();document.getElementById('labels').style.visibility='hidden';OE.G.models.visible=false;OE.G.touch()}"); pg.wait_for_timeout(500); on = im().load(); PL = pg.evaluate(PN); pg.evaluate('()=>OE.G.showPins(()=>false)'); pg.wait_for_timeout(500); of = im().load(); pg.evaluate("()=>{OE.G.showPins(()=>true);document.getElementById('labels').style.visibility='';OE.G.models.visible=true;OE.G.touch()}")
        for i, x, y in PL:
            x, y = round(x), round(y); k = [(x + i2, y + j2) for i2 in range(-9, 10) for j2 in range(-9, 10)]; g = sum(lum(of[q]) for q in k) / len(k); pn.append((round(sorted((cr(lum(on[q]), g) for q in k if (q[0] - x) ** 2 + (q[1] - y) ** 2 <= 81), reverse=True)[5], 2), nm + ' ' + i))   # 점 하나가 아니라 띠로 보이는지 여섯째 화소로 본다
    return sorted(lb), sorted(pn)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, q='', touch=False, wait=True, init=None, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        if init: pg.add_init_script(init)
        c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))   # 바깥 통계 서버는 검사 환경에서 막혀 있어 빈 답으로 대신한다
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e)[:300])); pg.on('console', lambda m: pg.errs.append('console ' + m.text[:300]) if m.type == 'error' or 'one-earth' in m.text else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None); pg.on('requestfailed', lambda r: pg.errs.append('failed ' + r.url) if r.failure and 'ABORTED' not in r.failure else None)
        pg.goto(URL + '?' + q); pg.wait_for_function('!document.getElementById("usLoader")&&document.documentElement.classList.contains("ready")', timeout=120000)
        if wait: pg.wait_for_function('OE.M.ready===OE.M.items.length', timeout=200000); rest(pg)
        return pg
    def rest(pg): pg.wait_for_timeout(250); pg.wait_for_function('OE.idle()', timeout=120000); pg.wait_for_timeout(1100)
    shot = lambda pg, f: SHOT and pg.screenshot(path=os.path.join(CAP, f), type='jpeg', quality=86)

    for w, h, touch in ((1440, 900, False), (390, 844, True), (844, 390, True)):
        print(f'\n■ {w}×{h}'); tag = f'{w}x{h}'
        for l in LANGS:
            pg = page(w, h, 'lang=' + l, touch); pg.wait_for_timeout(600); r = pg.evaluate(MEASURE); ok(f'{l} 처음 화면: 겹침 · 잘림 · 넘침 0', clean(r) and r['lb'] > 3, why(r)); pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); pg.wait_for_timeout(300)
            if l == 'ko': shot(pg, tag + '-1-globe.jpg')
            R = []
            for c in CATS[1:]:
                pg.evaluate('c=>OE.cat(c)', c); rest(pg); r = pg.evaluate(MEASURE); v = pg.evaluate('c=>OE.items.every(x=>x.vis===(x.category===c))&&OE.M.items.every(e=>!e.vis||OE.items.find(x=>x.m===e.id).category===c)', c); (R.append([c, why(r), v]) if not (clean(r) and v) else None)
                if l == 'ko' and c == 'battle': shot(pg, tag + '-2-category-battle.jpg')
            ok(f'{l} 카테고리 6개: 그 카테고리의 핀과 모형만, 겹침 · 잘림 0', not R, R[:2])
            pg.evaluate("OE.cat('');OE.land('IT','')"); rest(pg); r = pg.evaluate(MEASURE); ok(f'{l} 나라 창(이탈리아)', clean(r) and pg.evaluate("document.querySelectorAll('#sL .it').length===OE.items.filter(x=>x.country==='IT'||(x.also||[]).includes('IT')).length"), why(r))
            if l == 'ko': shot(pg, tag + '-3-country-italy.jpg')
            pg.evaluate("OE.close();OE.open('colosseum')"); rest(pg); pg.wait_for_function('OE.M.near', timeout=60000); pg.wait_for_timeout(1500); r = pg.evaluate(MEASURE); ok(f'{l} 모형 카드(콜로세움)', clean(r), why(r)); z = pg.evaluate("(()=>{const e=OE.M.boxes.find(b=>b.sel),p=document.querySelector('#card').getBoundingClientRect();return e&&(e.x<p.left||e.y<p.top)&&e.s>100})()"); ok(f'{l} 모형이 카드에 가리지 않는다', z)
            if l == 'ko':
                shot(pg, tag + '-4-model-colosseum.jpg'); pg.evaluate("OE.open('geunjeong')"); rest(pg); pg.wait_for_function("OE.M.near&&OE.M.near.id==='geunjeong'", timeout=60000); pg.wait_for_timeout(1200); shot(pg, tag + '-5-model-geunjeong.jpg')
            pg.evaluate('OE.close()'); rest(pg); pg.click('.usn-gear-b'); pg.wait_for_timeout(800); r = pg.evaluate(MEASURE); ok(f'{l} ⚙ 패널: 잘림 · 넘침 0', not r['cut'] and r['x'] <= 0 and pg.is_visible('.oe-pan'), r['cut'][:3]); ok(f'{l} JS 오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()
        pg = page(w, h, 'lang=ko&gfx=eco', touch, reduced_motion='reduce')
        for l in LANGS: pg.evaluate('l=>OE.lang(l)', l); pg.wait_for_timeout(400); r = pg.evaluate(EVERY, MEASURE); ok(f'{l} 카드 {r[0]}장 · 나라 목록 {r[1]}곳 모두: 빈칸 · 잘림 · 겹침 0', not r[2] and r[0] == pg.evaluate('OE.items.length'), r[2][:2])
        ok('언어를 바꾸며 모두 열어도 오류 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 카메라와 카드, 배지, 지구본 색')
    # 한 장마다 카드의 글이 보이는지와 카메라가 그 자리에서 떨어진 각도를 함께 적는다
    WATCH = """([a,b])=>new Promise(ok=>{const L=[],C=document.getElementById('cB'),x=OE.by[b]||OE.items.find(q=>q.m===b),t0=performance.now();OE.open(b);(function f(){const c=OE.G.xyz(OE.G.pose.lon,OE.G.pose.lat),gap=Math.acos(Math.min(1,c.dot(x.v)))*180/Math.PI,see=getComputedStyle(C).visibility==='visible';L.push([see,gap,document.getElementById('cT').textContent]);if(see||performance.now()-t0>60000)ok({early:L.filter(q=>q[0]&&q[1]>.05).length,n:L.length,hid:L.filter(q=>!q[0]).length,start:L[0][1],end:L[L.length-1]});else requestAnimationFrame(f)})()})"""
    for w, h, touch in ((1440, 900, False), (390, 844, True), (844, 390, True)):
        pg = page(w, h, 'lang=ko', touch); pg.evaluate("OE.open('geunjeong')"); rest(pg); z = pg.evaluate(WATCH, ['geunjeong', 'moby-dick']); ok(f'{w}×{h} 경복궁 → 모비 딕: 카메라가 닿기 전에는 설명이 보이지 않는다', z['early'] == 0 and z['hid'] > 2 and z['start'] > 30 and z['end'][0] and z['end'][1] < .05 and z['end'][2].startswith('모비 딕'), f"{z['n']}장 가운데 이동 {z['hid']}장, 먼저 뜬 것 {z['early']}"); rest(pg)
        a = pg.evaluate("(()=>{const r=document.getElementById('aD').getBoundingClientRect(),p=OE.G.project(OE.S.item.v);return [Math.hypot(r.x+r.width/2-p[0],r.y+r.height/2-p[1]),document.getElementById('aT').textContent,document.getElementById('aM').textContent,['aT','aM'].filter(i=>getComputedStyle(document.getElementById(i)).visibility==='visible').length]})()"); ok(f'{w}×{h} 위치 표시가 좌표 위에 있고 모형과 따로 적힌다', a[0] < 1 and a[1] == '작품 속 위치' and a[2] == '전시용 확대 모형' and a[3] >= 1, a)
        for i in range(3): pg.evaluate("document.getElementById('cN').click()"); pg.wait_for_timeout(120)
        ok(f'{w}×{h} 날아가는 동안 이전 · 다음은 쓸 수 있다', pg.is_visible('#cN') and not pg.is_visible('#cO') and pg.is_visible('#cW')); hd = pg.evaluate('OE.S.go&&OE.S.go.id'); rest(pg); z = pg.evaluate("(()=>{const c=OE.G.pose,x=OE.S.item;return [x.id,Math.hypot(c.lat-x.lat,c.lon-x.lon)]})()"); ok(f'{w}×{h} 빠르게 세 번 넘겨도 마지막 항목의 자리와 카드가 맞는다', z[0] == hd and z[1] < .01 and pg.is_visible('#cT'), z)
        ok(f'{w}×{h} 감상하는 동안 둘레의 핀이 옅다', pg.evaluate('OE.G.look().dim') < .3); wide = w >= 900
        if wide:
            ok('나라 목록이 저절로 접힌다', not pg.is_visible('#landL') and pg.get_attribute('#landB', 'aria-expanded') == 'false'); pg.click('#landB'); pg.wait_for_timeout(300); pg.click('#cN'); rest(pg); r = pg.evaluate(MEASURE); ok('직접 펴면 다음 항목에서도 펴져 있고 겹침 0', pg.is_visible('#landL') and clean(r), why(r)); pg.evaluate('OE.close()'); rest(pg); ok('카드를 닫으면 목록이 돌아온다', pg.is_visible('#landL'))
        pg.evaluate("OE.close();OE.open('geunjeong')"); pg.wait_for_timeout(150); pg.evaluate('OE.close()'); rest(pg); ok(f'{w}×{h} 날아가다 닫으면 카드가 남지 않고 핀이 돌아온다', not pg.is_visible('#card') and not pg.is_visible('#anchor') and pg.evaluate('OE.G.look().dim') > .99); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    pg = page(1440, 900, 'lang=ko&gfx=eco', reduced_motion='reduce'); z = pg.evaluate("(()=>{const o={};for(const x of OE.items){OE.open(x.id);const k=document.getElementById('cE').textContent,w=x.fiction?'문학적 가상':x.certainty==='inferred'?'추정':'실재';if(k!==w)o.bad=(o.bad||0)+1;o[k]=(o[k]||0)+1}OE.close();return o})()"); ok('배지: 실재 477 · 추정 36 · 문학적 가상 23', z == {'실재': 477, '추정': 36, '문학적 가상': 23}, z)
    pg.evaluate("OE.cat('battle')"); ok('거른 수와 전체 수를 나누어 적는다', pg.inner_text('#sub') == f'전투 192점 · 전체 {ALL}점' and pg.evaluate("[...document.querySelectorAll('.land')].every(b=>+b.querySelector('small').textContent===OE.items.filter(x=>x.category==='battle'&&(x.country===b.dataset.c||(x.also||[]).includes(b.dataset.c))).length&&+b.querySelector('em').textContent.slice(2)===OE.items.filter(x=>x.country===b.dataset.c||(x.also||[]).includes(b.dataset.c)).length)"), pg.inner_text('#sub')); pg.evaluate("OE.land('TR','battle')"); ok('나라 창도 같다', '전체 28점' in pg.inner_text('#sS'), pg.inner_text('#sS')); pg.evaluate("OE.close();OE.cat('')"); pg.context.close()
    SAT = "(()=>{OE.G.touch();OE.G.frame(0,C=>OE.M.place(C),true);const g=document.getElementById('gl'),c=document.createElement('canvas');c.width=90;c.height=60;const x=c.getContext('2d');x.drawImage(g,g.width*.42,g.height*.3,g.width*.34,g.height*.4,0,0,90,60);const d=x.getImageData(0,0,90,60).data,S=[],V=[];for(let i=0;i<d.length;i+=4){const a=Math.max(d[i],d[i+1],d[i+2]),b=Math.min(d[i],d[i+1],d[i+2]);S.push(a?(a-b)/a:0);V.push(a)}S.sort((a,b)=>a-b);return [S[S.length>>1],V.reduce((a,b)=>a+b)/V.length,Array.from(d).filter((v,i)=>i%16<3)]})()"
    for w, h, touch in ((1440, 900, False), (390, 844, True), (844, 390, True)):
        pg = page(w, h, 'lang=ko', touch); R = {'dark': [pg.evaluate('OE.G.look()'), pg.evaluate(SAT)]}
        for k in ('atlas', 'color'):
            pg.click('.usn-gear-b'); pg.wait_for_selector('.sk-' + k); pg.evaluate("k=>document.querySelector('.sk-'+k).click()", k); pg.wait_for_timeout(300); on = pg.get_attribute('.sk-' + k, 'aria-pressed') == 'true'; pg.reload(); pg.wait_for_function('window.OE&&!document.getElementById("usLoader")&&OE.M.ready===OE.M.items.length', timeout=200000); rest(pg); R[k] = [pg.evaluate('OE.G.look()'), pg.evaluate(SAT), on]
        ok(f'{w}×{h} 지구본 색 셋: 기본은 우주 다크(밤 면 0.30), 고른 색은 다시 열어도 그대로', R['dark'][0]['floor'] == .3 and not R['dark'][0]['atlas'] and R['atlas'][0]['atlas'] == 1 and R['color'][0]['color'] == 1 and not R['color'][0]['atlas'] and not R['dark'][0]['color'] and R['atlas'][2] and R['color'][2]); ok(f'{w}×{h} 세 색이 서로 다르고 컬러가 가장 밝다', R['color'][1][1] > max(R['dark'][1][1], R['atlas'][1][1]) + 8 and sum(abs(a - b2) for a, b2 in zip(R['atlas'][1][2], R['dark'][1][2])) / len(R['dark'][1][2]) > 4, {k: [round(x, 2) for x in v[1][:2]] for k, v in R.items()}); ok(f'{w}×{h} 세계사 색에서 맞닿은 나라끼리 같은 색 0', pg.evaluate('OE.G.clash') == [], pg.evaluate('OE.G.clash')); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    print('\n■ 색을 누른 순간(휴대폰은 손가락으로)')
    COVER = "()=>{let n=0,k=0;for(let y=4;y<innerHeight;y+=8)for(let x=4;x<innerWidth;x+=8)if(OE.G.ground(x,y)){n++;const e=document.elementFromPoint(x,y);if(e&&e.closest('.usn-gear'))k++}return Math.round(k/n*100)}"   # 펼친 패널이 지구본을 가리는 비율
    SETTLE = "async w=>{const a=performance.now(),f=()=>{const k=OE.G.look();return k.color===w[0]&&k.atlas===w[1]};while(!f()&&performance.now()-a<15000)await new Promise(r=>setTimeout(r,40));return [f(),Math.round(performance.now()-a)]}"
    def disc(pg):   # 지구본이 그려진 화소만 모은 평균 밝기와 채도. 이름표와 모형은 숨기고 잰다
        pg.evaluate("()=>{document.getElementById('labels').style.visibility='hidden';OE.G.models.visible=false;OE.G.touch()}"); pg.wait_for_timeout(500); g = pg.evaluate("()=>{const o=[];for(let y=120;y<innerHeight-100;y+=9)for(let x=4;x<innerWidth;x+=9)if(OE.G.ground(x,y)&&document.elementFromPoint(x,y)===OE.G.renderer.domElement)o.push([x,y]);return o}"); a = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').load(); P = [a[x, y] for x, y in g]; pg.evaluate("()=>{document.getElementById('labels').style.visibility='';OE.G.models.visible=true;OE.G.touch()}"); return round(sum(sum(p) / 3 for p in P) / len(P)), round(sum(max(p) - min(p) for p in P) / len(P))
    for w, h, touch in ((1440, 900, False), (390, 844, True), (360, 740, True), (844, 390, True)):
        pg = page(w, h, 'lang=ko', touch); hit = pg.tap if touch else pg.click; pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); D = {'dark': disc(pg)}
        for k, want in (('color', [1, 0]), ('atlas', [0, 1]), ('dark', [0, 0])):
            hit('.usn-gear-b'); pg.wait_for_timeout(700); hit('.sk-' + k); z = pg.evaluate(SETTLE, want); pg.wait_for_timeout(300); c = pg.evaluate(COVER); ok(f'{w}×{h} {k}: 한 번 눌러 바뀌고, 패널이 지구본을 가리는 비율 25% 이하', z[0] and c <= 25 and pg.get_attribute('.sk-' + k, 'aria-pressed') == 'true' and pg.is_visible('.oe-go') == (w >= 900), f'{z[1]}ms, 가림 {c}%'); pg.wait_for_function("!document.querySelector('.usn-gear.is-open')", timeout=20000); pg.wait_for_timeout(700); D[k] = disc(pg)
        ok(f'{w}×{h} 컬러는 우주 다크보다 평균 밝기 35 이상 밝고 채도는 2배 이상', D['color'][0] >= D['dark'][0] + 35 and D['color'][1] >= D['dark'][1] * 2, D); hit('.usn-gear-b'); pg.wait_for_timeout(700); z = pg.evaluate("(()=>{const p=document.querySelector('.oe-pan'),r=p.closest('.usn-gear-p').getBoundingClientRect();return [[...p.children].filter(e=>!e.offsetHeight).length,Math.round(r.height),p.offsetHeight]})()"); ok('⚙ 를 다시 열면 설정이 모두 나온다', z[0] == 0 and pg.is_visible('.oe-go') and z[1] >= z[2] - 4, z); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    print('\n■ 세 색의 가독성'); KEY = 'usannote_oe_color_v1'
    for w, h, touch in ((1440, 900, False), (390, 844, True), (844, 390, True)):
        tag = f'{w}x{h}'
        for v, nm in (('dark', '우주 다크'), ('atlas', '세계사'), ('color', '컬러')):
            pg = page(w, h, 'lang=ko', touch, init=f"localStorage.setItem('{KEY}','{v}')", reduced_motion='reduce'); pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); shot(pg, tag + f'-6-{v}.jpg') if v != 'dark' else None; a, q = legible(pg); ok(f'{tag} {nm}: 이름표 명암비 4.5 이상', a[0][0] >= 4.5, f'{len(a)}개, 가장 낮은 값 {a[0][0]} {a[0][1]}'); ok(f'{tag} {nm}: 핀과 땅의 명암비 3 이상', q[0][0] >= 3, f'{len(q)}개, 가장 낮은 값 {q[0][0]} {q[0][1]}'); pg.context.close()
    for v, k in (('1', 'color'), ('mono', 'atlas'), ('0', 'dark'), ('엉뚱한 값', 'dark')):
        pg = page(1440, 900, 'lang=ko&gfx=eco', wait=False, init=f"localStorage.setItem('{KEY}','{v}')"); pg.click('.usn-gear-b'); pg.wait_for_selector('.sk'); ok(f'앞선 저장값 {v} → {k}', pg.get_attribute('.sk-' + k, 'aria-pressed') == 'true' and pg.evaluate('OE.G.look().color') == (k == 'color')); pg.context.close()

    print('\n■ 그리는 횟수와 자리'); pg = page(1440, 900, 'lang=ko&perf=1'); s = pg.evaluate('OE.M.stats()'); ok(f'모형 {MN}점이 모두 섰다', s['ready'] == MN == 24 and not s['error'], s['error']); D = []
    for lon in range(-180, 180, 30): pg.evaluate("l=>{OE.G.fly({lon:l,lat:15,d:OE.G.home()},0)}", lon); pg.wait_for_timeout(700); D.append(pg.evaluate('[OE.G.stats.model,OE.G.stats.calls,OE.M.items.filter(e=>e.vis).length]'))
    ok('지구를 한 바퀴 돌려도 모형 전체가 드로우콜 2회 이하', max(d[0] for d in D) <= 2, f'모형 {max(d[0] for d in D)}회, 화면 전체 {max(d[1] for d in D)}회, 삼각형 {round(s["tris"]):,}'); N = []
    for m in [x['id'] for x in s['items']]:
        pg.evaluate('m=>OE.open(m)', m); rest(pg); pg.wait_for_function('m=>OE.M.near&&OE.M.near.id===m', arg=m, timeout=90000); pg.wait_for_timeout(500)
        N.append(pg.evaluate("""m=>{const x=OE.items.find(q=>q.m===m),e=OE.M[m],o=e.obj.matrix.elements,B=e.bottom,p=[o[12]+o[4]*B,o[13]+o[5]*B,o[14]+o[6]*B],r=Math.PI/180,lat=Math.asin(p[1]/Math.hypot(...p))/r,lon=Math.atan2(-p[2],p[0])/r;return [m,OE.M.near.draws,Math.hypot(lat-x.lat,(lon-x.lon)*Math.cos(lat*r)),Math.hypot(...p),OE.M.near.ntris]}""", m))
    ok('고른 모형도 1~2회', all(1 <= q[1] <= 2 for q in N), ' '.join(f'{q[0]}:{q[1]}' for q in N)); ok('모형의 밑면 한가운데가 항목의 위도 · 경도에 있다(오차 0.01도 안, 땅 높이)', all(q[2] < .01 and abs(q[3] - 1) < 1e-4 for q in N), max(round(q[2], 5) for q in N)); ok('오류 0', not pg.errs, pg.errs[:3])
    if SHOT: json.dump({'batch': {'draws': 2, 'tris': round(s['tris']), 'models': MN}, 'near': {q[0]: {'draws': q[1], 'tris': round(q[4])} for q in N}}, open(os.path.join(CAP, 'stats.json'), 'w'), indent=1)
    pg.context.close()

    print('\n■ 근현대 랜드마크와 연도 타임랩스')
    # 한 장마다: 아직 오지 않은 해의 항목이 보이거나 모형이 서 있으면 적는다. 닿은 해마다 그 모형이 서 있는지와 글의 겹침을 잰다
    SPY = "(()=>{window.EARLY=[];(function f(){const q=OE.lapse();if(q&&OE.S.year!==null){for(const x of OE.items)if(x.vis&&x.year>OE.S.year)EARLY.push([OE.S.year,x.id]);for(const e of OE.M.items)if(e.want&&e.k>.5&&OE.by[e.id].year>OE.S.year)EARLY.push([OE.S.year,'모형 '+e.id])}requestAnimationFrame(f)})()})()"
    YR = {x['id']: x['year'] for x in DATA}; WANT = sorted((YR[m], m) for m in MODERN)
    for w, h, touch in ((1440, 900, False), (390, 844, True), (844, 390, True)):
        pg = page(w, h, 'lang=ko', touch); tag = f'{w}x{h}'
        for m, nb in (('empire', 'her-statue-of-liberty'), ('lotte', 'geunjeong')):
            z = []
            for d in (0, .9, .45, .2):
                pg.evaluate('([m,d])=>{const x=OE.by[m];OE.G.fly({lon:x.lon,lat:x.lat,d:d||OE.G.home()},0)}', [m, d]); pg.wait_for_timeout(1100); z.append(pg.evaluate("([m,nb])=>{const e=OE.M[m],n=OE.G.project(OE.by[nb].v),g=document.querySelector('#ties g:not([visibility=hidden]) line'),o=OE.M[nb];return [e.want,Math.hypot(e.sp[0]-n[0],e.sp[1]-n[1])/e.px,!!g,o?o.want:1,OE.G.stats.model]}", [m, nb]))
            near = z[1:]; ok(f'{tag} {m} ↔ {nb}: 벌려 서서 둘 다 보이고 점선이 실제 위치를 잇는다', all(q[0] and q[1] >= .94 and q[2] and q[3] for q in near) and max(q[4] for q in z) <= 2, [round(q[1], 2) for q in z])
        pg.evaluate("OE.open('empire')"); rest(pg); ok(f'{tag} 고르면 실제 좌표로 돌아온다', pg.evaluate("OE.M.empire.pos.distanceTo(OE.M.empire.at)<1e-4"))
        T2 = []
        for m in MODERN:
            pg.evaluate('m=>OE.open(m)', m); rest(pg); v = pg.evaluate("(()=>{const e=OE.M[OE.S.item.m],x=OE.S.item,t=(e.top-e.bottom)*e.rad/e.R,p=OE.G.project(x.v.clone().multiplyScalar(1+t)),b=document.getElementById('cats').getBoundingClientRect().bottom;return [x.id,Math.round(p[1]-b)]})()"); r = pg.evaluate(MEASURE)
            if v[1] < 0 or not clean(r): T2.append([v, why(r)])
        ok(f'{tag} 12점 모두 꼭대기가 칩 아래에 들고 글 겹침 0', not T2, T2[:3]); pg.evaluate('OE.close()'); rest(pg)
        pg.evaluate(SPY); pg.click('.usn-gear-b'); pg.wait_for_timeout(700); pg.click('.oe-go'); G2 = []; B2 = []
        for i in range(len(WANT)):
            pg.wait_for_function('i=>{const q=OE.lapse();return q&&q.i===i&&q.step!=="go"}', arg=i, timeout=90000, polling=30); pg.wait_for_timeout(500); G2.append(tuple(pg.evaluate("(()=>{const q=OE.lapse();return [OE.S.year,q.id,+document.getElementById('yN').textContent===OE.S.year,OE.M[q.id].want]})()"))); r = pg.evaluate(MEASURE); B2.append(why(r)) if not clean(r) else None
            if i == 2: shot(pg, tag + '-7-timelapse-1931.jpg')
        ok(f'{tag} 타임랩스: 12점이 저마다 그 해에 선다', [q[:2] for q in G2] == WANT and all(q[2] and q[3] for q in G2), G2 if [q[:2] for q in G2] != WANT else ''); ok(f'{tag} 타임랩스: 연도 글과 이름표 · 칩 겹침 0', not B2, B2[:2]); pg.wait_for_function('!OE.lapse()', timeout=90000); e = pg.evaluate('EARLY'); ok(f'{tag} 아직 오지 않은 해의 핀과 모형을 미리 보이지 않는다', not e, e[:4]); ok(f'{tag} 끝나면 모두 다시 보인다', pg.evaluate("OE.S.year===null&&document.getElementById('year').hidden&&OE.items.every(x=>x.vis)"))
        pg.evaluate('OE.play()'); pg.wait_for_timeout(600); (pg.touchscreen.tap if touch else pg.mouse.click)(w * .45, h * .6); pg.wait_for_timeout(300); ok(f'{tag} 화면을 누르면 멈추고 아무 창도 열리지 않는다', pg.evaluate('!OE.lapse()&&OE.S.year===null') and not pg.is_visible('#card') and not pg.is_visible('#sheet')); R2 = []
        for l in LANGS:
            pg.evaluate('l=>OE.lang(l)', l); pg.wait_for_timeout(300); pg.evaluate('OE.play()'); pg.wait_for_timeout(500); v = pg.evaluate("ids=>{const t=document.getElementById('yT'),b=[];for(const m of ids){t.textContent=OE.name(m);const r=document.getElementById('year').getBoundingClientRect();if(r.left<8||r.right>innerWidth-8||t.getClientRects().length>1)b.push(m)}return b}", MODERN); R2 += [[l, v]] if v or not pg.inner_text('#yH') else []; pg.evaluate('OE.year(null)')
        ok(f'{tag} 5개국어 이름이 한 줄에 든다', not R2, R2); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
    pg = page(1440, 900, 'lang=ko&year=1931'); ok('?year=1931: 1931년까지 세워진 모형만', pg.evaluate("OE.items.every(x=>x.vis===(x.year<=1931))&&OE.S.year===1931") and pg.inner_text('#yN') == '1931'); pg.context.close()
    pg = page(1440, 900, 'lang=ko&year=play&clean=1', wait=False, reduced_motion='reduce'); pg.wait_for_function('OE.lapse()', timeout=30000); ok('?year=play&clean=1: 조작 안내 없이 바로 돈다(동작 줄이기 포함)', pg.evaluate("!!OE.lapse()&&!document.getElementById('yH').textContent")); pg.context.close()

    print('\n■ 마우스(PC)'); pg = page(1440, 900, 'lang=ko'); pg.click('#cats .chip:nth-child(5)'); rest(pg); ok('칩 → 전투만 남고 나라 목록의 수도 바뀐다', pg.evaluate("OE.S.cat==='battle'&&[...document.querySelectorAll('.land small')].reduce((a,e)=>a+ +e.textContent,0)>=OE.items.filter(x=>x.category==='battle').length")); pg.click('.land[data-c=TR]'); rest(pg); ok('카테고리 → 나라: 튀르키예의 전투만', pg.evaluate("OE.S.land==='TR'&&OE.S.list.length>3&&OE.S.list.every(x=>x.country==='TR'&&x.category==='battle')"))
    pg.click('#sF .chip:first-child'); pg.wait_for_timeout(400); ok('창 안의 전체 칩 → 그 나라의 전 항목', pg.evaluate("OE.S.list.length===OE.items.filter(x=>x.country==='TR').length")); pg.keyboard.press('Escape'); rest(pg); ok('Esc 로 닫힌다', not pg.is_visible('#sheet')); pg.click('#cats .chip:first-child'); rest(pg)
    at = "([a,b])=>OE.G.project(OE.G.xyz(a,b))"; x, y = pg.evaluate(at, [101, 62]); pg.mouse.click(x, y); rest(pg); ok('나라 → 카테고리: 지구본의 러시아를 누르면 전 항목', pg.evaluate("OE.S.land==='RU'&&OE.S.sub===''&&OE.S.list.length===OE.items.filter(x=>x.country==='RU').length")); u = pg.url; pg.go_back(); pg.wait_for_timeout(700); ok('뒤로 가기 = 창만 닫힌다(S23)', not pg.is_visible('#sheet') and '/one-earth/' in pg.url)
    pg.evaluate('OE.G.fly({lon:104,lat:24,d:OE.G.home()},0)'); pg.wait_for_timeout(600); d0 = pg.evaluate('OE.G.pose.d'); pg.mouse.move(840, 500)
    for i in range(8): pg.mouse.wheel(0, -100); pg.wait_for_timeout(60)
    ok('휠로 확대', pg.evaluate('OE.G.pose.d') < d0 * .5); a = pg.evaluate('OE.G.pose.lon'); pg.mouse.move(840, 500); pg.mouse.down(); pg.mouse.move(640, 500, steps=6); pg.mouse.up(); pg.wait_for_timeout(300); ok('끌면 지구가 돈다', abs(pg.evaluate('OE.G.pose.lon') - a) > 1)
    pg.evaluate('OE.G.fly({lon:104,lat:24,d:OE.G.home()},0)'); pg.wait_for_timeout(900); lb = "(()=>{const r=[...document.querySelectorAll('.lb.c')].find(e=>!e.hidden&&e.textContent.startsWith('인도')&&!e.textContent.startsWith('인도네')).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"; x, y = pg.evaluate(lb); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 120, y, steps=6); pg.mouse.up(); pg.wait_for_timeout(900); ok('이름표 위에서 끌어도 지구가 돈다', abs(pg.evaluate('OE.G.pose.lon') - 104) > 5); x, y = pg.evaluate(lb); pg.mouse.click(x, y); rest(pg); ok('나라 이름표를 누르면 그 나라가 열린다', pg.evaluate("OE.S.land==='IN'"))
    pg.evaluate("OE.close();OE.open('angkor')"); rest(pg); a = pg.evaluate('[OE.G.pose.head,OE.G.pose.d]'); pg.mouse.move(600, 500); pg.mouse.down(); pg.mouse.move(400, 460, steps=6); pg.mouse.up(); pg.mouse.wheel(0, -240); pg.wait_for_timeout(500); z = pg.evaluate('[OE.G.pose.head,OE.G.pose.d]'); ok('모형을 연 동안에는 모형을 가운데 두고 돌리고 당긴다', abs(z[0] - a[0]) > 20 and z[1] < a[1], z); pg.keyboard.press('Escape'); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 터치(휴대폰)'); pg = page(390, 844, 'lang=ko', True); x, y = pg.evaluate("(()=>{const b=OE.M.boxes.find(b=>b.id==='angkor')||OE.M.boxes[0];return [b.x,b.y]})()"); pg.touchscreen.tap(x, y); rest(pg); ok('모형을 누르면 카드가 열린다', pg.is_visible('#card') and pg.evaluate('!!OE.S.item.m'), pg.inner_text('#cT')); pg.tap('#cN'); rest(pg); ok('다음 모형으로', pg.is_visible('#card')); pg.tap('#cC'); rest(pg); ok('카드에서 그 나라의 전 항목으로', pg.is_visible('#sheet') and not pg.is_visible('#card')); ok('나라로 옮기면 모형의 가까운 모습과 금빛 고리가 걷힌다', pg.evaluate('!OE.M.sel&&!OE.M.near')); pg.tap('#sL .it'); rest(pg); ok('목록 → 카드', pg.is_visible('#card')); pg.go_back(); pg.wait_for_timeout(700); ok('뒤로 가기: 카드 → 목록', pg.is_visible('#sheet') and not pg.is_visible('#card')); pg.go_back(); pg.wait_for_timeout(700); ok('뒤로 가기: 목록 → 지구본', not pg.is_visible('#sheet'))
    small = pg.evaluate("[...document.querySelectorAll('.chip,.land,#home,.usn-gear-b,.usn-find-b')].filter(e=>{const r=e.getBoundingClientRect(),b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute'?Math.max(0,-parseFloat(b.top)||0)*2:0;return r.width&&r.height+x<40}).length"); ok('누르는 자리 40px 이상', small == 0, small); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()

    # 미리보기 서버(githack)는 그림만 다른 주소로 넘긴다. 그때도 지구가 그려져야 한다(2027-01-02 휴대폰에서 검은 지구본이 나온 까닭)
    print('\n■ 그림이 다른 주소로 넘어가는 서버')
    class Raw(Hd):
        def end_headers(self): self.send_header('Access-Control-Allow-Origin', '*'); super().end_headers()
    raw = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Raw, directory=ROOT)); threading.Thread(target=raw.serve_forever, daemon=True).start()
    class Hop(Hd):
        def do_GET(self):
            if self.path.split('?')[0].endswith(('.webp', '.png', '.jpg')): self.send_response(302); self.send_header('Location', f'http://127.0.0.1:{raw.server_port}{self.path}'); self.end_headers(); return
            super().do_GET()
    hop = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hop, directory=ROOT)); threading.Thread(target=hop.serve_forever, daemon=True).start(); keep, URL = URL, f'http://127.0.0.1:{hop.server_port}/one-earth/index.html'
    for v in ('dark', 'atlas', 'color'):
        pg = page(390, 844, 'lang=ko', True, init=f"localStorage.setItem('usannote_oe_color_v1','{v}')"); z = pg.evaluate(SAT); pg.evaluate("OE.G.fly({lon:127,lat:37,d:.5},0)"); pg.wait_for_function('OE.G.patch.n>0||OE.G.patch.fail', timeout=60000); ok(f'{v}: 지구와 가까운 조각이 그려지고 알림 글이 없다', pg.evaluate('!!OE.G.up&&!OE.G.patch.fail') and z[1] > 25 and not pg.is_visible('#fail') and not pg.errs, [round(z[1]), pg.errs[:2]]); pg.context.close()
    URL = keep

    print('\n■ 예비 길'); pg = page(390, 844, 'lang=ko&clean=1', True); ok('?clean=1 에 조작 요소가 없다', pg.evaluate("['#top','#cats','#lands','.usn-gear','#card','#sheet','#hint'].every(s=>[...document.querySelectorAll(s)].every(e=>getComputedStyle(e).display==='none'))")); pg.context.close()
    pg = page(390, 844, 'lang=en&item=petra&country=JO', True); ok('?item= 주소로 바로 열린다', pg.evaluate("OE.S.item&&OE.S.item.id==='petra'") and pg.inner_text('#cT').startswith('Al-Khazneh')); pg.context.close()
    pg = page(390, 844, 'lang=ko', True, False, "HTMLCanvasElement.prototype.getContext=(f=>function(t,...a){return /webgl/.test(t)?null:f.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)"); pg.wait_for_timeout(800); pg.tap('.land'); pg.wait_for_timeout(500); ok('3D 를 못 그리는 기기에서는 나라 목록으로 본다', pg.is_visible('#sheet')); pg.context.close()
    pg = page(1440, 900, 'lang=ko', init='delete window.Worker'); ok('작업자를 못 쓰는 브라우저에서도 모두 선다', pg.evaluate('OE.M.ready===OE.M.items.length&&!OE.M.error') and not pg.errs, pg.errs[:2]); pg.context.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
