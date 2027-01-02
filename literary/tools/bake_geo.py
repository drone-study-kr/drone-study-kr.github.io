#!/usr/bin/env python3
"""문학 지도의 땅 그림(literary/data/geo/*.webp)을 굽는다.

R = 높이(NASA 지형, 제곱근으로 낮은 산도 보이게)   G = 해안까지의 거리(128 = 물가, 1화소 = 6단계, 땅이 +)   B = 음영(Natural Earth, 128 = 평지)
준비: npm i world-atlas topojson-client three-globe  /  pip download basemap-data --no-deps 뒤 bm/ 에 풀기(GSHHS 호수)
쓰기: python3 literary/tools/bake_geo.py <준비한 폴더> <나갈 폴더> [odyssey eighty-days sanguo treasure-island monte-cristo]
"""
import sys,json,os,subprocess,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter,map_coordinates as mc
Image.MAX_IMAGE_PIXELS=None
GEO=os.path.abspath(sys.argv[1]); R=os.environ.get('USAN_REPO') or os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
BOOKS={
 'odyssey':dict(box=[-10,29,38,47.5],w=2048,relief='crusades.e8b11a04.webp',rbox=[-14,8,84,54],rivers=0),
 'eighty-days':dict(box=[-180,-90,180,90],w=4096,relief='world.37baa358.webp',rbox=[-180,-60,180,84],rivers=0),
 'sanguo':dict(box=[109.5,28.2,118.5,33.4],w=2048,relief='korea.aadd4894.webp',rbox=[108,24,150,54],rivers=1),
 # 모비 딕과 해저 2만 리는 eighty-days.webp(지구 전체)를 함께 쓴다
 'treasure-island':dict(box=[-90,14,4,58],w=3072,relief='world.37baa358.webp',rbox=[-180,-60,180,84],rivers=0),
 'monte-cristo':dict(box=[-2,40,15.5,50.5],w=3072,relief='crusades.e8b11a04.webp',rbox=[-14,8,84,54],rivers=0,islets=[[10.31,42.333,.020]],lines=(('SEINE',.011),('TIBER',.009),('RHONE',.015))),
}
# 지금의 물길을 도시 좌표로 이은 단순화한 선. 3세기의 물길과 호수는 이와 달랐다
YANGTZE=[[109.5,31.02],[110.35,31.03],[110.9,30.83],[111.28,30.70],[111.5,30.3],[111.9,30.32],[112.22,30.28],[112.42,30.0],[112.4,29.74],[112.72,29.72],[112.9,29.78],[113.02,29.55],[113.14,29.43],[113.32,29.66],[113.46,29.8],[113.6,29.89],[113.88,29.99],[113.85,30.16],[114.05,30.22],[114.13,30.34],[114.29,30.55],[114.52,30.66],[114.72,30.53],[114.88,30.42],[115.08,30.22],[115.33,30.0],[115.55,29.84],[115.98,29.74],[116.21,29.79],[116.55,29.92],[116.95,30.3],[117.3,30.6],[117.75,30.85],[118.2,31.22],[118.45,31.6],[118.6,31.95]]
HAN=[[109.5,32.75],[110.4,32.83],[111.1,32.58],[111.6,32.42],[111.85,32.18],[112.14,32.04],[112.25,31.88],[112.27,31.68],[112.42,31.42],[112.55,31.16],[112.5,30.92],[112.59,30.7],[112.72,30.55],[112.95,30.45],[113.2,30.45],[113.47,30.38],[113.65,30.55],[113.84,30.64],[114.08,30.6],[114.28,30.565]]
# 1:10m 해안선 자료에는 강이 없어 도시 좌표로 이은 단순화한 선. 파리, 로마, 마르세유 장면의 자리를 알아보게 한다
SEINE=[[4.08,48.30],[3.72,48.53],[3.50,48.49],[2.95,48.38],[2.72,48.42],[2.66,48.53],[2.48,48.61],[2.41,48.72],[2.42,48.81],[2.365,48.845],[2.345,48.857],[2.315,48.863],[2.29,48.858],[2.275,48.843],[2.235,48.825],[2.22,48.845],[2.235,48.875],[2.28,48.905],[2.33,48.925],[2.34,48.945],[2.27,48.94],[2.21,48.90],[2.15,48.87],[2.13,48.90],[2.17,48.94],[2.19,48.985],[2.07,48.99],[2.04,48.93],[1.90,48.97],[1.72,48.99],[1.48,49.09],[1.40,49.24],[1.17,49.31],[1.09,49.44],[0.90,49.35],[0.75,49.48],[0.52,49.48],[0.25,49.43],[0.05,49.44]]
TIBER=[[12.13,42.72],[12.28,42.58],[12.42,42.40],[12.53,42.25],[12.60,42.10],[12.50,41.97],[12.47,41.935],[12.465,41.905],[12.475,41.888],[12.46,41.85],[12.36,41.78],[12.22,41.74]]
RHONE=[[6.15,46.20],[5.75,45.95],[5.60,45.70],[5.10,45.80],[4.83,45.74],[4.87,45.52],[4.80,45.25],[4.88,44.93],[4.75,44.55],[4.70,44.25],[4.80,43.95],[4.62,43.68],[4.75,43.50],[4.86,43.33]]
def land():
    js="const t=require('topojson-client'),w=require('world-atlas/land-10m.json');const o=[];for(const g of t.feature(w,w.objects.land).features){const m=g.geometry.type==='Polygon'?[g.geometry.coordinates]:g.geometry.coordinates;for(const p of m)o.push(p)}console.log(JSON.stringify(o))"
    return json.loads(subprocess.check_output(['node','-e',js],cwd=GEO,text=True))
