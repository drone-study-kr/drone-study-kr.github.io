/* 북유럽 신화 · 아홉 세계 대륙 지도 그리기 v1.0 (시범)
   NORSE_MAP.create(canvas, {data, base, calm, coarse}) → 지도 하나

   우산노트 지도 엔진(assets/core-v3.js)은 실제 경도·위도의 지구본 전용이라 고치지 않고, 그 방식과 값을 평면 대륙으로 옮겼다.
     산맥 음영   reliefA: 1 + dot(기울기, 북서쪽 빛) × 1.5, 골짜기 그늘 1 - .58 × ao
     바다·해안   ATLAS.sea 다섯 단계, ATLAS.coast 1px 상아색 선. 해안선은 mask.webp 한 줄뿐이라 이중선이 없다(M06)
     톤         ACES × 1.55
     이동 경로   SH.lane 의 심지·빛무리·흐르는 빛. 몸통과 화살촉이 같은 꼭짓점 표와 같은 진행률을 읽는다(M05)
     카메라      USAN_GFX.fly 의 임계 감쇠 스프링
   좌표: x 동쪽 0~16, y 남쪽 0~10.5, z 위. 지형 자료는 scripts/build_norse_worldmap.py 가 만든다.
   움직임은 모두 시각 하나(uT)로 셈한다. 같은 시각이면 같은 그림이다. */
(function (w) {
'use strict';
var GW = 640, GH = 420, SX = 16, SY = 10.5, HMAX = 1.6, TAU = Math.PI * 2;
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function hex(c) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(c.substr(i, 2), 16) / 255, 2.2); }); }
function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

/* ═ 셰이더 ═ */
var HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\nuniform mat4 uM;uniform vec3 uE;uniform float uT,uDim,uPx;uniform vec3 uS;\n' +
  'vec3 tone(vec3 c){float l=dot(c,vec3(.25,.60,.15));c=mix(vec3(l)*vec3(.92,.98,1.12),c,.84);c*=1.55;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2))*uDim;}\n';
var NOISE = 'uniform sampler2D uNz;\n' +
  'vec4 vn4(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/64.,0.);}float vn(vec2 p){return vn4(p).r;}\n' +
  'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return s;}\n';
