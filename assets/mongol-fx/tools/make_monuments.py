# 유적 5종과 성 4종 3D 메시 굽기 → ../mon/*.bin        쓰는 법: AO=/tmp/ao python3 make_monuments.py (준비물은 make_cavalry.py 와 같다)
# 단위 m, 위 = +y, 정면 = +z. 점마다 재질 번호 · 색 · 주변광 가림 · 지을 차례(1 기초 · 2 벽체 · 3 지붕과 꼭대기)를 굽는다
# 모양의 근거: 아프라시압 = 흙벽돌 성벽 유구 / 카라코룸 = 흙 성벽·문 넷·돌거북 / 주무루드 하툰 영묘 = 현존(팔각 몸체, 아홉 층 벌집 돔) / 대도 백탑 = 현존 묘응사 백탑(약 51m, 상륜 13단) / 취안저우 배 = 1974년 출토선(V자 바닥, 칸막이 13실)
from forge import *
TAU=2*np.pi
BRICK,STONE,ROOF,GLAZE,PLAST,EARTH=10,11,12,13,14,15
class K:
    def __init__(s): s.P=[];s.N=[];s.T=[];s.M=[];s.C=[];s.S=[];s.O=[];s.n=0;s.st=2;s.ord=0;s.X=[np.eye(4)]
    def push(s,x=0,y=0,z=0,ry=0,sc=1.):
        c,q=np.cos(ry),np.sin(ry); m=np.array([[c*sc,0,q*sc,x],[0,sc,0,y],[-q*sc,0,c*sc,z],[0,0,0,1.]]); s.X.append(s.X[-1]@m); return s
    def pop(s): s.X.pop(); return s
    def add(s,v,n,t,mat,col):
        v=np.asarray(v,float).reshape(-1,3); n=np.asarray(n,float).reshape(-1,3); m=s.X[-1]; v=v@m[:3,:3].T+m[:3,3]; n=n@m[:3,:3].T; n/=np.maximum(ln(n)[:,None],1e-9); k=len(v)
        c=np.asarray(col,float); c=np.tile(c,(k,1)) if c.ndim==1 else c; s.P.append(v);s.N.append(n);s.T.append(np.asarray(t,int).reshape(-1,3)+s.n);s.M.append(np.full(k,mat));s.C.append(c);s.S.append(np.full(k,s.st));s.O.append(np.full(k,s.ord)); s.n+=k; return s
    def quad(s,a,b,c,d,mat,col,nm=None):
        a,b,c,d=map(V,(a,b,c,d)); n=np.cross(b-a,d-a) if nm is None else V(nm); n=n/max(np.linalg.norm(n),1e-9) if ln(n[None])[0]>1e-9 else V(0,1,0); f=np.cross(b-a,c-a); t=[[0,1,2],[0,2,3]] if f@n>=0 else [[0,2,1],[0,3,2]]; return s.add([a,b,c,d],[n]*4,t,mat,col)
    def frus(s,w0,d0,w1,d1,h,x,y,z,mat,col,top=True,ry=0,bot=False):
        s.push(x,y,z,ry); A=[(-w0/2,0,d0/2),(w0/2,0,d0/2),(w0/2,0,-d0/2),(-w0/2,0,-d0/2)]; B=[(-w1/2,h,d1/2),(w1/2,h,d1/2),(w1/2,h,-d1/2),(-w1/2,h,-d1/2)]
        for i in range(4): j=(i+1)%4; o=(V(A[i])+V(A[j]))/2*V(1,0,1); n=np.cross(V(A[j])-V(A[i]),V(B[i])-V(A[i])); n=n if n@o>=0 else -n; s.quad(A[i],A[j],B[j],B[i],mat,col,n)
        if top: s.quad(*B,mat,col,(0,1,0))
        if bot: s.quad(*A,mat,col,(0,-1,0))
        return s.pop()
    def box(s,w,h,d,x,y,z,mat,col,ry=0,bot=True): return s.frus(w,d,w,d,h,x,y,z,mat,col,True,ry,bot)
    def lathe(s,pr,x,y,z,mat,col,sg=24,smooth=True,rot=0,a0=0,a1=TAU,fold=None):
        pr=V(pr); th=np.linspace(a0,a1,sg+1)+rot; m=len(pr); f=(lambda t:1.) if fold is None else fold; s.push(x,y,z)
        for i in range(m-1):
            r0,y0=pr[i];r1,y1=pr[i+1]; nn=V(y1-y0,r0-r1); nn/=max(np.hypot(*nn),1e-9); v=[];n=[];t=[]
            if smooth:
                def avg(k):
                    q=V(0,0)
                    for e in(k-1,k):
                        if 0<=e<m-1: w=V(pr[e+1][1]-pr[e][1],pr[e][0]-pr[e+1][0]); l=np.hypot(*w); w=w/l if l>1e-9 else w; q=q+(w if w@nn>.55 else 0)
                    return q/max(np.hypot(*q),1e-9)
                na,nb=avg(i),avg(i+1)
                for a in th: q=f(a); v+=[(r0*q*np.sin(a),y0,r0*q*np.cos(a)),(r1*q*np.sin(a),y1,r1*q*np.cos(a))]; n+=[(na[0]*np.sin(a),na[1],na[0]*np.cos(a)),(nb[0]*np.sin(a),nb[1],nb[0]*np.cos(a))]
                for j in range(sg): b=j*2; t+=[[b,b+2,b+1],[b+1,b+2,b+3]]
            else:
                for j in range(sg):
                    a,c=th[j],th[j+1]; b=len(v); mid=(a+c)/2; v+=[(r0*np.sin(a),y0,r0*np.cos(a)),(r0*np.sin(c),y0,r0*np.cos(c)),(r1*np.sin(c),y1,r1*np.cos(c)),(r1*np.sin(a),y1,r1*np.cos(a))]; n+=[(nn[0]*np.sin(mid),nn[1],nn[0]*np.cos(mid))]*4; t+=[[b,b+1,b+2],[b,b+2,b+3]]
            s.add(v,n,t,mat,col)
        return s.pop()
    def cyl(s,r0,r1,h,x,y,z,mat,col,sg=16,cap=True): return s.lathe([(r0,0),(r1,h)]+([(0,h)] if cap else []),x,y,z,mat,col,sg)
    def beam(s,a,b,r,mat,col,sg=6,r1=None):
        m=tube([V(a),V(b)],[r,r1 or r],sg,mat,col); return s.add(m['v'],m['n'],m['t'],mat,col)
    def grid(s,F,nu,nv,mat,col,two=False):
        u,w=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1),indexing='ij'); u=u.ravel();w=w.ravel(); v=F(u,w); e=1e-3; n=np.cross(F(np.minimum(u+e,1),w)-F(np.maximum(u-e,0),w),F(u,np.minimum(w+e,1))-F(u,np.maximum(w-e,0))); t=[]
        for i in range(nu):
            for j in range(nv): a=i*(nv+1)+j; t+=[[a,a+nv+1,a+1],[a+1,a+nv+1,a+nv+2]]
        s.add(v,n,t,mat,col); return s.add(v-n/np.maximum(ln(n)[:,None],1e-9)*.03,-n,V(t)[:,[0,2,1]],mat,col) if two else s
    # 뾰족아치 문: 벽 앞에 붙이는 판. 너비 W 높이 H, 구멍 w 어깨높이 h 꼭대기 a, 깊이 D
    def arch(s,W,H,w,h,a,D,mat,col,inn=None,door=None,seg=7):
        L=[(-w/2,0),(-w/2,h)]+[(-w/2*np.cos(t)**.85 if t<np.pi/2 else 0,h+(a-h)*np.sin(t)**.9) for t in np.linspace(0,np.pi/2,seg+1)[1:]]; L=V(L); R=L[::-1][1:]*V(-1,1); A=np.concatenate([L,R]); ic=col if inn is None else inn
        s.quad((-W/2,0,0),(-w/2,0,0),(-w/2,H,0),(-W/2,H,0),mat,col,(0,0,1)); s.quad((w/2,0,0),(W/2,0,0),(W/2,H,0),(w/2,H,0),mat,col,(0,0,1))
        for p,q in zip(A[1:-2],A[2:-1]): s.quad((p[0],p[1],0),(q[0],q[1],0),(q[0],H,0),(p[0],H,0),mat,col,(0,0,1))
        for p,q in zip(A[:-1],A[1:]): d=q-p; s.quad((p[0],p[1],0),(q[0],q[1],0),(q[0],q[1],-D),(p[0],p[1],-D),mat,ic,(d[1],-d[0],0))
        c=door or (WOOD,(.20,.13,.08)); m=len(A); s.add([(p[0],p[1],-D) for p in A],[(0,0,1)]*m,[[0,i,i+1] for i in range(1,m-1)] if 0 else [[0,i+1,i] for i in range(1,m-1)],c[0],c[1]); return s
    def crenel(s,a,b,y,step,w,h,d,mat,col):
        a,b=V(a[0],0,a[1]),V(b[0],0,b[1]); l=np.linalg.norm(b-a); n=max(2,int(l/step)); ry=-np.arctan2((b-a)[2],(b-a)[0])
        for i in range(n): p=a+(b-a)*(i+.5)/n; s.frus(w,d,w*.86,d*.86,h,p[0],y,p[2],mat,col,True,ry)
        return s
    # 휘어 오른 기와지붕(우진각·팔작의 공통 꼴)
    def tiled(s,w,d,h,x,y,z,col=(.62,.66,.72),lift=.10,hip=1.,ry=0,g=10):
        s.push(x,y,z,ry)
        def F(u,q):
            X=(u-.5)*w; Z=(q-.5)*d; tz=1-np.abs(Z)/(d/2); tx=np.minimum(1,(w/2-np.abs(X))/(d/2*hip)); t=np.clip(np.minimum(tz,tx),0,1); cr=np.clip(np.abs(X)/(w/2),0,1)**7*np.clip(np.abs(Z)/(d/2),0,1)**4; return np.stack([X,h*t**1.28+lift*h*cr,Z],-1)
        nu=g*2; s.grid(lambda u,q:F(u,q)*V(1,1,1),nu,g,ROOF,col); 
        # 위를 보게
        s.N[-1]*=np.sign(s.N[-1][:,1:2]+1e-9); T=s.T[-1]-(s.n-len(s.P[-1])); f=np.cross(s.P[-1][T[:,1]]-s.P[-1][T[:,0]],s.P[-1][T[:,2]]-s.P[-1][T[:,0]])[:,1]<0; T[f]=T[f][:,[0,2,1]]; s.T[-1]=T+(s.n-len(s.P[-1]))
        s.quad((-w/2,-.02*h,-d/2),(w/2,-.02*h,-d/2),(w/2,-.02*h,d/2),(-w/2,-.02*h,d/2),WOOD,(.45,.20,.12),(0,-1,0)); r=max(0,w/2-d/2*hip); k=.045*h+.09*d*.1; rc=V(col)*.72
        s.beam((-r-.05*w,h,0),(r+.05*w,h,0),k*1.25,ROOF,rc,6)
        for a in(-1,1):
            for b in(-1,1):
                p=[((a*(w/2-(w/2-r)*t)),h*t**1.28+lift*h*(1-t)**3+k*.6,b*d/2*(1-t)) for t in np.linspace(0,1,5)]
                for q0,q1 in zip(p,p[1:]): s.beam(q0,q1,k,ROOF,rc,5)
            s.frus(k*2.4,k*2.4,k*1.2,k*3.4,k*4.2,a*(r+.05*w),h,0,ROOF,rc)
        return s.pop()
    def hall(s,w,d,h,x,y,z,ry=0,rh=None,red=(.50,.10,.06),col=(.62,.66,.72),n=4,over=1.32,plat=True):
        s.push(x,y,z,ry); o=s.st; f=h*.10
        if plat: s.st=1; s.box(w*1.16,f,d*1.20,0,0,0,STONE,(1,1,1))
        s.st=2; s.box(w*.94,h-f,d*.90,0,f,0,WOOD,V(red)*.8)
        for a in(-1,1):
            for i in range(n+1): s.cyl(w*.022+.05*h*.3,w*.020+.05*h*.3,h-f,-w/2+w*i/n,f,a*d/2,WOOD,red,8,False)
            for i in range(n): s.box(w/n*.62,(h-f)*.62,.05*d,-w/2+w*(i+.5)/n,f+(h-f)*.02,a*d*.455,WOOD,(.30,.16,.09))
        s.box(w*1.05,h*.10,d*1.06,0,h*.92,0,WOOD,(.20,.34,.30)); s.st=3; s.tiled(w*over,d*over*1.04,rh or h*.75,0,h*1.02,0,col); s.st=o; return s.pop()
    def ger(s,r,x,z,ry=0,y=0,col=(1.55,1.50,1.38)):
        s.push(x,y,z,ry); o=s.st; h=r*.52; s.st=1; s.cyl(r*1.05,r*1.05,r*.03,0,0,0,WOOD,(.5,.38,.25),20); s.st=2; wv=lambda t:1+.012*np.cos(t*18); s.lathe([(r,0),(r*1.012,h*.5),(r,h)],0,0,0,FELT,col,28,fold=wv)
        for q in(.22,.52,.86): s.lathe([(r*1.02,-.012*r),(r*1.03,0),(r*1.02,.012*r)],0,h*q,0,WOOD,(.95,.72,.42),28)
        s.box(r*.46,h*.98,r*.10,0,0,r*.985,WOOD,(.86,.22,.10)); s.box(r*.34,h*.84,r*.12,0,0,r*.99,WOOD,(.55,.18,.09)); s.box(r*.03,h*.8,r*.14,0,0,r*.99,IRON,(.9,.65,.28))
        s.st=3; s.lathe([(r*1.05,h*.97),(r*.86,h+r*.13),(r*.55,h+r*.30),(r*.24,h+r*.41)],0,0,0,FELT,V(col)*.97,28,fold=wv); s.lathe([(r*.27,h+r*.40),(r*.25,h+r*.45),(r*.12,h+r*.475),(0,h+r*.48)],0,0,0,WOOD,(.5,.28,.15),18)
        for i in range(10): a=i/10*TAU; s.beam((r*1.045*np.sin(a),h*.99,r*1.045*np.cos(a)),(r*.26*np.sin(a),h+r*.425,r*.26*np.cos(a)),r*.012,WOOD,(.92,.70,.42),4)
        s.st=o; return s.pop()
    def sdf(s,f,lo,hi,h,tris,mat,col): m=mesh(f,lo,hi,h,tris,mat,col); return s.add(m['v'],m['n'],m['t'],mat,m['c'])
