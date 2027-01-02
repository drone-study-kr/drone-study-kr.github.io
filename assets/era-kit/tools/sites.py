# 유적. 정면 = +z, 위 = +y, 단위 m
from kitforge import *
P1,P2,P3=V(1.20,1.17,1.10),V(1.02,.98,.90),V(1.34,1.30,1.22)
# ───────── 파르테논 ───────── 기둥 8×17, 윗단 30.88×69.5m, 기둥 높이 10.43m · 밑지름 1.9m. 지붕과 채색까지 갖춘 처음 모습
def parthenon(k):
    W,D,H,R=30.88,69.5,10.43,.953; MB=V(1.42,1.37,1.26); SH=V(1.22,1.16,1.05); BL,RD,GD=(.16,.26,.58),(.62,.16,.10),(1.15,.80,.34)
    k.st=1; k.box(W+12,1.2,D+12,0,-3.0,0,STONE,V(.90,.86,.78)); k.box(W+7,.7,D+7,0,-1.9,0,STONE,V(1.02,.98,.90))
    for i in range(3): k.box(W+(2-i)*1.42,.55,D+(2-i)*1.42,0,-1.62+.54*i,0,PLAST,MB*(.95+.03*i))
    k.st=2; sg=40 if not k.lo else 10
    def doric(x,z,h=H,r=R,plain=k.lo):
        fl=lambda t:1-.050*np.abs(np.sin(t*10)) if 0 else 1.
        pr=[(r,0),(r*.965,h*.34),(r*.885,h*.66),(r*.777,h*.915)] if not plain else [(r,0),(r*.777,h*.915)]
        # 세로 홈 스무 줄: 반지름을 물결치게 한다
        if not plain:
            th=np.arange(sg+1)/sg*TAU; f=1-.055*(np.arange(sg+1)%2); c,s=np.sin(th),np.cos(th)
            for (r0,y0),(r1,y1) in zip(pr[:-1],pr[1:]):
                a=np.stack([x+r0*f*c,np.full(sg+1,y0),z+r0*f*s],-1); b=np.stack([x+r1*f*c,np.full(sg+1,y1),z+r1*f*s],-1)
                i=np.arange(sg); v=np.stack([a[i],a[i+1],b[i+1],b[i]],1).reshape(-1,3); tt=(th[i]+th[i+1])/2; fc=np.where(i%2==0,1,-1)*.30; nn=np.stack([np.sin(tt+fc),0*tt,np.cos(tt+fc)],-1); q=i*4; k.add(v,np.repeat(nn,4,0),np.concatenate([np.stack([q,q+1,q+2],1),np.stack([q,q+2,q+3],1)]),PLAST,MB)
        else: k.lathe(pr,x,0,z,PLAST,MB,min(sg,16))
        k.lathe([(r*.777,h*.915),(r*.80,h*.925),(r*1.06,h*.958),(r*1.08,h*.965)],x,0,z,PLAST,MB,14 if not k.lo else 8); k.box(r*2.2,h*.035,r*2.2,x,h*.965,z,PLAST,MB)
    xs=np.linspace(-W/2+1.05,W/2-1.05,8); zs=np.linspace(-D/2+1.05,D/2-1.05,17)
    for x in xs: doric(x,zs[0]); doric(x,zs[-1])
    for z in zs[1:-1]: doric(xs[0],z); doric(xs[-1],z)
    for s in(1,-1): [doric(x,s*(D/2-5.4),10.05,.82,True) for x in np.linspace(-8.6,8.6,6)]
    k.box(21.7,10.6,48.3,0,.0,0,PLAST,SH); k.box(22.1,1.1,48.7,0,0,0,PLAST,MB)
    for s in(1,-1): k.box(4.9,9.4,.22,0,0,s*24.2,WOOD,(.30,.19,.12)); [k.box(.22,9.4,.10,q*1.2,0,s*24.34,BRZ,GD) for q in(-1.9,0,1.9)]; k.box(5.9,.5,.5,0,9.4,s*24.2,PLAST,MB)
    # 이오니아식 띠조각(벽 위): 행렬
    for s in(1,-1): k.box(.12,1.0,48.3,s*10.95,10.0,0,PLAST,(.20,.30,.58)); [k.box(.16,.78,.34,s*11.02,10.08,z,PLAST,MB) for z in np.arange(-23.4,23.5,.95 if not k.lo else 99)]
    k.st=3; y=H; k.ord=0
    for s in(1,-1): k.box(W,1.35,1.9,0,y,s*(D/2-1.05),PLAST,MB); k.box(1.9,1.35,D-3.8,s*(W/2-1.05),y,0,PLAST,MB)
    k.box(W+.10,.10,D+.10,0,y+1.35,0,PLAST,V(RD)); y+=1.45
    for s in(1,-1): k.box(W-.35,1.30,1.5,0,y,s*(D/2-.95),PLAST,V(RD)); k.box(1.5,1.30,D-.35,s*(W/2-.95),y,0,PLAST,V(RD))
    def tri(x,z,ax):    # 세줄기둥 무늬 판
        for q in((-.30,0,.30) if not k.lo else (0,)): w=.22 if not k.lo else .84; k.box(w if ax else .20,1.30,.20 if ax else w,x+(q if ax else 0),y,z+(0 if ax else q),PLAST,BL)
        k.box(.90 if ax else .26,.14,.26 if ax else .90,x,y+1.18,z,PLAST,BL)
    def met(x,z,ax):    # 메토프: 겨루는 두 사람의 돋을새김
        for q in(-.24,.22): k.tb([(x+(q if ax else 0),y+.10,z+(0 if ax else q)),(x+(q*.7 if ax else 0),y+.62,z+(0 if ax else q*.7)),(x+(q*1.3 if ax else 0),y+1.05,z+(0 if ax else q*1.3))],[.10,.14,.10],5,PLAST,MB)
    fx=np.linspace(xs[0]-.6,xs[-1]+.6,15); fz=np.linspace(zs[0]-.6,zs[-1]+.6,33)
    for s in(1,-1): [tri(x,s*(D/2-.14),1) for x in fx]; [tri(s*(W/2-.14),z,0) for z in fz]; ([met(x,s*(D/2-.18),1) for x in (fx[1:]+fx[:-1])/2],[met(s*(W/2-.18),z,0) for z in (fz[1:]+fz[:-1])/2]) if not k.lo else None
    y+=1.30; k.ord=1; k.box(W+1.3,.24,D+1.3,0,y,0,PLAST,BL); k.box(W+1.6,.36,D+1.6,0,y+.24,0,PLAST,MB); y+=.60; rh=3.95; w2=W/2+.8; d2=D/2+.8
    # 박공과 그 안의 조각
    for s in(1,-1):
        k.add([(-w2,y,s*(D/2-.3)),(w2,y,s*(D/2-.3)),(0,y+rh-.1,s*(D/2-.3))],[(0,0,s)]*3,[[0,1,2]],PLAST,(.20,.32,.60)); k.ord=2
        for q in(1,-1): k.tb([(q*(w2+.05),y+.10,s*(d2-.25)),(0,y+rh+.12,s*(d2-.25))],.26,4,PLAST,MB)
        N=19 if not k.lo else 9
        for i in range(N):
            t=(i+.5)/N*2-1; hh=(rh-.75)*(1-abs(t))**.9*.96+.28; x=t*(w2-2.2); lean=t*.5
            if k.lo: k.box(.9,hh,.5,x,y,s*(D/2+.05),PLAST,MB)
            else: k.sd(lambda p:sm(sm(cap(p,(x,y+.1,s*(D/2+.1)),(x-lean*hh*.25,y+hh*.62,s*(D/2+.12)),.34*min(1,hh/1.6),.27*min(1,hh/1.6)),ln(p-V(x-lean*hh*.30,y+hh*.88,s*(D/2+.14)))-.17*min(1,hh/1.5),.12),cap(p,(x-.1,y+hh*.55,s*(D/2+.12)),(x+(.55 if i%2 else -.55),y+hh*(.72 if i%3 else .35),s*(D/2+.28)),.11,.08),.1),(x-.95,y-.05,s*(D/2+.12)-.55),(x+.95,y+hh+.25,s*(D/2+.12)+.55),.085,170,PLAST,MB*1.02)
        [k.tb([(0,y+rh,s*(d2-.3)),(np.sin(a)*.55,y+rh+1.0+.5*np.cos(a),s*(d2-.3)),(np.sin(a)*1.25,y+rh+1.2+1.7*np.cos(a),s*(d2-.3)),(np.sin(a)*1.5,y+rh+1.0+1.75*np.cos(a),s*(d2-.3))],[.16,.20,.15,.05],5,PLAST,MB) for a in np.linspace(-1.25,1.25,7 if not k.lo else 3)]
        for q in(1,-1): k.lathe([(.30,0),(.34,.5),(.20,1.1),(.26,1.5),(0,1.9)],q*(w2-.3),y+.3,s*(d2-.4),PLAST,V(GD),8)
    k.ord=3
    for q in(1,-1):     # 대리석 기와
        N=44 if not k.lo else 1; a,b=V(q*w2,y+.14,0),V(0,y+rh+.18,0); nn=V(q*rh,w2,0)
        k.quad((a[0],a[1],-d2),(a[0],a[1],d2),(0,b[1],d2),(0,b[1],-d2),PLAST,MB*.96,nn)
        if not k.lo:
            for i in range(N+1): z=-d2+.3+(2*d2-.6)*i/N; k.tb([a+V(0,.06,z),b+V(0,.06,z)],.11,4,PLAST,MB*1.03); k.box(.16,.42,.30,a[0],a[1]-.05,z,PLAST,V(RD) if i%2 else MB)
    k.tb([(0,y+rh+.22,-d2),(0,y+rh+.22,d2)],.22,6,PLAST,MB); k.st=2; k.ord=0