var SH = {
/* 땅과 바다: 한 장의 그물. 해안선은 화소마다 정한다 */
land: [HEAD + 'layout(location=0)in vec3 a;out vec3 vP;void main(){vP=a;gl_Position=uM*vec4(a,1);}',
HEAD + NOISE + 'in vec3 vP;uniform sampler2D uRel,uGnd,uMsk;uniform float uDet,uFire,uCld,uHi;uniform vec4 uRing;uniform vec2 uHead;out vec4 o;\n' +
'vec3 ember(float h){return vec3(.86,.115,.012)*h*h*1.15+vec3(1.,.50,.08)*pow(h,5.)*1.15;}\n' +
'void main(){vec2 p=vP.xy,uv=p/vec2(' + SX + '.,' + SY.toFixed(1) + '),q=clamp(uv,0.,1.);vec3 m=texture(uMsk,q).rgb;float s=m.r*2.-1.004;vec2 ov=max(abs(uv-.5)-.5,0.);float ou=length(ov*vec2(16.,10.5));if(ou>0.)m.gb=vec2(0.);s=mix(min(s,1.),-1.,smoothstep(0.,1.2,ou));' +
's+=(vn(p*46.)-.5)*.060*uDet*(1.-smoothstep(.10,.34,abs(s)));float fw=max(fwidth(s),.0015),ld=smoothstep(-.6*fw,.6*fw,s),d=s*abs(s);' +
'vec3 V=normalize(uE-vP),c=vec3(0.);float mist=fbm(p*.55+vec2(uT*.010,-uT*.004));' +
'float cs=smoothstep(.46,.74,fbm(p*.42+uS.xy*.5+vec2(uT*.016,uT*.005)))*uCld;' +   /* 구름 그림자 */
'float glow=textureLod(uMsk,q,3.5).g*.55+textureLod(uMsk,q,5.5).g*.85+textureLod(uMsk,q,6.6).g*1.1;glow*=step(ou,0.);' +
'if(ld>0.){vec3 r=texture(uRel,q).rgb;vec2 g=(r.rg-.502)*2.;float ao=(r.b-.502)*2.;' +
'if(uDet>.01){vec4 n=vn4(p*38.)-.5,n2=vn4(p*97.)-.5;g+=(n.rg*.20+n2.rg*.16)*uDet*(.35+1.2*length(g));}' +
'float gn=1.+dot(g,vec2(.72,.70))*1.5;vec3 N=normalize(vec3(-g*1.55,1.));float nl=dot(N,uS);float rl=clamp(gn,.30,2.2)*mix(.55,1.25,smoothstep(-.1,.95,nl));rl*=1.-.58*max(ao,0.)+.20*max(-ao,0.);' +
'vec3 k=texture(uGnd,q).rgb;k*=k;float wh=smoothstep(.38,.72,dot(k,vec3(.33)));k*=mix(vec3(1.),vec3(.60,.68,.78),wh);' +
'vec3 L=mix(vec3(.030,.042,.072),vec3(.262,.258,.250),clamp(rl*.60,0.,1.4))*(1.-.45*cs);c=k*L*1.62;c*=.80+.34*fbm(p*.33+4.);' +
'c+=k*vec3(.05,.10,.19)*max(1.-dot(N,V),0.)*.6;' +                               /* 밤하늘의 푸른 반사 */
'if(wh>.01){float sp=vn(p*210.)*vn(p*143.+7.);float tw=.5+.5*sin(uT*.9+vn(p*60.)*40.);c+=vec3(.55,.75,1.)*wh*smoothstep(.50,.72,sp)*tw*.34*uDet;}' +
/* 강과 호수 */
'float rv=smoothstep(.28,.62,m.b);vec2 wv=(vn4(p*30.+vec2(0.,-uT*.5)).rg-.5);vec3 wa=vec3(.020,.060,.092)+vec3(.16,.24,.30)*pow(max(dot(normalize(vec3(wv*.5,1.)),normalize(uS+V)),0.),40.);c=mix(c,wa,rv*.88);' +
/* 용암: 식은 껍질 사이로 흐르는 불 */
'float lv=m.g;if(lv>.02){vec2 f=p*9.+g*uT*-.16;float n=fbm(f+vec2(0.,-uT*.05)),n2=vn(p*31.+vec2(uT*.07,-uT*.11));float heat=smoothstep(.18,.95,lv)*(.52+.85*n)*(.86+.14*sin(uT*.55+n*9.));heat*=mix(1.,.30+1.15*n2,.8);' +
'c=mix(c,vec3(.010,.005,.005),smoothstep(.1,.5,lv)*.8);c+=ember(clamp(heat,0.,1.25))*uFire;}' +
'c+=k*vec3(1.,.30,.08)*glow*1.25*uFire+vec3(.10,.018,.004)*glow*glow*uFire;' +
'}' +
'if(ld<1.){float e=-min(d,0.);vec3 a;' +                                         /* 바다: ATLAS.sea 해안 → 해구 */
'a=mix(vec3(.0125,.0330,.0480),vec3(.0070,.0178,.0315),smoothstep(.0,.10,e));a=mix(a,vec3(.0054,.0125,.0240),smoothstep(.08,.34,e));a=mix(a,vec3(.0042,.0085,.0168),smoothstep(.3,.95,e));' +
'vec2 w1=vn4(p*4.3+vec2(uT*.060,uT*.034)).rg-.5,w2=vn4(mat2(.8,.6,-.6,.8)*p*11.3-vec2(uT*.085,-uT*.050)).gb-.5,w3=vn4(mat2(.6,-.8,.8,.6)*p*29.+vec2(uT*.16,uT*.11)).rb-.5;vec2 sl=w1*.16+w2*.20+w3*.22*(.35+.65*uHi);' +
/* 뱀이 누운 바닷길의 너울 */
'vec2 rq=(p-uRing.xy)/uRing.zw;float rr=(length(rq)-1.)*min(uRing.z,uRing.w),near=exp(-rr*rr*26.);sl+=normalize(rq+1e-4)*sin(abs(rr)*44.-uT*1.1)*.16*near;a=mix(a,vec3(.0050,.0200,.0200),near*.42);' +
'vec3 N=normalize(vec3(-sl,1.));float f=pow(1.-max(dot(N,V),0.),4.);float gl=pow(max(dot(N,normalize(uS+V)),0.),150.);' +
'a+=vec3(.012,.026,.050)*f*1.6;a+=vec3(.070,.095,.130)*gl*smoothstep(.34,.70,fbm(p*.9-uT*.01))*(1.-.7*cs)*(.16+.84*uHi);a*=.90+.22*fbm(p*1.7+vec2(uT*.02));' +
/* 기슭으로 밀려와 스러지는 물결 */
'float b=e*58.+vn(p*7.)*3.2-uT*.42,wv=pow(.5+.5*sin(b*1.15),9.)*exp(-e*23.)*(.45+.8*vn(p*13.+uT*.06));a+=vec3(.20,.30,.36)*wv*.26;a+=vec3(.030,.060,.074)*exp(-e*90.)*(.7+.3*sin(uT*.5+vn(p*5.)*9.));' +
'a+=vec3(.95,.24,.05)*glow*(.030+.12*max(sl.x+sl.y+.12,0.))*uFire;' +
/* 북쪽 바다의 떠다니는 얼음 */
'float ic=smoothstep(3.6,1.3,length((p-vec2(3.1,1.7))*vec2(.80,1.1)))*(1.-smoothstep(.02,.34,e));if(ic>.01){vec2 z=p*8.5+vec2(uT*.010,uT*.006),i=floor(z),fz=z-i;float b1=9.,b2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=vec2(x,y);vec4 h=texelFetch(uNz,ivec2(mod(i+j,64.)),0);vec2 v=j+.5+(h.rg-.5)*.8+.05*sin(uT*.13+h.b*40.)-fz;float q1=length(v)*(.8+h.b*.9);if(q1<b1){b2=b1;b1=q1;}else b2=min(b2,q1);}' +
'float fl=smoothstep(.10,.20,b2-b1)*smoothstep(1.-ic,1.-ic+.25,.35+.6*vn(p*2.7+3.));a=mix(a,vec3(.155,.215,.260)*(.72+.5*vn(p*40.)),fl*.85);}' +
'c=mix(a,c,ld);}' +
'float ln=1.-smoothstep(.55,1.35,abs(s)/fw);c=mix(c,vec3(.60,.56,.44)*(.45+.55*ld),ln*.30*step(ou,0.));' +  /* 해안선 한 줄 */
/* 세계의 끝: 바깥 바다는 밤안개 속으로 사라진다 */
'float ed=smoothstep(-.35,3.6,max(abs(p.x-8.)-8.,(abs(p.y-5.25)-5.25)*1.05)+(mist-.47)*1.9);c=mix(c,vec3(.0068,.0082,.0150)+vec3(.010,.014,.024)*mist,ed);' +
'o=vec4(tone(c),1.);}'],
/* 집, 성, 문, 배: 면마다 제 색과 빛을 지닌다 */
prop: [HEAD + 'layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform vec4 uAt;uniform float uSz;out vec3 vN,vP;out vec4 vC;void main(){mat3 r=mat3(cos(uAt.w),sin(uAt.w),0,-sin(uAt.w),cos(uAt.w),0,0,0,1);vN=r*n;vP=r*a*uSz+uAt.xyz;vC=c;gl_Position=uM*vec4(vP,1);}',
HEAD + 'in vec3 vN,vP;in vec4 vC;uniform float uFire;out vec4 o;void main(){vec3 N=normalize(vN);float l=max(dot(N,uS),0.);vec3 V=normalize(uE-vP);vec3 k=vC.rgb*(vec3(.085,.11,.17)+vec3(.60,.57,.52)*l+vec3(.10,.14,.22)*pow(1.-max(dot(N,V),0.),3.));' +
'float fl=.82+.18*sin(uT*1.3+vP.x*31.+vP.y*17.)*sin(uT*.71+vP.y*23.);k=mix(k,vC.rgb*1.15*fl,vC.a);o=vec4(tone(k),1.);}'],
/* 숲 */
tree: [HEAD + 'layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=3)in vec4 i;layout(location=4)in vec3 j;out vec3 vN;out vec3 vC;void main(){vec3 p=a*i.w;p.xy+=vec2(.05,.03)*a.z*a.z*i.w*sin(uT*.7+i.x*5.+i.y*3.);vN=n;vC=j*(.62+.55*a.z);gl_Position=uM*vec4(p+i.xyz,1);}',
HEAD + 'in vec3 vN;in vec3 vC;out vec4 o;void main(){float l=max(dot(normalize(vN),uS),0.);o=vec4(tone(vC*(vec3(.085,.12,.17)+vec3(.50,.48,.43)*l)),1.);}'],
/* 세계수의 잎 */
leaf: [HEAD + 'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec3 uR,uU;out vec2 vQ;out vec4 vC;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float t=b.w+.22*sin(uT*.45+a.x*3.+a.z*4.),c=cos(t),s=sin(t);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*a.w;vec3 p=a.xyz+vec3(.022*sin(uT*.38+a.y*2.+a.z),.016*sin(uT*.31+a.x*2.),0.);vQ=q;vC=b;gl_Position=uM*vec4(p+uR*r.x+uU*r.y,1);}',
HEAD + 'in vec2 vQ;in vec4 vC;uniform float uWake;out vec4 o;void main(){float e=abs(vQ.y)-(1.-vQ.x*vQ.x)*.60;if(e>0.)discard;o=vec4(tone(vC.rgb*(1.-abs(vQ.y)*.5)*(1.+uWake*.9)),1.);}'],
/* 요르문간드: 제 꼬리를 문 채 바다를 한 바퀴 두른다 */
worm: [HEAD + 'layout(location=0)in vec2 a;uniform vec4 uRing;uniform float uTh,uStir,uPh;out vec3 vN,vP;out vec2 vS;\n' +
'vec3 ct(float s){float t=uTh-s*6.222;float am=smoothstep(0.,.035,s)*(1.-smoothstep(.965,1.,s)),w=.085*sin(s*92.-uT*.34)*am;vec3 p=vec3(uRing.xy+(uRing.zw+w)*vec2(cos(t),sin(t)),0.);' +
'p.z=mix(.085,-.020+(.118+.05*uStir)*sin(s*61.-uPh)+.040*sin(s*23.+uT*.21),am);return p;}\n' +
'void main(){float s=a.x,r=.118*pow(smoothstep(-.02,.05,s),.5)*mix(1.,.17,pow(s,2.6));vec3 c=ct(s),T=normalize(ct(s+.0012)-ct(s-.0012)),B=normalize(cross(vec3(0,0,1),T)),U=cross(T,B);vec3 n=B*cos(a.y)+U*sin(a.y);vN=n;vP=c+n*r*vec3(1.,1.,.92);vS=a;gl_Position=uM*vec4(vP,1);}',
HEAD + NOISE + 'in vec3 vN,vP;in vec2 vS;uniform float uSub;out vec4 o;void main(){if(uSub>.5){if(vP.z>.004)discard;float a=.50*exp(vP.z*7.);o=vec4(tone(vec3(.010,.042,.040))*a,a);return;}vec3 N=normalize(vN),V=normalize(uE-vP);vec2 q=vec2(vS.x*420.,vS.y*3.5);q.x+=step(.5,fract(q.y*.5))*.5;vec2 f=fract(q)-.5;float sc=smoothstep(.52,.20,length(f*vec2(1.,1.)));float up=smoothstep(-.1,.75,N.z);' +
'vec3 k=mix(vec3(.19,.27,.19),vec3(.030,.082,.074),up);k*=.55+.75*sc;k+=vec3(.20,.24,.13)*smoothstep(.93,.995,N.z)*sc*.6;float bn=smoothstep(.25,.75,sin(vS.x*260.)*.5+.5);k*=.78+.34*bn;' +
'float l=max(dot(N,uS),0.),sp=pow(max(dot(N,normalize(uS+V)),0.),34.);vec3 c=k*(vec3(.17,.21,.28)+vec3(.95,.92,.82)*l)+vec3(.42,.56,.58)*sp*(.35+.65*sc)+vec3(.05,.13,.15)*pow(1.-max(dot(N,V),0.),3.);' +
'float fo=exp(-max(vP.z,0.)*95.)*(.45+.6*vn(vP.xy*24.+uT*.2));c=mix(c,vec3(.14,.22,.26),fo*.60);c*=.80;o=vec4(tone(c),1.);}'],
/* 비프로스트: 세 빛깔의 다리. uBr 로 무너진다 */
bif: [HEAD + NOISE + 'layout(location=0)in vec4 a;layout(location=1)in vec3 b;uniform float uBr;out vec2 vU;void main(){float h=vn(vec2(floor(a.w*46.),3.)),g=max(uBr*1.9-h*.9,0.);vec3 p=a.xyz+b;p.z-=g*g*1.5;vU=vec2(a.w,length(b)>0.?sign(dot(b,vec3(1.,0.,0.))):0.);gl_Position=uM*vec4(p,1);}',
HEAD + NOISE + 'in vec2 vU;uniform float uBr;out vec4 o;void main(){float v=vU.y*.5+.5,u=vU.x;vec3 a=vec3(.80,.13,.10),b=vec3(.86,.55,.13),c=vec3(.16,.50,.46);vec3 k=mix(mix(a,b,smoothstep(.24,.42,v)),c,smoothstep(.58,.76,v));' +
'float sh=vn(vec2(u*30.-uT*.34,v*7.))*.65+vn(vec2(u*74.-uT*.62,v*17.+4.))*.45,ed=smoothstep(0.,.10,v)*smoothstep(1.,.90,v),en=smoothstep(0.,.05,u)*smoothstep(1.,.95,u);float cm=pow(fract(u*1.5-uT*.035),12.);' +
'float h=vn(vec2(floor(u*46.),3.)),g=max(uBr*1.9-h*.9,0.);float al=ed*en*(.30+.46*sh+.22*cm)*(1.-smoothstep(.15,.9,g));k=k*(.34+.62*sh)*(1.+.9*cm);o=vec4(tone(k*.72)*al,al*.55);}'],
/* 눈송이 · 불씨 · 빛 알갱이: kind x 0 눈 1 불씨 2 빛 3 대장간 */
dust: [HEAD + 'layout(location=0)in vec3 a;layout(location=1)in vec4 b;uniform vec4 uK;uniform float uDpr;out vec4 vC;void main(){float k=uK.x,l=fract(uT*uK.y*(.6+.8*b.x)+b.y);vec3 p=a;float al=1.,z=uK.z*(.5+b.z);vec3 c;' +
'if(k<.5){p.z+=(1.-l)*1.05;p.x+=.22*sin(uT*.21+b.w*6.3+l*5.)+l*.30;p.y+=.12*cos(uT*.17+b.x*6.3+l*4.);al=smoothstep(0.,.14,l)*(1.-smoothstep(.9,1.,l));c=vec3(.84,.92,1.);}' +
'else if(k<1.5||k>2.5){p.z+=.02+l*(.50+.55*b.z);p.x+=.16*sin(l*6.+b.w*6.3)+l*.10;p.y+=.12*cos(l*5.+b.x*6.3);float f=.65+.35*sin(uT*3.1*(1.+b.x)+b.w*20.);al=smoothstep(0.,.06,l)*pow(1.-l,1.4)*f;c=mix(vec3(1.,.66,.24),vec3(.95,.20,.05),l);z*=1.-.5*l;}' +
'else{p.z+=.10+.16*b.z+.09*sin(uT*.23+b.w*6.3);p.x+=.22*sin(uT*.11+b.x*6.3);p.y+=.18*cos(uT*.09+b.y*6.3);al=.25+.75*pow(.5+.5*sin(uT*(.35+.4*b.x)+b.w*6.3),2.);c=vec3(1.,.90,.56);}' +
'vec4 q=uM*vec4(p,1);gl_Position=q;gl_PointSize=clamp(z*uPx/q.w,1.2*uDpr,15.*uDpr);vC=vec4(c*uDim,al*uK.w*clamp(z*uPx/q.w/1.3,.25,1.));}',
HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=(exp(-r*3.2)-.04)*vC.a;o=vec4(vC.rgb*a,a*.25);}'],
/* 안개와 김: 크고 옅은 조각. 겹쳐서 천천히 흐른다 */
mist: [HEAD + 'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec3 uR,uU;out vec2 vQ;out vec4 vC;out float vS;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float l=fract(uT*b.w*.012+fract(a.x*7.13+a.y*3.7));vec3 p=a.xyz;p.x+=(l-.5)*1.3*b.w;p.y+=.10*sin(uT*.05+a.x*5.);p.z+=.03*sin(uT*.07+a.y*6.);vQ=q;vS=a.x*3.+a.y;' +
'vC=vec4(b.rgb,sin(l*3.1416));p.z=max(p.z,.075);gl_Position=uM*vec4(p+vec3(q.x*a.w*1.8,q.y*a.w*.85,-q.y*a.w*.08),1);}',
HEAD + NOISE + 'in vec2 vQ;in vec4 vC;in float vS;uniform float uMi;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=fbm(vQ*vec2(2.1,1.3)+vec2(vS*5.-uT*.022,uT*.013));float a=pow(1.-r,1.5)*smoothstep(.20,.72,n)*vC.a*uMi;o=vec4(tone(vC.rgb)*a,a);}'],
/* 높은 구름 한 겹 */
cloud: [HEAD + 'layout(location=0)in vec2 a;out vec3 vP;void main(){vP=vec3(a,1.02);gl_Position=uM*vec4(vP,1);}',
HEAD + NOISE + 'in vec3 vP;uniform float uCld;out vec4 o;void main(){vec2 p=vP.xy;float n=fbm(p*.42+vec2(uT*.016,uT*.005)),f=fbm(p*1.9+vec2(uT*.022,-uT*.006));float a=smoothstep(.48,.80,n*.80+f*.24)*.42*uCld*smoothstep(3.,.0,max(abs(p.x-8.)-7.5,abs(p.y-5.25)-4.9));vec3 k=mix(vec3(.060,.075,.110),vec3(.205,.225,.265),smoothstep(.45,.75,f));o=vec4(tone(k)*a,a);}'],
/* 이동 경로 */
lane: [HEAD + 'layout(location=0)in vec4 a;layout(location=1)in vec3 b;layout(location=2)in float s;uniform vec2 uV;uniform float uW;out float vX,vL;void main(){vec4 A=uM*vec4(a.xyz,1),B=uM*vec4(b,1);vec2 d=(B.xy/B.w-A.xy/A.w)*uV;d/=max(length(d),1e-4);vX=s*4.2;A.xy+=vec2(-d.y,d.x)*vX*uW/uV*A.w*2.;vL=a.w;gl_Position=A;}',
HEAD + 'in float vX,vL;uniform float uK,uLen,uUnder,uA;out vec4 o;void main(){if(vL>uK)discard;float x=abs(vX);if(uUnder>.5){float a=exp(-x*x*.55)*.55*uA;o=vec4(vec3(.010,.008,.018)*a*uDim,a);return;}' +
'float core=exp(-x*x*3.4),halo=.20*exp(-x*1.15),ph=fract(vL*uLen*.42-uT*.11),cm=pow(ph,7.)*smoothstep(1.,.90,ph),hd=exp(-(uK-vL)*uLen*2.6);vec3 g=vec3(.90,.70,.33);vec3 k=g*core*(.78+.5*hd)+g*halo*(1.+1.4*cm+1.6*hd)+vec3(1.,.93,.76)*exp(-x*x*2.6)*cm*.7;o=vec4(k*uA*uDim,core*.92*uA);}'],
tip: [HEAD + 'layout(location=0)in vec2 a;uniform vec3 uP,uQ;uniform vec2 uV;uniform float uW;out vec2 vA;void main(){vec4 A=uM*vec4(uP,1),B=uM*vec4(uQ,1);vec2 d=(A.xy/A.w-B.xy/B.w)*uV;d/=max(length(d),1e-4);vA=a;A.xy+=(d*a.x+vec2(-d.y,d.x)*a.y)*uW/uV*A.w*2.;gl_Position=A;}',
HEAD + 'in vec2 vA;uniform float uA,uUnder;out vec4 o;void main(){o=uUnder>.5?vec4(vec3(.010,.008,.018)*.6*uA*uDim,.6*uA):vec4(vec3(.98,.87,.60)*uA*uDim,uA);}'],
halo: [HEAD + 'layout(location=0)in vec2 a;uniform vec3 uP,uC,uR,uU;uniform float uZ;out vec2 vQ;void main(){vQ=a*2.-1.;gl_Position=uM*vec4(uP+(uR*vQ.x+uU*vQ.y)*uZ,1);}',
HEAD + 'in vec2 vQ;uniform vec3 uC;out vec4 o;void main(){float r=dot(vQ,vQ);o=vec4(uC*(exp(-r*4.)-.018)*step(r,1.)*uDim,0.);}']
};

