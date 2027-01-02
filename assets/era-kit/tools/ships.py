# 배. 뱃머리 = +x, 물금 y=0, 단위 m. A = 돛을 올린다 · B = 노를 내놓는다
from kitforge import *
def planks(k,pos,n,m,cols,mat=WOOD,lap=.03,both=True,out=None):   # 널을 한 줄씩 겹쳐 붙인 뱃전. pos(u,v,s,바깥으로 띄움)
    for s in(1,-1):
        for j in range(m):
            v0,v1=j/m,(j+1)/m; c=cols(j) if callable(cols) else cols
            k.surf(lambda u,w:pos(u,v0+(v1-v0)*w,s,lap*(1-w)),n,1,mat,c,lambda v:np.stack([0*v[:,0],0*v[:,0]-.15,np.sign(v[:,2]+1e-9)],-1))
            if not k.lo and lap>.02: k.surf(lambda u,w:pos(u,np.full(u.shape,v0),s,lap*w),n,1,mat,V(c)*.6,(0,-1,0))
def rope(k,a,b,r=.02,c=(.75,.62,.44),sag=0.,n=5):
    a,b=V(a),V(b); n=2 if k.lo else (n if sag else 2); k.tb([a+(b-a)*t-V(0,sag*4*t*(1-t),0) for t in np.linspace(0,1,n)],r*(1.5 if k.lo else 1),4,FELT,c)
def squaresail(k,x,y,h,w0,w1,bulge,cols,st=SAIL_A,nu=None):   # 네모 돛. +x 로 부푼다. cols(z 비율) → 색·편색 여부
    nu=nu or (12 if not k.lo else 6); nv=8 if not k.lo else 3; k.st=st; k.wt=lambda v:np.clip(np.sin(np.clip((v[:,1]-y)/h,0,1)*np.pi),0,1)
    for i in range(nu):
        c,t=cols(i); F=lambda u,q,i=i:(lambda z,v:np.stack([x+bulge*(1-(2*z-1)**2*.75)*np.sin(np.pi*(.10+.82*v))**.9-.25*(1-v)*0,y+h*v-.35*(1-(2*z-1)**2)*0+.45*(1-v)*(1-(2*z-1)**2),(z-.5)*lerp(w0,w1,v)],-1))((i+u)/nu,q); k.surf(F,2 if not k.lo else 1,nv,FELT+(TEAM if t else 0),c,(1,0,0))
    k.wt=0.