E1,E2,E3=V(1,1,1),V(.86,.82,.78),V(1.10,1.08,1.02)
def earthwall(k,a,b,h,t,y=0,mat=EARTH,col=E1,cren=True,tow=0,slots=True,cw=1.5):
    a,b=V(*a),V(*b); l=np.hypot(*(b-a)); m=(a+b)/2; ry=-np.arctan2(b[1]-a[1],b[0]-a[0]); k.push(m[0],y,m[1],ry); k.st=1; k.frus(l+t*.4,t*1.9,l+t*.3,t*1.5,h*.12,0,0,0,mat,V(col)*.86); k.st=2; k.frus(l,t*1.36,l,t*.80,h,0,0,0,mat,col); k.box(l,h*.05,t*.96,0,h*.82,0,mat,V(col)*.90)
    if slots:
        for i in range(max(1,int(l/5))): k.box(.35,h*.13,t*1.13,-l/2+(i+.5)*l/max(1,int(l/5)),h*.60,0,WOOD,(.10,.07,.05))
    if tow:
        for i in range(tow): x=-l/2+l*(i+1)/(tow+1); k.lathe([(t*.98,0),(t*.76,h*1.10),(t*.86,h*1.13),(t*.86,h*1.20),(0,h*1.20)],x,0,t*.35,mat,V(col)*1.04,18); k.st=3; [k.frus(cw*.62,t*.30,cw*.5,t*.26,h*.13,x+t*.74*np.sin(u),h*1.20,t*.35+t*.74*np.cos(u),mat,V(col)*1.05,True,u) for u in np.arange(9)/9*TAU]; k.st=2
    k.pop(); k.st=3
    if cren:
        d=(b-a)/l; n=V(-d[1],d[0])*t*.30; [k.crenel(a+n*q,b+n*q,y+h,cw*1.55,cw,h*.13,t*.22,mat,V(col)*1.05) for q in(1,-1)]
    k.st=2
