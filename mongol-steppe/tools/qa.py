#!/usr/bin/env python3
"""몽골 초원 기병 돌격 검사. 저장소 맨 위에서: python3 mongol-steppe/tools/qa.py [--root 폴더 --page /] [--ui]  (--ui 는 조작만)
세 화면 × 5개국어로 열어 오류 0, 4xx·5xx 0, 가로 넘침 0, 겹침 0, 글자 잘림 0 과 단추를 확인한다. 하나라도 어긋나면 1 로 끝난다."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
A = sys.argv; ROOT = os.path.abspath(A[A.index('--root') + 1]) if '--root' in A else os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); PAGE = A[A.index('--page') + 1] if '--page' in A else '/mongol-steppe/'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}{PAGE}'
bad, n = [], 0
def ok(name, v, info=''):
    global n; n += 1; print(('  ✓ ' if v else '  ✗ ') + name + (f'  [{info}]' if info not in ('', [], None) else ''), flush=True)
    if not v: bad.append(name)
LAY = """()=>{const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05&&c.display!=='none'};
 const P=['#cap span','#bar','.usn-gear-b','.usn-find-b','.usn-wm','.usn-scene-note','#perf'].flatMap(s=>[...document.querySelectorAll(s)]).filter(vis),o=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].contains(P[j])||P[j].contains(P[i]))continue;const a=P[i].getBoundingClientRect(),b=P[j].getBoundingClientRect(),w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>1&&h>1)o.push((P[i].id||P[i].className||P[i].tagName)+'×'+(P[j].id||P[j].className||P[j].tagName)+' '+w.toFixed(0)+'×'+h.toFixed(0))}
 const out=P.filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1}).map(e=>e.id||e.className);const cut=[...document.querySelectorAll('#cap span,#perf td,#perf button,.st-pan button,.st-pan b')].filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent);return {o,out,cut,x:document.documentElement.scrollWidth-innerWidth}}"""
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; VIEWS = [(390, 844, True), (844, 390, True), (1440, 900, False)]
ONLY = '--ui' in A
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    def page(w, h, q, touch):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.errs = []; c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))   # 바깥 통계 서버는 검사 환경에서 막혀 있다
        g.on('pageerror', lambda e: g.errs.append('pageerror ' + str(e)[:200])); g.on('console', lambda m: g.errs.append('console ' + m.text[:200]) if m.type == 'error' else None); g.on('response', lambda r: g.errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        g.goto(URL + '?' + q); g.wait_for_function('window.STEPPE&&STEPPE.up&&!document.getElementById("usLoader")', timeout=300000); g.wait_for_timeout(900); return g
    for w, h, touch in [] if ONLY else VIEWS:
        print(f'\n■ {w}×{h}'); seen = set()
        for l in LANGS:
            g = page(w, h, f'lang={l}&perf=1&gfx=eco&still=1', touch); g.evaluate('STEPPE.S.measure=false'); rep = []; caps = []
            for i in range(6):
                g.evaluate(f'(STEPPE.go({i}),STEPPE.run(.2,1/20),document.querySelector("#cap span").textContent)'); g.evaluate("""()=>{const k=STEPPE.S.knoll?'knoll':STEPPE.SHOTS[STEPPE.S.shot].id;}"""); g.keyboard.press('Shift'); g.evaluate('window.dispatchEvent(new Event("resize"))'); g.evaluate('STEPPE.perf(16.7)'); g.wait_for_timeout(420 if i == 0 else 30); r = g.evaluate(LAY); caps.append(g.inner_text('#cap'));
                if r['o'] or r['out'] or r['cut'] or r['x'] > 0: rep.append((i + 1, r))
            g.click('.usn-gear-b'); g.wait_for_timeout(700); g.evaluate('STEPPE.S.tick(0)'); r = g.evaluate(LAY); pan = g.evaluate("()=>{const p=document.querySelector('.st-pan');const r=p.getBoundingClientRect();return [r.width>200,r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1]}"); ok(f'{l}: 오류·4xx 0', not g.errs, g.errs[:4]); ok(f'{l}: 여섯 장면 겹침·넘침·잘림 0', not rep, rep[:2]); ok(f'{l}: ⚙ 패널이 화면 안, 잘림 0', all(pan) and not r['cut'], r['cut']); ok(f'{l}: 안내 글·자막이 그 언어', g.evaluate('document.documentElement.lang') == l and len(caps[0]) > 8); seen.add(caps[0]); g.context.close()
        ok('자막이 언어마다 다르다', len(seen) == 5)
        g = page(w, h, 'clean=1&gfx=eco&still=1', touch); ok('?clean=1 에 조작 요소 0', g.evaluate("""()=>['#bar','#cap','#perf','.usn-gear-b','.usn-scene-note'].every(s=>{const e=document.querySelector(s);return !e||getComputedStyle(e).display==='none'||e.hidden})""") and not g.errs, g.errs[:3]); g.context.close()
    print('\n■ 조작'); g = page(720, 450, 'lang=ko&gfx=eco', False); touch = lambda: (g.mouse.move(360, 200), g.mouse.move(364, 205), g.wait_for_timeout(500)); tap = lambda s: (touch(), ok(f'{s} 가 눌리는 자리에 있다', g.evaluate('s=>{const r=document.querySelector(s).getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!e.closest(s)}', s)), g.locator(s).dispatch_event('click')); tap('#play'); ok('일시정지', not g.evaluate('STEPPE.play')); t0 = g.evaluate('STEPPE.S.t'); g.wait_for_timeout(1500); ok('멈춘 동안 시간이 흐르지 않는다', g.evaluate('STEPPE.S.t') == t0); tap('#next'); g.wait_for_timeout(600); ok('다음 장면', g.evaluate('STEPPE.S.shot') == 1); tap('#play'); g.wait_for_timeout(2500); ok('다시 재생', g.evaluate('STEPPE.S.t') > t0)
    g.mouse.move(340, 200); g.mouse.down(); g.mouse.move(460, 230, steps=5); g.mouse.up(); g.mouse.wheel(0, 300); ok('끌어서 돌리기와 휠 배율', abs(g.evaluate('STEPPE.S.user.ty')) > .2 and g.evaluate('STEPPE.S.user.tz') > 1.1); g.evaluate('()=>{STEPPE.S.draw0=STEPPE.S.draw;STEPPE.S.draw=()=>{}}'); g.wait_for_timeout(2500)  # GPU 없는 서버는 한 장에 2초라 패널이 펼쳐지는 도중에 재게 된다. 배치를 볼 동안만 그리기를 쉰다
    tap('.usn-gear-b'); g.wait_for_timeout(800); tap('.st-pan button[lang="ja"]'); g.wait_for_timeout(900); ok('⚙ 에서 일본어로', g.evaluate('document.documentElement.lang') == 'ja' and not any('가' <= c <= '힣' for c in g.inner_text('#cap')) and len(g.inner_text('#cap')) > 8); ok('오류 0', not g.errs, g.errs[:4]); b.close()
print(f'\n{n - len(bad)}/{n} 통과' + (': ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