# ───────── 바이킹 배 ───────── 곡스타 배(길이 23.8m, 너비 5.1m, 한쪽 널 16줄 · 노 16자루 · 방패 32장)를 본떴다
def longship(k):
    L=23.8; n=30 if not k.lo else 12; m=16 if not k.lo else 5; OAK=V(.80,.56,.36)
    def env(u): a=np.abs(2*u-1); return a
    half=lambda u:2.52*np.clip(1-env(u)**2.5,0,1)**.62
    sheer=lambda u:1.10+.30*env(u)**2+2.55*ss(.66,1.0,env(u))**2.0
    keel=lambda u:-.92+.25*env(u)**2+3.05*ss(.74,1.0,env(u))**1.9
    X=lambda u:(u-.5)*L
    def pos(u,v,s,o): b,d,q=half(u),sheer(u),keel(u); y=q+(d-q)*v; w=b*np.clip(1-(1-v)**1.9,0,1)**.74; fl=.10*b*ss(.6,1,v); return np.stack([X(u)+0*v,y,s*(w*.97+fl*.3+o+.035)],-1)
    k.st=1; planks(k,pos,n,m,lambda j:OAK*(1.06-.09*(j%3))*(.78 if j<m*.45 else 1),lap=.045)
    for s in(1,-1):    # 뱃전 윗널과 안쪽
        U=np.linspace(.03,.97,n+1); P=pos(U,np.ones(n+1),s,.0); k.tb(P,.062,6,WOOD,OAK*.72); k.surf(lambda u,w:pos(.03+.94*u,.60+.40*w,s,-.09),n,2,WOOD,OAK*.66,(0,0,-s))
    for e in(1,-1):    # 이물과 고물의 기둥: 높이 말려 올라간다
        u=np.linspace(.86,1,7) if e>0 else np.linspace(.14,0,7); P=[V(X(a),keel(a)-.03,0) for a in u]; x,y=P[-1][0],P[-1][1]; P+=[V(x+e*.07,y+.80,0),V(x+e*.16,y+1.62,0),V(x+e*.42,y+2.55,0)]; k.tb(P,[.10,.11,.12,.13,.14,.15,.15,.14,.12,.10],8,WOOD,OAK*.80)
        x,y=x+e*.42,y+2.55
        if e<0: th=np.linspace(0,TAU*1.35,18 if not k.lo else 8); k.tb([(x+.36-.36*np.cos(a)*(1-a/11),y+.36*np.sin(a)*(1-a/11),0) for a in th],np.linspace(.10,.035,len(th)),7,WOOD,OAK*.86)
        else:          # 용머리
            f=lambda p:sm(sm(sweep(p,[((x-.02,y-.25,0),.12),((x+.02,y+.18,0),.13),((x+.26,y+.44,0),.135)],.06),sm(cap(p,(x+.28,y+.50,0),(x+.78,y+.40,0),.115,.060),cap(p,(x+.30,y+.36,0),(x+.70,y+.22,0),.070,.034),.01),.05),sweep(abz(p),[((x+.20,y+.56,.07),.045),((x+.05,y+.78,.11),.030),((x-.10,y+.86,.10),.010)],.02),.03)
            k.sd(f,(x-.3,y-.4,-.25),(x+.9,y+.95,.25),.030,1100,WOOD,lambda v,n:np.where((ln(np.stack([v[:,0]-x-.40,v[:,1]-y-.53,np.abs(v[:,2])-.095],-1))<.045)[:,None],V(1.7,1.2,.4),np.where((v[:,1]<y+.36)&(v[:,0]>x+.32)&(v[:,1]>y+.30),1,0)[:,None]*V(.9,.12,.08)+np.where((v[:,1]<y+.36)&(v[:,0]>x+.32)&(v[:,1]>y+.30),0,1)[:,None]*OAK*.92),.055)
            for i in range(4 if not k.lo else 0): k.tb([(x-.10-.03*i,y+.10-.22*i,0),(x-.30-.03*i,y+.16-.22*i,0)],[.05,.01],5,WOOD,OAK*.7)
    k.st=2; k.surf(lambda u,w:np.stack([X(.06+.88*u),.42+.62*ss(.72,1.,env(.06+.88*u))**1.5,(w*2-1)*half(.06+.88*u)*.84],-1),n,4 if not k.lo else 1,WOOD,OAK*1.12)     # 마루널
    for i in range(16):
        x=X(.155+.69*i/15); u=.155+.69*i/15; b=half(u); k.box(.26,.07,b*1.55,x,.80,0,WOOD,OAK*.9) if (not k.lo or i%3==0) else None
        if i%2==0 and not k.lo:    # 궤짝에 앉은 사람 대신 바닷물 궤짝
            for s in(1,-1): k.box(.40,.30,.34,x+.35,.43,s*b*.55,WOOD,OAK*(.75+.1*(i%4)))
    # 방패: 노랑과 검정이 번갈아, 반씩 겹친다. 편 색을 입히면 노란 쪽이 바뀐다
    N=32; k.st=2
    for s in(1,-1):
        for i in range(N if not k.lo else 16):
            u=.13+.74*(i+.5)/(N if not k.lo else 16); p=pos(np.array([u]),np.array([.93]),s,.10)[0]; q=pos(np.array([u+.01]),np.array([.93]),s,.10)[0]; tx=(q-p)/np.linalg.norm(q-p); nr=np.cross(tx,V(0,1,0))*s*-1; nr=nr*np.sign(nr[2]*s); nr=nr+V(0,.10,0); R=.47; yl=i%2==0; p=p+nr*(.02+.035*(i%2))
            k.lx([(.10,.055),(R,.030),(R,0)] if not k.lo else [(0,.05),(R,.03)],p,nr,LEATH+(TEAM if yl else 0),(1.75,1.55,1.15) if yl else (.12,.11,.11),16 if not k.lo else 12); k.lx([(0,.12),(.07,.105),(.10,.05)],p,nr,IRON,(.85,.84,.82),8) if not k.lo else None
    # 키: 오른쪽(스티어보드)
    k.st=2; p=pos(np.array([.11]),np.array([.9]),1,.16)[0]; k.tb([p+V(.12,.95,.02),p+V(.05,.2,.03),p+V(-.14,-1.0,.03)],[.05,.065,.06],7,WOOD,OAK*.8); k.frus(.14,.08,.50,.10,1.7,p[0]-.16,p[1]-2.55,p[2]+.03,WOOD,OAK*.8); k.tb([p+V(.10,.85,0),p+V(.10,.95,-1.0)],.035,6,WOOD,OAK*.9)
    # 돛대와 돛
    mx=.2; k.box(1.5,.36,.9,mx,.30,0,WOOD,OAK*.75); k.tb([(mx,.3,0),(mx,6,0),(mx,12.6,0)],[.17,.15,.09],10,WOOD,V(.95,.70,.46)); k.lathe([(0,0),(.12,.05),(.05,.16),(0,.2)],mx,12.6,0,BRZ,(1.1,.78,.36),8)
    k.st=OPT_A; k.tb([(mx+.22,11.6,-5.5),(mx+.24,11.75,0),(mx+.22,11.6,5.5)],[.07,.11,.07],8,WOOD,V(.95,.70,.46)); squaresail(k,mx+.28,2.7,8.9,10.6,10.8,1.55,lambda i:((1.9,1.78,1.5),False) if i%2 else ((1.5,1.35,1.2),True)); k.st=OPT_A
    for s in(1,-1): rope(k,(mx+.28,2.75,s*5.3),(-6.2,1.5,s*2.1),.022); rope(k,(mx+.22,11.6,s*5.4),(-7.6,1.6,s*1.8),.018)
    k.st=NOT_A; k.tb([(-5.2,2.62,-.3),(.3,2.75,0),(5.4,2.62,.3)],[.07,.11,.07],8,WOOD,V(.95,.70,.46)); k.sd(lambda p:cap(p,(-5.0,2.45,-.28),(5.2,2.45,.28),.20,.20)-.03*np.sin(p[...,0]*7)-.015*np.sin(np.arctan2(p[...,2],p[...,1]-2.45)*6),(-5.4,2.0,-.8),(5.6,2.9,.8),.07,800,FELT+TEAM,(1.6,1.45,1.25),.14)
    k.st=2
    for q in(1,-1): rope(k,(mx,12.3,0),(X(.97 if q>0 else .03),sheer(np.array(.97))+.2,0),.022)
    for s in(1,-1): [rope(k,(mx,12.0,0),(mx-.5-i*.55,1.25,s*2.45),.018) for i in range(3)]
    # 노
    k.st=OAR
    for s in(1,-1):
        for i in range(16): u=.155+.69*i/15; oar(k,pos(np.array([u]),np.array([.80]),s,.06)[0],s,4.3,-.28,.9,OAK*1.15,.155)
    k.st=4
