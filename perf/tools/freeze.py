#!/usr/bin/env python3
"""3D 영상이 열릴 때 화면이 멎는 시간(긴 작업에서 50ms 를 뺀 합 = TBT)을 잰다. 그리기 호출은 비우고 CPU 를 4배 느리게 한다(REPORT.md 2장과 같은 조건, 네트워크 제한은 없음).
  python3 perf/tools/freeze.py <저장소 폴더> ww2-3d.html discovery-3d.html"""
import asyncio, functools, http.server, sys, threading
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def copyfile(s, a, b):
        try: super().copyfile(a, b)
        except OSError: pass
SRV = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=sys.argv[1])); threading.Thread(target=SRV.serve_forever, daemon=True).start()
INIT = '''window.__LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__LT.push(e.duration))).observe({type:'longtask',buffered:true});
['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'].forEach(k=>{WebGL2RenderingContext.prototype[k]=function(){}});'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for pg in sys.argv[2:]:
            c = await b.new_context(viewport={'width': 390, 'height': 844}); t = await c.new_page(); await t.add_init_script(INIT)
            s = await c.new_cdp_session(t); await s.send('Emulation.setCPUThrottlingRate', {'rate': 4})
            await t.goto('http://127.0.0.1:%d/%s' % (SRV.server_port, pg), wait_until='load', timeout=300000); last = -1
            for _ in range(60):
                await t.wait_for_timeout(5000); n = await t.evaluate('__LT.filter(d=>d>1000).length')
                if n == last: break
                last = n
            r = await t.evaluate('[__LT.reduce((a,d)=>a+Math.max(0,d-50),0),Math.max(...__LT)]'); print('%-22s 멎은 시간 합 %5.1f초 · 가장 긴 한 번 %5.1f초' % (pg, r[0] / 1000, r[1] / 1000), flush=True); await c.close()
        await b.close()
asyncio.run(main())
