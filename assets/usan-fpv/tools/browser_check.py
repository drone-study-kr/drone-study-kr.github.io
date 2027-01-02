#!/usr/bin/env python3
"""USAN FPV ENGINE 브라우저 검사. 저장소 맨 위에서 돌린다.
  python3 assets/usan-fpv/tools/browser_check.py            조작 · 부딪힘(그린 삼각형) · 캡처 · 클린 모드
  python3 assets/usan-fpv/tools/browser_check.py ui         일곱 화면 × 5개국어 겹침 · 잘림
  python3 assets/usan-fpv/tools/browser_check.py perf       엔진과 그리기 명령의 CPU 시간, 메모리
  python3 assets/usan-fpv/tools/browser_check.py shots      captures/ 의 그림을 다시 만든다
playwright 와 크롬(CHROME_BIN)이 있어야 한다. GPU 가 없는 곳에서는 소프트웨어 렌더러로 돌므로 화면 속도(fps)는 여기서 재지 않는다: 실제 기기에서 demo.html?bench=1 을 연다"""
import base64, functools, http.server, json, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
HERE = os.path.join(ROOT, 'assets/usan-fpv')
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc']
bad = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def say(name, ok, got=''):
    print(('통과  ' if ok else '실패  ') + name + '  ' + str(got))
    if not ok:
        bad.append(name)


def opener(browser, base, err):
    def page(w=480, h=270, touch=False, q='?q=low', pre=None):
        c = browser.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        c.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        p = c.new_page()
        p.on('console', lambda m: err.append(m.text[:300]) if m.type == 'error' else None)
        p.on('pageerror', lambda e: err.append(str(e)[:400]))
        p.on('response', lambda r: err.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None)
        if pre:
            p.add_init_script(pre)
        p.goto(base + q)
        p.wait_for_function('window.UFPV&&UFPV.ready', timeout=120000)
        return p
    return page


HINT = '''()=>new Promise(ok=>{const h=document.getElementById('hint'),see=e=>{const c=getComputedStyle(e);return c.visibility==='hidden'||c.display==='none'?0:+c.opacity},L=[],before=see(h),t0=performance.now();document.getElementById('gvPlay').click();const t=setInterval(()=>{const d=performance.now()-t0;L.push([Math.round(d),see(h)]);if(d>8000){clearInterval(t);ok({before,L,text:h.textContent})}},60)})'''
PADS = '''window.__pads=[];navigator.getGamepads=()=>window.__pads;window.__mk=(id,mapping,axes,n=17)=>({id,index:0,connected:true,mapping,timestamp:performance.now(),axes,buttons:Array.from({length:n},()=>({pressed:false,value:0}))})'''
STICK = '''async([x,y,w])=>{const e=document.querySelector('.ufpv-l'),ev=(n,X,Y)=>e.dispatchEvent(new PointerEvent(n,{pointerId:5,clientX:X,clientY:Y,pointerType:'touch',bubbles:true}));e.setPointerCapture=()=>{};const rd=()=>Object.assign({},UFPV.input.read('WALK',{}));ev('pointerdown',x,y);ev('pointermove',x,y-w*.22);const I=rd();ev('pointermove',x,y-w*.6);const J=rd();ev('pointerup',x,y);return [I.y,J.y,J.boost,rd().y]}'''
PAD = '''async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),rd=m=>Object.assign({},UFPV.input.read(m,{})),o={};__pads=[__mk('Xbox Wireless Controller (STANDARD GAMEPAD)','standard',[0,-1,0,0])];dispatchEvent(new Event('gamepadconnected'));await w(900);o.kind=UFPV.input.device().kind;o.touch=UFPV.input.touchVisible();o.css=getComputedStyle(document.querySelector('.ufpv-l')).visibility;o.full=rd('WALK').y;__pads[0].axes=[.05,.05,0,0];o.dead=rd('WALK').x+rd('WALK').y;__pads[0].axes=[0,-1,0,-.6];let I=rd('FLIGHT');o.m2=[I.lift,I.y];UFPV.input.set('tx',1);I=rd('FLIGHT');o.m1=[I.lift,I.y];UFPV.input.set('tx',2);
 __pads=[__mk('EdgeTX Radiomaster TX16S Joystick (Vendor: 1209 Product: 4f54)','',[.5,.4,-1,.3],24)];I=rd('FLIGHT');o.rc=UFPV.input.device().kind;o.idle=I.lift;__pads[0].axes=[.5,.4,0,.3];rd('FLIGHT');__pads[0].axes=[.5,.4,.8,.3];I=rd('FLIGHT');o.aetr=[I.x,I.y,I.lift,I.lookX].map(v=>+v.toFixed(2));__pads=[null,null];dispatchEvent(new Event('gamepaddisconnected'));rd('WALK');await w(700);o.back=UFPV.input.touchVisible();return o}'''
