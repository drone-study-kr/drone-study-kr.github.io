/* 우산노트 · naval-air.js v1.0 (2027-01-03) — 3D 영상 지도(1차·2차 세계대전)의 해·공군 유닛
   · 그림: PBR 재질 모형을 32방향(비행기는 기울기 3~5단까지)에서 구운 판 art/{hi,lo}/*.webp. 굽는 법은 tools/bake.py
   · 방향: 언제나 그 자리에서 길이 나아가는 쪽(heading = tangent). 좌우를 따로 정하지 않는다. 서 있는 배만 대본의 f(±1)를 따른다
   · 배: 길을 따라 휘는 항적(뱃머리 물결 · 갈라지는 물결 · 고물의 거품), 진영 색의 옅은 테, 가라앉을 때는 물빛에 잠긴다
   · 비행기: 도는 만큼 기울고(뱅킹), 프로펠러가 돌고, 날개 끝에 옅은 궤적이 남는다. 그림자는 땅과 바다에 떨어진다
   · 화질: LOW(휴대폰 · 절전) 작은 판, 기울기 3단, 궤적 한 줄, 짧은 항적 · STD · HIGH(1080 넘게 그릴 때). 재생이 25fps 아래로 떨어지면 효과만 스스로 LOW 로 낮춘다. 주소에 ?na=low|std|high
   쓰는 법  N = USN_NAVAIR
     N.shaders(SH, HEAD, CAMU, PATHU)   USAN_STEADY 의 patch 보다 먼저(길의 방향 표를 함께 받는다)
     N.load([종류…], 세로 화소) → 그림들 · A = N.make(gl, 그림들, pick)   pick(o) 는 종류 이름이나 null. 그림을 못 읽으면 A.on 이 false 이고 예전 그림이 그대로 나온다
     A.has(o) 이 모듈이 그리는 유닛인가 · A.set(UNO, inst) 묶음 · A.draw(v, 묶음, draw3, 재생 중인가) · A.bind(이름, 프로그램) draw3 안에서 */