def oar(k,p,s,out,dip,inn,col,bw=.14,r=.034):   # 놋구멍 p 에서 바깥으로 뻗는 노. 움직임 무게 = 놋구멍에서 떨어진 거리/끝
    a=p+V(0,-dip*.0+.24*inn/.9,-s*inn*.9); z=s*out*.965; drop=-p[1]+dip; b=p+V(0,drop,z); L=np.linalg.norm(b-p); sgn=lambda v:np.clip((v[:,2]-p[2])*s/abs(z),-.3,1)*.999; k.wt=lambda v:.25+.75*sgn(v) ; d=(b-p)/L; c=p+d*(L*.80)
    if k.lo: w=V(r*2.6,0,0); k.add([a-w*.5,a+w*.5,c+w*.5,c-w*.5],[(0,1,0)]*4,[[0,1,2],[0,2,3]],WOOD,col); w2=V(bw*1.25,0,0); k.add([c-w2*.5,c+w2*.5,b+w2*.6,b-w2*.6],[(0,1,0)]*4,[[0,1,2],[0,2,3]],WOOD,V(col)*1.1)
    else:
        k.tb([a,c],[r*.9,r],5,WOOD,col); u=V(0,d[2]*s,-d[1]*s)*.018; w2=V(bw*.55,0,0); w3=V(bw*.72,0,0)
        k.add([c-w2*.3+u,c+w2*.3+u,b+w3+u*.4,b-w3+u*.4],[u/.018]*4,[[0,1,2],[0,2,3]],WOOD,V(col)*1.1); k.add([c-w2*.3-u,c+w2*.3-u,b+w3-u*.4,b-w3-u*.4],[-u/.018]*4,[[0,1,2],[0,2,3]],WOOD,V(col)*1.1)
    k.wt=0.