def unwrap(r):
    """날짜변경선을 넘는 해안선을 이어 붙인다. 남극처럼 한 바퀴 도는 것은 극점으로 닫는다"""
    a=np.array(r,float);j=np.diff(a[:,0]);a[1:,0]+=np.cumsum(np.where(j>180,-360,np.where(j<-180,360,0)))
    if abs(a[-1,0]-a[0,0])>180:a=np.vstack([a,[a[-1,0],-90],[a[0,0],-90]])
    return a
def lakes():
    P=GEO+'/bm/mpl_toolkits/basemap_data/';d=open(P+'gshhs_i.dat','rb').read()
    for l in open(P+'gshhsmeta_i.dat'):
        v=l.split()
        if len(v)>=7 and v[0]=='2':
            n,o=int(v[2]),int(v[5]);yield np.frombuffer(d[o:o+n*8],'<f4').reshape(-1,2)
def smooth(p,k=14):
    p=np.array(p,float);q=np.vstack([p[0],p,p[-1]]);o=[]
    for i in range(1,len(q)-2):
        a,b,c,e=q[i-1:i+3]
        for t in np.linspace(0,1,k,endpoint=False):o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-e)*t*t+(-a+3*b-3*c+e)*t**3))
    return np.array(o+[p[-1]])
def bake(name,out):
    B=BOOKS[name];x0,y0,x1,y1=B['box'];W=B['w'];H=round(W*(y1-y0)/(x1-x0));S=3 if W<4000 else 2
    px=lambda p:[((a[0]-x0)/(x1-x0)*W*S,(y1-a[1])/(y1-y0)*H*S) for a in p]
    im=Image.new('L',(W*S,H*S),0);d=ImageDraw.Draw(im)
    for poly in land():
        for i,ring in enumerate(poly):
            a=unwrap(ring)
            for k in (-360,0,360):
                b=a+[k,0]
                if b[:,0].max()>x0 and b[:,0].min()<x1 and b[:,1].max()>y0 and b[:,1].min()<y1:d.polygon(px(b),fill=0 if i else 255)
    if B['rivers']:
        for L in lakes():
            if L[:,0].max()>x0 and L[:,0].min()<x1 and L[:,1].max()>y0 and L[:,1].min()<y1 and np.ptp(L[:,0])>.12 and L[:,1].max()<31.4:   # 북쪽의 것은 현대의 저수지다
                d.polygon(px(L),fill=0)
        for r,wd in((YANGTZE,.030),(HAN,.017)):
            q=px(smooth(r));w=wd/(x1-x0)*W*S
            d.line(q,fill=0,width=int(w),joint='curve')
            for a in q:d.ellipse([a[0]-w/2,a[1]-w/2,a[0]+w/2,a[1]+w/2],fill=0)
    for r,wd in B.get('lines',()):
        d.line(px(smooth(globals()[r])),fill=0,width=max(1,int(wd/(x1-x0)*W*S)),joint='curve')
    for x,y,r in B.get('islets',()):   # 1:10m 자료에 없는 작은 섬(몬테크리스토섬, 지름 약 4km)
        a=np.linspace(0,2*np.pi,24);d.polygon(px(np.c_[x+r*np.cos(a)/np.cos(np.radians(y)),y+r*np.sin(a)]),fill=255)
    m=np.array(im)>127
    sd=((edt(m)-edt(~m))/S)[S//2::S,S//2::S][:H,:W]
    lon=x0+(np.arange(W)+.5)/W*(x1-x0);lat=y1-(np.arange(H)+.5)/H*(y1-y0)
    T=np.array(Image.open(GEO+'/node_modules/three-globe/example/img/earth-topology.png').convert('L'),float)
    gx,gy=np.meshgrid((lon+180)/360*T.shape[1]-.5,(90-lat)/180*T.shape[0]-.5)
    h=gaussian_filter(np.clip(mc(T,[gy,gx],order=3,mode='nearest'),0,255),1.5 if W>4000 else 5)
    h=np.sqrt(h/255)*255*np.clip(sd/8,0,1)
    r=np.array(Image.open(R+'/assets/3d-lite/relief/'+B['relief']).convert('L'),float);a0,b0,a1,b1=B['rbox']
    gx,gy=np.meshgrid((lon-a0)/(a1-a0)*r.shape[1]-.5,(b1-lat)/(b1-b0)*r.shape[0]-.5)
    s=mc(r,[gy,gx],order=3,mode='constant',cval=128)
    s=np.where(sd>0,s,128)
    o=np.dstack([h,128+sd*6,s]).clip(0,255).round()
    o[...,0]=np.round(o[...,0]/2)*2;o[...,2]=np.round(o[...,2]/4)*4      # 용량을 줄인다
    f=f'{out}/{name}.webp';Image.fromarray(o.clip(0,255).astype('uint8')).save(f,lossless=True,quality=100,method=6)
    print(name,(W,H),os.path.getsize(f),'bytes · land',round(float((sd>0).mean()),3))
for n in sys.argv[3:] or BOOKS:bake(n,sys.argv[2])
