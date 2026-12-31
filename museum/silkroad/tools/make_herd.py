# 실크로드 3D 낙타·사람 굽기 → ../herd.bin
# 준비: pip install scikit-image fast-simplification · g++ -O3 -o /tmp/ao ao.cpp -lpthread   쓰는 법: AO=/tmp/ao python3 make_herd.py
# 낙타(쌍봉) · 짐 · 기수 · 고삐꾼을 거리장(SDF)으로 빚어 매끈한 한 덩어리 표면으로 굽는다. 앞 = +x, 위 = +y, 단위 m
import numpy as np, struct, sys, os, json, subprocess, tempfile
from skimage.measure import marching_cubes
import fast_simplification as fs
V=np.array
def ln(p): return np.sqrt((p*p).sum(-1))
def cap(p,a,b,ra,rb):  # 굵기가 변하는 캡슐
    a,b=V(a,float),V(b,float); ba=b-a; t=np.clip(((p-a)@ba)/(ba@ba),0,1); return ln(p-a-t[...,None]*ba)-(ra+(rb-ra)*t)
def ell(p,c,r,rot=0):
    q=p-V(c,float); 
    if rot: cs,sn=np.cos(rot),np.sin(rot); q=np.stack([q[...,0]*cs+q[...,1]*sn,-q[...,0]*sn+q[...,1]*cs,q[...,2]],-1)
    r=V(r,float); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def sm(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def rbox(p,c,b,r,rot=0,ax=1):
    q=p-V(c,float)
    if rot:
        cs,sn=np.cos(rot),np.sin(rot); i,j={0:(1,2),1:(0,2),2:(0,1)}[ax]; q=q.copy(); u,v=q[...,i].copy(),q[...,j].copy(); q[...,i]=u*cs+v*sn; q[...,j]=-u*sn+v*cs
    d=np.abs(q)-V(b,float)+r; return ln(np.maximum(d,0))+np.minimum(d.max(-1),0)-r
def sweep(p,pts,k=.03):
    d=None
    for (a,ra),(b,rb) in zip(pts,pts[1:]):
        c=cap(p,a,b,ra,rb); d=c if d is None else sm(d,c,k)
    return d
def abz(p): q=p.copy(); q[...,2]=np.abs(q[...,2]); return q
LEGS=[('F',[((.50,1.28,.17),.165),((.44,1.00,.20),.125),((.50,.60,.185),.074),((.505,.55,.185),.080),((.49,.40,.185),.054),((.47,.13,.185),.047)],(.53,.045,.185)),
      ('H',[((-.66,1.32,.15),.215),((-.56,1.02,.19),.150),((-.80,.66,.18),.074),((-.81,.60,.18),.068),((-.75,.36,.18),.050),((-.70,.13,.18),.046)],(-.64,.045,.18))]
def leg(p,L,foot):
    d=sweep(p,L,.05); f=sm(ell(p,foot,(.135,.055,.105)),ell(p,(foot[0]-.03,.10,foot[2]),(.075,.07,.065)),.05); return sm(d,f,.05)
def camel(p,legs=True):
    q=abz(p)
    b=ell(p,(-.02,1.36,0),(.92,.40,.355)); b=sm(b,ell(p,(.56,1.28,0),(.36,.44,.275)),.14); b=sm(b,ell(p,(-.70,1.40,0),(.34,.36,.285)),.14)
    b=sm(b,cap(p,(.26,1.66,0),(.31,2.09,0),.25,.085),.13); b=sm(b,cap(p,(-.48,1.66,0),(-.50,2.07,0),.26,.09),.13)
    b=sm(b,ell(p,(.315,2.15,0),(.075,.055,.06)),.05); b=sm(b,ell(p,(-.505,2.13,0),(.08,.05,.06)),.05)
    n=sweep(p,[((.72,1.36,0),.235),((1.02,1.17,0),.175),((1.30,1.21,0),.142),((1.50,1.47,0),.122),((1.585,1.80,0),.108),((1.64,2.08,0),.10)],.08)
    n=sm(n,sweep(p,[((.86,1.05,0),.10),((1.16,.99,0),.075),((1.38,1.10,0),.055),((1.53,1.38,0),.05)],.05),.09)
    b=sm(b,n,.15)
    h=ell(p,(1.72,2.145,0),(.165,.120,.100),-.12); h=sm(h,cap(p,(1.78,2.12,0),(2.00,2.035,0),.082,.066),.06); h=sm(h,ell(p,(2.06,2.012,0),(.075,.066,.066)),.035); h=sm(h,cap(p,(1.80,2.05,0),(2.02,1.95,0),.055,.040),.03)
    h=np.maximum(h,-(cap(p,(1.97,1.985,.03),(2.12,1.968,.03),.006,.006))); h=sm(h,ell(q,(1.77,2.205,.070),(.050,.028,.032)),.02)
    b=sm(b,h,.07); b=sm(b,ell(p,(1.61,2.225,0),(.10,.080,.085)),.05); b=sm(b,cap(q,(1.585,2.215,.085),(1.525,2.315,.125),.032,.014),.02)
    b=sm(b,sweep(p,[((-1.00,1.50,0),.05),((-1.09,1.25,0),.032),((-1.10,.98,0),.030),((-1.08,.83,0),.045)],.04),.04)
    if legs:
        for _,L,f in LEGS: b=sm(b,leg(q,L,f),.10 if _=='F' else .12)
    return b
# 덥수룩한 털: 목 아래, 혹, 어깨, 허벅지 위쪽만 거칠게
def tuft(p):
    return (np.sin(p[...,0]*41+3*np.sin(p[...,1]*17))*np.sin(p[...,1]*23+p[...,2]*29+2*np.sin(p[...,0]*13))+.6*np.sin(p[...,0]*83+p[...,1]*31)*np.sin(p[...,2]*71+p[...,1]*47))
def fur(p):
    d=camel(p); y=p[...,1]; x=p[...,0]
    m=np.clip((y-1.0)/.3,0,1)*np.clip((1.62-x)/.2,0,1); k=np.clip(1-np.abs(y-1.08)/.25,0,1)*np.clip(1-np.abs(x-1.2)/.42,0,1)
    return d-.0085*tuft(p)*(.25+.75*m)-.016*k*np.abs(np.sin(x*46+5*y))
def mesh(f,lo,hi,h,tris,col,mat,nf=None,agg=5):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
    D=np.concatenate([f(g) for g in np.array_split(G,24)]); v,t,_,_=marching_cubes(D,0,spacing=(h,)*3); v=v+V(lo); t=t[:,::-1]
    if len(t)>tris: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tris,agg=agg)
    v=v.astype(float); g=nf or f; e=.006; n=np.stack([g(v+V(d)*e)-g(v-V(d)*e) for d in ((1,0,0),(0,1,0),(0,0,1))],-1); n/=np.maximum(ln(n)[:,None],1e-9)
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if ((fn*n[t[:,0]]).sum(-1)).mean()<0: t=t[:,[0,2,1]]
    c=col(v,n) if callable(col) else np.tile(V(col,float),(len(v),1)); m=mat(v) if callable(mat) else np.full(len(v),mat)
    return dict(v=v,t=t.astype(int),n=n,c=c,m=m,uv=np.zeros((len(v),2)),w=np.zeros(len(v)))
