# 실크로드 3D 재질 그림 굽기. 쓰는 법: python3 make_textures.py  → 한 단계 위 폴더에 mat-c.webp · mat-n.webp(1024px × 10층) · sand-nr-2048.webp
# 이어 붙는(타일) PBR 재질. 색 = 중립에 가까운 알베도, 노멀 = RG, 러프니스 = B
import numpy as np, os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
from PIL import Image
from scipy import ndimage as nd
rng=np.random.default_rng(7)
def fbm(N,beta=1.8,lo=1,hi=None,seed=0,ani=(1,1)):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(N)*N; fx,fy=np.meshgrid(f*ani[0],f*ani[1]); k=np.hypot(fx,fy); k[0,0]=1
    a=k**(-beta); a[k<lo]=0
    if hi: a*=np.exp(-(k/hi)**4)
    z=np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*a).real; z-=z.mean(); return z/z.std()
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cells(N,n,seed,jit=.9):
    r=np.random.default_rng(seed); g=np.stack(np.meshgrid(np.arange(n),np.arange(n)),-1).reshape(-1,2)+.5+(r.random((n*n,2))-.5)*jit
    from scipy.spatial import cKDTree
    P=np.concatenate([g+np.array([a,b])*n for a in(-1,0,1) for b in(-1,0,1)]); ids=np.tile(np.arange(n*n),9)
    y,x=np.mgrid[0:N,0:N]; q=np.stack([(x+.5)/N*n,(y+.5)/N*n],-1).reshape(-1,2); d,i=cKDTree(P).query(q,k=2)
    return (d[:,0].reshape(N,N),(d[:,1]-d[:,0]).reshape(N,N),ids[i[:,0]].reshape(N,N))
def nrm(h,s): # h: 높이, s: 세기(픽셀)
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; l=np.sqrt(gx*gx+gy*gy+1); return -gx/l,-gy/l
def pack(h,s,rough):
    x,y=nrm(h,s); return np.stack([x*.5+.5,y*.5+.5,np.clip(rough,0,1)],-1)
def rgb(v,tint=(1,1,1),var=None):
    c=np.stack([v*t for t in tint],-1); return c if var is None else c+var
N=1024
yy,xx=np.mgrid[0:N,0:N]/N
C=[];R=[]
def put(c,n): C.append(np.clip(c,0,1)); R.append(np.clip(n,0,1))
gr=[fbm(N,1.0,8,None,s) for s in range(6)]; big=[fbm(N,1.9,2,None,20+s) for s in range(6)]
def courses(nx,ny,jx,jy,seed,off=.5,wob=.0):
    X=xx+wob*fbm(N,2,2,12,seed+5)/N; Y=yy+wob*fbm(N,2,2,12,seed+6)/N
    r=np.floor(Y*ny)%ny; fy=(Y*ny)%1; u=X*nx+(r%2)*off; i=np.floor(u)%nx; fx=u%1
    ex=np.minimum(fx,1-fx)/nx; ey=np.minimum(fy,1-fy)/ny; e=np.minimum(ex/jx,ey/jy); rr=np.random.default_rng(seed).random((64,64)); return e,rr[(r.astype(int))%64,(i.astype(int))%64],fx,fy,r,i
