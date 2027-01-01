# 몽골 기병·보병 3D 메시 굽기 → ../cavalry.bin
# 준비: pip install scikit-image fast-simplification · g++ -O3 -o /tmp/ao ../../../museum/silkroad/tools/ao.cpp -lpthread   쓰는 법: AO=/tmp/ao python3 make_cavalry.py
# 말 몸체 · 마구 · 기수 · 활과 깃발을 거리장(SDF)으로 따로 빚어 표면을 뜨고, 주변광 가림(AO)과 뼈 무게를 점마다 굽는다. 앞 = +x, 위 = +y, 오른쪽 = +z, 단위 m
from forge import *
# ── 말 ──  (다리 = 어깨·무릎·발목, 앞다리와 뒷다리)
FL=[((.47,1.10,.135),.150),((.46,.80,.150),.088),((.485,.50,.150),.058),((.480,.44,.150),.043),((.480,.20,.150),.034),((.485,.155,.150),.044),((.530,.075,.150),.038)]
HL=[((-.60,1.14,.135),.205),((-.47,.86,.155),.125),((-.70,.58,.150),.068),((-.725,.52,.150),.056),((-.700,.22,.150),.036),((-.695,.16,.150),.046),((-.645,.075,.150),.039)]
def horse(p,legs=True):
    q=abz(p)
    b=cap(p,(-.50,1.16,0),(.40,1.13,0),.285,.295); b=sm(b,ell(p,(-.60,1.215,0),(.33,.285,.265)),.16); b=sm(b,ell(p,(.47,1.15,0),(.27,.335,.245)),.16); b=sm(b,ell(p,(-.06,1.03,0),(.52,.215,.285)),.14)
    b=sm(b,ell(q,(-.66,1.20,.12),(.26,.24,.155)),.07); b=sm(b,ell(p,(.30,1.435,0),(.26,.085,.09)),.12); b=sm(b,ell(q,(.60,1.03,.09),(.12,.15,.10)),.06)
    b=sm(b,sweep(p,[((.56,1.26,0),.245),((.80,1.50,0),.170),((1.00,1.73,0),.118)],.10),.16); b=sm(b,sweep(p,[((.74,1.62,0),.075),((.92,1.80,0),.055),((1.03,1.90,0),.05)],.05),.06)
    h=cap(p,(1.05,1.80,0),(1.40,1.52,0),.112,.066); h=sm(h,ell(q,(1.095,1.725,.035),(.115,.105,.060),-.6),.05); h=sm(h,ell(p,(1.435,1.495,0),(.070,.064,.056)),.05); h=sm(h,cap(p,(1.16,1.63,0),(1.40,1.455,0),.045,.036),.04)
    h=sm(h,ell(q,(1.135,1.785,.070),(.055,.034,.026),-.65),.03); h=sm(h,-(-ell(q,(1.165,1.765,.093),(.026,.018,.016),-.65)),.012); h=np.maximum(h,-cap(q,(1.462,1.515,.046),(1.482,1.528,.050),.013,.010)); h=np.maximum(h,-box(rot(p,(1.44,1.455,0),-.68),(.075,.0035,.09),.002))
    b=sm(b,h,.06); e=cap(q,(1.005,1.875,.052),(.985,2.015,.070),.036,.008); e=np.maximum(e,-cap(q,(1.030,1.93,.064),(1.012,2.02,.076),.018,.006)); b=sm(b,e,.025)
    b=sm(b,cap(p,(-.86,1.30,0),(-.95,1.22,0),.06,.045),.05)
    if legs:
        for L,k in((FL,.10),(HL,.12)): b=sm(b,sweep(q,L,.045),k)
        b=sm(b,cap(q,(-.745,.60,.150),(-.775,.555,.150),.030,.020),.03)
    b=b-.004*ns(p,34)*ss(1.6,1.0,p[...,0])*ss(.75,1.0,p[...,1]); return b
def hoof(p):
    q=abz(p); d=None
    for x in(.555,-.622):
        r=np.hypot((q[...,0]-x)*.92,q[...,2]-.150); c=np.maximum(r-(.062-.32*q[...,1]*.55),np.abs(q[...,1]-.030)-.034)-.006; d=c if d is None else np.minimum(d,c)
    return d