(function (w) {
'use strict';
var EL = .86, BASE = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, ''), VER = '1.0';
/* 종류: s 화면 크기의 몫 · b 선체 반폭(길이의 몫) · wk 항적 짙기 · smoke 연기 이름 · old 예전 판을 빌려 쓰는 것 · p 프로펠러 [기수 y, 기수 z, 반지름](판 반폭의 몫) · n 날 수 · era 1 차, 2 차 */
var K = {
  carrier: { s: 1.16, b: .068, wk: 1, smoke: 1 }, 'carrier-jp': { s: 1.10, b: .062, wk: 1, smoke: 1 }, battleship: { s: 1.02, b: .088, wk: 1, smoke: 1 }, destroyer: { s: .76, b: .066, wk: 1.15, smoke: 1 },
  dreadnought: { s: .86, b: .076, wk: 1, smoke: 1 }, 'dreadnought-de': { s: .82, b: .082, wk: 1, smoke: 1 }, uboat: { s: .96, b: .060, wk: .72 }, 'uboat-vii': { s: .96, b: .066, wk: .72 }, liner: { s: 1.10, b: .060, wk: .9, smoke: 1 }, steamer: { s: .86, b: .080, wk: .85, smoke: 1 },
  transport: { s: .92, b: .075, wk: .85, smoke: 1, old: 1 }, lcvp: { s: .52, b: .17, wk: .9, old: 1 },
  zero: { s: 1, n: 3, era: 2 }, bf109: { s: .92, n: 3, era: 2 }, spitfire: { s: .98, n: 3, era: 2 }, sbd: { s: 1.06, n: 3, era: 2 }, p51: { s: .98, n: 4, era: 2 },
  e3: { s: 1.02, n: 2, era: 1 }, nieuport: { s: .90, n: 2, era: 1 }, camel: { s: .96, n: 2, era: 1 }, dr1: { s: .90, n: 2, era: 1 }
};
/*PROP*/var PROP = {"zero":[0,0.6752,0.2306],"bf109":[-0.0115,0.7532,0.2924],"spitfire":[-0.0085,0.7017,0.2773],"sbd":[0.003,0.6909,0.2486],"p51":[0,0.7694,0.2915],"e3":[0.004,0.7193,0.2441],"nieuport":[0,0.7533,0.3074],"camel":[0,0.6653,0.2848],"dr1":[0,0.8029,0.3439]};/*/PROP*/
function air(k) { return !!K[k].era; }
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function tier(ph) { var q = (new URLSearchParams(location.search).get('na') || '').toLowerCase(); if (/^(low|std|high)$/.test(q)) return q; var g = (w.USHELL || {}).gfx, small = false; if (!g) try { g = localStorage.getItem('usannote_gfx_v1'); } catch (e) {} try { small = Math.min(screen.width, screen.height) < 620 || matchMedia('(pointer:coarse)').matches; } catch (e) {} return g === 'eco' || small ? 'low' : ph > 1080 ? 'high' : 'std'; }
var CELL = { low: { ship: 96, air: 72, dir: 'lo' }, std: { ship: 160, air: 96, dir: 'hi' }, high: { ship: 256, air: 128, dir: 'hi' } };

/* ═ 셰이더 ═ m: t0 t1 s0 s1 · k: 줄 옆 크기 판번호 · w: 나타남 · c: 진영 색, 씨앗 · f: 끝 처리, 사라지는 자리, 가라앉음, 좌우 · g: 크기 몫, 반폭, 항적/시대, 궤적 쪽 */
var IN = 'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;layout(location=4)in vec4 f;layout(location=5)in vec4 g;uniform vec4 uQ9;/* LOW 면 1 · 판의 기울기 수 · 한 단의 크기 · 그림자면 1 */\n' +
  'float alp(float s,vec3 P){float sk=f.z>1.5?smoothstep(w.z,w.w,uT):0.;return (f.z>1.5?smoothstep(w.x,w.y,uT)*(1.-smoothstep(.55,1.,sk)):winA(w))*(f.x>1.5?smoothstep(0.,.012,s):f.x>.5?1.:smoothstep(0.,.012,s)*(1.-smoothstep(.975,1.,s)))*(1.-smoothstep(f.y-.045,f.y,s))*smoothstep(0.,vz(.08),dot(P,uE)-1.);}\n' +
  'vec2 scr(vec3 P){vec4 A=proj(P);return A.xy/A.w*vec2(960.,540.);}\n' +
  /* 나아가는 쪽: 움직이면 길의 접선, 서 있으면 대본의 좌우 */
  'float sg(){return abs(m.w-m.z)>1e-5?sign(m.w-m.z):f.w<0.?-1.:1.;}\n' +
  'float half_(vec3 P){return max(k.z*.5*g.x,5./(540./uTan.y/dot(P-uE,uF)));}\n' +
  /* 머리와 꼬리가 놓인 길 위의 두 점을 잇는 쪽 = 그 자리의 접선. steady.js 의 방향 표는 도는 빠르기를 늦추므로 급한 모퉁이에서 어긋난다 */
  'vec3 dirn(float s,float h){float e=clamp(h/texelFetch(uPath,ivec2(0,int(k.x)),0).w,.006,.05);vec3 a=at0(k.x,min(s+e,1.)),b=at0(k.x,max(s-e,0.)),P=at0(k.x,clamp(s,0.,1.)),d=a-b;d-=P*dot(d,P);return dot(d,d)>1e-14?normalize(d):normalize(cross(vec3(0,1,0),P));}\n' +
  'const float EL=' + EL.toFixed(3) + ',PI2=6.2831853;\n';
var SHIPV = 'out vec2 vU;out vec4 vC;flat out vec4 vK;out float vS;\n' +
  'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);T=dirn(s,half_(P)*.8)*sg();float a=alp(s,P),sk=f.z>1.5?smoothstep(w.z,w.w,uT):0.,z=half_(P)*1.42;' +
  'vec2 d=scr(normalize(P+T*z*.25))-scr(P);float A=atan(-d.y,d.x)/PI2*32.,ci=floor(A+.5),r=(A-ci)/32.*PI2;ci=mod(ci,32.);' +
  'vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1),p=(u*2.-1.)*1.14;vU=p*.5+.5;p.y+=.006*sin(uT*1.38+c.w*6.283);/* 기울며 잠긴다 */r+=sk*.10*(c.w>.5?1.:-1.);p=vec2(p.x*cos(r)+p.y*sin(r),p.y*cos(r)-p.x*sin(r))*z*(1.-.05*sk);' +
  'gl_Position=a>.003?proj(P*1.0004+uR*p.x+uU*p.y):vec4(2,2,0,1);vC=vec4(c.rgb,a);vK=vec4(mod(ci,8.),floor(ci/8.),k.w,c.w);vS=sk;}';
var SHIPF = 'in vec2 vU;in vec4 vC;flat in vec4 vK;in float vS;uniform highp sampler2DArray uA;uniform vec4 uQ9;out vec4 o;\n' +
  'vec4 T(vec2 u,float b){vec2 q=step(vec2(0.),u)*step(u,vec2(1.));return texture(uA,vec3((vK.xy+clamp(vec2(u.x,1.-u.y),.008,.992))/vec2(8.,4.),vK.z),b)*q.x*q.y;}\n' +
  'void main(){vec4 t=T(vU,-.6);float e=.018;float h=uQ9.x>.5?T(vU,2.2).a:max(max(T(vU+vec2(e,0.),.6).a,T(vU-vec2(e,0.),.6).a),max(T(vU+vec2(0.,e),.6).a,T(vU-vec2(0.,e),.6).a));float s=T(vU+vec2(-.030,.045),1.4).a*.46;' +
  /* 진영 색: 몸에는 옅게, 둘레에 얇은 테 */
  'vec3 k=pow(vC.rgb,vec3(1.3)),q=t.rgb*mix(vec3(1.),k*1.2+.15,.05)*1.07;float b=(1.-t.a),rim=h*b*.36*(1.-vS);q=min(q,vec3(t.a));q=mix(q,vec3(.030,.058,.085)*t.a,smoothstep(0.,.7,vS)*.86);float a=t.a+rim+s*b*(1.-rim);o=vec4(q+k*rim*.92+vec3(.006,.010,.016)*s*b,a)*vC.a;}';
/* 항적: 배 앞에서 뒤로 길을 거슬러 편 띠. vD 는 뱃머리에서 잰 거리, vL 은 옆 거리(둘 다 배 길이의 몫) */
var WAKEV = 'uniform float uSg9;out vec2 vD;out vec4 vA;out float vW;\n' +
  'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q)),G=sg(),len=texelFetch(uPath,ivec2(0,int(k.x)),0).w;vec3 T,P=at(k.x,s,T);vec3 P0=normalize(P+cross(P,T)*k.y);float hl=half_(P0)*1.42*1.94,j=float(gl_VertexID>>1)/uSg9,LW=uQ9.x>.5?2.0:2.7,ds=-.05+(LW+.05)*pow(j,1.25),e=float(gl_VertexID&1)*2.-1.;' +
  'float off=(.5-ds)*hl,z=s+G*min(off,0.)/len;vec3 U,Q=at(k.x,z,U);Q=normalize(Q+cross(Q,U)*k.y+U*G*max(off,0.));float W=hl*(.11+.36*max(ds,0.));Q=normalize(Q+cross(Q,U)*e*W);' +
  'float s0=min(m.z,m.w)-.5*hl/len,run=smoothstep(0.,.07,q)*(1.-smoothstep(.94,1.,q))*step(1e-5,abs(m.w-m.z));vD=vec2(ds,e*W/hl);vW=s*len/hl;float al=alp(s,P0)*run*g.z;vA=vec4(g.y*1.30,al*smoothstep(s0,s0+.25*hl/len,z)*smoothstep(0.,.01,z),LW,c.w);/* 정점 하나만 치우면 띠가 찢어지므로 배 한 척을 통째로 숨긴다 */gl_Position=al>.003?proj(Q*1.0002):vec4(2,2,0,1);}';
var WAKEF = 'in vec2 vD;in vec4 vA;in float vW;uniform vec4 uQ9;out vec4 o;\n' +
  'float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n' +
  'void main(){float d=vD.x,l=abs(vD.y),b=vA.x;bool lo=uQ9.x>.5;float x=vW-d;/* 물에 남은 무늬는 그 자리에 머문다 */float n=lo?.62:n2(vec2(x*17.,vD.y*34.+vA.w*9.)),n1=lo?.6:n2(vec2(x*46.,vD.y*70.));' +
  /* 뱃머리에서 갈라지는 물결 */
  'float y=l-(b*.55+.255*max(d,0.)),wd=.010+.018*max(d,0.),arm=exp(-y*y/(wd*wd))*exp(-max(d,0.)*.62)*(lo?.9:.80+.20*sin(d*26.+n*2.))*smoothstep(-.03,.04,d);' +
  /* 뒤따르는 가로 물결 */
  'float tr=lo?0.:(.5+.5*sin(d*24.-l*10.))*smoothstep(.255*d+b*.55,.05,l)*exp(-max(d-.8,0.)*1.1)*smoothstep(.85,1.15,d)*.15;' +
  /* 고물의 거품 길 */
  'float tw=b*.72+.030*max(d-.95,0.),tb=smoothstep(tw,tw*.15,l)*smoothstep(.90,1.0,d)*exp(-max(d-.95,0.)*.95)*(.30+1.0*n*n1*1.35);' +
  /* 옆구리를 따라 흐르는 흰 물 */
  'float hw=b*pow(clamp(sin(3.14159*clamp(.06+d*.80,0.,1.)),0.,1.),.55),sd=exp(-pow((l-hw*.96)/.014,2.))*smoothstep(-.03,.02,d)*(1.-smoothstep(.75,1.05,d))*(.35+.9*exp(-d*5.))*(.45+.8*n);' +
  'float a=(arm*.50+tr*.8+tb*.78+sd*.90)*vA.y*smoothstep(vA.z,vA.z*.72,d);a=min(a,.82);if(a<.004)discard;o=vec4(vec3(.80,.89,.95)*a,a);}';
/* 비행기: 도는 만큼 기운다. 오른쪽으로 돌면 오른쪽 날개가 내려간다 */
var BANK = 'float bank(float s){vec3 A,B,Pa=at(k.x,s-.03,A),Pb=at(k.x,s+.03,B);float e=sg(),L=texelFetch(uPath,ivec2(0,int(k.x)),0).w,tn=asin(clamp(dot(cross(A,B),Pa),-1.,1.))*e/max(.06*L/(k.z*6.),.35);return clamp(-tn*1.25+.06*sin(uT*.9+c.w*17.),-.62,.62);}\n' +
  /* 시점 반대쪽으로 크게 기울면 날개가 모서리로만 보인다. 그쪽은 15도까지만 */
  'float blim(float b,vec2 d){float c=d.x/max(length(d),1e-4);return clamp(b,-mix(.62,.26,max(c,0.)),mix(.62,.26,max(-c,0.)));}\n';
var AIRV = BANK + 'out vec2 vU;out vec4 vC;flat out vec4 vK;flat out float vF;\n' +
  'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);T=dirn(s,half_(P)*.6)*sg();float a=alp(s,P),z=half_(P)*1.24,bk=bank(s);vec2 d=scr(normalize(P+T*z*.5))-scr(P);bk=blim(bk,d);' +
  'float A=atan(-d.y,d.x)/PI2*32.,ci=floor(A+.5),r=(A-ci)/32.*PI2;ci=mod(ci,32.);float x=clamp(bk/uQ9.z+(uQ9.y-1.)*.5,0.,uQ9.y-1.001),i0=uQ9.x>.5?floor(x+.5):floor(x);' +
  'vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1),p=u*2.-1.;vU=vec2(u.x,1.-u.y);p=vec2(p.x*cos(r)+p.y*sin(r),p.y*cos(r)-p.x*sin(r))*z;' +
  'vec3 C=uQ9.w>.5?P*1.0003+(uR*.42-uU*.62)*z:P*(1.0008+z*1.3)+uU*z*.02*sin(uT*1.3+c.w*11.);if(uQ9.w>.5)p*=.90;gl_Position=a>.003?proj(C+uR*p.x+uU*p.y):vec4(2,2,0,1);vC=vec4(c.rgb,a);vK=vec4(mod(ci,8.),floor(ci/8.),k.w,i0);vF=uQ9.x>.5?0.:smoothstep(.44,.56,x-i0);}';
var AIRF = 'in vec2 vU;in vec4 vC;flat in vec4 vK;flat in float vF;uniform highp sampler2DArray uA;uniform vec4 uQ9;out vec4 o;\n' +
  'vec4 T(float i,float b){return texture(uA,vec3((vK.xy+vec2(0.,i*4.)+clamp(vU,.008,.992))/vec2(8.,4.*uQ9.y),vK.z),b);}\n' +
  'void main(){if(uQ9.w>.5){float s=T(vK.w,1.8).a*.34*vC.a;o=vec4(vec3(.004,.006,.010)*s,s);return;}vec4 t=T(vK.w,-.6);if(vF>.01)t=mix(t,T(vK.w+1.,-.6),vF);o=vec4(min(t.rgb*1.05,vec3(t.a)),t.a)*vC.a;}';
/* 프로펠러: 기수에 붙은 원판을 모형과 같은 각도로 눕혀 그린다 */
var PROPV = BANK + 'uniform vec4 uPr[12];out vec2 vP;out vec2 vC;flat out vec2 vN;\n' +
  'vec2 pj(vec3 v,float th,float ro){v=vec3(v.x*cos(ro)-v.y*sin(ro),v.x*sin(ro)+v.y*cos(ro),v.z);v=vec3(v.x*cos(th)+v.z*sin(th),v.y,-v.x*sin(th)+v.z*cos(th));return vec2(v.x,v.y*cos(EL)-v.z*sin(EL));}\n' +
  'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);T=dirn(s,half_(P)*.6)*sg();float a=alp(s,P),z=half_(P)*1.24,bk=bank(s);vec2 d=scr(normalize(P+T*z*.5))-scr(P);bk=blim(bk,d);if(uQ9.x>.5)bk=floor(bk/uQ9.z+.5)*uQ9.z;' +
  'float A=atan(-d.y,d.x),th=atan(cos(A),sin(A)/sin(EL));vec4 pr=uPr[int(k.w)];vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=v;vN=vec2(pr.w,c.w);' +
  'vec2 p=pj(vec3(0.,pr.x,pr.y),th,bk)+pj(vec3(v.x,v.y,0.)*pr.z*1.04,th,bk);gl_Position=a>.003?proj(P*(1.0008+z*1.3)+uU*z*.02*sin(uT*1.3+c.w*11.)+(uR*p.x+uU*p.y)*z):vec4(2,2,0,1);vC=vec2(a,g.z);}';
var PROPF = 'in vec2 vP;in vec2 vC;flat in vec2 vN;uniform float uT;uniform vec4 uQ9;out vec4 o;\n' +
  'void main(){float r=length(vP);if(r>1.)discard;float n=vN.x,an=atan(vP.y,vP.x)-uT*(vC.y>1.5?23.:17.)-vN.y*9.;float u=fract(an/6.2831853*n);/* 날과 그 뒤로 끌리는 잔상 */float bl=smoothstep(.0,.03,u)*pow(1.-u,uQ9.x>.5?4.:6.5)*smoothstep(.06,.16,r)*(1.-r*.35);' +
  'vec3 k=vC.y>1.5?vec3(.16,.17,.18):vec3(.42,.27,.14);float tip=vC.y>1.5?smoothstep(.88,.93,r):0.;k=mix(k,vec3(.86,.70,.16),tip*.8);float ed=smoothstep(1.,.95,r);float a=(.07+bl*.66+tip*.07)*ed*vC.x;vec3 q=mix(vec3(.72,.76,.80),k,clamp(bl*1.6+tip*.5,0.,1.));o=vec4(q*a,a);}';
/* 비행 궤적: 지나온 길을 거슬러 가는 가는 띠. 2차는 날개 끝의 흰 김(기울수록 짙다), 1차는 기관의 옅은 연기 한 줄 */
var TRLV = BANK + 'uniform float uSg9;out vec2 vX;out vec4 vA;\n' +
  'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q)),G=sg(),len=texelFetch(uPath,ivec2(0,int(k.x)),0).w;vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);float z=half_(P)*1.24,bk=blim(bank(s),scr(normalize(P+T*sg()*half_(P)))-scr(P)),j=float(gl_VertexID>>1)/uSg9,e=float(gl_VertexID&1)*2.-1.,era=g.z,L=(era>1.5?7.:4.2)*z*(uQ9.x>.5?.7:1.);' +
  'float d=(era>1.5?.12:.45)*z+L*j,y=s-G*d/len;vec3 U,Q=at(k.x,y,U);if(uQ9.x>.5&&g.w<0.){gl_Position=vec4(2,2,0,1);return;}vec3 N=cross(Q,U);float sd=uQ9.x>.5?0.:g.w*.80*cos(bk),wb=era>1.5?0.:.05*sin(y*len/z*3.1+c.w*20.)*j;' +
  'float pw=540./uTan.y/dot(P-uE,uF),W=max(z*(era>1.5?mix(.018,.085,j):mix(.05,.22,j)),.55/pw);Q=normalize(Q+N*(k.y+(sd+wb)*z+e*W));vec3 up=uU*(g.w*sin(bk)*.80*z*(uQ9.x>.5?0.:1.)*(1.-j)*.6);' +
  'vX=vec2(e,j);float live=abs(m.w-m.z)>1e-5?1.:0.;float al=alp(s,P)*live;vA=vec4(era,al*smoothstep(0.,.015,y)*smoothstep(0.,.06,j)*pow(1.-j,1.25)*(era>1.5?.20+.55*smoothstep(.06,.45,abs(bk)):.26),c.w,y*len/z);gl_Position=al>.003?proj(Q*(1.0008+z*1.3)+up+uU*(era>1.5?0.:z*.10*j)):vec4(2,2,0,1);}';
var TRLF = 'in vec2 vX;in vec4 vA;uniform vec4 uQ9;out vec4 o;\n' +
  'float h1(float x){return fract(sin(x*127.1)*43758.5453);}float nn(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}\n' +
  'void main(){float e=1.-vX.x*vX.x;float n=uQ9.x>.5?.75:.50+.5*nn(vA.w*(vA.x>1.5?3.4:5.)+vA.z*50.);float a=vA.y*e*n;if(a<.003)discard;vec3 k=vA.x>1.5?vec3(.90,.94,.98):vec3(.56,.53,.49);o=vec4(k*a,a);}';

function shaders(SH, HEAD, CAMU, PATHU) { var A = HEAD + CAMU + PATHU + IN; SH.naShip = [A + SHIPV, HEAD + SHIPF]; SH.naWake = [A + WAKEV, HEAD + WAKEF]; SH.naAir = [A + AIRV, HEAD + AIRF]; SH.naProp = [A + PROPV, HEAD + PROPF]; SH.naTrail = [A + TRLV, HEAD + TRLF]; }
var ME = { tier: 'std', kinds: [] };
function load(kinds, ph) { ME.tier = tier(ph || 1080); ME.kinds = kinds; var dir = CELL[ME.tier].dir; return Promise.all(kinds.map(function (k) { return new Promise(function (ok) { var i = new Image(), t = setTimeout(function () { ok(null); }, 12000); i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = (K[k].old ? BASE + '../cine/art/turn/' + k : BASE + 'art/' + dir + '/' + k) + '.webp?v=' + VER; }); })).then(function (L) { return L.every(Boolean) ? L : null; }); }
function make(gl, L, pick) {
  if (!L) return { on: false, has: function () { return false; }, set: function () { return null; }, draw: function () {}, bind: function () {} };
  var C = CELL[ME.tier], low = ME.tier === 'low', nr = low ? 3 : 5, S = [], A = [], U = {}, sh = 0, fx = low ? 1 : 0, avg = 0, cnt = 0, last = 0, still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  ME.kinds.forEach(function (k, i) { (air(k) ? A : S).push([k, L[i]]); });
  function array(list, W, H) { if (!list.length) return null; var t = gl.createTexture(), lv = Math.min(4, Math.floor(Math.log2(W / 8))), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; g.imageSmoothingQuality = 'high'; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, W, H, list.length); var up = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    list.forEach(function (q, i) { g.clearRect(0, 0, W, H); g.drawImage(q[1], 0, 0, W, H); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, up); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D_ARRAY, p[0], p[1]); }); gl.activeTexture(gl.TEXTURE0); c.width = c.height = 1; ME.bytes = (ME.bytes || 0) + W * H * 4 * list.length * 1.33; return t; }
  var TS = array(S, C.ship * 8, C.ship * 4), TA = array(A, C.air * 8, C.air * 4 * nr), SI = {}, AI = {}, PR = new Float32Array(48); S.forEach(function (q, i) { SI[q[0]] = i; }); A.forEach(function (q, i) { AI[q[0]] = i; var p = PROP[q[0]] || [0, .7, .3]; PR.set([p[0], p[1], p[2], K[q[0]].n], i * 4); });
  function kind(o) { if (o.na === undefined) { var k = pick(o); o.na = k && K[k] && (k in SI || k in AI) ? k : null; } return o.na; }
  function row(o, k, side) { return [o.t0, o.t1, o.s0, o.s1, o.row, o.lat || 0, o.size, air(k) ? AI[k] : SI[k], o.w[0], o.w[1], o.w[2], o.w[3], o.col[0], o.col[1], o.col[2], (Math.abs(Math.sin((o.row + 1) * 12.9898 + (o.lat || 0) * 9e4 + o.s0 * 311.7)) * 43758.5453) % 1, o.edge || (o.hold ? 1 : 0), o.fade || 9, o.ship === 2 ? 2 : 1, o.face || 0, K[k].s, K[k].b || 0, K[k].era || K[k].wk, side || 0]; }
  function inst(d, I) { var v = I.vao(function () { I.vbo(new Float32Array(d)); for (var i = 0; i < 6; i++) I.attr(i, 4, 96, i * 16, 1); }); v.n = d.length / 24; return v; }
  return { on: true, get tier() { return ME.tier; }, get low() { return !!fx; }, set low(x) { fx = x ? 1 : low ? 1 : 0; }, has: function (o) { return !!kind(o); }, smoke: function (o) { var k = kind(o); return k ? K[k].smoke && o.ship !== 2 ? 'naShip' : '' : null; },
    set: function (UNO, I) { var a = [], b = [], t = [], mv = []; if (w.__NALOG) w.__NALOG.push({ uno: UNO.filter(function (o) { return kind(o); }), rows: I.rows, polys: I.polys }); /* 검사용: tools/qa.py */ UNO.forEach(function (o) { var k = kind(o); if (!k) return; if (air(k)) { b.push.apply(b, row(o, k)); [1, -1].forEach(function (s) { t.push.apply(t, row(o, k, s)); }); } else { a.push.apply(a, row(o, k)); if (o.s0 !== o.s1 && o.ship !== 2) mv.push.apply(mv, row(o, k)); } }); return { s: a.length ? inst(a, I) : null, k: mv.length ? inst(mv, I) : null, a: b.length ? inst(b, I) : null, t: t.length ? inst(t, I) : null }; },
    wake: function (v, q, draw3) { if (q && q.k) draw3(v, 'naWake', q.k, ((fx ? 10 : 26) + 1) * 2); },
    ships: function (v, q, draw3) { if (q && q.s) draw3(v, 'naShip', q.s, 4); },
    air: function (v, q, draw3) { if (!q || !q.a) return; sh = 1; draw3(v, 'naAir', q.a, 4); sh = 0; if (!still) draw3(v, 'naTrail', q.t, ((fx ? 6 : 22) + 1) * 2); draw3(v, 'naAir', q.a, 4); draw3(v, 'naProp', q.a, 4); },
    /* 이어서 재생할 때만 재어 25fps 아래가 1.5초쯤 이어지면 효과를 낮춘다(그림 판은 그대로) */
    pace: function (now, on) { var d = now - last; last = now; if (fx || !on || d <= 0 || d > 400) { cnt = 0; return; } avg = cnt ? avg * .94 + d * .06 : d; if (++cnt > 38 && avg > 40 && !/[?&]na=(std|high)/.test(location.search)) { fx = 1; ME.dropped = Math.round(avg); } },
    bind: function (name, p) { if (name.slice(0, 2) !== 'na') return; var u = U[name]; if (!u) { u = U[name] = {}; ['uA', 'uQ9', 'uSg9', 'uPr'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); } var a = name !== 'naShip' && name !== 'naWake'; gl.uniform4f(u.uQ9, fx || low ? 1 : 0, nr, .4, sh); if (u.uA) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, a ? TA : TS); gl.uniform1i(u.uA, 5); gl.activeTexture(gl.TEXTURE0); } if (u.uSg9) gl.uniform1f(u.uSg9, name === 'naWake' ? (fx ? 10 : 26) : (fx ? 6 : 22)); if (u.uPr) gl.uniform4fv(u.uPr, PR); } };
}
w.USN_NAVAIR = { version: VER, K: K, EL: EL, shaders: shaders, load: load, make: make, tier: tier, info: ME };
if (w.USAN_TRAIL) w.USAN_TRAIL.PRESET.naShip = ['funnel'];
})(window);