# ───────── 아야 소피아 ───────── 82×73m, 돔 지름 약 31~33m, 꼭대기 약 55m. 정면(+z) = 서쪽. A = 오스만 시대의 미나렛 넷
def hagia(k):
    PK=V(1.36,1.02,.82); PL=V(1.28,1.10,.92); LD=V(.60,.66,.72); WN=(.10,.10,.13); ST=V(1.18,1.10,.98)
    sg=(44 if not k.lo else 20)
    def win(x,y,z,ry,w,h,n=1,g=1.5):   # 둥근머리 창 줄
        k.push(x,y,z,ry)
        for i in range(n):
            a=(i-(n-1)/2)*w*g; k.box(w,h-w/2,.16,a,0,0,PLAST,WN)
            if not k.lo: th=np.linspace(0,np.pi,6); k.add([(a,h-w/2,.08)]+[(a+w/2*np.cos(t),h-w/2+w/2*np.sin(t),.08) for t in th],[(0,0,1)]*7,[[0,j,j+1] for j in range(1,6)],PLAST,WN); k.tb([(a+w*.56*np.cos(t),h-w/2+w*.56*np.sin(t),.06) for t in th],.09*w+.03,4,BRICK,V(1.1,.9,.8))
        k.pop()
    def dome(r,h,x,y,z,a0=0,a1=TAU,col=LD,rib=0):
        n=9 if not k.lo else 5; pr=[(r*np.cos(t),h*np.sin(t)) for t in np.linspace(0,np.pi/2,n+1)]; k.lathe(pr,x,y,z,IRON if 0 else PLAST,col,max(8,int(sg*(a1-a0)/TAU)),True,0,a0,a1)
        for i in range(rib if not k.lo else 0): a=a0+(a1-a0)*(i+.5)/rib; k.tb([(x+p*np.sin(a),y+q+.05,z+p*np.cos(a)) for p,q in pr[:-1]],[.24-.018*j for j in range(n)],4,PLAST,V(col)*1.08)
    k.st=1; k.box(92,1.0,100,0,-1.0,2,STONE,V(1.0,.96,.88)); k.box(75,.9,84,0,0,-1,STONE,ST)
    k.st=2; k.box(70,13.5,72,0,.9,-3,PLAST,PK); k.box(70.8,.7,72.8,0,14.4,-3,PLAST,PL); k.st=3; k.ord=0; k.box(69,.5,71,0,15.1,-3,PLAST,LD); k.st=2
    k.box(36,24.5,70,0,.9,-3,PLAST,PK*1.02); k.box(36.8,.6,70.8,0,25.2,-3,PLAST,PL)        # 가운데 배
    for s in(1,-1):
        for z,d in((-24,11),(-3,13),(18,11)): k.st=2; k.box(15,21.2,d,s*26.2,.9,z,PLAST,PK*.98); k.box(15.6,.5,d+.6,s*26.2,22.0,z,PLAST,PL); k.st=3; dome(5.4,3.0,s*26.2,22.4,z,rib=12); k.st=2; win(s*33.8,15.6,z,s*np.pi/2,1.5,4.0,3)
        win(s*35.1,2.6,-3,s*np.pi/2,1.7,4.2,18 if not k.lo else 9,2.2 if not k.lo else 4.4); win(s*35.1,9.2,-3,s*np.pi/2,1.7,4.2,18 if not k.lo else 9,2.2 if not k.lo else 4.4)
        for z in(-36,-20,14,30): k.frus(8,4.6,4,4.2,15.5,s*38.2,.3,z,PLAST,PK*.95)        # 바깥 버팀
    # 네 모서리의 큰 버팀벽과 정사각 받침
    for s in(1,-1):
        for t in(1,-1): k.st=2; k.box(13.5,36.5,7.2,s*22.6,.9,-3+t*15.6,PLAST,PK*1.03); k.box(14.1,.6,7.8,s*22.6,37.4,-3+t*15.6,PLAST,PL); k.st=3; k.ord=1; k.frus(13.8,7.5,13.8,.3,1.8,s*22.6,38.0,-3+t*15.6,PLAST,LD); k.st=2; win(s*22.6,26,-3+t*19.25,0 if t>0 else np.pi,1.3,3.2,3,2.0)
        # 남북의 창 낸 반달벽
        k.box(1.6,40.2-.9,25,s*17.6,.9,-3,PLAST,PK*1.05); win(s*18.5,26.8,-3,s*np.pi/2,1.9,4.2,7,1.75); win(s*18.5,32.4,-3,s*np.pi/2,1.9,4.2,5,1.75); th=np.linspace(0,np.pi,17 if not k.lo else 7); k.tb([(s*18.6,24.6+14.6*np.sin(a),-3+15.0*np.cos(a)) for a in th],.95,4,PLAST,PL)
    k.box(36.5,15.3,36.5,0,25.6,-3,PLAST,PK*1.02); k.box(37.4,.7,37.4,0,40.9,-3,PLAST,PL); k.st=3; k.ord=2; k.frus(37,37,33,33,1.2,0,41.6,-3,PLAST,LD)
    # 큰 돔: 창 마흔 개와 그 사이 버팀
    k.ord=3; k.lathe([(16.9,0),(16.9,3.9),(16.2,4.2)],0,42.2,-3,PLAST,PK*1.05,sg)
    for i in range(40 if not k.lo else 20): a=(i+.5)/(40 if not k.lo else 20)*TAU; k.push(0,42.2,-3,a); k.frus(1.25,2.3,1.05,.9,4.6,0,0,17.3,PLAST,LD*1.03); k.pop(); a+=TAU/80; win(16.95*np.sin(a),42.9,-3+16.95*np.cos(a),a,1.15,2.9) if not k.lo else None
    k.ord=5; dome(16.3,10.1,0,46.0,-3,rib=40); k.ord=7; k.lathe([(.5,0),(.5,.5),(.95,1.0),(.35,1.7),(.6,2.2),(.15,2.9),(.10,4.2),(0,4.3)],0,55.9,-3,BRZ,(1.25,.88,.34),10)
    # 동서의 반돔과 그 곁의 작은 반돔
    for t,a0 in((1,-np.pi/2),(-1,np.pi/2)):
        z0=-3+t*18.2; k.st=2; k.lathe([(15.9,0),(15.9,8.6)],0,25.6,z0-t*2,PLAST,PK*1.03,sg//2,True,0,a0,a0+np.pi); [win(15.95*np.sin(a),31.0,z0-t*2+15.95*np.cos(a),a,1.5,2.9) for a in a0+np.pi*np.array([.3,.4,.5,.6,.7])]; k.st=3; k.ord=2; dome(16.2,9.6,0,34.2,z0-t*2,a0,a0+np.pi,rib=14)
        for s in(1,-1): k.st=2; k.lathe([(7.2,0),(7.2,10)],s*11.4,14.6,z0+t*9.6,PLAST,PK,sg//2,True,0,a0-.5,a0+np.pi+.5); [win(s*11.4+7.25*np.sin(a),19.4,z0+t*9.6+7.25*np.cos(a),a,1.2,2.8) for a in a0+np.pi*np.array([.3,.5,.7])]; k.st=3; dome(7.5,5.2,s*11.4,24.6,z0+t*9.6,a0-.5,a0+np.pi+.5,rib=8)
    # 동쪽 앱스 · 서쪽 나르텍스와 마당 문
    k.st=2; k.lathe([(6.6,0),(6.6,21)],0,.9,-38.6,PLAST,PK,7,False,0,np.pi/2,np.pi*1.5); [win(6.3*np.sin(a),8+7*q,-38.6+6.3*np.cos(a),a,1.5,3.8) for a in np.pi+np.array([-.62,0,.62]) for q in(0,1)]; k.st=3; dome(6.9,4.2,0,21.9,-38.6,np.pi/2,np.pi*1.5)
    k.st=2; k.box(62,17.5,8,0,.9,36.5,PLAST,PK); k.box(62.6,.6,8.6,0,18.4,36.5,PLAST,PL); k.box(62,9.5,5.5,0,.9,43,PLAST,PK*.97); k.st=3; k.ord=0; k.frus(62.4,8.4,62.4,.4,2.2,0,19.0,36.5,PLAST,LD); k.frus(62.4,6,62.4,2,1.6,0,10.4,42.6,PLAST,LD); k.st=2
    win(0,12.6,40.6,0,1.9,4.2,15 if not k.lo else 8,2.1 if not k.lo else 4); [k.box(3.0,6.2,.3,x,.9,45.8,WOOD,(.34,.22,.14)) for x in(-24,-16,-8,8,16,24)]; k.box(4.4,7.8,.3,0,.9,45.8,WOOD,(.38,.25,.15)); win(0,5.9,45.85,0,.0001,.1); [k.box(3.0,13,7.5,x,.5,45,PLAST,PK*.95) for x in(-12,12)]
    # 미나렛: A
    k.st=OPT_A
    for x,z,br,r in((39,42,0,2.7),(-39,42,0,2.7),(39,-42,1,2.3),(-39,-42,0,2.3)):
        mt,c=(BRICK,V(1.1,.95,.86)) if br else (STONE,ST*1.12); k.box(7.4,16,7.4,x,0,z,STONE,ST); k.lathe([(4.2,0),(r,4.5),(r*.97,22),(r*.95,24)],x,16,z,mt,c,16 if not k.lo else 8,False); k.lathe([(r*.95,0),(r*1.5,1.5),(r*1.5,2.7),(r*1.42,2.7),(r*1.42,1.6)],x,39.5,z,STONE,ST*1.1,16 if not k.lo else 8,False); k.lathe([(r*.78,0),(r*.76,9)],x,41,z,mt,c,16 if not k.lo else 8,False); k.lathe([(r*.98,0),(r*.9,.5),(r*.5,6),(.12,12),(0,12.2)],x,50,z,PLAST,LD,16 if not k.lo else 8); k.lathe([(.1,0),(.4,.5),(.1,1.2),(.3,1.8),(0,3.2)],x,62,z,BRZ,(1.25,.88,.34),6)
    k.st=2; k.ord=0
# ───────── 테오도시우스 성벽 ───────── 바깥(+z)에서부터 해자 → 낮은 벽 → 외벽 → 내벽(높이 12m, 두께 5m, 탑 높이 18~20m, 약 70m 간격)
def walls(k):
    L=150.; BR=V(1.02,.80,.70); ST=V(1.12,1.06,.94); G=V(.52,.58,.30); E0=V(.95,.84,.62)
    zi,zo,zl=-26.,-4.,14.     # 내벽 · 외벽 · 해자 안쪽의 낮은 벽
    yi,yo,ym=4.6,2.4,0.
    prof=[(-46,0),(-46,yi),(zi+2,yi),(zi+4,yo+1.6),(zo-3,yo+1.2),(zo+2.5,yo-.6),(zl-1,.4),(zl+1,.2),(zl+1.05,-7.),(zl+20,-7.),(zl+20.05,.0),(44,.0),(44,-8.)]
    k.st=1; n=30 if not k.lo else 6
    for (z0,y0),(z1,y1) in zip(prof[:-1],prof[1:]):
        wall=abs(z1-z0)<.2; wet=y0==y1==-7.; c=ST*.82 if wall and y0!=0 or (wall and y1<0) else (V(.12,.24,.25) if wet else (G if z0<10 or z0>30 else E0)); nn=V(0,z1-z0,-(y1-y0)); k.surf(lambda u,w:np.stack([(u-.5)*L,lerp(y0,y1,w)+(0 if wall or wet else .22*np.sin(u*41+z0)*np.sin(w*np.pi)),np.full(u.shape,0.)+lerp(z0,z1,w)],-1),n if not wall else 2,2 if not k.lo else 1,STONE if wall else (PLAST if wet else LEATH),c,nn)
    for s in(1,-1): k.add([(s*L/2,y,z) for z,y in prof]+[(s*L/2,-8,-46)],[(s,0,0)]*(len(prof)+1),[[len(prof),i,i+1] for i in range(len(prof)-1)],EARTH,E0*.7)
    k.box(L,.1,19,0,-3.4,zl+10.5,PLAST,V(.05,.13,.15)) # 물
    [k.box(1.4,7.4,19.2,x,-7,zl+10.5,STONE,ST*.9) for x in(-46,46)]       # 해자를 나누는 둑
    def banded(w,h,d,x,y,z,ry=0,sh=None,bands=5,cr=True,cs=1.9,poly=0,r=0):   # 흰 돌과 붉은 벽돌을 번갈아 쌓는다
        k.push(x,y,z,ry); bh=h/bands
        for i in range(bands):
            for a,b,m,c in((i*bh,bh*.68,STONE,ST*(1.03-.04*(i%2))),(i*bh+bh*.68,bh*.32,BRICK,BR)):
                e=.06 if m==BRICK else 0
                k.lathe([(r+e,a),(r+e,a+b)],0,0,0,m,c,poly,False,np.pi/poly) if poly else k.box(w+e*0,b,d+e*2,0,a,0,m,c)
        k.lathe([(r+.35,h),(r+.35,h+.35),(0,h+.35)],0,0,0,STONE,ST*1.05,poly,False,np.pi/poly) if poly else k.box(w+(.7 if sh else 0),.35,d+.7,0,h,0,STONE,ST*1.05)
        k.st=3
        if cr:
            if poly:
                for i in range(poly*2): a=(i+.5)/(poly*2)*TAU; rr=r*(np.cos(np.pi/poly)/np.cos((((a+np.pi/poly-np.pi/poly)%(TAU/poly))-np.pi/poly)))*1.0; k.frus(1.5,.7,1.5,.7,1.5,rr*np.sin(a),h+.35,rr*np.cos(a),STONE,ST*1.08,True,a)
            else:
                for q in(1,-1): k.crenel((-w/2,q*(d/2+.0)),(w/2,q*(d/2+.0)),h+.35,cs,1.15,1.5,.7,STONE,ST*1.08)
                if sh:
                    for q in(1,-1): k.crenel((q*w/2,-d/2+1),(q*w/2,d/2-1),h+.35,cs,1.15,1.5,.7,STONE,ST*1.08)
        k.st=2; k.pop()
    k.st=2; banded(L,12,5,0,yi-.6,zi,bands=5); banded(L,8.4,2.0,0,yo,zo,bands=4,cs=1.7); k.box(L,1.9,1.0,0,.3,zl,STONE,ST); k.st=3; k.crenel((-L/2,zl),(L/2,zl),2.2,1.9,1.1,1.0,.6,STONE,ST*1.05); k.st=2
    for i in range(int(L/5.5) if not k.lo else 0): x=-L/2+2.75+i*5.5; k.arch and k.box(1.0,1.5,.14,x,yo+5.0,zo+1.07,PLAST,(.07,.06,.06))
    for x,p in((-35,0),(35,8)): banded(10.8,19.4,10.8,x,yi-1.2,zi+5.2,sh=1,bands=7,poly=p,r=6.0) ; [k.box(1.1,1.9,.3,x+q,yi+8.5,zi+10.65 if not p else zi+10.78,PLAST,(.07,.06,.06)) for q in((-2.6,2.6) if not p else (0,))]
    for x in(-70,0,70):
        if x==0: continue
        banded(5,12.6,5.4,x+(1.5 if x<0 else -1.5),yo-.4,zo+2.6,sh=1,bands=5,cs=1.6)
    for x in(-19,19): banded(4.6,12.6,5.2,x,yo-.4,zo+2.6,sh=1,bands=5,cs=1.6)
    # 가운데 문: 내벽의 아치문과 외벽의 문, 해자를 건너는 다리
    for z,y,w,h,d,a in((zi,yi-.6,15,14.5,6.6,4.6),(zo,yo-.2,9.5,10,3.2,3.6)):
        k.st=2; k.push(0,y,z); k.box(w,h,d,0,0,0,STONE,V(1.30,1.24,1.12)); k.push(0,0,d/2+1.05); k.arch(w*.72,h*.80,a,h*.34,h*.34+a/2,1.0,STONE,V(1.36,1.30,1.18),BR,(WOOD,(.34,.22,.14))); k.pop(); [k.box(.1,h*.80,1.05,q*w*.36,0,d/2+.52,STONE,V(1.3,1.24,1.1)) for q in(-1,1)]; k.box(w*.72+.1,.1,1.05,0,h*.80,d/2+.52,STONE,V(1.3,1.24,1.1)); k.box(w+.6,.5,d+.6,0,h*.84,0,STONE,ST*1.1); k.st=3; k.crenel((-w/2,d/2),(w/2,d/2),h,1.9,1.15,1.5,.7,STONE,ST*1.1); k.crenel((-w/2,-d/2),(w/2,-d/2),h,1.9,1.15,1.5,.7,STONE,ST*1.1); k.st=2; k.pop()
    k.box(6,.7,20.4,0,-.35,zl+10.5,STONE,ST); [k.box(6,6.4,1.8,0,-7,zl+z,STONE,ST*.88) for z in(5,11,17)]; [k.box(.5,1.0,20.4,s*3,.3,zl+10.5,STONE,ST) for s in(1,-1)]; k.box(5.2,.14,70,0,.35,-6,EARTH,V(1.1,.96,.72)) if 0 else None
    k.surf(lambda u,w:np.stack([(w-.5)*5.4,np.interp(lerp(zi+2,zl-.4,u),[a for a,_ in prof[2:7]],[b for _,b in prof[2:7]])+.30,lerp(zi+2,zl-.4,u)],-1),16,1,EARTH,V(1.15,1.0,.76))
    r=np.random.default_rng(7)
    for i in range(16 if not k.lo else 5):   # 성안의 집과 나무
        x=r.uniform(-70,70); z=r.uniform(-43,-34); w,d,h=r.uniform(6,9),r.uniform(5,7),r.uniform(4,6.5)
        if abs(x)<6: continue
        k.st=2; k.box(w,h,d,x,yi,z,PLAST,V(1.2,1.05,.85)*r.uniform(.85,1.1)); k.st=3; k.quad((x-w/2-.4,yi+h,z+d/2+.4),(x+w/2+.4,yi+h,z+d/2+.4),(x+w/2+.4,yi+h+1.7,z),(x-w/2-.4,yi+h+1.7,z),ROOF,V(1.25,.66,.42),(0,1,1)); k.quad((x-w/2-.4,yi+h,z-d/2-.4),(x+w/2+.4,yi+h,z-d/2-.4),(x+w/2+.4,yi+h+1.7,z),(x-w/2-.4,yi+h+1.7,z),ROOF,V(1.25,.66,.42),(0,1,-1)); [k.add([(x+s*w/2,yi+h,z-d/2),(x+s*w/2,yi+h,z+d/2),(x+s*w/2,yi+h+1.6,z)],[(s,0,0)]*3,[[0,1,2]],PLAST,V(1.1,.98,.8)) for s in(1,-1)]
    k.st=2
# ───────── 템플로 마요르 ───────── 일곱째 단계(1487년 무렵~1521년): 약 84×77m, 높이 약 45m. 정면(+z) = 서쪽, 왼쪽(-x) = 북쪽 틀랄록 · 오른쪽 = 남쪽 위칠로포치틀리
def templo(k):
    W,D=84.,77.; WH=V(1.40,1.34,1.20); RD=V(.72,.15,.09); BL=V(.10,.30,.50); Y0=2.6; H=29.; TH=H/4
    k.st=1; k.box(W+30,1.0,D+34,0,-1.0,3,STONE,V(1.05,1.0,.90)); k.box(W+12,Y0,D+17,0,0,4,PLAST,WH*.96); k.box(W+12.8,.5,D+17.8,0,Y0-.58,4,PLAST,RD)
    k.st=2; w=lambda y:W-(y/H)*(W-50); d=lambda y:D-(y/H)*(D-37); zb=-4
    for i in range(4):
        y=i*TH; b0,b1=w(y),w(y+TH*.9)-.5; e0,e1=d(y),d(y+TH*.9)-.5; k.frus(b0,e0,b1,e1,TH*.80,0,Y0+y,zb,PLAST,WH*(1-.03*(i%2)))
        k.box(b1+1.3,TH*.20,e1+1.3,0,Y0+y+TH*.80,zb,PLAST,WH*1.04)
        for s in(1,-1): [k.box(1.7,1.2,.28,x,Y0+y+TH*.82,zb+s*(e1/2+.68),STONE,V(.95,.50,.34)) for x in np.arange(-b1/2+3,b1/2-2,5.2 if not k.lo else 99)]; [k.box(.28,1.2,1.7,s*(b1/2+.68),Y0+y+TH*.82,zb+z,STONE,V(.95,.50,.34)) for z in np.arange(-e1/2+3,e1/2-2,5.2 if not k.lo else 99)]
    yt=Y0+H; ztop=zb+d(H)/2+2.6; zbot=ztop+22.6; N=114 if not k.lo else 14
    for sx in(-1,1):      # 쌍둥이 계단: 114단
        cx=sx*12.6; sw=17.0
        for i in range(N): y0=Y0+H*i/N; y1=Y0+H*(i+1)/N; z0=lerp(zbot,ztop,i/N); z1=lerp(zbot,ztop,(i+1)/N); k.quad((cx-sw/2,y0,z0),(cx+sw/2,y0,z0),(cx+sw/2,y1,z0),(cx-sw/2,y1,z0),PLAST,WH*.90,(0,0,1)); k.quad((cx-sw/2,y1,z0),(cx+sw/2,y1,z0),(cx+sw/2,y1,z1),(cx-sw/2,y1,z1),PLAST,WH*1.03,(0,1,0))
        for q in(-1,1):   # 난간과 뱀 머리
            x=cx+q*(sw/2+1.15); a=[(x-1.15,Y0,zbot+1.6),(x+1.15,Y0,zbot+1.6),(x+1.15,Y0+H*.90+1.2,ztop+2.6),(x-1.15,Y0+H*.90+1.2,ztop+2.6)]; c=BL if sx<0 else RD; k.quad(*a,PLAST,V(c)*1.25 if 0 else WH*1.05,(0,.6,1)); 
            for s in(1,-1): k.add([(x+s*1.15,Y0,zbot+1.6),(x+s*1.15,Y0+H*.90+1.2,ztop+2.6),(x+s*1.15,Y0+H,ztop-2.8),(x+s*1.15,Y0,ztop-2.8)],[(s,0,0)]*4,[[0,1,2],[0,2,3]],PLAST,WH)
            k.box(2.3,H*.10,3.1,x,Y0+H*.90,ztop+1.05,PLAST,c); k.quad((x-.45,Y0+.1,zbot+1.68),(x+.45,Y0+.1,zbot+1.68),(x+.45,Y0+H*.90+1.2,ztop+2.70),(x-.45,Y0+H*.90+1.2,ztop+2.70),PLAST,c,(0,.6,1))
            zz=zbot+2.0; S_=1.6
            def f(p): q=(p-V(x,Y0,zz))/S_; qa=abz(q[...,[1,2,0]])[...,[2,0,1]]; h=sm(ell(q,(0,1.0,.3),(.95,1.0,1.2)),box(q-V(0,1.05,1.75),(.72,.34,1.1),.22),.35); h=sm(h,box(q-V(0,.30,1.55),(.66,.20,1.0),.14),.20); h=sm(h,ell(qa,(.58,1.55,.95),(.30,.32,.40)),.10); h=sm(h,ell(q,(0,1.45,2.75),(.34,.26,.20)),.15); return np.maximum(h,-box(q-V(0,.66,2.1),(1.2,.10,1.3),.03))*S_
            k.sd(f,(x-1.9,Y0-.02,zz-1.7),(x+1.9,Y0+3.6,zz+5.3),.17,760,LEATH,lambda v,n:np.where(((v[:,1]>Y0+2.2)&(np.abs(np.abs(v[:,0]-x)-.95)<.42)&(v[:,2]>zz+.9)&(v[:,2]<zz+2.3))[:,None],V(1.9,1.8,1.6),np.where((np.abs(v[:,1]-Y0-1.05)<.24)[:,None]&(v[:,2]>zz+1.)[:,None],V(.95,.12,.08),V(.22,.62,.50) if sx<0 else V(1.25,.80,.24))),.30)
    # 꼭대기의 두 신전
    for sx,c,c2 in((-1,BL,V(1.5,1.45,1.35)),(1,RD,V(.14,.11,.10))):
        k.st=2; k.push(sx*12.6,yt,zb-6.5); k.box(20.5,1.2,18,0,0,0,PLAST,WH); k.box(17,5.0,13.5,0,1.2,-.8,PLAST,WH*1.02); k.box(5.4,4.0,.3,0,1.2,6.0,PLAST,(.06,.05,.05)); [k.box(1.5,4.6,.5,s*3.5,1.2,6.1,PLAST,c) for s in(1,-1)]; k.box(8.6,.9,.6,0,5.2,6.1,PLAST,c)
        k.st=3; k.ord=0; k.frus(18.6,15.2,15.4,11.8,1.0,0,6.2,-.8,PLAST,c); k.ord=1; k.frus(15.6,12,13.2,8.6,7.2,0,7.2,-.8,PLAST,WH*1.02)
        for i in range(9 if not k.lo else 5):      # 틀랄록: 푸른 세로줄 / 위칠로포치틀리: 붉은 바탕의 흰 머리뼈 줄
            n_=9 if not k.lo else 5; x=(i-(n_-1)/2)*15/n_
            if sx<0: k.quad((x-.42,7.3,5.23),(x+.42,7.3,5.23),(x*.86+.36,14.3,3.56),(x*.86-.36,14.3,3.56),PLAST,BL,(0,.25,1))
            else: [k.box(.62,.62,.5,x*(.97-.04*j),8.2+1.6*j,5.0-.37*j,PLAST,WH*1.15) for j in range(4 if not k.lo else 2)]
        if sx>0: k.quad((-7.7,7.25,5.21),(7.7,7.25,5.21),(6.6,14.35,3.53),(-6.6,14.35,3.53),PLAST,RD*.9,(0,.25,1))
        k.ord=3; k.box(14.2,.7,9.6,0,14.4,-.8,PLAST,c)
        for i in range(7 if not k.lo else 4): x=(i-(3 if not k.lo else 1.5))*(2.1 if not k.lo else 4); [k.lathe([(.5,0),(.75,.5),(.55,1.1),(.15,1.5),(0,1.6)] if sx<0 else [(.62,0),(.9,.35),(.3,.8),(.75,1.15),(0,1.55)],x,15.1,z,PLAST,c2 if sx<0 else V(1.4,.95,.35),8 if not k.lo else 4) for z in(3.4,-5.0)]
        k.ord=0; k.st=2
        for s in(1,-1): k.lathe([(.85,0),(.55,.8),(.6,1.3),(1.1,1.9),(1.15,2.2),(.8,2.1)],s*9.3,0,11.6,STONE,V(.8,.72,.62),12 if not k.lo else 6); k.lathe([(.6,0),(.7,.5),(.3,1.3),(0,1.9)],s*9.3,2.1,11.6,SILK,V(2.,.8,.18),8); k.tb([(s*9.8,0,8.2),(s*9.8,9.5,8.2)],.13,6,WOOD,V(.8,.55,.35)); k.tb([(s*9.8,9.3,8.2),(s*9.8,8.2,8.2),(s*9.8,6.4,8.2)],[.10,.62,.30],7,HAIR,V(.35,.95,.55) if sx<0 else V(1.5,.55,.25))
        k.pop()
    k.st=1; k.lathe([(1.65,0),(1.65,.35),(0,.35)],12.6,Y0,zbot+5.0 if 0 else zbot+3.8,STONE,V(1.0,.72,.62),20)    # 계단 발치의 둥근 돌(코욜샤우키)
    k.st=2
    for x in(-50,50): k.box(13,5,20,x,0,40,PLAST,WH*.95); k.box(13.8,.9,20.8,x,5,40,PLAST,RD)
# ───────── 마추픽추 ───────── 산줄기 위의 도시. 산과 도시의 거리·높이를 줄이고 집 수를 덜었다. 정면(+z) = 남쪽(파수꾼의 집 쪽)에서 본 모습
def machu(k):
    GR=V(.44,.58,.24); GR2=V(.30,.44,.18); RK=V(.95,.92,.84); GN=V(1.45,1.40,1.28); TH=V(1.05,.80,.46); r=np.random.default_rng(1450)
    U=np.linspace(0,1,(64 if not k.lo else 22)+1); nt=9 if not k.lo else 4; th=3.3 if not k.lo else 7.0
    zc=lambda u:lerp(96,-78,u); xc=lambda u:9*np.sin(u*3.2+.4)-6*u; base=lambda u:np.interp(u,[0,.10,.30,.34,.62,.66,.86,1.],[20,18.5,6,2,0,1,3,15])
    wl=lambda u:np.interp(u,[0,.1,.3,.5,.8,1],[15,20,30,33,24,6]); wr=lambda u:np.interp(u,[0,.1,.3,.5,.8,1],[16,22,27,30,27,6])
    k.st=1; END={0:[],1:[]}
    def edge(s,o,y): w=(wl(U) if s<0 else wr(U)); wob=1.3*np.sin(U*23+o*.35)+.9*np.sin(U*41+o); return np.stack([xc(U)+s*(w+o+wob*min(1,o/6+.2)),base(U)+y,zc(U)+.0*U],-1)
    L0,R0=edge(-1,0,0),edge(1,0,0); k.surf(lambda u,w:np.stack([np.interp(u,U,L0[:,0])*(1-w)+np.interp(u,U,R0[:,0])*w,np.interp(u,U,L0[:,1])+.35*np.sin(u*60)*np.sin(w*19)*0,np.interp(u,U,L0[:,2])],-1),len(U)-1,8 if not k.lo else 3,LEATH,lambda v,n:GR*(1+.12*np.sin(v[:,0]*.35)*np.sin(v[:,2]*.27))[:,None])
    for s in(-1,1):
        o,y=0.,0.; A=L0 if s<0 else R0
        for j in range(nt):
            h=th*(1+.12*((j*7)%3-1)); dw=(3.3 if not k.lo else 7.4)*(1+.15*((j*5)%3-1)); B=edge(s,o+.5,y-h); C=edge(s,o+.5+dw,y-h)
            out=(s,.1,0); n=len(U)-1; i=np.arange(n)
            for a,b,m,c,nn in((A,B,STONE,GN*(.98-.05*(j%2)),None),(B,C,LEATH,GR*(1.0 if j%2 else .9),(0,1,0))):
                v=np.stack([a[i],a[i+1],b[i+1],b[i]],1).reshape(-1,3); t=a[i+1]-a[i]
                if nn is None: q=np.stack([-t[:,2],0*t[:,0],t[:,0]],-1); q/=ln(q)[:,None]; q*=np.sign(q[:,:1]*s); q=q+V(0,.12,0)
                else: q=np.tile(V(nn),(n,1))
                e=i*4; k.add(v,np.repeat(q,4,0),np.concatenate([np.stack([e,e+1,e+2],1),np.stack([e,e+2,e+3],1)]),m,c)
            END[0]+=[(s,A[0]),(s,B[0]),(s,C[0])]; END[1]+=[(s,A[-1]),(s,B[-1]),(s,C[-1])]; A=C; o+=.5+dw; y-=h
        # 아래 비탈: 골짜기로 떨어지는 바위와 숲
        A2=A.copy(); k0=len(U)-1
        def slope(u,w,A=A2,s=s): a=np.stack([np.interp(u,U,A[:,q]) for q in range(3)],-1); f=w**1.15; x=a[:,0]+s*(f*40+4*np.sin(u*31+w*4)*w+3*np.sin(u*67+w*9)*w); return np.stack([x,lerp(a[:,1],-62.,f)+6*np.sin(u*26)*np.sin(w*np.pi)+3.5*np.sin(u*59+w*7)*np.sin(w*np.pi),a[:,2]*(1+.10*w)],-1)
        k.surf(slope,k0,12 if not k.lo else 4,LEATH,lambda v,n:np.where((n[:,1]<.36+.12*np.sin(v[:,0]*.2+v[:,2]*.13))[:,None],RK*.72,GR2*.9),(s,.6,0))
    for e in(0,1):      # 단의 끝면을 막는다
        for a,b in zip(END[e][:-1],END[e][1:]):
            if a[0]==b[0]: p,q=a[1],b[1]; k.quad((p[0],p[1],p[2]),(q[0],q[1],q[2]),(q[0]+a[0]*2,-62,q[2]),(p[0],-62,p[2]),LEATH,GR2,(0,0,1 if e==0 else -1))
        for s in(-1,1): p=[x for t,x in END[e] if t==s][-1]; k.add([(p[0],p[1],p[2]),(p[0]+s*40,-62,p[2]),(p[0],-62,p[2])],[(0,0,1 if e==0 else -1)]*3,[[0,1,2]],LEATH,GR2)
    # 앞뒤 마구리
    for e,u in((1,0),(-1,1)):
        i=0 if u==0 else -1; z=zc(u); yb=float(base(u)); k.surf(lambda a,w:np.stack([xc(u)+(a*2-1)*lerp(np.interp(u,[0,1],[16,6]),100,w**1.1)+2*np.sin(a*30)*w,lerp(yb,-62,w)+4*np.sin(a*17+w*5)*np.sin(w*np.pi),z+e*(w*14+5*np.sin(a*9)*w*np.sin(a*np.pi))],-1),26 if not k.lo else 10,10 if not k.lo else 4,LEATH,lambda v,n:np.where((n[:,1]<.10+.14*np.sin(v[:,0]*.2+v[:,1]*.3))[:,None],RK*.72,GR2*.9),(0,.6,e))
    # 와이나픽추와 작은 봉우리
    def peak(cx,cz,R,H,y0,seed,pw=1.35):
        q=np.random.default_rng(seed).uniform(0,TAU,8)
        def F(u,w): a=u*TAU; rr=np.clip(1-w**1.5,0,1)**.72*(1-.28*w); rg=1+.16*np.sin(a*3+q[0]+w*2)+.09*np.sin(a*7+q[1]+w*5)+.05*np.sin(a*13+q[2]-w*9); return np.stack([cx+np.cos(a)*R*rr*rg+4*w*np.sin(q[3]),y0+H*w**pw*(1+.05*np.sin(a*5+w*11+q[4])*(1-w)),cz+np.sin(a)*R*.86*rr*rg],-1)+np.stack([2.2*np.sin(a*9+w*13),0*a,2.2*np.cos(a*11-w*17)],-1)*(np.sin(w*np.pi))[:,None]
        k.surf(F,60 if not k.lo else 18,30 if not k.lo else 9,LEATH,lambda v,n:np.where((n[:,1]<.30+.16*np.sin(v[:,1]*.23+v[:,0]*.3)*np.cos(v[:,2]*.21))[:,None],RK*(.80+.10*np.sin(v[:,1]*.9))[:,None],GR2*(.9+.2*np.clip(n[:,1],0,1))[:,None]),lambda v:v-V(cx,y0,cz)+V(0,8,0))
    peak(-6,-116,54,150,-62,3,1.0); peak(-52,-98,34,84,-62,5,1.0)
    yy=lambda x,z:float(base((96-z)/174.))
    def house(x,z,w,d,h,ry=0,roof=True,y=None):      # 박공 초가집. 벽은 안으로 기운다
        k.st=2; k.push(x,(yy(x,z) if y is None else y)-.2,z,ry); k.frus(w,d,w*.95,d*.93,h,0,0,0,STONE,GN*r.uniform(.92,1.08)); g=d*.62
        for s in(1,-1): k.add([(s*w*.475,h,-d*.465),(s*w*.475,h,d*.465),(s*w*.475,h+g*.94,0)],[(s,0,0)]*3,[[0,1,2]],STONE,GN)
        for q in((-1,1) if w>6 else (0,)): k.frus(1.1,.2,.85,.2,h*.66,q*w*.24,0,d*.495,PLAST,(.07,.06,.055))
        if not k.lo: [k.frus(.55,.16,.45,.16,.8,q*w*.40,h*.5,d*.485,PLAST,(.08,.07,.06)) for q in(-1,1)]
        if roof:
            k.st=3
            for s in(1,-1): k.quad((-w/2-.5,h-.35,s*(d/2+.55)),(w/2+.5,h-.35,s*(d/2+.55)),(w/2+.5,h+g+.25,0),(-w/2-.5,h+g+.25,0),FUR,TH*r.uniform(.9,1.08),(0,d*.6,s*g)); k.quad((-w/2-.5,h-.65,s*(d/2+.50)),(w/2+.5,h-.65,s*(d/2+.50)),(w/2+.5,h-.35,s*(d/2+.55)),(-w/2-.5,h-.35,s*(d/2+.55)),FUR,TH*.7,(0,0,s))
            k.tb([(-w/2-.55,h+g+.25,0),(w/2+.55,h+g+.25,0)],.25,5,FUR,TH*.85)
        k.pop(); k.st=2
    # 가운데 광장을 사이에 두고 두 구역. 계단처럼 층이 진다
    for s,x0,rows,h0 in((-1,-14.,4,0),(1,13.,4,0)):
        for c in range(rows):
            xx=x0+s*c*5.3
            for z in np.arange(26,-46,-11.5 if not k.lo else -23):
                zz=z+r.uniform(-1.5,1.5)
                if r.uniform()<.14: continue
                x=xx+float(xc((96-zz)/174.)); u=(96-zz)/174.; lim=(wl if s<0 else wr)(u)-3.2
                if abs(x-float(xc(u)))>lim: continue
                yb=yy(x,zz)+(c*1.5 if s<0 else c*.9); (k.box(5.1,c*1.5 if s<0 else c*.9,10.6,x,yy(x,zz)-.1,zz,STONE,GN*.92) if c else None); house(x,zz,r.uniform(6.6,8.6),r.uniform(3.9,4.6),r.uniform(2.6,3.2),np.pi/2*(1 if s<0 else -1)+r.uniform(-.06,.06),r.uniform()>.24,yb)
    # 태양의 신전(둥근 탑) · 인티와타나 언덕 · 세 창문의 신전 · 파수꾼의 집
    u=.40; x,z=float(xc(u))-20,float(zc(u)); k.push(x,yy(x,z),z); k.lathe([(4.6,0),(4.2,3.),(4.0,5.6),(3.4,5.6)],0,0,0,STONE,GN*1.12,20 if not k.lo else 9,True,0,-.6,np.pi+1.1); [k.frus(.8,.3,.65,.3,1.3,4.15*np.sin(a),2.9,4.15*np.cos(a),PLAST,(.07,.06,.06),True,a) for a in(.6,1.6,2.6)]; k.pop()
    u=.60; x,z=float(xc(u))-25,float(zc(u)); k.st=1
    for j in range(5): k.lathe([(11-j*1.9,0),(10.7-j*1.9,2.3),(0,2.3)],x,yy(x,z)-.5+j*2.3,z,STONE,GN*(.95+.03*(j%2)),12 if not k.lo else 8,False,.3); k.lathe([(10.4-j*1.9,0),(8.9-j*1.9,.06)],x,yy(x,z)-.5+(j+1)*2.3,z,FUR,GR,12 if not k.lo else 8,False,.3)
    k.st=2; yt=yy(x,z)+11; k.box(4.2,.9,3.2,x,yt,z,STONE,GN*1.15,.2); k.box(2.4,.6,1.8,x+.2,yt+.9,z,STONE,GN*1.2,.2); k.frus(.85,.75,.62,.55,1.9,x+.3,yt+1.5,z,STONE,GN*1.25,True,.2)
    u=.53; x,z=float(xc(u))-10,float(zc(u)); k.push(x,yy(x,z),z,np.pi/2); k.box(10.5,4.2,1.1,0,0,0,STONE,GN*1.16); [k.frus(1.35,1.3,1.15,1.3,1.7,q*3,1.1,0,PLAST,(.10,.10,.11)) for q in(-1,0,1)]; k.pop()
    u=.06; x,z=float(xc(u))-4,float(zc(u)); house(x,z,8.6,4.8,3.2,.15)
    for q in range(9 if not k.lo else 4):     # 앞쪽 밭의 단: 파수꾼의 집에서 도시로 내려간다
        u=lerp(.11,.30,(q+.5)/(9 if not k.lo else 4)); z=float(zc(u)); w=float(wl(u)+wr(u))-2; y=float(base(u)); k.box(w,1.9 if not k.lo else 3.2,.8,float(xc(u))+(wr(u)-wl(u))/2,y-1.1,z,STONE,GN*(1-.05*(q%2)))
    k.st=3
    for i in range(44 if not k.lo else 8):    # 나무
        u=r.uniform(.05,.95); s=r.choice([-1,1]); o=r.uniform(38,60); w=(wl if s<0 else wr)(u); x=float(xc(u))+s*(float(w)+o*.9); y=float(base(u))-34-(o-38)*1.0; q=r.uniform(1.6,3.0); k.sd(lambda p:ell(p,(0,q*.6,0),(q,q*.9,q))-.14*ns(p,2.6),(-q*1.3,-q*.5,-q*1.3),(q*1.3,q*1.8,q*1.3),q*.24,46,FUR,GR2*r.uniform(.75,1.05),q*.5,.5) if 0 else k.lathe([(0,0),(q,q*.5),(q*.8,q*1.2),(0,q*1.7)],x,y,float(zc(u)),FUR,GR2*r.uniform(.7,1.0),7 if not k.lo else 4)
    k.st=2
