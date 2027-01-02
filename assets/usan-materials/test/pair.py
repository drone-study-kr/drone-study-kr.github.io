#!/usr/bin/env python3
"""WebGL2 판(index.js)과 WebGPU 판(tsl.js, 여기서는 그 WebGL2 경로)이 같은 그림을 그리는지 본다.
쓰는 법: python3 assets/usan-materials/test/pair.py [--tier low] [--out 그림.jpg]"""
import argparse, functools, http.server, io, pathlib, sys, threading
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[3]; ap = argparse.ArgumentParser(); ap.add_argument('--tier', default='low'); ap.add_argument('--out', default=''); a = ap.parse_args(); bad = []; V = ('roman', 'gate', 'arch')
PAGE = '''<!DOCTYPE html><meta charset=utf-8><style>body{margin:0;background:#000}</style><script type=module>
import * as T from '/assets/usan-world/vendor/three-r188/three-webgpu.js';
import { createGPU, archUV } from '/assets/usan-materials/tsl.js'; import { create } from '/assets/usan-materials/index.js'; import * as TG from '/assets/usan-world/vendor/three-r188/three.js'; import { facade } from '/assets/usan-materials/building.js';
const Q=new URLSearchParams(location.search), gl=Q.get('gl')==='1', K=gl?TG:T, tier=Q.get('tier')||'high';
const R=gl?new K.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}):new K.WebGPURenderer({antialias:true,forceWebGL:true}); if(!gl) await R.init(); R.setSize(1200,750); R.toneMapping=K.ACESFilmicToneMapping; R.toneMappingExposure=.92; R.shadowMap.enabled=true; document.body.append(R.domElement);
window.go=async v=>{ const S=new K.Scene(); S.background=new K.Color(.35,.45,.6); S.add(new K.HemisphereLight(0xbfd0ff,0x80684a,1.6)); const sd=new K.Vector3(-.56,.46,.69).normalize(), sun=new K.DirectionalLight(0xffe2bd,4.2); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.normalBias=.035; Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:70}); sun.position.copy(sd).multiplyScalar(34); S.add(sun);
 const um=await (gl?create:createGPU)(K,{tier,aniso:'manual'}).load(['stone','soil','sand','wood','metal']), cam=new K.PerspectiveCamera(36,1.6,.05,600); const inside= gl?{}:{sun:{dir:T.TSL.vec3(sd.x,sd.y,sd.z),color:T.TSL.vec3(...sun.color.toArray()).mul(4.2)}};
 const put=(g,m,x=0,y=0,z=0)=>{const o=new K.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;S.add(o);return o};
 if(v==='roman'||v==='gate'||v==='sail'){ um.climate(v==='gate'?'plain':'temperate'); S.add(facade(K,um,v,v==='gate'?{w:17,h:11.5,cols:1,rows:1,inside}:{w:10.5,h:8,cols:4,rows:2,inside}).group); if(v==='gate'){cam.position.set(-6.5,2.6,15.5);cam.lookAt(0,4.4,0)}else{cam.position.set(-5.2,2,7.2);cam.lookAt(-1.6,3,0)} }
 else { um.climate('coast',{water:.15}); const W=4.6,r=1.35,sp=2.9,H=6.2,D=1.7,sh=new K.Shape([[-W/2,0],[W/2,0],[W/2,H],[-W/2,H]].map(p=>new K.Vector2(...p))),h=new K.Path();h.moveTo(-r,.001);h.lineTo(r,.001);h.lineTo(r,sp);h.absarc(0,sp,r,0,Math.PI,false);h.lineTo(-r,.001);sh.holes.push(h); let g=new K.ExtrudeGeometry(sh,{depth:D,bevelEnabled:false,curveSegments:20});g.translate(0,0,-D);g=archUV(K,g,[{c:[0,sp,0],right:[1,0,0],out:[0,0,1],r,ring:.74,depth:D,front:.02}]);
  const aq={color:[.56,.47,.335],pattern:{from:'ashlar',h:.62,w:1.25,gap:.02,deep:.026,round:.035,vary:.24},wear:{from:'old',moss:0},bump:1.4,arch:{ring:.74,n:13,deep:.85}}; put(g,um.material('stone',aq),2.2); for(let i=0;i<3;i++) put(new K.CylinderGeometry(.19,.21,4.6,28,1),um.material('wood',{color:[.2,.118,.062],turn:true,wear:{from:'used',base:0,dust:0},tile:1.2}),-1-i*1.3,.5,1); cam.position.set(-3.2,1.8,7.6);cam.lookAt(-.1,2.2,0); }
 const p=new K.PlaneGeometry(80,80,1,1).rotateX(-Math.PI/2); put(p,um.terrain([{kind:'soil',color:[.27,.19,.115]},{kind:'sand',color:[.4,.3,.19],noise:.6}])); cam.updateProjectionMatrix(); if(gl) R.render(S,cam); else { R.render(S,cam); R.render(S,cam);} return um.stats(); }; window.READY=1;
</script>
'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); pic = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])
    for gl in '10':
        g = b.new_page(viewport=dict(width=1200, height=750)); g.on('pageerror', lambda e: bad.append('pageerror ' + str(e)[:300])); g.on('console', lambda m: bad.append('콘솔 ' + m.text[:300]) if m.type == 'error' or 'THREE.TSL' in m.text else None)
        g.route('**/pair.html*', lambda r: r.fulfill(content_type='text/html', body=PAGE)); g.goto(f'http://127.0.0.1:{srv.server_port}/pair.html?gl={gl}&tier={a.tier}'); g.wait_for_function('window.READY', timeout=120000)
        for v in V: g.evaluate('v => go(v)', v); g.wait_for_timeout(300); pic[gl, v] = Image.open(io.BytesIO(g.screenshot(timeout=120000))).convert('RGB')
        g.close()
    b.close()
for v in V:
    x, y = (pic[k, v].resize((300, 188)) for k in '10'); d = sum(ImageStat.Stat(ImageChops.difference(x, y)).mean) / 3; print(v, '밝기 차이(0~255)', round(d, 2)); d > 9 and bad.append(f'{v}: 두 판의 그림이 다름 {d:.1f}')
if a.out: im = Image.new('RGB', (2400, 750 * len(V))); [im.paste(pic[k, v], (i * 1200, j * 750)) for i, k in enumerate('10') for j, v in enumerate(V)]; im.save(a.out, quality=88)
print('\n'.join('✗ ' + x for x in dict.fromkeys(bad)) or '통과'); sys.exit(bool(bad))
