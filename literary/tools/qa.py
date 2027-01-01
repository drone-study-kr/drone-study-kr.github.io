#!/usr/bin/env python3
"""문학 지도 화면 검사.  python3 literary/tools/qa.py [--shots 폴더]   (playwright 필요, 저장소를 스스로 띄운다)

A 구조    3권 × 모든 장면 × 5개국어 × 390×844 · 844×390 · 1440×900: 글 넘침, 제목 잘림, 가로 넘침, 겹침, 판의 자리 변화, 오류
B 스포일러 새로 연 상태에서 아직 열지 않은 장소·인물·장면 제목이 화면과 읽어 주기 글에 없는지, 안개가 덮여 있는지, 건너뛰기 전에 묻는지
C 밤      밝기 25·30·40 %, 0.033초 사이 밝기 변화, 카메라 빠르기, 소리 크기 변화
E 여러 화면 태블릿·폴드·노트북·와이드 PC 여섯 크기에서 A 와 같은 검사(한국어·영어)
D 조작    뒤로 가기, ▶ 한 번에 소리, 촬영 화면, 동작 줄이기
F 근거 글 장소 48곳을 눌러 연 글이 넘치지 않는지, 닫기 × 의 자리와 동작 (세 화면 × 5개국어, 나머지 여섯 크기 × 한국어·영어)
"""
import json,os,sys,threading,functools,http.server,io
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));SHOT=sys.argv[sys.argv.index('--shots')+1] if '--shots' in sys.argv else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{srv.server_port}/literary/'
LANGS=['ko','en','ja','zh-TW','zh-CN'];SIZES=[(390,844),(844,390),(1440,900)];WIDE=[(768,1024),(1024,768),(690,840),(1280,720),(1920,1080),(2560,1440)];BOOKS={b:json.load(open(f'{ROOT}/literary/data/{b}.json')) for b in json.load(open(ROOT+'/literary/data/index.json'))['books']}
bad=[];note=[]
def ng(*a):bad.append(' '.join(map(str,a)))
def start(pw,w,h,q='',**k):
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},**k)
    c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.fulfill(status=204,body=''))
    p=c.new_page();p.on('pageerror',lambda e:ng('pageerror',str(e)[:200]));p.on('console',lambda m:ng('console',m.text[:200]) if m.type=='error' else None);p.on('response',lambda r:ng(r.status,r.url) if r.status>=400 else None)
    p.goto(URL+q);p.wait_for_selector('html.ready',timeout=90000);p.evaluate('()=>document.fonts.ready');return b,p