/* ═ 모형: 면을 모은다 ═ */
function Mesh() { this.v = []; }
Mesh.prototype = {
  tri: function (a, b, c, k, e) { var n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); [a, b, c].forEach(function (p) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], k[0], k[1], k[2], e || 0); }, this); },
  quad: function (a, b, c, d, k, e) { this.tri(a, b, c, k, e); this.tri(a, c, d, k, e); }
};
/* 자리와 방향을 정한 작업대. f(x 앞뒤, y 좌우, z 위) → 세계 좌표 */
function seat(x, y, z, rot, sc) { var c = Math.cos(rot) * sc, s = Math.sin(rot) * sc; return function (a, b, h) { return [x + a * c - b * s, y + a * s + b * c, z + h * sc]; }; }
function box(M, f, x0, x1, y0, y1, z0, z1, k, e) {
  var p = function (a, b, c) { return f(a ? x1 : x0, b ? y1 : y0, c ? z1 : z0); };
  M.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), k, e); M.quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), k, e); M.quad(p(1, 1, 0), p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), k, e);
  M.quad(p(0, 1, 0), p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), k, e); M.quad(p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1), k, e);
}
/* 맞배지붕 전당: 길이 l, 폭 b, 벽 h, 지붕 r. 용마루 끝에서 널이 엇갈린다 */
function hall(M, f, l, b, h, r, wall, roof, lit) {
  box(M, f, -l, l, -b, b, -.3 * h, h, wall);
  var o = 1.14, n = 5, i, x0, x1, z0, z1; l *= 1.08;
  function rz(t) { return h * .86 + r * Math.pow(t, 1.35); }
  [-1, 1].forEach(function (s) { for (i = 0; i < n; i++) { x0 = b * o * (1 - i / n); x1 = b * o * (1 - (i + 1) / n); z0 = rz(i / n); z1 = rz((i + 1) / n); var A = f(-l, s * x0, z0), B = f(l, s * x0, z0), C = f(l, s * x1, z1), D = f(-l, s * x1, z1); if (s > 0) M.quad(B, A, D, C, roof); else M.quad(A, B, C, D, roof);
    var a = f(l * .97, -x0 * .98, z0), q = f(l * .97, x0 * .98, z0), c = f(l * .97, x1 * .98, z1), d = f(l * .97, -x1 * .98, z1); M.quad(a, q, c, d, wall); a = f(-l * .97, x0 * .98, z0); q = f(-l * .97, -x0 * .98, z0); c = f(-l * .97, -x1 * .98, z1); d = f(-l * .97, x1 * .98, z1); M.quad(a, q, c, d, wall); } });
  [-l, l].forEach(function (x) { [-1, 1].forEach(function (s) { var t = b * .10, a = f(x - t, -s * b * .22, rz(1) - r * .12), q = f(x + t, -s * b * .22, rz(1) - r * .12), c = f(x + t, s * b * .26, rz(1) + r * .24), d = f(x - t, s * b * .26, rz(1) + r * .24); M.quad(a, q, c, d, roof); M.quad(d, c, q, a, roof); }); });
  if (lit) { box(M, f, l * .93, l * .945, -b * .20, b * .20, 0, h * .92, lit, 1); for (i = -2; i <= 2; i++) box(M, f, i * l * .34 - .05 * l, i * l * .34 + .05 * l, b * 1.0, b * 1.02, h * .36, h * .66, lit, 1); }
}
function drum(M, f, r0, r1, z0, z1, n, k, e) { for (var i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU; M.quad(f(Math.cos(a) * r0, Math.sin(a) * r0, z0), f(Math.cos(b) * r0, Math.sin(b) * r0, z0), f(Math.cos(b) * r1, Math.sin(b) * r1, z1), f(Math.cos(a) * r1, Math.sin(a) * r1, z1), k, e); if (r1 > 0) M.tri(f(0, 0, z1), f(Math.cos(a) * r1, Math.sin(a) * r1, z1), f(Math.cos(b) * r1, Math.sin(b) * r1, z1), k, e); } }
function shard(M, f, r, h, lean, k, k2) { var n = 5, i, t = f(lean, lean * .6, h); for (i = 0; i < n; i++) { var a = i / n * TAU + .4, b = (i + 1) / n * TAU + .4, m = .62; var A = f(Math.cos(a) * r, Math.sin(a) * r, -.03), B = f(Math.cos(b) * r, Math.sin(b) * r, -.03), C = f(Math.cos(b) * r * .8 + lean * m, Math.sin(b) * r * .8 + lean * .6 * m, h * m), D = f(Math.cos(a) * r * .8 + lean * m, Math.sin(a) * r * .8 + lean * .6 * m, h * m); M.quad(A, B, C, D, i % 2 ? k : k2); M.tri(D, C, t, i % 2 ? k2 : k); } }
function tube(M, pts, k) { var n = 9, R = [], i, j; pts.forEach(function (p, i) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), B = norm(cross(Math.abs(T[2]) > .9 ? [0, 1, 0] : [0, 0, 1], T)), Q = cross(T, B), r = []; for (j = 0; j < n; j++) { var t = j / n * TAU, c = Math.cos(t) * p[3] * (1 + .14 * Math.sin(j * 2.4 + i * .5)), s = Math.sin(t) * p[3]; r.push([p[0] + B[0] * c + Q[0] * s, p[1] + B[1] * c + Q[1] * s, p[2] + B[2] * c + Q[2] * s]); } R.push(r); });
  for (i = 0; i < R.length - 1; i++) for (j = 0; j < n; j++) { var q = (j + 1) % n, v = .82 + .30 * ((j * 7 + i * 3) % 5) / 5; M.quad(R[i][j], R[i][q], R[i + 1][q], R[i + 1][j], [k[0] * v, k[1] * v, k[2] * v]); } }