def join(L):
    o={k:np.concatenate([a[k] for a in L]) for k in ('v','n','c','m','uv','w')}; k=0; T=[]
    for a in L: T.append(a['t']+k); k+=len(a['v'])
    o['t']=np.concatenate(T); return o
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# 뼈: uv.x = 뼈 번호(1~4 다리, 5 목, 6 꼬리), uv.y = 윗마디 무게, w = 아랫마디 무게
def skin(M):
    v=M['v']; x,y,z=v.T; b=np.zeros(len(v)); u=np.zeros(len(v)); w=np.zeros(len(v))
    for k,(nm,L,f) in enumerate(LEGS):
        cx=np.interp(y,[a[0][1] for a in L[::-1]],[a[0][0] for a in L[::-1]]); near=(np.abs(x-cx)<.26)&(y<1.22)&(np.abs(z)>.02)&((x>0)==(nm=='F'))
        s=near; b[s]=1+k*2+(z[s]<0); top=1.16 if nm=='F' else 1.20; u[s]=1-ss(.82,top,y[s]); kn=.57 if nm=='F' else .63; w[s]=1-ss(kn-.09,kn+.07,y[s])
    s=(x>.80)&(b==0); b[s]=5; u[s]=ss(.85,1.45,x[s]); s=(x<-.98)&(y<1.52)&(b==0); b[s]=6; u[s]=ss(1.5,1.1,y[s])*1.0; u[s]=1-ss(1.1,1.5,y[s])
    M['uv']=np.stack([b,u],-1); M['w']=w; return M
