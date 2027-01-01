# 몽골 제국 편 PBR 재질판 굽기 → ../tex/pbr-a.webp(색) · ../tex/pbr-n.webp(R,G 법선 · B 거칠기) 각각 2048×2048
# 512px 칸 16개를 4×4로 모은 판이다. 칸마다 이음매 없이 되풀이된다. 그림은 모두 이 스크립트가 계산해 만든다(외부 사진 0장)
# 쓰는 법: python3 make_textures.py
# 0 말 털 · 1 말총 · 2 가죽 · 3 찰갑 · 4 펠트 · 5 비단 · 6 쇠 · 7 나무 · 8 살갗 · 9 모피 · 10 구운 벽돌 · 11 다듬은 돌 · 12 기와 · 13 청금석빛 유약 타일 · 14 흰 회벽 · 15 다진 흙
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates
N=1024; OUT=512; r=np.random.default_rng(1206)
Y,X=np.meshgrid(np.arange(N)/N,np.arange(N)/N,indexing='ij'); TAU=2*np.pi
def nz(sx,sy=None,seed=None):                       # 이음매 없는 부드러운 잡음, 평균 0 · 표준편차 1
    a=G(np.random.default_rng(seed or r.integers(1<<30)).standard_normal((N,N)),(sy or sx,sx),mode='wrap'); return (a-a.mean())/a.std()
def fb(s,o=5,g=.55): return sum(nz(max(.6,s/2**i))*g**i for i in range(o))/sum(g**(2*i) for i in range(o))**.5
def warp(a,dx,dy): return map_coordinates(a,[(Y*N+dy*N),(X*N+dx*N)],order=1,mode='grid-wrap')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def rgb(*c): return np.array(c,float)[None,None]
def mix(a,b,t): return a+(b-a)*t[...,None]
def cell(u,v,su,sv,off=.5):                         # 벽돌쌓기: 칸 번호와 칸 안의 자리(-.5~.5)
    j=np.floor(v*sv); uu=u*su+off*(j%2); i=np.floor(uu); return i%su,j%sv,uu-i-.5,v*sv-j-.5
