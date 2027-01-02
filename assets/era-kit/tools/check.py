# 갤러리 점검: python3 assets/era-kit/tools/check.py   (playwright 와 크롬이 있어야 한다)
# 모형 39종을 모두 열어 오류·4xx·그리기 호출·삼각형을 WebGL 에서 직접 센 값으로 확인하고, 세 화면 × 5개국어의 넘침·잘림, 서명과의 겹침, WebGL 이 끊겼을 때, 가려졌을 때, 자원이 쌓이는지를 본다
import functools, http.server, json, os, sys, threading, zlib
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); threading.Thread(target=sv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{sv.server_port}/assets/era-kit/gallery.html?'
HOOK="""(()=>{const P=WebGL2RenderingContext.prototype,C=window.__C={d:0,t:0,fb:null,buf:0,tex:0,frames:0};const w=(n,f)=>{const o=P[n];P[n]=function(...a){f.call(this,a);return o.apply(this,a)}};
w('bindFramebuffer',function(a){C.fb=a[1]});w('drawElementsInstanced',function(a){if(!C.fb){C.d++;C.t+=a[1]/3*a[4]}});w('clear',function(a){if(!C.fb&&(a[0]&16384)){C.d=0;C.t=0;C.frames++}});w('createBuffer',()=>C.buf++);w('deleteBuffer',()=>C.buf--);w('createTexture',()=>C.tex++);w('deleteTexture',()=>C.tex--);})()"""
J=json.load(open(ROOT+'/assets/era-kit/kit.json')); bad=[]; LG=J['languages']; exe=next((p for p in('/usr/bin/google-chrome','/usr/bin/chromium') if os.path.exists(p)),None)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    def page(w,h,calm=True):
        c=b.new_context(viewport=dict(width=w,height=h),reduced_motion='reduce' if calm else 'no-preference'); g=c.new_page(); g.add_init_script(HOOK); g.on('pageerror',lambda e:bad.append(f'pageerror {e}'[:200])); g.on('console',lambda m:m.type=='error' and bad.append('console '+m.text[:200])); g.on('response',lambda r:r.status>=400 and bad.append(f'{r.status} {r.url}')); return g
    wait="window.ERA_GALLERY&&ERA_GALLERY.state().id&&ERA_GALLERY.state().ready"
    lit="()=>{const c=document.querySelector('#gl'),x=document.createElement('canvas');x.width=x.height=64;const q=x.getContext('2d');q.drawImage(c,0,0,64,64);return c.width}"
    g=page(900,700); g.goto(U+'m=elephant&lang=ko'); g.wait_for_function(wait,timeout=90000); rows=[]
    for i in J['items']:
        for v in(('near','far') if i['new'] else ('near',)):
            g.evaluate('([i,v])=>ERA_GALLERY.pick(i,v)',[i['id'],v]); g.wait_for_function(wait+f"&&ERA_GALLERY.state().id=='{i['id']}'",timeout=90000); g.wait_for_timeout(350); c=g.evaluate('()=>({d:__C.d,t:__C.t})'); rows.append((i['id'],v,c['d'],round(c['t'])))
            if c['d']!=1: bad.append(f"{i['id']} {v}: 드로우콜 {c['d']}")
            if i['new'] and round(c['t'])!=i['near' if v=='near' else 'map']['tris']: bad.append(f"{i['id']} {v}: 삼각형 {c['t']} ≠ kit.json")
    r0=g.evaluate('()=>[__C.buf,__C.tex]')
    for _ in range(3):
        for i in('hagia','longship','turtle','elephant'): g.evaluate('i=>ERA_GALLERY.pick(i,"near")',i); g.wait_for_timeout(250)
    r1=g.evaluate('()=>[__C.buf,__C.tex]'); (r1[0]>r0[0]+3 or r1[1]>r0[1]) and bad.append(f'자원이 쌓임 {r0}→{r1}')
    g.evaluate("()=>{const e=document.querySelector('#gl').getContext('webgl2').getExtension('WEBGL_lose_context');e.loseContext();setTimeout(()=>e.restoreContext(),400)}"); g.wait_for_timeout(2500); n0=g.evaluate('()=>__C.frames'); g.evaluate("()=>window.dispatchEvent(new Event('resize'))"); g.wait_for_timeout(1500); c=g.evaluate('()=>[__C.frames,__C.d,document.querySelector("#gl").getContext("webgl2").getError()]'); (c[0]<=n0 or c[1]!=1 or c[2]) and bad.append(f'끊긴 뒤 되살아나지 않음 {n0} {c}')
    g.close(); print('모형',len(rows),'장면 · 드로우콜',sorted({r[2] for r in rows}),'· 자원',r0,r1,'· 되살리기',c)
    for w,h in((390,844),(844,390),(1440,900)):
        g=page(w,h)
        for l in LG:
            for q in('m=templo&view=near','m=gunner_ram&view=crowd','m=x&view=map'):
                g.goto(U+q+'&lang='+l); g.wait_for_function(wait,timeout=90000); g.wait_for_timeout(300)
                o=g.evaluate("""()=>{const o=[],S=document.querySelector('#sign').getBoundingClientRect(),P=document.querySelector('#pan').getBoundingClientRect();if(document.documentElement.scrollWidth>innerWidth+1)o.push('가로 넘침');document.querySelectorAll('#pan button,#pan h1,#pan p,#pan td,#pan th').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)o.push('잘림 '+e.textContent.slice(0,24))});if(P.bottom>S.top+1)o.push('서명과 겹침');document.querySelectorAll('#pan button').forEach(e=>{const r=e.getBoundingClientRect();if(r.height<43.5||r.width<43.5)o.push('작은 단추 '+e.textContent)});return [...new Set(o)]}"""); [bad.append(f'{w}×{h} {l} {q}: {x}') for x in o]
        g.close()
    g=page(390,844,False); g.goto(U+'m=longship&view=crowd&lang=ko'); g.wait_for_function(wait,timeout=90000); g.wait_for_timeout(2500); a=g.evaluate('()=>__C.frames'); g.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}"); g.wait_for_timeout(300); x=g.evaluate('()=>__C.frames'); g.wait_for_timeout(3000); y=g.evaluate('()=>__C.frames'); y-x>2 and bad.append(f'가려져도 {y-x}장 그림'); print('움직임',a,'장 · 가려진 3초',y-x,'장'); g.goto(U+'m=hagia&clean=1'); g.wait_for_function(wait,timeout=90000); g.evaluate("()=>getComputedStyle(document.querySelector('#pan')).display")=='none' or bad.append('clean=1 에 조작이 보임'); b.close()
print('문제',bad or 0); sys.exit(bool(bad))