# ───────── 삼단노선 ───────── 복원선 올림피아스(길이 36.9m, 너비 5.5m, 노 170자루 = 62·54·54)를 본떴다
def trireme(k):
    L=34.6; n=34 if not k.lo else 12; m=9 if not k.lo else 3; PN=V(.98,.72,.48); DK=V(.30,.22,.17); RED=V(.62,.16,.09)
    env=lambda u:np.abs(2*u-1); X=lambda u:(u-.5)*L
    half=lambda u:1.86*np.clip(1-env(u)**3.2,0,1)**.60; sheer=lambda u:1.55+.10*env(u)**2+.95*ss(.80,1,u)**1.6+2.1*ss(.24,0.,u)**1.7; keel=lambda u:-1.12+.55*ss(.9,1.,u)+2.7*ss(.17,0.,u)**1.7
    def pos(u,v,s,o): b,d,q=half(u),sheer(u),keel(u); return np.stack([X(u)+.5*(1-v)*ss(.95,1,u)*0,q+(d-q)*v,s*(b*np.clip(1-(1-v)**2.3,0,1)**.62+o+.03)],-1)
    k.st=1; planks(k,pos,n,m,lambda j:DK*(1-.12*(j%2)) if j<m*.46 else PN*(1.03-.07*(j%3)),lap=.012)
    for s in(1,-1):
        U=np.linspace(.02,.98,n+1); k.tb(pos(U,np.ones(n+1),s,.02),.07,6,WOOD,RED); k.tb(pos(U,np.full(n+1,.56),s,.03),.055,6,WOOD,DK*.9)
        # 이물의 눈: 대리석 눈
        p=pos(np.array([.955]),np.array([.66]),s,.05)[0]; q=pos(np.array([.94]),np.array([.66]),s,.05)[0]; t=(p-q)/np.linalg.norm(p-q); nr=np.cross(t,V(0,1,0)); nr*=np.sign(nr[2]*s); [k.lx([(0,h),(r,h-.01),(r,0)],p,nr,PLAST,c,14) for r,h,c in((.26,.03,(1.75,1.7,1.6)),(.16,.045,(.62,.12,.07)),(.08,.055,(.05,.05,.06)))]
    # 충각: 청동 세 날
    x=X(1.)-.35; BZ=V(.95,.66,.32)
    k.sd(lambda p:sm(cap(p,(x-1.6,-.42,0),(x+1.35,-.30,0),.34,.17),cap(p,(x-.5,.55,0),(x+.3,-.1,0),.20,.20),.25),(x-2.0,-.95,-.5),(x+1.7,.9,.5),.075,700,BRZ,BZ,.13)
    for y in(-.48,-.30,-.12): k.frus(.95,.40,.95,.40,.055,x+1.35,y-.028,0,IRON,BZ*1.1) if 0 else k.add([(x+.55,y+.05,-.22),(x+.55,y+.05,.22),(x+1.95,y+.012,.24),(x+1.95,y+.012,-.24),(x+.55,y-.05,-.22),(x+.55,y-.05,.22),(x+1.95,y-.012,.24),(x+1.95,y-.012,-.24)],[(0,1,0)]*4+[(0,-1,0)]*4,[[0,1,2],[0,2,3],[4,5,6],[4,6,7],[3,2,6],[3,6,7],[1,2,6],[1,6,5],[0,3,7],[0,7,4]],BRZ,BZ*1.15)
    k.frus(.10,.50,.10,.50,.62,x+1.92,-.60,0,BRZ,BZ*1.1)
    # 이물 기둥과 고물의 부채 장식(아플라스톤)
    k.tb([(x+.05,.3,0),(x+.28,1.5,0),(x+.20,2.5,0),(x-.10,3.15,0),(x-.45,3.35,0)],[.17,.17,.15,.13,.07],8,WOOD,RED)
    sx=X(0.); k.tb([(sx+2.2,-.55,0),(sx+.7,.9,0),(sx+.0,2.4,0),(sx-.10,3.9,0)],[.12,.15,.16,.13],8,WOOD,PN*.8)
    for i in range(5): a=.10+i*.17; k.tb([(sx-.10+.05*i,3.7,(i-2)*.05),(sx+.0+.16*i,4.8-.08*i,(i-2)*.10),(sx+.7+.32*i,5.5-.26*i,(i-2)*.14),(sx+1.5+.34*i,5.45-.42*i,(i-2)*.16)],[.10,.095,.07,.02],6,WOOD,RED if i%2 else PN)
    # 노걸이 상자(파렉세이레시아) · 갑판과 기둥
    k.st=2; x0,x1=X(.125),X(.895); zz=2.55
    for s in(1,-1):
        k.box(x1-x0,.34,.10,(x0+x1)/2,1.52,s*zz,WOOD,PN*.95); k.box(x1-x0,.06,.14,(x0+x1)/2,1.86,s*zz,WOOD,RED); k.box(x1-x0,.06,.80,(x0+x1)/2,1.49,s*(zz-.38),WOOD,DK*1.5)
        for e,xx in((1,x1),(-1,x0)): k.quad((xx,1.52,s*(zz+.05)),(xx+e*.9,1.52,s*1.75),(xx+e*.9,1.86,s*1.75),(xx,1.86,s*(zz+.05)),WOOD,PN,(e*.6,0,s))
        for i in range(32 if not k.lo else 9): xx=lerp(x0+.3,x1-.3,i/(31 if not k.lo else 8)); k.box(.07,1.02,.07,xx,1.5,s*2.30,WOOD,PN*.9)
        k.surf(lambda u,w,s=s:np.stack([lerp(x0,x1,u),2.50+0*w,s*(.48+1.96*w)],-1),12 if not k.lo else 2,2,WOOD,PN*1.10); k.box(x1-x0,.10,.08,(x0+x1)/2,2.44,s*2.44,WOOD,PN*.8); k.box(x1-x0,.10,.08,(x0+x1)/2,2.44,s*.48,WOOD,PN*.8)
    k.surf(lambda u,w:np.stack([X(.03+.94*u),np.interp(.03+.94*u,[0,.03,.12,.13,.9,.91,1],[3.2,2.7,2.45,.35,.35,2.1,2.4]),(w*2-1)*np.minimum(half(.03+.94*u)*.97,1.75)],-1),n,3,WOOD,PN*.85)
    for s in(1,-1):   # 난간의 가죽 가리개(편 색)와 키 두 자루
        for i in range(0 if k.lo else 14): xx=lerp(x0+1.2,x1-1.2,i/13); k.box(.05,.62,.05,xx,2.5,s*2.40,WOOD,DK*1.6)
        k.box(x1-x0-2.4,.05,.05,(x0+x1)/2,3.10,s*2.40,WOOD,DK*1.6)
        k.tb([(sx+3.6,3.5,s*1.45),(sx+2.7,1.6,s*1.75),(sx+1.9,-.1,s*1.85)],[.05,.06,.06],6,WOOD,PN*.9); k.frus(.55,.07,.30,.07,1.5,sx+1.45,-1.35,s*1.9,WOOD,PN*.9); k.tb([(sx+3.5,3.3,s*1.45),(sx+4.0,3.35,s*.6)],.03,5,WOOD,PN)
    k.box(1.3,.5,1.2,sx+3.4,2.5,0,WOOD,PN*.8); k.box(.12,1.0,1.2,sx+2.8,2.7,0,WOOD,RED)
    k.st=NOT_A; k.tb([(-9.5,2.72,0),(3.5,2.78,0)],[.10,.13],8,WOOD,PN)   # 싸울 때는 돛대를 눕힌다
    k.st=OPT_A; mx=1.6; k.tb([(mx,.3,0),(mx,13.2,0)],[.20,.11],10,WOOD,PN); k.tb([(mx+.25,12.0,-6.2),(mx+.27,12.15,0),(mx+.25,12.0,6.2)],[.07,.12,.07],8,WOOD,PN); squaresail(k,mx+.32,3.9,8.0,10.4,12.0,1.7,lambda i:((1.9,1.8,1.55),False)); k.st=OPT_A
    for q in(1,-1): rope(k,(mx,13,0),(X(.95 if q>0 else .07),2.9 if q>0 else 3.4,0),.03)
    for s in(1,-1): rope(k,(mx,12.8,0),(mx-1.6,2.5,s*2.4),.025); rope(k,(mx+.3,3.9,s*5.1),(-8,2.6,s*2.4),.022); rope(k,(mx+.25,12,s*6.1),(-9,2.6,s*2.3),.02)
    # 노: 위 31 · 가운데 27 · 아래 27 (한쪽 85, 모두 170)
    k.st=OAR
    for s in(1,-1):
        for cnt,y,z,a,b,out,sh,c in((31,1.62,zz+.04,.145,.875,3.05,0,1.0),(27,1.12,1.86,.165,.84,3.35,.33,.9),(27,.52,1.66,.165,.84,3.15,.66,.8)):
            for i in range(cnt): oar(k,V(X(lerp(a,b,(i+sh*.0)/(cnt-1)))+sh*.9,y,s*z),s,out,-.16,.45,PN*1.18*c,.16,.030)
    k.st=4
