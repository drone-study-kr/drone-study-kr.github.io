#!/usr/bin/env python3
"""해전 데모 브라우저 검사. 저장소 맨 위에서 실행한다(playwright 필요).
  python3 assets/naval-combo/qa.py layout          일곱 화면 × 5개국어: 겹침 · 잘림 · 가로 넘침
  python3 assets/naval-combo/qa.py soak 600        세 화면에서 저마다 600초 연속 실행(조작을 섞는다): 오류 · 롤 · 메모리
  python3 assets/naval-combo/qa.py sim 600         그리기를 줄이고 60Hz 로 600초 분량을 계산: 걸음마다의 시간
  python3 assets/naval-combo/qa.py shots           captures/ 의 JPG 6장을 다시 찍는다(shots 4 = 네 번째만)
GPU 가 없는 곳에서는 소프트웨어 렌더러로 돌므로 그리기 시간은 실제 기기와 다르다."""
import functools, http.server, json, os, subprocess, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SCREENS = [(390, 844), (844, 390), (1440, 900)]
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--enable-precise-memory-info']
LAYOUT = '''()=>{const W=innerWidth,H=innerHeight,out=[],box=r=>[r.left,r.top,r.right,r.bottom],text=e=>{const r=document.createRange();r.selectNodeContents(e);return box(r.getBoundingClientRect())};
const list=[...document.querySelectorAll('.head h1,.head p,[data-view],.sl label span,.sl output,.sl input,.vane,#fire,.usn-wm b,.usn-wm .usn-umb')].map(e=>[e.dataset.view||e.id||e.className||e.tagName,e.children.length||e.matches('input,button')?box(e.getBoundingClientRect()):text(e),e]);
list.forEach(([n,a,e],i)=>{if(a[0]<-.5||a[1]<-.5||a[2]>W+.5||a[3]>H+.5)out.push('화면 밖 '+n);if(e.matches('button')&&e.scrollWidth>e.clientWidth+1)out.push('잘림 '+n);for(const [m,b] of list.slice(i+1)){const x=Math.min(a[2],b[2])-Math.max(a[0],b[0]),y=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(x>.5&&y>.5)out.push('겹침 '+n+' / '+m)}});
const q=s=>document.querySelector(s).getBoundingClientRect(),ov=(p,r)=>Math.min(p.right,r.right)-Math.max(p.left,r.left)>.5&&Math.min(p.bottom,r.bottom)-Math.max(p.top,r.top)>.5;if(ov(q('.dock'),q('.head')))out.push('겹침 조작판 / 제목');if(ov(q('.dock'),q('.usn-wm')))out.push('겹침 조작판 / 서명');if(document.documentElement.scrollWidth>W)out.push('가로 넘침');return out}'''

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def page(b, base, w, h, query, lang='ko-KR'):
    m = min(w, h) < 600; c = b.new_context(viewport={'width': w, 'height': h}, has_touch=m, is_mobile=m, locale=lang); g = c.new_page(); g.errs = []
    g.on('pageerror', lambda e: g.errs.append('JS ' + str(e)[:300])); g.on('console', lambda x: g.errs.append('콘솔 ' + x.text[:300]) if x.type == 'error' else None); g.on('response', lambda r: g.errs.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    g.goto(f'{base}/assets/naval-combo/battle.html{query}'); g.wait_for_function("document.documentElement.dataset.ready==='1'", timeout=300000); return c, g

def layout(b, base):
    bad = 0
    for lang in ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']:
        c, g = page(b, base, 390, 844, '?tier=2&lang=' + lang); g.evaluate('NC.pause(true);NC.set({wave:100,wind:24,dir:-180})')
        for w, h in SCREENS + [(360, 640), (768, 1024), (1280, 720), (1920, 1080)]:
            g.set_viewport_size({'width': w, 'height': h}); g.wait_for_timeout(700); r = g.evaluate(LAYOUT); bad += len(r); print(f'{lang:6} {w}x{h}', '겹침 0' if not r else r, flush=True)
        bad += len(g.errs); print('       오류', len(g.errs), g.errs[:3]); c.close()
    return bad
def soak(b, base, sec):
    bad = 0; views = ['all', 'front', 'side', 'wave']
    for w, h in SCREENS:
        c, g = page(b, base, w, h, '?wave=100'); g.evaluate('NC.clear()'); mem0 = g.evaluate('performance.memory.usedJSHeapSize/1048576'); rep0 = g.evaluate('NC.report()'); t0 = time.time(); k = 0; lay = 0
        while time.time() - t0 < sec:
            k += 1; g.evaluate('v=>document.querySelector(`[data-view=${v}]`).click()', views[k % 4]); g.evaluate("()=>document.getElementById('fire').click()")
            if k % 3 == 0: g.evaluate('o=>NC.set(o)', {'dir': -180 + (k * 65) % 360, 'wind': 6 + (k * 7) % 19})
            g.wait_for_timeout(9000); lay += len(g.evaluate(LAYOUT))
        r = g.evaluate('NC.report()'); mem1 = g.evaluate('performance.memory.usedJSHeapSize/1048576'); err = g.errs + r['errors']; bad += len(err) + lay + (max(r['maxRoll']) > 18)
        print(json.dumps({'screen': f'{w}x{h}', 'seconds': round(time.time() - t0), 'errors': err[:5], 'errorCount': len(err), 'overlaps': lay, 'operations': k, 'heapMB': [round(mem0), round(mem1)], 'geometries': [rep0['geometries'], r['geometries']], 'textures': [rep0['textures'], r['textures']], **{x: r[x] for x in ['tier', 'frames', 'simTime', 'volleys', 'shots', 'hits', 'splashes', 'maxRoll', 'maxPitch', 'stops', 'repairs', 'anchor', 'calls', 'tris', 'ms']}}, ensure_ascii=False), flush=True); c.close()
    return bad
def sim(b, base, sec):
    bad = 0
    for w, h, tier in [(390, 844, 1), (1440, 900, 0)]:
        c, g = page(b, base, w, h, f'?wave=100&tier={tier}'); g.evaluate('NC.pause(true);NC.clear()')
        for i in range(sec // 10):
            if i % 4 == 2: g.evaluate('o=>NC.set(o)', {'dir': -180 + (i * 65) % 360, 'wind': 6 + (i * 7) % 19})
            g.evaluate('NC.advance(10);NC.render()')
        r = g.evaluate('NC.report()'); err = g.errs + r['errors']; bad += len(err) + (max(r['maxRoll']) > 18); ms = r['ms']
        g.evaluate("()=>{window.__t=[];const n=()=>performance.now();for(let i=0;i<600;i++){const a=n();NC.advance(1/61);__t.push(n()-a)}}"); print(json.dumps({'sim': f'{w}x{h}', 'errorCount': len(err), **{x: r[x] for x in ['tier', 'simTime', 'volleys', 'shots', 'hits', 'splashes', 'maxRoll', 'maxPitch', 'stops', 'repairs', 'anchor', 'calls', 'tris']}, 'ms': {x: ms[x] for x in ['physics', 'cloth', 'effects']}, 'step': g.evaluate("()=>{const a=__t.sort((x,y)=>x-y),f=x=>+x.toFixed(2);return {avg:f(a.reduce((x,y)=>x+y)/a.length),p95:f(a[570]),max:f(a[599])}}")}, ensure_ascii=False), flush=True); c.close()
    return bad
def shots(b, base, only=''):
    os.makedirs(HERE + '/captures', exist_ok=True); wait = "(f)=>{for(let i=0;i<2400;i++){NC.advance(1/30);if(new Function('return '+f)())break}}"; bad = 0
    firing = 'NC.shots.list.length>6&&NC.puffs().alive>150'; slam = lambda n: f'NC.ships()[{n}].phys.bow.slam>2.1&&NC.simTime>3'
    for name, view, query, until, after, extra in [('1-front-fleet', 'front', '', firing, .5, ''), ('2-front-galleon', 'front', '&wind=17', firing, .45, 'NC.cam.zoom=.56;NC.cam.dy=-.14;'), ('3-side-broadside', 'side', '', firing, .8, ''), ('4-side-impact', 'side', '', 'NC.airborne()>75', .12, 'NC.views.side.at=[0,1,0,6];NC.views.side.yaw=1.72;NC.views.side.d=37;'), ('5-wave-galleon', 'wave', '&wave=100', slam(1), .4, ''), ('6-wave-stern', 'wave', '&wave=100', slam(1), .5, 'NC.views.wave.at=[1,-19,2,4];NC.views.wave.yaw=2.42;NC.views.wave.d=46;NC.views.wave.pitch=.09;')]:
        if only and not name.startswith(only): continue
        c, g = page(b, base, 1440, 900, f'?clean=1&view={view}{query}'); g.wait_for_timeout(2600); g.evaluate('NC.pause(true)'); g.evaluate(extra + 'NC.advance(3)'); g.evaluate(wait, until); g.evaluate(f'NC.advance({after});NC.render()'); png = tempfile.mktemp('.png'); g.screenshot(path=png, timeout=300000); out = f'{HERE}/captures/{name}.jpg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', png, '-q:v', '3', out], check=True); os.remove(png); bad += len(g.errs); print(name, os.path.getsize(out) // 1024, 'KB', '오류', len(g.errs), flush=True); c.close()
    return bad

if __name__ == '__main__':
    job = sys.argv[1] if len(sys.argv) > 1 else 'layout'; sec = int(sys.argv[2]) if len(sys.argv) > 2 and job != 'shots' else 600; srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROME') or next((x for x in ['/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(x)), None)); base = f'http://127.0.0.1:{srv.server_address[1]}'; n = {'layout': lambda: layout(b, base), 'soak': lambda: soak(b, base, sec), 'sim': lambda: sim(b, base, sec), 'shots': lambda: shots(b, base, sys.argv[2] if len(sys.argv) > 2 else '')}[job](); b.close()
    print('위반', n); sys.exit(1 if n else 0)