# 0 다듬은 돌
e,id_,*_=courses(4,8,.006,.006,1,wob=1.2); m=ss(.25,1.1,e)
h=m*(1+.05*id_)+.05*big[0]*m+.018*gr[0]
put(rgb((.62+.17*(id_-.5)+.012*big[1]+.030*gr[1])*(.55+.45*m),(1.02,1,.95)), pack(h,5,.62+.12*(1-m)+.05*gr[2]))
# 1 벽돌
e,id_,fx,fy,r,i=courses(8,24,.0032,.0042,2,wob=.8); m=ss(.3,1.2,e)
h=m*(1+.10*id_)+.05*big[1]*m+.03*gr[3]
put(rgb((.60+.20*(id_-.5)+.010*big[2]+.040*gr[4])*m+.52*(1-m),(1.03,1,.94)), pack(h,4.5,.80+.05*gr[1]))
# 2 회벽·다진 흙(판축)
lay=np.sin(yy*2*np.pi*9+.5*big[2])*.5+.5; crk=ss(.0,.05,cells(N,7,5)[1]+.02*gr[0]); h=.25*big[3]*.3+.05*gr[1]+.10*lay+.10*crk
put(rgb(.70+.016*big[3]+.028*gr[2]-.05*(1-crk)+.03*(lay-.5),(1.02,1,.96)), pack(h,4,.86+.04*gr[0]))
# 3 기와: 가로 8골, 세로 8장. 둥근 수키와와 우묵한 암키와
u=(xx*8)%1; v=(yy*8)%1; col=np.floor(xx*8); row=np.floor(yy*8); q=np.random.default_rng(3).random((8,8,2)); t1=q[row.astype(int),col.astype(int),0]
cx=np.abs(u-.5); cov=np.sqrt(np.clip(1-(cx/.27)**2,0,1)); pan=.30*((cx-.27)/.23)**2*0; isc=(cx<.27)
h=np.where(isc,.42+cov*.75,.10+.25*(1-np.clip((cx-.27)/.23,0,1))**2)+ (1-v)*.22; lip=ss(.0,.05,v); gap=ss(0,.03,np.abs(cx-.27))
put(rgb((.60+.20*(t1-.5)+.014*big[4]+.03*gr[0])*(.42+.58*lip)*(.45+.55*gap)*(np.where(isc,1.0,.66)),(1,1,1)), pack(h*7+.12*gr[3],1.6,.46+.10*t1+.05*gr[1]))
# 4 나무: 세로결
g=fbm(N,1.2,3,None,41,(.06,1)); g2=fbm(N,.8,16,None,42,(.03,1)); pl=np.minimum((xx*6)%1,1-(xx*6)%1); pj=ss(.012,.045,pl); pid=np.random.default_rng(8).random(6)[(xx*6).astype(int)]
put(rgb((.66+.09*g+.05*g2+.14*(pid-.5))*(.40+.60*pj),(1.02,1,.97)), pack(.35*g+.25*g2+2.2*pj,1.9,.55+.06*g))
# 5 청금석 타일(기리흐): 십각별 격자. 값만 만들고 색은 셋: 짙은 청·하늘·흰·금
def star(px,py,n,rot=0,r=.5,k=.42):
    a=np.arctan2(py,px)+rot; d=np.hypot(px,py); s=np.pi/n; aa=np.abs(((a+s)%(2*s))-s); 
    x=d*np.cos(aa); yv=d*np.sin(aa); b=np.radians(180/n*1.5+18); return (x-r*k)*np.cos(b)+yv*np.sin(b)
base=np.zeros((N,N,3)); lapis=np.array([.075,.17,.50]); turq=np.array([.10,.52,.62]); wht=np.array([.86,.86,.80]); gold=np.array([.80,.60,.24]); navy=np.array([.045,.085,.26])
g4=4; px=((xx*g4)%1)-.5; py=((yy*g4)%1)-.5; qx=((xx*g4+.5)%1)-.5; qy=((yy*g4+.5)%1)-.5
s1=star(px,py,8,0,.5,.72); s1b=star(px,py,8,0,.5,.40); s2=star(qx,qy,8,np.pi/8,.5,.46); s3=star(qx,qy,8,0,.5,.20)
w=.017; col=np.where((s2<0)[...,None],turq,lapis); col=np.where((s1<0)[...,None],navy,col); col=np.where((s1b<0)[...,None],turq*.9,col); col=np.where((np.hypot(px,py)<.10)[...,None],gold,col); col=np.where((s3<0)[...,None],gold,col)
ln=np.minimum.reduce([np.abs(s1),np.abs(s1b),np.abs(s2)]); L=1-ss(w*.7,w*1.3,ln); 
for a in (0,45,90,135):
    t=np.radians(a); dd=np.abs(((px*np.cos(t)+py*np.sin(t))*2.0+.5)%1-.5)/2.0; L=np.maximum(L,(1-ss(w*.5,w*1.0,dd))*(s1>0)*(s2>0))
