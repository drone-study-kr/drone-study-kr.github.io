"""피사체 보조광을 잰다. 같은 장면 · 같은 시각을 보조광을 끄고 켠 채 그려 화면 밝기(sRGB 를 푼 상대 휘도)의 변화를 부분별로 낸다
부분은 그림에서 찾는다: 하늘과 물은 그 모형을 숨겼을 때 달라지는 화소, 피사체는 보조광을 아주 세게 했을 때 달라지는 화소(사람이 있는 장면은 사람만), 그림자는 해를 껐을 때 거의 그대로인 화소, 환경광은 해를 끈 그림에서 잰다
python3 assets/usan-world/samples/tools/light.py [장면,…] [프리셋,… | default | all] → perf/light.json"""
import json, sys
from playwright.sync_api import sync_playwright
from common import *
WANT = sys.argv[1].split(',') if len(sys.argv) > 1 else SCENES; SKY = sys.argv[2] if len(sys.argv) > 2 else 'default'; F = HERE / 'perf/light.json'; K = float(sys.argv[3]) if len(sys.argv) > 3 else 1
JS = '''async([t,k])=>{const S=E.stage,C=S.C,U=C.U,W=E.canvas.width,H=E.canvas.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true}),lin=new Float32Array(256).map((_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
const shot=()=>{for(let i=0;i<2;i++)E.render(t,0);g.drawImage(E.canvas,0,0);const d=g.getImageData(0,0,W,H).data,o=new Float32Array(W*H);for(let i=0;i<o.length;i++)o[i]=lin[d[i*4]]*.2126+lin[d[i*4+1]]*.7152+lin[d[i*4+2]]*.0722;return o};
const q=S.lights.fill,e0=C.scene.environmentIntensity,f0=q.intensity,F=U.subF.value.clone(),L0=U.subL.value.clone(),R=U.subR.value.clone(),B={amb:C.atmos.subject.amb,shade:C.atmos.subject.shade||1.28},set=on=>{U.subK.value=on?1:0;C.scene.environmentIntensity=on?e0:e0/B.amb;q.intensity=on?f0:f0/B.shade};
U.subF.value.copy(F).multiplyScalar(k);U.subR.value.copy(R).multiplyScalar(k);U.subL.value.copy(L0).multiplyScalar(k);set(1);const on=shot();set(0);const off=shot();C.scene.environmentIntensity=e0*3;const resp=shot();C.scene.environmentIntensity=e0/B.amb;U.subK.value=1;U.subF.value.setScalar(40);U.subR.value.setScalar(0);const big=shot();U.subF.value.copy(F);U.subR.value.copy(R);U.subK.value=0;
const hide=L=>{const v=L.map(m=>m&&m.visible);L.forEach(m=>{if(m)m.visible=false});const r=shot();L.forEach((m,i)=>{if(m)m.visible=v[i]});return r};const noSky=hide([C.sky.mesh,C.sky.clouds]),noSea=C.sea?hide([C.sea.mesh]):null;let men=null;if(C.people){const M=new Set();C.scene.traverse(m=>{if(m.geometry&&m.geometry.attributes.bN)M.add(m.material)});M.forEach(m=>{m.visible=false});men=shot();M.forEach(m=>{m.visible=true})};const s0=U.keyC.value.clone();U.keyC.value.setScalar(0);const dark=shot();set(1);U.subK.value=0;const dark1=shot();U.keyC.value.copy(s0);U.subL.value.copy(L0);set(1);
const A={subject:[0,0,0],subjectShade:[0,0,0],land:[0,0,0],shade:[0,0,0],ambient:[0,0,0],sky:[0,0,0],water:[0,0,0]},add=(n,i)=>{const a=A[n];a[0]+=off[i];a[1]+=on[i];a[2]++};
for(let i=0;i<on.length;i++){if(Math.abs(noSky[i]-off[i])>.02+.15*off[i]){add('sky',i);continue}if(noSea&&Math.abs(noSea[i]-off[i])>.004+.06*off[i]){add('water',i);continue}const hit=big[i]>.25&&big[i]>off[i]*1.6+.1;if(men&&hit&&Math.abs(men[i]-off[i])<.006+.05*off[i])continue;const sub=hit,sh=dark[i]>off[i]*.72&&off[i]>.0008;if(sub){add('subject',i);if(sh)add('subjectShade',i)}else{if(resp[i]<off[i]*1.12)continue;add('land',i);if(sh)add('shade',i);if(dark[i]>.0005){const a=A.ambient;a[0]+=dark[i];a[1]+=dark1[i];a[2]++}}}
const o={};for(const n in A){const a=A[n];if(a[2]>30)o[n]={gain:+((a[1]/a[0]-1)*100).toFixed(1),off:+(a[0]/a[2]).toFixed(4),share:+(a[2]/on.length*100).toFixed(1)}}return o}'''
if __name__ == '__main__':
    import re
    names = [k for k in json.loads((ROOT / 'assets/usan-engine-gpt/atmos.json').read_text()) if k.isupper()]; out = json.loads(F.read_text())['result'] if F.exists() else {}
    with sync_playwright() as p:
        url = serve()
        for s in WANT:
            for a in (names if SKY == 'all' else [None] if SKY == 'default' else SKY.split(',')):
                b = browser(p); err = []; g = page(b, url, 640, 360, err); g.evaluate(OPEN, [s, 'after', 'medium', 640, 360, dict(atmos=a) if a else {}]); n = g.evaluate('E.stage.C.atmos.id'); r = {}
                for t in CUTS: g.evaluate('t=>E.still(t)', t); r[str(t)] = g.evaluate(JS, [t, K])
                b.close(); tot = {k: round(sum(x[k]['gain'] * x[k]['share'] for x in r.values() if k in x) / max(1e-6, sum(x[k]['share'] for x in r.values() if k in x)), 1) for k in ('subject', 'subjectShade', 'land', 'shade', 'ambient', 'sky', 'water')}
                if K == 1: out[f'{s}/{n}'] = dict(all=tot, cuts=r); F.write_text(json.dumps(dict(about='보조광을 끄고 켠 화면 휘도의 변화(%). 부분별 화소 평균, 세 컷을 넓이로 평균', result=out), ensure_ascii=False, indent=1))
                print(s, n, tot, err[:2], flush=True)