def rnd(i,j,k=0): x=np.sin(i*127.1+j*311.7+k*74.7)*43758.5453; return x-np.floor(x)
T=[]
def add(col,h,ro,k): T.append((np.clip(col,0,1),h,np.clip(ro,.04,1)*np.ones((N,N)),k))
# 0 말 털: 짧고 촘촘한 결(가로로 눕는다)
s=nz(16,1.1)*.55+nz(7,.8)*.45; b=fb(90,3); s=warp(s,0,.010*nz(60)); add(rgb(.60,.60,.60)*(1+.17*s+.06*b)[...,None],s*.6,.62-.05*s,2.0)
# 1 말총: 길고 굵은 가닥
w=warp(nz(1.6,60)*.6+nz(3.4,90)*.7,.016*nz(70),0); add(rgb(.56,.55,.54)*(1+.34*w)[...,None],w*1.5,.50-.08*w,3.2)
# 2 가죽: 잔주름과 닳은 자리
p=fb(7,4); c=np.abs(nz(9)); cr=np.exp(-(c/.10)**2); wr=ss(.4,1.8,fb(110,3)); add(mix(rgb(.56,.55,.53),rgb(.78,.72,.62),wr*.6)*(1+.08*p-.22*cr)[...,None],p*.5-cr*1.4,.52+.10*cr-.16*wr,2.4)
# 3 찰갑: 위로 겹친 미늘과 꿰맨 끈
i,j,u,v=cell(X,Y,10,8,.5); a=rnd(i,j); pl=1-ss(.40,.49,np.maximum(np.abs(u)*1.0,np.abs(v+.02))); rd=ss(.50,.36,np.hypot(np.maximum(np.abs(u)-.18,0),np.maximum(v-.18,0))*1.7+.02); body=pl*rd; bulge=(1-(u*2)**2)*.8+v*1.3
hole=sum(np.exp(-(((u-ux)**2+(v-vy)**2)/.0009)) for ux in(-.2,.2) for vy in(-.30,.20)); lace=ss(.055,.025,np.abs(np.abs(u)-.2))*(np.abs(v+.05)<.27); sc=fb(12,4); rust=ss(.6,1.7,fb(60,4))
c=mix(rgb(.30,.27,.24),rgb(.68,.68,.70)*(.82+.30*a)[...,None],body); c=mix(c,rgb(.56,.36,.22),rust*body*.55); c=mix(c,rgb(.62,.16,.11),lace*.85); add(c*(1+.06*sc-.45*np.clip(hole,0,1)*(1-lace))[...,None],body*(4+3*bulge)+lace*2.2+.2*sc,.78-body*.42+lace*.3+rust*.25,3.6)
# 4 펠트·모직: 엉킨 섬유
f=nz(5,.8)*.5+nz(.8,5)*.5; f=warp(f,.01*nz(14),.01*nz(14)); q=fb(50,4); add(rgb(.62,.61,.59)*(1+.13*f+.08*q)[...,None],f*.7+q*.5,.92,1.9)
# 5 비단: 능직 바탕에 마름모와 꽃무늬
tw=np.sin(TAU*(X*128+Y*128)); du=((X*5)%1-.5); dv=((Y*5)%1-.5); dm=np.abs(du)+np.abs(dv); ro=np.hypot(du,dv); an=np.arctan2(dv,du); fl=ss(.03,-.02,ro-(.15+.055*np.cos(an*6))); rg=ss(.035,.012,np.abs(dm-.42)); pt=np.clip(fl+rg,0,1); q=fb(80,3)
add(mix(rgb(.52,.50,.48),rgb(.96,.82,.52),pt)*(1+.05*tw+.05*q)[...,None],pt*1.4+tw*.25+q*.6,.42-.12*pt,1.8)
# 6 쇠: 두드린 자국과 얼룩
d=np.minimum(nz(15),0); sc=nz(26,.7)*.5+nz(.7,18)*.3; ru=ss(.7,1.9,fb(48,5)); add(mix(rgb(.66,.67,.69)*(1+.05*sc)[...,None],rgb(.45,.28,.17),ru*.7),d*.9+.12*sc+ru*.5,.34+.4*ru-.03*sc,2.2)
# 7 나무: 나이테가 흐르는 결
yy=Y+.012*nz(90,20)+.003*nz(30,5); g=np.sin(TAU*yy*13+1.8*nz(120,26)); fi=nz(60,1.0); kn=np.exp(-(nz(34,20)-2.7)**2*3); ck=ss(1.9,2.7,nz(90,1.6)); add(mix(rgb(.52,.42,.32),rgb(.72,.60,.46),.5+.32*g+.10*fi)*(1+.09*fi-.35*kn-.55*ck)[...,None],g*.5+fi*.45-ck*4,.66+.05*fi,2.6)
# 8 살갗
q=fb(16,4); po=nz(1.6); add(rgb(.66,.61,.58)*(1+.05*q+.03*po)[...,None]+rgb(.05,-.01,-.02)*q[...,None]*.4,po*.35+q*.4,.55+.04*q,1.2)
# 9 모피: 타래진 긴 털
k=nz(12); f=warp(nz(1.3,15),.022*nz(26),.022*nz(26)); add(rgb(.56,.54,.52)*(1+.24*f+.18*k)[...,None],f*1.2+k*1.9,.86,3.0)
# 10 구운 벽돌: 막힌줄눈, 낱장마다 다른 색과 이 빠진 모서리
def brick(su,sv,mo,rough,dep,ca,cb,cm,chip=.05):
    wx,wy=.0022*nz(18),.0022*nz(18); i,j,u,v=cell((X+wx)%1,(Y+wy)%1,su,sv); a,b_=rnd(i,j),rnd(i,j,3); asp=su/sv; ch=np.clip(fb(9,4),-2,2)*chip
    e=np.minimum(.5-np.abs(u),(.5-np.abs(v))*asp*1.0*(sv/su)*(su/sv)); e=np.minimum((.5-np.abs(u))/su,(.5-np.abs(v))/sv)*sv; m=ss(mo,mo+.09,e+ch*.6); g=fb(5,4); st=fb(80,4)
    c=mix(ca*(1+.0*a)[...,None],cb,a)*(1+.12*(b_-.5)+.07*g+.07*st)[...,None]; c=mix(cm*(1+.08*g)[...,None],c,m); return c,m*(dep+1.0*(b_-.5))+.45*g*m+.25*g+ss(0,.3,e)*.8,rough+.06*g,st
c,h,ro,_=brick(8,22,.07,.84,3.4,rgb(.66,.47,.33),rgb(.78,.60,.44),rgb(.60,.54,.46)); add(c,h,ro,3.0)
# 11 다듬은 돌
c,h,ro,st=brick(4,8,.035,.78,2.6,rgb(.60,.57,.51),rgb(.73,.69,.61),rgb(.42,.39,.34),.035); pit=ss(1.4,2.4,nz(2.6)); vn=np.exp(-(nz(60,22)/.05)**2); add(c*(1-.25*pit-.10*vn+.05*fb(140,3))[...,None],h-pit*1.6-vn*.6+fb(14,5)*.8,ro+.05*pit,2.8)
# 12 기와: 암키와 바닥에 수키와 줄, 유약이 군데군데 벗겨진다
u=(X*12)%1-.5; j=np.floor(Y*14); v=(Y*14)%1; tu=np.sqrt(np.clip(1-(u/.30)**2,0,1)); on=(np.abs(u)<.30); lip=ss(.0,.10,v)*(1-.0*v); a=rnd(np.floor(X*12),j,1); h=np.where(on,tu*7+(1-v)*2.6,-.8+(1-v)*2.2+((u*2)**2)*1.4); ed=np.exp(-(v/.045)**2); we=ss(.5,1.7,fb(30,5))
c=rgb(.58,.60,.62)*(.84+.32*a)[...,None]*np.where(on,1,.62)[...,None]*(1-.55*ed)[...,None]; c=mix(c,rgb(.60,.54,.46),we*.45); add(c*(1+.05*fb(6,4))[...,None],h-ed*3.0,.34+.42*we+.1*ed,2.6)
# 13 청금석·터키옥 유약 타일: 팔각별과 십자
def star(u,v):
    a=np.maximum(np.abs(u),np.abs(v)); b_=(np.abs(u)+np.abs(v))/np.sqrt(2); return np.minimum(a,b_)