RAY = '''async()=>{const T=await USAN_WORLD.three('webgl'),V=UFPV.V,E=UFPV.E,ray=new T.Raycaster(),o=new T.Vector3(),d=new T.Vector3(),R={};UFPV.play(false);E.hush(true);let s=9;const r=()=>(s=s*16807%2147483647)/2147483647,M={};for(const k in V.scenes){M[k]=[];V.scenes[k].updateMatrixWorld(true);V.scenes[k].traverse(x=>{if(x.name==='solid')M[k].push(x)})}
 for(const [m,more] of [['WALK',{at:[0,null,-21]}],['WALK',{}],['FLIGHT',{style:'sport'}],['RIDE',{mount:'horse'}],['RIDE',{mount:'chariot'}],['VOYAGE',{craft:'ship'}],['VOYAGE',{craft:'submarine'}],['SPACE',{}],['CINEMATIC',{scene:2,seconds:60}]]){let I={},left=0,hit=0,n=0;E.reset(m,more);E.script(()=>I);const sc=E.field().world.scene,name=m+' '+(more.style||more.mount||more.craft||(more.at?'hall':''));let prev=E.pose.p.slice();for(let i=0;i<1500;i++){if(left--<=0){left=10+r()*50;I=m==='CINEMATIC'?{}:{x:r()<.4?r()*2-1:0,y:r()<.85?1:-1,lift:r()*2-1,lookX:r()<.6?r()*2-1:0,boost:r()<.6}}E.update(1/30);const p=E.pose.p;d.set(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]);const L=d.length();if(L>1e-4){d.multiplyScalar(1/L);o.set(...prev);ray.set(o,d);ray.near=0;ray.far=L;n++;if(ray.intersectObjects(M[sc],false).length)hit++}prev=p.slice()}R[name]=[n,hit]}E.script(null);E.hush(false);return R}'''
CAP = '''async()=>{const H=[];const r=await UFPV.capture({mode:'FLIGHT',fps:30,seconds:1,ratio:'9:16',short:360,script:t=>({y:1,lookX:Math.sin(t*3)*.5}),each:async(i,cv)=>{if(i%6===0){const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,h=await crypto.subtle.digest('SHA-256',d);H.push([...new Uint8Array(h)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join(''))}}});return {H,n:r.frames,size:r.size,cues:r.cues.length}}'''
SEEN = '''()=>[...document.querySelectorAll('button,nav,p,section,.usn-wm,.ufpv-stick,.usn-scene-note')].filter(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>.02}).map(e=>e.id||e.className)'''
OVER = '''()=>{const vis=e=>{if(!e||e.hidden)return null;for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return null}const r=e.getBoundingClientRect();return r.width>2&&r.height>2?r:null},L=[['hud','#hud'],['note','.usn-scene-note'],['gear','#gear'],['bar','#bar'],['hint','#hint'],['act','#act'],['stickL','.ufpv-l'],['stickR','.ufpv-r'],['capL','.ufpv-l span'],['capR','.ufpv-r span'],['sign','.usn-wm']].map(([n,s])=>[n,vis(document.querySelector(s))]).filter(x=>x[1]),bad=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a[0].startsWith('stick')&&b[0].startsWith('cap'))continue;const w=Math.min(a[1].right,b[1].right)-Math.max(a[1].left,b[1].left),h=Math.min(a[1].bottom,b[1].bottom)-Math.max(a[1].top,b[1].top);if(w>.5&&h>.5)bad.push(a[0]+'×'+b[0]+' '+w.toFixed(0)+'x'+h.toFixed(0))}for(const [n,r] of L)if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push(n+' 화면 밖');document.querySelectorAll('#modes button,#act,#panel button,#panel label,#panel h2').forEach(b=>{if(vis(b)&&b.scrollWidth>b.clientWidth+1&&getComputedStyle(b).display!=='inline')bad.push('잘림 '+b.textContent)});if(document.documentElement.scrollWidth>innerWidth)bad.push('가로 넘침');const g=vis(document.querySelector('#gear'));if(g&&(Math.abs(g.top-12)>.6||Math.abs(innerWidth-g.right-12)>.6))bad.push('⚙ 자리');return bad}'''
PERF = '''async()=>{const E=UFPV.E,V=UFPV.V,F=USAN_FPV,o=[];UFPV.play(false);V.quality(0);const gl=V.renderer.getContext(),px=new Uint8Array(4),q=(x,k)=>x.sort((u,v)=>u-v)[Math.floor(x.length*k)];for(const [m,more,n] of [['WALK',{},'WALK'],['FLIGHT',{style:'standard'},'FLIGHT'],['RIDE',{mount:'chariot'},'RIDE chariot'],['VOYAGE',{craft:'ship'},'VOYAGE ship'],['VOYAGE',{craft:'submarine'},'VOYAGE submarine'],['SPACE',{},'SPACE'],['CINEMATIC',{scene:2,seconds:60},'CINEMATIC']]){E.reset(m,more);if(!E.active())E.toggle(true);E.hush(true);E.script(UFPV.drive[m]);const a=[],b=[];let calls=0,tris=0;for(let i=0;i<50;i++){const t0=performance.now(),P=E.update(1/30),t1=performance.now();E.lod.update(P,V.height,F.vfov(P.fov,V.aspect),false);V.draw(P,E.rider(),E.now().world,E.pins(),E.field().world.scene);const t2=performance.now();if(i>=20){a.push(t1-t0);b.push(t2-t0)}calls=Math.max(calls,V.info.calls);tris=Math.max(tris,V.info.tris);if(i%3===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i%10===0)await new Promise(r=>setTimeout(r,0))}E.hush(false);o.push({mode:n,engine_ms:+(a.reduce((x,y)=>x+y)/a.length).toFixed(3),cpu_median_ms:+q(b,.5).toFixed(2),cpu_p95_ms:+q(b,.95).toFixed(2),calls,tris,clip:E.state().stats.inside})}
 const h=[];for(const n of [6,30,30]){for(let i=0;i<n;i++){E.reset(F.MODES[i%6]);E.hush(true);E.script(()=>({y:1,lookX:.3}));for(let k=0;k<20;k++){const P=E.update(1/30);if(k%10===0){E.lod.update(P,V.height,75,true);V.draw(P,E.rider(),E.now().world,E.pins(),E.field().world.scene)}}E.hush(false);await new Promise(r=>setTimeout(r,0))}gc();await new Promise(r=>setTimeout(r,50));gc();h.push([+(performance.memory.usedJSHeapSize/1048576).toFixed(1),V.renderer.info.memory.geometries,V.renderer.info.memory.textures])}E.script(null);return {o,h}}'''