def furcol(v,n):
    x,y,z=v.T; base=V([.60,.405,.235]); dk=V([.30,.175,.090]); lt=V([.76,.585,.39])
    d=np.clip(ss(1.98,2.14,y)*(x<.9)*.75+ss(1.16,1.0,y)*0+(1-ss(.95,1.16,y))*(x>.8)*(x<1.55)*.75+ss(2.17,2.25,y)*(x>1.5)*.7+(x<-1.03)*(y<.95)*.8+(1-ss(.0,.09,y))*.35,0,1)
    l=np.clip((1-ss(1.02,1.22,y))*(np.abs(x)<.45)*.6+(x>1.9)*.35+(1-ss(.1,.5,y))*.25,0,1); n1=.06*tuft(v*1.0)
    c=base+(dk-base)*d[:,None]+(lt-base)*l[:,None]; eye=ln(np.stack([x-1.795,y-2.205,np.abs(z)-.092],-1))<.020; c[eye]=[.015,.012,.01]; nose=ln(np.stack([x-2.12,y-2.03,np.abs(z)-.035],-1))<.018; c[nose]=[.12,.07,.05]; mouth=(np.abs(y-1.98)<.007)&(x>1.98); c[mouth]=[.16,.09,.07]
    return np.clip(c*(1+n1[:,None]),.01,1)