LOOK='''()=>{const V=e=>{if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width&&c.visibility!=='hidden'&&c.display!=='none'?[r.left,r.top,r.right,r.bottom]:null},$=s=>document.querySelector(s),o={};
for(const[k,s]of Object.entries({book:'#book',tiers:'#tiers',note:'.usn-scene-note',gear:'.usn-gear-b',find:'.usn-find-b',chips:'#chips',ttl:'#ttl',txt:'#txt',meta:'#meta',rail:'#rail',bar:'#bar',wm:'.usn-wm'}))o[k]=V($(s));
const t=$('#txt'),h=$('#ttl'),a=document.documentElement,b=$('#bkT');return{box:o,lab:[...document.querySelectorAll('.la-l.on')].map(V).filter(Boolean),over:t.scrollHeight-t.clientHeight,cut:h.scrollWidth-h.clientWidth,bcut:b.scrollWidth-b.clientWidth,wide:Math.max(a.scrollWidth,document.body.scrollWidth)-innerWidth,mcut:$('#meta').scrollWidth-$('#meta').clientWidth,tc:$('#tiers').getBoundingClientRect().right-innerWidth,bw:$('#bar').scrollWidth-$('#bar').clientWidth}}'''
def hit(a,b):return a and b and min(a[2],b[2])-max(a[0],b[0])>.5 and min(a[3],b[3])-max(a[1],b[1])>.5
def partA(pw,sizes=SIZES,langs=LANGS,tag='A 구조'):
    n=0;labs=0
    for w,h in sizes:
        b,p=start(pw,w,h);p.evaluate('LITERARY.engine.stop()')
        for bk,d in BOOKS.items():
            p.evaluate('b=>LITERARY.read(b,{instant:true})',bk)
            for l in langs:
                p.evaluate('l=>LITERARY.lang(l)',l);seat=None
                for i in range(len(d['scenes'])):
                    p.evaluate('i=>{LITERARY.open(i,{instant:true});LITERARY.engine.step(.05);LITERARY.engine.step(1)}',i);p.wait_for_timeout(20);o=p.evaluate(LOOK);n+=1;at=f'{w}×{h} {bk} {l} {i+1}장면'
                    if o['over']>1:ng(at,'글 넘침',o['over'],'px')
                    for k,name in(('cut','제목 잘림'),('bcut','책 이름 잘림'),('wide','가로 넘침'),('mcut','장·날짜 잘림'),('tc','범례 넘침'),('bw','조작 막대 넘침')):
                        if o[k]>1:ng(at,name,round(o[k]),'px')
                    B=o['box'];K=list(B)
                    for x in range(len(K)):
                        for y in range(x+1,len(K)):
                            if hit(B[K[x]],B[K[y]]):ng(at,'겹침',K[x],K[y])
                    for r in o['lab']:
                        labs+=1
                        for k in K:
                            if hit(r,B[k]):ng(at,'이름표 겹침',k)
                    for x in range(len(o['lab'])):
                        for y in range(x):
                            if hit(o['lab'][x],o['lab'][y]):ng(at,'이름표끼리 겹침')
                    s={k:B[k] for k in('ttl','txt','rail','bar','wm','gear')}
                    if seat and any(abs(a-c)>.5 for k in s for a,c in zip(s[k],seat[k])):ng(at,'장면이 바뀌며 자리가 움직임')
                    seat=s
                    if w!=844 and (not B['note'] or not B['wm'] or not B['gear'] or not B['find']):ng(at,'안내 글·서명·⚙·🔍 가운데 없는 것이 있음')
        b.close()
    note.append(f'{tag}: 화면 {n}개, 이름표 {labs}개')
def partE(pw):
    """태블릿·폴드·노트북·와이드 PC. 글이 가장 긴 영어와 한국어로 본다"""
    partA(pw,WIDE,['ko','en'],'E 여러 화면(S38)')
