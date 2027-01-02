"""비교 쪽과 보고에 쓰는 사진. 모두 오른쪽 아래(쇼츠는 안전 영역 안)에 서명을 찍는다(S25 · S28)
python3 assets/usan-world/samples/tools/shots.py 무엇 [장면,…] [pc|mobile]
  cuts    장면마다 기본 시간대와 둘째 시간대, 세 컷          → shots/<장면>-<컷>-<pc|mobile>-<프리셋>.webp
  light   둘째 컷을 같은 프리셋(CLEAR_DAY)에서 보조광 · 선박 효과 없이  → shots/<장면>-2-<pc|mobile>-plain.webp
  skies   프리셋 10종을 둘째 컷에                                → shots/sky/<장면>-<프리셋>.webp
  shorts  1080×1920. 안전 영역과 하늘의 몫, 주인공 크기를 재어 perf/shorts.json 에 적는다 → shots/shorts-<장면>.webp
  v1      1차 샘플(다른 작업 폴더에서 --root 로 연다)          → shots/<장면>-<컷>-<pc|mobile>-v1.webp"""
import base64, io, json, sys
from playwright.sync_api import sync_playwright
from common import *
import common
A = [a for a in sys.argv[1:] if not a.startswith('--')]; WHAT = A[0]; WANT = A[1].split(',') if len(A) > 1 else SCENES; ONLY = A[2] if len(A) > 2 else ''
for a in sys.argv:
    if a.startswith('--root='): common.ROOT = pathlib.Path(a[7:])
SKIES = dict(rome=['GOLDEN_DAWN', 'CLEAR_DAY'], sail=['CLEAR_DAY', 'GOLDEN_HOUR'], hansan=['CLEAR_DAY', 'MISTY_MORNING'])
STAMP = '''async([color,fs,at,q,W,H,guide])=>{for(const f of ['usannote-logo-live.js','usannote-watermark.js'])if(!document.querySelector('[data-f="'+f+'"]'))await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/assets/'+f;s.dataset.f=f;s.onload=ok;s.onerror=no;document.head.append(s)});await UsanWatermark.ready();
const c=document.createElement('canvas'),g=c.getContext('2d');c.width=W||E.canvas.width;c.height=H||E.canvas.height;g.imageSmoothingQuality='high';for(let i=0;i<2;i++)E.render(window.__t,0);g.drawImage(E.canvas,0,0,c.width,c.height);let x=c.width-fs*1.36,y=c.height-fs*1.04;
if(at){g.font='700 '+fs+'px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';const w=g.measureText('usannote.com').width+fs*2.63;x=at.x+w/2;y=at.y+fs*.851;window.__box=[x-w,y-fs*2.302,x,y+fs*.35]}UsanWatermark.stamp(g,color,x,y,fs);if(guide){g.strokeStyle='#F2C95E';g.lineWidth=3;g.setLineDash([14,10]);const[a,b,d,e]=guide.text;g.strokeRect(a,b,d-a,e-b);g.strokeRect(a,guide.title[0],d-a,guide.title[1]-guide.title[0]);g.strokeRect(a,guide.caption[0],d-a,guide.caption[1]-guide.caption[0])}return c.toDataURL(q?'image/webp':'image/png',q||1)}'''
# 하늘의 몫(하늘 모형을 숨겼을 때 달라지는 화소)과 주인공의 높이(주인공만 숨겼을 때 달라지는 화소의 상자)
MEASURE = '''async t=>{const S=E.stage,C=S.C,W=E.canvas.width,H=E.canvas.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true}),shot=()=>{for(let i=0;i<2;i++)E.render(t,0);g.drawImage(E.canvas,0,0);return g.getImageData(0,0,W,H).data};
const a=shot(),hide=L=>{L=L.filter(Boolean);L.forEach(m=>{m.visible=false});const r=shot();L.forEach(m=>{m.visible=true});return r},d=(x,y,i)=>Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);const s=hide([C.sky.mesh,C.sky.clouds]);let n=0;const top=[];for(let x=0;x<W;x++){let y=0;while(y<H&&d(a,s,(y*W+x)*4)>24)y++;top.push(y/H)}for(let i=0;i<a.length;i+=4)if(d(a,s,i)>24)n++;
const f=S.C.cam.fov;return {sky:n/(W*H),horizon:.5-Math.tan(Math.asin(S.C.cam.getWorldDirection(new S.C.T3.Vector3()).y))/(2*Math.tan(f*Math.PI/360)),fov:f}}'''


