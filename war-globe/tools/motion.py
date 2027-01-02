#!/usr/bin/env python3
"""USAN WAR GLOBE 부대 기호의 움직임 재기. 저장소 맨 위에서: python3 war-globe/tools/motion.py [--dir 비교할 war-globe 폴더] [--shots 폴더]
화면을 60fps 로 한 장씩 넘기며 '지도에 대한' 이동을 잰다. 앞 장에서 기호가 놓인 땅의 점을 다음 장의 카메라로 다시 투영하고, 그 자리와 실제 기호 자리의 차이를 센다.
그래서 카메라가 움직여 지도와 함께 흐른 것은 0 이고, 이름표가 튄 것과 날짜를 따라 옮긴 것만 남는다. 기준: 한 장에 LIMIT px 이하"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else ''
WGD = os.path.abspath(arg('--dir') or os.path.join(ROOT, 'war-globe')); OUT = arg('--shots'); LIMIT = 6.5
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, p):
        p = p.split('?')[0].split('#')[0]
        return os.path.join(WGD, p[len('/war-globe/'):] or 'index.html') if p.startswith('/war-globe/') else super().translate_path(p)
class Sv(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = Sv(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); HOST = f'http://127.0.0.1:{srv.server_port}'
# 준비가 끝날 때까지는 진짜 시계, 그 뒤로는 손으로 넘기는 시계(16.667ms)
CLOCK = """(()=>{const R=window.requestAnimationFrame.bind(window),P=performance.now.bind(performance);let man=false,t=0,Q=[];performance.now=()=>man?t:P();window.requestAnimationFrame=f=>{if(man){Q.push(f);return Q.length}return R(x=>man?Q.push(f):f(x))};window.__man=()=>{t=P();man=true};window.__step=()=>{t+=1000/60;const q=Q;Q=[];q.forEach(f=>f(t))}})()"""
RUN = """async ([act,frames])=>{const W=WG,G=W.G,ids=W.D.units.filter(u=>u.layer!=='air').map(u=>u.id);
const read=()=>{const o={};W.labels().forEach(e=>{const id=e.dataset.u||((e.k||'').match(/^u(.+?)(?=ko)/)||[])[1];if(!id||!ids.includes(id))return;const m=e.style.transform.match(/(-?[\\d.]+)px, ?(-?[\\d.]+)px/);o[id]=[+m[1]+e.offsetWidth/2,+m[2]+e.offsetHeight/2]});return o};
const geo=o=>{const g={};for(const k in o){const q=G.ground(o[k][0],o[k][1]);if(q)g[k]=q}return g};
const f=new Function('WG','i','day',act);let a=read(),g=geo(a),max=0,who='',big=0,blink=0,n=0,most=0,last={},hist=[];const slide=x=>{const r=document.getElementById('rg');r.value=x;r.dispatchEvent(new Event('input'))};
for(let i=0;i<frames;i++){f(W,i,slide);__step();const b=read();most=Math.max(most,Object.keys(b).length);let fm=0;for(const k in b){if(!a[k]){if(last[k]!==undefined&&i-last[k]<60)blink++;continue}if(!g[k])continue;const p=G.project(G.xyz(g[k].lon,g[k].lat,1)),d=Math.hypot(b[k][0]-p[0],b[k][1]-p[1]);n++;if(d>fm)fm=d;if(d>max){max=d;who=k+' '+i+' D+'+W.S.day.toFixed(1)}if(d>%f)big++}hist.push(fm);for(const k in a)if(!b[k])last[k]=i;a=b;g=geo(b);if(i%%30===0)await new Promise(r=>setTimeout(r,0))}
return {max:+max.toFixed(1),who,big,blink,most,n}}""" % LIMIT
SC = [('재생 D+48→62', "WG.close();WG.day(48);WG.event('cobra');WG.close()", "if(i===0)WG.play();if(WG.S.day>=62&&WG.S.play)WG.day(62)", 1100),
      ('날짜 막대를 죽 밀기 D+30→75', "WG.day(30);WG.G.fly({lon:-.8,lat:48.95,d:.055,pitch:35},0)", "if(i%3===0&&i/3<=45)day(30+i/3)", 320),
      ('날짜를 한 번에 D+20→60', "WG.day(20);WG.G.fly({lon:-.9,lat:49.0,d:.055,pitch:35},0)", "if(i===5)day(60)", 300),
      ('가까이서 멀리, 다시 가까이', "WG.day(48);WG.G.fly({lon:-.8,lat:49.1,d:.03,pitch:35},0)", "const k=i<300?i/300:2-i/300;WG.G.fly({lon:-.8,lat:49.1,d:.03*Math.pow(12,k),pitch:35*(1-k)},0)", 600),
      ('지도를 옆으로 밀기', "WG.day(48);WG.G.fly({lon:-1.4,lat:49.1,d:.05,pitch:35},0)", "WG.G.pose.lon+=.006;WG.G.touch()", 240)]
def main():
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for w, h in ((390, 844), (1440, 900)):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000); c.route(lambda u: not u.startswith(HOST), lambda r: r.abort()); c.add_init_script(CLOCK); pg = c.new_page(); pg.goto(HOST + '/war-globe/?op=normandy-1944&lang=ko&gfx=eco'); pg.wait_for_function("window.WG&&document.documentElement.classList.contains('ready')", timeout=90000); pg.wait_for_function('WG.idle()', timeout=60000); pg.wait_for_timeout(9000)
            pg.evaluate("WG.G.renderer.render=()=>{};__man()")   # 자리만 재므로 그리기는 건너뛴다
            for n, pre, act, fr in SC:
                pg.evaluate(f"(()=>{{{pre}}})()"); pg.evaluate("(async()=>{for(let i=0;i<150;i++){__step();if(i%30===0)await new Promise(r=>setTimeout(r,0))}})()"); r = pg.evaluate(RUN, [act, fr]); good = r['max'] <= LIMIT; bad += not good
                print(f"{w}×{h} | {n} | 한 장 최대 {r['max']}px ({r['who']}) | {LIMIT}px 넘은 횟수 {r['big']} / {r['n']} | 1초 안에 사라졌다 나타남 {r['blink']} | 동시에 보인 기호 최대 {r['most']}", flush=True)
            c.close()
        b.close()
    sys.exit(1 if bad and not arg('--dir') else 0)
if __name__ == '__main__': main()