SHOTS = [('1-walk', 'WALK', 4.6, {'at': [0, None, -17], 'yaw': 0}, 's=>({y:s<4.2?1:0,boost:s<2.6,lookX:s>2.8&&s<4?-.16:0})'), ('2-flight', 'FLIGHT', 5, {}, 's=>({y:1,lookX:s<2?-.12:.1,lift:s<1.5?.5:0})'), ('3-ride-horse', 'RIDE', 5, {'mount': 'horse'}, 's=>({y:1,boost:s>1,x:-.19})'), ('3-ride-chariot', 'RIDE', 4, {'mount': 'chariot'}, 's=>({y:1,boost:true,x:-.19})'), ('4-voyage-ship', 'VOYAGE', 6, {'craft': 'ship'}, 's=>({y:1,x:.25})'), ('4-voyage-submarine', 'VOYAGE', 5, {'craft': 'submarine'}, 's=>({y:1,lift:s<2?-.25:0,boost:true})'), ('5-space', 'SPACE', 4, {}, 's=>({y:s<1.6?.6:0,lift:s<1?.35:0,lookY:s<1?-.22:0})'), ('6-cinematic', 'CINEMATIC', 6, {'seconds': 30, 'scene': 0}, 's=>({})')]


def main(what):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base, err = 'http://127.0.0.1:%d/assets/usan-fpv/demo.html' % srv.server_port, []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN', '/usr/bin/google-chrome'), args=ARGS); page = opener(b, base, err)
        if what == 'check':
            r = page(200, 300, True).evaluate(HINT); on = [t for t, v in r['L'] if v >= .6]; gone = [t for t, v in r['L'] if on and t > on[0] and v <= .05]
            say('S39 [FPV ON/OFF]', r['before'] <= .05 and on and on[0] < 1000 and gone and 2900 <= gone[0] - on[0] <= 6400 and r['text'] in ('FPV ON', 'FPV OFF'), '누르기 전 %s · 나타남 %sms · 사라질 때까지 %sms' % (r['before'], on[0], gone[0] - on[0] if gone else '-'))
            p = page(390, 844, True, pre=PADS); p.evaluate("UFPV.pick('WALK')"); p.wait_for_timeout(900); shown = p.evaluate('UFPV.input.touchVisible()'); box = p.evaluate("(()=>{const r=document.querySelector('.ufpv-l').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]})()"); r = p.evaluate(STICK, box)
            say('가상 조이스틱', shown and 0 < r[0] < .9 and r[1] > .98 and r[2] and r[3] == 0, r); r = p.evaluate(PAD)
            say('게임패드 연결 → 조이스틱 숨김', r['kind'] == 'gamepad' and not r['touch'] and r['css'] == 'hidden' and r['back']); say('데드존 · 끝', r['dead'] == 0 and r['full'] == 1); say('Mode 2 ↔ Mode 1', r['m2'][0] == 1 and r['m1'][1] == 1 and r['m2'][1] == r['m1'][0], r['m2'] + r['m1']); say('FPV 조종기(AETR)', r['rc'] == 'rc' and r['idle'] == 0 and r['aetr'][2] > .5, r['aetr'])
            p = page(); p.evaluate("UFPV.pick('WALK')"); p.keyboard.down('KeyW'); p.keyboard.down('ShiftLeft'); i = p.evaluate("Object.assign({},UFPV.input.read('WALK',{}))"); p.keyboard.up('KeyW'); p.keyboard.up('ShiftLeft'); p.keyboard.down('KeyE'); j = p.evaluate("Object.assign({},UFPV.input.read('FLIGHT',{}))"); p.keyboard.up('KeyE'); say('키보드 W · Shift · E', i['y'] == 1 and i['boost'] and j['lift'] == 1)
            r = p.evaluate(RAY); say('그린 삼각형을 지나간 장', all(v[1] == 0 for v in r.values()), '%d / %d' % (sum(v[1] for v in r.values()), sum(v[0] for v in r.values())))
            x, y = p.evaluate(CAP), p.evaluate(CAP); say('고정 프레임 캡처를 두 번: 화소까지 같음', x == y and x['n'] == 30, x['H'][:2])
            p = page(q='?q=low&clean=1&mode=FLIGHT'); p.wait_for_timeout(1200); r = p.evaluate(SEEN); say('클린 모드에 보이는 요소 0', r == [], r)
        elif what == 'ui':
            for w, h, t in [(390, 844, 1), (844, 390, 1), (1440, 900, 0), (360, 780, 1), (740, 360, 1), (768, 1024, 1), (1024, 768, 1)]:
                for lang in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
                    p = page(w, h, bool(t), '?q=low&lang=' + lang); r = p.evaluate(OVER); p.evaluate("UFPV.play(true);document.getElementById('hint').click()"); p.wait_for_timeout(900); r += p.evaluate(OVER)
                    if t and not p.evaluate('UFPV.input.touchVisible()'):
                        r.append('조이스틱 없음')
                    for m in ('FLIGHT', 'VOYAGE', 'SPACE', 'CINEMATIC'):
                        p.evaluate("UFPV.pick('%s')" % m); p.wait_for_timeout(80); r += [m + ' ' + x for x in p.evaluate(OVER)]
                    p.evaluate("UFPV.pick('FLIGHT');document.getElementById('gear').click()"); p.wait_for_timeout(80); r += ['⚙ ' + x for x in p.evaluate(OVER) if '잘림' in x or '넘침' in x]; say('%d×%d %s' % (w, h, lang), not r, r or ''); p.context.close()
        elif what == 'perf':
            for name, w, h, q, slow in (('PC(high)', 480, 270, 'high', 1), ('모바일(low, CPU 4배 느리게)', 195, 422, 'low', 4)):
                p = page(w, h, False, '?q=' + q); p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate', {'rate': slow}); r = p.evaluate(PERF); print('\n' + name); [print('  ' + json.dumps(x, ensure_ascii=False)) for x in r['o']]; h3 = r['h']; say('모드를 60번 더 바꾼 뒤 힙·모형·무늬', h3[2][0] - h3[0][0] < 2 and h3[2][1:] == h3[0][1:], h3); p.context.close()
        elif what == 'shots':
            p = page(q='?q=high&keep=1')
            for name, m, s, more, d in SHOTS:
                u = p.evaluate("([m,s,o,d])=>{UFPV.still(m,s,o,'16:9',720,(0,eval)('('+d+')'));return document.getElementById('gl').toDataURL('image/png')}", [m, s, more, d]); out = os.path.join(HERE, 'captures', name + '.webp'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'png_pipe', '-i', '-', '-c:v', 'libwebp', '-quality', '82', out], input=base64.b64decode(u.split(',')[1]), check=True); print(name, os.path.getsize(out) // 1024, 'KB')
        b.close()
    say('콘솔 오류 · 4xx', not err, err or ''); srv.shutdown(); print('\n실패 %d' % len(bad)); sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'check')