def gate(k,w,h,d,mat=EARTH,col=E1,glaze=True,r=None):
    r=r or w*.27; k.st=2
    for s in(-1,1): k.lathe([(r*1.16,0),(r,h*1.10),(r*1.10,h*1.14),(r*1.10,h*1.22),(0,h*1.22)],s*(w/2),0,d*.18,mat,V(col)*1.04,20); k.lathe([(r*1.02,0),(r*1.02,h*.05)],s*(w/2),h*.90,d*.18,BRICK,(1,1,1),20)
    k.box(w,h*1.06,d,0,0,-d*.10,mat,col); k.push(0,0,d*.41); k.arch(w-r*1.3,h*1.06,w*.34,h*.42,h*.68,d*.30,BRICK,(1,1,1),(.8,.8,.8)); k.pop()
    if glaze: k.box(w-r*2.1,h*.085,.14,0,h*.80,d*.44,GLAZE,(1,1,1)); [k.box(.30,h*.78,.14,q*(w*.20),0,d*.44,BRICK,(1.12,1.05,.95)) for q in(-1,1)]
    k.st=3; k.crenel((-w/2+r,d*.34),(w/2-r,d*.34),h*1.06,1.6,.95,h*.12,.6,mat,V(col)*1.05)
    for s in(-1,1): [k.frus(.9,.6,.72,.5,h*.12,s*(w/2)+r*.95*np.sin(u),h*1.22,d*.18+r*.95*np.cos(u),mat,V(col)*1.05,True,u) for u in np.arange(10)/10*TAU]
    k.st=2
def flat(k,w,h,d,x,y,z,ry=0,mat=EARTH,col=E2):   # 납작지붕 흙집
    k.push(x,y,z,ry); k.st=2; k.frus(w,d,w*.95,d*.94,h,0,0,0,mat,col); k.box(w*.18,h*.55,.12,w*.12,0,d*.49,WOOD,(.30,.20,.12)); k.box(w*.10,h*.18,.10,-w*.24,h*.48,d*.485,WOOD,(.14,.10,.07)); [k.beam((-w*.40+i*w*.20,h*.86,d*.40),(-w*.40+i*w*.20,h*.86,d*.56),.09,WOOD,(.55,.38,.24),5) for i in range(5)]
    k.st=3; [k.box(w*.96,h*.13,.28,0,h,s*(d*.47-.14),mat,V(col)*1.06) for s in(-1,1)]; [k.box(.28,h*.13,d*.94,s*(w*.475-.14),h,0,mat,V(col)*1.06) for s in(-1,1)]; k.st=2; k.pop()
def hillock(k,r0,r1,h,seed,mat=EARTH,col=(.80,.80,.62),z=1.,sg=40):
    r=np.random.default_rng(seed); ph=r.uniform(0,TAU,6); f=lambda t:1+.035*np.sin(t*3+ph[0])+.022*np.sin(t*7+ph[1])+.012*np.sin(t*17+ph[2]); k.st=1; k.lathe([(r0,0),((r0*2+r1)/3,h*.42),((r0+r1*3)/4,h*.90),(r1,h),(0,h)],0,0,0,mat,col,sg,fold=f)
def afrasiab(k,lo):
    hillock(k,61,55,6,3,PLAST,(.72,.60,.40)); P=[(-44,34),(-12,41),(12,41),(46,30),(50,-8),(30,-40),(-26,-42),(-50,-10)]; H=9
    for i in range(8):
        a,b=P[i],P[(i+1)%8]
        if i!=1: l=np.hypot(b[0]-a[0],b[1]-a[1]); earthwall(k,b,a,H,4.6,6,tow=int(l>22)+int(l>34),cw=1.7)
    for p in P: k.push(p[0],6,p[1]); k.lathe([(5.4,0),(4.3,H*1.24),(4.8,H*1.27),(4.8,H*1.36),(0,H*1.36)],0,0,0,EARTH,E3,20); k.st=3; [k.frus(1.2,.9,1.,.7,1.3,4.3*np.sin(u),H*1.36,4.3*np.cos(u),EARTH,E3,True,u) for u in np.arange(10)/10*TAU]; k.st=2; k.pop()
    k.push(0,6,41); gate(k,20,11.5,8); k.pop()
    k.push(-16,6,-16); hillock(k,21,15,6.5,8,PLAST,(.76,.64,.44)); k.push(0,6.5,0); Q=[(-12,11),(12,11),(12,-11),(-12,-11)]
    for i in range(4): earthwall(k,Q[(i+1)%4],Q[i],7,2.6,0,cw=1.2)
    for p in Q: k.lathe([(2.9,0),(2.4,9.2),(2.7,9.4),(2.7,10),(0,10)],p[0],0,p[1],EARTH,E3,16)
    k.box(11,11,9,0,0,-3,BRICK,(1,1,1)); k.push(0,0,1.62); k.arch(7,11,3.6,5,7.6,1.1,BRICK,(1.05,1.02,1)); k.pop(); k.box(11.3,1.0,9.3,0,9.2,-3,GLAZE,(1,1,1)); k.st=3; k.crenel((-5.4,1.3),(5.4,1.3),11,1.8,1.1,1.2,.6,BRICK,(1,1,1)); k.crenel((-5.4,-7.3),(5.4,-7.3),11,1.8,1.1,1.2,.6,BRICK,(1,1,1)); k.st=2; k.pop(); k.pop()
    r=np.random.default_rng(11); k.push(0,6,0)
    for x,z in((14,20),(24,12),(36,14),(12,4),(26,-2),(38,-4),(16,-14),(30,-20),(8,-28),(-30,14),(-20,24),(-36,4),(4,14),(22,26),(-8,22),(40,4),(20,-30),(-6,8)): flat(k,r.uniform(6,9),r.uniform(3.4,5.6),r.uniform(5.5,8),x,0,z,r.uniform(-.25,.25),col=V(1,.97,.92)*r.uniform(.84,1.06))
    k.pop()