def save(g, f, s, fs, **k):
    f.parent.mkdir(exist_ok=True); f.write_bytes(base64.b64decode(g.evaluate(STAMP, [COLOR[s], fs, k.get('at'), k.get('q', .84), k.get('w'), k.get('h'), k.get('guide')]).split(',')[1])); print(f.name, f.stat().st_size // 1024, 'KB', flush=True)


if __name__ == '__main__':
    with sync_playwright() as p:
        url = serve()
        for s in WANT:
            if WHAT in ('cuts', 'light', 'v1'):
                for d, (tier, w, h) in DEVICE.items():
                    if ONLY and ONLY != d: continue
                    for k in {'cuts': SKIES[s], 'light': ['plain'], 'v1': ['v1']}[WHAT]:
                        b = browser(p); err = []; g = page(b, url, w, h, err); g.evaluate(OPEN, [s, 'plain' if k == 'plain' else 'after', tier, w, h, {} if k == 'v1' else dict(atmos='CLEAR_DAY' if k == 'plain' else k)])
                        for i, t in enumerate(CUTS):
                            if k == 'plain' and i != 1: continue
                            g.evaluate('async t=>{window.__t=t;await E.still(t)}', t); save(g, HERE / f'shots/{s}-{i + 1}-{d}-{k}.webp', s, 25 if d == 'pc' else 17)
                        print(err[:2] or '', end=''); b.close()
            if WHAT == 'skies':
                for k in [k for k in json.loads((ROOT / 'assets/usan-engine-gpt/atmos.json').read_text()) if k.isupper()]:
                    b = browser(p); err = []; g = page(b, url, 1280, 720, err); g.evaluate(OPEN, [s, 'after', 'medium', 1280, 720, dict(atmos=k)]); t = CUTS[1]; g.evaluate('async t=>{window.__t=t;await E.still(t)}', t); save(g, HERE / f'shots/sky/{s}-{k}.webp', s, 13, w=640, h=360, q=.82); print(err[:2] or '', end=''); b.close()
            if WHAT == 'shorts':
                F = HERE / 'perf/shorts.json'; R = json.loads(F.read_text()) if F.exists() else {}
                for fmt in (None, 'shorts'):
                    b = browser(p); err = []; g = page(b, url, 1080, 1920, err); g.evaluate(OPEN, [s, 'after', 'medium', 1080, 1920, dict(format=fmt) if fmt else {}]); Z = g.evaluate("async()=>(await import('/assets/usan-engine-gpt/usan-engine-gpt.js')).SHORTS")
                    for i, t in enumerate(CUTS):
                        g.evaluate('async t=>{window.__t=t;await E.still(t)}', t); m = g.evaluate(MEASURE, t); R.setdefault(s, {}).setdefault(str(i + 1), {})['shorts' if fmt else 'portrait'] = {k: round(v, 3) for k, v in m.items()}
                        if fmt:
                            save(g, HERE / f'shots/shorts-{s}-{i + 1}.webp', s, Z['brand']['fs'], at=Z['brand']); x = g.evaluate('window.__box'); T = Z['text']; R[s][str(i + 1)]['brand'] = dict(box=[round(v) for v in x], inside=T[0] <= x[0] and T[1] <= x[1] and x[2] <= T[2] and x[3] <= T[3], clear=x[1] > Z['title'][1] and x[3] < Z['caption'][0])
                        elif '--keep' in sys.argv: save(g, pathlib.Path(f'/tmp/w/portrait-{s}-{i + 1}.webp'), s, Z['brand']['fs'], at=Z['brand'])
                        F.write_text(json.dumps(R, ensure_ascii=False, indent=1))
                    print(err[:2] or '', end=''); b.close()
                for i in '123': a, c = R[s][i]['portrait'], R[s][i]['shorts']; import math; R[s][i]['zoom'] = round(math.tan(math.radians(a['fov'] / 2)) / math.tan(math.radians(c['fov'] / 2)), 3); print(s, i, R[s][i])
                F.write_text(json.dumps(R, ensure_ascii=False, indent=1))
