#!/usr/bin/env python3
"""시범 장면 두 곳으로 날씨 셰이더를 전후 비교하고 부하를 잰다. 저장소 맨 위에서 부른다.

    python3 assets/usan-world/weather/tools/verify.py out/ [compare,restore,leak,speed,cloth,views,auto]

  compare  모듈을 부르지 않은 장면(?wx=0)과 얹은 장면의 그림, 눈이 쌓이고 녹는 차례
  restore  떼어 낸 뒤의 그림이 부르지 않은 장면과 같은지(화소 차이)
  leak     다섯 번 붙였다 떼고 날씨를 한 바퀴 돈 뒤 버퍼·그림·프로그램 수
  speed    같은 브라우저에서 번갈아 잰 한 장 시간과 CPU 몫. 소프트웨어 렌더러이므로 비율만 본다
  cloth    같은 수의 깃발·망토를 CPU 천 물리(feat/usan-physics-lite 의 cloth.js)로 풀 때와 비교
  views    390×844 · 844×390 · 1440×900 오류, 가로 넘침, 서명과 겹침, 동작 줄이기
  auto     기기 흉내별 자동 단계
"""
import functools
import http.server
import io
import json
import os
import subprocess
import sys
import threading

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
LAB = '/assets/usan-world/weather/lab.html?'
SCENES = ('fort', 'harbor')
PHONE = 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d' % s.server_address[1]


class Lab:
    def __init__(self, browser, base):
        self.b, self.base, self.errors = browser, base, []

    def open(self, query, w=1440, h=900, init=None, cpu=0, **ctx):
        c = self.b.new_context(viewport={'width': w, 'height': h}, **ctx)
        p = c.new_page()
        p.on('pageerror', lambda e: self.errors.append('pageerror ' + str(e)[:300]))
        p.on('console', lambda m: m.type == 'error' and self.errors.append('console ' + m.text[:300]))
        p.on('response', lambda r: r.status >= 400 and self.errors.append('HTTP %d %s' % (r.status, r.url)))
        if init:
            p.add_init_script(init)
        p.goto(self.base + LAB + query)
        p.wait_for_function('window.READY', timeout=180000)
        if p.evaluate("document.querySelector('#e').textContent"):
            self.errors.append('장면을 띄우지 못함 ' + query)
        if cpu:
            c.new_cdp_session(p).send('Emulation.setCPUThrottlingRate', {'rate': cpu})
        return p


def shot(p):
    return Image.open(io.BytesIO(p.screenshot())).convert('RGB')


