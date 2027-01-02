"""시네마틱 샘플 영상. 15초, 초당 24장, 960×540, 소리 없음. 보통 등급을 1.5배로 그려 줄인다. 서명은 영상 처음부터 센 시각으로 그린다(우산은 한 번만 펴진다)
python3 assets/usan-world/samples/tools/clip.py rome [/tmp/clips]  → clips/<장면>.mp4"""
import base64, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright
from common import *
s = sys.argv[1]; tmp = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/clips') / s; tmp.mkdir(parents=True, exist_ok=True); FPS, W, H, N = 24, 1440, 810, 360
SETUP = '''async color=>{for(const f of ['usannote-logo-live.js','usannote-watermark.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/assets/'+f;s.onload=ok;s.onerror=no;document.head.append(s)});await UsanWatermark.ready();const c=document.createElement('canvas'),g=c.getContext('2d'),mark=UsanWatermark(color);c.width=960;c.height=540;g.imageSmoothingQuality='high';
window.frame=(i,fps)=>{const t=i/fps;if(!i||Math.abs(t%5)<1e-6)for(let k=0;k<2;k++)E.render(t,0);E.render(t,i?1/fps:0);g.drawImage(E.canvas,0,0,960,540);mark(g,t,c.width-17,c.height-13,14);return c.toDataURL('image/jpeg',.95)}}'''
with sync_playwright() as p:
    url = serve(); b = browser(p); err = []; g = page(b, url, W, H, err); g.evaluate("history.replaceState(null,'','?clean=1')"); g.evaluate(OPEN, [s, 'after', 'medium', W, H]); g.evaluate(SETUP, COLOR[s])
    for i in range(N):
        f = tmp / f'{i:04d}.jpg'; f.write_bytes(base64.b64decode(g.evaluate('([i,f])=>frame(i,f)', [i, FPS]).split(',')[1]))
        if i % 24 == 0: print(s, i, err[:2], flush=True)
    b.close()
out = HERE / f'clips/{s}.mp4'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', str(tmp / '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)], check=True); print(out, out.stat().st_size // 1024, 'KB')