def tortoise(k):   # 돌거북
    def f(p):
        q=abz(p); b=ell(p,(0,1.55,0),(2.55,1.45,1.85)); b=np.maximum(b,.62-p[...,1]); b=sm(b,ell(p,(0,.95,0),(2.75,.52,2.05)),.18); th=np.arctan2(p[...,2],p[...,0]); hx=np.cos(p[...,0]*3.1)*np.cos(p[...,2]*2.7+p[...,0]*1.55)+np.cos(p[...,2]*2.7-p[...,0]*1.55); b=b-.045*ss(.1,.5,hx)*ss(1.3,1.8,p[...,1])
        n=sweep(p,[((2.1,1.35,0),.72),((3.0,1.75,0),.56),((3.55,2.15,0),.50)],.2); h=sm(n,ell(p,(3.85,2.25,0),(.72,.52,.52)),.2); h=sm(h,ell(q,(3.95,2.52,.30),(.20,.14,.14)),.06); h=np.maximum(h,-box(rot(p,(4.30,2.02,0),.06),(.55,.035,.7),.01)); h=np.maximum(h,-ell(q,(4.05,2.48,.42),(.10,.09,.10))); b=sm(b,h,.2)
        for x,z,a in((1.75,1.65,.5),(-1.7,1.6,-.5)): b=sm(b,sweep(q,[((x*.75,1.0,z*.8),.55),((x+.15,.45,z+.25),.40),((x+.55,.18,z+.35),.30)],.12),.12)
        b=sm(b,cap(p,(-2.4,.9,0),(-3.0,.55,.35),.35,.10),.15); b=np.maximum(b,-box(p-V(-.05,3.0,0),(.85,.75,.36),.02)); return np.maximum(b,-p[...,1])
    k.sdf(f,(-3.3,-.05,-2.6),(4.7,3.2,2.6),.075,9000,STONE,(1.05,1.03,.98))
def karakorum(k,lo):
    k.st=1; k.box(82,.5,64,0,0,0,PLAST,(.46,.50,.27)); W,D=78,60
    for a,b in(((-W/2,D/2),(-6,D/2)),((6,D/2),(W/2,D/2)),((-W/2,-D/2),(-6,-D/2)),((6,-D/2),(W/2,-D/2)),((-W/2,-D/2),(-W/2,-6)),((-W/2,6),(-W/2,D/2)),((W/2,-D/2),(W/2,-6)),((W/2,6),(W/2,D/2))): earthwall(k,a,b,5.2,3.0,.5,cren=False,slots=False)
    for x,z,ry in((0,D/2,0),(0,-D/2,np.pi),(-W/2,0,-np.pi/2),(W/2,0,np.pi/2)):
        k.push(x,.5,z,ry); k.st=2; [k.frus(5.4,6.4,4.6,5.2,7.2,s*5.4,0,0,EARTH,E3) for s in(-1,1)]; k.box(7.6,.8,4.2,0,5.0,0,WOOD,(.6,.4,.25)); k.box(6,4.8,.5,0,0,-1.2,WOOD,(.42,.24,.13)); k.box(.25,4.8,.7,0,0,-1.1,IRON,(.8,.6,.3)); k.pop(); k.push(x,7.2 if 0 else 6.3,z,ry); k.hall(8.6,3.8,3.0,0,0,0,n=3,plat=False); k.pop()
    k.st=1; k.box(4.4,.12,D-6,0,.5,0,PLAST,(.95,.78,.54)); k.box(W-6,.12,4.4,0,.5,0,PLAST,(.95,.78,.54))
    for x,z,r,a in((-27,-20,4.4,.2),(-15,-22,3.8,-.2),(-30,-9,3.6,.4),(-19,-11,4.2,0),(-29,19,3.9,.3),(-18,21,3.6,-.2),(-12,9.5,3.3,.2),(27,21,3.7,-.3)): k.ger(r,x,z,a,.5)
    for x,z,w,d,h,a in((20,-20,11,7,4.0,.05),(32,-21,8,6,3.4,0),(18,-9.5,8.5,6,3.4,.02),(31,-9,9.5,6.5,3.8,-.03),(31,9.5,8,6,3.4,0)): k.hall(w,d,h,x,.5,z,a,n=3,red=(.42,.20,.12),col=(.56,.54,.52))
    k.st=1; k.box(13,1.0,9,14,.5,15,STONE,(1,1,1)); k.box(11.4,.6,7.6,14,1.5,15,STONE,(.92,.92,.92)); k.st=2; k.push(13.2,2.1,15,-.5,1.18); tortoise(k); k.pop()
