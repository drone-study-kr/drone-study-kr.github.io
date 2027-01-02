"""두 쪽의 화면 검사: 오류 · 4xx · 가로 넘침 · 글자 겹침 · 누르는 자리. python3 assets/usan-world/samples/tools/check.py [사진을 둘 폴더]"""
import pathlib, sys
from playwright.sync_api import sync_playwright
from common import *
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sample-check'); out.mkdir(parents=True, exist_ok=True); bad = 0
SIZES = [(390, 844), (844, 390), (1440, 900), (768, 1024)]; LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
JS = '''()=>{const V=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1},o=[];const over=document.documentElement.scrollWidth-innerWidth;if(over>0)o.push('가로 넘침 '+over);
for(const e of document.querySelectorAll('button,a,summary,h1,h2,figcaption,td,th,caption'))if(V(e)&&e.scrollWidth-e.clientWidth>1&&getComputedStyle(e).display!=='inline')o.push('잘림 '+e.textContent.slice(0,20));
for(const e of document.querySelectorAll('button,.tools a,summary'))if(V(e)&&e.getBoundingClientRect().height<39.5)o.push('낮은 단추 '+e.textContent.slice(0,20));const B=[...document.querySelectorAll('button,#h,#k,.usn-wm,.usn-scene-note')].filter(V).filter(e=>getComputedStyle(e).position==='fixed'||e.closest('.live #b'));
for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i].getBoundingClientRect(),b=B[j].getBoundingClientRect(),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>3&&y>3)o.push('겹침 '+(B[i].id||B[i].className)+' '+(B[j].id||B[j].className))}for(const m of document.images)if(m.complete&&!m.naturalWidth)o.push('깨진 그림 '+m.src);return o}'''
with sync_playwright() as p:
    url = serve() + '/assets/usan-world/samples/'; b = browser(p)
    for w, h in (SIZES if ONLY != 'live' else []):
        for l in LANG:
            g = b.new_page(viewport=dict(width=w, height=h)); err = []; g.on('pageerror', lambda e: err.append(str(e)[:200])); g.on('console', lambda m: err.append(m.text[:200]) if m.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            g.goto(url + f'index.html?lang={l}'); g.wait_for_selector('html[data-ready]', state='attached'); g.evaluate('async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)}'); r = g.evaluate(JS) + err; bad += len(r); print('index', w, h, l, r or '통과', flush=True)
            if l in ('ko', 'en') : g.screenshot(path=out / f'index-{w}-{l}.png', full_page=True)
            g.close()
    for w, h in SIZES[:3]:
        for s in (SCENES if (w, h) == (390, 844) else ['rome']):
            g = b.new_page(viewport=dict(width=w, height=h)); g.set_default_timeout(240000); err = []; g.on('pageerror', lambda e: err.append(str(e)[:200])); g.on('console', lambda m: err.append(m.text[:200]) if m.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            g.goto(url + f'live.html?s={s}&t=7.5&q=low&shot=1&lang=ko'); g.wait_for_selector('html[data-ready]', state='attached'); r = g.evaluate(JS); g.screenshot(path=out / f'live-{s}-{w}.png'); g.click('#gear'); g.wait_for_timeout(200); r += g.evaluate(JS); g.screenshot(path=out / f'live-{s}-{w}-set.png'); u = g.url; g.evaluate('history.back()'); g.wait_for_timeout(400); r += [] if g.evaluate("document.querySelector('#p').hidden") and g.url == u else ['뒤로 가기가 설정을 닫지 않음']
            if s == 'rome' and w == 390: g.click('#gear'); g.click('#ui button:has-text("전")'); g.wait_for_selector('html[data-ready=rome-before]', state='attached'); g.screenshot(path=out / 'live-before.png')
            r += err; bad += len(r); print('live', w, h, s, r or '통과', flush=True); g.close()
    b.close()
sys.exit(1 if bad else 0)
