#!/usr/bin/env python3
"""디지털 박물관 로비의 중앙 전시(유적 10점 + 백경 · 노틸러스호) 검사. 저장소 맨 위에서: python3 museum-lobby/tools/qa_exhibits.py
카드, LOD 전환, 길 비키기, 밤의 횃불, ?perf=1, 세 화면 × 5개국어를 본다. 단계별 삼각형 · 그리기 수는 captures/exhibits.json 에 남긴다. 하나라도 어긋나면 1 로 끝난다."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); src = open(os.path.join(ROOT, 'museum-lobby/tools/qa.py'), encoding='utf-8').read(); OVER = src.split('OVER = """')[1].split('"""')[0]  # 겹침 · 잘림을 재는 식은 qa.py 의 것을 쓴다
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/museum-lobby/'; LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'); NOLINK = ('greatwall', 'moby-dick'); bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info != '' else ''), flush=True)
    if not v: bad.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w, h, q='', touch=False, block=None, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, locale='ko-KR', **k); pg = c.new_page(); pg.errs = []
        if block: pg.add_init_script(block)
        c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
        pg.on('pageerror', lambda e: pg.errs.append('pageerror ' + str(e))); pg.on('console', lambda m: pg.errs.append('console ' + m.text) if m.type == 'error' or 'lobby exhibit' in m.text else None); pg.on('response', lambda r: pg.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None); pg.on('requestfailed', lambda r: pg.errs.append('failed ' + r.url) if r.failure and 'ABORTED' not in r.failure else None)
        pg.goto(URL + '?lang=ko&' + q); pg.wait_for_function('window.LOBBY&&!document.getElementById("usLoader")', timeout=120000); pg.wait_for_function('LOBBY.ex.ready', timeout=170000); pg.wait_for_timeout(1200); return pg
    st = lambda pg: pg.evaluate('LOBBY.state()'); stats = lambda pg: pg.evaluate('LOBBY.ex.stats()')
    def rest(pg): pg.wait_for_timeout(250); pg.wait_for_function('!LOBBY.state().go', timeout=120000); pg.wait_for_timeout(900)
    def near(pg, i): pg.wait_for_function('i=>LOBBY.state().near.includes(i)', arg=i, timeout=120000)
    LANG = "i=>document.querySelectorAll('.lb-seg')[1].children[i].click()"
    # 화면을 그리지 않고 카드만 차례로 열어 본다
    CARDS = """async f=>{const g=eval('('+f+')'),o=[];for(const w of LOBBY.shows){LOBBY.open(w,true,true);const i=document.getElementById('cI'),c=document.getElementById('cO'),t=s=>document.getElementById(s).textContent;if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r});const s=c.hidden?0:(await fetch(c.href,{method:'HEAD'})).status,r=g(),B=[...document.querySelectorAll('#cA button,#cO,#cX')].filter(e=>!e.hidden).map(e=>{const q=e.getBoundingClientRect();return Math.min(q.width,q.height)});o.push({id:w.id,s,href:c.href,img:i.naturalWidth,t:t('cT'),d:t('cD').length,y:t('cY').length,z:t('cZ').length,o:r.o,cut:r.cut,x:r.x,min:Math.min(...B)})}LOBBY.close();return o}"""
    def cards(pg, w, h):
        for i, l in enumerate(LANGS):
            pg.evaluate(LANG, i); R = pg.evaluate(CARDS, OVER); x = [r for r in R if r['s'] != (0 if r['id'] in NOLINK else 200) or not (r['img'] and r['t'] and r['d'] and r['y'] and r['z']) or (r['s'] and not r['href'].endswith('lang=' + l)) or r['o'] or r['cut'] or r['x'] > 0 or r['min'] < 44]
            ok(f'{w}×{h} {l}: 카드 12장 글 · 그림 · 주소, 겹침 · 잘림 · 가로 넘침 0, 누르는 자리 44px', len(R) == 12 and not x, x[:2] or '')
        pg.evaluate(LANG, 0)

    print('\n■ 1440×900 (PC)'); pg = page(1440, 900, 'gfx=ultra&perf=1'); L = stats(pg)
    ok('유적 10점과 백경 · 노틸러스호가 모두 섰다', len(L) == 12 and all(x['cur'] >= 0 for x in L) and not pg.evaluate('LOBBY.ex.error'), pg.evaluate('LOBBY.ex.error'))
    ok('입구에서는 원경 · 중경만 쓰고 근경은 짓지도 않는다', all(x['cur'] > 0 and not x['info'][0] for x in L), ''.join(str(x['cur']) for x in L))
    ok('원경 < 중경, 한 점에 그리기 2번 이하', all(x['info'][1]['tris'] > x['info'][2]['tris'] and max(i['draws'] for i in x['info'] if i) <= 2 for x in L))
    t = pg.inner_text('#perf'); ok('?perf=1 표시', '삼각형' in t and '드로우콜' in t, t.replace('\n', ' | '))
    x, y, _ = pg.evaluate("LOBBY.screen('colosseum')"); pg.mouse.click(x, y); rest(pg); ok('콜로세움을 누르면 카드가 열린다', pg.is_visible('#card') and pg.inner_text('#cT') == '콜로세움', pg.inner_text('#cY'))
    near(pg, 'colosseum'); v = stats(pg)[1]['info'][0]['tris']; ok('가까이 가면 근경으로 바뀐다', v > 200000, v); pg.keyboard.press('ArrowRight'); rest(pg); ok('→ 키로 다음 전시품', pg.inner_text('#cT') == '페트라 알카즈네')
    u0 = pg.url; pg.go_back(); pg.wait_for_timeout(600); ok('뒤로 가기 = 카드만 닫힘(S23)', pg.url == u0 and not pg.is_visible('#card'))
    pg.evaluate('LOBBY.jump(-6.3,-10.9,Math.PI*7/6,.05)'); pg.wait_for_function('!LOBBY.state().near.length', timeout=60000); ok('멀어지면 근경에서 내려온다', stats(pg)[1]['cur'] > 0)
    for i in range(12):
        w = pg.evaluate('i=>{LOBBY.open(LOBBY.shows[i],true,true);return LOBBY.shows[i].id}', i); near(pg, w); L[i]['info'][0] = stats(pg)[i]['info'][0]
    v = pg.evaluate('LOBBY.ex.items.filter(e=>e.lv[0]).length'); ok('근경은 최근 것만 남기고 비운다', v <= 3, v); pg.evaluate('LOBBY.close()')
    json.dump({x['id']: {'tris': [i['tris'] for i in x['info']], 'draws': [i['draws'] for i in x['info']], 'torches': x['lights']} for x in L}, open(os.path.join(ROOT, 'museum-lobby/captures/exhibits.json'), 'w'), indent=1)
    pg.evaluate("(s=>LOBBY.jump(s.x+Math.sin(s.rot)*3.2,s.z+Math.cos(s.rot)*3.2,s.rot,0))(LOBBY.hall.stands[1])"); pg.focus('#gl'); pg.keyboard.down('w'); pg.wait_for_timeout(9000); pg.keyboard.up('w'); v = pg.evaluate('(s=>Math.hypot(LOBBY.state().x-s.x,LOBBY.state().z-s.z))(LOBBY.hall.stands[1])'); ok('전시대를 뚫고 지나가지 않는다', 1.2 < v < 2.4, round(v, 2))
    cards(pg, 1440, 900); pg.evaluate('LOBBY.setNight(true)'); pg.wait_for_function('LOBBY.state().nk===1', timeout=120000); pg.wait_for_timeout(900); ok('밤의 서재에서 횃불이 켜진다', pg.evaluate('LOBBY.ex.items.filter(e=>e.flame&&e.flame.visible).length>=9&&LOBBY.ex.items.every(e=>!e.flame||e.flame.visible)'), pg.evaluate('LOBBY.ex.items.filter(e=>e.flame).length'))
    pg.click('.usn-gear-b'); pg.wait_for_timeout(700); pg.evaluate("[...document.querySelectorAll('.lb-go')][0].click()"); pg.wait_for_timeout(300); ok('작품 목록에서도 12점을 연다', pg.evaluate("document.querySelectorAll('#lB section:last-child li').length") == 12); pg.keyboard.press('Escape'); ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4] or ''); pg.context.close()

    for w, h in ((390, 844), (844, 390)):
        print(f'\n■ {w}×{h} (휴대폰, 터치)'); pg = page(w, h, 'gfx=std&perf=1', touch=True, device_scale_factor=2); ok('성능 표시와 겹침 0', not pg.evaluate(OVER)['o'], pg.evaluate(OVER)['o'] or ''); x, y, _ = pg.evaluate("LOBBY.screen('geunjeong')"); ok('입구에서 전시품이 화면 안에 보인다', 0 < x < w and 0 < y < h, f'{x:.0f},{y:.0f}')
        pg.touchscreen.tap(x, y); rest(pg); ok('전시품 탭 → 카드', pg.is_visible('#card') and pg.inner_text('#cT') == '경복궁 근정전'); near(pg, 'geunjeong'); x, y, _ = pg.evaluate("LOBBY.screen('geunjeong')"); r = pg.evaluate("(()=>{const r=document.getElementById('card').getBoundingClientRect();return [r.left,r.top]})()"); ok('카드가 전시품을 가리지 않는다', y < r[1] or x < r[0]); cards(pg, w, h); ok('JS 오류 0 · 실패 요청 0', not pg.errs, pg.errs[:4] or ''); pg.context.close()

    print('\n■ 걷기 · 접근성 · 예비 길'); pg = page(390, 844, 'gfx=eco', touch=True)
    v = pg.evaluate("(async()=>{let m=9;for(const z of [0,3,1,4,2,5,0]){LOBBY.goZone(z);const t=performance.now();while(LOBBY.state().go&&performance.now()-t<60000){await new Promise(r=>requestAnimationFrame(r));const p=LOBBY.state();for(const s of LOBBY.hall.stands)m=Math.min(m,Math.hypot(p.x-s.x,p.z-s.z))}}return m})()"); ok('구역으로 걸어갈 때도 전시대를 비켜 간다', v > 1.1, round(v, 2)); ok('?perf=1 이 없으면 표시하지 않는다(S07)', not pg.evaluate("document.getElementById('perf')")); pg.context.close()
    pg = page(390, 844, 'gfx=eco&night=1', touch=True, reduced_motion='reduce'); v = pg.evaluate('LOBBY.ex.stats().length'); ok('동작 줄이기에서도 선다', v == 12 and not pg.errs, pg.errs[:3] or ''); pg.context.close()
    pg = page(390, 844, 'gfx=eco', touch=True, block='delete window.Worker'); ok('작업자를 못 쓰는 브라우저에서도 선다', all(x['cur'] >= 0 for x in stats(pg)) and not pg.errs, pg.errs[:3] or ''); pg.context.close()
    pg = page(1440, 900, 'clean=1&perf=1&gfx=eco&work=petra'); ok('?work=petra 로 바로 열리고, ?clean=1 에 성능 표시와 카드가 없다', st(pg)['cur'] == 'petra' and pg.evaluate("['#perf','#card'].every(s=>{const e=document.querySelector(s);return !e||getComputedStyle(e).display==='none'})")); pg.context.close(); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (' · 실패: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
