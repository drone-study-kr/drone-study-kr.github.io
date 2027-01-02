#!/usr/bin/env python3
"""문학 지도 자료 검사.  python3 literary/tools/check_data.py

1 구조     5개국어 빈칸 0, 열쇠 이름 같음, 장면의 장소·인물이 모두 있음, 라벨 3종만
2 언어     한글·가나 섞임, 번체·간체 섞임(scripts/usan_qa.py 의 판정을 읽어 쓴다), 영문 축약, 상투어
3 땅과 바다 배의 길은 물 위, 걷는 길과 철길은 땅 위(물가에서 2화소까지 봐준다). 상상의 길은 좌표가 없으므로 보지 않는다
4 스포일러  아직 열리지 않은 장소·인물 이름이 앞 장면의 글(내레이션, 감상 포인트, 장과 때 포함)에 나오지 않는다
5 좌표     경도 ±180 · 위도 ±90 · 책의 범위 안. on 을 적은 장소는 그 말대로 바다(sea) · 땅(land) · 물가 12km 안(coast)에 있다
6 밤의 서재 narr(내레이션)와 point(감상 포인트)는 한 책의 모든 장면에 함께 있거나 함께 없다
7 모형 자리 models.scenes 의 번호가 실제 장면이고 이름이 MODELS 에 있다(feat/literary-assets 의 쇼케이스 ?view= 이름)
"""
import json,re,sys,os,glob
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
HERE=os.path.dirname(os.path.abspath(__file__));D=os.path.join(HERE,'../data/');LANGS=['ko','en','ja','zh-TW','zh-CN']
TIERS={'real','inferred','imagined'};bad=[];warn=[]
try:
    import opencc
    S2T=opencc.OpenCC('s2t');T2S=opencc.OpenCC('t2s')
except ImportError:S2T=T2S=None;warn.append('opencc 가 없어 번체·간체 섞임은 보지 못했습니다')
CLICHE=re.compile('전환점|역사를 바꾼|새로운 시대를 열|turning point|changed history|new era|転換点|歴史を変え|轉捩點|转折点|改變歷史|改变历史')
# 번체와 간체에서 똑같이 쓰는 글자라 opencc 가 바꾸려 들지만 틀리지 않은 것
SAME=set('岩群吃里后台只余云干面范谷郁系舍松游克准采才回沈凶胡征表并布制冬志')
MODELS={'moby-dick':{'whale','pequod','boat'},'nautilus':{'nautilus','squid','stern'},'eighty-days':{'steamer','loco','balloon'},'monte-cristo':{'chateau','lighthouse','tartane'},'odyssey':{'trireme','isle','mast'},'treasure-island':{'galleon','chest','relics','skull'}}
# 번체에서도 맞는 낱말. 글자만 따로 쓰면 그대로 걸린다
WORDS=('浪峰','執念','划槳','划去')
def strings(o,p=''):
    if isinstance(o,dict):
        if set(o)&set(LANGS):yield p,o;return
        for k,v in o.items():yield from strings(v,f'{p}/{k}')
    elif isinstance(o,list):
        for i,v in enumerate(o):yield from strings(v,f'{p}/{i+1}')
def water(geo,box,lon,lat):
    H,W=geo.shape;x=((lon+180)%360-180 if box[0]==-180 else lon);return (int(geo[min(H-1,max(0,int((box[3]-lat)/(box[3]-box[1])*H))),min(W-1,max(0,int((x-box[0])/(box[2]-box[0])*W)))])-128)/6
def chaikin(p):
    """engine.js 의 dense() 와 같은 셈: 화면에 그려지는 선 그대로 검사한다"""
    for _ in range(2):
        q=[p[0]]
        for i in range(len(p)-1):
            if i:q.append(p[i]*.75+p[i+1]*.25)
            if i<len(p)-2:q.append(p[i]*.25+p[i+1]*.75)
        p=q+[p[-1]]
    return np.array(p)