def partB(pw):
    b,p=start(pw,390,844,'?lang=ko');n=0;seen=0
    for bk,d in BOOKS.items():
        p.evaluate('b=>LITERARY.read(b,{instant:true})',bk)
        for i,s in enumerate(d['scenes']):
            op={x for q in d['scenes'][:i+1] for x in[q['place'],*q['also']]};oc={x for q in d['scenes'][:i+1] for x in q['cast']}
            for l in LANGS:
                t=p.evaluate('''([l,i])=>{LITERARY.open(i,{instant:true});LITERARY.lang(l);const r=document.querySelector('#stage');return r.textContent+[...r.querySelectorAll('*')].map(e=>['aria-label','aria-valuetext','title','alt','data-place'].map(a=>e.getAttribute(a)||'').join(' ')).join(' ')+document.title}''',[l,i]);n+=1
                for k,v in[*((k,v) for k,v in d['places'].items() if k not in op),*((k,v) for k,v in d['cast'].items() if k not in oc)]:
                    if v['name'][l] in t:ng(f'스포일러 {bk} {i+1}장면 {l}',v['name'][l])
                for q in d['scenes'][i+1:]:
                    if q['title'][l] in t:ng(f'스포일러 {bk} {i+1}장면 {l} 제목',q['title'][l])
            st=p.evaluate('LITERARY.engine.state()')
            if set(st['places'])!=op:ng(f'{bk} {i+1}장면 핀',set(st['places'])^op)
            if st['routes']!=sum(len(q['path']) for q in d['scenes'][:i+1]):ng(f'{bk} {i+1}장면 길 수')
            for k,v in d['places'].items():
                m=p.evaluate('([a,b])=>LITERARY.engine.open(a,b)',[v['lon'],v['lat']])
                if k in op and m<.6:ng(f'{bk} {i+1}장면: 연 곳이 덮여 있음 {k} {m:.2f}')
                if k not in op and m<.05:seen+=1
    # 한 장면 안에서도 길 끝의 핀은 나중에 나온다
    o=p.evaluate('''async()=>{const E=LITERARY.engine;E.stop();await LITERARY.read('odyssey',{instant:true});LITERARY.open(4,{instant:true});LITERARY.open(5);const r=[];for(let i=0;i<80;i++){E.step(.1);document.querySelectorAll('.la-l.on').forEach(e=>{if(!r.some(x=>x[0]===e.dataset.place))r.push([e.dataset.place,i/10])})}E.start();return r}''')
    late=[x for x in o if x[0] in('malea','lotus')];note.append('B 차례로 열림(오디세이아 6장면): '+', '.join(f'{a} {t}초' for a,t in late))
    if [x[0] for x in late]!=['malea','lotus']:ng('여는 차례',late)
    b.close()
    b,p=start(pw,390,844,'?book=eighty-days&scene=9&lang=ko');s=p.evaluate('LITERARY.state')
    if s['at']!=0 or s['ask']!=9:ng('건너뛴 주소가 묻지 않고 열림',s)
    p.click('#txt [data-do=one]');
    if p.evaluate('LITERARY.state.at')!=1:ng('다음 장면만 열기')
    p.evaluate("()=>{const e=document.querySelector('#sl');e.value=7;e.dispatchEvent(new Event('input'))}");s=p.evaluate('LITERARY.state')
    if s['at']!=1 or s['ask']!=7:ng('슬라이더 건너뛰기',s)
    p.click('#txt [data-do=all]');
    if p.evaluate('LITERARY.state.at')!=6:ng('모두 열기')
    p.reload();p.wait_for_selector('html.ready');
    if p.evaluate('LITERARY.state.max')!=6:ng('읽은 곳을 기억하지 않음')
    b.close();note.append(f'B 스포일러: {n}회, 아직 열지 않은 장소가 짙은 안개 속에 있음 {seen}회')