# ───────── 정화의 보선 ───────── 실제 크기는 밝혀지지 않았다. 71m 급 추정안(오천 료)의 비례에 복건 해선의 생김새를 입혔다
def baochuan(k):
    L=70.; n=36 if not k.lo else 12; m=12 if not k.lo else 4; W1=V(.74,.48,.31); RED=V(.72,.14,.08); GRN=V(.16,.40,.28)
    X=lambda u:(u-.5)*L
    half=lambda u:7.0*(1-.72*np.clip((u-.60)/.40,0,1)**2.1)*(1-.34*np.clip((.22-u)/.22,0,1)**1.5); sheer=lambda u:6.4+3.6*np.clip((.34-u)/.34,0,1)**1.5+3.6*np.clip((u-.64)/.36,0,1)**1.6; keel=lambda u:-5.4+6.2*np.clip((u-.80)/.20,0,1)**1.7+4.2*np.clip((.10-u)/.10,0,1)**1.3
    xo=lambda u,v:3.2*(v-.5)*np.clip((u-.84)/.16,0,1)-1.6*v*np.clip((.08-u)/.08,0,1)
    def pos(u,v,s,o): b,d,q=half(u),sheer(u),keel(u); return np.stack([X(u)+xo(u,v),q+(d-q)*v,s*(b*np.clip(1-(1-v)**2.1,0,1)**.72+o+.05)],-1)
    k.st=1; planks(k,pos,n,m,lambda j:V(1.55,1.45,1.25)*(.95-.06*(j%2)) if j<m*.5 else (V(.20,.13,.11) if j==(m*2//3) else W1*(1.06-.07*(j%3))),lap=.10)
    for a,c in((0.,RED),(1.,V(1.2,1.1,.95))):    # 네모난 이물·고물 판
        k.surf(lambda u,w:(lambda q:np.stack([q[:,0],q[:,1],(u*2-1)*np.abs(q[:,2])],-1))(pos(np.full(u.shape,a),w,1,0)),6,8 if not k.lo else 3,WOOD,c,(1 if a else -1,0,0))
    for s in(1,-1):
        for v,r,c in((1.0,.20,RED),(.80,.15,GRN),(.62,.16,V(.16,.11,.09))): k.tb(pos(np.linspace(0,1,n+1),np.full(n+1,v),s,.06),r,6,WOOD,c)
        p=pos(np.array([.972]),np.array([.74]),s,.16)[0]; q=pos(np.array([.95]),np.array([.74]),s,.16)[0]; t=(p-q)/np.linalg.norm(p-q); nr=np.cross(t,V(0,1,0)); nr*=np.sign(nr[2]*s); [k.lx([(0,h),(r,h-.03),(r,0)],p,nr,PLAST,c,18) for r,h,c in((.92,.08,(1.8,1.75,1.65)),(.50,.14,(.05,.05,.06)),(.18,.18,(1.8,1.75,1.65)))]   # 배의 눈
        for i in range(0 if k.lo else 13):   # 포문과 창
            u=.24+.50*i/12; p=pos(np.array([u]),np.array([.90]),s,.06)[0]; k.box(.85,.60,.12,p[0],p[1]-.3,p[2],WOOD,(.10,.07,.06)); k.box(1.05,.10,.16,p[0],p[1]+.3,p[2],WOOD,RED)
    k.st=2; k.surf(lambda u,w:np.stack([X(.02+.96*u)+xo(.02+.96*u,np.ones(u.shape)),sheer(.02+.96*u)-.75,(w*2-1)*half(.02+.96*u)*.985],-1),n,4,WOOD,V(.95,.70,.48))
    def rail(x0,x1,y0,y1,z,N):   # 붉은 난간
        for s in(1,-1):
            k.tb([(x0,y0+1.05,s*z),(x1,y1+1.05,s*z)],.10,5,WOOD,RED); k.tb([(x0,y0+.55,s*z),(x1,y1+.55,s*z)],.06,4,WOOD,RED)
            for i in range((N if not k.lo else N//3)+1): t=i/(N if not k.lo else N//3); k.box(.16,1.18,.16,lerp(x0,x1,t),lerp(y0,y1,t),s*z,WOOD,GRN if i%2 else RED)
    def cabin(x,y,z,w,h,d,N,roof=1):   # 선루 한 층: 붉은 기둥과 격자창
        k.st=2; k.box(w,h,d,x,y,z,WOOD,V(1.05,.72,.48))
        for s in(1,-1):
            for i in range(N+1): k.box(.22,h,.22,x-w/2+w*i/N,y,z+s*d/2,WOOD,RED)
            for i in range(N): k.box(w/N*.62,h*.52,.10,x-w/2+w*(i+.5)/N,y+h*.26,z+s*(d/2+.03),WOOD,(.20,.12,.08)); (k.box(w/N*.62,.06,.14,x-w/2+w*(i+.5)/N,y+h*.52,z+s*(d/2+.05),WOOD,(1.2,.75,.35)),k.box(.06,h*.52,.14,x-w/2+w*(i+.5)/N,y+h*.26,z+s*(d/2+.05),WOOD,(1.2,.75,.35))) if not k.lo else None
        for e in(1,-1): [k.box(.10,h*.52,d/3*.62,x+e*(w/2+.03),y+h*.26,z+(q-1)*d/3,WOOD,(.20,.12,.08)) for q in range(3)]
        k.box(w+.9,.22,d+.9,x,y+h,z,WOOD,GRN)
        if roof: k.st=3; k.tiled(w*1.16,d*1.28,roof,x,y+h+.2,z,(.50,.66,.55),g=6 if not k.lo else 3); k.st=2
    yd=lambda u:float(sheer(np.array(u))-.75)
    cabin(-25.6,yd(.13)-.9,0,13.2,3.6,9.6,6,0); rail(-31.8,-19.2,yd(.13)+2.9,yd(.13)+2.9,4.9,10); cabin(-26.6,yd(.13)+2.9,0,9.4,3.0,7.6,4,0); rail(-31.0,-22.2,yd(.13)+6.1,yd(.13)+6.1,3.9,7); cabin(-27.4,yd(.13)+6.1,0,5.8,2.6,5.2,3,2.0)
    cabin(3.4,yd(.55),0,7.4,2.5,6.4,3,1.9); cabin(24.4,yd(.84)-.7,0,6.4,2.7,6.2,3,0); rail(21.2,27.6,yd(.84)+2.2,yd(.84)+2.2,3.2,5)
    for a,b in((.30,.62),(.63,.79)):
        for s in(1,-1): P=[pos(np.array([u]),np.array([1.]),s,-.05)[0] for u in np.linspace(a,b,9 if not k.lo else 3)]; k.tb([p+V(0,1.0,0) for p in P],.09,5,WOOD,RED); [k.box(.15,1.05,.15,p[0],p[1],p[2],WOOD,GRN) for p in P]
    k.box(3.2,6.6,.55,X(0)-2.2,-4.8,0,WOOD,V(.34,.22,.17)); k.tb([(X(0)-1.4,1.0,0),(X(0)+1.2,9.6,0)],.28,8,WOOD,V(.34,.22,.17))    # 키
    for s in(1,-1):    # 나무 닻
        k.tb([(29.5,10.8,s*3.4),(33.8,6.2,s*3.5)],.20,6,WOOD,V(.5,.36,.25)); [k.tb([(33.8,6.2,s*3.5),(32.7,8.0,s*(3.5+e*.0)+e*1.1)],[.17,.08],6,WOOD,V(.5,.36,.25)) for e in(1,-1)]
    # 돛대 일곱. 대를 댄 네모 돛(돗자리 돛)
    def mast(x,z,h,rk,w,sh,y0,fly=0):
        b=yd(np.clip(x/L+.5,0,1)); k.st=2; k.tb([(x,b-1,z),(x+rk*h,b+h,z)],[.030*h+.05,.014*h+.05],10,WOOD,V(.92,.64,.42)); nb=11 if not k.lo else 6; a=.50
        def S(u,v): f=(v-.34)*w*(1-.24*u**2.4); bow=.10*w*np.sin(np.pi*np.clip(v,0,1))*(.5+.5*np.sin(np.pi*u)); sc=.014*w*np.abs(np.sin(u*nb*np.pi)); return np.stack([x+rk*(y0+u*sh)+.06*w+bow+sc-f*np.sin(a),b+y0+u*sh+v*.10*w*u,z+f*np.cos(a)],-1)
        k.st=SAIL_A; k.wt=.25; k.surf(S,nb*(3 if not k.lo else 1),7 if not k.lo else 3,FELT+TEAM,lambda v,n:V(1.55,1.34,1.05)*(1+.05*np.sin(v[:,1]*2.2))[:,None],(1,0,0)); k.wt=0.; k.st=OPT_A
        for i in range(nb+1): p=S(np.full(5,i/nb),np.linspace(-.02,1.02,5)); k.tb(p[::1 if not k.lo else 4]+V(.05,0,0),.010*w+.03 if i in(0,nb) else .006*w+.03,5,WOOD,V(.66,.44,.28))
        for i in range(1,nb+1,1 if not k.lo else 9): p=S(np.array([i/nb]),np.array([1.]))[0]; rope(k,p,(x-w*.95,b+1.,z+w*.10),.030)
        k.st=NOT_A; k.sd(lambda p:cap(p,(x-.2*w,b+1.9,z-.28*w),(x+.25*w,b+1.9,z+.46*w),.055*w,.055*w)-.03*np.sin(p[...,2]*5),(x-.4*w,b+.6,z-.45*w),(x+.45*w,b+3.3,z+.65*w),.14,260,FELT+TEAM,(1.45,1.25,1.0),.3)
        if fly: k.st=FLAG; k.wt=lambda v:np.clip(-(v[:,0]-(x+rk*h))/5.5,0,1); k.surf(lambda u,v:np.stack([x+rk*h-u*5.5,b+h+.5-v*1.25*(1-.72*u),z+0*u],-1),8 if not k.lo else 3,1,SILK+TEAM,(1.6,1.5,1.35),(0,0,1)); k.wt=0.; k.st=2; k.lathe([(0,0),(.20,.1),(.10,.35),(0,.6)],x+rk*h,b+h,z,BRZ,(1.25,.86,.34),8)
    mast(0.,0,35,.0,19.,25.,5.2,1); mast(14.6,0,29,.035,15.5,20.,4.4,1); mast(-14.2,0,27,-.02,13.5,17.5,4.6,1); mast(25.8,-1.3,18.5,.12,9.2,10.,6.0); mast(31.2,1.4,13.,.26,6.4,7.2,4.4); mast(-22.8,2.6,13.5+6,-.03,7.2,7.6,11.2); mast(-31.6,-1.4,12.+6,-.10,5.6,6.2,11.0)
    k.st=4