def zumurrud(k,lo):
    B,B2,B3=V(1.08,1.04,.98),V(.88,.84,.80),V(1.26,1.18,1.02); a8=np.pi/8; R=8.2; ap=R*np.cos(a8); H=10.4; sd=2*R*np.sin(a8)
    k.st=1; k.box(21,.6,21,0,0,0,STONE,(1,.97,.9)); k.lathe([(9.6,0),(9.6,.6),(0,.6)],0,.6,0,BRICK,B2,8,False,a8)
    k.st=2
    for i in range(8):
        k.push(0,1.2,0,i*TAU/8); k.push(0,0,ap)
        k.arch(sd,H,sd*.60,H*.52,H*.74,.55,BRICK,B,B2,(BRICK,B2*.94))
        [k.box(.46,H,.30,q*(sd/2-.20),0,.06,BRICK,B3) for q in(-1,1)]; k.box(sd,.34,.26,0,H*.80,.06,BRICK,B3); k.box(sd*.80,H*.11,.16,0,H*.845,.05,BRICK,B2)
        # 벽돌을 엇갈려 짠 마름모 무늬(하자르바프)
        for r in range(9):
            for c in range(5):
                if abs(c-2+.5*(r%2))*.62<sd*.27 and r*.72+.8<H*.58: k.push((c-2+.5*(r%2))*.62,.8+r*.72,-.50,0); k.quad((-.20,.24,.0),(0,0,.14),(.20,.24,0),(0,.48,.14),BRICK,B3,(0,0,1)); k.pop()
        [k.box(.40,.20,.24,-sd/2+.55+j*(sd-1.1)/8,H*.965,.08,BRICK,B3) for j in range(9)]
        k.pop(); k.pop()
    k.lathe([(R+.25,0),(R+.42,.30),(R+.42,.62),(R-.1,.62),(0,.62)],0,1.2+H,0,BRICK,B2,8,False,a8)
    k.push(0,1.2,ap+2.6); k.box(6.4,H*.82,5.4,0,0,-.4,BRICK,B*.98); k.push(0,0,2.32); k.arch(6.4,H*.82,2.9,H*.36,H*.60,.9,BRICK,B3*.92,B2); k.pop(); k.st=3; k.box(6.8,.4,5.8,0,H*.82,-.4,BRICK,B2); k.lathe([(2.2,0),(2.1,.6),(1.5,1.4),(.7,1.9),(0,2.1)],0,H*.82+.4,-.4,BRICK,B,20); k.pop()
    # 아홉 층 벌집(무카르나스) 돔
    k.st=3; y0=1.2+H+.62; n=9; hh=1.42
    for j in range(n):
        t=j/n; r0=7.0*(1-t)**.86+1.05; r1=7.0*max(0,1-(j+1)/n)**.86+1.05; y=y0+j*hh; m=16 if j<7 else 8; k.ord=j; k.lathe([(r0-.55,0),(r1-.55,hh)],0,y,0,BRICK,B2*.72,32)
        for i in range(m):
            a=(i+(j%2)*.5)/m*TAU; w=TAU/m*.5
            def F(u,v,a=a,w=w,r0=r0,r1=r1,y=y):
                q=(u*2-1); sh=np.where(v<.42,1.,np.sqrt(np.clip(1-((v-.42)/.60)**1.7,0,1))); th=a+q*w*sh*.985; bul=np.cos(q*1.45)*.55*(1-.45*v)+.10*np.sin(v*np.pi); r=(r0+(r1-r0)*v*1.02)-.30+bul*(.9 if r0>3 else .55); return np.stack([r*np.sin(th),y+v*hh*1.10,r*np.cos(th)],-1)
            k.grid(F,6 if not lo else 4,5 if not lo else 3,BRICK,B3 if (i+j)%2 else B)
    k.ord=9; y=y0+n*hh; k.cyl(1.25,1.15,1.0,0,y-.1,0,BRICK,B,16); [k.box(.34,.62,.10,1.2*np.sin(i/8*TAU),y+.1,1.2*np.cos(i/8*TAU),WOOD,(.12,.09,.07),i/8*TAU) for i in range(8)]; k.lathe([(1.35,0),(1.42,.35),(1.22,.95),(.75,1.45),(.28,1.75),(0,1.85)],0,y+.9,0,BRICK,B3,20); k.lathe([(.05,0),(.05,.6),(.17,.75),(.05,.92),(.05,1.2),(.12,1.32),(0,1.75)],0,y+2.7,0,IRON,(1.0,.72,.30),10)
def stupa(k,lo):
    k.push(0,0,0,0,1.055); P,Q=V(1.20,1.19,1.15),V(1.02,1.0,.95); BZ=V(.95,.62,.28)
    def ya(w,h,y,c,mat=PLAST):   # 모서리를 두 번 접은 아(亞)자 단
        for a,b in((1,.60),(.60,1),(.86,.80),(.80,.86)): k.box(w*a,h,w*b,0,y,0,mat,c)
    k.st=1; k.box(49,1.2,49,0,0,0,STONE,(.95,.93,.88)); k.box(46,1.6,46,0,1.2,0,BRICK,(.60,.66,.78)); k.box(44,.35,44,0,2.8,0,STONE,(1.1,1.08,1.02)); [k.box(5.4,.32,1.0,0,1.2+.32*i,24.4-i*.5,STONE,(1.05,1.03,.97)) for i in range(5)]
    k.st=2
    for i in range(23): [k.box(.34,1.25,.34,-21.6+i*1.963,3.1,s*21.6,STONE,(1.15,1.13,1.08)) for s in(-1,1) if not(s>0 and abs(i-11)<2)]; [k.box(.34,1.25,.34,s*21.6,3.1,-21.6+i*1.963,STONE,(1.15,1.13,1.08)) for s in(-1,1)]
    for s in(-1,1): k.box(43.2,.28,.22,0,3.9,-21.6,STONE,(1.1,1.08,1.02)); k.box(.22,.28,43.2,s*21.6,3.9,0,STONE,(1.1,1.08,1.02)); k.box(18.6,.28,.22,s*12.4,3.9,21.6,STONE,(1.1,1.08,1.02))
    y=3.15
    for w,h,c in((31,.9,P),(29.6,.5,Q),(27.6,3.0,P),(29,.5,Q),(30.4,.8,P),(27.6,.6,Q),(25.6,.5,P),(24,2.6,P),(25.4,.45,Q),(26.6,.75,P)): ya(w,h,y,c); y+=h
    for w,yy in((27.7,5.05),(24.1,10.45)):   # 면마다 작은 기둥
        for i in range(7):
            for f in range(4): k.push(0,0,0,f*np.pi/2); k.box(.42,2.0,.22,(i-3)*w*.60/6.6,yy,w/2+.02,PLAST,Q); k.pop()
    k.lathe([(11.6,0),(11.9,.5),(11.0,.9)],0,y,0,PLAST,Q,48)
    for i in range(24):   # 연꽃잎
        a=i/24*TAU
        def F(u,v,a=a): q=u*2-1; th=a+q*TAU/48*.96*np.sqrt(np.clip(1-v**2.2,0,1)); r=11.3+.75*np.sin(v*2.2)*np.cos(q*1.2)+.35*v; return np.stack([r*np.sin(th),y+.25+v*1.75,r*np.cos(th)],-1)
        k.grid(F,4,4,PLAST,P)
    y+=1.7; pr=[(9.2,0),(9.35,1.2),(9.8,3.6),(10.3,6.4),(10.55,8.6),(10.45,10.2),(9.8,11.7),(8.5,12.8),(6.6,13.5),(4.6,13.8)]; k.lathe(pr,0,y,0,PLAST,P,56)
    for q in np.linspace(1.0,11.2,7): r=np.interp(q,[a[1] for a in pr],[a[0] for a in pr]); k.lathe([(r+.02,-.16),(r+.13,-.10),(r+.13,.10),(r+.02,.16)],0,y+q,0,IRON,(.62,.55,.48),56)
    k.st=3; k.ord=0; y+=13.7; ya(7.0,.5,y,Q); ya(6.2,1.5,y+.5,P); ya(7.2,.45,y+2.0,Q); y+=2.4
    for i in range(13): k.ord=1+i//3; r=3.15-.145*i; k.lathe([(r-.16,0),(r+.12,.10),(r+.16,.32),(r+.02,.50),(r-.28,.60),(r-.30,.70)],0,y+i*.70,0,PLAST,P if i%2 else Q,32)
    y+=13*.70; k.ord=6; k.lathe([(1.0,0),(1.05,.4),(4.6,.55),(4.95,.75),(4.9,.95),(3.4,1.25),(1.6,1.7),(.95,1.95)],0,y,0,IRON,BZ,48); k.lathe([(.9,.42),(4.6,.54)],0,y,0,IRON,BZ*.6,48); 
    for i in range(36): a=i/36*TAU; k.lathe([(.05,.75),(.07,.45),(.17,.12),(.19,0),(0,.02)],4.72*np.sin(a),y-.22,4.72*np.cos(a),IRON,(1.05,.75,.32),6); k.box(.42,.85,.05,4.86*np.sin(a+.087),y-.28,4.86*np.cos(a+.087),IRON,BZ*.9,a+.087)
    k.ord=8; k.lathe([(.95,0),(1.15,.3),(.85,.6),(1.05,1.0),(1.25,1.8),(1.2,2.4),(.75,2.95),(.42,3.2),(.50,3.45),(.38,3.9),(.46,4.05),(.32,4.45),(.38,4.6),(.12,5.1),(.22,5.35),(0,5.8)],0,y+1.9,0,IRON,(1.12,.80,.34),20)
