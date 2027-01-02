"""전후 사진. 같은 모형 · 카메라 · 시각을 얹기 전과 후로 그리고 오른쪽 아래에 서명을 찍는다(S25 · S28)
python3 assets/usan-world/samples/tools/shots.py [장면,…] [pc|mobile]  → shots/<장면>-<컷>-<pc|mobile>-<before|after>.webp"""
import base64, sys
from playwright.sync_api import sync_playwright
from common import *
WANT = sys.argv[1].split(',') if len(sys.argv) > 1 else SCENES
STAMP = '''async([color,fs])=>{for(const f of ['usannote-logo-live.js','usannote-watermark.js'])if(!document.querySelector('[data-f="'+f+'"]'))await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/assets/'+f;s.dataset.f=f;s.onload=ok;s.onerror=no;document.head.append(s)});await UsanWatermark.ready();
const c=document.createElement('canvas'),g=c.getContext('2d');c.width=E.canvas.width;c.height=E.canvas.height;E.render(window.__t,0);g.drawImage(E.canvas,0,0);UsanWatermark.stamp(g,color,c.width-fs*1.36,c.height-fs*1.04,fs);return c.toDataURL('image/webp',.86)}'''
with sync_playwright() as p:
    url = serve()
    for s in WANT:
        for d, (tier, w, h) in DEVICE.items():
            if len(sys.argv) > 2 and sys.argv[2] != d: continue
            for m in ('before', 'after'):
                b = browser(p); err = []; g = page(b, url, w, h, err); g.evaluate(OPEN, [s, m, tier, w, h])
                for i, t in enumerate(CUTS):
                    g.evaluate('async t=>{window.__t=t;await E.still(t)}', t); f = HERE / f'shots/{s}-{i + 1}-{d}-{m}.webp'; f.write_bytes(base64.b64decode(g.evaluate(STAMP, [COLOR[s], 25 if d == 'pc' else 17]).split(',')[1])); print(f.name, f.stat().st_size // 1024, 'KB', err[:2], flush=True)
                b.close()
