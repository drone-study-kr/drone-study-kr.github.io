# 거리장 조각 도구와 AO 굽기 — make_cavalry.py · make_monuments.py 가 함께 쓴다
import numpy as np, struct, os, json, subprocess, tempfile, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a if len(a)>1 else a[0],float)
def ln(p): return np.sqrt((p*p).sum(-1))
def cap(p,a,b,ra,rb):
    a,b=V(a),V(b); ba=b-a; t=np.clip(((p-a)@ba)/(ba@ba),0,1); return ln(p-a-t[...,None]*ba)-(ra+(rb-ra)*t)
def ell(p,c,r,rot=0):
    q=p-V(c)
    if rot: cs,sn=np.cos(rot),np.sin(rot); q=np.stack([q[...,0]*cs+q[...,1]*sn,-q[...,0]*sn+q[...,1]*cs,q[...,2]],-1)
    r=V(r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def sm(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def rot(p,c,a,ax=2):
    q=p-V(c); i,j={0:(1,2),1:(0,2),2:(0,1)}[ax]; cs,sn=np.cos(a),np.sin(a); o=q.copy(); o[...,i]=q[...,i]*cs+q[...,j]*sn; o[...,j]=-q[...,i]*sn+q[...,j]*cs; return o
def box(q,b,r): d=np.abs(q)-V(b)+r; return ln(np.maximum(d,0))+np.minimum(d.max(-1),0)-r
def sweep(p,pts,k=.03):
    d=None
    for (a,ra),(b,rb) in zip(pts,pts[1:]): c=cap(p,a,b,ra,rb); d=c if d is None else sm(d,c,k)
    return d
def abz(p): q=p.copy(); q[...,2]=np.abs(q[...,2]); return q
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ns(p,f): x,y,z=p[...,0]*f,p[...,1]*f,p[...,2]*f; return np.sin(x+1.7*np.sin(z*.9))*np.sin(y*1.3+1.1*np.sin(x*.7))+.5*np.sin(x*2.1+z*1.7)*np.sin(y*2.3-z)
COAT,HAIR,LEATH,LAM,FELT,SILK,IRON,WOOD,SKIN,FUR=range(10)
# ── 표면 뜨기 ──
def mesh(f,lo,hi,h,tris,mat,col=(1,1,1),tint=0,agg=5,wave=None):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32); D=np.concatenate([f(g) for g in np.array_split(P,16)]); v,t,_,_=marching_cubes(D,0,spacing=(h,)*3); v=v+V(lo); t=t[:,::-1]
    if len(t)>tris: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=int(tris),agg=agg)
    v=v.astype(float); e=.005; n=np.stack([f(v+V(d)*e)-f(v-V(d)*e) for d in((1,0,0),(0,1,0),(0,0,1))],-1); n/=np.maximum(ln(n)[:,None],1e-9); fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if((fn*n[t[:,0]]).sum(-1)).mean()<0: t=t[:,[0,2,1]]
    return pack(v,n,t,mat,col,tint)
def pack(v,n,t,mat,col,tint,w=None):
    k=len(v); c=col(v,n) if callable(col) else np.tile(V(col),(k,1)); m=mat(v,n) if callable(mat) else np.full(k,mat); ti=tint(v,n) if callable(tint) else np.full(k,tint); return dict(v=v,n=n,t=np.asarray(t,int),c=c,m=m,ti=ti,a=np.zeros(k,int),b=np.zeros(k,int),w=np.zeros(k),wv=np.zeros(k) if w is None else w)
def tube(pts,r,sg,mat,col,tint=0,flat=1.):
    pts=V(pts); n=len(pts); T=np.gradient(pts,axis=0); T/=ln(T)[:,None]; v=[];nn=[];t=[]
    for i in range(n):
        a=np.cross(T[i],V(0,1,0) if abs(T[i][1])<.95 else V(1,0,0)); a/=np.linalg.norm(a); b=np.cross(a,T[i]); rr=r[i] if hasattr(r,'__len__') else r
        for k in range(sg): u=2*np.pi*k/sg; o=a*np.cos(u)+b*np.sin(u)*flat; v.append(pts[i]+o*rr); nn.append(o/np.linalg.norm(o))
    for i in range(n-1):
        for k in range(sg): A=i*sg+k;B=i*sg+(k+1)%sg;C=A+sg;D=B+sg; t+=[[A,C,B],[B,C,D]]
    return pack(V(v),V(nn),t,mat,col,tint)
def sheet(f,nu,nv,mat,col,tint,wave):   # 두 면 천
    U,W=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); v=f(U.ravel(),W.ravel()); e=1e-3; du=f(U.ravel()+e,W.ravel())-v; dv=f(U.ravel(),W.ravel()+e)-v; n=np.cross(du,dv); n/=ln(n)[:,None]; t=[]
    for i in range(nu-1):
        for j in range(nv-1): a=i*nv+j; t+=[[a,a+nv,a+1],[a+1,a+nv,a+nv+1]]
    t=V(t).astype(int); w=wave(U.ravel()); return join([pack(v,n,t,mat,col,tint,w),pack(v-n*.004,-n,t[:,[0,2,1]],mat,col,tint,w)])
def join(L):
    L=[x for x in L if x is not None]; o={k:np.concatenate([a[k] for a in L]) for k in('v','n','c','m','ti','a','b','w','wv')}; k=0;T=[]
    for a in L: T.append(a['t']+k); k+=len(a['v'])
    o['t']=np.concatenate(T); return o
def bone(M,a,b=None,w=None): M['a'][:]=a; M['b'][:]=a if b is None else b; M['w']=np.zeros(len(M['v'])) if w is None else w; return M
AO=os.environ.get('AO','/tmp/ao'); TMP=tempfile.mkdtemp()
def ao(q,mx=.55,rays=112,big=9.):
    v=np.concatenate([q['v'],[[-big,0,-big],[big,0,-big],[big,0,big],[-big,0,big]]]).astype('<f4'); k=len(q['v']); t=np.concatenate([q['t'],[[k,k+2,k+1],[k,k+3,k+2]]]).astype('<u4')
    open(TMP+'/i','wb').write(struct.pack('<3I',len(v),len(t),k)+v.tobytes()+t.tobytes()+np.concatenate([q['v'],q['n']],1).astype('<f4').tobytes()); subprocess.check_call([AO,TMP+'/i',TMP+'/o',str(rays),str(mx)]); return np.fromfile(TMP+'/o',np.uint8)