def ship(k,lo):
    L=34.; Wd=V(1.10,.86,.62); Dk=V(.72,.52,.36); n=26; m=12
    def sec(t):   # t 0=고물 1=이물. 반폭 · 갑판 높이 · 용골 높이
        b=5.4*(1-np.clip((t-.52)/.48,0,1)**2.3)*(1-.42*np.clip((.30-t)/.30,0,1)**1.7); d=3.0+3.4*np.clip((.26-t)/.26,0,1)**1.4+2.9*np.clip((t-.62)/.38,0,1)**1.7; q=-3.0+3.4*np.clip((t-.80)/.20,0,1)**1.6+2.3*np.clip((.10-t)/.10,0,1); return b,d,q
    def hull(u,v,s,o=0.):   # v 0=용골 1=뱃전, V자 바닥
        b,d,q=sec(u); y=q+(d-q)*v; w=b*np.clip(1.02*(1-(1-v)**1.75),0,1)**.80; lap=.055*((v*m)%1.); z=s*(w+lap*np.minimum(1,w*2)-o); return np.stack([(u-.5)*L+1.9*(v-.5)*np.clip((u-.8)/.2,0,1)-1.0*v*np.clip((.12-u)/.12,0,1),y,z],-1)
    k.st=1; k.box(26,.55,.55,0,-3.2,0,WOOD,Dk)
    for i in range(12):   # 칸막이 12장 = 13칸
        t=.10+.78*i/11; b,d,q=sec(t); x=(t-.5)*L; p=[hull(np.array([t]),np.array([v]),1,.12)[0] for v in np.linspace(0,.96,9)]; pts=p+[V(a[0],a[1],-a[2]) for a in p[::-1]]; c=V(x,(q+d)/2,0)
        for sg in(1,-1): k.add([c+V(sg*.10,0,0)]+[V(x+sg*.10,a[1],a[2]) for a in pts],[(sg,0,0)]*(len(pts)+1),[[0,j,j+1] if sg<0 else [0,j+1,j] for j in range(1,len(pts))],WOOD,Wd*.9)
    k.st=2
    for s in(1,-1):
        for j in range(m):
            v0,v1=j/m,(j+1)/m-1e-4
            k.grid(lambda u,v:hull(u,v0+(v1-v0)*v,s),n if not lo else 12,1,WOOD,Wd*(1.05-.10*(j%3)) if j>4 else V(1.5,1.4,1.2)*(1-.05*(j%2)),True)
            if (np.sign(s.__float__())>0): pass
        k.grid(lambda u,v:np.stack([(u-.5)*L+.95*np.clip((u-.8)/.2,0,1)-1.0*np.clip((.12-u)/.12,0,1),sec(u)[1]+v*.5-.18,s*(sec(u)[0]+.16)],-1),n,1,WOOD,Dk,True)
        for u in np.linspace(.06,.94,24): b,d,_=sec(u); x=(u-.5)*L+.95*np.clip((u-.8)/.2,0,1)-1.0*np.clip((.12-u)/.12,0,1); k.beam((x,d+.2,s*(b+.05)),(x,d+1.05,s*(b+.05)),.07,WOOD,Dk,5)
        U=np.linspace(.06,.94,20)
        for a,b_ in zip(U,U[1:]): f=lambda u:((u-.5)*L+.95*np.clip((u-.8)/.2,0,1)-1.0*np.clip((.12-u)/.12,0,1),sec(u)[1]+1.08,s*(sec(u)[0]+.05)); k.beam(f(a),f(b_),.09,WOOD,Dk,5)
    k.grid(lambda u,v:np.stack([(.03+u*.94-.5)*L,sec(.03+u*.94)[1]-.15+0*v,(v*2-1)*sec(.03+u*.94)[0]*.98],-1)[...,:],n,6,WOOD,Wd*1.05); k.N[-1][:]=(0,1,0); T=k.T[-1]; k.T[-1]=T[:,[0,2,1]]; k.T.append(T); 
    k.grid(lambda u,v:hull(0*u+.0,v,1)*V(1,1,0)+np.stack([0*u,0*u,(u*2-1)*np.abs(hull(0*u,v,1)[...,2])],-1),6,6,WOOD,V(.72,.36,.24),True); k.grid(lambda u,v:hull(0*u+1.,v,1)*V(1,1,0)+np.stack([0*u,0*u,(u*2-1)*np.abs(hull(0*u+1.,v,1)[...,2])],-1),4,6,WOOD,V(.72,.36,.24),True)
    k.box(7.0,2.2,6.0,-11.2,5.2,0,WOOD,V(.95,.55,.36)); k.box(7.8,.25,7.0,-11.2,7.4,0,WOOD,Dk); [k.box(.9,1.1,.12,-13.4+i*1.5,5.9,s*3.02,WOOD,(.16,.10,.07)) for i in range(4) for s in(-1,1)]; k.box(3.4,1.4,4.4,1.8,2.95,0,WOOD,Wd*.9); k.box(1.4,3.4,.32,-17.6,-2.4,0,WOOD,Dk); k.beam((-17.4,1.0,0),(-16.2,6.8,0),.16,WOOD,Dk)
    k.st=3
    def mast(x,h,r,rk,w,sh,o):
        k.ord=o; k.beam((x,2.4,0),(x+rk*h,2.4+h,0),r,WOOD,V(.95,.70,.48),12,r*.6); y0=5.6; nb=9; a=.42
        def S(u,v): f=(v-.36)*w*(1-.30*u**2.2); bow=1.05*np.sin(np.pi*np.clip(v,0,1))*(.55+.45*np.sin(np.pi*u)); s_=.10*np.abs(np.sin(u*nb*np.pi)); X=x+rk*(y0+u*sh)+.45+bow+s_; return np.stack([X-0*np.sin(a)*f-f*np.sin(a),y0+u*sh+v*1.3*u,f*np.cos(a)],-1)
        k.grid(S,nb*3 if not lo else nb,10 if not lo else 4,FELT,V(1.98,1.62,1.06),True)
        for i in range(nb+1): p=S(np.full(5,i/nb),np.linspace(-.02,1.02,5)); [k.beam(q0+V(.10,0,0),q1+V(.10,0,0),.085,WOOD,V(.80,.58,.36),5) for q0,q1 in zip(p,p[1:])]
        for i in range(1,nb+1): p=S(np.array([i/nb]),np.array([1.]))[0]; k.beam(p,(x-7.4 if x>-9 else x-3.5,5.4,2.4),.028,FELT,(1.2,1.0,.75),3)
        t=V(x+rk*h,2.4+h,0); k.grid(lambda u,v:np.stack([t[0]-u*3.4,t[1]+.5-v*.8*(1-u*.6)+.28*np.sin(u*6),t[2]+.35*np.sin(u*7)],-1),8,2,SILK,V(.75,.08,.05),True)
        for s in(1,-1): [k.beam(t-V(0,1.2,0),(x-1.6+q*2.2,3.5,s*sec(np.clip((x+q*2)/L+.5,0,1))[0]*1.0),.035,FELT,(.9,.75,.5),3) for q in range(3)]
    mast(1.6,22,.42,.015,11.5,14.2,1); mast(11.2,15.5,.32,.06,7.6,9.0,3); mast(-10.6,12.5,.24,-.02,5.0,5.8,5)
