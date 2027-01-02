#!/usr/bin/env python3
"""배경화면 창(wallpaper.js)과 즐겨찾기만 보기 검사. 저장소 맨 위에서: python3 one-earth/tools/qa_wall.py [--shots]   하나라도 어긋나면 1 로 끝난다
세 화면(390×844 · 844×390 · 1440×900) × 5개국어의 겹침 · 잘림 · 넘침, 즐겨찾기 거르기, 표시와 글씨 스위치, 지구본 색 셋, 네 배속, 아직 다다르지 않은 해, 네 크기의 PNG 와 미리보기가 같은 구도인지, 닫은 뒤 본 화면이 그대로인지를 본다
--shots 는 captures/ 의 wall-*.jpg 를 다시 찍는다"""
import base64, functools, http.server, io, json, os, sys, threading
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); CAP = os.path.join(ROOT, 'one-earth/captures'); SHOT = '--shots' in sys.argv; FAV = ['exploration-map', 'first-ocean-crossings-3d', 'world-architecture-3d']
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/one-earth/'; bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None, {}) else ''), flush=True)
    if not v: bad.append(name)
# 창 안: 낱낱의 단추와 글이 서로 1px 넘게 겹치는지, 제 상자보다 긴지, 창 밖으로 나가는지, 누르는 자리가 40px 이상인지. 밀어서 보는 #wO 는 끝까지 펼쳐 놓고 잰다
MEASURE = """()=>{const o=document.getElementById('wO'),W=innerWidth,H=innerHeight,nm=e=>e.id||e.textContent.trim().slice(0,20),R=e=>e.getBoundingClientRect(),hit=(a,b)=>{a=R(a);b=R(b);return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1},bad=[],vis=e=>e.getClientRects().length&&!e.hidden;
const top=['#wT','#wX','#wF','#wG','#wR','#wV','#wO','#wD','.usn-wm'].map(s=>document.querySelector(s)).concat(document.querySelector('#wM').textContent?[document.querySelector('#wM')]:[]);for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++)if(hit(top[i],top[j]))bad.push('겹침 '+nm(top[i])+' × '+nm(top[j]));top.forEach(e=>{const r=R(e);if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)bad.push('밖 '+nm(e))});
const L=[...o.querySelectorAll('h3,p,button,input')].filter(vis);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(hit(L[i],L[j]))bad.push('겹침 '+nm(L[i])+' × '+nm(L[j]));[...L,...document.querySelectorAll('#wT,#wD,#wV button')].forEach(e=>{if(e.scrollWidth>e.clientWidth+1)bad.push('잘림 '+nm(e))});[...document.querySelectorAll('#wall button')].filter(vis).forEach(e=>{const r=R(e);if(r.height<43.5||r.width<39.5)bad.push('작은 단추 '+nm(e))});
if(document.documentElement.scrollWidth>W||o.scrollWidth>o.clientWidth)bad.push('가로 넘침');const f=R(document.getElementById('wF')),s=OE.studio.state();if(Math.abs(f.width/f.height-(s.mode==='phone'?9/16:16/9))>.02)bad.push('비율 '+f.width+'×'+f.height);return bad}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, fav, q='lang=ko', touch=False, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', accept_downloads=True, **k); pg = c.new_page(); pg.errs = []; pg.bm = json.dumps(fav)
        c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e)[:300])); pg.on('console', lambda m: pg.errs.append('console ' + m.text[:300]) if m.type == 'error' or 'one-earth' in m.text else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pg.add_init_script("localStorage.setItem('usannote_bookmarks_v1',%s)" % json.dumps(pg.bm)); pg.goto(URL + '?' + q); pg.wait_for_function('!document.getElementById("usLoader")&&document.documentElement.classList.contains("ready")&&OE.M.ready===12&&OE.idle()', timeout=200000); return pg
    def wall(pg): pg.evaluate('OE.wall()'); pg.wait_for_selector('#wall:not([hidden])'); pg.wait_for_timeout(1200)
    st = lambda pg: pg.evaluate('OE.studio.state()'); pick = lambda pg, row, i: pg.click(f'#wO [data-k={row}] .wseg button:nth-child({i})')
    def still(pg):   # 이름표가 다 나타나고 더 그리지 않을 때까지
        a = -1
        for _ in range(60):
            pg.wait_for_timeout(350); f = pg.evaluate('OE.studio.frames')
            if f == a: return
            a = f
    def image(pg, size): u = pg.evaluate('s=>{const c=OE.studio.draw(s);return c&&c.toDataURL("image/png")}', size); return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
    def diff(a, c): return sum(ImageStat.Stat(ImageChops.difference(a, c)).mean) / 3
    shot = lambda pg, f: SHOT and pg.screenshot(path=os.path.join(CAP, f), type='jpeg', quality=86)

    for w, h, touch in ((390, 844, True), (844, 390, True), (1440, 900, False)):
        print(f'\n■ {w}×{h}')
        for l in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
            pg = page(w, h, FAV, 'lang=' + l, touch); wall(pg); R = pg.evaluate(MEASURE); still(pg); l == 'ko' and shot(pg, f'wall-{w}x{h}-1.jpg')
            pick(pg, 'ratio', 2 if st(pg)['mode'] == 'phone' else 1); pg.wait_for_timeout(400); R += pg.evaluate(MEASURE); still(pg); l == 'ko' and shot(pg, f'wall-{w}x{h}-2.jpg')
            pg.evaluate('document.getElementById("wM").textContent=document.getElementById("wD").textContent.repeat(2)'); R += pg.evaluate(MEASURE); ok(f'{l} 두 비율: 겹침 · 잘림 · 넘침 0, 단추 40px 이상', not R, R[:4]); ok(f'{l} JS 오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()

    print('\n■ 무엇을 그리는가'); pg = page(1440, 900, FAV); want = pg.evaluate('f=>OE.items.filter(x=>f.includes((/^usn:([^#]+)/.exec(x.source)||[])[1])).length', FAV); routes = json.load(open(os.path.join(ROOT, 'one-earth/data/routes.json'), encoding='utf-8'))['routes']; before = pg.evaluate('({d:OE.G.pose.d,lon:OE.G.pose.lon,lat:OE.G.pose.lat,s:OE.G.size(),vis:OE.items.filter(x=>x.vis).length,look:OE.G.look()})')
    pg.click('.usn-gear-b'); pg.wait_for_timeout(800); pg.click('.oe-go:has-text("배경화면 만들기")'); pg.wait_for_selector('#wall:not([hidden])'); s = st(pg); ok('⚙ 에서 열리고 즐겨찾기한 작품의 항목과 경로만 선다', s['items'] == want > 0 and s['ways'] == sum(r['w'] in FAV for r in routes), [s['items'], s['ways']]); pick(pg, 'show', 2); s = st(pg); ok('전체로 바꾸면 모든 항목', s['items'] == pg.evaluate('OE.items.length') and s['ways'] == len(routes)); pick(pg, 'show', 1)
    S = ([1080, 1920], [1440, 2560]), ([2560, 1440], [3840, 2160])
    for i, m in enumerate(('phone', 'pc')):
        pick(pg, 'ratio', i + 1); still(pg); pre = Image.open(io.BytesIO(base64.b64decode(pg.evaluate('document.getElementById("wC").toDataURL("image/png")').split(',')[1]))).convert('RGB')
        for j, z in enumerate(S[i]):
            pick(pg, 'size', j + 1)
            with pg.expect_download(timeout=120000) as dl: pg.click('#wD')
            f = dl.value; im = Image.open(f.path()); e = diff(im.convert('RGB').resize(pre.size, Image.LANCZOS), pre); ok(f'{m} PNG {z[0]}×{z[1]}: 크기 그대로, 미리보기와 같은 구도', im.format == 'PNG' and list(im.size) == z and f.suggested_filename.endswith(f'-{m}-{z[0]}x{z[1]}.png') and e < 4, f'{f.suggested_filename}, 차이 {e:.2f}/255'); pg.wait_for_function('!OE.studio.state().busy')
            if SHOT and not j: im.convert('RGB').save(os.path.join(CAP, f'wall-png-{m}.jpg'), quality=90)
    pick(pg, 'ratio', 1); still(pg); full = image(pg, S[0][0])
    for k in ('arrows', 'labels', 'pins', 'time', 'mark', 'years', 'sig'):
        pg.click(f'#wO [data-l={k}]'); still(pg); off = image(pg, S[0][0]); box = ImageChops.difference(full, off).point(lambda v: 255 if v > 12 else 0).getbbox(); only = k not in ('mark', 'sig') or box and box[0] > 540 and box[1] > 1740; only = only and (k not in ('time', 'years') or box and box[1] > 1300)
        pg.click(f'#wO [data-l={k}]'); still(pg); ok(f'표시 스위치 {k}: 끄면 그것만 사라지고 켜면 돌아온다', bool(box) and only and diff(full, image(pg, S[0][0])) < 1.2, box)
    # 글씨 전체를 끄면: 캔버스에 적는 글이 0·1 비와 잘려 나가는 서명 글뿐이고, 서명 자리에는 우산 한 칸만 남는다
    SPY = "s=>{const P=CanvasRenderingContext2D.prototype,f=P.fillText,L=new Set();P.fillText=function(t){L.add(t);return f.apply(this,arguments)};OE.studio.draw(s);P.fillText=f;return [...L]}"; some = pg.evaluate(SPY, S[0][0]); pg.click('#wO [data-l=words]'); still(pg); none = pg.evaluate(SPY, S[0][0]); a = image(pg, S[0][0]); pg.evaluate('OE.studio.seek(.5)'); still(pg); mid = pg.evaluate(SPY, S[0][0]); pg.evaluate('OE.studio.seek(1)'); still(pg); pg.click('#wO [data-l=mark]'); still(pg); box = ImageChops.difference(a, image(pg, S[0][0])).point(lambda v: 255 if v > 12 else 0).getbbox(); dis = pg.is_disabled('#wO [data-l=sig]'); pg.click('#wO [data-l=mark]')
    ok('글씨 전체를 끄면 재생 중에도 글이 0건이고 우산만 남는다', len(some) > 5 and set(none + mid) <= {'0', '1', 'usannote.com'} and box[2] - box[0] < 2.7 * 12.5 * 2.5 and box[2] <= 965, [none, mid, box]); ok('우산 마크를 끄면 그 글씨 스위치도 쉰다', dis); pg.click('#wO [data-l=words]'); still(pg); ok('글씨 전체를 다시 켜면 모두 돌아온다', diff(full, image(pg, S[0][0])) < 1.2 and pg.evaluate("['words','labels','years','sig'].every(k=>document.querySelector('#wO [data-l='+k+']').getAttribute('aria-checked')==='true')"))
    with_ = image(pg, S[0][0]); seen = pg.is_visible('#wK'); pg.click('#wO [data-l=clock]'); still(pg); e = diff(with_, image(pg, S[0][0])); ok('시계 자리는 미리보기에만 있다', seen and not pg.is_visible('#wK') and e < .6, round(e, 2)); K = []
    for i in (2, 3, 1): pick(pg, 'skin', i); still(pg); K.append(image(pg, S[0][0]))
    ok('지구본 색 셋이 서로 다르고 우주 다크로 돌아온다', diff(K[0], K[1]) > 2 and diff(K[1], K[2]) > 2 and diff(K[2], full) < 1.2, [round(diff(K[0], K[1]), 1), round(diff(K[1], K[2]), 1)])

    print('\n■ 재생'); T = []
    for i, v in enumerate((.5, 1, 2, 4)):
        pg.evaluate('OE.studio.seek(0)'); pg.click(f'#wV button:nth-child({i + 1})'); pg.click('#wG'); pg.wait_for_timeout(200); a = pg.evaluate('[OE.studio.state().P,performance.now()]'); pg.wait_for_timeout(1500); c = pg.evaluate('[OE.studio.state().P,performance.now()]'); pg.click('#wG'); T.append((c[0] - a[0]) / (c[1] - a[1]) * 24000 / v)
    ok('네 배속이 적힌 빠르기로 흐른다(1배속 24초, 느린 검사 기기라 아래로 30%까지)', all(.7 < x < 1.05 for x in T), [round(x, 2) for x in T])
    G = []
    for q in (0, .2, .5, .8, 1): pg.evaluate('q=>OE.studio.seek(q)', q); still(pg); G.append(st(pg)['seen'])
    ok('항목은 연도 차례로 늘고, 처음에는 0, 끝에는 전부', G == sorted(G) and G[0] == 0 and G[-1] == want and G[1] < G[3], G)
    pick(pg, 'size', 1); pg.click('#wV button:nth-child(2)'); pg.evaluate('OE.studio.seek(.45)'); pg.click('#wG'); pg.wait_for_timeout(600)
    with pg.expect_download(timeout=120000) as dl: pg.click('#wD')
    ok('재생하는 중에도 그 장면을 내려받고 재생은 이어진다', Image.open(dl.value.path()).size == (1080, 1920) and st(pg)['playing']); pg.click('#wG')
    x = pg.locator('#wC').bounding_box(); c0 = st(pg)['cam']; pg.mouse.move(x['x'] + 90, x['y'] + 200); pg.mouse.down(); pg.mouse.move(x['x'] + 190, x['y'] + 230, steps=6); pg.mouse.up(); pg.mouse.wheel(0, -200); c1 = st(pg)['cam']; ok('끌면 돌고 휠로 커진다', c1['lon'] != c0['lon'] and c1['lat'] > c0['lat'] and c1['z'] > c0['z'])

    print('\n■ 닫기'); here = pg.url; pg.go_back(); pg.wait_for_timeout(900); ok('뒤로 가기는 창만 닫는다', not pg.is_visible('#wall') and pg.url.split('?')[0] == here.split('?')[0]); pg.wait_for_timeout(1500); a = pg.evaluate('({s:OE.G.size(),vis:OE.items.filter(x=>x.vis).length,look:OE.G.look(),inert:[...document.body.children].some(e=>e.inert),lb:OE.labels().length})'); ok('본 화면의 크기 · 색 · 핀 · 이름표가 돌아온다', a['s'] == before['s'] and a['vis'] == before['vis'] and a['look'] == before['look'] and not a['inert'] and a['lb'] > 3, a)
    wall(pg); pg.keyboard.press('Escape'); pg.wait_for_timeout(500); ok('Esc 로 닫고 다시 열 수 있다', not pg.is_visible('#wall')); wall(pg); pg.click('#wX'); pg.wait_for_timeout(500); ok('× 로 닫는다', not pg.is_visible('#wall')); ok('즐겨찾기 값을 바꾸지 않고, 새로 저장한 값이 없다', pg.evaluate("localStorage.getItem('usannote_bookmarks_v1')") == pg.bm and not pg.evaluate("Object.keys(localStorage).filter(k=>/wall/i.test(k)).length"))

    print('\n■ 본 화면의 즐겨찾기만 보기'); pg.click('.usn-gear-b'); pg.wait_for_timeout(800); pg.click('.oe-pan .fv:nth-child(2)'); pg.wait_for_timeout(800); ok('그 항목의 핀만 남고 주소에 적힌다', pg.evaluate('OE.items.filter(x=>x.vis).length') == want and 'fav=1' in pg.url, pg.text_content('#sub')); ok('나라 목록과 칩의 수도 같다', pg.evaluate("document.querySelector('#cats small').textContent") == str(want)); pg.evaluate("OE.cat('battle')"); pg.wait_for_timeout(300); v = pg.evaluate('[OE.items.filter(x=>x.vis).length,OE.items.filter(x=>x.vis&&x.category!=="battle").length]'); ok('카테고리와 함께 거른다', v[0] > 0 and v[1] == 0, v); ok('JS 오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()
    R = []
    for w, h in ((390, 844), (1440, 900)):
        for l in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
            pg = page(w, h, FAV, f'lang={l}&fav=1&cat=exploration', w < 500); r = pg.evaluate("(()=>{const s=document.getElementById('sub').getBoundingClientRect(),f=document.querySelector('.usn-find-b').getBoundingClientRect(),e=document.getElementById('sub');return [Math.round(f.left-s.right),e.scrollWidth-e.clientWidth]})()"); R += [[w, l, r]] if r[0] < 0 or r[1] > 1 else []; pg.context.close()
    ok('즐겨찾기 · 카테고리 수를 적은 줄이 5개국어에서 🔍 와 겹치지 않는다', not R, R)
    pg = page(390, 844, [], 'lang=ko&fav=1', True); pg.wait_for_timeout(1300); ok('즐겨찾기가 없으면 까닭을 알린다', '즐겨찾기가 없습니다' in pg.text_content('#hint')); wall(pg); ok('배경화면 창도 알리고, 전체를 고르면 그려진다', pg.is_visible('#wN')); pg.click('#wO [data-k=show] .wseg button:nth-child(2)'); ok('전체를 고르면 안내가 사라진다', not pg.is_visible('#wN') and not pg.errs, pg.errs[:3]); pg.context.close()
    pg = page(390, 844, FAV, 'lang=ko', True, reduced_motion='reduce'); wall(pg); pg.evaluate('OE.studio.seek(.3)'); pg.wait_for_timeout(300); a = pg.evaluate('OE.G.pose.lon'); pg.evaluate('OE.studio.seek(.7)'); pg.wait_for_timeout(300); ok('동작 줄이기: 지구를 돌리지 않고 항목만 차례로', abs(pg.evaluate('OE.G.pose.lon') - a) < .01); pg.context.close()
    pg = page(390, 844, FAV, 'lang=ko&clean=1', True); ok('?clean=1 에는 창도 단추도 없다', not pg.query_selector('#wall') and not pg.query_selector('.oe-pan')); pg.context.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (': ' + ' · '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
