# 시대 공용 키트 · 모양 빚는 도구. 거리장(SDF)·주변광(AO)은 몽골 편의 ../../mongol-fx/tools/forge.py 를,
# 상자·회전체·기와지붕 같은 부재는 같은 폴더 make_monuments.py 의 K 를 그대로 가져다 쓴다(다시 만들지 않는다).
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); MT=os.path.join(HERE,'..','..','mongol-fx','tools'); sys.path.insert(0,MT)
from forge import *
_s=open(os.path.join(MT,'make_monuments.py'),encoding='utf8').read(); exec(compile(_s[:_s.index('E1,E2,E3=')],'make_monuments.py','exec'))
COAT,HAIR,LEATH,LAM,FELT,SILK,IRON,WOOD,SKIN,FUR,BRICK,STONE,ROOF,GLAZE,PLAST,EARTH=range(16)
BRZ=IRON+32      # 녹이 없는 청동·금붙이
TEAM=16            # 재질 번호에 더하면 편 색(팀 색)으로 물든다
# 차례 번호(s). 1~3 은 짓는 단계, 10 부터는 움직임과 갈아 끼우는 부품이다
LEG0,LEG1,LEG2,LEG3,TRUNK,EAR,OAR,FLAG,TAIL=10,11,12,13,14,15,16,17,18
OPT_A,NOT_A,OPT_B,NOT_B,SAIL_A=20,21,22,23,24   # A 가 켜졌을 때 · 꺼졌을 때 · B … · SAIL_A = A 이면서 바람에 부푼다
class E(K):
    def __init__(s,lo): super().__init__(); s.W=[]; s.lo=lo; s.wt=0.
    def add(s,v,n,t,mat,col):
        k0=s.n; super().add(v,n,t,mat,col); m=s.n-k0; w=s.wt(s.P[-1]) if callable(s.wt) else np.full(m,s.wt); s.W.append(np.broadcast_to(w,(m,)).astype(float))
        if callable(s.st): raise SystemExit('st')
        return s
    def put(s,m,mat=None):         # forge 의 메시(dict)를 넣는다
        return s.add(m['v'],m['n'],m['t'],m['m'][0] if mat is None else mat,m['c'])
    def sd(s,f,lo_,hi_,h,tris,mat,col=(1,1,1),hl=None,kl=.16,agg=5):   # 거리장 하나. 지도용이면 삼각형을 kl 배로
        m=mesh(f,lo_,hi_,(hl or h*1.7) if s.lo else h,max(20,int(tris*(kl if s.lo else 1))),0,col,0,agg); return s.add(m['v'],m['n'],m['t'],mat,m['c'])
    def tb(s,pts,r,sg,mat,col): m=tube(pts,r,max(3,sg//2) if s.lo else sg,mat,col); return s.add(m['v'],m['n'],m['t'],mat,col)
    def surf(s,F,nu,nv,mat,col,out=(0,1,0)):   # 곡면 한 장. out 쪽이 바깥
        u,w=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1),indexing='ij'); u=u.ravel();w=w.ravel(); v=F(u,w); e=1e-3
        n=np.cross(F(np.minimum(u+e,1),w)-F(np.maximum(u-e,0),w),F(u,np.minimum(w+e,1))-F(u,np.maximum(w-e,0))); n/=np.maximum(ln(n)[:,None],1e-12); o=out(v) if callable(out) else np.tile(V(out),(len(v),1)); sg=np.sign((n*o).sum(1)); g=1. if sg.sum()>=0 else -1.; n*=np.where(sg==0,g,g)[:,None]
        bad=ln(n)<.5; n[bad]=o[bad]/np.maximum(ln(o[bad])[:,None],1e-9)
        i,j=np.meshgrid(np.arange(nu),np.arange(nv),indexing='ij'); a=(i*(nv+1)+j).ravel(); t=np.concatenate([np.stack([a,a+nv+1,a+1],1),np.stack([a+1,a+nv+1,a+nv+2],1)]); return s.add(v,n,t,mat,col(v,n) if callable(col) else col)
    def strip(s,pts_a,pts_b,mat,col,out):   # 두 선 사이를 낱낱의 평면으로 잇는다
        for a,b,c,d in zip(pts_a[:-1],pts_a[1:],pts_b[1:],pts_b[:-1]): s.quad(a,b,c,d,mat,col,out)
        return s
    def lx(s,pr,o,d,mat,col,sg=20,up=(0,1,0)):   # 아무 축으로나 도는 회전체. pr=[(반지름,축 위의 자리)], o 시작점, d 방향
        o,d=V(o),V(d); d=d/np.linalg.norm(d); a=np.cross(d,V(up)); a=a/np.linalg.norm(a) if np.linalg.norm(a)>1e-6 else V(0,0,1); b=np.cross(a,d); pr=V(pr); sg=max(6,sg//2) if s.lo else sg; th=np.arange(sg+1)/sg*TAU; R=np.cos(th)[:,None]*a+np.sin(th)[:,None]*b
        for (r0,y0),(r1,y1) in zip(pr[:-1],pr[1:]):
            nn=V(y1-y0,r0-r1); l=np.hypot(*nn)
            if l<1e-9: continue
            nn/=l; v=np.concatenate([o+d*y0+R*r0,o+d*y1+R*r1]); n=np.concatenate([R*nn[0]+d*nn[1]]*2); i=np.arange(sg); m=sg+1; s.add(v,n,np.concatenate([np.stack([i,i+m,i+1],1),np.stack([i+1,i+m,i+m+1],1)]),mat,col)
        return s
def lerp(a,b,t): return a+(b-a)*t
def pl(x,P): P=V(P); return np.interp(x,P[:,0],P[:,1])   # 꺾은선 값
def sst(P,x):  # 부드러운 꺾은선
    P=V(P); i=np.clip(np.searchsorted(P[:,0],x)-1,0,len(P)-2); t=np.clip((x-P[i,0])/(P[i+1,0]-P[i,0]),0,1); t=t*t*(3-2*t); return P[i,1]+(P[i+1,1]-P[i,1])*t
def split(P,N,T,A,W,mx,it):   # 긴 변을 갈라 AO 가 고르게 앉게 한다(이웃의 같은 변도 함께 갈라 틈이 없다)
    for _ in range(it):
        EE=np.stack([T,T[:,[1,2,0]]],-1); l=ln(P[EE[...,0]]-P[EE[...,1]]); k=l.argmax(1); r=np.arange(len(T)); big=l[r,k]>mx
        if not big.any(): break
        t=T[big]; k=k[big]; q=np.arange(len(t)); a,b,c=t[q,k],t[q,(k+1)%3],t[q,(k+2)%3]; u,inv=np.unique(np.sort(np.stack([a,b],1),1),axis=0,return_inverse=True); inv=inv.ravel(); n0=len(P); mid=lambda x:(x[u[:,0]]+x[u[:,1]])/2
        n=N[u[:,0]]+N[u[:,1]]; P=np.concatenate([P,mid(P)]); N=np.concatenate([N,n/np.maximum(ln(n)[:,None],1e-9)]); W=np.concatenate([W,mid(W)]); A=[np.concatenate([x,x[u[:,0]]]) for x in A]; m=n0+inv; T=np.concatenate([T[~big],np.stack([a,m,c],1),np.stack([m,b,c],1)])
    return P,N,T,A,W
