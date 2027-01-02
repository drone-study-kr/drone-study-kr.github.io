#!/usr/bin/env python3
"""실제 장면 다섯 곳의 재질 전후 사진. 작품 파일은 고치지 않는다: 원본을 열어 찍고, 같은 화면에서 재질만 바꿔 다시 찍는다.
쓰는 법 (저장소 맨 위에서):
  git worktree add --detach /tmp/mon  origin/feat/monuments-aaa        # 로마 · 이집트
  git worktree add --detach /tmp/hulao origin/feat/hulao-aaa-phase1     # 호로관
  python3 assets/usan-materials/tools/compare/shoot.py --mon /tmp/mon --hulao /tmp/hulao --war /tmp/we.js [--only rome] [--tier HIGH]
  /tmp/we.js 는 node assets/usan-materials/tools/compare/war.mjs <저장소> /tmp/we.js 로 만든다(노르망디). --score 를 붙이면 탈점토 점수(W03)도 잰다
결과: 나갈 폴더(--out)의 <장면>-before.png · <장면>-after.png"""
import argparse, http.server, io, json, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[4]
ap = argparse.ArgumentParser(); [ap.add_argument('--' + k, default=d) for k, d in (('mon', ''), ('hulao', ''), ('war', ''), ('only', ''), ('tier', 'HIGH'), ('out', '/tmp/um-shots'), ('size', '1600x900'))]; ap.add_argument('--score', action='store_true'); a = ap.parse_args()
OUT = pathlib.Path(a.out); OUT.mkdir(parents=True, exist_ok=True); W, H = map(int, a.size.split('x')); MOUNT = {'repo': ROOT, 'mon': a.mon, 'hulao': a.hulao}


class Serve(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
    def translate_path(self, p):
        q = p.split('?')[0].split('#')[0].lstrip('/').split('/', 1); base = MOUNT.get(q[0])
        return str(pathlib.Path(base) / (q[1] if len(q) > 1 else '')) if base else '/nonexistent'


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Serve); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}'
BR = 'repo/assets/usan-materials/tools/compare/bridges.js'
# three 를 부르는 길목에서 장면과 카메라를 집어 낸다(작품 코드는 그대로)
WRAP = "export * from '%s?raw=1'; import * as N from '%s?raw=1'; window.__T=N; export class %s extends N.%s{ constructor(o){ super(o); const f=this.render; this.render=(s,c)=>{ if(c&&c.isPerspectiveCamera&&s.isScene&&s.children.length>2){window.__S=s;window.__C=c;window.__R=this;} return f.call(this,s,c); }; } }"
NORM = '''<!DOCTYPE html><meta charset=utf-8><style>body{margin:0;background:#000}</style><canvas id=c></canvas><script src="/repo/assets/usan-world/motion.js"></script><script type=module>
import * as T from '/repo/assets/usan-world/vendor/three-r188/three-webgpu.js'; window.__T=T; window.__WAR_BASE=location.origin+'/repo/assets/war-engine/'; await import('/we.js');
const e=window.E=await USN_WAR.create(document.getElementById('c'),{webgl:true,w:%d,h:%d}); await e.prepare('normandy'); window.go=()=>e.render('normandy',%s,%s/10.8); go(); window.READY=1;</script>'''
DISC = '''<!DOCTYPE html><meta charset=utf-8><style>body{margin:0;background:#000}</style><canvas id=c></canvas><script src="/repo/assets/usan-world/core.js"></script><script type=module>
const e=window.E=await USAN_WORLD.open({pack:'ocean',kind:'sunset',params:{}},{view:'film',canvas:document.getElementById('c'),webgl:true,w:%d,h:%d,lite:false,kinds:['sunset']}); await e.warm('sunset'); window.go=()=>e.update({kind:'sunset',t:%s,u:%s/12}); go(); window.READY=1;</script>'''
HU = "const s=window.__S,c=window.__C,r=window.__R; c.position.set(%s); c.fov=%s; c.near=.1; c.updateProjectionMatrix(); c.lookAt(%s); c.updateMatrixWorld(); window.go=()=>r.render(s,c); go();"
MON = "const r=GALLERY.renderer,f=r.render;r.render=(s,c)=>{if(c&&c.isPerspectiveCamera&&s.children.length>2){window.__S=s;window.__C=c;}return f.call(r,s,c);};GALLERY.shot();"
SCENES = {
    'normandy': dict(zoom=[.28, .50, .50, .50], cam='window.E.stage.cam', html=NORM % (W, H, 8.6, 8.6), ready='window.READY', bridge='normandy', go='go()'),
    # zoom: 화면의 한 부분(x, y, 폭, 높이)을 같은 카메라로 다시 그린다(늘린 사진이 아니다)
    'sail': dict(zoom=[.265, .40, .40, .40], cam='window.__C', html=DISC % (W, H, 6, 6), ready='window.READY', bridge='sail', go='go()'),
    'rome': dict(zoom=[.28, .02, .42, .42], cam='window.__C', url='mon/assets/monuments/gallery.html?still=1&clean=1&lang=ko&m=colosseum&view=close&d=.34', ready='window.GALLERY&&GALLERY.ready', bridge='rome', setup=MON, go='GALLERY.shot()'),
    'egypt': dict(zoom=[.02, .40, .55, .55], cam='window.__C', url='mon/assets/monuments/gallery.html?still=1&clean=1&lang=ko&m=giza&view=close', ready='window.GALLERY&&GALLERY.ready', bridge='egypt', setup=MON, go='GALLERY.shot()'),
    'hulao': dict(zoom=[.28, .48, .50, .50], cam='window.__C', url='hulao/assets/three-kingdoms-heroes/hulao.html?clean=1&hq&shot&t=30&lang=ko', ready="document.body.classList.contains('ready')", bridge='hulao', setup=HU % ('-16,3.2,-96', 46, '-2,7.5,-128'), go='go()'),
}
if a.score:      # 사이트의 탈점토 계산(W03, scripts/anti_clay_qa.py)을 그대로 빌려 같은 화면의 전과 후를 잰다
    sys.path.insert(0, str(ROOT / 'scripts')); import anti_clay_qa as Q, usan_qa; from PIL import Image