u=(X*6)%1-.5; v=(Y*6)%1-.5; i=np.floor(X*6); j=np.floor(Y*6); s1=star(u,v); u2=(X*6+.5)%1-.5; v2=(Y*6+.5)%1-.5; s2=star(u2,v2); a=rnd(i,j,2); b_=rnd(np.floor(X*6+.5)%6,np.floor(Y*6+.5)%6,5); gl=fb(40,4); cr=np.exp(-(nz(13)/.030)**2)
A=mix(rgb(.055,.13,.36),rgb(.10,.22,.50),a); B=mix(rgb(.09,.44,.47),rgb(.17,.56,.56),b_); c=np.where((s1<.335)[...,None],A,B); ln=np.exp(-((s1-.335)/.014)**2); in1=np.exp(-((s1-.20)/.012)**2); ros=ss(.02,-.01,np.hypot(u,v)-(.105+.030*np.cos(np.arctan2(v,u)*8))); crx=ss(.012,.0,np.minimum(np.abs(u2),np.abs(v2))-.012)*(s2<.15)
c=mix(c,rgb(.90,.86,.74),np.clip(ln*1.0,0,1)); c=mix(c,rgb(.86,.68,.30),np.clip(in1*.9+ros,0,1)*(s1<.335)); c=mix(c,rgb(.90,.84,.66),crx*(s1>=.335)); add(c*(1+.10*gl-.14*cr)[...,None],-ln*2.6+gl*.7-cr*.5+(s1<.335)*1.0,.16+.10*np.abs(gl)*.6+.30*ln,1.7)
# 14 흰 회벽: 흘러내린 얼룩과 실금
q=fb(70,5); dr=ss(.6,2.0,nz(7,110)); ck=np.exp(-(nz(46,40)/.012)**2)*ss(-.2,.8,nz(90)); tr=fb(8,4); add(mix(rgb(.84,.82,.77),rgb(.60,.55,.46),np.clip(dr*.32+ss(.6,2,q)*.25,0,1))*(1+.035*tr-.35*ck)[...,None],tr*.6+q*.8-ck*2.4,.80,1.8)
# 15 다진 흙(파흐사): 가로 켜, 빗물 골, 짚
la=(Y*9)%1; j=np.floor(Y*9); a=rnd(j,0); jt=np.exp(-(np.minimum(la,1-la)/.035)**2); ru=ss(.4,2.2,nz(9,46)); g=fb(10,5); st=ss(2.1,2.8,nz(9,1.0)); pe=ss(1.6,2.4,nz(3.2)); add(mix(rgb(.64,.51,.36),rgb(.75,.62,.46),a)*(1+.09*g-.22*jt-.16*ru)[...,None]+rgb(.16,.13,.07)*st[...,None],g*1.5-jt*2.6-ru*2.0+pe*1.4,.93,2.8)
A=np.zeros((2048,2048,3),np.uint8); B=A.copy()
for n,(c,h,ro,k) in enumerate(T):
    s=N//OUT; dn=lambda a:a.reshape(OUT,s,OUT,s,*a.shape[2:]).mean((1,3)); gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k*.55; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k*.55; l=1/np.sqrt(1+gx*gx+gy*gy)
    y,x=divmod(n,4); y*=OUT; x*=OUT; A[y:y+OUT,x:x+OUT]=np.round(dn(c)*255); B[y:y+OUT,x:x+OUT]=np.round(np.stack([dn(-gx*l)*.5+.5,dn(gy*l)*.5+.5,dn(ro)],-1)*255)
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tex')
Image.fromarray(A).save(O+'/pbr-a.webp',quality=80,method=6); Image.fromarray(B).save(O+'/pbr-n.webp',quality=70,method=6)
print({f:os.path.getsize(O+'/'+f) for f in os.listdir(O)}); Image.fromarray(np.concatenate([A,B],1)).resize((2000,1000)).save('/tmp/w/tex.png')