col=col*(1-L[...,None])+wht*L[...,None]
sq=np.minimum(np.minimum((xx*32)%1,1-(xx*32)%1),np.minimum((yy*32)%1,1-(yy*32)%1)); gt=ss(.03,.10,sq); tid=np.random.default_rng(11).random((32,32))[(yy*32).astype(int),(xx*32).astype(int)]
put(col*(.84+.30*tid)[...,None]*(.72+.28*gt)[...,None]*(1+.05*big[5])[...,None], pack(.9*gt+.35*(tid*xx*0+tid)+.12*L+.05*big[0],2.6,.17+.20*(1-gt)+.10*tid))
# 6 납판 지붕: 세로 이음
u=(xx*8)%1; se=np.exp(-((u-.5)/.035)**2); v=(yy*3+np.floor(xx*8)*.37)%1; hs=np.exp(-((v-.5)/.012)**2); st=fbm(N,1.5,2,None,61,(.12,1)); q=np.random.default_rng(6).random(8)[(xx*8).astype(int)]
put(rgb(.60+.035*st+.012*big[1]+.10*(q-.5)-.22*se*0-.12*hs+.10*se,(.97,1,1.04)), pack(3.6*se+1.0*hs+.30*big[2]+.05*gr[2],1.8,.42+.08*st+.05*gr[1]))
# 7 비단·모직: 마름모 연주문
a=6; X=(xx*a)%1-.5; Y=(yy*a)%1-.5; ro=np.hypot(X,Y); ring=(1-ss(.02,.035,np.abs(ro-.33))); be=np.cos(np.arctan2(Y,X)*14)*.5+.5; fl=ss(.02,-.02,ro-.17*(1+.35*np.cos(np.arctan2(Y,X)*8))); X2=(xx*a+.5)%1-.5; Y2=(yy*a+.5)%1-.5; di=ss(.02,-.02,np.abs(X2)+np.abs(Y2)-.15)
pt=np.clip(ring*(.35+.65*be)+fl+di,0,1); wv=(np.sin(xx*2*np.pi*170)*np.sin(yy*2*np.pi*170)); wr=fbm(N,2.2,2,40,71)
put(rgb(.50+.42*pt+.05*wv+.03*big[3],(1,.97,.90)), pack(.9*wr+.30*wv+.5*pt,1.5,.52-.20*pt+.06*wv))
# 8 낙타 털
f1=fbm(N,.9,10,None,81,(1,.16)); f2=fbm(N,1.5,4,60,82,(1,.35))
put(rgb(.64+.075*f1+.085*f2,(1.03,1,.94)), pack(.75*f1+.9*f2,1.7,.82+.04*f1))
# 9 사암 절벽: 가로 지층 + 침식
st=fbm(N,1.4,2,None,91,(1,.18)); d,ed,_=cells(N,9,92); pk=np.clip(fbm(N,1.1,12,None,93),0,3); 
h=.9*st+.6*big[4]+.35*gr[5]-.7*np.clip(pk-1.2,0,2)+.35*ss(0,.12,ed)
put(rgb(.62+.075*st+.05*big[5]+.03*gr[3]-.14*np.clip(pk-1.2,0,1),(1.03,1,.93)), pack(h,2.4,.88+.03*gr[2]))
cs=np.concatenate(C); ns=np.concatenate(R); print(cs.shape)
Image.fromarray((cs**.98*255).astype(np.uint8)).save(OUT+'/mat-c.webp',quality=60,method=6); Image.fromarray((ns*255).astype(np.uint8)).save(OUT+'/mat-n.webp',quality=40,method=6)
# 모래 2048: 잔물결(바람결) + 알갱이. RG 노멀, B 러프니스
M=2048; y,x=np.mgrid[0:M,0:M]/M; w1=fbm(M,2.0,1,9,101); w2=fbm(M,2.0,2,22,102)
ph=x*2*np.pi*46+w1*2.6+w2*1.05; saw=np.sin(ph)+.42*np.sin(2*ph+.9)+.14*np.sin(3*ph+1.7); am=np.clip(.72+.34*fbm(M,1.9,2,14,103),.12,1.5)
fork=np.sin(x*2*np.pi*93+w1*5+w2*2.4)*.16*np.clip(fbm(M,1.8,3,20,104),0,2); gn=fbm(M,.6,60,700,105); mid=fbm(M,1.5,5,None,106)
h=saw*am+fork+.35*mid; h=h*2.6+.20*gn
Image.fromarray((np.clip(pack(h,.42,.80+.05*mid-.10*np.clip(gn-1.9,0,1.5)),0,1)*255).astype(np.uint8)).save(OUT+'/sand-nr-2048.webp',quality=50,method=6)
# 잡음 512: R·G 저주파 기울기, B 구름, A 가는 결