# ── 성 4종(포위전에 나오는 도시. 지역마다 다른 성벽의 모양만 보인다) ──
def city_cn(k,lo):
    k.st=1; k.box(68,.6,54,0,0,0,PLAST,(.66,.58,.42)); W,D=62,48
    for a,b in(((-W/2,D/2),(-7,D/2)),((7,D/2),(W/2,D/2)),((-W/2,-D/2),(W/2,-D/2)),((-W/2,-D/2),(-W/2,D/2)),((W/2,-D/2),(W/2,D/2))): earthwall(k,a,b,9,5,.6,BRICK,V(.56,.68,.86),cw=1.5,slots=False)
    k.push(0,.6,D/2); k.st=2; k.frus(17,10,14.6,8,10.5,0,0,0,BRICK,V(.60,.72,.90)); k.push(0,0,4.9); k.arch(8,8,4.4,3.6,6,1.2,BRICK,V(.66,.78,.95)); k.pop(); k.hall(12,6,4.2,0,10.5,0,n=4,plat=False,rh=2.4); k.hall(9,4.4,3.2,0,16.2,0,n=3,plat=False,rh=3.4); k.pop()
    for x in(-1,1):
        for z in(-1,1): k.push(x*W/2,.6,z*D/2); k.st=2; k.frus(9.5,9.5,8,8,10.5,0,0,0,BRICK,V(.60,.72,.90)); k.hall(6.4,6.4,3.6,0,10.5,0,n=2,plat=False,rh=3.6); k.pop()
    for x,z,w,d,h in((-16,6,12,7,4.4),(14,8,13,7,4.4),(0,-9,17,9,6.4),(-20,-11,9,6,4),(20,-10,9,6,4)): k.hall(w,d,h,x,.6,z,0)
def city_isl(k,lo):
    k.st=1; k.lathe([(37,0),(36,.8),(0,.8)],0,0,0,PLAST,(.86,.72,.48),40); n=10; P=[(33*np.sin((i+.5)/n*TAU),27*np.cos((i+.5)/n*TAU)) for i in range(n)]
    for i in range(n):
        if i!=n-1: earthwall(k,P[(i+1)%n],P[i],8.4,3.6,.8,cw=1.4)
    for p in P: k.lathe([(3.9,0),(3.2,10.4),(3.6,10.7),(3.6,11.6),(0,11.6)],p[0],.8,p[1],EARTH,E3,18)
    k.push(0,.8,26); gate(k,17,10.5,6); k.pop(); k.push(-4,.8,-4); k.box(16,8,14,0,0,0,BRICK,(1,1,1)); k.push(0,0,7.05); k.arch(9,10.5,5,5,8,1.6,BRICK,(1.06,1.04,1)); k.pop(); k.box(9,1.0,.2,0,9.2,7.15,GLAZE,(1,1,1)); k.st=2; k.lathe([(6,0),(6,2.4)],0,8,0,BRICK,(1,1,1),24); k.lathe([(6.02,.5),(6.02,1.6)],0,8,0,GLAZE,(1,1,1),24); k.st=3; k.lathe([(6.1,0),(6.35,1.4),(5.9,3.4),(4.6,5.4),(2.4,7.2),(.6,8.2),(0,8.7)],0,10.4,0,BRICK,(1.18,1.12,1.02),28); k.pop()
    k.st=2; k.lathe([(2.5,0),(1.5,24),(2.2,25),(2.2,26),(1.3,26),(1.2,29),(0,31)],13,.8,-8,BRICK,(1.05,1.0,.94),18); k.lathe([(1.86,0),(1.80,1.2)],13,16,-8,GLAZE,(1,1,1),18)
    r=np.random.default_rng(5); [flat(k,r.uniform(5,8),r.uniform(3,5),r.uniform(5,7),x,.8,z,r.uniform(-.3,.3),col=V(1,.96,.9)*r.uniform(.86,1.08)) for x,z in((-20,10),(-12,14),(16,12),(24,2),(22,-10),(-22,-6),(-16,-16),(4,-20),(10,4),(4,16))]
def city_rus(k,lo):
    k.st=1; n=12; k.lathe([(40,0),(35,4.4),(31,4.6),(28,1.0),(0,1.0)],0,0,0,PLAST,(.40,.42,.22),44,fold=lambda t:1+.03*np.sin(t*5)); k.st=2; r=np.random.default_rng(2); m=110 if not lo else 60
    for i in range(m):
        a=(i+.5)/m*TAU
        if abs(((a+np.pi)%TAU)-np.pi)<.13: continue
        h=6.4+r.uniform(-.25,.25); k.lathe([(TAU*32.6/m*.52,0),(TAU*32.6/m*.50,h),(0,h+1.4)],32.6*np.sin(a),4.0,32.6*np.cos(a),WOOD,V(.86,.70,.54)*r.uniform(.82,1.1),6)
    for a in(-.16,.16,1.3,2.35,np.pi,-2.35,-1.3): x,z=32.6*np.sin(a),32.6*np.cos(a); k.push(x,3.6,z,a); k.box(6,11,6,0,0,0,WOOD,V(.80,.62,.46)); k.box(7,1.9,7,0,11,0,WOOD,V(.68,.50,.36)); k.st=3; k.frus(8.4,8.4,.2,.2,6.4,0,12.9,0,WOOD,V(.46,.34,.26)); k.st=2; k.pop()
    k.box(6.4,8.5,3,0,3.6,33,WOOD,V(.66,.48,.34)); k.box(3.6,5.4,.4,0,3.6,34.6,WOOD,V(.30,.19,.12))
    k.push(0,1,-3); W=V(1.25,1.23,1.17); k.box(15,11,13,0,0,0,PLAST,W)
    for f in range(4): k.push(0,0,0,f*np.pi/2); w,d=((15,6.5) if f%2==0 else (13,7.5)); [k.push(q*w/3,0,d+.05) or k.arch(w/3,11,w/3*.72,7.4,9.6,.35,PLAST,W*1.02,W,(PLAST,W*.93)) and k.pop() for q in(-1,0,1)]; k.pop()
    k.st=3; [k.lathe([(6.0*q,0),(5.0*q,1.0),(3.0*q,1.9),(0,2.2)],x,11,z,IRON,(.45,.50,.46),16) for x,z,q in((0,0,1.4),)]
    for x,z,q in((0,0,1.),(-4.6,-3.8,.62),(4.6,-3.8,.62),(-4.6,3.8,.62),(4.6,3.8,.62)): k.lathe([(2.2*q,0),(2.2*q,5.4*q)],x,11.8,z,PLAST,W,18); k.lathe([(2.3*q,0),(2.75*q,.9*q),(2.8*q,1.8*q),(2.2*q,3.0*q),(1.0*q,4.2*q),(.25*q,5.2*q),(.06,6.2*q),(0,6.4*q)],x,11.8+5.4*q,z,IRON,(1.25,.86,.30),24)
    k.pop(); [k.hall(8,5.6,3.4,x,1,z,a,red=(.50,.34,.22),col=(.55,.40,.28),n=2,plat=False) for x,z,a in((-19,8,.4),(18,9,-.4),(-19,-10,-.5),(19,-9,.5),(-9,18,.1),(10,18,-.1),(0,-22,0))]