def partC(pw):
    b,p=start(pw,390,844,'?lang=ko')
    for bk in BOOKS:
        p.evaluate('b=>LITERARY.read(b,{instant:true}).then(()=>LITERARY.open(5,{instant:true}))',bk);p.wait_for_timeout(600);p.evaluate("LITERARY.engine.stop()")
        p.add_style_tag(content='#dim{transition:none!important}');p.evaluate("LITERARY.night(true)")
        r=p.evaluate('''()=>{const E=LITERARY.engine,g=document.querySelector('#gl'),c=document.createElement('canvas');c.width=39;c.height=84;const x=c.getContext('2d',{willReadFrequently:true});let L=null,mm=0,bm=0,pan=0,turn=0,dist=0,pc=null,min=9,max=0;
          LITERARY.S.onward=true;for(let i=0;i<30*240;i++){const draw=i%16<2;E.step(1/30,!draw);const s=E.state().cam;if(pc){const dx=((s.lon-pc.lon+540)%360-180)*Math.cos(s.lat*Math.PI/180);pan=Math.max(pan,Math.hypot(dx,s.lat-pc.lat)/s.dist*30);turn=Math.max(turn,Math.abs(s.head-pc.head)*30*57.3);dist=Math.max(dist,Math.abs(Math.log(s.dist/pc.dist))*30)}pc=s;
            if(draw){x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--sky2');x.fillRect(0,0,39,84);x.imageSmoothingQuality='high';x.drawImage(g,0,0,39,84);const d=x.getImageData(0,0,39,84).data,m=[];let t=0;for(let k=0;k<d.length;k+=4){const v=(.2126*d[k]+.7152*d[k+1]+.0722*d[k+2])/255;m.push(v);t+=v}t/=m.length;min=Math.min(min,t);max=Math.max(max,t);if(L&&L.i===i-1){mm=Math.max(mm,Math.abs(t-L.t));for(let k=0;k<m.length;k++)bm=Math.max(bm,Math.abs(m[k]-L.m[k]))}L={i,t,m}}}
          return{mm,bm,pan,turn,dist,min,max,scene:LITERARY.state.at}}''')
        k=.30
        note.append(f'C {bk} 밤 4분(장면 6→{r["scene"]+1}): 0.033초 사이 밝기 변화 전체 {r["mm"]*k*100:.2f} %, 가장 큰 칸 {r["bm"]*k*100:.1f} % · 이동 최대 초당 거리의 {r["pan"]*100:.1f} % · 회전 최대 초당 {r["turn"]:.2f}° · 거리 변화 초당 {r["dist"]*100:.1f} %')
        if r['mm']*k>.01 or r['bm']*k>.08:ng(bk,'밤 섬광',r)
        if r['pan']>.03 or r['turn']>1.2 or r['dist']>.03:ng(bk,'밤 카메라가 빠름',r)
        p.evaluate("LITERARY.night(false);LITERARY.S.onward=false")
    # 밝기: 같은 그림을 막이 없을 때와 있을 때
    p.evaluate("LITERARY.night(true)");p.evaluate("()=>{for(let i=0;i<60;i++)LITERARY.engine.step(.1)}");p.add_style_tag(content='#panel,header.top,.usn-gear,.usn-wm{visibility:hidden!important}')
    def mean():return np.asarray(Image.open(io.BytesIO(p.screenshot())).convert('RGB'),float).mean()
    got=[]
    p.evaluate("document.querySelector('#dim').style.opacity=0");day=mean()
    for v in(25,30,40):
        p.evaluate("v=>{const e=document.querySelector('[data-r=bright]');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",v);q=mean()/day*100;got.append(f'{v}→{q:.1f}')
        if not v-1.5<q<v+1.5:ng('밤 밝기',v,q)
    note.append('C 밝기(설정→잰 값, %): '+', '.join(got));b.close()
def partD(pw):
    b,p=start(pw,390,844,'?lang=ko');u=p.url
    if p.evaluate('LITERARY.state.heard'):ng('누르기 전에 소리가 켜짐')
    p.click('#bPlay');p.wait_for_timeout(1500);g=[];
    if not p.evaluate('LITERARY.state.heard'):ng('▶ 한 번에 소리가 나지 않음')
    for _ in range(50):g.append(p.evaluate('LITERARY.gain()'));p.wait_for_timeout(100)
    if g[-1]<.5:ng('소리 크기',g[-1])
    p.click('#bNight');
    for _ in range(60):g.append(p.evaluate('LITERARY.gain()'));p.wait_for_timeout(100)
    note.append(f'D 소리: ▶ 1회 뒤 {g[0]:.2f}→{g[49]:.2f}, 밤 전환 뒤 {g[-1]:.2f}, 0.1초 사이 가장 큰 변화 {max(abs(np.diff(g))):.3f}');
    if max(abs(np.diff(g)))>.08:ng('소리가 갑자기 변함')
    p.click('#bNight');p.click('#book');p.wait_for_timeout(200);
    if p.evaluate("document.querySelector('#shelf').hidden"):ng('책 고르기가 열리지 않음')
    u=p.url;p.go_back();p.wait_for_timeout(500)
    if not p.evaluate("document.querySelector('#shelf').hidden") or p.url!=u:ng('뒤로 가기가 창만 닫지 않음',p.url)
    p.click('.usn-gear-b');p.wait_for_timeout(700)
    for l in LANGS:
        p.evaluate('l=>LITERARY.lang(l)',l);o=p.evaluate("()=>{const e=document.querySelector('.la-set'),r=document.querySelector('.usn-gear-p').getBoundingClientRect();return[e.scrollWidth-e.clientWidth,r.left,r.bottom-innerHeight]}")
        if o[0]>1 or o[1]<0 or o[2]>0:ng('⚙ 판',l,o)
        if SHOT and l in('ko','en'):p.screenshot(path=f'{SHOT}/gear-{l}.png')
    b.close()
    b,p=start(pw,1440,900,'?clean=1&book=sanguo&scene=6&lang=ko');v=p.evaluate("[...document.querySelectorAll('header.top,#panel,.usn-gear,.usn-scene-note,#shelf')].filter(e=>e.getClientRects().length).length")
    if v or p.evaluate('LITERARY.state.at')!=5 or not p.evaluate("!!document.querySelector('.usn-wm canvas')"):ng('촬영 화면',v)
    b.close()
    b,p=start(pw,390,844,'?lang=ko',reduced_motion='reduce');p.evaluate('LITERARY.open(1)');p.wait_for_timeout(700);a=p.evaluate('LITERARY.engine.state().cam');p.wait_for_timeout(900);c=p.evaluate('LITERARY.engine.state().cam')
    if a!=c:ng('동작 줄이기에서 카메라가 움직임')
    b.close()