def sheet(images, cols, gap=6):
    w, h = images[0].size
    rows = -(-len(images) // cols)
    o = Image.new('RGB', (w * cols + gap * (cols - 1), h * rows + gap * (rows - 1)), (255, 255, 255))
    for i, im in enumerate(images):
        o.paste(im, ((w + gap) * (i % cols), (h + gap) * (i // cols)))
    return o


def compare(L, out):
    for name in SCENES:
        pair = []
        for q in ('wx=0', 'wx=1'):
            p = L.open(f'scene={name}&q=high&shot=1&clean=1&{q}', 1280, 800)
            p.evaluate('lab.W && lab.W.skip(26); lab.draw(8); lab.draw(8.1)')
            p.wait_for_timeout(2600)
            pair.append(shot(p))
            p.context.close()
        sheet(pair, 2).save(f'{out}/compare-{name}.jpg', quality=86)
        ph = []
        for q in ('wx=0&q=low', 'q=low', 'q=mobile'):
            p = L.open(f'scene={name}&shot=1&clean=1&{q}', 390, 844)
            p.evaluate('lab.W && lab.W.skip(26); lab.draw(8); lab.draw(8.1)')
            p.wait_for_timeout(2600)
            ph.append(shot(p))
            p.context.close()
        sheet(ph, 3).save(f'{out}/phone-{name}.jpg', quality=86)
    p = L.open('scene=fort&q=high&shot=1&clean=1&dist=21', 960, 620)
    steps = []
    for js in ("lab.W.put({snow:.06})", "lab.W.put({snow:.3})", "lab.W.put({snow:.95})",
               "lab.set({kind:'clear',season:0,hour:13}); lab.W.skip(9)", "lab.W.put({snow:0,wet:.3}); lab.set({kind:'sand',season:1,hour:16,amount:.3}); lab.W.skip(4); lab.W.put({sand:.25})", "lab.set({kind:'sand',amount:.9}); lab.W.skip(6); lab.W.put({sand:.95})"):
        p.evaluate(js + '; lab.draw(9); lab.draw(9.05)')
        p.wait_for_timeout(700)
        steps.append(shot(p))
    sheet(steps, 3).save(f'{out}/steps.jpg', quality=84)
    p.context.close()
    return 'compare-*.jpg, phone-*.jpg, steps.jpg'


def restore(L, out):
    r = {}
    for name in SCENES:
        p = L.open(f'scene={name}&q=high&shot=1&clean=1', 960, 600)
        p.add_style_tag(content='#wm{visibility:hidden}')
        p.evaluate('lab.W.skip(20); lab.draw(5); lab.off(); lab.draw(5); lab.draw(5)')
        a = np.asarray(shot(p), float)
        p.context.close()
        p = L.open(f'scene={name}&q=high&shot=1&clean=1&wx=0', 960, 600)
        p.add_style_tag(content='#wm{visibility:hidden}')
        p.evaluate('lab.draw(5); lab.draw(5)')
        b = np.asarray(shot(p), float)
        p.context.close()
        r[name] = {'평균 차이(0~255)': round(float(np.abs(a - b).mean()), 4), '가장 큰 차이': float(np.abs(a - b).max())}
    return r


def leak(L, out):
    r = {}
    for name in SCENES:
        p = L.open(f'scene={name}&q=mobile&shot=1', 390, 844)
        info = "(()=>{const i=lab.info();return [i.geometries,i.textures,i.programs]})()"
        lap = "(async()=>{let t=lab.t||0;for(const kind of ['snow','clear','rain','sand']){lab.set({kind,hour:(t*7)%24});lab.W.skip(15);for(let i=0;i<4;i++){t+=.3;lab.draw(t,400)}}lab.t=t})()"
        rows = []
        for _ in range(4):
            p.evaluate(lap)
            rows.append(p.evaluate(info))
        again = []
        for _ in range(5):
            p.evaluate('(async()=>{await lab.again();})()')
            p.evaluate(lap)
            again.append(p.evaluate(info))
        r[name] = {'[버퍼, 그림, 프로그램] 날씨 한 바퀴씩': rows, '붙였다 떼기 5번': again}
        p.context.close()
    return r


TIME = """async (n)=>{ const g=lab.R.getContext(),px=new Uint8Array(4),one=t=>{const a=performance.now();lab.draw(t,0);const c=performance.now();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return [performance.now()-a,c-a]}; const r=[]; for(let i=0;i<3;i++)one(20+i*.03); for(let i=0;i<n;i++)r.push(one(21+i*.033)); const m=k=>r.map(x=>x[k]).sort((a,b)=>a-b)[n>>1]; return [m(0),m(1)]; }"""


def speed(L, out):
    """한 장 시간의 중앙값(ms)과 그중 CPU 에서 셈하고 명령을 내는 몫. 크기는 그 단계의 기기에 맞춘다"""
    r = {}
    for name in SCENES:
        for tier, w, h, dpr in (('low', 390, 844, 2), ('mobile', 390, 844, 3), ('high', 1440, 900, 1)):
            base = L.open(f'scene={name}&q={tier}&shot=1&clean=1&wx=0', w, h, device_scale_factor=dpr)
            full = L.open(f'scene={name}&q={tier}&shot=1&clean=1', w, h, device_scale_factor=dpr)
            kinds, got = {'맑음': "lab.set({kind:'clear'});lab.W.put({snow:0,wet:0,pool:0,sand:0});lab.W.skip(6)", '비': "lab.set({kind:'rain'});lab.W.skip(25)", '눈': "lab.set({kind:'snow',season:3});lab.W.put({wet:0,pool:0});lab.W.skip(25)", '모래': "lab.set({kind:'sand',season:1});lab.W.put({snow:0,wet:0,pool:0});lab.W.skip(25)"}, {'부르지 않음': [], '부르지 않음 · 그림자 멈춤': []}
            still = tier != 'high'      # 이 모듈은 휴대폰 단계에서 그림자를 멈춰 둔다. 덮개의 값만 보려면 기준도 같이 멈춰야 한다
            for _ in range(2):
                got['부르지 않음'].append(base.evaluate(TIME, 7))
                if still:
                    base.evaluate('lab.R.shadowMap.autoUpdate=false')
                got['부르지 않음 · 그림자 멈춤'].append(base.evaluate(TIME, 7))
                base.evaluate('lab.R.shadowMap.autoUpdate=true')
                for k, js in kinds.items():
                    full.evaluate(js)
                    got.setdefault(k, []).append(full.evaluate(TIME, 7))
            row = {k: [round(min(x[0] for x in v), 1), round(min(x[1] for x in v), 2)] for k, v in got.items()}
            b = row['부르지 않음 · 그림자 멈춤'][0]
            i0, i1 = base.evaluate('lab.info()'), full.evaluate('lab.info()')
            r[f'{name} {tier}'] = {'[한 장 ms, CPU ms]': row, '같은 조건에서 늘어난 비율': {k: '%+.0f%%' % ((v[0] / b - 1) * 100) for k, v in row.items() if not k.startswith('부르지')}, '그리기': [i0['calls'], i1['calls']], '삼각형': [i0['triangles'], i1['triangles']], '프로그램': [i0['programs'], i1['programs']]}
            print(name, tier, json.dumps(r[f'{name} {tier}'], ensure_ascii=False), flush=True)
            base.context.close()
            full.context.close()
    return r


CLOTH = """async (many)=>{ const B=lab.B,C=UsanPhysics.Cloth,wind=new UsanPhysics.Wind({dir:.9,speed:9,gust:.6}),M=new lab.T.Matrix4(),list=[],find=n=>B.movers.find(m=>m.name===n);
 for(const [n,kind,o] of [['flags','flag',{width:2.5,height:1.7}],['cloaks','cape',{width:.62,height:1.08}]]){const m=find(n);for(let k=0;k<many;k++)for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const c=C.make(kind,{...o,phase:i*1.7});c.setMatrix(M.elements);list.push(c)}}
 const g=list.map(c=>{const b=new lab.T.BufferGeometry();b.setAttribute('position',new lab.T.BufferAttribute(c.pos,3).setUsage(lab.T.DynamicDrawUsage));b.setAttribute('normal',new lab.T.BufferAttribute(c.nor,3).setUsage(lab.T.DynamicDrawUsage));return b});
 const med=(f,k)=>{const r=[];for(let i=0;i<60;i++){const a=performance.now();for(let j=0;j<k;j++)f(i*k+j);r.push((performance.now()-a)/k)}return r.sort((a,b)=>a-b)[30]}; /* 시계 눈금이 0.1ms 라서 묶어 잰다 */
 const cpu=med(()=>{wind.step(1/60);for(const c of list)c.step(1/60,wind)},4),gpu=med(i=>lab.W.tick(30+i/60,16),400);
 return {천:list.length,정점:list.reduce((s,c)=>s+c.n,0),'CPU 물리 ms/장':+cpu.toFixed(3),'이 모듈의 CPU ms/장':+gpu.toFixed(4),'매 장 올리는 버퍼 KB':[+(list.reduce((s,c)=>s+c.n*24,0)/1024).toFixed(1),0]}; }"""


def cloth(L, out):
    src = subprocess.run(['git', 'show', 'origin/feat/usan-physics-lite:assets/physics-lite/cloth.js'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    r = {}
    for cpu, label in ((1, '이 컴퓨터'), (4, 'CPU 4배 느리게(보급형 휴대폰 흉내)')):
        p = L.open('scene=fort&q=mobile&shot=1', 390, 844, cpu=cpu)
        p.add_script_tag(content=src)
        for many in (1, 10):
            r[f'{label} ×{many}'] = p.evaluate(CLOTH, many)
        p.context.close()
    return r


def views(L, out):
    r = {}
    for name in SCENES:
        for w, h in ((390, 844), (844, 390), (1440, 900)):
            for calm in (False, True):
                n = len(L.errors)
                p = L.open(f'scene={name}&q=low&fps=1', w, h, reduced_motion='reduce' if calm else 'no-preference')
                p.wait_for_timeout(1500)
                hit = p.evaluate("""()=>{const g=document.querySelector('#g'),P=document.querySelector('#p');if(P.hidden)g.click();const b=s=>document.querySelector(s).getBoundingClientRect(),x=(a,c)=>Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left))*Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top));
                 const small=[...document.querySelectorAll('button')].filter(e=>e.offsetWidth&&(e.offsetHeight<40||e.offsetWidth<40)).length,cut=[...document.querySelectorAll('.r button')].filter(e=>e.scrollWidth>e.clientWidth).length,p=b('#p');
                 return {넘침:Math.max(0,document.documentElement.scrollWidth-innerWidth),'판과 서명 겹침':x(p,b('#wm')),'판과 ⚙ 겹침':x(p,b('#g')),'글과 ⚙ 겹침':x(b('#n'),b('#g')),'판이 화면 밖':p.top<0||p.bottom>innerHeight,'40px 미만 단추':small,'잘린 글':cut}}""")
                shot(p).save(f'{out}/view-{name}-{w}x{h}{"-calm" if calm else ""}.png')
                hit['오류'] = L.errors[n:]
                r[f'{name} {w}×{h}{" 동작 줄이기" if calm else ""}'] = hit
                p.context.close()
    return r


def auto(L, out):
    fake = "Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>%d});Object.defineProperty(navigator,'deviceMemory',{get:()=>%s});const o=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(p){return p===37446?%s:o.call(this,p)};"
    r = {}
    for label, cores, mem, gpu, ua, want in (('보급형 휴대폰(메모리 3GB)', 8, '3', 'Mali-G57', PHONE, 'low'), ('구형 휴대폰(Adreno 512)', 8, '6', 'Adreno (TM) 512', PHONE, 'low'), ('요즘 휴대폰(Adreno 750)', 8, '8', 'Adreno (TM) 750', PHONE, 'mobile'), ('컴퓨터(그래픽카드)', 12, '8', 'ANGLE (NVIDIA GeForce RTX 3060)', None, 'high'), ('그래픽카드 없는 컴퓨터', 8, '8', 'SwiftShader', None, 'mobile')):
        phone = ua is not None
        p = L.open('scene=harbor&shot=1', *((390, 844) if phone else (1280, 800)), init=fake % (cores, mem, json.dumps(gpu)), **({'user_agent': ua, 'is_mobile': True, 'has_touch': True, 'screen': {'width': 390, 'height': 844}} if phone else {'screen': {'width': 1280, 'height': 800}}))
        s = p.evaluate('lab.W.stats()')
        r[label] = {'단계': s['tier'], '내리는 알갱이': s['fall'], '맞음': s['tier'] == want}
        p.context.close()
    return r


def main():
    out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'out')
    os.makedirs(out, exist_ok=True)
    jobs = (sys.argv[2] if len(sys.argv) > 2 else 'compare,restore,leak,speed,cloth,views,auto').split(',')
    path = f'{out}/result.json'
    res = json.load(open(path)) if os.path.exists(path) else {}
    base = serve()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=GL)
        L = Lab(b, base)
        for j in jobs:
            n = len(L.errors)
            res[j] = {'결과': globals()[j](L, out), '오류': L.errors[n:]}
            print(j, json.dumps(res[j], ensure_ascii=False)[:3000], flush=True)
            json.dump(res, open(path, 'w'), ensure_ascii=False, indent=1)
        b.close()


if __name__ == '__main__':
    main()
