/* 실크로드 3D · 지상 무대 셰이더 한 벌 (2026-12-31 · 2027-01-02 밤과 등불, 발밑 그늘, 디딘 발)
   specials/storm-sea/shaders.js 와 같은 방식: GLSL ES 3.0 의 좁은 부분으로 한 번만 쓰고, WebGL2 는 그대로, WebGPU 는 toWGSL() 이 옮겨 같은 장면을 그린다.
   지켜야 할 것: 변수는 한 줄에 하나씩 선언, if·for 는 반드시 { }, 삼항 연산자와 스위즐 대입(a.xy=…) 금지, 매개변수에 다시 대입 금지,
                smoothstep 은 작은 값부터, 음수의 pow 금지 */
(function (w) {
'use strict';
var NH = 24;                       /* 대상 행렬 자리 수(낙타 + 고삐꾼) */
var NL = 10;                       /* 등불 자리 수 */
var UBO = [
  ['vp', 'mat4'], ['smat', 'mat4'],
  ['cam', 'vec4'],                 /* 카메라 자리, 시간 */
  ['cx', 'vec4'], ['cy', 'vec4'], ['cz', 'vec4'],   /* 오른쪽(w=가로 화각), 위(w=세로 화각), 앞 */
  ['res', 'vec4'],                 /* 화면 폭·높이, 픽셀 한 칸의 각도, 그림자 지도 한 칸 */
  ['sun', 'vec4'], ['scol', 'vec4'],                /* 해 방향·세기, 해 빛깔·빛내림 세기 */
  ['amb', 'vec4'], ['hz', 'vec4'], ['zn', 'vec4'],  /* 하늘 환경빛, 지평선 빛깔·안개 짙기, 하늘 꼭대기 빛깔·구름 */
  ['gnd', 'vec4'],                 /* 땅 빛깔(반사광), 안개가 얇아지는 높이 */
  ['par', 'vec4'],                 /* 짓는 정도, 모래바람, 바람 방향 xz */
  ['wat', 'vec4'],                 /* 물 높이, 종류(1 오아시스 2 바다 3 연못), 반사 그림을 그리는 중, 반사 그림 있음 */
  ['wc', 'vec4'],                  /* 물 빛깔, 물결 세기 */
  ['trk', 'vec4'],                 /* 발자국: 길 종류, 맨 앞 자리, 줄 길이, 낙타 수 */
  ['sp', 'vec4'],                  /* 해의 화면 자리 xy, 보이는 정도, 화면 섞기 */
  ['nt', 'vec4'],                  /* 밤의 정도, 등불 수, 등불 빛이 옅어지는 빠르기, 행렬 자리 수 */
  ['lp', 'vec4', NL],              /* 등불 자리 xyz · 세기 */
  ['ha', 'vec4', NH], ['hb', 'vec4', NH]            /* 자리 xyz·방위 / 걸음 위상·크기·종류(0 짐 1 기수 2 사람)·앞뒤 기울기 */
];
var COMMON = `
const float PI=3.14159265;
float sat(float x){ return clamp(x,0.0,1.0); }
vec3 v3(float x){ return vec3(x,x,x); }
float hash1(vec2 p){ vec3 q=fract(vec3(p.x,p.y,p.x)*0.1031); vec3 r=q+v3(dot(q,q.yzx+v3(33.33))); return fract((r.x+r.y)*r.z); }
vec4 enc(vec3 c){ return vec4(sqrt(clamp(c,v3(0.0),v3(8.0))*0.125),1.0); }
vec3 dec(vec3 c){ return c*c*8.0; }
/* 디딘 발의 자리(1 앞 ~ -1 뒤). 걸음의 60%는 땅을 딛고 몸이 나아간 만큼 똑같이 뒤로 간다. 그래야 발이 모래 위에서 미끄러지지 않는다 */
float stp(float f){
  if(f<0.6){ return 1.0-f/0.3; }
  float k=(f-0.6)*2.5;
  return -1.0+2.0*k*k*(3.0-2.0*k);
}
/* 등불: 가까운 곳만 물들인다 */
vec3 lamps(vec3 p,vec3 n){
  float k=0.0;
  for(int j=0;j<${NL};j++){
    if(float(j)>=u.nt.y){ break; }
    vec3 d=u.lp[j].xyz-p;
    float r=dot(d,d)+0.02;
    float w=0.30+0.70*max(dot(n,d)*inversesqrt(r),0.0);
    float q=r*u.nt.z;
    k=k+u.lp[j].w*w/(1.0+q+q*q*0.35);
  }
  return vec3(1.0,0.47,0.150)*k;
}
float dither(vec2 q){ return (hash1(q*vec2(1931.7,1117.3)+vec2(fract(u.cam.w)*17.0,3.0))-0.5); }
vec3 skyBase(vec3 d){
  float y=max(d.y,0.0);
  float s=max(dot(d,u.sun.xyz),0.0);
  float az=dot(normalize(d.xz+vec2(0.0001,0.0001)),normalize(u.sun.xz))*0.5+0.5;
  vec3 h=mix(u.hz.rgb*vec3(0.66,0.74,0.94),u.hz.rgb*vec3(1.14,1.0,0.80),az*az);
  vec3 md=mix(u.zn.rgb*2.1,u.hz.rgb,0.30+0.35*az*az);
  vec3 c=mix(h,md,smoothstep(0.0,0.17,y));
  c=mix(c,u.zn.rgb,1.0-exp(-max(y-0.05,0.0)*3.4));
  c=c+u.scol.rgb*(0.42*pow(s,7.0)*exp(-y*2.4)+0.85*pow(s,48.0)+1.5*pow(s,420.0));
  return c;
}
float cirrus(vec3 d){
  float t=1.0/(max(d.y,0.0)+0.11);
  vec2 q=d.xz*t;
  vec2 w=vec2(u.cam.w*0.0011,u.cam.w*0.0005);
  float a=N4(vec2(q.x*0.050+q.y*0.021,q.y*0.115)+w).b;
  float b=N4(vec2(q.x*0.17-q.y*0.05,q.y*0.41)+w*2.3+vec2(0.3,0.1)).b;
  float e=N4(vec2(q.x*0.021,q.y*0.034)+vec2(0.7,0.2)+w).b;
  return smoothstep(0.44,0.92,a*0.62+b*0.38+(e-0.5)*0.75)*smoothstep(0.015,0.20,d.y);
}
vec3 skyFull(vec3 d){
  vec3 c=skyBase(d);
  float k=cirrus(d)*u.zn.w;
  float s=max(dot(d,u.sun.xyz),0.0);
  vec3 cc=mix(u.hz.rgb*1.05,u.scol.rgb*1.35,0.22+0.78*pow(s,3.0));
  return mix(c,cc,k*0.80);
}
vec3 fogCol(vec3 v){
  float s=max(dot(v,u.sun.xyz),0.0);
  vec3 d=normalize(vec3(v.x,max(v.y,0.0)*0.35+0.015,v.z));
  return skyBase(d)*0.92+u.scol.rgb*0.10*pow(s,5.0);
}
vec3 fogged(vec3 c,vec3 p){
  vec3 v=p-u.cam.xyz;
  float D=length(v);
  v=v/D;
  float hy=max((p.y+u.cam.y)*0.5,0.0);
  float f=1.0-exp(-D*u.hz.w*exp(-hy*u.gnd.w)*(1.0+0.9*u.par.y));
  return mix(c,fogCol(v),sat(f));
}
float shadow(vec3 p,vec3 n){
  vec4 q=u.smat*vec4(p+n*0.10,1.0);
  vec2 s=q.xy*0.5+vec2(0.5,0.5);
  float e=max(abs(q.x),abs(q.y));
  if(e>0.985){ return 1.0; }
  float z=SZ(q.z)-0.0011;
  float x=u.res.w*1.25;
  float r=SH4(s+vec2(-0.94,-0.40)*x,z)+SH4(s+vec2(0.40,-0.94)*x,z)+SH4(s+vec2(0.94,0.40)*x,z)+SH4(s+vec2(-0.40,0.94)*x,z)+SH4(s,z);
  r=r+SH4(s+vec2(-1.7,1.5)*x,z)+SH4(s+vec2(1.6,1.8)*x,z)+SH4(s+vec2(1.8,-1.6)*x,z)+SH4(s+vec2(-1.6,-1.8)*x,z);
  return mix(r/9.0,1.0,smoothstep(0.86,0.985,e));
}
vec3 ambient(vec3 n){
  float t=n.y*0.5+0.5;
  float a=dot(normalize(n.xz+vec2(0.0001,0.0001)),normalize(u.sun.xz))*0.5+0.5;
  return mix(u.gnd.rgb,u.amb.rgb,t)+u.hz.rgb*0.40*max(dot(n,normalize(vec3(u.sun.x,0.10,u.sun.z)))+0.10,0.0)+v3(0.0*a);
}
float ggx(float nh,float rg){ float a=rg*rg; float a2=a*a; float k=nh*nh*(a2-1.0)+1.0; return a2/(PI*k*k+0.00001); }
/* 비치는 햇빛 · 환경빛 · 반사. al 알베도, r 거칠기, m 금속, sh 그림자, ao 그늘 */
vec3 pbr(vec3 al,vec3 N,vec3 V,float r,float m,float sh,float ao){
  vec3 L=u.sun.xyz;
  vec3 H=normalize(L-V);
  float nl=sat(dot(N,L));
  float nv=max(dot(N,-V),0.04);
  float nh=sat(dot(N,H));
  float vh=sat(dot(-V,H));
  vec3 F0=mix(v3(0.04),al,m);
  vec3 F=F0+(v3(1.0)-F0)*pow(1.0-vh,5.0);
  float k=(r+1.0)*(r+1.0)*0.125;
  float g=1.0/((nl*(1.0-k)+k)*(nv*(1.0-k)+k)*4.0+0.02);
  vec3 sp=F*min(ggx(nh,max(r,0.09))*g,24.0);
  vec3 di=al*(1.0-m)/PI;
  vec3 c=(di+sp)*u.scol.rgb*u.sun.w*nl*sh;
  c=c+al*(1.0-m)*ambient(N)*ao;
  vec3 R=reflect(V,N);
  vec3 er=skyBase(normalize(vec3(R.x,abs(R.y)+r*0.35,R.z)));
  er=mix(er,u.gnd.rgb,sat(-R.y*1.6+0.05)*0.8);
  vec3 Fr=F0+(max(v3(1.0-r),F0)-F0)*pow(1.0-nv,5.0);
  return c+er*Fr*(1.0-r*0.72)*ao*mix(0.65,1.0,sh);
}
vec3 bump(vec3 N,vec3 p,vec2 uv,vec3 t,float k){
  vec3 a=dFdx(p);
  vec3 b=dFdy(p);
  vec2 c=dFdx(uv);
  vec2 d=dFdy(uv);
  vec3 q=cross(b,N);
  vec3 r=cross(N,a);
  vec3 T=q*c.x+r*d.x;
  vec3 B=q*c.y+r*d.y;
  float m=max(max(dot(T,T),dot(B,B)),0.0000000001);
  float s=inversesqrt(m);
  vec2 h=(t.xy*2.0-vec2(1.0,1.0))*k;
  return normalize(N+(T*h.x+B*h.y)*s);
}
`;
var FULL = `void vs(){ float x=float((vid/2)*4)-1.0; float y=float((vid-(vid/2)*2)*4)-1.0; o.uv=vec2(x,y)*0.5+vec2(0.5,0.5); o.pos=vec4(x,y,0.99999,1.0); }`;

/* ── 1. 하늘 ── */
var BACK = { vary: [['uv', 'vec2']], vs: FULL, fs: `
vec3 stars(vec3 d){
  vec2 q=d.xz/(1.0+max(d.y,0.0))*96.0;
  vec3 c=v3(0.0);
  for(int j=0;j<2;j++){
    float fj=float(j);
    vec2 g=q*(1.0+fj*0.9)+vec2(fj*17.0,fj*5.0);
    vec2 id=floor(g);
    float h=hash1(id+vec2(3.0,7.0));
    vec2 f=fract(g)-vec2(0.5,0.5)-(vec2(hash1(id+vec2(1.0,9.0)),hash1(id+vec2(5.0,2.0)))-vec2(0.5,0.5))*0.6;
    float b=step(0.87,h)*exp(-dot(f,f)*190.0)*(0.16+3.2*pow(fract(h*37.0),3.0));
    b=b*(0.72+0.28*sin(u.cam.w*(1.3+h*2.0)+h*40.0));
    c=c+mix(vec3(0.75,0.85,1.15),vec3(1.15,0.95,0.75),fract(h*13.0))*b;
  }
  float mw=N4(d.xz*0.35+vec2(0.2,0.6)).b;
  float band=exp(-pow(abs(dot(d,normalize(vec3(0.62,0.46,0.30)))),2.0)*16.0);
  return (c*0.85+vec3(0.030,0.036,0.060)*band*smoothstep(0.35,0.75,mw))*smoothstep(0.01,0.20,d.y);
}
void fs(){
  vec2 q=i.uv*2.0-vec2(1.0,1.0);
  vec3 d=normalize(u.cz.xyz+u.cx.xyz*q.x*u.cx.w+u.cy.xyz*q.y*u.cy.w);
  vec3 c=skyFull(d);
  float s=dot(d,u.sun.xyz);
  c=c+u.scol.rgb*7.0*smoothstep(0.99985,0.99994,s)*smoothstep(-0.004,0.010,d.y);
  if(u.nt.x>0.35){ c=c+stars(d)*smoothstep(0.35,0.95,u.nt.x); }
  vec4 e=enc(c);
  o.col=vec4(e.rgb+v3(dither(i.uv)/512.0),1.0);
}` };

/* ── 2. 땅: 모래·흙·설산 ── t = 자리·햇빛이 드는 정도 / 법선·종류(0 모래 1 흙 2 산 3 풀) */
var LAND = { attr: [['p', 'vec4'], ['n', 'vec4']], vary: [['w', 'vec3'], ['n', 'vec3'], ['k', 'vec2']],
  vs: `void vs(){ o.w=a.p.xyz; o.n=a.n.xyz; o.k=vec2(a.n.w,a.p.w); o.pos=u.vp*vec4(a.p.xyz,1.0); }`,
  fs: `
/* 낙타 발자국: 줄이 지나온 길에 좌우 두 줄로 찍힌다 */
vec4 track(vec3 w){
  if(u.trk.x<0.5){ return vec4(0.0,0.0,0.0,0.0); }
  float s=w.x;
  float l=w.z+0.35;
  if(u.trk.x<1.5){ l=w.z-(-6.0+11.0*sin(w.x*0.021+0.6)+4.2*sin(w.x*0.047+2.0))-1.1; }
  if(u.trk.x>1.5&&u.trk.x<2.5){ s=w.z; l=w.x-3.4; }
  if(u.trk.x>2.5){ l=w.z-41.5-1.6*sin(w.x*0.05); }
  float ah=s-u.trk.y;
  float on=smoothstep(-0.4,1.2,ah)*(1.0-smoothstep(46.0,95.0,ah));
  if(on<0.01||abs(l)>1.4){ return vec4(0.0,0.0,0.0,0.0); }
  vec2 g=vec2(0.0,0.0);
  float dp=0.0;
  for(int j=0;j<3;j++){
    float fj=float(j);
    float sd=1.0;
    if(l<0.0){ sd=-1.0; }
    float q=s/0.86+sd*0.25+fj*0.37;
    float id=floor(q);
    float jx=(hash1(vec2(id,fj+3.0))-0.5)*0.30;
    float jy=(hash1(vec2(id,fj+9.0))-0.5)*0.34;
    vec2 e=vec2((fract(q)-0.5+jx)*0.86/0.155,(abs(l)-0.24-fj*0.10+jy*0.5)/0.12);
    float r=dot(e,e);
    float m=exp(-r*1.25);
    g=g+vec2(e.x,e.y*sd)*m;
    dp=dp+m;
  }
  float wear=exp(-l*l*3.2)*0.5;
  return vec4(g*on,min(dp,1.0)*on,wear*on);
}
/* 낙타와 사람 발밑의 그늘: 배 아래 넓고 옅게, 디딘 발마다 좁고 짙게 */
float contact(vec3 w){
  float o=0.0;
  for(int j=0;j<${NH};j++){
    if(float(j)>=u.nt.w){ break; }
    vec3 d=w-u.ha[j].xyz;
    if(abs(d.x)+abs(d.z)<3.4){
      float s=sin(u.ha[j].w);
      float c=cos(u.ha[j].w);
      float k=max(u.hb[j].y,0.01);
      float lx=(d.x*c-d.z*s)/k;
      float lz=(d.x*s+d.z*c)/k;
      float ph=u.hb[j].x;
      if(u.hb[j].z<1.5){
        o=max(o,0.46*exp(-lx*lx*1.1-lz*lz*5.0));
        for(int m=0;m<4;m++){
          float fm=float(m);
          float hind=step(1.5,fm);
          float sd=fm-hind*2.0;
          float f=fract(ph+sd*0.5+(1.0-hind)*0.07);
          vec2 e=vec2(lx-mix(0.50,-0.65,hind)-0.486*stp(f),lz-0.18+sd*0.36);
          o=max(o,(0.92-0.62*step(0.6,f))*exp(-dot(e,e)*30.0));
        }
      } else { o=max(o,0.72*exp(-lx*lx*6.0-lz*lz*9.0)); }
    }
  }
  return o;
}
void fs(){
  if(u.wat.z>0.5&&i.w.y<u.wat.x-0.02){ discard; }
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec3 N=normalize(i.n);
  float vis=mix(i.k.y,1.0,smoothstep(0.42,0.58,u.nt.x));
  float kd=i.k.x;
  vec2 p=i.w.xz;
  vec2 wd=u.par.zw;
  vec2 pw=vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x)));
  float fp=max(length(dFdx(p)),length(dFdy(p)));
  float slope=1.0-N.y;
  vec3 al=vec3(0.70,0.485,0.285);
  float ro=0.84;
  float am=1.0;
  vec3 em=v3(0.0);
  float sh=1.0;
  if(D<420.0){ sh=shadow(i.w,N); }
  if(kd<2.3){
    float sandy=1.0-smoothstep(0.25,0.85,kd);
    float grass=smoothstep(1.1,1.5,kd);
    vec4 m1=N4(p*0.0061);
    vec4 m2=N4(p*0.037);
    /* 잔물결: 2048px 노멀 두 겹(가까이 5.2m, 멀리 31m) */
    vec4 r1=SA4(pw*vec2(0.1923,0.1923)+(m2.xy-vec2(0.5,0.5))*0.05);
    vec4 r2=SA4(pw.yx*vec2(0.0322,0.0322)+vec2(0.31,0.17));
    vec4 r3=SA4(pw*0.71+vec2(0.13,0.57));
    float f1=1.0-smoothstep(0.02,0.16,fp);
    float f2=1.0-smoothstep(0.10,0.75,fp);
    float f3=1.0-smoothstep(0.004,0.03,fp);
    float slip=smoothstep(0.13,0.24,slope)*sandy;
    float am1=(1.0-slip*0.85)*mix(0.30,1.0,smoothstep(0.30,0.62,m2.b))*mix(0.25,1.0,sandy);
    vec2 h=(r1.xy-vec2(0.5,0.5))*1.30*f1*am1+(r3.xy-vec2(0.5,0.5))*0.35*f3;
    vec2 h2=(r2.yx-vec2(0.5,0.5))*1.05*f2*am1;
    h=h+h2;
    vec2 hw=vec2(wd.x*h.x-wd.y*h.y,wd.y*h.x+wd.x*h.y);
    vec2 hs2=(m2.xy-vec2(0.5,0.5))*0.16;
    hw=hw+hs2;
    vec4 tr=track(i.w);
    float tf=1.0-smoothstep(0.05,0.30,fp);
    hw=hw*(1.0-0.7*tr.z)-tr.xy*0.95*tf*vec2(1.0,1.0);
    N=normalize(N+vec3(hw.x,0.0,hw.y));
    al=mix(vec3(0.735,0.515,0.300),vec3(0.640,0.425,0.240),m1.b);
    al=al*(0.90+0.22*(r1.b-0.5)*f1+0.20*(m2.b-0.5))*(1.0-0.16*tr.z*tf-0.06*tr.w);
    al=mix(al,al*vec3(1.05,1.03,1.0),slip);
    vec3 er=mix(vec3(0.440,0.330,0.222),vec3(0.560,0.440,0.310),m2.b)*(0.85+0.3*m1.b);
    al=mix(er,al,sandy);
    if(grass>0.01){ vec4 g3=N4(p*0.23); al=mix(al,mix(vec3(0.150,0.165,0.070),vec3(0.330,0.300,0.150),sat(m2.b*0.7+g3.b*0.6-0.15))*(0.7+0.6*g3.a),grass*(1.0-smoothstep(0.12,0.35,slope))*smoothstep(0.30,0.52,m1.b+0.25*(g3.b-0.5)+0.10)); }
    /* 젖은 물가 */
    if(u.wat.y>0.5){
      float wet=1.0-smoothstep(0.02,0.62,i.w.y-u.wat.x);
      al=al*mix(1.0,0.46,wet);
      ro=mix(ro,0.34,wet);
      if(u.wat.y<1.5){ float gr=smoothstep(0.12,0.45,i.w.y-u.wat.x)*(1.0-smoothstep(0.7,2.1,i.w.y-u.wat.x+m2.b)); al=mix(al,vec3(0.235,0.270,0.095)*(0.6+0.8*m2.a),gr*smoothstep(0.36,0.60,N4(p*0.11).b)*0.85); }
    }
    ro=clamp(ro+(r1.b-0.5)*0.25*f1,0.25,1.0);
    /* 반짝이는 알갱이 */
    vec4 gl=N4(p*3.7);
    float gk=step(0.835,gl.a)*(1.0-smoothstep(0.006,0.045,fp))*sandy;
    em=u.scol.rgb*u.sun.w*gk*pow(sat(dot(normalize(u.sun.xyz-V),normalize(N+vec3(gl.x-0.5,0.0,gl.y-0.5)*1.4))),30.0)*0.35*vis*sh;
    /* 바람에 흐르는 모래: 땅에 붙어 달리는 옅은 결 */
    float t=u.cam.w;
    float s1=N4(vec2(pw.x*0.013-t*0.075,pw.y*0.085)).b;
    float s2=N4(vec2(pw.x*0.045-t*0.21,pw.y*0.31+s1*0.4)).b;
    float gu=smoothstep(0.42,0.72,N4(vec2(pw.x*0.0031-t*0.019,pw.y*0.0045)).b);
    float st=smoothstep(0.52,0.86,s1*0.55+s2*0.55)*gu*u.par.y*sandy;
    am=1.0;
    if(D<170.0&&u.nt.w>0.5){ float ct=contact(i.w); am=1.0-ct*0.90; sh=sh*(1.0-ct*0.55); }
    al=mix(al,vec3(0.86,0.66,0.43),min(st*0.38,0.6));
    em=em+fogCol(V)*st*0.085*(0.3+0.7*vis);
  } else {
    /* 설산: 바위 결 + 고도와 물매로 쌓인 눈 */
    vec4 a1=CA4(p*0.00062,9);
    vec4 a2=CA4(vec2(p.x*0.0021+p.y*0.0011,i.w.y*0.0029),9);
    vec4 n1=N4(p*0.00031);
    vec4 b1=RA4(p*0.00062,9);
    vec4 b2=RA4(vec2(p.y,p.x)*0.0024,9);
    N=normalize(N+vec3(b1.x-0.5,0.0,b1.y-0.5)*1.7+vec3(b2.x-0.5,0.0,b2.y-0.5)*1.2+vec3(n1.x-0.5,0.0,n1.y-0.5)*0.5);
    slope=1.0-N.y;
    float sn=smoothstep(560.0,1450.0,i.w.y+620.0*(n1.b-0.5)+260.0*(a1.r-0.5))*(1.0-smoothstep(0.30,0.52,slope+0.55*(a2.r-0.62)+0.35*(a1.r-0.62)));
    al=mix(vec3(0.285,0.235,0.200)*(0.45+0.95*a1.r*a2.r*1.5),vec3(0.70,0.73,0.80),sn);
    ro=mix(0.9,0.55,sn);
    vis=vis*mix(0.8,1.0,sn);
  }
  float s=min(sh,vis);
  vec3 c=pbr(al,N,V,ro,0.0,s,am);
  /* 모래알 사이로 비치는 빛 */
  float th=pow(sat(dot(V,u.sun.xyz)),4.0)*pow(1.0-sat(dot(N,-V)),2.0);
  c=c+al*u.scol.rgb*u.sun.w*th*0.16*vis+em;
  if(u.nt.y>0.5){ c=c+al*lamps(i.w,N)*am; }
  o.col=enc(fogged(c,i.w));
}` };

/* ── 3. 물: 오아시스·바다·연못 ── 네 번째 법선 값 = 물 깊이 */
var WATER = { attr: [['p', 'vec4'], ['n', 'vec4']], vary: [['w', 'vec3'], ['c', 'vec4'], ['d', 'float']],
  vs: `void vs(){ o.w=a.p.xyz; o.d=a.n.w; vec4 q=u.vp*vec4(a.p.xyz,1.0); o.c=q; o.pos=q; }`,
  fs: `
void fs(){
  if(i.d<-0.05){ discard; }
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec2 p=i.w.xz;
  float t=u.cam.w;
  float ws=u.wc.w;
  float fp=max(length(dFdx(p)),length(dFdy(p)));
  vec2 wd=u.par.zw;
  vec4 a1=N4(p*0.052+wd*t*0.011);
  vec4 a2=N4(vec2(p.x*0.8-p.y*0.6,p.x*0.6+p.y*0.8)*0.131+wd*t*0.023);
  vec4 a3=N4(vec2(p.x*0.6+p.y*0.8,-p.x*0.8+p.y*0.6)*0.41+wd*t*0.052);
  float k1=1.0-smoothstep(0.8,5.0,fp);
  float k3=1.0-smoothstep(0.08,0.7,fp);
  vec2 sl=(a1.xy-vec2(0.5,0.5))*1.0*k1+(a2.xy-vec2(0.5,0.5))*0.85*k1+(a3.xy-vec2(0.5,0.5))*0.60*k3;
  float gust=0.45+1.1*N4(p*0.0062+wd*t*0.004).b;
  sl=sl*ws*gust;
  if(u.wat.y>1.5&&u.wat.y<2.5){
    for(int j=0;j<4;j++){ float fj=float(j); float an=0.5+fj*0.63; vec2 dr=vec2(cos(an),sin(an)); float kk=0.21+fj*0.17; float g=dot(dr,p)*kk-t*(0.9+0.35*fj); sl=sl+dr*cos(g)*0.045*(1.0-smoothstep(1.0,6.0,fp*kk*6.0)); }
  }
  vec3 N=normalize(vec3(-sl.x,1.0,-sl.y));
  float nv=max(dot(N,-V),0.02);
  float F=0.022+0.978*pow(1.0-nv,5.0);
  /* 오아시스·연못은 바람 없는 잔잔한 물: 둘레 풍경이 더 또렷하게 비친다 */
  if(u.wat.y<1.5||u.wat.y>2.5){ F=mix(F,1.0,0.16+0.10*u.nt.x); }
  vec2 uv=i.c.xy/i.c.w*0.5+vec2(0.5,0.5);
  vec3 R=reflect(V,N);
  R=normalize(vec3(R.x,abs(R.y)+0.012,R.z));
  vec3 rf=skyFull(R);
  if(u.wat.w>0.5){
    vec2 ds=vec2(sl.x*0.8,sl.y)*vec2(0.055,0.16)*(1.0-smoothstep(30.0,400.0,D)*0.6);
    vec2 q=clamp(uv+ds,vec2(0.002,0.002),vec2(0.998,0.998));
    rf=dec(SP4(q).rgb);
  } else { rf=mix(rf,vec3(0.62,0.42,0.24)*(u.amb.rgb*0.9+u.scol.rgb*u.sun.w*0.10),(1.0-smoothstep(0.06,0.26,R.y))*step(u.wat.y,1.5)*0.62); }
  float dp=max(i.d,0.0);
  float vw=dp/max(-V.y,0.12);
  vec3 deep=u.wc.rgb;
  vec3 bed=vec3(0.52,0.42,0.26);
  vec3 ab=exp(-vw*vec3(0.95,0.23,0.34));
  if(u.wat.y>1.5){ ab=exp(-vw*vec3(0.62,0.22,0.17)); }
  float sh=shadow(i.w,vec3(0.0,1.0,0.0));
  float ca=0.0;
  if(k3>0.02){ float c1=N4(p*0.31+vec2(t*0.021,-t*0.013)).a; float c2=N4(p*0.35-vec2(t*0.017,t*0.019)).a; ca=pow(sat(1.0-abs(c1-c2)*5.5),4.0)*exp(-dp*0.8)*k3; }
  vec3 lit=u.scol.rgb*u.sun.w*0.30*max(u.sun.y,0.12)*(0.35+0.65*sh)+u.amb.rgb*0.75;
  vec3 body=mix(deep*lit*1.55,bed*lit*(0.8+1.8*ca),ab);
  vec3 c=mix(body,rf,F*0.96);
  vec3 H=normalize(u.sun.xyz-V);
  float rg=clamp(0.10+0.10*ws+0.09*smoothstep(0.1,3.0,fp),0.05,0.4);
  c=c+u.scol.rgb*u.sun.w*min(ggx(sat(dot(N,H)),rg),60.0)*(0.02+0.98*pow(1.0-sat(dot(-V,H)),5.0))*0.42*sh;
  /* 등불이 물 위에 길게 늘어진다 */
  for(int j=0;j<${NL};j++){
    if(float(j)>=u.nt.y){ break; }
    vec3 L=u.lp[j].xyz-i.w;
    float r2=dot(L,L);
    vec3 Ln=L*inversesqrt(r2+0.01);
    vec3 Q=normalize(vec3(R.x,R.y*0.55+Ln.y*0.45,R.z));
    float g=max(dot(Q,Ln),0.0);
    c=c+vec3(1.0,0.50,0.17)*u.lp[j].w*(pow(g,900.0)*3.2+pow(g,90.0)*0.10)/(1.0+r2*u.nt.z*0.10);
  }
  /* 물가: 얇은 물막과 거품 */
  float ed=1.0-smoothstep(0.0,0.20,dp);
  if(u.wat.y>1.5&&u.wat.y<2.5){ float wv=sin(dp*2.6-t*1.1+a1.b*7.0)*0.5+0.5; float fo=(1.0-smoothstep(0.2,3.2,dp))*smoothstep(0.52,0.80,a2.a*0.55+a3.a*0.35+wv*0.28); c=mix(c,(u.scol.rgb*u.sun.w*0.16+u.amb.rgb*0.5),sat(fo)*0.8); }
  else { c=mix(c,rf*0.5+lit*0.20,ed*0.28*smoothstep(0.4,0.7,a3.b)); }
  o.col=vec4(enc(fogged(c,i.w)).rgb,1.0);
}` };

/* ── 4. 도시 ── */
var CITYV = `
vec3 rise(vec3 p,float b){ float t=u.par.x*1.10; float k=sat((t-b)/0.10); float e=1.0-(1.0-k)*(1.0-k)*(1.0-k); return vec3(p.x,p.y-(1.0-e)*1.6,p.z); }`;
var CITY = { attr: [['p', 'vec4'], ['n', 'vec4'], ['c', 'vec4'], ['t', 'vec2']], vary: [['w', 'vec3'], ['n', 'vec3'], ['c', 'vec4'], ['t', 'vec2'], ['m', 'vec2']],
  vs: CITYV + `void vs(){ vec3 q=rise(a.p.xyz,a.p.w); float m=floor(a.n.w*127.0+0.5); if((m>23.5&&m<24.5)||(m>26.5&&m<27.5)){ q=q+vec3(sin(u.cam.w*1.7+a.p.x*0.6+a.p.y),0.0,cos(u.cam.w*1.3+a.p.z*0.7))*(0.035+0.09*step(26.5,m))*a.t.y; } o.w=q; o.n=a.n.xyz; o.c=a.c; o.t=a.t; o.m=vec2(m,a.p.w); o.pos=u.vp*vec4(q,1.0); }`,
  fs: `
void fs(){
  if(u.wat.z>0.5&&i.w.y<u.wat.x){ discard; }
  float t=u.par.x*1.10;
  float b=i.m.y;
  if(b>t){ discard; }
  float m=floor(i.m.x+0.5);
  if(m>25.5&&m<26.5){ if(t>0.96+0.10*fract(i.w.x*0.37+i.w.y*0.21)){ discard; } }
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec3 G=normalize(i.n);
  if(dot(G,V)>0.0){ G=-G; }
  vec3 N=G;
  vec3 al=i.c.rgb*i.c.rgb;
  float ao=i.c.a;
  float r=0.8;
  float mt=0.0;
  vec3 em=v3(0.0);
  float dt=1.0-smoothstep(140.0,420.0,D);
  int ly=0;
  if(m<9.5){ ly=int(m); }
  if(m>25.5&&m<26.5){ ly=4; }
  if(m>27.5&&m<28.5){ ly=5; }
  vec3 tc=CA4(i.t,ly).rgb;
  vec3 tn=RA4(i.t,ly).rgb;
  vec4 gr=N4(vec2(i.w.x*0.021+i.w.z*0.027,i.w.y*0.033));
  vec4 g2=N4(vec2(i.w.x*0.11+i.w.z*0.13,i.w.y*0.021));
  if(m<9.5||(m>25.5&&m<26.5)){
    al=al*tc*tc*2.25;
    r=tn.b;
    float k=1.0;
    if(m>4.5&&m<5.5){ al=i.c.rgb*tc*tc*1.05; r=0.16+0.22*tn.b; k=0.6; }
    if(m>2.5&&m<3.5){ k=1.35; r=0.58+0.35*tn.b; }
    if(m>5.5&&m<6.5){ mt=0.28; r=0.34+0.35*(tn.b-0.4); }
    N=bump(G,i.w,i.t,tn,k*dt);
    /* 빗물 자국과 때: 위에서 흘러내린 어두운 결, 볕에 바랜 얼룩 */
    al=al*(0.91+0.18*gr.b)*mix(1.0,0.76+0.46*g2.b,0.24*(1.0-abs(G.y)));
  }
  if(m>27.5&&m<28.5){ r=0.15+0.20*tn.b; al=al*(0.90+0.20*gr.b)*(0.72+0.56*tc.g/max(tc.g+tc.r+tc.b,0.05)*1.5)*(0.80+0.40*g2.a); N=bump(G,i.w,i.t*2.0,RA4(i.t*2.0,5).rgb,0.55*dt); r=clamp(r+0.10+0.25*(g2.b-0.5),0.12,0.6); }
  if(m>21.5&&m<22.5){ mt=0.92; r=0.30; al=al*1.1; }
  if(m>23.5&&m<24.5){
    /* 잎 한 장이 아니라 가지 끝의 잎 무더기: 칸마다 돌아앉은 잎 모양만 남긴다 */
    vec2 q=i.t*3.0;
    vec2 id=floor(q);
    float h=hash1(id+floor(i.w.xz*0.7)*1.7);
    vec2 f=fract(q)-vec2(0.5,0.5)+(vec2(h,fract(h*7.3))-vec2(0.5,0.5))*0.25;
    float a=h*6.283;
    vec2 e=vec2(f.x*cos(a)+f.y*sin(a),-f.x*sin(a)+f.y*cos(a));
    if(length(e/vec2(0.50,0.27))>1.0&&D<130.0){ discard; }
    al=al*(0.75+0.55*fract(h*3.7))*(1.0-0.25*smoothstep(0.03,0.0,abs(e.y)));
    r=0.62;
    N=normalize(G+vec3(h-0.5,fract(h*5.1)-0.3,fract(h*9.7)-0.5)*0.9);
  }
  if(m>29.5&&m<30.5){
    /* 쪽빛 바탕에 흐르는 흰 글씨 띠 */
    float n1=N4(vec2(i.t.x*0.052,i.t.y*0.075+0.2)).b;
    float n3=N4(vec2(i.t.x*0.110+0.4,i.t.y*0.050)).b;
    float ln=min(abs(fract(n1*7.0)-0.5),abs(fract(n3*5.0+0.3)-0.5)*1.4);
    float vs1=abs(fract(i.t.x*0.62+0.12*sin(i.t.x*2.1))-0.5);
    float al1=max(1.0-smoothstep(0.10,0.16,ln),(1.0-smoothstep(0.045,0.075,vs1))*step(0.32,i.t.y));
    float bd=smoothstep(0.10,0.15,i.t.y)*smoothstep(0.10,0.15,1.0-i.t.y);
    al=mix(vec3(0.012,0.030,0.140),vec3(0.80,0.78,0.70),al1*bd);
    al=mix(al,vec3(0.62,0.42,0.13),(1.0-smoothstep(0.05,0.07,min(i.t.y,1.0-i.t.y))));
    r=0.24;
  }
  if(m>24.5&&m<25.5){ r=0.10; float gx=min(fract(i.t.x*2.9),1.0-fract(i.t.x*2.9)); float gy=min(fract(i.t.y*2.9),1.0-fract(i.t.y*2.9)); float gd=mix(1.0,smoothstep(0.06,0.13,min(gx,gy)),1.0-smoothstep(50.0,130.0,D)); em=vec3(1.0,0.52,0.18)*max(i.c.r-0.30,0.0)*(1.25+2.0*u.nt.x)*gd; al=al*gd; }
  if(m>28.5&&m<29.5){ r=0.95; float lit=hash1(floor(vec2(i.w.x*0.16,i.w.y*0.13))+vec2(4.0,2.0)); em=vec3(1.0,0.44,0.13)*u.nt.x*smoothstep(0.30,0.75,lit)*(0.24+0.07*sin(u.cam.w*2.3+lit*40.0)*sin(u.cam.w*5.1+lit*9.0)); }
  float s=shadow(i.w,G);
  vec3 c=pbr(al,N,V,r,mt,s,ao)+em;
  if((m>23.5&&m<24.5)||(m>26.5&&m<27.5)){ float bk=pow(sat(dot(V,u.sun.xyz)*0.6+0.4),2.0); c=c+al*vec3(1.25,1.1,0.55)*u.scol.rgb*u.sun.w*bk*mix(0.34,0.12,step(26.5,m))*s*ao; }
  /* 되비친 땅빛 */
  c=c+al*u.gnd.rgb*sat(0.35-G.y*0.35)*exp(-max(i.w.y,0.0)*0.045)*0.55*ao;
  if(u.nt.y>0.5){ c=c+al*lamps(i.w,N)*ao; }
  /* 짓는 경계의 금빛, 완공 광택 */
  float ed=(1.0-smoothstep(0.0,0.045,t-b))*(1.0-smoothstep(0.98,1.08,t));
  c=c+vec3(1.9,1.10,0.36)*ed*1.6;
  float sw=u.sp.w;
  c=c+vec3(1.0,0.80,0.46)*exp(-pow(abs(i.w.y*0.022-sw*2.6+0.45),2.0)*90.0)*step(0.001,sw)*(1.0-sw)*0.55;
  o.col=enc(fogged(c,i.w));
}` };
var CCAST = { attr: CITY.attr, vary: [['m', 'vec2']], vs: CITYV + `void vs(){ vec3 q=rise(a.p.xyz,a.p.w); o.m=vec2(floor(a.n.w*127.0+0.5),a.p.w); o.pos=u.smat*vec4(q,1.0); }`, fs: `void fs(){ float t=u.par.x*1.10; if(i.m.y>t){ discard; } if(i.m.x>25.5&&i.m.x<26.5&&t>1.0){ discard; } }`, nocol: 1 };

/* ── 5. 대상: 낙타 걸음(같은 쪽 앞뒤 다리가 함께 나가는 측대보) ── */
var HERDV = `
vec3 rotz(vec3 p,vec2 c,float a){ float s=sin(a); float k=cos(a); vec2 d=p.xy-c; return vec3(c.x+d.x*k-d.y*s,c.y+d.x*s+d.y*k,p.z); }
vec4 herdPos(vec4 p,vec2 b,int id,float gp){
  vec4 A=u.ha[id];
  vec4 B=u.hb[id];
  float bn=b.x-gp*16.0;
  float ph=B.x;
  vec3 q=p.xyz;
  float on=1.0;
  if(gp>0.5&&gp<1.5&&B.z>0.5){ on=0.0; }
  if(gp>1.5&&gp<2.5&&(B.z<0.5||B.z>1.5)){ on=0.0; }
  if(gp<2.5){
    if(bn>0.5&&bn<4.5){
      float hind=step(2.5,bn);
      float right=step(0.5,fract(bn*0.5+0.25)*1.0);
      if(abs(bn-1.0)<0.1||abs(bn-3.0)<0.1){ right=0.0; } else { right=1.0; }
      float f=fract(ph+right*0.5+(1.0-hind)*0.07);
      float sw=0.0;
      if(f>0.6){ sw=sin(7.85398*(f-0.6)); }
      float kn=-0.92*sw*(1.0-hind*0.42);
      vec2 kp=mix(vec2(0.505,0.57),vec2(-0.805,0.63),hind);
      vec2 hp=mix(vec2(0.49,1.17),vec2(-0.66,1.25),hind);
      float th=asin(clamp(0.486*stp(f)/hp.y,-0.9,0.9));
      q=rotz(q,kp,kn*p.w);
      /* 비스듬히 선 다리는 그만큼 길게 뻗어 발바닥이 땅에 남는다 */
      q=vec3(q.x,hp.y+(q.y-hp.y)*mix(1.0,1.0/cos(th),b.y*(1.0-sw)),q.z);
      q=rotz(q,hp,(th+sw*0.16)*b.y);
    }
    if(bn>4.5&&bn<5.5){ q=rotz(q,vec2(0.88,1.34),(0.050*sin(12.5664*ph+0.6)-0.02)*b.y); q.z=q.z+0.045*sin(6.28318*ph+A.x)*b.y; }
    if(bn>5.5&&bn<6.5){ q.z=q.z+0.10*b.y*sin(6.28318*ph*0.5+A.z); }
    float bob=0.026*sin(12.5664*ph+0.9);
    float ro=0.030*sin(6.28318*ph);
    float up=smoothstep(0.55,1.15,q.y);
    q=vec3(q.x,q.y+(bob+q.z*ro)*up,q.z-(q.y-1.1)*ro*up);
  } else {
    if(bn>6.5&&bn<8.5){ float sd=step(7.5,bn); float wf=fract(ph+sd*0.5); float wt=asin(0.473*stp(wf)); float wl=step(wf,0.6); q=vec3(q.x,0.90+(q.y-0.90)*mix(1.0,mix(0.93,1.0/cos(wt),wl),b.y),q.z); q=rotz(q,vec2(0.0,0.90),wt*b.y); }
    q.x=q.x+p.w*0.05*sin(6.28318*ph*2.0+q.z*5.0);
    q.z=q.z+p.w*0.03*sin(6.28318*ph+q.x*6.0);
    q.y=q.y+0.018*sin(12.5664*ph);
  }
  q=q*B.y*on;
  float sp=sin(B.w);
  float cp=cos(B.w);
  q=vec3(q.x*cp-q.y*sp,q.x*sp+q.y*cp,q.z);
  float s=sin(A.w);
  float c=cos(A.w);
  return vec4(A.x+q.x*c+q.z*s,A.y+q.y,A.z-q.x*s+q.z*c,on);
}
int herdId(int k,float gp){ int j=k; if(gp>2.5){ j=k+int(u.trk.w+0.5); } return min(j,${NH - 1}); }`;
var HERD = { attr: CITY.attr, vary: [['w', 'vec3'], ['n', 'vec3'], ['c', 'vec4'], ['l', 'vec3'], ['m', 'vec4']],
  vs: HERDV + `
void vs(){
  float gp=floor(a.t.x/16.0+0.001);
  int id=herdId(iid,gp);
  vec4 g=herdPos(a.p,a.t,id,gp);
  float yw=u.ha[id].w;
  float s=sin(yw);
  float c=cos(yw);
  o.w=g.xyz; o.n=vec3(a.n.x*c+a.n.z*s,a.n.y,-a.n.x*s+a.n.z*c); o.c=a.c; o.l=a.p.xyz;
  o.m=vec4(floor(a.n.w*127.0+0.5),gp,hash1(vec2(float(id)*3.7,1.3)),hash1(vec2(float(id)*7.1,8.9)));
  o.pos=u.vp*vec4(g.xyz,1.0);
  if(g.w<0.5){ o.pos=vec4(0.0,0.0,-2.0,1.0); }
}`,
  fs: `
vec3 dye(float h){ if(h<0.2){ return vec3(0.50,0.055,0.050); } if(h<0.4){ return vec3(0.060,0.105,0.270); } if(h<0.6){ return vec3(0.60,0.36,0.085); } if(h<0.8){ return vec3(0.075,0.215,0.195); } return vec3(0.42,0.115,0.150); }
void fs(){
  if(u.wat.z>0.5&&i.w.y<u.wat.x){ discard; }
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec3 G=normalize(i.n);
  if(dot(G,V)>0.0){ G=-G; }
  vec3 N=G;
  float m=floor(i.m.x+0.5);
  vec3 al=i.c.rgb*i.c.rgb;
  float ao=i.c.a;
  float r=0.85;
  float mt=0.0;
  float fz=0.0;
  float dt=1.0-smoothstep(18.0,75.0,D);
  vec2 uv=vec2(i.l.x,i.l.y);
  if(abs(G.y)>0.75){ uv=vec2(i.l.x,i.l.z); }
  if(m>7.5&&m<8.5){
    vec3 a1=CA4(uv*vec2(1.7,1.2)+vec2(i.m.z,0.0),8).rgb;
    vec3 n1=RA4(uv*vec2(1.7,1.2)+vec2(i.m.z,0.0),8).rgb;
    al=al*mix(vec3(0.74,0.66,0.58),vec3(1.12,1.08,1.02),i.m.z)*(0.45+0.85*a1.r);
    N=normalize(G+(vec3(n1.x,n1.y,n1.x)-v3(0.5))*0.85*dt);
    r=0.90;
    fz=1.0;
  }
  if(m>6.5&&m<7.5){
    vec3 a2=CA4(uv*1.9,7).rgb;
    vec3 n2=RA4(uv*1.9,7).rgb;
    float gold=smoothstep(0.62,0.82,a2.r);
    if(i.m.y<0.5&&i.l.x<0.72){
      vec3 k=al;
      if(al.r>0.10&&al.g<0.02){ k=dye(fract(i.m.w+0.13)); }
      al=mix(k*(0.55+0.7*a2.r),vec3(0.62,0.40,0.12),gold*0.55*dt);
    } else { al=al*(0.60+0.65*a2.r); }
    N=normalize(G+(vec3(n2.x,n2.y,n2.x)-v3(0.5))*0.55*dt);
    r=mix(0.55,0.34,gold);
    fz=0.35;
  }
  if(m>19.5&&m<20.5){
    vec3 k=vec3(0.46,0.37,0.25);
    if(i.m.w>0.45){ k=dye(fract(i.m.w*2.3)); }
    vec3 a3=CA4(uv*1.35+vec2(i.m.w,0.3),7).rgb;
    vec3 n3=RA4(uv*2.6,7).rgb;
    if(al.r>0.5){ al=k*(0.50+0.75*a3.r); }
    N=normalize(G+(vec3(n3.x,n3.y,n3.x)-v3(0.5))*0.6*dt);
    r=0.52;
  }
  if(m>20.5&&m<21.5){
    if(al.r>0.8){ vec3 k=dye(fract(i.m.w*5.7+0.31)); if(i.m.z>0.6){ k=vec3(0.52,0.46,0.36); } al=k*(0.86+0.28*CA4(uv*3.0,7).r); float hem=smoothstep(0.03,0.0,abs(fract(i.l.y*0.62+0.1)-0.5)-0.02); al=mix(al,vec3(0.55,0.36,0.12),hem*0.35); }
    r=0.72;
    fz=0.4;
  }
  if(m>21.5&&m<22.5){ mt=0.9; r=0.32; }
  if(m<4.5){ r=0.7; }
  float s=shadow(i.w,G);
  vec3 c=pbr(al,N,V,r,mt,s,ao);
  /* 역광에 타오르는 털끝과 천의 가장자리(골든아워 림라이트) */
  float rim=pow(1.0-sat(dot(G,-V)),2.6);
  float bk=pow(sat(dot(V,u.sun.xyz)*0.55+0.45),2.2);
  c=c+(al*0.75+v3(0.10))*u.scol.rgb*u.sun.w*rim*bk*fz*0.85*mix(0.35,1.0,s);
  c=c+al*u.gnd.rgb*sat(0.45-G.y*0.55)*0.65*ao;
  if(u.nt.y>0.5){ c=c+al*lamps(i.w,N)*ao*1.15; }
  o.col=enc(fogged(c,i.w));
}` };
var HCAST = { attr: CITY.attr, vary: [], vs: HERDV + `void vs(){ float gp=floor(a.t.x/16.0+0.001); vec4 g=herdPos(a.p,a.t,herdId(iid,gp),gp); o.pos=u.smat*vec4(g.xyz,1.0); if(g.w<0.5){ o.pos=vec4(0.0,0.0,-2.0,1.0); } }`, fs: null };
/* 앞 낙타의 짐에 맨 고삐줄 */
var ROPE = { vary: [['w', 'vec3'], ['s', 'float']], vs: HERDV + `
void vs(){
  int seg=vid/6;
  int k=vid-seg*6;
  float e=0.0;
  float s=-1.0;
  if(k==1||k==2||k==4){ e=1.0; }
  if(k==2||k==4||k==5){ s=1.0; }
  float t=(float(seg)+e)/12.0;
  int a0=iid+1;
  vec4 A=herdPos(vec4(1.95,1.98,0.0,0.0),vec2(5.0,1.0),min(a0,${NH - 1}),0.0);
  vec4 B=herdPos(vec4(-0.92,1.52,0.0,0.0),vec2(0.0,0.0),iid,0.0);
  vec3 p=mix(A.xyz,B.xyz,t);
  p.y=p.y-0.42*4.0*t*(1.0-t);
  vec3 d=normalize(B.xyz-A.xyz);
  vec3 v=normalize(p-u.cam.xyz);
  vec3 n=normalize(cross(d,v));
  p=p+n*s*max(0.012,length(p-u.cam.xyz)*u.res.z*0.55);
  o.w=p; o.s=s; o.pos=u.vp*vec4(p,1.0);
  if(float(iid)>u.trk.w-1.5||u.hb[iid].z>1.5){ o.pos=vec4(0.0,0.0,-2.0,1.0); }
}`, fs: `void fs(){ vec3 c=vec3(0.16,0.095,0.045)*(u.amb.rgb+u.scol.rgb*u.sun.w*(0.16+0.12*i.s)); o.col=enc(fogged(c,i.w)); }` };

/* ── 6. 먼지와 모래바람 ── */
var DUST = { attr: [['q', 'vec4'], ['r', 'vec4']], vary: [['uv', 'vec2'], ['w', 'vec3'], ['k', 'vec3']],
  vs: `
void vs(){
  float e=0.0;
  float s=0.0;
  if(vid==1||vid==3||vid==5){ e=1.0; }
  if(vid==2||vid==4||vid==5){ s=1.0; }
  vec2 q=vec2(s*2.0-1.0,e*2.0-1.0);
  float an=a.r.y*6.2831;
  float st=a.r.z;
  vec2 g=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));
  if(st>1.05||st<0.0){ g=q; }
  float sx=abs(st);
  vec3 wx=normalize(vec3(u.par.z,0.06,u.par.w));
  vec3 rt=u.cx.xyz;
  if(st>1.05){ float sg=dot(wx,u.cx.xyz); rt=normalize(u.cx.xyz*(abs(sg)+0.05)+u.cy.xyz*dot(wx,u.cy.xyz)*sign(sg+0.0001)); }
  vec3 p=a.q.xyz+(rt*g.x*sx+u.cy.xyz*g.y)*a.q.w;
  o.uv=q; o.w=p; o.k=vec3(a.r.x*smoothstep(0.8,5.0,length(a.q.xyz-u.cam.xyz)),a.r.y,st); o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `
void fs(){
  if(u.wat.z>0.5&&i.w.y<u.wat.x){ discard; }
  float r=dot(i.uv,i.uv);
  if(i.k.z<0.0){
    /* 등불: 빛만 더한다(알파 0) */
    float gl=sat(1.0-r);
    vec3 gc=mix(vec3(1.0,0.46,0.13),vec3(1.0,0.80,0.46),pow(gl,6.0))*gl*gl*gl*i.k.x;
    o.col=vec4(enc(gc).rgb*gl,0.0);
  } else {
  vec4 n=N4(vec2(i.uv.x*0.09*i.k.z,i.uv.y*0.10)+vec2(i.k.y*7.3-u.cam.w*0.012,i.k.y*3.1));
  vec4 n2=N4(vec2(i.uv.x*0.27*i.k.z,i.uv.y*0.30)+vec2(i.k.y*2.3-u.cam.w*0.03,i.k.y*5.7));
  float al=smoothstep(0.10,0.95,(1.0-r)*0.80+(n.b-0.5)*0.95+(n2.b-0.5)*0.55)*sat((1.0-r)*1.7)*i.k.x;
  vec3 V=normalize(i.w-u.cam.xyz);
  float f=pow(sat(dot(V,u.sun.xyz)*0.5+0.5),5.0);
  vec3 c=vec3(0.80,0.60,0.40)*(u.amb.rgb*0.85+u.gnd.rgb*0.3)+u.scol.rgb*u.sun.w*vec3(0.92,0.74,0.50)*(0.055+0.40*f)*shadow(i.w,vec3(0.0,1.0,0.0));
  vec3 e=enc(fogged(c,i.w)).rgb;
  o.col=vec4(e*al,al);
  }
}` };

/* ── 7. 후처리: 빛 번짐, 빛내림, 색 ── */
var BRIGHT = { vary: [['uv', 'vec2']], vs: FULL, fs: `
void fs(){
  vec2 e=vec2(1.0,1.0)/u.res.xy;
  vec3 c=dec(SK4(i.uv+e*vec2(-1.0,-1.0)).rgb)+dec(SK4(i.uv+e*vec2(1.0,-1.0)).rgb)+dec(SK4(i.uv+e*vec2(-1.0,1.0)).rgb)+dec(SK4(i.uv+e*vec2(1.0,1.0)).rgb);
  c=c*0.25;
  float l=max(c.r,max(c.g,c.b));
  o.col=enc(c*smoothstep(0.75,2.2,l));
}` };
function blur(x, y) { return { vary: [['uv', 'vec2']], vs: FULL, fs: `
void fs(){
  vec2 e=vec2(${x},${y})*4.0/u.res.xy;
  vec3 c=dec(SK4(i.uv).rgb)*0.20;
  for(int j=1;j<6;j++){ float f=float(j); float g=exp(-f*f*0.085)*0.128; c=c+(dec(SK4(i.uv+e*f*1.5).rgb)+dec(SK4(i.uv-e*f*1.5).rgb))*g; }
  o.col=enc(c);
}` }; }
var RAYS = { vary: [['uv', 'vec2']], vs: FULL, fs: `
void fs(){
  vec2 d=(u.sp.xy-i.uv)*0.90/30.0;
  float jt=hash1(i.uv*vec2(733.1,519.7));
  vec3 c=v3(0.0);
  float g=1.0;
  for(int j=0;j<30;j++){ vec2 q=i.uv+d*(float(j)+jt); vec3 s=min(dec(SK4(clamp(q,vec2(0.001,0.001),vec2(0.999,0.999))).rgb),v3(2.4)); c=c+s*g; g=g*0.955; }
  o.col=enc(c*0.042*u.sp.z);
}` };
var FINAL = { vary: [['uv', 'vec2']], vs: FULL, fs: `
vec3 film(vec3 x){ return (x*(x*2.51+v3(0.03)))/(x*(x*2.43+v3(0.59))+v3(0.14)); }
void fs(){
  vec3 c=dec(SK4(i.uv).rgb);
  vec3 b=dec(SP4(i.uv).rgb);
  c=c+b*0.55+u.scol.rgb*0.0;
  float l=dot(c,vec3(0.2126,0.7152,0.0722));
  c=mix(v3(l),c,1.07);
  c=film(c*0.80);
  c=pow(clamp(c,v3(0.0),v3(1.0)),v3(0.4545));
  /* 그늘은 살짝 푸르게, 밝은 곳은 따뜻하게 */
  float g=dot(c,vec3(0.3,0.59,0.11));
  c=c+mix(vec3(-0.012,0.000,0.020),vec3(0.018,0.006,-0.022),smoothstep(0.12,0.75,g));
  c=(c-v3(0.5))*1.10+v3(0.49);
  vec2 q=(i.uv-vec2(0.5,0.5))*vec2(1.0,0.92);
  c=c*(1.0-0.62*smoothstep(0.32,0.92,length(q)*1.22)*0.62);
  c=c+v3(dither(i.uv)/170.0);
  o.col=vec4(clamp(c,v3(0.0),v3(1.0)),1.0);
}` };

/* ═ 옮기기(storm-sea 와 같은 규칙) ═ */
var GT = { float: 'f32', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', mat4: 'mat4x4f', int: 'i32', bool: 'bool' }, TY = 'float|vec2|vec3|vec4|mat4|int|bool';
function strip(s) { return s.replace(/\/\*[\s\S]*?\*\//g, ''); }
function wgslBody(s) {
  return strip(s)
    .replace(new RegExp('(^|\\n)\\s*(' + TY + ') (\\w+)\\(([^)]*)\\)\\s*\\{', 'g'), function (_, a, t, n, p) { return a + 'fn ' + n + '(' + (p.trim() ? p.split(',').map(function (x) { var q = x.trim().split(' '); return q[1] + ':' + GT[q[0]]; }).join(',') : '') + ')->' + GT[t] + '{'; })
    .replace(new RegExp('const (' + TY + ') (\\w+)=', 'g'), function (_, t, n) { return 'const ' + n + ':' + GT[t] + '='; })
    .replace(/for\(int (\w+)=/g, 'for(var $1:i32=')
    .replace(new RegExp('(^|[;{}\\s])(' + TY + ') (\\w+)(?=[=;])', 'g'), function (_, a, t, n) { return a + 'var ' + n + ':' + GT[t]; })
    .replace(/\bvec([234])\(/g, 'vec$1f(').replace(/\bmat4\(/g, 'mat4x4f(').replace(/\bfloat\(/g, 'f32(').replace(/\bint\(/g, 'i32(').replace(/\bdFdx\(/g, 'dpdx(').replace(/\bdFdy\(/g, 'dpdy(').replace(/\binversesqrt\(/g, 'inverseSqrt(');
}
function toWGSL(S) {
  var body = function (s) { return wgslBody(s).replace(/void (vs|fs)\(\)\{/, '@@$1{'); };
  var h = 'diagnostic(off,derivative_uniformity);\nstruct UB{' + UBO.map(function (x) { return x[0] + ':' + (x[2] ? 'array<' + GT[x[1]] + ',' + x[2] + '>' : GT[x[1]]); }).join(',') + '}\n' +
    '@group(0) @binding(0) var<uniform> u:UB;@group(0) @binding(1) var tN:texture_2d<f32>;@group(0) @binding(2) var sN:sampler;@group(0) @binding(3) var sK:sampler;@group(0) @binding(4) var tS:texture_depth_2d;@group(0) @binding(5) var sS:sampler_comparison;@group(0) @binding(6) var tA:texture_2d<f32>;@group(0) @binding(7) var tC:texture_2d_array<f32>;@group(0) @binding(8) var tR:texture_2d_array<f32>;@group(0) @binding(9) var tK:texture_2d<f32>;@group(0) @binding(10) var tP:texture_2d<f32>;\n' +
    'fn N4(p:vec2f)->vec4f{return textureSample(tN,sN,p);}\nfn SA4(p:vec2f)->vec4f{return textureSample(tA,sN,p);}\nfn CA4(p:vec2f,l:i32)->vec4f{return textureSample(tC,sN,p,l);}\nfn RA4(p:vec2f,l:i32)->vec4f{return textureSample(tR,sN,p,l);}\nfn SK4(p:vec2f)->vec4f{return textureSampleLevel(tK,sK,vec2f(p.x,1.0-p.y),0.0);}\nfn SP4(p:vec2f)->vec4f{return textureSampleLevel(tP,sK,vec2f(p.x,1.0-p.y),0.0);}\nfn SH4(p:vec2f,z:f32)->f32{return textureSampleCompareLevel(tS,sS,vec2f(p.x,1.0-p.y),z);}\nfn SZ(z:f32)->f32{return z;}\n';
  if (S.attr) h += 'struct A{' + S.attr.map(function (x, i) { return '@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join(',') + '}\n';
  h += 'struct V{@builtin(position) pos:vec4f' + S.vary.map(function (x, i) { return ',@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join('') + '}\nstruct F{@location(0) col:vec4f}\n';
  var vs = body(S.vs).replace('@@vs{', '@vertex fn vs(' + (S.attr ? 'a:A,' : '') + '@builtin(vertex_index) vi_:u32,@builtin(instance_index) ii_:u32)->V{var o:V;let vid=i32(vi_);let iid=i32(ii_);').replace(/\}\s*$/, 'return o;}');
  var fs = S.fs ? S.nocol ? body(S.fs).replace('@@fs{', '@fragment fn fs(i:V){') : body(S.fs).replace('@@fs{', '@fragment fn fs(i:V)->F{var o:F;').replace(/\}\s*$/, 'return o;}') : '';
  return h + body(COMMON) + vs + '\n' + fs;
}
function toGLSL(S) {
  var h = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\nlayout(std140) uniform UB{' + UBO.map(function (x) { return x[1] + ' ' + x[0] + (x[2] ? '[' + x[2] + ']' : '') + ';'; }).join('') + '} u;\n';
  var tex = function (f) { var g = f ? 'texture(' : 'textureLod(', z = f ? '' : ',0.0'; return 'uniform sampler2D tN;uniform sampler2D tK;uniform sampler2D tP;uniform sampler2D tA;uniform sampler2DArray tC;uniform sampler2DArray tR;uniform sampler2DShadow tS;\nvec4 N4(vec2 p){return ' + g + 'tN,p' + z + ');}\nvec4 SA4(vec2 p){return ' + g + 'tA,p' + z + ');}\nvec4 CA4(vec2 p,int l){return ' + g + 'tC,vec3(p,float(l))' + z + ');}\nvec4 RA4(vec2 p,int l){return ' + g + 'tR,vec3(p,float(l))' + z + ');}\nvec4 SK4(vec2 p){return textureLod(tK,p,0.0);}\nvec4 SP4(vec2 p){return textureLod(tP,p,0.0);}\nfloat SH4(vec2 p,float z){return textureLod(tS,vec3(p,z),0.0);}\nfloat SZ(float z){return z*0.5+0.5;}\n'; };
  var vy = function (d) { return S.vary.map(function (x) { return d + ' ' + x[1] + ' v_' + x[0] + ';'; }).join(''); };
  var V0 = strip(COMMON).replace(/vec3 bump\([\s\S]*$/, '');   /* 정점 단계에는 미분이 없다 */
  var vs = strip(S.vs).replace('void vs()', 'void main()').replace(/\bo\.pos\b/g, 'gl_Position').replace(/\bo\.(\w+)/g, 'v_$1').replace(/\ba\.(\w+)/g, function (m, n) { return S.attr && S.attr.some(function (x) { return x[0] === n; }) ? 'a_' + n : m; }).replace(/\bvid\b/g, 'gl_VertexID').replace(/\biid\b/g, 'gl_InstanceID');
  var fs = S.fs ? strip(S.fs).replace('void fs()', 'void main()').replace(/\bo\.col\b/g, 'outc').replace(/\bi\.(\w+)/g, 'v_$1') : 'void main(){}';
  return { vs: h + tex(0) + (S.attr || []).map(function (x, i) { return 'layout(location=' + i + ') in ' + x[1] + ' a_' + x[0] + ';'; }).join('') + vy('out') + V0 + vs, fs: h + tex(1) + vy('in') + (S.nocol ? '' : 'out vec4 outc;') + strip(COMMON) + fs };
}
w.SILK_SHADERS = { NH: NH, UBO: UBO, BACK: BACK, LAND: LAND, WATER: WATER, CITY: CITY, CCAST: CCAST, HERD: HERD, HCAST: HCAST, ROPE: ROPE, DUST: DUST, BRIGHT: BRIGHT, BLURX: blur('1.0', '0.0'), BLURY: blur('0.0', '1.0'), RAYS: RAYS, FINAL: FINAL, toWGSL: toWGSL, toGLSL: toGLSL };
})(window);