SCORE = {}


def score(pg, n, k):
    if not a.score: return
    pg.evaluate('()=>{__usanQA.pr={}}'); pg.evaluate('()=>{%s}' % SCENES[n]['go']); pg.wait_for_timeout(300); f = Q.frame_metrics(Image.open(io.BytesIO(pg.screenshot(timeout=240000))).convert('RGB')); m = Q.material_metrics(pg.evaluate('() => ({ pr: Object.values(__usanQA.pr), tex: __usanQA.tex.filter(t => t.src).slice(0, 400) })')); t, p = Q.score_scene(f, m)
    SCORE.setdefault(n, {})[k] = dict(score=round(t, 1), parts={i: round(v, 1) for i, v in p.items()}, mat=m['mat'] and round(m['mat'], 3), rel=round(f['rel'], 2), lap=round(f['lap']), mosaic=round(f['mosaic'], 2))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])
    for n, s in SCENES.items():
        if a.only and n not in a.only.split(','): continue
        pg = b.new_page(viewport=dict(width=W, height=H)); err = []; a.score and pg.add_init_script(usan_qa.GL_HOOK); pg.on('pageerror', lambda e: err.append(str(e)[:400])); pg.on('console', lambda m: err.append(m.text[:700]) if m.type == 'error' else None)
        js = lambda body, kind='text/javascript': (lambda r: r.fulfill(content_type=kind, body=body))
        for f, c in (('three.js', 'WebGLRenderer'), ('three-webgpu.js', 'WebGPURenderer')): pg.route(lambda u, f=f: ('three-r188/' + f) in u and 'raw=1' not in u, js(WRAP % ('./' + f, './' + f, c, c)))
        if 'html' in s: pg.route('**/stage.html', js(s['html'], 'text/html')); pg.route('**/we.js', js(pathlib.Path(a.war).read_text() if a.war else ''))
        t = time.time(); pg.goto(U + '/' + (s.get('url') or 'repo/stage.html'), timeout=240000)
        try: pg.wait_for_function(s['ready'], timeout=300000)
        except Exception as e: print(n, 'NOT READY', str(e)[:200], err[:4]); pg.close(); continue
        if s.get('zoom'): ZOOM = "(()=>{const c=%s;const [x,y,w,h]=%s;c.setViewOffset(%d,%d,x*%d,y*%d,w*%d,h*%d);})();" % (s['cam'], json.dumps(s['zoom']), W, H, W, H, W, H)
        if s.get('setup'): pg.evaluate('()=>{%s}' % s['setup'])
        pg.evaluate('()=>{%s}' % s['go']); pg.wait_for_timeout(4200 if 'mon/' in s.get('url', '') else 600); pg.screenshot(path=OUT / f'{n}-before.png', timeout=240000)
        if s.get('zoom'): pg.evaluate('()=>{%s%s}' % (ZOOM, s['go'])); pg.wait_for_timeout(500); pg.screenshot(path=OUT / f'{n}-zoom-before.png', timeout=240000); pg.evaluate('()=>{%s.clearViewOffset()}' % s['cam'])
        score(pg, n, 'before')
        st = pg.evaluate("async([u,f,t])=>{const m=await import(u);return await m[f](t)}", ['/' + BR, s['bridge'], a.tier]); pg.evaluate('()=>{%s;%s}' % (s['go'], s['go'])); pg.wait_for_timeout(800); pg.screenshot(path=OUT / f'{n}-after.png', timeout=240000); score(pg, n, 'after')
        if s.get('zoom'): pg.evaluate('()=>{%s%s}' % (ZOOM, s['go'])); pg.wait_for_timeout(500); pg.screenshot(path=OUT / f'{n}-zoom-after.png', timeout=240000)
        if pg.evaluate('!!window.__paint'): pg.evaluate('()=>{%s.clearViewOffset();__paint();%s}' % (s['cam'], s['go'])); pg.wait_for_timeout(500); pg.screenshot(path=OUT / f'{n}-slots.png', timeout=240000)
        print(n, round(time.time() - t, 1), json.dumps(st), err[:4], flush=True); pg.close()
    b.close()
if a.score: (OUT / 'score.json').write_text(json.dumps(SCORE, ensure_ascii=False, indent=1)); print(json.dumps({k: {i: [v[i]['score'], v[i]['mat'], v[i]['rel'], v[i]['lap'], v[i]['mosaic']] for i in v} for k, v in SCORE.items()}, ensure_ascii=False))