n=0;seg=0
def run(files):
    global n,seg
    for f in files:
        b=json.load(open(f));name=b['id']
        for p,o in strings(b):
            n+=1
            if list(o)!=LANGS:bad.append(f'{name}{p}: 언어 열쇠 {list(o)}')
            for l in LANGS:
                s=o.get(l,'')
                if not s.strip():bad.append(f'{name}{p} [{l}]: 빈칸');continue
                if l!='ko' and re.search('[가-힣]',s):bad.append(f'{name}{p} [{l}]: 한글 섞임 {s[:30]}')
                if l!='ja' and re.search('[\u3041-\u30fa]',s):bad.append(f'{name}{p} [{l}]: 가나 섞임 {s[:30]}')
                if l in('ko','en') and re.search('[\u4e00-\u9fff]',s):bad.append(f'{name}{p} [{l}]: 한자 섞임 {s[:30]}')
                if re.search(r'\d(K|M|B)\b',s):bad.append(f'{name}{p} [{l}]: 영문 축약 {s[:30]}')
                if CLICHE.search(s):bad.append(f'{name}{p} [{l}]: 상투어 {s[:30]}')
                c={'zh-TW':S2T,'zh-CN':T2S}.get(l)
                if c:
                    for a in WORDS if l=='zh-TW' else ():s=s.replace(a,'')
                    d=[a for a,z in zip(s,c.convert(s)) if a!=z and a not in SAME]
                    if d:bad.append(f'{name}{p} [{l}]: 번체·간체 섞임 {"".join(d)}')
        sc=b['scenes'];seenP=set();seenC=set();geo=np.array(Image.open(D+b['geo']).convert('RGB'))[...,1]
        for k,v in b['places'].items():
            if v['tier'] not in TIERS:bad.append(f'{name}/{k}: 라벨 {v["tier"]}')
            x,y,B=v['lon'],v['lat'],b['box']
            if not(-180<=x<=180 and -90<=y<=90 and B[0]<=x<=B[2] and B[1]<=y<=B[3]):bad.append(f'{name}/{k}: 좌표가 범위 밖 {x},{y}')
            q=v.get('on');px=(B[2]-B[0])/geo.shape[1]*111*np.cos(np.radians(y))   # 한 화소의 가로 km
            if q and abs(y)<89:
                w=water(geo,B,x,y);ok={'sea':w<1,'land':w>-1,'coast':abs(w)*px<12+px,'any':True}[q]
                if not ok:bad.append(f'{name}/{k}: {q} 라고 적었지만 물가에서 {w*px:+.0f}km (땅 +)')
        have=[('narr' in s)+('point' in s) for s in sc]
        if set(have)=={0}:warn.append(f'{name}: 내레이션과 감상 포인트가 없어 밤에는 줄거리를 읽습니다')
        elif set(have)!={2}:bad.append(f'{name}: 내레이션·감상 포인트가 빠진 장면 {[i+1 for i,x in enumerate(have) if x<2]}')
        m=b.get('models')
        if m:
            for k,v in m['scenes'].items():
                if not 1<=int(k)<=len(sc) or v not in MODELS.get(m['work'],()):bad.append(f'{name}: 모형 자리 {k} {v}')
        for l in LANGS:
            m=[v['mark'][l] for v in b['cast'].values()]
            if len(set(m))<len(m):bad.append(f'{name} [{l}]: 인물 표시가 겹침 {sorted(m)}')
        for i,s in enumerate(sc):
            at=f'{name} {i+1}장면'
            if s['n']!=i+1:bad.append(at+': 번호')
            seenP|={s['place'],*s['also']};seenC|=set(s['cast'])
            for x in seenP-set(b['places']):bad.append(f'{at}: 없는 장소 {x}')
            for l in LANGS:
                t=' '.join(s[k][l] for k in('ref','clock','title','text','narr','point') if k in s)
                for k,v in b['places'].items():
                    if k not in seenP and len(v['name'][l])>1 and v['name'][l] in t:bad.append(f'{at} [{l}]: 아직 열리지 않은 장소 {v["name"][l]}')
                for k,v in b['cast'].items():
                    if k not in seenC and len(v['name'][l])>1 and v['name'][l] in t:bad.append(f'{at} [{l}]: 아직 열리지 않은 인물 {v["name"][l]}')
                # 처음 여는 장소의 근거 글도 뒤 장소를 말하지 않는다
                for k in {s['place'],*s['also']}:
                    for q,v in b['places'].items():
                        if q not in seenP and len(v['name'][l])>1 and v['name'][l] in b['places'][k]['basis'][l]:bad.append(f'{at} [{l}]: 근거 글이 뒤 장소 {v["name"][l]} 을 말함')
            for j,g in enumerate(s['path']):
                seg+=1
                if g['tier'] not in TIERS:bad.append(f'{at}: 길 라벨')
                if g['mode'] not in('sea','land','rail'):continue
                P=chaikin(np.array(g['pts'],float));off=[]
                for a,c in zip(P,P[1:]):
                    for t in np.linspace(0,1,40):
                        q=a+(c-a)*t;w=water(geo,b['box'],*q)
                        if (g['mode']=='sea' and w>2) or (g['mode']!='sea' and w<-2):off.append((round(q[0],2),round(q[1],2)))
                if off:bad.append(f'{at} 길{j+1}({g["mode"]}): {"육지" if g["mode"]=="sea" else "물"} 위 {len(off)}곳 {off[0]}…{off[-1]}')
if __name__=='__main__':
    run([D+x+'.json' for x in json.load(open(D+'index.json'))['books']])
    for w in warn:print('🟡',w)
    for x in bad:print('🔴',x)
    print(f'글 묶음 {n}개 × 5개국어, 길 {seg}개 · 위반 {len(bad)}건');sys.exit(bool(bad))
