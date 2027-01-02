#!/usr/bin/env python3
"""film-sea.js 의 해안 거리 지도(field)를 바꾼 뒤, 3D 영상이 실제로 부르는 모든 상자에서 옛 판과 값이 비트까지 같은지 본다.
  python3 perf/tools/sea_same.py <옛 film-sea.js> [쪽 …]      쪽을 적지 않으면 3D 영상 9편 모두
한 쪽을 열고, 새 판이 불린 자리마다 옛 판에도 같은 것을 물어 d() 의 답을 견준다. 걸린 시간(ms)도 함께 적는다."""
import asyncio, functools, glob, http.server, json, os, sys, threading
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OLD = open(sys.argv[1], encoding='utf8').read().replace('window.USN_FILMSEA=', 'window.__OLDSEA=', 1)
PAGES = sys.argv[2:] or [p for p in sorted(os.path.basename(x) for x in glob.glob(ROOT + '/*-3d.html')) if 'film-sea.js' in open(os.path.join(ROOT, p), encoding='utf8').read()]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def copyfile(s, a, b):
        try: super().copyfile(a, b)
        except OSError: pass
SRV = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=SRV.serve_forever, daemon=True).start()
# document.createElement('canvas') 로 만든 도화지를 field 안에서만 가로채 옛 판과 새 판이 그린 그림을 그대로 견준다
WRAP = OLD + '''
;(function(){ var P=window.__SAME={fields:0,asked:0,diff:0,worst:0,oldMs:0,newMs:0}, v, seen={}, gid=CanvasRenderingContext2D.prototype.getImageData, last=null;
function up(o){ var f=o.field; o.field=function(a,b,c,d,e){ var t=performance.now(), n=f(a,b,c,d,e); P.newMs+=performance.now()-t; var k=[b,c,d,e].join(); if(!seen[k]){ seen[k]=1; P.fields++; t=performance.now(); var q=window.__OLDSEA.field(a,b,c,d,e); P.oldMs+=performance.now()-t;
  for(var i=0;i<=60;i++) for(var j=0;j<=60;j++){ var x=b+(d-b)*(i*1.02-.6)/60, y=c+(e-c)*(j*1.02-.6)/60, r=q.d(x,y), m=n.d(x,y); P.asked++; if(!Object.is(r,m)){ P.diff++; P.worst=Math.max(P.worst,Math.abs(r-m)/q.s); } } } return n; }; return o; }
window.__UPSEA=up; })();'''
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for pg in PAGES:
            c = await b.new_context(viewport={'width': 390, 'height': 844}); t = await c.new_page(); errs = []
            t.on('pageerror', lambda e: errs.append(str(e)))
            async def sea(r):
                s = open(ROOT + '/assets/usannote-3d/film-sea.js', encoding='utf8').read()
                # 안쪽 함수(fix · at · pre · land)가 부르는 field 도 함께 견주도록 field 정의 바로 뒤에서 감싼다
                s = s.replace('/* 가장 가까운, 해안에서 r', 'field=window.__UPSEA({field:field}).field;\n/* 가장 가까운, 해안에서 r', 1)
                await r.fulfill(body=WRAP + '\n' + s, content_type='text/javascript')
            await t.route('**/film-sea.js*', sea)
            await t.goto('http://127.0.0.1:%d/%s' % (SRV.server_port, pg), wait_until='load', timeout=180000)
            last = None
            for _ in range(200):
                await t.wait_for_timeout(1500); r = await t.evaluate('JSON.stringify(window.__SAME)')
                if r == last and json.loads(r)['fields']: break
                last = r
            d = json.loads(r); bad += d['diff'] + len(errs) + (d['fields'] == 0)
            print('%-22s 상자 %4d · 물은 점 %8d · 다른 값 %d(최대 %.3g칸) · 옛 %6.0fms → 새 %5.0fms %s' % (pg, d['fields'], d['asked'], d['diff'], d['worst'], d['oldMs'], d['newMs'], errs[:1] or ''), flush=True); await c.close()
        await b.close()
    sys.exit(1 if bad else 0)
asyncio.run(main())