def shell(p,a,b): d=horse(p,False); return np.maximum(d-b,a-d)
def mane(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; st=np.sin(x*52+y*30+2*np.sin(y*11))*.010+np.sin(x*23-y*41+z*30)*.008
    d=sweep(p,[((.52,1.56,.0),.030),((.74,1.70,.0),.050),((.93,1.89,.0),.050),((1.06,1.945,.0),.034)],.04)
    f=sweep(p,[((.58,1.50,.115),.05),((.78,1.60,.105),.065),((.95,1.76,.085),.055)],.05); f=sm(f,d,.07); f=sm(f,cap(p,(1.08,1.94,.0),(1.20,1.80,.012),.038,.014),.03); return f-st
def tail(p):
    x,y=p[...,0],p[...,1]; st=np.sin(p[...,2]*70+3*np.sin(y*9))*.010+np.sin(x*60+y*7)*.008; return sweep(p,[((-.90,1.27,0),.040),((-1.02,1.14,0),.062),((-1.06,.86,0),.078),((-1.04,.56,0),.060),((-1.03,.38,0),.014)],.05)-st
def blanket(p):   # 언치: 몸통에서 띄운 껍질을 자락 모양으로 자른다
    x,y=p[...,0],p[...,1]; s=shell(p,.006,.028); return np.maximum(s-.004*np.sin(x*30),np.maximum(np.abs(x+.08)-.37,.985+.05*np.cos((x+.08)*4.2)-y))
def saddle(p):
    q=abz(p); s=ell(p,(-.06,1.505,0),(.31,.060,.205)); s=sm(s,ell(rot(p,(.235,1.555,0),-.25),(0,0,0),(.036,.120,.150)),.045); s=sm(s,ell(rot(p,(-.355,1.545,0),.35),(0,0,0),(.036,.090,.175)),.045)
    fl=np.maximum(shell(p,.026,.044),np.maximum(np.abs(p[...,0]+.02)-.19,1.10-p[...,1])); return sm(s,fl,.03)
def band(p,n,c,w,a,b): return np.maximum(shell(p,a,b),np.abs((p-V(c))@(V(n)/np.linalg.norm(n)))-w)
def tack(p):
    x,y=p[...,0],p[...,1]; d=np.maximum(band(p,(.50,1,0),(.50,1.17,0),.024,.004,.020),np.maximum(x-.92,.22-x)); d=np.minimum(d,np.maximum(np.maximum(band(p,(-.95,1,0),(-.80,1.10,0),.021,.003,.020),x+.36),1.02-y)); d=np.minimum(d,np.maximum(band(p,(1,0,0),(.12,1,0),.026,.004,.020),y-1.35))
    for n,c in(((.80,-.62,0),(1.345,1.56,0)),((.62,-.78,0),(1.12,1.76,0))): d=np.minimum(d,np.maximum(band(p,n,c,.0145,.003,.015),1.0-x))
    q=abz(p); d=np.minimum(d,cap(q,(1.115,1.80,.105),(1.335,1.585,.082),.012,.012)); return d
def tassel(p): return cap(p,(.80,1.04,0),(.83,.80,0),.026,.070)-.012*np.sin(p[...,0]*90)*np.sin(p[...,2]*90)
def bits(p):
    q=abz(p); d=ln(q-V(1.355,1.515,.082))-.024; d=np.minimum(d,ln(q-V(.80,1.075,.0))-.036); d=np.minimum(d,ln(q-V(.72,1.12,.185))-.026)
    st=np.abs(ln((q-V(.10,.80,.385))*V(1,.95,0))-.068); st=np.hypot(st,(q[...,2]-.385))-.011; st=np.minimum(st,box(q-V(.10,.735,.385),(.062,.009,.040),.006)); st=np.minimum(st,cap(q,(.10,.865,.385),(.02,1.18,.33),.010,.010)); return np.minimum(d,st)
# ── 기수 ──  안장 위 기준점 (-.05,1.58,0)
def body(p,arms):
    q=abz(p); b=cap(p,(-.05,1.64,0),(-.02,1.98,0),.165,.165); b=sm(b,ell(p,(-.015,2.07,0),(.150,.130,.215)),.10); b=sm(b,sweep(q,[((-.03,1.62,.11),.135),((.19,1.47,.275),.108),((.21,1.38,.315),.098)],.06),.08); b=sm(b,cap(q,(.21,1.38,.32),(.13,1.10,.355),.098,.090),.05)
    for a in arms: b=sm(b,sweep(p,a,.03),.045)
    x,y=p[...,0],p[...,1]; return b-.006*np.sin(y*44+x*20+2*np.sin(p[...,2]*14))*ss(2.05,1.7,y)-.005*np.sin(x*40+p[...,2]*38)*ss(1.75,1.45,y)
def boots(p): q=abz(p); b=sweep(q,[((.135,1.13,.355),.078),((.09,.86,.372),.056),((.085,.80,.378),.050)],.03); b=sm(b,sweep(q,[((.055,.785,.380),.044),((.175,.775,.388),.042),((.245,.800,.392),.022)],.03),.03); return b
def vest(p,arms):   # 찰갑: 가슴 · 어깨 · 허벅지 드림
    d=body(p,[]); x,y=p[...,0],p[...,1]; q=abz(p); a=np.maximum(np.maximum(d-.030,-d+.006),np.maximum(1.63+.02*np.cos(x*9)-y,y-2.135)); a=np.maximum(a,-(np.hypot(x-.0,q[...,2])-.075) if 0 else -(ln((p-V(0,2.20,0))*V(1,1.2,1))-.115)); 
    s=ell(q,(-.01,2.055,.245),(.125,.150,.060)); s=np.maximum(s,-(ell(q,(-.01,2.02,.215),(.105,.135,.050)))); sk=np.maximum(np.maximum(d-.034,-d+.008),np.maximum(np.maximum(1.33-y,y-1.655),np.maximum(.10-q[...,2],-.10-x+0*x))); return np.minimum(np.minimum(a,s),sk)
def belt(p): d=body(p,[]); return np.maximum(np.maximum(d-.046,-d),np.abs(p[...,1]-1.745+.10*p[...,0])-.027)
H0=(.045,2.335,0)
def head(p):
    q=abz(p); h=ell(p,(.040,2.355,0),(.103,.122,.088)); h=sm(h,ell(p,(.070,2.285,0),(.076,.070,.066)),.04); h=sm(h,cap(p,(-.005,2.13,0),(.015,2.26,0),.064,.060),.04); h=sm(h,cap(p,(.136,2.365,0),(.158,2.322,0),.013,.019),.016); h=sm(h,ell(q,(.105,2.330,.045),(.034,.024,.026)),.02); h=sm(h,cap(q,(.128,2.386,.018),(.112,2.388,.060),.011,.010),.014); h=np.maximum(h,-ell(q,(.140,2.366,.037),(.016,.011,.017))); h=sm(h,ell(p,(.136,2.286,0),(.016,.010,.024)),.010); h=sm(h,ell(q,(.030,2.345,.092),(.020,.030,.010)),.01); return h
def helm(p):
    q=p-V(.030,2.395,0); d=np.maximum(ell(q,(0,0,0),(.126,.160,.112)),-q[...,1]); d=np.maximum(d,-ell(q,(0,0,0),(.114,.148,.100))); an=np.arctan2(q[...,2],q[...,0]); d=d-.0035*np.cos(an*8)*ss(.16,.0,q[...,1]); d=sm(d,cap(q,(0,.150,0),(0,.245,0),.026,.007),.02); rim=np.maximum(np.abs(np.hypot(q[...,0]*.95,q[...,2]*1.07)-.120)-.010,np.abs(q[...,1]-.006)-.016); d=np.minimum(d,rim-.003); d=np.minimum(d,box(rot(q,(.135,-.004,0),-.35),(.034,.005,.062),.004)); return d
def avent(p): q=p-V(.020,2.30,0); d=ell(q,(0,0,0),(.128,.165,.118)); d=np.maximum(np.abs(d)-.010,q[...,1]-.095); d=np.maximum(d,q[...,0]-.030-.30*np.maximum(-q[...,1]-.05,0)); return np.maximum(d,-.135-q[...,1])
def plume(p): st=np.sin(p[...,0]*90+p[...,2]*60)*.006; return sweep(p,[((.030,2.632,0),.012),((-.03,2.66,0),.024),((-.13,2.60,0),.032),((-.20,2.47,0),.010)],.02)-st
def cloak(p): q=abz(p); d=ell(p,(-.02,2.155,0),(.150,.052,.170)); d=np.maximum(d,-cap(p,(0,2.0,0),(.01,2.5,0),.062,.062)); return d-.008*np.sin(p[...,0]*60+3*p[...,2])*np.sin(p[...,2]*55)
ARC=[[((-.01,2.115,-.20),.084),((.24,2.135,-.235),.066),((.52,2.205,-.205),.044)],[((-.01,2.115,.20),.084),((-.245,2.175,.265),.062),((-.03,2.218,.075),.042)]]   # 왼손에 활, 오른손으로 시위
LAN=[[((-.01,2.115,.20),.086),((.13,1.89,.335),.068),((.33,1.98,.345),.046)],[((-.01,2.115,-.20),.086),((.10,1.86,-.255),.070),((.34,1.80,-.075),.045)]]
def hands(p,a): return np.minimum(sm(ln(p-V(a[0]))-.046,cap(p,V(a[0])+V(.0,.035,0),V(a[0])+V(.02,-.04,0),.030,.028),.02),sm(ln(p-V(a[1]))-.044,cap(p,V(a[1])+V(-.02,.0,.02),V(a[1])+V(.03,.012,0),.030,.022),.02))
B0=V(.585,2.222,-.200)
def bow(p):
    q=p-B0; g=q.copy(); g[...,1]=np.abs(q[...,1]); d=cap(g,(0,0,0),(.030,.13,0),.022,.019); d=sm(d,cap(g,(.030,.13,0),(-.055,.33,0),.019,.015),.02); d=sm(d,cap(g,(-.055,.33,0),(-.140,.44,0),.015,.012),.02); return sm(d,cap(g,(-.140,.44,0),(-.105,.545,0),.012,.009),.015)
NOCK=V(.015,2.222,.035); TIP=[B0+V(-.110,.535,0),B0+V(-.110,-.535,0)]
def quiver(p): q=rot(p,(-.235,1.62,.255),.62); return box(q,(.052,.215,.034),.022)
def case(p): q=rot(p,(-.17,1.55,-.285),-.75); return np.maximum(ell(q,(0,0,0),(.105,.30,.036)),q[...,1]-.17)-.004   # 활집
def sabre(p): d=sweep(p,[((.10,1.70,-.265),.016),((-.12,1.55,-.325),.017),((-.36,1.44,-.355),.016),((-.58,1.40,-.370),.009)],.02); return np.minimum(d,cap(p,(.10,1.70,-.265),(.20,1.775,-.248),.015,.017))
S0=V(.355,2.00,.350)
def shaft(p): return cap(p,S0+V(-.055,-1.05,.02),S0+V(.095,1.62,-.03),.0165,.0125)
def blade(p):
    a=S0+V(.095,1.62,-.03); q=rot(p,a,.056); w=.030*ss(.30,.06,q[...,1])*ss(-.02,.05,q[...,1])+.004; d=np.maximum(np.abs(q[...,0])*.9+np.abs(q[...,2])*2.6-w,np.abs(q[...,1]-.13)-.16); return np.minimum(d*.6,cap(p,a+V(0,-.07,0),a+V(.0,.02,0),.020,.017))
def shield(p): q=p-V(.17,1.86,-.36); q=rot(q,(0,0,0),.25,1); r=np.hypot(q[...,0],q[...,1]); d=np.maximum(np.abs(q[...,2]-.10*r*r*2+.0)-.012,r-.255); d=np.minimum(d,np.hypot(r-.252,q[...,2]-.012)-.014); return np.minimum(d,ell(q,(0,0,-.012),(.065,.065,.045)))
# ── 보병 ──
def fbody(p):
    q=abz(p); b=cap(p,(0,.98,0),(.01,1.24,0),.165,.170); b=sm(b,ell(p,(0,1.36,0),(.150,.130,.215)),.10); b=sm(b,cap(p,(0,.95,0),(0,.62,0),.175,.215),.10); b=sm(b,sweep(p,[((0,1.41,.20),.080),((.05,1.17,.29),.066),((.27,1.16,.27),.045)],.03),.045); b=sm(b,sweep(p,[((0,1.41,-.20),.080),((.08,1.16,-.28),.066),((.28,1.20,-.18),.045)],.03),.045); return b-.007*np.sin(np.arctan2(p[...,2],p[...,0])*9+p[...,1]*4)*ss(1.0,.7,p[...,1])
def fvest(p): d=fbody(p); y=p[...,1]; a=np.maximum(np.maximum(d-.028,-d+.004),np.maximum(.74-y,y-1.43)); q=abz(p); a=np.maximum(a,-(cap(q,(.05,1.17,.29),(.27,1.16,.27),.085,.075))); return np.minimum(a,np.maximum(ell(q,(-.01,1.36,.245),(.12,.14,.058)),-ell(q,(-.01,1.33,.215),(.10,.125,.048))))
def flegs(p): q=abz(p); return sm(sweep(q,[((0,.66,.095),.085),((.015,.42,.10),.066),((-.005,.12,.10),.048)],.03),sweep(q,[((-.03,.05,.10),.046),((.12,.035,.108),.040)],.02),.03)
OF=V(-.05,-.715,0)
def fhead(p): return head(p-V(-.02,-.715,0))
def fhelm(p): return helm(p-V(-.02,-.715,0))
def fspear(p): return cap(p,(.24,.0,.29),(.33,2.18,.27),.0165,.012)
def fblade(p): return blade(p-V(.33,2.18,.27)+(S0+V(.095,1.62,-.03)))
def fshield(p): q=rot(p,(.33,1.05,-.17),.35,1); d=np.maximum(np.maximum(np.abs(q[...,2])-.0,0),0); return box(np.stack([q[...,2]*0+q[...,0]+.10*(q[...,2]*4)**2*0,q[...,1],q[...,2]],-1),(.018,.40,.225),.016)
def fhand(p): return np.minimum(ln(p-V(.285,1.16,.275))-.050,ln(p-V(.30,1.20,-.17))-.046)
# 뼈: 0 몸통 · 1~3 왼앞(위·아래·발) · 4~6 오른앞 · 7~9 왼뒤 · 10~12 오른뒤 · 13 목 · 14 머리 · 15 꼬리 · 16 꼬리끝 · 17 허리 · 18 가슴 · 19 기수 머리 · 20 시위 당긴 손
def skin(M):
    v=M['v']; x,y,z=v.T
    for f,(L,kn,an,top) in enumerate(((FL,.49,.165,1.06),(HL,.565,.17,1.10))):
        cx=np.interp(y,[a[0][1] for a in L[::-1]],[a[0][0] for a in L[::-1]]); s0=(np.abs(x-cx)<.27)&((x>-.05)==(f==0))&(y<top)
        for side in(0,1):
            s=s0&((z>0) if side==0 else (z<=0)); B=1+f*6+side*3; up=s&(y>=kn+.07); M['a'][up]=0; M['b'][up]=B; M['w'][up]=1-ss(top-.34,top,y[up])
            mi=s&(y<kn+.07)&(y>=an+.05); M['a'][mi]=B; M['b'][mi]=B+1; M['w'][mi]=1-ss(kn-.07,kn+.07,y[mi]); lo=s&(y<an+.05); M['a'][lo]=B+1; M['b'][lo]=B+2; M['w'][lo]=1-ss(an-.05,an+.05,y[lo])
    d=(x-.52)*.70+(y-1.30)*.71; s=(x>.45)&(y>1.12); M['a'][s]=0; M['b'][s]=13; M['w'][s]=ss(.0,.42,d[s]); d2=(x-.98)*.62-(y-1.80)*.35; s=(x>.92)&(y>1.38); M['a'][s]=13; M['b'][s]=14; M['w'][s]=ss(-.06,.09,d2[s]); return M
def neckbone(M): x,y=M['v'][:,0],M['v'][:,1]; skin(M); return M
def coatcol(v,n):
    x,y,z=v.T; d=np.zeros(len(v)); d=np.maximum(d,1-ss(.35,.72,y)); d=np.maximum(d,.75*(1-ss(.965,1.03,x)*0)*0); d=np.maximum(d,.85*ss(1.30,1.46,x)); d=np.maximum(d,.55*ss(1.44,1.53,y)*(x<.5)); l=(1-ss(.86,1.05,y))*(np.abs(x)<.45)*.5
    c=np.tile(V(1,1,1),(len(v),1)); c=c*(1-.72*d[:,None])+V(.22,.18,.13)*l[:,None]; az=np.abs(z); eye=ln(np.stack([x-1.162,y-1.767,az-.096],-1))<.021; c[eye]=V(.03,.022,.018); nos=ln(np.stack([x-1.474,y-1.522,az-.048],-1))<.017; c[nos]=V(.05,.03,.03); c[(y>1.92)&(x>.9)]*=.72; return c
def facecol(oy):
    def f(v,n):
        x,y,z=v.T; y=y-oy; c=np.tile(V(.80,.575,.42),(len(v),1)); az=np.abs(z); c[ln(np.stack([x-.137,(y-2.366)*1.5,az-.038],-1))<.0135]=V(.05,.035,.03); c[(np.abs(y-2.391-.06*(az-.04))<.0075)&(az>.016)&(az<.066)&(x>.08)]=V(.10,.07,.055); must=(np.abs(y-2.302+.28*az)<.009)&(x>.10)&(az<.045); c[must]=V(.09,.06,.05); c[(np.abs(y-2.286)<.006)&(az<.022)&(x>.11)]=V(.62,.33,.27); c[(y<2.255)&(y>2.205)&(x>.105)&(az<.028)]=V(.10,.07,.055); return c
    return f
def robecol(cuff=True):
    def f(v,n):
        x,y,z=v.T; c=np.tile(V(1,1,1),(len(v),1)); e=(y<1.17)&(np.abs(z)>.2); c[e]=V(1.6,1.25,.65); lap=np.abs((z+.0)*.9+(y-1.95)*.55)<.022; c[lap&(x>.05)&(y>1.76)&(np.abs(z)<.17)]=V(1.7,1.35,.7); return c
    return f
RED,GOLD,STEEL,DK=(.42,.055,.045),(.86,.62,.26),(.92,.90,.86),(.30,.20,.13)
def build(lo):
    h=.021 if lo else .0125; k=.17 if lo else 1.; g=lambda n:max(24,int(n*k)); q=.021 if lo else .009
    HR=[skin(mesh(horse,(-1.02,.02,-.40),(1.56,2.06,.40),h,g(11000),COAT,coatcol,1,4)), skin(mesh(hoof,(-.74,-.02,-.26),(.68,.10,.26),.016 if lo else .009,g(700),LEATH,(.12,.10,.09)))]
    m=mesh(mane,(.44,1.36,-.10),(1.26,2.04,.22),h,g(1900),HAIR,(1,1,1),3); neckbone(m); HR.append(m)
    m=mesh(tail,(-1.20,.32,-.14),(-.82,1.36,.14),h,g(1300),HAIR,(1,1,1),3); y=m['v'][:,1]; m['a'][:]=15; m['b'][:]=16; m['w']=1-ss(.62,1.12,y); s=y>1.18; m['a'][s]=0; m['b'][s]=15; m['w'][s]=1-ss(1.18,1.30,y[s]); HR.append(m)
    def bcol(v,n): x,y,z=v.T; e=np.minimum(.37-np.abs(x+.08),y-(.985+.05*np.cos((x+.08)*4.2))); c=np.tile(V(1,1,1),(len(v),1)); c[(e<.032)|((e>.075)&(e<.095))]=V(GOLD)*1.9; return c
    HR.append(bone(mesh(blanket,(-.52,.90,-.42),(.38,1.62,.42),h,g(2600),FELT,bcol,2),0))
    HR.append(bone(mesh(saddle,(-.46,1.05,-.42),(.32,1.72,.42),h*.95,g(2200),LEATH,lambda v,n:np.where((v[:,1]>1.60)[:,None],V(.72,.50,.24),V(.42,.22,.12)),0),0))
    for f,lo_,hi_,n,mt,c in((tack,(-.98,.80,-.40),(1.50,2.0,.40),2600,LEATH,(.30,.16,.09)),(bits,(-.05,.68,-.46),(1.42,1.58,.46),900,IRON,GOLD),(tassel,(.68,.74,-.10),(.94,1.10,.10),260,HAIR,(1.1,.13,.09))):
        m=mesh(f,lo_,hi_,min(h,.0135),g(n) if not lo else int(n*.26),mt,c); x=m['v'][:,0]; neckbone(m); s=x<.45; m['a'][s]=0; m['b'][s]=0; m['w'][s]=0; HR.append(m)
    if not lo:
        for s in(1,-1): m=tube([(1.36,1.51,.09*s),(1.15,1.50,.17*s),(.86,1.60,.19*s),(.58,1.76,.14*s),(.36,1.80,-.05)],.0085,5,LEATH,(.26,.13,.07)); neckbone(m); x=m['v'][:,0]; m['w']=ss(.4,1.1,x); m['a'][:]=0; m['b'][:]=13; HR.append(m)
    def rider(kind):
        A=ARC if kind=='archer' else LAN; L=[]; R=(-.42,1.0,-.48); T=(.62,2.36,.48); rl=((.560,2.215,-.205),(.005,2.218,.045)) if kind=='archer' else ((.350,1.995,.347),(.365,1.795,-.060))
        m=mesh(lambda p:body(p,A),R,T,h*.95,g(5200),SILK if kind!='archer' else FELT,robecol(),2); x,y,z=m['v'].T; m['a'][:]=17; m['b'][:]=18; m['w']=ss(1.58,1.92,y); L.append(m)
        L.append(bone(mesh(boots,(-.02,.70,-.46),(.30,1.20,.46),h*.9,g(900),LEATH,(.30,.17,.10)),17))
        m=mesh(lambda p:vest(p,A),(-.24,1.28,-.46),(.40,2.24,.46),min(h,.017)*.8,g(4200),LAM,(.86,.78,.66)); m['a'][:]=17; m['b'][:]=18; m['w']=ss(1.58,1.92,m['v'][:,1]); L.append(m)
        L.append(bone(mesh(belt,(-.28,1.66,-.26),(.22,1.82,.26),h*.8,g(500),LEATH,(.55,.36,.14)),17)); L.append(bone(mesh(cloak,(-.22,2.06,-.22),(.18,2.24,.22),h*.8,g(700),FUR,(.62,.42,.28)),18))
        L.append(bone(mesh(head,(-.12,2.10,-.13),(.20,2.50,.13),.012 if lo else .0062,g(2600),SKIN,facecol(0)),19)); L.append(bone(mesh(helm,(-.16,2.36,-.15),(.22,2.67,.15),.010 if lo else .0055,g(1700),IRON,lambda v,n:np.where((np.abs(v[:,1]-2.401)<.019)[:,None],V(GOLD)*1.15,V(STEEL))),19))
        L.append(bone(mesh(avent,(-.16,2.14,-.16),(.10,2.44,.16),.011 if lo else .008,g(900),LAM,(.86,.78,.66)),19)); L.append(bone(mesh(plume,(-.26,2.40,-.08),(.08,2.72,.08),.011 if lo else .008,g(420),HAIR,(1.15,.12,.09)),19))
        L.append(bone(mesh(lambda p:hands(p,rl),(-.10,1.72,-.30),(.66,2.30,.42),.012 if lo else .008,g(700),SKIN,(.78,.55,.40)),18))
        L.append(bone(mesh(quiver,(-.45,1.36,.18),(.0,1.88,.33),.013 if lo else .009,g(500),LEATH,(.45,.24,.12)),17)); r=np.random.default_rng(3)
        for i in range(4 if lo else 9):
            a=V(-.235,1.62,.255); d=V(-np.sin(.62),np.cos(.62),0); o=d*.20+V(np.cos(.62),np.sin(.62),0)*(r.uniform(-.036,.036))+V(0,0,r.uniform(-.018,.018)); L.append(bone(tube([a+o,a+o+d*(.12+r.uniform(0,.05))],.0050,4,WOOD,(.95,.80,.60)),17)); L.append(bone(tube([a+o+d*.055,a+o+d*.135],[.016,.010],4,HAIR,(1.7,1.6,1.4),0,.25),17))
        L.append(bone(mesh(case,(-.45,1.22,-.36),(.14,1.86,-.22),.014 if lo else .010,g(520),LEATH,(.38,.19,.10)),17)); L.append(bone(mesh(sabre,(-.62,1.36,-.42),(.24,1.82,-.22),.012 if lo else .008,g(520),LEATH,lambda v,n:np.where((v[:,0]>.07)[:,None],V(GOLD),V(.22,.11,.07))),17))
        if kind=='archer':
            L.append(bone(mesh(bow,(.40,1.64,-.25),(.66,2.80,-.15),.012 if lo else .0068,g(900),WOOD,lambda v,n:np.where((np.abs(v[:,1]-2.222)<.05)[:,None],V(.42,.20,.12),V(.80,.46,.22))),18))
            for t in TIP: L.append(bone(tube([t,NOCK],.0036,4,FELT,(1.5,1.4,1.2)),18))
            L.append(bone(tube([NOCK,V(.66,2.232,-.208)],.0055,5,WOOD,(1.1,.9,.65)),18)); L.append(bone(tube([V(.65,2.231,-.207),V(.685,2.233,-.210),V(.74,2.234,-.213)],[.006,.018,.001],4,IRON,STEEL),18)); L.append(bone(tube([NOCK+V(.02,0,-.006),NOCK+V(.13,.002,-.045)],[.024,.014],4,HAIR,(1.7,1.6,1.4),0,.2),18))
        else:
            L.append(bone(mesh(shaft,(.24,.86,.28),(.50,3.68,.42),.013 if lo else .0085,g(700),WOOD,(.74,.44,.24)),18)); L.append(bone(mesh(blade,(.38,3.48,.24),(.54,3.98,.40),.011 if lo else .0065,g(420),IRON,STEEL),18)); L.append(bone(mesh(shield,(-.14,1.56,-.50),(.46,2.16,-.26),.014 if lo else .009,g(1300),LEATH,lambda v,n:np.where((np.abs(np.hypot(v[:,0]-.17,v[:,1]-1.86)-.17)<.018)[:,None],V(GOLD)*1.3,np.where((np.hypot(v[:,0]-.17,v[:,1]-1.86)>.235)[:,None],V(GOLD),V(.95,.90,.85))),lambda v,n:np.where((np.hypot(v[:,0]-.17,v[:,1]-1.86)<.235)&(np.abs(np.hypot(v[:,0]-.17,v[:,1]-1.86)-.17)>=.018),2,0)),18))
            top=S0+V(.082,1.40,-.027); L.append(bone(sheet(lambda u,w:np.stack([top[0]-.02-u*.98,top[1]-(.02+w*(.52-.10*u))-.05*u+.0*w+ (np.abs(w-.5)*.0),top[2]+.0*u],-1)+np.stack([-(u**6)*.24*(1-np.abs(2*w-1))*-1,0*u,0*u],-1),7 if lo else 17,3 if lo else 9,SILK,(1.25,1.2,1.1),2,lambda u:u),18))
            for i in range(5 if lo else 16):   # 말총 술(툭)
                a=i*2.399; c=V(np.cos(a),0,np.sin(a)); b=top+V(.012,.10,0); L.append(bone(tube([b,b+c*.050+V(-.01,-.02,0),b+c*.070+V(-.05,-.20,0),b+c*.045+V(-.13,-.38-.04*(i%3),0)],[.012,.024,.021,.003],5,HAIR,(.35,.28,.24)),18))
        return join(L)
    def foot():
        L=[]; m=mesh(fbody,(-.30,.52,-.42),(.40,1.52,.42),h,g(3400),FELT,(1,1,1),2); L.append(bone(m,0)); L.append(bone(mesh(fvest,(-.24,.70,-.36),(.24,1.52,.36),min(h,.017)*.85,g(3000),LAM,(.90,.90,.92)),0)); m=mesh(flegs,(-.12,-.01,-.22),(.20,.72,.22),h*.8,g(1000),LEATH,(.24,.18,.14)); z=m['v'][:,2]; m['a'][:]=0; m['b'][:]=np.where(z>0,1,4); m['w']=ss(.70,.45,m['v'][:,1])*0+ (1-ss(.42,.66,m['v'][:,1])); L.append(m)
        L.append(bone(mesh(fhead,(-.14,1.38,-.13),(.20,1.78,.13),.012 if lo else .0065,g(2200),SKIN,facecol(-.715)),19)); L.append(bone(mesh(fhelm,(-.18,1.64,-.15),(.20,1.96,.15),.010 if lo else .006,g(1500),IRON,STEEL),19)); L.append(bone(mesh(lambda p:avent(p-V(-.02,-.715,0)),(-.18,1.42,-.16),(.08,1.74,.16),.011 if lo else .008,g(800),LAM,(.90,.90,.92)),19))
        L.append(bone(mesh(fhand,(.20,1.08,-.24),(.36,1.26,.34),.012,g(400),SKIN,(.78,.55,.40)),0)); L.append(bone(mesh(fspear,(.20,-.02,.24),(.38,2.22,.32),.013 if lo else .009,g(500),WOOD,(.72,.46,.27)),0)); L.append(bone(mesh(fblade,(.24,2.06,.18),(.42,2.54,.36),.011 if lo else .007,g(380),IRON,STEEL),0)); L.append(bone(mesh(fshield,(.18,.60,-.44),(.50,1.50,.12),.014 if lo else .010,g(900),LEATH,(1.1,1.0,.95),2),0)); return join(L)
    return {'horse':join(HR),'archer':rider('archer'),'lancer':rider('lancer'),'foot':foot()}
P={}
for lo in(0,1):
    B=build(lo)
    for nm,M in B.items():
        if nm in('archer','lancer'): J=join([M,B['horse']]); a=ao(J)[:len(M['v'])]
        elif nm=='horse': J=join([M,B['archer']]); a=ao(J)[:len(M['v'])]
        else: a=ao(M)
        P[(nm,lo)]=(M,a)
# 한 점 20바이트: 자리 i16×3(÷8000) · 물결 u8 · 재질 u8 / 법선 i8×3 · 물들임 u8(0 그대로 1 털빛 2 부족 색 3 갈기 색) / 색 u8×3(= √(c÷2)) · 그늘 u8 / 뼈 a · 뼈 b · b의 무게 · 0
def write(fn,lo):   # 지도 = cavalry-lo.bin(가까이에서는 cavalry.bin) · 3D 장면 = cavalry.bin
    buf=b'';idx=[]
    for nm in('horse','archer','lancer','foot'):
        M,a=P[(nm,lo)]; n=len(M['v']); assert n<65536; A=np.zeros(n,dtype=[('p','<i2',3),('w','u1'),('m','u1'),('n','i1',3),('t','u1'),('c','u1',3),('o','u1'),('b','u1',4)])
        A['p']=np.round(np.clip(M['v'],-4.09,4.09)*8000); A['w']=np.round(M['wv']*255); A['m']=M['m']; A['n']=np.round(np.clip(M['n'],-1,1)*127); A['t']=M['ti']; A['c']=np.round(np.clip(M['c']/2.,0,1)**.5*255); A['o']=a; A['b'][:,0]=M['a']; A['b'][:,1]=M['b']; A['b'][:,2]=np.round(np.clip(M['w'],0,1)*255)
        t=M['t'].astype('<u2'); idx.append([nm,lo,n,len(t)*3]); buf+=A.tobytes()+t.tobytes(); buf+=b'\0'*((-len(buf))%4)
    h=json.dumps(idx).encode(); h+=b' '*((-len(h))%4); open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..',fn),'wb').write(struct.pack('<I',len(h))+h+buf); print(fn,idx,len(buf))
write('cavalry.bin',0); write('cavalry-lo.bin',1)