def city_fort(k,lo):
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z*1.15); h=26*(1-ss(9,36,r))**.8+2.2*np.sin(x*.32+1)*np.cos(z*.38)+1.3*np.sin(x*.8+z*.6)+.7*np.sin(x*1.7-z*1.3+y*.6); an=np.arctan2(z,x); h=h+2.4*np.abs(np.sin(an*5+1.5*np.sin(r*.12)))*ss(34,18,r)*ss(6,14,r); return np.maximum((y-np.minimum(h,23.5+.0*x))*.62,-y)
    k.st=1; k.sdf(f,(-38,-.5,-34),(38,28,34),.9,9000 if not lo else 1800,STONE,lambda v,n:np.tile(V(.62,.58,.54),(len(v),1))*(.8+.5*np.clip(n[:,1:2],0,1))); k.push(0,22.6,0)
    P=[(-10,7),(9,8),(12,-4),(2,-9),(-11,-5)]
    for i in range(5): earthwall(k,P[(i+1)%5],P[i],6,2.2,-1.,STONE,V(1.05,1.0,.92),cw=1.1,slots=False)
    k.st=2; [k.lathe([(2.6,0),(2.2,10),(2.6,10.4),(2.6,11.4),(0,11.4)],p[0],-2,p[1],STONE,V(1.1,1.05,.96),16) for p in P]; k.box(8,9,6,0,-1,-1,STONE,V(1.02,.98,.9)); k.st=3; k.lathe([(3.2,0),(3.3,.8),(2.6,2.2),(1.0,3.2),(0,3.5)],0,8,-1,BRICK,(1.1,1,.9),20); k.pop()
LIST=dict(afrasiab=afrasiab,karakorum=karakorum,zumurrud=zumurrud,stupa=stupa,ship=ship,cn=city_cn,isl=city_isl,rus=city_rus,fort=city_fort)
def split(P,N,T,A,mx,it):   # 긴 변을 반으로 갈라 AO 가 고르게 앉게 한다. 이웃 삼각형의 같은 변도 함께 갈라 틈이 없다
    for _ in range(it):
        E=np.stack([T,T[:,[1,2,0]]],-1); l=ln(P[E[...,0]]-P[E[...,1]]); k=l.argmax(1); r=np.arange(len(T)); big=l[r,k]>mx
        if not big.any(): break
        # 자리 기준으로 같은 변이 갈리도록: 변의 길이만 보고 정한다
        t=T[big]; k=k[big]; q=np.arange(len(t)); a,b,c=t[q,k],t[q,(k+1)%3],t[q,(k+2)%3]; e=np.sort(np.stack([a,b],1),1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel(); n0=len(P); P=np.concatenate([P,(P[u[:,0]]+P[u[:,1]])/2]); n=N[u[:,0]]+N[u[:,1]]; N=np.concatenate([N,n/np.maximum(ln(n)[:,None],1e-9)]); A=[np.concatenate([x,x[u[:,0]]]) for x in A]; m=n0+inv; T=np.concatenate([T[~big],np.stack([a,m,c],1),np.stack([m,b,c],1)])
    return P,N,T,A
idx=[]; OUT={}; ONLY=sys.argv[1:]
for nm,fn in LIST.items():
    if ONLY and nm not in ONLY: continue
    for lo in(0,1):
        k=K(); fn(k,lo)
        if lo:   # 지도용: 화면에서 1px 도 안 되는 조각은 뺀다
            sz=max(np.abs(p).max() for p in k.P); keep=[i for i,p in enumerate(k.P) if np.ptp(p,0).max()>sz*.030]; o_=np.cumsum([0]+[len(p) for p in k.P]); q=0; Tn=[]; m_={}
            for i in range(len(k.P)): m_[i]=None
            for i in keep: m_[i]=q; q+=len(k.P[i])
            st=np.concatenate([np.full(len(p),i) for i,p in enumerate(k.P)]); sh=np.array([(-1 if m_[i] is None else m_[i]-o_[i]) for i in range(len(k.P))]); T_=np.concatenate(k.T); g=st[T_[:,0]]; ok=np.isin(g,keep); k.T=[T_[ok]+sh[g[ok]][:,None]]; [setattr(k,a,[getattr(k,a)[i] for i in keep]) for a in 'PNMCSO']
        P,N,T=np.concatenate(k.P),np.concatenate(k.N),np.concatenate(k.T); A=[np.concatenate(x) for x in(k.M,k.C,k.S,k.O)]; f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); T=T[ln(f)>1e-7]; f=f[ln(f)>1e-7]; fl=(f*N[T].sum(1)).sum(1)<0; T[fl]=T[fl][:,[0,2,1]]
        R=np.hypot(P[:,0],P[:,2]).max(); H=P[:,1].max(); size=max(R,H); P,N,T,A=split(P,N,T,A,size*(.20 if lo else .055),7)
        key=np.concatenate([np.round(P/size*20000),np.round(N*60),A[0][:,None],np.round(A[1]*60),A[2][:,None],A[3][:,None]],1).astype(np.int32); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P,N=P[first],N[first]; A=[x[first] for x in A]; T=inv[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
        M=dict(v=P,n=N,t=T); g=min(0,P[:,1].min()); M2=dict(v=P-V(0,g,0) if nm!='ship' else P+V(0,400,0),n=N,t=T); o=ao(M2,size*.16,96,size*3); mxo=max(1,A[3][A[2]==3].max() if (A[2]==3).any() else 1); by=P[:,1]
        # 3단계의 차례: 지정(ord)이 있으면 그 순서, 없으면 높이
        t0=np.where(A[2]==3,A[3]/mxo if A[3].max()>0 else (by-by[A[2]==3].min())/max(1e-6,np.ptp(by[A[2]==3])) if (A[2]==3).any() else 0,0); y2=by[A[2]==2]; n=len(P); wide=n>65535
        B=np.zeros(n,dtype=[('p','<i2',3),('m','u1'),('s','u1'),('n','i1',3),('t','u1'),('c','u1',3),('o','u1')]); B['p']=np.round(P/size*32000); B['m']=A[0]; B['s']=A[2]; B['n']=np.round(np.clip(N,-1,1)*127); B['t']=np.round(np.clip(t0,0,1)*255); B['c']=np.round(np.clip(A[1]/2,0,1)**.5*255); B['o']=o
        t=T.astype('<u4' if wide else '<u2'); idx.append(dict(id=nm,lo=lo,n=n,i=int(t.size),w=int(wide),size=round(float(size),3),R=round(float(R),2),H=round(float(H),2),y0=round(float(P[:,1].min()),2),lo2=round(float(y2.min()),2),hi2=round(float(y2.max()),2))); OUT[nm,lo]=(idx.pop(),B.tobytes()+t.tobytes()); print(OUT[nm,lo][0])
def write(fn,keys):
    b=b'';I=[]
    for q in keys: I.append(OUT[q][0]); b+=OUT[q][1]; b+=b'\0'*((-len(b))%4)
    h=json.dumps(I).encode(); h+=b' '*((-len(h))%4); open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','mon',fn),'wb').write(struct.pack('<I',len(h))+h+b); print(fn,len(b))
if not ONLY: write('map.bin',[(n,1) for n in LIST])                        # 지도 위: 아홉 개를 한 파일로
[write(n+'.bin',[(n,0)]) for n in list(LIST)[:5] if (n,0) in OUT]            # 3D 장면: 유적마다 따로 받는다
