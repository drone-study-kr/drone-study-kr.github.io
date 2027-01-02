/* 우산노트 USAN_ALPINE · 셰이더 한 벌 v1.2 (2027-01-02) — 설산, 빙하, 구름 바다, 눈보라, 등반가
   v1.2 눈이 편한 설산: 눈 밝기의 윗선(tone · sn), 옅은 그늘, 낮은 잔결, 중경·원경 안개(hz3), 격자 간격만큼 고른 높이(groundS)
   아래 글은 GLSL ES 3.0 의 좁은 부분만 쓴다. WebGL2 는 그대로, WebGPU 는 toWGSL() 이 WGSL 로 옮겨 같은 장면을 그린다(specials/storm-sea/shaders.js 와 같은 방식).
   지켜야 할 것: 변수는 한 줄에 하나씩 선언, if·for 는 반드시 { }, 삼항 연산자와 스위즐 대입 금지, 매개변수에 다시 대입 금지,
                smoothstep 은 작은 값부터, 음수의 pow 금지, vec 와 float 를 섞는 max·clamp 금지 */
(function (w) {
'use strict';
var UBO = [
  ['vp', 'mat4'], ['smat', 'mat4'],
  ['cam', 'vec4'],      /* 카메라 자리, 시간 */
  ['cx', 'vec4'], ['cy', 'vec4'], ['cz', 'vec4'],   /* 오른쪽(w=가로 화각), 위(w=세로 화각), 앞 */
  ['res', 'vec4'],      /* 화면 폭·높이, 한 칸의 각도, 노출 */
  ['sun', 'vec4'], ['sunc', 'vec4'],                /* 해 방향·세기, 빛 색·해 높이의 탄젠트 */
  ['skz', 'vec4'], ['skh', 'vec4'],                 /* 하늘 꼭대기 색·별, 지평선 색·새털구름 */
  ['amb', 'vec4'],      /* 그늘에 드는 하늘빛, 해 맞은편 분홍 띠 */
  ['fgc', 'vec4'],      /* 안개 색, 맑은 공기의 흐림 */
  ['hz3', 'vec4'],      /* 공기 원근: 중경에서 더해지는 흐림, 원경에서 더해지는 흐림, 격자 칸의 폭(거리에 대한 비율) */
  ['fgl', 'vec4'],      /* 구름층: 윗면 해발, 두께의 부드러움, 짙기, 눈보라 짙기 */
  ['cld', 'vec4'],      /* 구름 바다: 윗면 해발, 물결 높이, 물결 크기, 세기 */
  ['wnd', 'vec4'],      /* 바람 방향 xz, 빠르기, 땅눈보라 */
  ['par', 'vec4'],      /* 눈 선 해발, 바위 종류, 얼음 푸름, 눈 많음 */
  ['grd', 'vec4'], ['gr2', 'vec4'],                 /* 지형 격자: 꼭짓점 xz·반각·방위 / 안쪽·바깥 반지름, 단계 수, 줄 간격(거리에 대한 비율) */
  ['vel', 'vec4'],      /* 눈에 보이는 바람 - 카메라 빠르기, 번짐 시간 */
  ['flk', 'vec4'],      /* 눈송이: 바람이 나른 거리 xyz, 세기 */
  ['pst', 'vec4'],      /* 가장자리 어둠, 구름 스침, 어둠으로 넘어가기, 스침 흐름 */
  ['lmp', 'vec4'],      /* 등불 자리, 세기 */
  ['lv', 'vec4', 4],    /* 지형 단계: 가운데 xz, 칸 m */
  ['fig', 'vec4', 24],  /* 등반가·장비 12: 자리·방위 / 크기·뼈 묶음의 첫 번호(없으면 -1)·기울기·빛남 */
  ['bon', 'vec4', 168], /* 걷는 사람 4 × 뼈 14 × 가로줄 3. assets/usan-world/motion.js 가 준 자세 */
  ['puf', 'vec4', 16],  /* 발이 닿은 자리의 눈가루: 자리, 나이 0~1(없으면 -1) */
  ['rop', 'vec4', 16],  /* 밧줄 8: 끝·처짐 / 끝·굵기 */
  ['plm', 'vec4', 16]   /* 눈 깃발이 이는 자리·세기 */
];

var COMMON = `
const float PI=3.14159265;
float sat(float x){ return clamp(x,0.0,1.0); }
float hash1(vec2 p){ vec3 q=fract(vec3(p.x,p.y,p.x)*0.1031); vec3 r=q+vec3(dot(q,q.yzx+vec3(33.33,33.33,33.33))); return fract((r.x+r.y)*r.z); }
vec3 tone(vec3 c){ vec3 x=max(c,vec3(0.0,0.0,0.0))*u.res.w; vec3 y=(x*(x*2.51+vec3(0.03,0.03,0.03)))/(x*(x*2.43+vec3(0.59,0.59,0.59))+vec3(0.14,0.14,0.14)); vec3 z=pow(clamp(y,vec3(0.0,0.0,0.0),vec3(1.0,1.0,1.0)),vec3(0.4545,0.4545,0.4545)); vec3 k=mix(z,z*z*(vec3(3.0,3.0,3.0)-z*2.0),0.30)*0.975+vec3(0.025,0.025,0.025); float m=max(k.x,max(k.y,k.z)); float h=max(m-0.66,0.0); return k*((m-h+(1.0-exp(h*-4.0))*0.27)/m); }
float fbm(vec2 p,float l){ return N4L(p,l).b*0.55+N4L(p*2.17+vec2(0.31,0.77),l+1.1).b*0.28+N4L(p*4.71+vec2(0.13,0.41),l+2.2).b*0.17; }
float softp(float x){ if(x>30.0){ return x; } return log(1.0+exp(x)); }
/* 시선 위의 평균 짙기: 구름층 윗면 아래는 1, 위는 0 으로 부드럽게 */
float layer(float a,float b){
  float s=u.fgl.y;
  float x0=(u.fgl.x-a)/s;
  float x1=(u.fgl.x-b)/s;
  float d=x1-x0;
  if(abs(d)<0.004){ return 1.0/(1.0+exp(-clamp(x0,-60.0,60.0))); }
  return clamp((softp(max(x1,-60.0))-softp(max(x0,-60.0)))/d,0.0,1.0);
}
float mie(vec3 d){ return max(dot(d,u.sun.xyz),0.0); }
vec3 skyc(vec3 d){
  float y=max(d.y,0.0);
  float m=mie(d);
  vec3 c=mix(u.skh.xyz,u.skz.xyz,1.0-exp(-y*3.4));
  vec2 h=normalize(d.xz+vec2(0.0001,0.0001));
  float an=sat(dot(h,-normalize(u.sun.xz+vec2(0.0001,0.0001)))*0.5+0.5);
  float bt=(y-0.13)/0.085;
  c=c+vec3(0.95,0.42,0.44)*u.amb.w*an*an*exp(-bt*bt);
  c=c*(1.0-0.34*u.amb.w*an*an*(1.0-smoothstep(0.0,0.09,y)));
  c=c+u.sunc.xyz*u.sun.w*(0.10*pow(m,5.0)*exp(-y*3.0)+0.16*pow(m,48.0)+0.50*pow(m,420.0));
  return c;
}
/* 공기: rgb = 더해지는 빛, a = 남는 빛 */
vec4 air(vec3 p,vec3 d,float D){
  float t1=u.fgc.w*D*exp(-max(p.y+u.cam.y-9000.0,-6000.0)*0.00012)+u.hz3.x*smoothstep(160.0,1500.0,D)+u.hz3.y*smoothstep(1500.0,8000.0,D)+smoothstep(12500.0,16200.0,D)*5.0;
  float t2=u.fgl.z*layer(u.cam.y,p.y)*D;
  float gs=1.0;
  if(u.fgl.w>0.0){ gs=0.45+1.25*fbm(vec2(d.x-d.z,d.y*1.7)*0.16+vec2(u.cam.w*0.050,u.cam.w*0.013),1.0); }
  float t3=u.fgl.w*max(D-1.5,0.0)*gs;
  float m=mie(d);
  vec3 c1=mix(u.skh.xyz,skyc(vec3(d.x,abs(d.y)*0.35+0.02,d.z)),0.6);
  vec3 c2=u.fgc.xyz*(0.80+0.30*sat(d.y+0.35))+u.sunc.xyz*u.sun.w*0.16*pow(m,6.0);
  float s=t1+t2+t3;
  float T=exp(-s);
  return vec4(mix(c1,c2,sat((t2+t3)/max(s,0.00001)))*(1.0-T),T);
}
float dith(vec2 q){ return (hash1(q)-0.5)/255.0; }
/* 높이 */
float hmap(vec2 p,int l){
  vec2 q=clamp((p-u.lv[l].xy)/u.lv[l].z+vec2(511.5,511.5),vec2(0.0,0.0),vec2(1022.99,1022.99));
  vec2 f=floor(q);
  vec2 r=q-f;
  int x=int(f.x);
  int y=int(f.y);
  return mix(mix(HX(x,y,l),HX(x+1,y,l),r.x),mix(HX(x,y+1,l),HX(x+1,y+1,l),r.x),r.y);
}
float inl(vec2 p,int l){ vec2 q=abs(p-u.lv[l].xy)/(u.lv[l].z*1024.0); return 1.0-smoothstep(0.43,0.49,max(q.x,q.y)); }
/* 미리 줄여 둔 높이(반, 반의 반 …). w = 몇 번째로 줄인 것인지 */
float hmip(vec2 p,int l,int w){
  float k=exp2(float(w));
  vec2 q=clamp(((p-u.lv[l].xy)/u.lv[l].z+vec2(512.0,512.0))/k-vec2(0.5,0.5),vec2(0.0,0.0),vec2(1024.0/k-1.01,1024.0/k-1.01));
  vec2 f=floor(q);
  vec2 r=q-f;
  int x=int(f.x);
  int y=int(f.y);
  return mix(mix(HM(x,y,l,w),HM(x+1,y,l,w),r.x),mix(HM(x,y+1,l,w),HM(x+1,y+1,l,w),r.x),r.y);
}
/* 폭 s m 를 고르게 한 높이 */
float hwide(vec2 p,int l,float s){
  float m=clamp(log2(max(s/u.lv[l].z,1.0)),0.0,5.0);
  if(m<0.01){ return hmap(p,l); }
  float f=floor(min(m,4.99));
  return mix(hmip(p,l,int(f)),hmip(p,l,int(f)+1),m-f);
}
float groundY(vec2 p,float far,float s){
  float h=hwide(p,0,s);
  for(int l=1;l<4;l++){
    if(float(l)<u.gr2.z){
      float a=inl(p,l)*(1.0-smoothstep(620.0,1100.0,far/u.lv[l].z));
      if(a>0.0){ h=mix(h,hwide(p,l,s),a); }
    }
  }
  return h;
}
/* 먼 곳은 격자의 줄 간격이 높이 자료의 칸보다 넓다. 한 점만 읽으면 크레바스 가장자리가 톱니가 되고 카메라가 움직일 때 자글거리므로, 줄 간격만큼 고르게 읽는다 */
float groundS(vec2 p,vec2 d,float far,float r){
  float s=r*u.gr2.w;
  float b=max(s*1.25,r*u.hz3.z*1.2);
  float h=groundY(p,far,b);
  if(s>0.8){
    vec2 q=d*s*0.95;
    h=h*0.40+(groundY(p+q,far,b)+groundY(p-q,far,b))*0.30;
  }
  return h;
}
float figShade(vec3 p,vec3 n){
  vec4 q=u.smat*vec4(p+n*0.03,1.0);
  float e=max(abs(q.x),abs(q.y));
  if(e>0.97){ return 1.0; }
  vec2 s=q.xy*0.5+vec2(0.5,0.5);
  float z=SZ(q.z)-0.0009;
  float x=1.1/1024.0;
  float r=SH4(s+vec2(-0.9,-0.4)*x,z)+SH4(s+vec2(0.4,-0.9)*x,z)+SH4(s+vec2(0.9,0.4)*x,z)+SH4(s+vec2(-0.4,0.9)*x,z);
  return mix(r*0.25,1.0,smoothstep(0.85,0.97,e));
}
vec3 lampc(vec3 p,vec3 n){
  vec3 l=u.lmp.xyz-p;
  float d=length(l)+0.05;
  return vec3(1.0,0.56,0.20)*u.lmp.w*(0.25+0.75*max(dot(n,l/d),0.0))/(0.5+d*d);
}
`;

/* ── 1. 지형: 카메라에서 부채꼴로 퍼지는 격자를 표고 그림 네 단계에 맞춰 세운다 ── */
var LAND = {
  attr: [['g', 'vec2']],
  vary: [['w', 'vec3']],
  vs: `
void vs(){
  float r=u.gr2.x*pow(u.gr2.y/u.gr2.x,a.g.y)*step(0.0005,a.g.y);
  float an=u.grd.w+a.g.x*u.grd.z;
  vec2 dn=vec2(sin(an),-cos(an));
  vec2 p=u.grd.xy+dn*r;
  float far=length(p-u.cam.xz);
  vec3 q=vec3(p.x,groundS(p,dn,far,r),p.y);
  o.w=q;
  o.pos=u.vp*vec4(q,1.0);
}`,
  fs: `
/* 세 면에 비춘 무늬: 벽에서도 늘어나지 않는다 */
vec4 tri(vec3 p,vec3 k,float s,float l){
  vec4 r=vec4(0.0,0.0,0.0,0.0);
  if(k.x>0.04){ r=r+N4L(vec2(p.z,p.y)/s+vec2(0.17,0.43),l)*k.x; }
  if(k.y>0.04){ r=r+N4L(vec2(p.x,p.z)/s,l)*k.y; }
  if(k.z>0.04){ r=r+N4L(vec2(p.x,p.y)/s+vec2(0.61,0.29),l)*k.z; }
  return r;
}
/* 바위·굳은 눈의 세부 그림(detail.webp). a = 틈 */
vec4 triD(vec3 p,vec3 k,float s,float l){
  vec3 r=vec3(0.0,0.0,0.0);
  if(k.x>0.04){ r=r+D4L(vec2(p.z,-p.y)/s+vec2(0.17,0.43),l).xyz*k.x; }
  if(k.y>0.04){ r=r+D4L(vec2(p.x,p.z)/s,l).xyz*k.y; }
  if(k.z>0.04){ r=r+D4L(vec2(p.x,-p.y)/s+vec2(0.61,0.29),l).xyz*k.z; }
  return vec4(r,sat((0.40-r.z)*3.4));
}
vec3 rockc(vec3 p,float n1,float n2){
  float y=p.y+(n1-0.5)*190.0+(p.x*0.10-p.z*0.06);
  float st=N4L(vec2(y*0.0050,0.37+(p.x+p.z)*0.00007),1.0).b*0.72+N4L(vec2(y*0.021+n2*0.25,0.71),1.5).b*0.28;
  vec3 c=mix(vec3(0.058,0.054,0.054),vec3(0.205,0.190,0.175),sat(st*1.5-0.25+(n2-0.5)*0.8));
  float k=u.par.y;
  if(k<0.5){
    float yb=smoothstep(8170.0,8260.0,y)*(1.0-smoothstep(8440.0,8540.0,y));
    c=mix(c,vec3(0.330,0.245,0.150)*(0.62+0.75*st),yb*0.78);
    c=mix(c,vec3(0.190,0.185,0.180)*(0.6+0.8*st),smoothstep(8520.0,8600.0,y)*0.7);
  }
  if(k>0.5&&k<1.5){ c=mix(c,vec3(0.215,0.165,0.125)*(0.45+1.05*st),0.62); }
  if(k>1.5&&k<2.5){ c=mix(c,vec3(0.270,0.215,0.175)*(0.50+0.95*n2),0.66); }
  if(k>2.5){ c=mix(c,vec3(0.185,0.175,0.170)*(0.45+1.10*st),0.60); }
  return c;
}
void fs(){
  vec3 p=i.w;
  vec3 V=p-u.cam.xyz;
  float D=length(V);
  V=V/D;
  float px=D*u.res.z;
  vec2 nn=vec2(0.0,0.0);
  vec4 q=vec4(0.0,0.0,0.0,0.0);
  float cell=u.lv[0].z;
  for(int l=0;l<4;l++){
    if(float(l)<u.gr2.z){
      float a=1.0;
      if(l>0){ a=inl(p.xz,l); }
      if(a>0.0){
        vec2 uv=(p.xz-u.lv[l].xy)/(u.lv[l].z*1024.0)+vec2(0.5,0.5);
        float ld=max(log2(px*0.85/u.lv[l].z),0.0);
        vec4 m=TM(uv,l,ld);
        vec4 z=TQ(uv,l,max(ld-1.0,0.0));
        nn=mix(nn,m.xy*2.0-vec2(1.0,1.0),a);
        q=mix(q,z,a);
        cell=mix(cell,u.lv[l].z,a);
      }
    }
  }
  vec3 N=normalize(vec3(nn.x,sqrt(max(1.0-dot(nn,nn),0.02)),nn.y));
  float ao=q.x;
  float hz=2.0*q.y*q.y;
  float snb=q.z;
  float blu=q.w;
  /* 결: 큰 무늬는 멀리까지, 작은 무늬는 가까이에서만 */
  vec3 an=abs(N);
  float steep=1.0-N.y;
  vec3 kw=max(an*an*an-vec3(0.06,0.06,0.06),vec3(0.0,0.0,0.0));
  kw=kw/(kw.x+kw.y+kw.z);
  float lg=log2(px*1.3)+0.55;                /* 한 화소보다 잔 무늬는 미리 뭉갠다 */
  vec4 r1=tri(p,kw,46.0,max(lg+4.5,0.0));
  vec4 r2=tri(p+vec3(3.0,7.0,5.0),kw,12.0,max(lg+5.6,0.0));
  vec4 rd=triD(p,kw,83.0,max(lg+4.1,0.0));
  vec4 r3=triD(p+vec3(9.0,2.0,4.0),kw,13.0,max(lg+6.8,0.0));
  vec4 r4=vec4(0.5,0.5,0.5,0.0);
  if(px<0.16){ r4=triD(p+vec3(1.0,4.0,6.0),kw,2.3,max(lg+9.3,0.0)); }
  float d4=1.0-smoothstep(0.03,0.16,px);
  float nb=fbm(p.xz/310.0,max(lg+1.7,0.0));
  float n1=fbm(p.xz/74.0+vec2(0.17,0.3),max(lg+3.8,0.0));
  float n2=r1.b*0.5+r2.b*0.5;
  float d0=1.0-smoothstep(7.0,26.0,px);
  float d1=1.0-smoothstep(2.0,9.0,px);
  float d2=1.0-smoothstep(0.22,1.1,px);
  float d3=1.0-smoothstep(0.03,0.22,px);
  /* 눈 */
  float line=smoothstep(u.par.x-420.0,u.par.x+380.0,p.y+(nb-0.5)*900.0);
  float ed=0.055+0.09*sat(px/14.0)+min(fwidth(p.y)*0.0004,0.01);
  float yb=p.y+(nb-0.5)*120.0+(r1.b-0.5)*26.0;
  float nr=mix(0.22,1.0,sat(px/1.3));
  float shelf=N4L(vec2(yb/210.0,(p.x+p.z)/2600.0),max(lg+3.0,0.0)).b*0.6+N4L(vec2(yb/52.0+0.4,(p.x-p.z)/700.0),max(lg+4.6,0.0)).b*0.4;
  float fall=mix(N4L(vec2(p.z/95.0,p.y/900.0),max(lg+4.0,0.0)).b,N4L(vec2(p.x/95.0,p.y/900.0),max(lg+4.0,0.0)).b,smoothstep(0.35,0.65,an.z/(an.x+an.z+0.001)));
  float need=0.56-0.20*(snb-0.5)+(0.5-n1)*0.20+(shelf-0.5)*0.52*nr+(fall-0.5)*0.34*nr+(r1.b-0.5)*0.26*d0+(r2.b-0.5)*0.20*d1+(r3.b-0.5)*0.16*d2+(r4.b-0.5)*0.14*d4-u.par.w*0.26;
  float snow=smoothstep(need-ed,need+ed,1.0-steep*0.94)*line;
  float ice=sat(blu*1.4)*line;
  snow=snow*(1.0-smoothstep(0.35,0.75,blu)*smoothstep(0.16,0.42,steep));
  /* 잔결 기울기 */
  vec2 wd=u.wnd.xy;
  vec2 wp=vec2(dot(p.xz,wd),dot(p.xz,vec2(-wd.y,wd.x)));
  vec2 s1=N4L(vec2(wp.x/17.0,wp.y/6.5),max(lg+5.9,0.0)).xy-vec2(0.5,0.5);
  vec2 s2=N4L(vec2(wp.x/4.6,wp.y/1.7),max(lg+7.8,0.0)).xy-vec2(0.5,0.5);
  vec2 s0=N4L(vec2(wp.x/64.0,wp.y/23.0)+vec2(0.37,0.11),max(lg+4.0,0.0)).xy-vec2(0.5,0.5);
  vec2 s3=N4L(vec2(wp.x/1.3,wp.y/0.42),max(lg+9.6,0.0)).xy-vec2(0.5,0.5);
  vec2 sg=s0*0.30*d1+s1*0.26*(0.35*d1+0.65*d2)+s2*0.20*d3+s3*0.16*d4;
  vec2 bs=(rd.xy-vec2(0.5,0.5))*1.90*d0+(r1.xy-vec2(0.5,0.5))*0.60*d0+(r2.xy-vec2(0.5,0.5))*0.90*d1*(0.5+0.5*d2)+(r3.xy-vec2(0.5,0.5))*1.30*d1+(r4.xy-vec2(0.5,0.5))*1.2*d4;
  vec3 tx=normalize(vec3(an.z+0.001,0.0,an.x*sign(N.x*N.z+0.00001)*-1.0));
  vec3 Nr=normalize(N-(tx*bs.x+vec3(0.0,1.0,0.0)*bs.y)*0.95);
  vec3 Ns=normalize(N-vec3(wd.x*sg.x-wd.y*sg.y,0.0,wd.y*sg.x+wd.x*sg.y));
  vec3 Nf=normalize(mix(Nr,Ns,max(snow,ice*0.6)));
  vec3 L=u.sun.xyz;
  float w0=0.045+u.sunc.w*0.08;              /* 산그늘의 가장자리를 넓게 푼다 */
  float vis=smoothstep(hz-w0,hz+w0,u.sunc.w);
  float fsh=figShade(p,N);
  float ndl=dot(Nf,L);
  float crev=(1.0-ao)*blu;
  /* 바탕색 */
  float ck=max(rd.a*0.8*d0,r3.a*0.9*d1);
  vec3 rk=rockc(p,nb,n2)*(0.40+0.45*r1.b+0.90*rd.b)*(0.30+1.30*mix(0.54,r3.b,d1))*(0.60+0.80*r4.b)*(1.0-0.55*max(ck,r4.a*0.6*d4)*(1.0-snow));
  float veg=(1.0-line)*(1.0-smoothstep(0.30,0.62,steep))*(1.0-smoothstep(u.par.x-700.0,u.par.x-250.0,p.y));
  rk=mix(rk,mix(vec3(0.030,0.046,0.022),vec3(0.085,0.090,0.040),r1.b),veg);
  rk=mix(rk,vec3(0.30,0.32,0.34),0.30*line*smoothstep(0.42,0.62,r3.b*0.5+r2.b*0.5)*d1);
  vec3 sn=mix(vec3(0.660,0.695,0.735),vec3(0.790,0.780,0.755),n1)*(0.94+0.12*r1.b)*(0.92+0.15*mix(0.54,r3.b,d1))*(0.95+0.10*r4.b);      /* 순백이 아닌 설백: 반사율 0.79 까지 */
  float vein=N4L(vec2(p.x+p.z,p.y*3.4)/15.0,max(lg+6.1,0.0)).b;
  vec3 ic=mix(vec3(0.46,0.68,0.78),vec3(0.19,0.40,0.54),sat(crev*1.05+(vein-0.5)*0.7))*(0.66+0.55*vein)*(0.78+0.44*r2.b)*(1.0-0.30*r3.a*d2);
  ic=mix(ic,vec3(0.72,0.82,0.87),sat((r2.a-0.45)*1.6)*0.55*ao);
  vec3 al=mix(mix(rk,ic,ice*u.par.z),sn,snow);
  float soft=max(snow,ice*0.7);
  /* 빛 */
  float dif=mix(max(ndl,0.0),sat((ndl+0.16)/1.16)*sat((ndl+0.16)/1.16)*0.35+max(ndl,0.0)*0.65,soft);
  vec3 H=normalize(L-V);
  float sp=pow(max(dot(Nf,H),0.0),mix(18.0,64.0,ice))*mix(0.05,0.55,ice);
  float gc=hash1(floor(p.xz*90.0)+floor(vec2(V.x,V.z)*9.0));
  float gl=step(0.9982,gc)*(1.0-smoothstep(0.012,0.060,px))*snow*0.5;
  vec3 S=u.sunc.xyz*u.sun.w*vis*fsh;
  vec3 c=al*S*dif+S*(sp+gl*max(ndl,0.0))*0.55;
  float up=Nf.y*0.5+0.5;
  vec3 sk=u.amb.xyz*(0.50+0.50*up)*(0.38+0.62*ao);
  c=c+al*sk;
  c=c+al*u.sunc.xyz*u.sun.w*0.11*line*(1.0-up*0.55)*ao*(0.35+0.65*vis);
  /* 얼음 속으로 스며 나오는 푸른 빛 */
  c=c+vec3(0.035,0.20,0.34)*ice*u.par.z*(1.0-snow)*(0.10+0.9*ao)*(length(u.amb.xyz)*0.55+0.22*u.sun.w*sat(u.sun.y*2.0))*(0.45+0.9*vein);
  c=c+sn*lampc(p,Nf)*mix(0.35,1.0,soft);
  /* 바닥을 스치는 눈 */
  float dr=u.wnd.w*(1.0-smoothstep(0.30,0.62,steep))*(1.0-sat(blu*2.5))*ao*ao;
  if(dr>0.0){
    float f=N4L(vec2(wp.x/46.0-u.cam.w*u.wnd.z*0.016,wp.y/15.0),max(lg+4.5,0.0)).b*0.62+N4L(vec2(wp.x/13.0-u.cam.w*u.wnd.z*0.050,wp.y/4.2),max(lg+6.0,0.0)).b*0.38;
    float k=dr*smoothstep(0.44,0.74,f)*0.55*(1.0-smoothstep(160.0,900.0,D)*0.7);
    c=mix(c,vec3(0.85,0.90,0.95)*(u.amb.xyz*0.9+S*0.42),k);
  }
  vec4 A=air(p,V,D);
  c=c*A.a+A.rgb;
  o.col=vec4(tone(c)+vec3(dith(p.xz)),1.0);
}` };

/* ── 2. 하늘 ── */
var FULL = `void vs(){ float x=float((vid/2)*4)-1.0; float y=float((vid-(vid/2)*2)*4)-1.0; o.uv=vec2(x,y); o.pos=vec4(x,y,0.99999,1.0); }`;
var SKY = {
  vary: [['uv', 'vec2']], vs: FULL,
  fs: `
void fs(){
  vec3 d=normalize(u.cz.xyz+u.cx.xyz*i.uv.x*u.cx.w+u.cy.xyz*i.uv.y*u.cy.w);
  vec3 c=skyc(d);
  float m=mie(d);
  float y=max(d.y,0.02);
  if(d.y>0.0&&u.skh.w>0.0){
    vec2 q=d.xz/(y+0.10);
    float n=fbm(q*vec2(0.060,0.115)+u.wnd.xy*u.cam.w*0.0006,0.5);
    float n2=N4L(q*vec2(0.33,0.52)+vec2(n*0.6,0.2),1.0).b;
    float a=smoothstep(0.46,0.80,n+(n2-0.5)*0.30)*u.skh.w*smoothstep(0.02,0.20,d.y);
    c=mix(c,u.skh.xyz*0.80+u.sunc.xyz*u.sun.w*(0.34+0.50*pow(m,3.0)),a*0.55);
  }
  c=c+u.sunc.xyz*u.sun.w*(26.0*smoothstep(0.99990,0.99996,m)+1.4*pow(m,2600.0));
  if(u.skz.w>0.0&&d.y>0.0){
    vec2 g=vec2(d.x/(1.0+d.y),d.z/(1.0+d.y))*210.0;
    vec2 id=floor(g);
    float h=hash1(id);
    vec2 f=fract(g)-vec2(0.5,0.5);
    c=c+vec3(0.85,0.92,1.0)*step(0.985,h)*exp(-dot(f,f)*46.0)*(h-0.985)*70.0*u.skz.w*smoothstep(0.05,0.4,d.y);
  }
  vec4 A=air(u.cam.xyz+d*12000.0,d,12000.0);
  float k=u.fgl.z*layer(u.cam.y,u.cam.y+d.y*12000.0)*12000.0+u.fgl.w*6000.0;
  float T=exp(-k);
  c=c*T+A.rgb*(1.0-T);
  o.col=vec4(tone(c)+vec3(dith(i.uv*917.0)),1.0);
}` };

/* ── 3. 구름 바다: 윗면 아래의 얇은 층을 걸어가며 쌓는다. 산이 솟은 자리에서는 옅어진다 ── */
var CLOUD = {
  vary: [['uv', 'vec2']], vs: FULL, depth: true,
  fs: `
float ctop(vec2 p,float l){
  vec2 q=p/u.cld.z+u.wnd.xy*u.cam.w*0.0006;
  float a=N4L(q,max(l,2.0)).b;
  float b=N4L(q*3.1+vec2(a*0.06,0.37)+u.wnd.xy*u.cam.w*0.0012,max(l+1.0,2.4)).b;
  float c=N4L(q*8.1+vec2(0.61,b*0.05)+u.wnd.xy*u.cam.w*0.0026,max(l+2.4,3.0)).b;
  float e=N4L(q*26.0+vec2(0.21,c*0.04)+u.wnd.xy*u.cam.w*0.0050,max(l+4.7,3.6)).b;
  float bb=1.0-abs(b*2.0-1.0);
  float cc=1.0-abs(c*2.0-1.0);
  float v=a*0.50+bb*0.24+cc*0.18+e*0.08;
  return u.cld.x+u.cld.y*(smoothstep(0.24,0.90,v)*2.0-1.0);
}
void fs(){
  vec3 d=normalize(u.cz.xyz+u.cx.xyz*i.uv.x*u.cx.w+u.cy.xyz*i.uv.y*u.cy.w);
  float hi=u.cld.x+u.cld.y;
  float ab=u.cam.y-hi;
  o.col=vec4(0.0,0.0,0.0,0.0);
  o.dep=1.0;
  if(u.cld.w>0.0&&ab>1.0&&d.y<-0.0015){
    float t0=ab/(-d.y);
    if(t0<60000.0){
      vec3 p0=u.cam.xyz+d*t0;
      vec4 cp=u.vp*vec4(p0,1.0);
      o.dep=clamp(SZ(cp.z/cp.w),0.0,0.999998);
      float Ls=min((u.cld.y*2.3+120.0)/(-d.y),5200.0+t0*0.25);
      float dt=Ls/float(NC);
      float jt=mix(0.5,hash1(i.uv*vec2(811.0,577.0)+vec2(fract(u.cam.w*7.0),0.0)),0.9*(1.0-smoothstep(350.0,1100.0,t0)));
      float T=1.0;
      vec3 C=vec3(0.0,0.0,0.0);
      float lod=max(log2(t0*u.res.z*256.0/(u.cld.z*max(-d.y,0.06)))+0.5,0.0);
      vec2 sh=normalize(u.sun.xz+vec2(0.0001,0.0001));
      float fw=pow(mie(d),3.0);
      float sl=dot(u.sunc.xyz,vec3(0.35,0.45,0.20));
      vec3 sc=mix(u.sunc.xyz,vec3(sl,sl,sl)*1.12,0.28);              /* 구름은 빛을 여러 번 흩뜨려 햇빛보다 덜 노랗다 */
      float far=smoothstep(350.0,1100.0,t0);
      float g0=ab;
      float hit=0.0;
      vec3 pc=p0;
      for(int j=0;j<NC;j++){
        vec3 p=p0+d*dt*(float(j)+jt);
        float tp=ctop(p.xz,lod);
        float g1=p.y-tp;
        if(hit<0.5&&g1<0.0){ hit=1.0; pc=p-d*dt*(1.0-sat(g0/max(g0-g1,0.01))); }
        g0=max(g1,0.0);
        vec2 gp=clamp(p.xz,vec2(-16000.0,-16000.0),vec2(16000.0,16000.0));
        float gy=hmap(gp,0);
        float g8=inl(gp,1);
        if(g8>0.0){ gy=mix(gy,hmap(gp,1),g8); }
        float ins=1.0-smoothstep(14500.0,16000.0,max(abs(p.x),abs(p.z)));
        gy=mix(-9000.0,gy,ins);
        if(p.y<gy){ break; }
        float dn=sat((tp-p.y)/mix(80.0,24.0,far))*smoothstep(0.0,150.0,p.y-gy);
        if(dn>0.005&&T>0.02){
          vec3 ps=mix(p,pc,far);
          float t2=ctop(ps.xz+sh*190.0,lod);
          float t3=ctop(ps.xz+sh*560.0,lod);
          float oc=max(t2-ps.y-190.0*u.sunc.w,0.0)*0.9+max(t3-ps.y-560.0*u.sunc.w,0.0)*0.6+max(mix(tp,ps.y,far)-ps.y,0.0)*0.55+12.0*far;
          float li=exp(-oc*0.0210);
          float up=sat((ps.y-u.cld.x)/(u.cld.y*2.0)+0.5);
          vec3 b=u.amb.xyz*(0.30+0.55*up)+sc*u.sun.w*li*(0.21+0.28*fw+0.26*up*up);
          float al=1.0-exp(-dn*dt*0.026);
          C=C+b*al*T;
          T=T*(1.0-al);
        }
      }
      float fl=smoothstep(12000.0,19000.0,t0);
      C=C+(u.amb.xyz*0.60+sc*u.sun.w*(0.19+0.25*fw))*T*fl;
      T=T*(1.0-fl);
      float a=(1.0-T);
      vec3 cc=C/max(a,0.001);
      float hzf=1.0-exp(-t0*(u.fgc.w*0.9+0.000020));
      cc=mix(cc,skyc(vec3(d.x,0.015,d.z)),hzf);
      a=a*u.cld.w*smoothstep(1.0,70.0,ab);
      o.col=vec4(tone(cc)*a,a);
    }
  }
}` };

/* ── 4. 등반가와 장비 ── */
var FIGV = `
vec3 bon3(int b,vec4 p){
  return vec3(dot(u.bon[b],p),dot(u.bon[b+1],p),dot(u.bon[b+2],p));
}
vec3 figp(vec4 q,int k){
  vec4 f0=u.fig[k*2];
  vec4 f1=u.fig[k*2+1];
  vec3 v=q.xyz*4.0;
  if(f1.y>-0.5){
    float e=floor(q.w*32767.0+0.5);
    float ba=floor(e/2048.0);
    float r=e-ba*2048.0;
    float bb=floor(r/128.0);
    float w=(r-bb*128.0)/127.0;
    int s0=int(f1.y+0.5);
    vec4 p=vec4(v,1.0);
    vec3 m=bon3(s0+int(ba+0.5)*3,p)*(1.0-w);
    if(w>0.004){ m=m+bon3(s0+int(bb+0.5)*3,p)*w; }
    return m;
  }
  float cp=cos(f1.z);
  float sp=sin(f1.z);
  vec3 b=vec3(v.x,v.y*cp-v.z*sp,v.y*sp+v.z*cp)*f1.x;
  float c=cos(f0.w);
  float s=sin(f0.w);
  return vec3(b.x*c-b.z*s,b.y,b.x*s+b.z*c);
}
`;
var FIG = {
  attr: [['q', 'vec4'], ['n', 'vec4'], ['c', 'vec4'], ['k', 'float']],
  vary: [['w', 'vec3'], ['n', 'vec3'], ['c', 'vec4'], ['g', 'vec2'], ['m', 'vec3']],
  vs: FIGV + `
void vs(){
  int k=int(a.k+0.5);
  vec3 p=figp(a.q,k);
  vec3 e=figp(a.q+vec4(a.n.xyz*0.01,0.0),k)-p;
  vec3 wp=p+u.fig[k*2].xyz;
  o.w=wp;
  o.n=e;
  o.c=a.c;
  o.g=vec2(a.n.w*1.27,u.fig[k*2+1].w);
  o.m=a.q.xyz*4.0;
  o.pos=u.vp*vec4(wp,1.0);
}`,
  fs: `
void fs(){
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec3 n0=normalize(i.n);
  vec2 uv=vec2(i.m.x+i.m.z*0.8,i.m.y);
  float fw=1.0-smoothstep(0.02,0.11,fwidth(uv.x)+fwidth(uv.y));      /* 멀어서 천의 결이 한 화소보다 작아지면 지운다 */
  vec4 t1=N4(uv*1.9);
  vec4 t2=mix(vec4(0.5,0.5,0.5,0.0),N4(uv*9.0+vec2(0.3,0.6)),fw);
  float cl=1.0-sat(i.g.x*1.3-0.35);
  vec3 N=normalize(n0+(u.cx.xyz*(t1.x-0.5+(t2.x-0.5)*0.8)+u.cy.xyz*(t1.y-0.5+(t2.y-0.5)*0.8))*0.60*cl);
  vec3 al=i.c.rgb*i.c.rgb*(0.72+0.55*t1.b)*(0.82+0.36*t2.b);
  float ao=i.c.a;
  float fr=smoothstep(0.55,0.92,n0.y+(t2.b-0.5)*0.9)*0.60*cl*u.par.w;
  al=mix(al,vec3(0.80,0.84,0.88),sat(fr));
  float sh=figShade(i.w,n0);
  float ndl=max(dot(N,u.sun.xyz),0.0);
  vec3 H=normalize(u.sun.xyz-V);
  float gs=i.g.x;
  float sp=pow(max(dot(N,H),0.0),mix(9.0,70.0,sat(gs)))*mix(0.03,0.9,sat(gs)*sat(gs));
  vec3 S=u.sunc.xyz*u.sun.w*sh;
  float rim=pow(1.0-max(dot(N,-V),0.0),3.0);
  vec3 c=al*S*(ndl*0.92+0.04)+S*sp;
  c=c+al*u.amb.xyz*(0.45+0.55*(N.y*0.5+0.5))*ao;
  c=c+al*(u.sunc.xyz*u.sun.w*0.16+u.amb.xyz*0.30)*sat(0.5-N.y*0.7)*ao;
  c=c+u.sunc.xyz*u.sun.w*rim*0.16*(0.35+0.65*sat(dot(V,u.sun.xyz)))*ao;
  c=c+u.amb.xyz*rim*0.10*ao;
  c=c+al*lampc(i.w,N)*0.8*(1.0-sat(i.g.y));
  if(gs>1.2){ c=c+vec3(1.0,0.60,0.24)*(0.4+5.0*i.g.y); }
  vec4 A=air(i.w,V,D);
  c=c*A.a+A.rgb;
  o.col=vec4(tone(c),1.0);
}` };
/* 그림자용 깊이만 그린다. 빛 계산이 없으므로 공용 부분(COMMON)도 넣지 않는다 */
var CAST = { attr: FIG.attr, vary: [], bare: true, vs: FIGV + `
void vs(){ int k=int(a.k+0.5); o.pos=u.smat*vec4(figp(a.q,k)+u.fig[k*2].xyz,1.0); }` };

/* ── 5. 밧줄: 두 끝 사이의 처진 선 ── */
var QUAD = `
  float e=0.0;
  float s=0.0;
  if(vid==1){ e=1.0; }
  if(vid==2){ s=1.0; }
  if(vid==3){ e=1.0; }
  if(vid==4){ e=1.0; s=1.0; }
  if(vid==5){ s=1.0; }
`;
var ROPE = {
  vary: [['w', 'vec3'], ['s', 'vec2']],
  vs: `
vec3 rp(int k,float t){ vec4 a0=u.rop[k*2]; vec4 b0=u.rop[k*2+1]; vec3 m=mix(a0.xyz,b0.xyz,t); return m-vec3(0.0,a0.w*4.0*t*(1.0-t),0.0); }
void vs(){
  int k=iid/16;
  float j=float(iid-(iid/16)*16);` + QUAD + `
  vec3 p0=rp(k,j/16.0);
  vec3 p1=rp(k,(j+1.0)/16.0);
  vec3 p=mix(p0,p1,e);
  float D=length(p-u.cam.xyz);
  vec3 x=normalize(cross(p1-p0+vec3(0.0001,0.0001,0.0001),p-u.cam.xyz));
  float wd=max(u.rop[k*2+1].w,D*u.res.z*0.75);
  p=p+x*(s-0.5)*wd;
  o.w=p;
  o.s=vec2(s*2.0-1.0,sat(u.rop[k*2+1].w*1.6/(D*u.res.z*0.75)));
  o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `
void fs(){
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  float tw=0.75+0.25*sin((i.w.x+i.w.z+i.w.y)*210.0);
  vec3 c=vec3(0.46,0.38,0.26)*tw*(u.amb.xyz*0.8+u.sunc.xyz*u.sun.w*0.55*(1.0-i.s.x*i.s.x*0.5));
  vec4 A=air(i.w,V,D);
  c=c*A.a+A.rgb;
  float a=i.s.y*(1.0-smoothstep(0.7,1.0,abs(i.s.x))*0.6);
  o.col=vec4(tone(c)*a,a);
}` };

/* ── 6. 능선에서 이는 눈 깃발 ── */
var PLUME = {
  vary: [['uv', 'vec2'], ['w', 'vec3'], ['k', 'vec3']],
  vs: `
void vs(){
  float id=float(iid);
  float h1=hash1(vec2(id,3.1));
  float h2=hash1(vec2(id,7.7));
  float h3=hash1(vec2(id,13.3));
  float h4=hash1(vec2(id,19.9));
  int k=iid-(iid/15)*15;
  vec4 e0=u.plm[k];
  vec4 e1=u.plm[k+1];
  float st=min(e0.w,e1.w);
  vec3 b=mix(e0.xyz,e1.xyz,h1);
  float life=3.2+3.6*h2;
  float u0=fract(u.cam.w/life+h3);
  float age=u0*life;
  vec3 W=vec3(u.wnd.x,0.0,u.wnd.y)*u.wnd.z;
  float q=1.0-exp(-age*0.9);
  vec3 p=b+W*(age*0.62+q*0.25)*(0.55+0.7*h4)+vec3(sin(age*1.7+h2*20.0)*1.6,(1.6+7.0*h4*h4)*q-0.35*age,cos(age*1.3+h1*17.0)*1.6)*st;
  float R=(1.1+(3.5+9.0*h2)*sqrt(u0))*(0.5+0.5*st);` + QUAD + `
  vec2 z=vec2(s*2.0-1.0,e*2.0-1.0);
  float an=h2*6.283+age*(h3-0.5);
  vec2 g=vec2(z.x*cos(an)-z.y*sin(an),z.x*sin(an)+z.y*cos(an));
  vec3 wl=p+(u.cx.xyz*g.x+u.cy.xyz*g.y)*R;
  o.uv=z;
  o.w=wl;
  o.k=vec3(st*min(u0*9.0,1.0)*(1.0-u0)*(1.0-u0)*(0.20+0.22*h1)*smoothstep(1.5,9.0,length(p-u.cam.xyz)),h1,h4);
  o.pos=u.vp*vec4(wl,1.0);
  if(st<0.01){ o.pos=vec4(2.0,2.0,2.0,1.0); }
}`,
  fs: `
void fs(){
  float r=dot(i.uv,i.uv);
  float n=N4(i.uv*0.11+vec2(i.k.y*7.3,i.k.z*3.1)).b*0.6+N4(i.uv*0.34+vec2(i.k.z*2.3,i.k.y*5.7)).b*0.4;
  float a=smoothstep(0.25,0.95,(1.0-r)*0.80+(n-0.5)*1.25)*sat((1.0-r)*2.2)*i.k.x;
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  float f=pow(sat(dot(V,u.sun.xyz)*0.5+0.5),3.0);
  vec3 c=u.amb.xyz*0.85+u.sunc.xyz*u.sun.w*(0.26+0.75*f);
  vec4 A=air(i.w,V,D);
  c=c*A.a+A.rgb;
  o.col=vec4(tone(c)*a,a);
}` };

/* ── 7. 눈송이: 카메라를 둘러싼 상자 안을 바람 따라 되돌아 흐른다 ── */
var FLAKE = {
  vary: [['uv', 'vec2'], ['k', 'float']],
  vs: `
void vs(){
  float id=float(iid);
  float far=step(0.45,fract(id*0.618034));
  float B=mix(13.0,46.0,far);
  vec3 h=vec3(hash1(vec2(id,1.7)),hash1(vec2(id,5.3)),hash1(vec2(id,9.1)));
  float h4=hash1(vec2(id,15.1));
  vec3 c0=u.cam.xyz-floor(u.cam.xyz/B)*B;
  vec3 dr=u.flk.xyz*(0.78+0.44*h4)+vec3(sin(u.cam.w*1.9+h.x*40.0),sin(u.cam.w*1.3+h.y*40.0),cos(u.cam.w*1.6+h.z*40.0))*0.35;
  vec3 q=(fract(h+(dr-c0)/B)-vec3(0.5,0.5,0.5))*B;
  float D=length(q);
  vec3 sv=u.vel.xyz*u.vel.w*(0.78+0.44*h4);` + QUAD + `
  float sz=mix(0.0055,0.013,h4*h4);
  float sl=length(sv);
  vec3 ax=mix(u.cy.xyz,sv/max(sl,0.0001),smoothstep(0.0,0.02,sl));
  vec3 sd=normalize(cross(ax,q/max(D,0.001))+u.cx.xyz*0.0001);
  float wd=max(sz,D*u.res.z*0.9);
  vec3 p=u.cam.xyz+q+sd*(s*2.0-1.0)*wd+ax*((e*2.0-1.0)*wd+(e-0.5)*sl);
  o.uv=vec2(s*2.0-1.0,(e*2.0-1.0));
  float fl=(1.0-smoothstep(0.34,0.5,max(abs(q.x),max(abs(q.y),abs(q.z)))/B));
  o.k=fl*smoothstep(0.55,1.9,D)*(sz/wd)*(wd*2.0/(wd*2.0+sl*0.30))*u.flk.w*(2.6+1.6*far);
  o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `
void fs(){
  float a=sat((1.0-i.uv.x*i.uv.x)*(1.0-pow(abs(i.uv.y),4.0)))*min(i.k,0.85);
  vec3 c=u.amb.xyz*2.10+u.sunc.xyz*u.sun.w*0.42+lampc(u.cam.xyz+u.cz.xyz*2.0,u.cy.xyz)*0.5;
  o.col=vec4(tone(c)*a,a);
}` };

/* ── 8. 등불의 번진 빛 ── */
var GLOW = {
  vary: [['uv', 'vec2'], ['k', 'float']],
  vs: `
void vs(){` + QUAD + `
  vec2 z=vec2(s*2.0-1.0,e*2.0-1.0);
  vec3 V=u.lmp.xyz-u.cam.xyz;
  float D=length(V);
  float R=(0.55+1.9*float(iid))*min(1.0+u.fgl.w*8.0,2.2);
  vec3 p=u.lmp.xyz-V/D*min(0.35,D*0.3)+(u.cx.xyz*z.x+u.cy.xyz*z.y)*R;
  o.uv=z;
  o.k=u.lmp.w*mix(0.55,0.20,float(iid))*exp(-D*u.fgl.w*0.55)*smoothstep(0.4,1.6,D);
  o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `
void fs(){
  float r=length(i.uv);
  float a=pow(sat(1.0-r),2.6)*i.k;
  float n=N4(i.uv*0.16+vec2(u.cam.w*0.11,u.cam.w*0.04)).b;
  o.col=vec4(vec3(1.0,0.60,0.25)*a*(0.55+0.9*n),0.0);
}` };

/* ── 9. 렌즈 앞: 스치는 구름, 가장자리 어둠, 장면 넘김 ── */
var VEIL = {
  vary: [['uv', 'vec2']], vs: FULL,
  fs: `
void fs(){
  vec2 p=i.uv*vec2(u.cx.w/u.cy.w,1.0);
  float r=length(p);
  vec3 c=vec3(0.0,0.0,0.0);
  float a=0.0;
  if(u.pst.y>0.001){
    vec2 d=p/max(r,0.001);
    float l=log2(r+0.08);
    float n=N4L(vec2(d.x*0.42+d.y*0.17,l*0.30-u.pst.w)+vec2(0.0,d.y*0.31),0.5).b*0.62+N4L(vec2(d.y*0.90-d.x*0.33,l*0.62-u.pst.w*1.7),1.0).b*0.38;
    float k=smoothstep(0.34,0.72,n)*u.pst.y*(0.35+0.65*smoothstep(0.05,0.9,r));
    vec3 v=normalize(u.cz.xyz+u.cx.xyz*i.uv.x*u.cx.w+u.cy.xyz*i.uv.y*u.cy.w);
    c=tone(u.fgc.xyz*(0.62+0.75*smoothstep(0.35,0.70,n))*(0.85+0.35*sat(v.y+0.3))+u.sunc.xyz*u.sun.w*0.20*pow(mie(v),4.0))*k;
    a=k;
  }
  float vg=u.pst.x*smoothstep(0.55,1.9,r);
  c=c*(1.0-vg);
  a=a+(1.0-a)*vg;
  c=c*(1.0-u.pst.z);
  a=a+(1.0-a)*u.pst.z;
  o.col=vec4(c,a);
}` };

/* ═ 옮기기 ═ */
var GT = { float: 'f32', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', mat4: 'mat4x4f', int: 'i32', bool: 'bool' };
var TY = 'float|vec2|vec3|vec4|mat4|int|bool';
function strip(s) { return s.replace(/\/\*[\s\S]*?\*\//g, ''); }
function wgslBody(s) {
  return strip(s)
    .replace(new RegExp('(^|\\n)(' + TY + ') (\\w+)\\(([^)]*)\\)\\s*\\{', 'g'), function (_, a, t, n, p) {
      return a + 'fn ' + n + '(' + (p.trim() ? p.split(',').map(function (x) { var q = x.trim().split(' '); return q[1] + ':' + GT[q[0]]; }).join(',') : '') + ')->' + GT[t] + '{'; })
    .replace(new RegExp('const (' + TY + ') (\\w+)=', 'g'), function (_, t, n) { return 'const ' + n + ':' + GT[t] + '='; })
    .replace(/for\(int (\w+)=/g, 'for(var $1:i32=')
    .replace(new RegExp('(^|[;{}\\s])(' + TY + ') (\\w+)(?=[=;])', 'g'), function (_, a, t, n) { return a + 'var ' + n + ':' + GT[t]; })
    .replace(/\bvec([234])\(/g, 'vec$1f(').replace(/\bmat4\(/g, 'mat4x4f(').replace(/\bfloat\(/g, 'f32(').replace(/\bint\(/g, 'i32(');
}
function defs(s, D) { return s.replace(/\bNC\b/g, D.NC); }
function toWGSL(S, D) {
  var body = function (s) { return wgslBody(defs(s, D)).replace(/void (vs|fs)\(\)\{/, '@@$1{'); };
  var h = 'diagnostic(off,derivative_uniformity);\nstruct UB{' + UBO.map(function (x) { return x[0] + ':' + (x[2] ? 'array<' + GT[x[1]] + ',' + x[2] + '>' : GT[x[1]]); }).join(',') + '}\n' +
    '@group(0) @binding(0) var<uniform> u:UB;@group(0) @binding(1) var tN:texture_2d<f32>;@group(0) @binding(2) var sN:sampler;@group(0) @binding(3) var tM:texture_2d_array<f32>;@group(0) @binding(4) var tQ:texture_2d_array<f32>;@group(0) @binding(5) var sM:sampler;@group(0) @binding(6) var tH:texture_2d_array<f32>;@group(0) @binding(7) var tS:texture_depth_2d;@group(0) @binding(8) var sS:sampler_comparison;@group(0) @binding(9) var tD:texture_2d<f32>;\n' +
    'fn N4L(p:vec2f,l:f32)->vec4f{return textureSampleLevel(tN,sN,p,l);}\nfn D4L(p:vec2f,l:f32)->vec4f{return textureSampleLevel(tD,sN,p,l);}\nfn TM(p:vec2f,k:i32,l:f32)->vec4f{return textureSampleLevel(tM,sM,p,k,l);}\nfn TQ(p:vec2f,k:i32,l:f32)->vec4f{return textureSampleLevel(tQ,sM,p,k,l);}\nfn HX(x:i32,y:i32,k:i32)->f32{return textureLoad(tH,vec2i(x,y),k,0).x;}\nfn HM(x:i32,y:i32,k:i32,m:i32)->f32{return textureLoad(tH,vec2i(x,y),k,m).x;}\n' +
    'fn SH4(p:vec2f,z:f32)->f32{return textureSampleCompareLevel(tS,sS,vec2f(p.x,1.0-p.y),z);}\nfn SZ(z:f32)->f32{return z;}\n';
  if (S.attr) h += 'struct A{' + S.attr.map(function (x, i) { return '@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join(',') + '}\n';
  h += 'struct V{@builtin(position) pos:vec4f' + S.vary.map(function (x, i) { return ',@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join('') + '}\nstruct F{@location(0) col:vec4f' + (S.depth ? ',@builtin(frag_depth) dep:f32' : '') + '}\n';
  var vs = body(S.vs).replace('@@vs{', '@vertex fn vs(' + (S.attr ? 'a:A,' : '') + '@builtin(vertex_index) vi_:u32,@builtin(instance_index) ii_:u32)->V{var o:V;let vid=i32(vi_);let iid=i32(ii_);').replace(/\}\s*$/, 'return o;}');
  var fs = S.fs ? 'fn N4(p:vec2f)->vec4f{return textureSample(tN,sN,p);}\n' + body(S.fs).replace('@@fs{', '@fragment fn fs(i:V)->F{var o:F;').replace(/\}\s*$/, 'return o;}') : '';
  return h + (S.bare ? '' : body(COMMON)) + vs + '\n' + fs;
}
function toGLSL(S, D) {
  var h = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\nlayout(std140) uniform UB{' + UBO.map(function (x) { return x[1] + ' ' + x[0] + (x[2] ? '[' + x[2] + ']' : '') + ';'; }).join('') + '} u;\n';
  var tex = 'uniform sampler2D tN;uniform sampler2DArray tM;uniform sampler2DArray tQ;uniform sampler2DArray tH;uniform sampler2DShadow tS;uniform sampler2D tD;\n' +
    'vec4 N4L(vec2 p,float l){return textureLod(tN,p,l);}\nvec4 D4L(vec2 p,float l){return textureLod(tD,p,l);}\nvec4 TM(vec2 p,int k,float l){return textureLod(tM,vec3(p,float(k)),l);}\nvec4 TQ(vec2 p,int k,float l){return textureLod(tQ,vec3(p,float(k)),l);}\nfloat HX(int x,int y,int k){return texelFetch(tH,ivec3(x,y,k),0).r;}\nfloat HM(int x,int y,int k,int m){return texelFetch(tH,ivec3(x,y,k),m).r;}\nfloat SH4(vec2 p,float z){return texture(tS,vec3(p,z));}\nfloat SZ(float z){return z*0.5+0.5;}\n';
  var vy = function (d) { return S.vary.map(function (x) { return d + ' ' + x[1] + ' v_' + x[0] + ';'; }).join(''); };
  var vs = defs(strip(S.vs), D).replace('void vs()', 'void main()').replace(/\bo\.pos\b/g, 'gl_Position').replace(/\bo\.(\w+)/g, 'v_$1').replace(/\ba\.(\w+)/g, function (m, n) { return S.attr && S.attr.some(function (x) { return x[0] === n; }) ? 'a_' + n : m; }).replace(/\bvid\b/g, 'gl_VertexID').replace(/\biid\b/g, 'gl_InstanceID');
  var fs = S.fs ? defs(strip(S.fs), D).replace('void fs()', 'void main()').replace(/\bo\.col\b/g, 'outc').replace(/\bo\.dep\b/g, 'gl_FragDepth').replace(/\bi\.(\w+)/g, 'v_$1') : 'void main(){}';
  return {
    vs: h + tex + (S.attr || []).map(function (x, i) { return 'layout(location=' + i + ') in ' + x[1] + ' a_' + x[0] + ';'; }).join('') + vy('out') + (S.bare ? '' : strip(COMMON)) + vs,
    fs: h + tex + 'vec4 N4(vec2 p){return texture(tN,p);}\n' + vy('in') + 'out vec4 outc;' + (S.bare ? '' : strip(COMMON)) + fs
  };
}
/* ── 발밑의 눈가루: 디딘 순간 낮게 퍼졌다가 가라앉는다 ── */
var PUFF = { vary: PLUME.vary, vs: `
void vs(){
  int k=iid/14;
  float id=float(iid);
  float h1=hash1(vec2(id,2.3));
  float h2=hash1(vec2(id,8.1));
  float h3=hash1(vec2(id,15.7));
  vec4 e0=u.puf[k];
  float ag=max(e0.w,0.0);
  float di=h1*6.283;
  float sp=(0.10+0.26*h2)*(1.0-exp(-ag*3.0));
  vec3 p=e0.xyz+vec3(cos(di)*sp+u.wnd.x*ag*ag*0.45,0.02+(0.10+0.30*h3)*ag*(1.5-ag*1.2),sin(di)*sp+u.wnd.y*ag*ag*0.45);
  float R=(0.045+0.105*h2)*(0.6+1.7*ag);` + QUAD + `
  vec2 z=vec2(s*2.0-1.0,e*2.0-1.0);
  vec3 wl=p+(u.cx.xyz*z.x+u.cy.xyz*z.y)*R;
  o.uv=z;
  o.w=wl;
  o.k=vec3(min(ag*14.0,1.0)*(1.0-ag)*(1.0-ag)*(0.55+0.40*h3),h1,h2);
  o.pos=u.vp*vec4(wl,1.0);
  if(e0.w<0.0){ o.pos=vec4(2.0,2.0,2.0,1.0); }
}`, fs: PLUME.fs };
w.USAN_ALPINE_SHADERS = { UBO: UBO, LAND: LAND, SKY: SKY, CLOUD: CLOUD, FIG: FIG, CAST: CAST, ROPE: ROPE, PLUME: PLUME, PUFF: PUFF, FLAKE: FLAKE, GLOW: GLOW, VEIL: VEIL, toWGSL: toWGSL, toGLSL: toGLSL };
})(window);