function bez(a, b, c, d, n, r0, r1) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([0, 1, 2].map(function (k) { return u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; }).concat(mix(r0, r1, Math.pow(t, .75)))); } return o; }

function create(cv, O) {
  var D = O.data, gl = null, PR = {}, B = {}, TX = {}, IMG = {}, HGT = null, TREES = null, dead = false, W = 1, H = 1, dpr = 1, M = new Float32Array(16);
  var A = { T: 0, ph: 0, ready: false, dim: 1, fire: 1, wake: 0, stir: 0, br: 0, cloud: 1, pad: [0, 0, 0, 0], routes: [], frames: 0, lost: 0 }, eye = [0, 0, 0], RGT = [1, 0, 0], UPV = [0, 0, 1];
  /* 카메라: 바라보는 땅(x, y), 거리 d, 방위 w */
  var cam = { x: 8, y: 5.25, d: 30, w: 0, v: [0, 0, 0, 0] }, to = { x: 8, y: 5.25, d: 30, w: 0 }, tau = .62; A.cam = cam; A.to = to;
  var FOV = Math.tan(.235), DMIN = 2.1, DMAX = 46;
  function hz(x, y) { if (!HGT) return 0; x = clamp(x / SX, 0, 1) * (GW - 1); y = clamp(y / SY, 0, 1) * (GH - 1); var i = Math.min(GW - 2, x | 0), j = Math.min(GH - 2, y | 0), u = x - i, v = y - j, k = j * GW + i; return ((HGT[k] * (1 - u) + HGT[k + 1] * u) * (1 - v) + (HGT[k + GW] * (1 - u) + HGT[k + GW + 1] * u) * v) / 65535 * HMAX; }
  A.height = hz;
  function pitch(d) { return mix(.78, 1.10, ss(4, 26, d)); }   /* 가까이 가면 눕고 멀어지면 위에서 본다 */
  A.pitch = pitch;
  function look() {
    var p = pitch(cam.d), cp = Math.cos(p), sp = Math.sin(p), cw = Math.cos(cam.w), sw = Math.sin(cam.w), z0 = hz(cam.x, cam.y) * ss(12, 4, cam.d) * .8, F = [sw * cp, -cw * cp, -sp];
    eye = [cam.x - F[0] * cam.d, cam.y - F[1] * cam.d, z0 - F[2] * cam.d]; RGT = [cw, sw, 0]; UPV = [sw * sp, -cw * sp, cp];
    var n = Math.max(.05, cam.d * .08), f = cam.d * 6 + 30, as = W / H, sx = 1 / (FOV * as), sy = 1 / FOV, a = -(f + n) / (f - n), b = -2 * f * n / (f - n);
    /* 카드가 가린 만큼 화면의 가운데를 옮긴다 */
    var ox = (A.pad[3] - A.pad[1]) / W, oy = (A.pad[2] - A.pad[0]) / H, e = eye, R = RGT, U = UPV, tR = -(R[0] * e[0] + R[1] * e[1] + R[2] * e[2]), tU = -(U[0] * e[0] + U[1] * e[1] + U[2] * e[2]), tF = -(F[0] * e[0] + F[1] * e[1] + F[2] * e[2]);
    for (var c = 0; c < 4; c++) { var r = c < 3 ? R[c] : tR, u = c < 3 ? U[c] : tU, g = c < 3 ? F[c] : tF; M[c * 4] = sx * r + ox * g; M[c * 4 + 1] = sy * u + oy * g; M[c * 4 + 2] = -a * g + (c === 3 ? b : 0); M[c * 4 + 3] = g; }
  }
  A.project = function (x, y, z) { var wv = M[3] * x + M[7] * y + M[11] * z + M[15]; return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / wv * .5 + .5) * W, (.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / wv * .5) * H, wv]; };
  /* 화면의 점이 닿는 바다 높이의 땅 */
  A.ground = function (sx, sy) { var nx = (sx / W * 2 - 1 - (A.pad[3] - A.pad[1]) / W) * FOV * W / H, ny = (1 - sy / H * 2 - (A.pad[2] - A.pad[0]) / H) * FOV, p = pitch(cam.d), cp = Math.cos(p), sp = Math.sin(p), F = [Math.sin(cam.w) * cp, -Math.cos(cam.w) * cp, -sp], d = [0, 1, 2].map(function (i) { return F[i] + RGT[i] * nx + UPV[i] * ny; }), t = -eye[2] / Math.min(d[2], -.05); return [eye[0] + d[0] * t, eye[1] + d[1] * t]; };
  /* 상자(x0,y0,x1,y1)가 다 보이는 거리 */
  A.fit = function (b, lim) {
    var vw = Math.max(40, W - A.pad[1] - A.pad[3]), vh = Math.max(40, H - A.pad[0] - A.pad[2]), d = 12, i, p;
    for (i = 0; i < 4; i++) { p = pitch(d); d = Math.max((b[2] - b[0]) / (2 * FOV * vw / H), (b[3] - b[1]) * Math.sin(p) / (2 * FOV * vh / H)) + (b[3] - b[1]) * .5 * Math.cos(p); }
    return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, d: clamp(d, lim || DMIN, DMAX), w: 0 };
  };
  A.fly = function (t, now, sec) { for (var k in t) if (k in to) to[k] = t[k]; tau = sec || .62; if (now || O.calm) { cam.x = to.x; cam.y = to.y; cam.d = to.d; cam.w = to.w; cam.v = [0, 0, 0, 0]; } };
  function bound() { to.d = clamp(to.d, DMIN, DMAX); to.x = clamp(to.x, .3, SX - .3); to.y = clamp(to.y, .3, SY - .1); }
  A.pan = function (x0, y0, x1, y1) { var a = A.ground(x0, y0), b = A.ground(x1, y1), dx = clamp(a[0] - b[0], -3, 3), dy = clamp(a[1] - b[1], -3, 3); tau = .16; to.x += dx; to.y += dy; bound(); cam.x = to.x; cam.y = to.y; };
  A.zoom = function (k, sx, sy) { var g = A.ground(sx, sy), d0 = to.d; to.d = clamp(d0 * k, DMIN, DMAX); var q = 1 - to.d / d0; to.x += (g[0] - to.x) * q; to.y += (g[1] - to.y) * q; tau = .28; bound(); };
  A.still = function () { to.x = cam.x; to.y = cam.y; to.d = cam.d; to.w = cam.w; };
  /* 임계 감쇠 스프링: 프레임 간격이 들쭉날쭉해도 같은 곡선을 지난다 */
  function spring(dt) {
    var o = 1.9 / tau, e = Math.exp(-o * dt), mv = false;
    function go(i, x, t, lg) { var a = lg ? Math.log(x) : x, b = lg ? Math.log(t) : t, d = a - b, m = (cam.v[i] + o * d) * dt; if (Math.abs(d) < 2e-5 && Math.abs(cam.v[i]) < 2e-5) { cam.v[i] = 0; return t; } mv = true; cam.v[i] = (cam.v[i] - o * m) * e; a = b + (d + m) * e; return lg ? Math.exp(a) : a; }
    cam.x = go(0, cam.x, to.x); cam.y = go(1, cam.y, to.y); cam.d = go(2, cam.d, to.d, true); cam.w = go(3, cam.w, to.w); A.moving = mv;
  }

  /* ── 경로 ── pts [[x,y],…] 을 부드럽게 잇고 지형 위로 띄운다. air 는 포물선의 높이 */
  A.setRoutes = function (list) {
    if (gl) A.routes.forEach(function (r) { gl.deleteVertexArray(r.vao); gl.deleteBuffer(r.buf); });
    A.routes = list.map(function (r) {
      var P = r.pts, n = P.length, N = 200, o = [], i, L = 0;
      function at(i) { return P[clamp(i, 0, n - 1)]; }
      for (i = 0; i <= N; i++) { var u = i / N * (n - 1), k = Math.min(n - 2, u | 0), t = u - k, a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2); if (k === 0) a = [2 * b[0] - c[0], 2 * b[1] - c[1]]; if (k === n - 2) d = [2 * c[0] - b[0], 2 * c[1] - b[1]];
        var q = [0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); }); o.push([q[0], q[1], 0]); }
      for (i = 0; i <= N; i++) { var z = 0, j; for (j = -3; j <= 3; j++) { var e = o[clamp(i + j, 0, N)]; z += Math.max(0, hz(e[0], e[1])) / 7; } o[i][2] = Math.max(z, hz(o[i][0], o[i][1])) + .035 + (r.air || 0) * Math.sin(Math.PI * i / N); }
      if (r.bridge) o = bridgePath(o, r.bridge);
      var S = [0]; for (i = 1; i < o.length; i++) { L += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1], o[i][2] - o[i - 1][2]); S.push(L); }
      return { p: o, s: S.map(function (v) { return v / L; }), len: L, k: 0, a: 1, from: r.from, to: r.to, vao: null };
    });
    if (gl) A.routes.forEach(upRoute);
  };
  /* 비프로스트를 건너는 길은 다리 위를 지난다 */
  var BR = null;
  function bridgeLine() { if (BR) return BR; var b = D.bifrost, a = b.from, c = b.to, za = hz(a[0], a[1]), zc = hz(c[0], c[1]), o = []; for (var i = 0; i <= 96; i++) { var t = i / 96; o.push([mix(a[0], c[0], t) + .34 * Math.sin(Math.PI * t), mix(a[1], c[1], t), mix(za, zc, t) + b.rise * Math.sin(Math.PI * t) * (1 - .15 * t)]); } return BR = o; }
  A.bridge = bridgeLine;
  function bridgePath(o, dir) { var g = bridgeLine().map(function (p) { return [p[0], p[1], p[2] + .02]; }); if (dir < 0) g.reverse(); function near(q) { var b = 0, m = 1e9; o.forEach(function (p, i) { var d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; b = i; } }); return b; } var a = near(g[0]), c = near(g[g.length - 1]); return o.slice(0, a).concat(g, o.slice(c + 1)); }
  function pathAt(r, t) { var s = r.s, a = 0, b = s.length - 1, m; while (b - a > 1) { m = (a + b) >> 1; if (s[m] <= t) a = m; else b = m; } var k = clamp((t - s[a]) / ((s[b] - s[a]) || 1), 0, 1); return [0, 1, 2].map(function (i) { return mix(r.p[a][i], r.p[b][i], k); }); }
  A.pathAt = pathAt;

  /* ── WebGL 자원 ── */
  function prog(n) { var p = gl.createProgram(); SH[n].forEach(function (src, i) { var s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(n + (i ? ' fs ' : ' vs ') + gl.getShaderInfoLog(s)); gl.attachShader(p, s); gl.deleteShader(s); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(n + ' link ' + gl.getProgramInfoLog(p)); var u = {}, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (var i = 0; i < c; i++) { var q = gl.getActiveUniform(p, i); u[q.name] = [gl.getUniformLocation(p, q.name), q.type]; } return PR[n] = { p: p, u: u }; }
  var cur = null;
  function set(k, a, b, c, d) { var q = cur.u[k]; if (!q) return; if (a && a.length) { if (a.length === 16) gl.uniformMatrix4fv(q[0], false, a); else gl['uniform' + a.length + 'fv'](q[0], a); } else if (q[1] === gl.SAMPLER_2D) gl.uniform1i(q[0], a); else if (d !== undefined) gl.uniform4f(q[0], a, b, c, d); else if (b !== undefined) gl.uniform2f(q[0], a, b); else gl.uniform1f(q[0], a); }
  var SUN = [0, 0, 1];
  function use(n) { cur = PR[n]; gl.useProgram(cur.p); set('uM', M); set('uE', eye); set('uT', A.T); set('uDim', A.dim); set('uPx', cv.height / (2 * FOV)); set('uS', SUN); set('uNz', 0); set('uR', RGT); set('uU', UPV); set('uV', W, H); }
  function vao(list, idx) { var v = gl.createVertexArray(); gl.bindVertexArray(v); list.forEach(function (q) { gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.enableVertexAttribArray(q.l); gl.vertexAttribPointer(q.l, q.n, gl.FLOAT, false, q.s * 4, q.o * 4); if (q.i) gl.vertexAttribDivisor(q.l, 1); }); if (idx) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bindVertexArray(null); return v; }
  function buf(a, t) { var b = gl.createBuffer(); t = t || gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b; }
  function tex(img, o) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }); var x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x && o) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t; }
  function upRoute(r) { var a = [], n = r.p.length; r.p.forEach(function (p, i) { var q = r.p[Math.min(n - 1, i + 1)]; if (i === n - 1) { var o = r.p[i - 1]; q = [2 * p[0] - o[0], 2 * p[1] - o[1], 2 * p[2] - o[2]]; } [-1, 1].forEach(function (s) { a.push(p[0], p[1], p[2], r.s[i], q[0], q[1], q[2], s); }); }); r.buf = buf(new Float32Array(a)); r.n = n * 2; r.vao = vao([{ b: r.buf, l: 0, n: 4, s: 8, o: 0 }, { b: r.buf, l: 1, n: 3, s: 8, o: 4 }, { b: r.buf, l: 2, n: 1, s: 8, o: 7 }]); }

  function grid(st) {
    var nx = Math.floor((GW - 1) / st) + 1, ny = Math.floor((GH - 1) / st) + 1, v = new Float32Array(nx * ny * 3), ix = new Uint32Array((nx - 1) * (ny - 1) * 6), i, j, k = 0, a;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var gx = i === nx - 1 ? GW - 1 : i * st, gy = j === ny - 1 ? GH - 1 : j * st; v[k++] = gx / (GW - 1) * SX; v[k++] = gy / (GH - 1) * SY; v[k++] = HGT[gy * GW + gx] / 65535 * HMAX; }
    for (k = 0, j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) { a = j * nx + i; ix[k++] = a; ix[k++] = a + 1; ix[k++] = a + nx; ix[k++] = a + 1; ix[k++] = a + nx + 1; ix[k++] = a + nx; }
    return { v: vao([{ b: buf(v), l: 0, n: 3, s: 3, o: 0 }], buf(ix, gl.ELEMENT_ARRAY_BUFFER)), n: ix.length };
  }
  function props() {
    var m = new Mesh(), R = rnd(4711), P = D.places, wood = hex('#6a4a34'), dark = hex('#3a2a26'), roof = hex('#7d5c3a'), gold = hex('#e0ab4e'), gold2 = hex('#b9842f'), lit = [1, .55, .18], stone = hex('#7c8090'), i, a, x, y;
    function S(x, y, rot, sc, up) { return seat(x, y, hz(x, y) + (up || 0), rot, sc); }
    /* 아스가르드: 성벽, 전당, 발할라 */
    var as = P.asgard.at; for (i = 0; i < 26; i++) { a = i / 26 * TAU; x = as[0] + Math.cos(a) * .60; y = as[1] + .02 + Math.sin(a) * .40; if (i === 6 || i === 7) continue; box(m, S(x, y, a + Math.PI / 2, 1), -.078, .078, -.014, .014, -.06, .062, hex('#c8a768')); if (i % 3 === 0) { drum(m, S(x, y, 0, 1), .030, .026, -.06, .115, 8, hex('#d8b878')); drum(m, S(x, y, 0, 1), .037, 0, .115, .175, 8, gold); } }
    hall(m, S(P.valhalla.at[0], P.valhalla.at[1], .18, 1), .215, .088, .085, .150, hex('#8a6238'), gold, lit);
    [[8.28, 1.44, 1.2, .62], [8.42, 1.66, -.3, .58], [8.10, 1.33, .2, .55], [7.66, 1.38, .9, .50], [8.18, 1.78, -.1, .48], [8.50, 1.50, 1.4, .42]].forEach(function (q, n) { hall(m, S(q[0], q[1], q[2], q[3]), .16, .072, .075, .13, hex('#87603a'), n % 2 ? gold2 : gold, lit); });
    /* 미드가르드: 눈썹 울타리와 마을 */
    var md = P.midgard.at; for (i = 0; i < 120; i++) { a = i / 120 * TAU; x = 8.15 + Math.cos(a) * 1.98; y = 5.42 + Math.sin(a) * 1.06; if (Math.abs(i - 27) < 2) continue; var f = S(x, y, a + Math.PI / 2, 1); [-.036, 0, .036].forEach(function (o, k) { var z = .075 + .012 * ((i + k) % 2); box(m, f, o - .013, o + .013, -.012, .012, -.05, z, hex('#8b6846')); }); }
    for (i = 0; i < 15; i++) { a = i * 2.399 + .3 * R(); var q = .25 + .016 * i; hall(m, S(md[0] + Math.cos(a) * q * 1.15, md[1] + Math.sin(a) * q * .85, a + 1.3 + .5 * R(), .40 + .16 * R()), .135, .060, .055, .095, wood, roof, lit); }
    hall(m, S(md[0], md[1], -.25, 1), .17, .070, .07, .12, wood, hex('#9a7442'), lit);
    [[6.55, 6.05], [9.95, 5.6], [7.35, 6.35], [9.7, 4.95], [7.0, 4.75], [10.3, 6.0]].forEach(function (c) { for (i = 0; i < 5; i++) hall(m, S(c[0] + Math.cos(i * 1.257) * .15, c[1] + Math.sin(i * 1.257) * .12, i * 1.257 + .4 * R(), .36 + .10 * R()), .13, .06, .055, .095, wood, roof, lit); });
    /* 바나헤임: 물가의 전당과 배 */
    var vn = P.vanaheim.at; hall(m, S(vn[0], vn[1], .4, 1), .19, .075, .07, .12, hex('#7a5a3e'), hex('#8fa24e'), lit); for (i = 0; i < 8; i++) hall(m, S(vn[0] + Math.cos(i * .785) * .40, vn[1] + Math.sin(i * .785) * .26, i * .785 + .5 * R(), .38 + .12 * R()), .13, .06, .055, .095, wood, hex('#7d8b48'), lit);
    (D.ships || []).forEach(function (c) { ship(m, seat(c[0], c[1], .012, c[2], c[3] || .8)); });
    /* 알프헤임: 호숫가의 밝은 전당 */
    var al = P.alfheim.at; [[0, 0, .3, 1], [.24, .12, 1.1, .6], [-.20, .14, -.6, .55], [.14, -.16, .2, .5]].forEach(function (q) { hall(m, S(al[0] + q[0], al[1] + q[1], q[2], q[3]), .14, .06, .085, .17, hex('#d8d0b4'), hex('#c9d39a'), [1, .84, .48]); });
    /* 요툰헤임: 바위를 쌓은 큰 문과 전당 */
    var jo = P.jotunheim.at, g = S(jo[0], jo[1], .1, 1); [-1, 1].forEach(function (s) { box(m, g, s * .15 - .055, s * .15 + .055, -.06, .06, -.15, .17, hex('#6c748a')); box(m, g, s * .145 - .046, s * .145 + .046, -.05, .05, .17, .31, hex('#818aa0')); }); box(m, g, -.25, .25, -.065, .065, .31, .40, hex('#8d96ab')); box(m, g, -.085, .085, -.012, .0, -.1, .30, [1, .42, .10], .8);
    [[13.35, 5.75, .6, 1.25], [14.15, 5.0, -.4, 1.1], [13.9, 6.1, 1.2, 1.0]].forEach(function (q) { hall(m, S(q[0], q[1], q[2], q[3]), .18, .09, .10, .13, hex('#596074'), hex('#6f788c'), lit); });
    /* 스바르트알프헤임: 산속 대장간의 입구 */
    (D.forges || []).forEach(function (c) { var f = S(c[0], c[1], c[2], c[3] || 1); drum(m, f, .15, .10, -.15, .13, 9, hex('#4a4252')); box(m, f, -.058, .058, .10, .155, -.1, .10, [1, .30, .05], 1); box(m, f, -.085, -.056, .09, .175, -.1, .12, hex('#6b6274')); box(m, f, .056, .085, .09, .175, -.1, .12, hex('#6b6274')); box(m, f, -.10, .10, .09, .18, .11, .145, hex('#7b7186')); drum(m, seat(c[0] + .06, c[1] - .05, hz(c[0], c[1]) + .1, 0, 1), .028, .022, 0, .12, 7, hex('#5d5466')); });
    /* 니플헤임: 얼음 기둥 */
    for (i = 0; i < 120; i++) { a = R() * TAU; var rr = Math.sqrt(R()), cl = i < 44; x = cl ? 3.05 + Math.cos(a) * (.26 + .22 * rr) : 2.9 + Math.cos(a) * rr * 2.2; y = cl ? 1.95 + Math.sin(a) * (.24 + .18 * rr) : 1.85 + Math.sin(a) * rr * 1.15; if (hz(x, y) < .10) continue; shard(m, S(x, y, R() * 6, (cl ? .6 : .45) + R() * .6), .020 + .014 * R(), .11 + .21 * R() * R(), (R() - .5) * .07, hex('#d9ecf2'), hex('#a3c6d6')); }
    /* 헬: 높은 담과 문, 굘 강의 다리 */
    var he = P.hel.at; for (i = 0; i < 30; i++) { a = i / 30 * TAU; if (Math.abs(a - Math.PI * .5) < .14) continue; x = he[0] + Math.cos(a) * .52; y = he[1] + Math.sin(a) * .36; box(m, S(x, y, a + Math.PI / 2, 1), -.060, .060, -.022, .022, -.06, .15 + .02 * (i % 2), hex('#56636f')); }
    g = S(he[0], he[1] + .36, 0, 1); [-1, 1].forEach(function (s) { box(m, g, s * .105 - .035, s * .105 + .035, -.045, .045, -.06, .30, hex('#66747f')); drum(m, seat(he[0] + s * .105, he[1] + .36, hz(he[0], he[1] + .36) + .30, 0, 1), .045, 0, 0, .10, 6, hex('#4d5a66')); }); box(m, g, -.13, .13, -.03, .03, .22, .28, hex('#66747f')); box(m, g, -.07, .07, -.004, .006, -.05, .22, [.20, .62, .55], .75);
    hall(m, S(he[0], he[1] - .05, 1.57, 1), .17, .085, .10, .16, hex('#46525d'), hex('#55626c'), [.25, .62, .56]);
    var b = D.hel_bridge, bz = hz(b[0], b[1]); for (i = 0; i < 25; i++) { var t = i / 24 - .5, z = bz + .012 + .050 * (1 - 4 * t * t); box(m, seat(b[0] + Math.cos(b[2]) * t * .26, b[1] + Math.sin(b[2]) * t * .26, z, b[2], 1), -.0056, .0056, -.026, .026, -.010, .004, hex(i % 2 ? '#94804f' : '#84713f')); if (i % 4 === 0) [-1, 1].forEach(function (s) { box(m, seat(b[0] + Math.cos(b[2]) * t * .26, b[1] + Math.sin(b[2]) * t * .26, z, b[2], 1), -.003, .003, s * .024 - .003, s * .024 + .003, 0, .030, hex('#a8925c')); }); }
    /* 무스펠헤임: 불길 앞에 선 검은 바위 */
    for (i = 0; i < 34; i++) { x = 9.3 + R() * 5.2; y = 8.35 + R() * 1.5; if (hz(x, y) < .05) continue; shard(m, S(x, y, R() * 6, .5 + R() * .8), .030, .07 + .11 * R(), (R() - .5) * .08, hex('#3a2a2c'), hex('#1f1618')); }
    /* 세계수: 줄기, 가지, 세 갈래 뿌리 */
    var yg = P.yggdrasil.at, tz = hz(yg[0], yg[1]), bark = hex('#8a7763'), bark2 = hex('#6d5d55'), LV = [], top = D.tree.height, rad = D.tree.radius;
    tube(m, bez([yg[0], yg[1], tz - .08], [yg[0] + .05, yg[1], tz + .35], [yg[0] - .05, yg[1], tz + .7], [yg[0] + .01, yg[1], tz + top * .80], 14, .135, .045), bark);
    for (i = 0; i < 7; i++) { a = i / 7 * TAU + .2; tube(m, bez([yg[0] + Math.cos(a) * .03, yg[1] + Math.sin(a) * .03, tz + .20], [yg[0] + Math.cos(a) * .16, yg[1] + Math.sin(a) * .14, tz + .07], [yg[0] + Math.cos(a) * .26, yg[1] + Math.sin(a) * .22, hz(yg[0] + Math.cos(a) * .26, yg[1] + Math.sin(a) * .22) + .03], [yg[0] + Math.cos(a + .2) * .50, yg[1] + Math.sin(a + .2) * .42, hz(yg[0] + Math.cos(a + .2) * .5, yg[1] + Math.sin(a + .2) * .42) - .01], 9, .060, .010), bark2); }
    D.tree.roots.forEach(function (q) { var o = [], n = 26; for (i = 0; i <= n; i++) { var t = i / n, px = mix(yg[0], q[0], t) + .10 * Math.sin(t * 9 + q[0]), py = mix(yg[1], q[1], t) + .08 * Math.sin(t * 7 + q[1] * 2); o.push([px, py, hz(px, py) + .012 * (1 - t) + .008, mix(.060, .006, Math.pow(t, .8))]); } tube(m, o, bark2); });
    for (i = 0; i < 15; i++) { a = i * 2.399; var lev = i / 14, h0 = tz + top * mix(.34, .74, lev), L = rad * mix(.98, .42, lev), ex = yg[0] + Math.cos(a) * L, ey = yg[1] + Math.sin(a) * L * .92, ez = tz + top * mix(.56, 1.0, lev), br = bez([yg[0], yg[1], h0], [yg[0] + Math.cos(a) * L * .3, yg[1] + Math.sin(a) * L * .3, h0 + .10], [yg[0] + Math.cos(a) * L * .7, yg[1] + Math.sin(a) * L * .65, ez + .02], [ex, ey, ez], 9, .050 - .02 * lev, .007); tube(m, br, bark);
      for (var k = 0, kn = O.coarse ? 260 : 460; k < kn; k++) { var u = .35 + .68 * Math.sqrt(R()), c = br[Math.min(9, Math.round(u * 9))], e = R() * TAU, v = Math.acos(2 * R() - 1), s = (.10 + .22 * R()) * (1 - .25 * lev); leafAt(c[0] + Math.sin(v) * Math.cos(e) * s * 1.25, c[1] + Math.sin(v) * Math.sin(e) * s * 1.2, c[2] + .03 + Math.cos(v) * s * .62); } }
    for (i = 0; i < (O.coarse ? 800 : 1500); i++) { a = R() * TAU; var w1 = Math.sqrt(R()) * rad * .5; leafAt(yg[0] + Math.cos(a) * w1, yg[1] + Math.sin(a) * w1, tz + top * (.90 + .20 * R() - .16 * w1 / rad)); }
    function leafAt(x, y, z) { var q = R(), up = ss(tz + top * .5, tz + top * 1.06, z), c = q < .40 ? [.020, .046, .034] : q < .80 ? [.040, .076, .040] : [.105, .125, .045], l = (.34 + 1.10 * up) * (.70 + .75 * ss(.5, -.7, x - yg[0] + (y - yg[1]) * .6)); LV.push([x, y, z, (O.coarse ? .024 : .0185) + .010 * R(), c[0] * l, c[1] * l, c[2] * l, R() * 6.28]); }
    LV.sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; });
    return { v: new Float32Array(m.v), leaf: new Float32Array([].concat.apply([], LV)) };
  }
  function ship(m, f) {
    var k = hex('#6a3e2e'), i, n = 8; for (i = 0; i < n; i++) { var t0 = i / n * 2 - 1, t1 = (i + 1) / n * 2 - 1, b0 = .030 * (1 - t0 * t0) + .002, b1 = .030 * (1 - t1 * t1) + .002, z0 = .028 + .055 * Math.pow(Math.abs(t0), 3.5), z1 = .028 + .055 * Math.pow(Math.abs(t1), 3.5); [-1, 1].forEach(function (s) { var A = f(t0 * .13, s * b0 * .4, -.01), C = f(t1 * .13, s * b1 * .4, -.01), E = f(t1 * .135, s * b1, z1), G = f(t0 * .135, s * b0, z0); if (s > 0) m.quad(C, A, G, E, k); else m.quad(A, C, E, G, k); }); m.quad(f(t0 * .135, -b0, z0 - .008), f(t1 * .135, -b1, z1 - .008), f(t1 * .135, b1, z1 - .008), f(t0 * .135, b0, z0 - .008), hex('#8a6242')); }
    box(m, f, -.003, .003, -.003, .003, .02, .20, hex('#4a3226')); for (i = 0; i < 6; i++) { var y0 = -.07 + i * .0233, y1 = y0 + .0233, c = i % 2 ? hex('#b4584a') : hex('#efe6d0'), a = f(.012 + .012 * Math.cos(y0 * 20), y0, .07), b = f(.012 + .012 * Math.cos(y1 * 20), y1, .07), q = f(.006, y1, .18), r = f(.006, y0, .18); m.quad(a, b, q, r, c); m.quad(r, q, b, a, c); }
  }
  /* 나무 두 종류: 바늘잎(세 겹 원뿔), 넓은잎(둥근 덩이) */
  function cone() { var m = new Mesh(), f = seat(0, 0, 0, 0, 1); [[.42, .0, .55], [.33, .28, .80], [.22, .55, 1.0]].forEach(function (q) { drum(m, f, q[0], 0, q[1], q[2] + .06, 6, [1, 1, 1]); }); return m.v; }
  function ball() { var m = new Mesh(), n = 7, r = [[.0, .16], [.34, .30], [.40, .55], [.26, .82], [0, .96]], i, j; for (j = 0; j < 4; j++) for (i = 0; i < n; i++) { var a = (i + j * .5) / n * TAU, b = a + TAU / n, c = function (q, t) { return [Math.cos(t) * q[0], Math.sin(t) * q[0], q[1]]; }; m.quad(c(r[j], a), c(r[j], b), c(r[j + 1], b), c(r[j + 1], a), [1, 1, 1]); } return m.v; }
  function dustOf(n, place, seed) { var R = rnd(seed), a = [], i, k = 0; for (i = 0; i < n * 6 && k < n; i++) { var p = place(R, i); if (!p) continue; a.push(p[0], p[1], p[2] === undefined ? hz(p[0], p[1]) : p[2], R(), R(), R(), R()); k++; } return new Float32Array(a); }
  function inRing(c, r) { return function (R) { var a = R() * TAU, q = Math.sqrt(R()); return [c[0] + Math.cos(a) * q * r[0], c[1] + Math.sin(a) * q * r[1]]; }; }

  function init() {
    gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: O.coarse ? 'default' : 'high-performance', preserveDrawingBuffer: !!O.keep });
    if (!gl) throw new Error('webgl2');
    PR = {}; B = {}; TX = {}; Object.keys(SH).forEach(prog);
    var R = rnd(1907), nz = new Uint8Array(64 * 64 * 4), i; for (i = 0; i < nz.length; i++) nz[i] = R() * 256; TX.nz = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TX.nz); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, nz); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    TX.gnd = tex(IMG.ground, 4); TX.msk = tex(IMG.mask, 4); TX.rel = tex(IMG.relief4 || IMG.relief, O.coarse ? 4 : 8);
    B.land = grid(O.coarse ? 2 : 1);
    var q = []; [[-30, -30, 46, 0], [-30, 10.5, 46, 40], [-30, 0, 0, 10.5], [16, 0, 46, 10.5]].forEach(function (r) { [[0, 1], [2, 1], [2, 3], [0, 1], [2, 3], [0, 3]].forEach(function (k) { q.push(r[k[0]], r[k[1]], 0); }); }); B.sea = { v: vao([{ b: buf(new Float32Array(q)), l: 0, n: 3, s: 3, o: 0 }]), n: q.length / 3 };
    B.cloud = { v: vao([{ b: buf(new Float32Array([-4, -4, 20, -4, -4, 14, 20, 14])), l: 0, n: 2, s: 2, o: 0 }]), n: 4 };
    var pr = props(), b = buf(pr.v); B.prop = { v: vao([{ b: b, l: 0, n: 3, s: 10, o: 0 }, { b: b, l: 1, n: 3, s: 10, o: 3 }, { b: b, l: 2, n: 4, s: 10, o: 6 }]), n: pr.v.length / 10 };
    b = buf(pr.leaf); B.leaf = { v: vao([{ b: b, l: 0, n: 4, s: 8, o: 0, i: 1 }, { b: b, l: 1, n: 4, s: 8, o: 4, i: 1 }]), n: pr.leaf.length / 8 };
    /* 숲 */
    var C = [hex('#4c6549'), hex('#4b5f5c'), hex('#98a86c'), hex('#5c6a66')], TR = [[], []], EM = [], keep = O.coarse ? 2 : 1, n = 0;
    for (i = 0; i < TREES.length; i += 4) { var x = TREES[i] / 65535 * SX, y = TREES[i + 1] / 65535 * SY, s = TREES[i + 2] / 65535, k = TREES[i + 3]; if (k === 9) { EM.push([x, y]); continue; } if (n++ % keep) continue; var v = .75 + .5 * ((i * 37 % 101) / 101), c = C[k], sn = k === 1 ? ss(.2, .32, hz(x, y)) * .25 : 0; TR[k === 2 ? 1 : 0].push(x, y, hz(x, y) - .006, (k === 2 ? .092 : .108) * s * (O.coarse ? 1.2 : 1), c[0] * v + sn, c[1] * v + sn, c[2] * v + sn); }
    [cone(), ball()].forEach(function (g, j) { var gb = buf(new Float32Array(g)), ib = buf(new Float32Array(TR[j])); B['tree' + j] = { v: vao([{ b: gb, l: 0, n: 3, s: 10, o: 0 }, { b: gb, l: 1, n: 3, s: 10, o: 3 }, { b: ib, l: 3, n: 4, s: 7, o: 0, i: 1 }, { b: ib, l: 4, n: 3, s: 7, o: 4, i: 1 }]), n: g.length / 10, m: TR[j].length / 7 }; });
    /* 뱀의 몸 */
    var N = O.coarse ? 620 : 900, K = O.coarse ? 9 : 12, sv = [], si = [], j2; for (i = 0; i <= N; i++) for (j2 = 0; j2 <= K; j2++) sv.push(i / N, j2 / K * TAU); for (i = 0; i < N; i++) for (j2 = 0; j2 < K; j2++) { var a = i * (K + 1) + j2; si.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } B.worm = { v: vao([{ b: buf(new Float32Array(sv)), l: 0, n: 2, s: 2, o: 0 }], buf(new Uint32Array(si), gl.ELEMENT_ARRAY_BUFFER)), n: si.length };
    var hd = headMesh(); B.head = { b: buf(hd), n: hd.length / 10 }; B.head.v = vao([{ b: B.head.b, l: 0, n: 3, s: 10, o: 0 }, { b: B.head.b, l: 1, n: 3, s: 10, o: 3 }, { b: B.head.b, l: 2, n: 4, s: 10, o: 6 }]);
    /* 비프로스트 */
    BR = null; var bl = bridgeLine(), bv = [], wd = D.bifrost.width / 2; bl.forEach(function (p, i) { [-1, 1].forEach(function (s) { bv.push(p[0], p[1], p[2], i / 96, s * wd, s * wd * .12, 0); }); }); b = buf(new Float32Array(bv)); B.bif = { v: vao([{ b: b, l: 0, n: 4, s: 7, o: 0 }, { b: b, l: 1, n: 3, s: 7, o: 4 }]), n: bv.length / 7 };
    /* 눈 · 불씨 · 빛 · 대장간 불티 */
    var half = O.coarse ? .5 : 1, L = D.lands, fg = D.forges || [];
    var DS = [['snow', 2600, inRing(L.niflheim.at, [3.3, 2.1]), [0, .034, .017, .80]], ['ember', 1700, function (R) { var e = EM[(R() * EM.length) | 0]; return e && [e[0] + (R() - .5) * .05, e[1] + (R() - .5) * .05]; }, [1, .060, .020, 1]], ['mote', 620, function (R) { var k = R(); return k < .62 ? inRing(L.alfheim.at, [1.6, 1.25])(R) : inRing(D.places.yggdrasil.at, [1.0, .8])(R); }, [2, .05, .020, .85]], ['spark', 130, function (R) { var c = fg[(R() * fg.length) | 0]; return c && [c[0] + (R() - .5) * .12, c[1] + .12 + (R() - .5) * .06]; }, [3, .10, .013, .9]], ['snow2', 700, inRing(L.jotunheim.at, [1.6, 2.1]), [0, .030, .014, .55]]];
    B.dust = DS.map(function (q, i) { var d = dustOf(Math.round(q[1] * half), q[2], 77 + i * 13), bb = buf(d); return { v: vao([{ b: bb, l: 0, n: 3, s: 7, o: 0 }, { b: bb, l: 1, n: 4, s: 7, o: 3 }]), n: d.length / 7, k: q[3], name: q[0] }; });
    /* 안개 */
    var mv = [], Rm = rnd(66); function fog(n, c, r, z, zr, size, col, sp) { for (var i = 0; i < n * (O.coarse ? .6 : 1); i++) { var p = inRing(c, r)(Rm); mv.push([p[0], p[1], Math.max(0, hz(p[0], p[1])) + z + zr * Rm(), size * (.7 + .6 * Rm()), col[0], col[1], col[2], sp * (.7 + .6 * Rm())]); } }
    fog(46, L.niflheim.at, [3.0, 1.9], .06, .22, .62, [.30, .39, .47], 1); fog(38, L.hel.at, [2.0, 1.2], .02, .12, .56, [.115, .185, .190], .8); fog(16, [8, 5.2], [4.4, 2.7], .03, .05, .60, [.15, .19, .25], 1.1); fog(16, L.muspelheim.at, [2.9, .9], .30, .45, .52, [.085, .045, .040], 1.3); fog(8, L.svartalfheim.at, [1.6, .7], .1, .2, .42, [.10, .085, .12], .9);
    for (i = 0; i < 46; i++) { var t = i / 46 * TAU, k2 = .96 + .16 * Rm(); mv.push([8.05 + Math.cos(t) * 1.75 * k2, 1.52 + Math.sin(t) * 1.02 * k2, .03 + .22 * Rm(), .44 * (.8 + .5 * Rm()), .44, .43, .45, .55]); }   /* 아스가르드를 받치는 구름 바다 */
    mv.sort(function (a, b) { return a[1] - b[1]; }); b = buf(new Float32Array([].concat.apply([], mv))); B.mist = { v: vao([{ b: b, l: 0, n: 4, s: 8, o: 0, i: 1 }, { b: b, l: 1, n: 4, s: 8, o: 4, i: 1 }]), n: mv.length };
    B.tip = { v: vao([{ b: buf(new Float32Array([15, 0, -8, 9.5, -3.5, 0, 15, 0, -3.5, 0, -8, -9.5])), l: 0, n: 2, s: 2, o: 0 }]), n: 6 };
    B.quad = { v: vao([{ b: buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])), l: 0, n: 2, s: 2, o: 0 }]), n: 4 };
    A.routes.forEach(upRoute); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 1);
  }

  /* 뱀의 머리: 벌린 입 안에 꼬리 끝이 들어온다 */
  function theta() { return D.serpent.start + A.T * .0042; }
  function wormAt(s) { var t = theta() - s * 6.222, S = D.serpent, am = ss(0, .035, s) * (1 - ss(.965, 1, s)), wg = .085 * Math.sin(s * 92 - A.T * .34) * am; return [S.at[0] + (S.r[0] + wg) * Math.cos(t), S.at[1] + (S.r[1] + wg) * Math.sin(t), mix(.085, -.020 + (.118 + .05 * A.stir) * Math.sin(s * 61 - A.ph) + .040 * Math.sin(s * 23 + A.T * .21), am)]; }
  A.serpentHead = function () { return wormAt(.004); };
  A.serpentLine = function (n) { var o = []; for (var i = 0; i <= n; i++) o.push(wormAt(i / n)); return o; };
  function headMesh() {
    var m = new Mesh(), f = seat(0, 0, 0, 0, 1), g = hex('#4f8270'), g2 = hex('#1f3f3d'), be = hex('#9fb389'), red = hex('#5e2424'), N = 18, K = 7, i, j;
    /* [앞뒤, 반폭, 윗높이] : 통통한 뺨에서 좁은 주둥이로 */
    var U = [[-.10, .060, .060], [-.03, .074, .070], [.04, .086, .074], [.10, .070, .058], [.16, .046, .042], [.205, .034, .034], [.235, .012, .014]];
    function pr(t) { var x = t * (U.length - 1), k = Math.min(U.length - 2, x | 0), u = x - k, a = U[Math.max(0, k - 1)], b = U[k], c = U[k + 1], d = U[Math.min(U.length - 1, k + 2)]; return [0, 1, 2].map(function (q) { return .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u); }); }
    function gape(t) { return .030 * ss(.30, 1, t); }
    function up(t, j) { var p = pr(t), a = j / K * Math.PI; return f(p[0], Math.cos(a) * p[1], Math.sin(a) * p[2] + gape(t)); }
    function dn(t, j) { var p = pr(t * .96), a = j / K * Math.PI; return f(p[0], Math.cos(a) * p[1] * .90, -Math.sin(a) * p[2] * .55 - gape(t)); }
    for (i = 0; i < N; i++) { var a = i / N, b = (i + 1) / N; for (j = 0; j < K; j++) { var q = Math.sin((j + .5) / K * Math.PI), v = .85 + .28 * ((i * 5 + j * 3) % 4) / 4, c = [0, 1, 2].map(function (n) { return mix(g2[n], g[n], q * q) * v; }); m.quad(up(a, j), up(b, j), up(b, j + 1), up(a, j + 1), c); m.quad(dn(b, j), dn(a, j), dn(a, j + 1), dn(b, j + 1), be.map(function (n) { return n * (.55 + .3 * v); })); }
      m.quad(up(b, 0), up(a, 0), up(a, K), up(b, K), red); m.quad(dn(a, 0), dn(b, 0), dn(b, K), dn(a, K), red); }
    [-1, 1].forEach(function (s) { var e = pr(.50); drum(m, seat(e[0], s * e[1] * .74, e[2] * .72 + gape(.5), 0, 1), .014, .005, -.006, .012, 9, [.95, .62, .16], .75); drum(m, seat(e[0] + .002, s * e[1] * .78, e[2] * .74 + gape(.5), 0, 1), .004, .003, .008, .0135, 6, [.01, .01, .01]);
      for (i = 0; i < 4; i++) { var h = [.0 - i * .032, (.062 - .004 * i), .052 - .004 * i], l = .085 - i * .010, A = f(h[0] + .016, s * h[1], h[2]), B2 = f(h[0] - .014, s * (h[1] + .006), h[2] - .012), C = f(h[0] - .010, s * (h[1] - .018), h[2] + .008), T = f(h[0] - l, s * (h[1] + .030), h[2] + .026 - i * .008); m.tri(A, B2, T, be); m.tri(B2, A, T, be); m.tri(B2, C, T, be); m.tri(C, B2, T, be); m.tri(C, A, T, be); m.tri(A, C, T, be); }
      [.80, .88].forEach(function (t) { var z = pr(t), y = s * z[1] * .8, x = z[0]; [[1, gape(t)], [-1, -gape(t)]].forEach(function (d) { var A = f(x - .006, y, d[1]), B = f(x + .006, y, d[1]), C = f(x, y - s * .007, d[1]), T = f(x + .002, y * .96, d[1] - d[0] * .022); [[A, B], [B, C], [C, A]].forEach(function (e) { m.tri(e[0], e[1], T, [.80, .78, .68]); m.tri(e[1], e[0], T, [.80, .78, .68]); }); }); }); });
    return new Float32Array(m.v);
  }

  function bindT(u, t) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }
  function draw() {
    if (!gl || !A.ready || gl.isContextLost()) return;
    look(); var sl = .30 * Math.sin(A.T * .008); SUN = norm([-.58 + sl * .4, -.46 - sl * .3, .67]);
    gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); bindT(0, TX.nz); bindT(1, TX.rel); bindT(2, TX.gnd); bindT(3, TX.msk); gl.activeTexture(gl.TEXTURE0);
    var S = D.serpent, near = ss(15, 5, cam.d), cld = ss(5, 13, cam.d) * A.cloud, ring = [S.at[0], S.at[1], S.r[0], S.r[1]], calls = 0;
    use('land'); set('uRel', 1); set('uGnd', 2); set('uMsk', 3); set('uDet', .25 + .75 * near); set('uHi', near); set('uFire', A.fire * (.94 + .06 * Math.sin(A.T * .43))); set('uCld', .35 + .65 * cld); set('uRing', ring);
    gl.bindVertexArray(B.land.v); gl.drawElements(gl.TRIANGLES, B.land.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(B.sea.v); gl.drawArrays(gl.TRIANGLES, 0, B.sea.n); calls += 2;
    use('worm'); set('uRing', ring); set('uTh', theta()); set('uStir', A.stir); set('uPh', A.ph); gl.bindVertexArray(B.worm.v); gl.drawElements(gl.TRIANGLES, B.worm.n, gl.UNSIGNED_INT, 0);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.depthFunc(gl.GREATER); set('uSub', 1); gl.drawElements(gl.TRIANGLES, B.worm.n, gl.UNSIGNED_INT, 0); set('uSub', 0); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);   /* 물에 잠긴 몸은 물빛 아래로 비친다 */
    use('prop'); set('uAt', 0, 0, 0, 0); set('uSz', 1); gl.bindVertexArray(B.prop.v); gl.drawArrays(gl.TRIANGLES, 0, B.prop.n);
    var h0 = wormAt(.012), h1 = wormAt(0); set('uAt', h1[0], h1[1], h1[2] + .012 * Math.sin(A.T * .31), Math.atan2(h1[1] - h0[1], h1[0] - h0[0])); set('uSz', 1.75); gl.bindVertexArray(B.head.v); gl.drawArrays(gl.TRIANGLES, 0, B.head.n);
    use('tree'); [B.tree0, B.tree1].forEach(function (t) { gl.bindVertexArray(t.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, t.n, t.m); });
    use('leaf'); set('uWake', A.wake); gl.bindVertexArray(B.leaf.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.leaf.n); calls += 6;
    gl.enable(gl.BLEND); gl.depthMask(false);
    use('halo'); gl.bindVertexArray(B.quad.v); var yg = D.places.yggdrasil.at, as = D.places.asgard.at;
    [[[yg[0], yg[1], .95], 1.25, [.060, .066, .026], 1 + A.wake * 2.4], [[as[0], as[1], .78], 1.15, [.135, .088, .030], 1]].concat(D.volcanoes.map(function (v, i) { return [[v[0], v[1], v[3] * .85], v[2] * .95, [.34, .075, .016], A.fire * (.85 + .15 * Math.sin(A.T * .6 + i * 2))]; })).forEach(function (q) { set('uP', q[0]); set('uZ', q[1]); set('uC', q[2].map(function (v) { return v * q[3]; })); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); calls++; });
    use('mist'); set('uMi', .74 * mix(.62, 1, ss(3, 9, cam.d))); gl.bindVertexArray(B.mist.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.mist.n);
    use('bif'); set('uBr', A.br); gl.bindVertexArray(B.bif.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, B.bif.n);
    use('dust'); set('uDpr', dpr); B.dust.forEach(function (q) { var k = q.k.slice(); if (k[0] === 1) k[3] *= Math.min(1.4, A.fire); set('uK', k); gl.bindVertexArray(q.v); gl.drawArrays(gl.POINTS, 0, q.n); calls++; });
    if (cld > .01) { use('cloud'); set('uCld', cld); gl.bindVertexArray(B.cloud.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    /* 경로: 지형에 묻히지 않게 깊이 비교 없이 */
    gl.disable(gl.DEPTH_TEST); [1, 0].forEach(function (un) { A.routes.forEach(function (r) { if (r.k <= .002 || r.a <= .01) return; var sz = clamp(Math.min(W, H) / 800, .72, 1.1);
      use('lane'); set('uW', un ? 2.3 * sz : 1.6 * sz); set('uK', r.k); set('uLen', r.len); set('uUnder', un); set('uA', r.a); gl.bindVertexArray(r.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.n);
      var P = pathAt(r, r.k), px = A.project(P[0], P[1], P[2]), back = Math.max(.0015, 14 / Math.max(60, r.len * cv.height / dpr / (2 * FOV * px[2]))), Q = pathAt(r, Math.max(0, r.k - back)); use('tip'); set('uP', P); set('uQ', Q); set('uW', (un ? 1.28 : 1) * .95 * sz); set('uUnder', un); set('uA', r.a * ss(.01, .05, r.k)); gl.bindVertexArray(B.tip.v); gl.drawArrays(gl.TRIANGLES, 0, 6); calls += 2; }); });
    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null); A.frames++; A.calls = calls + 3; A.tris = B.land.n / 3 + B.worm.n / 3 + B.prop.n / 3 + B.tree0.n / 3 * B.tree0.m + B.tree1.n / 3 * B.tree1.m + B.leaf.n * 2 + B.mist.n * 2 | 0;
  }
  A.render = draw;
  A.resize = function (w1, h1, r) { W = Math.max(1, w1); H = Math.max(1, h1); dpr = r || dpr; var a = Math.round(W * dpr), b = Math.round(H * dpr); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } look(); };
  A.tick = function (dt) { A.T += dt; A.ph += dt * (.42 + .5 * A.stir); spring(Math.min(dt, .1)); };
  A.gl = function () { return gl; };
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); A.ready = false; A.lost++; });
  cv.addEventListener('webglcontextrestored', function () { if (dead) return; init(); A.ready = true; draw(); });
  function load(n) { return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(n)); }; i.src = O.base + n + '?v=' + D.v; }); }
  function bin(n) { return fetch(O.base + n + '?v=' + D.v).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint16Array(b); }); }
  A.load = function () {
    return Promise.all([load('relief-2k.webp'), load('ground.webp'), load('mask.webp'), bin('height.bin'), bin('trees.bin')]).then(function (q) { IMG.relief = q[0]; IMG.ground = q[1]; IMG.mask = q[2]; HGT = q[3]; TREES = q[4]; look(); init(); A.ready = true; return A; });
  };
  /* 큰 화면에서만 첫 장면 뒤에 더 촘촘한 음영을 받는다 */
  A.sharpen = function () { if (O.coarse || IMG.relief4 || !gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return Promise.resolve(false); return load('relief-4k.webp').then(function (i) { IMG.relief4 = i; if (!A.ready) return false; var t = tex(i, 8); gl.deleteTexture(TX.rel); TX.rel = t; return true; }); };
  return A;
}
w.NORSE_MAP = { create: create, version: '1.0' };
})(window);