def partF(pw):
    """장소를 눌러 근거 글을 연 상태. 글이 넘치지 않고, 이름 줄이 한 줄이고, 닫기 × 의 누르는 자리가 44px 이다"""
    n=0;JS="""x=>{const c=()=>document.querySelector('#chips [data-place="'+x+'"]');if(!c())return null;c().click();const t=document.querySelector('#txt'),l=t.querySelector('.lab'),k=t.querySelector('.back'),r=k.getBoundingClientRect();
const at=(a,b)=>document.elementFromPoint(a,b)===k,o=[t.scrollHeight-t.clientHeight,t.scrollWidth-t.clientWidth,l.getBoundingClientRect().height/parseFloat(getComputedStyle(t).lineHeight),t.innerText,r.width>=44&&r.height>=44&&at(r.left+2,r.top+2)&&at(r.right-2,r.bottom-2)];k.click();o.push(!document.querySelector('#txt .back'));return o}"""
    for w,h in SIZES+WIDE:
        b,p=start(pw,w,h);p.evaluate('LITERARY.engine.stop()')
        for bk,d in BOOKS.items():
            p.evaluate('b=>LITERARY.read(b,{instant:true})',bk)
            for l in LANGS if (w,h) in SIZES else ['ko','en']:
                p.evaluate('l=>LITERARY.lang(l)',l);seen=set()
                for i,s in enumerate(d['scenes']):
                    for x in [s['place'],*s['also']]:
                        if x in seen:continue
                        seen.add(x);n+=1;p.evaluate('i=>LITERARY.open(i,{instant:true})',i);r=p.evaluate(JS,x);at=f'{w}×{h} {l} {bk} {x}'
                        if not r or d['places'][x]['basis'][l] not in r[3]:ng(at,'근거 글이 뜨지 않음');continue
                        if r[0]>1 or r[1]>1:ng(at,'근거 글 넘침',r[0],r[1],'px')
                        if r[2]>1.6:ng(at,'이름 줄이 두 줄')
                        if not r[4]:ng(at,'닫기 × 의 누르는 자리가 44px 이 아님')
                        if not r[5]:ng(at,'× 를 눌러도 근거 글이 닫히지 않음')
        b.close()
    note.append(f'F 근거 글: {n}개')
if __name__=='__main__':
    only=[x for x in sys.argv[1:] if x in 'ABCDEF'] or list('ABCDEF')
    with sync_playwright() as pw:
        for k in only:globals()['part'+k](pw);print(k,'끝 · 위반',len(bad),flush=True)
    for x in note:print('·',x)
    u=list(dict.fromkeys(bad))
    for x in u[:400]:print('🔴',x)
    print(f'위반 {len(u)}건');sys.exit(bool(u))
