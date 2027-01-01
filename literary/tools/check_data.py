#!/usr/bin/env python3
"""문학 지도 자료 검사.  python3 literary/tools/check_data.py

1 구조     5개국어 빈칸 0, 열쇠 이름 같음, 장면의 장소·인물이 모두 있음, 라벨 3종만
2 언어     한글·가나 섞임, 번체·간체 섞임(scripts/usan_qa.py 의 판정을 읽어 쓴다), 영문 축약, 상투어
3 땅과 바다 배의 길은 물 위, 걷는 길과 철길은 땅 위(물가에서 2화소까지 봐준다). 상상의 길은 좌표가 없으므로 보지 않는다
4 스포일러  아직 열리지 않은 장소·인물 이름이 앞 장면의 글에 나오지 않는다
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
                    d=[a for a,z in zip(s,c.convert(s)) if a!=z and a not in SAME]
                    if d:bad.append(f'{name}{p} [{l}]: 번체·간체 섞임 {"".join(d)}')
        sc=b['scenes'];seenP=set();seenC=set();geo=np.array(Image.open(D+b['geo']).convert('RGB'))[...,1]
        for k,v in b['places'].items():
            if v['tier'] not in TIERS:bad.append(f'{name}/{k}: 라벨 {v["tier"]}')
        for l in LANGS:
            m=[v['mark'][l] for v in b['cast'].values()]
            if len(set(m))<len(m):bad.append(f'{name} [{l}]: 인물 표시가 겹침 {sorted(m)}')
        for i,s in enumerate(sc):
            at=f'{name} {i+1}장면'
            if s['n']!=i+1:bad.append(at+': 번호')
            seenP|={s['place'],*s['also']};seenC|=set(s['cast'])
            for x in seenP-set(b['places']):bad.append(f'{at}: 없는 장소 {x}')
            for l in LANGS:
                t=s['title'][l]+' '+s['text'][l]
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