def wrap(p,off,extra=0): return camel(p,False)-off
# 안장 천: 몸통에서 2.6cm 띄운 껍질을 자락 모양으로 자른다
def cloth(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; s=np.maximum(wrap(p,.034),-wrap(p,.010)); fold=.012*np.sin(x*38)*np.clip((1.5-y)*2.2,0,1)
    b=np.maximum(np.abs(x+.09)-.66,1.075+.018*np.sin(x*22)-y); hole=np.minimum(ln(np.stack([x-.30,z],-1))-.165,ln(np.stack([x+.49,z],-1))-.170); hole=np.maximum(hole,1.62-y); return np.maximum(np.maximum(s-fold,b),-hole)
def clothcol(v,n):
    x,y,z=v.T; e=np.minimum(.66-np.abs(x+.09),y-1.075); red=V([.42,.055,.045]); gold=V([.80,.56,.22]); blue=V([.05,.10,.26]); c=np.tile(red,(len(v),1)); c[e<.17]=blue; c[(e<.055)|((e>.150)&(e<.185))]=gold; return c
def fringe():
    P=[]; r=np.random.default_rng(4)
    for x in np.arange(-.74,.56,.042):
        for s in (1,-1):
            zz=np.linspace(.2,.5,61); p=np.stack([np.full(61,x),np.full(61,1.09),zz*s],-1); d=wrap(p,.022); k=np.argmin(np.abs(d)); P.append((x,1.09,zz[k]*s))
    return P
def tube(pts,r,sg,col,mat,closed=False,flat=1.0):
    pts=V(pts,float); n=len(pts); T=np.gradient(pts,axis=0) if not closed else np.roll(pts,-1,0)-np.roll(pts,1,0); T/=ln(T)[:,None]; up=V([0,1,0.]); v=[];nn=[]
    for i in range(n):
        a=np.cross(T[i],up if abs(T[i][1])<.95 else V([1,0,0.])); a/=np.linalg.norm(a); b=np.cross(a,T[i]); rr=r[i] if hasattr(r,'__len__') else r
        for k in range(sg):
            t=2*np.pi*k/sg; o=a*np.cos(t)+b*np.sin(t)*flat; v.append(pts[i]+o*rr); nn.append(o/np.linalg.norm(o))
    t=[]
    for i in range(n if closed else n-1):
        for k in range(sg): a=i*sg+k; b=i*sg+(k+1)%sg; c=((i+1)%n)*sg+k; d=((i+1)%n)*sg+(k+1)%sg; t+=[[a,b,c],[b,d,c]]
    v=V(v); c=np.tile(V(col,float),(len(v),1)); M=dict(v=v,n=V(nn),t=V(t),c=c,m=np.full(len(v),mat),uv=np.zeros((len(v),2)),w=np.zeros(len(v)))
    f=np.cross(v[M['t'][:,1]]-v[M['t'][:,0]],v[M['t'][:,2]]-v[M['t'][:,0]]); 
    if (f*M['n'][M['t'][:,0]]).sum(-1).mean()<0: M['t']=M['t'][:,[0,2,1]]
    return M
WOOL,SILK,WOOD=8,7,4
def bales(lo):
    L=[]
    def bale(p,s): # 옆구리에 매단 비단 짐: 끈에 눌려 볼록볼록한 자루
        q=p.copy(); q[...,2]=q[...,2]*s; d=rbox(q,(-.09,1.36,.585),(.50,.285,.195),.13,.16,0); x=p[...,0]; pin=.030*(np.exp(-((x+.36)/.035)**2)+np.exp(-((x-.18)/.035)**2)+np.exp(-((p[...,1]-1.36)/.030)**2)); return d+pin-.010*np.sin(p[...,1]*31+x*9)*np.cos(x*24)
    def tint(v,n): x,y,z=v.T; c=np.tile(V([1.,1,1]),(len(v),1)); r=(np.abs(x+.36)<.026)|(np.abs(x-.18)<.026)|((np.abs(y-1.36)<.020)); c[r]=[.30,.20,.10]; return c
    for s in (1,-1): L.append(mesh(lambda p:bale(p,s),(-.66,1.0,min(.36*s,.82*s)),(.48,1.72,max(.36*s,.82*s)),.03 if lo else .017,260 if lo else 1500,tint,20,agg=6))
    def rolls(p):
        d=None
        for i,(y,z,r) in enumerate([(1.80,-.17,.088),(1.80,.02,.092),(1.80,.20,.086),(1.955,-.08,.085),(1.955,.10,.088)]):
            c=np.maximum(ln(np.stack([p[...,1]-y,p[...,2]-z],-1))-r-.004*np.sin(p[...,0]*60),np.abs(p[...,0]+.095)-.30+.02*(i%3)); d=c if d is None else np.minimum(d,c)
        return d
    def rc(v,n):
        cs=V([[.62,.06,.10],[.86,.66,.26],[.10,.20,.46],[.70,.20,.34],[.12,.38,.34]]); P=V([(1.80,-.17),(1.80,.02),(1.80,.20),(1.955,-.08),(1.955,.10)]); i=np.argmin(((v[:,None,1:]-P[None])**2).sum(-1),1); c=cs[i]; r=np.hypot(v[:,1]-P[i,0],v[:,2]-P[i,1]); end=np.abs(n[:,0])>.6; c=np.where(end[:,None],c*(.45+.55*(np.sin(r*210)*.5+.5))[:,None],c); return c
    L.append(mesh(rolls,(-.44,1.68,-.30),(.25,2.08,.32),.022 if lo else .0125,260 if lo else 1700,rc,SILK,agg=6))
    if not lo:
        for x in (-.30,.12): L.append(tube([(x,1.98+.075*np.cos(a)-.02,.32*np.sin(a)*1.0) if abs(np.sin(a))<2 else 0 for a in np.linspace(-1.75,1.75,18)],.012,5,(.34,.24,.13),WOOL))
        def jar(p): d=sm(ell(p,(-.62,1.16,.50),(.095,.135,.095)),cap(p,(-.62,1.28,.50),(-.62,1.37,.50),.035,.042),.04); return d
        L.append(mesh(jar,(-.75,1.0,.38),(-.48,1.45,.62),.014,420,(.36,.19,.10),2))
    return L
def person(p,ride):
    q=abz(p); y0=0
    if ride: # 두 혹 사이에 앉은 기수
        o=V([-.09,1.80,0]); r=p-o; a=abz(r)
        b=sm(ell(r,(0,.13,0),(.17,.16,.20)),ell(r,(.0,.40,0),(.150,.24,.195)),.10); b=sm(b,cap(a,(.0,.58,.05),(0,.565,.18),.065,.065),.05)
        b=sm(b,sweep(a,[((.02,.07,.13),.105),((.25,-.10,.34),.085),((.16,-.42,.40),.062),((.15,-.55,.40),.055)],.05),.06); b=sm(b,sweep(a,[((.12,-.56,.40),.055),((.27,-.585,.41),.042)],.03),.03)
        b=sm(b,sweep(a,[((0,.56,.20),.068),((.06,.33,.285),.062),((.26,.25,.14),.046)],.04),.045); b=sm(b,ell(a,(.30,.25,.12),(.045,.035,.035)),.02)
        b=sm(b,cap(r,(0,.60,0),(.015,.70,0),.055,.05),.04); b=sm(b,ell(r,(.025,.80,0),(.092,.118,.080)),.03); b=sm(b,ell(r,(.115,.79,0),(.022,.03,.016)),.02)
        return b
    b=sm(ell(p,(0,1.18,0),(.155,.26,.195)),ell(p,(0,.92,0),(.165,.18,.185)),.10); b=sm(b,cap(q,(0,1.40,.05),(0,1.385,.17),.062,.062),.05)
    b=sm(b,cap(p,(0,.90,0),(.0,.42,0),.18,.225),.10)
    b=sm(b,sweep(p,[((0,1.38,.20),.064),((.05,1.12,.28),.058),((.27,1.02,.24),.043)],.04),.04); b=sm(b,sweep(p,[((0,1.38,-.20),.064),((-.02,1.10,-.27),.058),((-.12,.90,-.27),.043)],.04),.04)
    b=sm(b,ell(p,(.30,1.02,.24),(.04,.035,.03)),.02); b=sm(b,cap(p,(0,1.42,0),(.015,1.52,0),.052,.048),.04); b=sm(b,ell(p,(.025,1.62,0),(.090,.115,.078)),.03); b=sm(b,ell(p,(.112,1.61,0),(.022,.03,.016)),.02)
    return b
def pcol(ride):
    o=V([-.09,1.80,0]) if ride else V([0,.82,0])
    def f(v,n):
        r=v-o; x,y,z=r.T; c=np.tile(V([1.,1,1]),(len(v),1)); sk=V([.50,.29,.185]); c[(y>.68)]=sk; hy=.25 if ride else .20; hand=(np.hypot(x-(.30),y-hy)<.055); c[hand]=sk
        if ride: c[(y<-.18)&(y>-.50)]=[.24,.17,.12]; c[y<=-.50]=[.10,.065,.045]
        belt=np.abs(y-(.20 if ride else .16))<.028; c[belt&(np.abs(z)<.22)&(np.abs(x)<.2)]=[.28,.16,.07]; beard=(y<.765)&(y>.68)&(x>.06); c[beard]=[.10,.07,.05]; return c
    return f
def hat(p,o,kind):
    r=p-o; 
    if kind==0: # 소그드인의 뾰족한 모자
        d=cap(r,(.01,.855,0),(-.035,1.02,0),.098,.030); d=sm(d,cap(r,(-.035,1.02,0),(.02,1.075,0),.030,.018),.03); br=np.maximum(np.abs(ln(np.stack([r[...,0]-.01,r[...,2]],-1))-.095)-.018,np.abs(r[...,1]-.875)-.030); return sm(d,br,.015)
    d=ell(r,(.0,.90,0),(.125,.075,.118)); a=np.arctan2(r[...,2],r[...,0]); return d-.010*np.sin(a*3+r[...,1]*95)
def people(lo):
    out=[]
    for ride in (True,False):
        o=V([-.09,1.80,0]) if ride else V([0,.82,0]); L=[]
        lo_=(-.36,1.10,-.52) if ride else (-.30,.02,-.36); hi_=(.36,2.74,.52) if ride else (.40,1.76,.36)
        f=lambda p:person(p,ride)-.0055*np.sin(p[...,0]*33+p[...,2]*27)*np.clip((1.55-(p[...,1]-o[1]+.82))*3,0,1)
        L.append(mesh(f,lo_,hi_,.03 if lo else .0165,420 if lo else 2600,pcol(ride),21,nf=f)); L.append(mesh(lambda p:hat(p,o,0 if ride else 1),(o[0]-.20,o[1]+.76,-.2),(o[0]+.2,o[1]+1.12,.2),.025 if lo else .0125,120 if lo else 620,(.80,.74,.62) if not ride else (.48,.10,.07),SILK))
        if not ride:
            for s in (1,-1):
                M=mesh(lambda p:sm(cap(p,(0,.48,.085*s),(.0,.10,.085*s),.062,.045),ell(p,(.045,.045,.085*s),(.12,.042,.05)),.04),(-.12,-.02,min(.0,.17*s)),(.2,.56,max(0,.17*s)),.025 if lo else .014,90 if lo else 420,(.13,.085,.055),SILK)
                M['uv'][:,0]=7 if s>0 else 8; M['uv'][:,1]=1; L.append(M)
            L.append(tube([(.32,.0,.27),(.31,1.0,.27),(.33,1.72,.25)],[.014,.013,.010],6,(.30,.19,.10),WOOD)) if not lo else 0
        for M in L[:1]:
            if not ride: y=M['v'][:,1]; M['w']=ss(0,1,(0.75-y)/.75)*(y<.75)
        out.append(join([x for x in L if x]))
    return out
parts={}
for lo in (0,1):
    B=skin(mesh(fur if not lo else camel,(-1.22,-.03,-.52),(2.22,2.42,.52),.026 if lo else .0135,1500 if lo else 15000,furcol,WOOL,agg=4))
    C=mesh(cloth,(-.80,1.0,-.50),(.62,2.0,.50),.026 if lo else .0125,420 if lo else 4200,clothcol,SILK,nf=lambda p:wrap(p,.03)-.012*np.sin(p[...,0]*38)*np.clip((1.5-p[...,1])*2.2,0,1))
    H=[B,C]
    if not lo:
        for x,y,z in fringe(): H.append(tube([(x,y,z*1.01),(x+.004,y-.045,z*1.03),(x,y-.095,z*1.03)],[.007,.011,.014],4,(.80,.56,.22),SILK))
        rein=[(2.03,2.03,.075),(1.92,2.07,.092),(1.80,2.10,.108),(1.68,2.09,.108),(1.60,2.18,.11)]
        for s in (1,-1): H.append(tube([(a,b,c*s) for a,b,c in rein],.011,5,(.45,.07,.05),SILK))
        H.append(tube([(1.92+.012*np.cos(t),2.055+.083*np.cos(t),.083*np.sin(t)) for t in np.linspace(0,2*np.pi,17)[:-1]],.011,5,(.45,.07,.05),SILK,True))
        def bell(p): return cap(p,(1.33,1.0,0),(1.33,.93,0),.035,.052)
        H.append(mesh(bell,(1.22,.85,-.08),(1.44,1.06,.08),.012,220,(.72,.50,.18),22)); H.append(tube([(1.33+.0*t,1.18+.185*np.cos(t),.168*np.sin(t)) for t in np.linspace(0,2*np.pi,21)[:-1]],.015,5,(.42,.06,.05),SILK,True))
        for M in H[2:]:
            k=M['v'][:,0]>.8; M['uv'][k,0]=5; M['uv'][k,1]=ss(.85,1.45,M['v'][k,0])
    L=join(H); P=people(lo); Ld=join(bales(lo))
    parts.update({('camel',lo):L,('load',lo):Ld,('rider',lo):P[0],('walker',lo):P[1]})
HERE=os.path.dirname(os.path.abspath(__file__)); AO=os.environ.get('AO','/tmp/ao'); TMP=tempfile.mkdtemp(); P=parts
def ao(scene,q,mx,rays=96):
    v=[];t=[];k=0
    for m in scene: v.append(m['v']);t.append(m['t']+k);k+=len(m['v'])
    v=np.concatenate(v).astype('<f4');t=np.concatenate(t).astype('<u4')
    open(TMP+'/in.bin','wb').write(struct.pack('<3I',len(v),len(t),len(q['v']))+v.tobytes()+t.tobytes()+np.concatenate([q['v'],q['n']],1).astype('<f4').tobytes())
    subprocess.check_call([AO,TMP+'/in.bin',TMP+'/out.u8',str(rays),str(mx)]); return np.fromfile(TMP+'/out.u8',np.uint8)
buf=b'';idx=[]
# 한 점 20바이트: 자리 i16×3(÷10000) · 아랫마디 무게 i16 / 법선 i8×3 · 재질 / 색 u8×3 · 그늘 / 뼈 u8 · 윗마디 무게 u8 · 0 0
for nm in ('camel','load','rider','walker'):
    for lo in (0,1):
        M=P[(nm,lo)]; C=P[('camel',lo)]; sc={'camel':[C,P[('load',lo)]],'load':[C,M],'rider':[C,M],'walker':[M]}[nm]
        a=ao(sc,M,.9 if nm!='walker' else .6)
        A=np.zeros(len(M['v']),dtype=[('p','<i2',3),('w','<i2'),('n','i1',4),('c','u1',4),('b','u1',4)])
        A['p']=np.round(np.clip(M['v'],-3.2,3.2)*10000);A['w']=np.round(M['w']*10000);A['n'][:,:3]=np.round(M['n']*127);A['n'][:,3]=M['m'];A['c'][:,:3]=np.round(np.clip(M['c'],0,1)**.5*255);A['c'][:,3]=a;A['b'][:,0]=M['uv'][:,0];A['b'][:,1]=np.round(np.clip(M['uv'][:,1],0,1)*255)
        t=M['t'].astype('<u2'); idx.append([nm,lo,len(A),len(t)*3]); buf+=A.tobytes()+t.tobytes(); 
        if len(buf)%4: buf+=b'\0'*(4-len(buf)%4)
h=json.dumps(idx).encode(); h+=b' '*((4-len(h)%4)%4)
open(os.path.join(HERE,'..','herd.bin'),'wb').write(struct.pack('<I',len(h))+h+buf); print(idx,len(buf))
