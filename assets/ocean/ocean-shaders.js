/* 우산노트 바다 엔진(Ocean Engine) v1.0 · 셰이더 한 벌 (2027-01-01)
   specials/storm-sea/shaders.js 에서 갈라져 나왔다. 더한 것: 날씨(u.mo.x: 1 폭풍 ~ 0 노을), 해와 노을 하늘, 배 네 척까지, 길게 남는 흰 항적
   아래 글은 GLSL ES 3.0 의 좁은 부분만 쓴다. WebGL2 는 그대로, WebGPU 는 toWGSL() 이 WGSL 로 옮겨 같은 장면을 그린다.
   지켜야 할 것: 변수는 한 줄에 하나씩 선언, if·for 는 반드시 { }, 삼항 연산자와 스위즐 대입(a.xy=…) 금지, 매개변수에 다시 대입 금지,
                smoothstep 은 작은 값부터, 음수의 pow 금지(NaN → 검은 화면) */
(function (w) {
'use strict';
var NG = 8;                                   /* 정점을 움직이는 거스트너 파도 수. engine.js 의 WAVES 와 같다 */

/* 한 프레임의 모든 값. std140 = 모두 vec4 / mat4 */
var UBO = [
  ['vp', 'mat4'], ['sh', 'mat4', 4], ['smat', 'mat4'],
  ['cam', 'vec4'],      /* 카메라 자리, 시간 */
  ['cx', 'vec4'], ['cy', 'vec4'], ['cz', 'vec4'],   /* 카메라 오른쪽(w=가로 화각), 위(w=세로 화각), 앞 */
  ['res', 'vec4'],      /* 화면 폭·높이, 픽셀 한 칸의 각도 */
  ['sky', 'vec4'],      /* 구름 그림의 폭·높이 */
  ['key', 'vec4'],      /* 구름 틈 빛 방향, 세기 */
  ['fl', 'vec4'],       /* 번개 방향, 세기 */
  ['fb', 'vec4'],       /* 번개가 친 구름 속 자리, 그림자 쪽(0 틈 빛 · 1 번개) */
  ['par', 'vec4'],      /* 파도 0~1.5, 바람 0~1, 비 0~1, 가장 높은 물마루 */
  ['wnd', 'vec4'],      /* 바람 방향 xz, 흐른 거리 xz(배가 나아간 만큼) */
  ['hul', 'vec4', 4],   /* 배마다: 자리 xz, 방위 sin cos */
  ['mo', 'vec4'],       /* 날씨(1 폭풍 · 0 노을), 구름이 걷힌 정도, 항적 세기, 배의 수 */
  ['kc', 'vec4'],       /* 해(구름 틈 빛)의 색, 해 둥근 면의 세기 */
  ['lmp', 'vec4'],      /* 선미 등불 자리, 세기 */
  ['grd', 'vec4'],      /* 바다 격자: 꼭짓점 xz, 반각, 바깥 반지름 */
  ['wv', 'vec4', 16], ['wp', 'vec4', 16]            /* 파도: 방향 xz·k·진폭 / 위상·뾰족함 */
];

var COMMON = `
const float PI=3.14159265;
float sat(float x){ return clamp(x,0.0,1.0); }
float hash1(vec2 p){ vec3 q=fract(vec3(p.x,p.y,p.x)*0.1031); vec3 r=q+vec3(dot(q,q.yzx+vec3(33.33,33.33,33.33))); return fract((r.x+r.y)*r.z); }
vec3 tone(vec3 c){ vec3 x=max(c,vec3(0.0,0.0,0.0))*1.18; vec3 y=(x*(x*2.51+vec3(0.03,0.03,0.03)))/(x*(x*2.43+vec3(0.59,0.59,0.59))+vec3(0.14,0.14,0.14)); return sqrt(sqrt(clamp(y,vec3(0.0,0.0,0.0),vec3(1.0,1.0,1.0)))*clamp(y,vec3(0.0,0.0,0.0),vec3(1.0,1.0,1.0))*0.35+clamp(y,vec3(0.0,0.0,0.0),vec3(1.0,1.0,1.0))*0.65); }
vec3 flc(){ return vec3(0.70,0.84,1.10)*u.fl.w; }
float azk(vec3 d){ vec2 q=normalize(d.xz+vec2(0.0001,0.0001)); return dot(q,normalize(u.key.xz))*0.5+0.5; }
vec3 hor(vec3 d){
  float a=azk(d);
  vec3 c=mix(vec3(0.030,0.044,0.054),vec3(0.118,0.150,0.156),a*a*a);
  c=c+vec3(0.62,0.63,0.53)*pow(a,18.0)*0.82*u.key.w;
  vec3 su=mix(vec3(0.120,0.104,0.158),vec3(0.50,0.205,0.098),pow(a,2.4));
  su=su+vec3(1.00,0.40,0.11)*pow(a,16.0)*0.62;
  c=mix(su,c,u.mo.x);
  float f=dot(normalize(d.xz+vec2(0.0001,0.0001)),normalize(u.fl.xz+vec2(0.0001,0.0001)))*0.5+0.5;
  return c+flc()*(0.012+0.115*pow(f,9.0));
}
vec3 zen(){ return mix(vec3(0.036,0.062,0.128),vec3(0.013,0.019,0.027),u.mo.x)+flc()*0.010; }
vec3 rose(float a,float y){ float q=(y-0.13)*7.5; return vec3(0.20,0.075,0.085)*exp(-q*q)*a*(1.0-u.mo.x); }
float cloudN(vec2 p){ return N4(p*0.00024+u.wnd.xy*u.cam.w*0.0011).b*0.60+N4(p*0.00092+u.wnd.xy*u.cam.w*0.0020+vec2(0.31,0.77)).b*0.40; }
vec3 skyFast(vec3 d){
  float y=max(d.y,0.0);
  vec3 h=hor(d);
  vec3 c=mix(h,zen(),1.0-exp(-y*mix(2.7,4.6,u.mo.x)));
  float t=430.0/max(y,0.03);
  float n=N4((d.xz*t)*0.00024+u.wnd.xy*u.cam.w*0.0011).b;
  float a=azk(d);
  c=c+rose(a,y);
  float cv=smoothstep(0.36+u.mo.y,0.62+u.mo.y,n)*smoothstep(0.02,0.16,y);
  vec3 cc=mix(vec3(0.044,0.056,0.066),vec3(0.012,0.016,0.022),cv)+vec3(0.20,0.19,0.15)*pow(a,9.0)*exp(-y*7.0)*(1.0-cv);
  vec3 cs=vec3(0.13,0.10,0.15)+u.kc.rgb*vec3(0.62,0.36,0.27)*pow(a,3.0);
  c=mix(mix(c,cs,cv*0.62),mix(c,cc,smoothstep(0.03,0.22,y)*0.85),u.mo.x);
  c=c+u.kc.rgb*u.kc.w*(0.55*pow(max(dot(d,u.key.xyz),0.0),70.0)+1.6*pow(max(dot(d,u.key.xyz),0.0),900.0));
  vec3 fp=normalize(u.fb.xyz-u.cam.xyz);
  return c+flc()*(0.018+0.80*pow(max(dot(d,fp),0.0),12.0))*(0.35+0.65*(1.0-cv));
}
vec3 fogged(vec3 c,vec3 v,float D){
  float k=mix(0.00030,0.00048,u.mo.x)+0.00055*u.par.z;
  float f=1.0-exp(-pow(D*k,1.35));
  return mix(c,hor(v),clamp(f,0.0,1.0));
}
float shadow(vec3 p,vec3 n){
  vec4 q=u.smat*vec4(p+n*0.22,1.0);
  vec2 s=q.xy*0.5+vec2(0.5,0.5);
  float e=max(abs(q.x),abs(q.y));
  if(e>0.985){ return 1.0; }
  float zz=SZ(q.z);
  if(zz>0.99){ return 1.0; }
  float z=zz-0.0016;
  float x=1.0/1024.0;
  float r=SH4(s+vec2(-0.9,-0.4)*x,z)+SH4(s+vec2(0.4,-0.9)*x,z)+SH4(s+vec2(0.9,0.4)*x,z)+SH4(s+vec2(-0.4,0.9)*x,z);
  return mix(r*0.25,1.0,max(smoothstep(0.9,0.985,e),smoothstep(0.55,0.97,zz)));
}
float dither(vec2 q){ return (hash1(q*vec2(1931.7,1117.3)+vec2(fract(u.cam.w)*17.0,3.0))-0.5)/160.0; }
`;

/* ── 1. 먹구름: 구름층을 여러 걸음으로 지나가며 쌓는다. 화면보다 작게 그려 늘린다 ── */
var SKY = {
  vary: [['uv', 'vec2']],
  vs: `void vs(){ float x=float((vid/2)*4)-1.0; float y=float((vid-(vid/2)*2)*4)-1.0; o.uv=vec2(x,y)*0.5+vec2(0.5,0.5); o.pos=vec4(x,y,0.5,1.0); }`,
  fs: `
float dens(vec3 q,float h){
  float n=cloudN(q.xz);
  float b=N4(q.xz*0.0037+vec2(h*0.21,0.13)+u.wnd.xy*u.cam.w*0.004).b;
  n=n*0.80+b*0.20;
  float pr=0.53-0.24*h+u.mo.y;
  return smoothstep(pr-0.05,pr+0.14,n);
}
void fs(){
  vec2 q=i.uv*2.0-vec2(1.0,1.0);
  vec3 d=normalize(u.cz.xyz+u.cx.xyz*q.x*u.cx.w+u.cy.xyz*q.y*u.cy.w);
  float y=max(d.y,0.0);
  float a=azk(d);
  vec3 hz=hor(d);
  vec3 c=mix(hz,zen(),1.0-exp(-y*mix(2.7,6.5,u.mo.x)))+rose(a,y);
  float sn=max(dot(d,u.key.xyz),0.0);
  c=c+u.kc.rgb*u.kc.w*(smoothstep(0.99962,0.99976,sn)*9.0+pow(sn,1400.0)*1.5+pow(sn,90.0)*0.34);
  if(d.y>0.004){
    float yy=max(d.y,0.035);
    float t0=400.0/yy;
    float dt=min(720.0/yy,1500.0+900.0*sat(1.0-d.y*2.5))/float(NS);
    vec2 px=floor(i.uv*u.sky.xy);
    vec2 pq=px-floor(px*0.25)*4.0;
    vec2 ph=floor(pq*0.5);
    float jt=fract(ph.x*0.5+ph.y*ph.y*0.75)*0.25+fract(pq.x*0.5+pq.y*pq.y*0.75);
    float T=1.0;
    vec3 L=vec3(0.0,0.0,0.0);
    vec3 fc=flc();
    for(int j=0;j<NS;j++){
      float s=t0+dt*(float(j)+jt);
      vec3 p=d*s;
      float h=(float(j)+jt)/float(NS);
      float m=dens(p,h);
      if(m>0.01){
        float m2=dens(p+vec3(u.key.x*230.0,0.0,u.key.z*230.0),h);
        float up=N4(p.xz*0.00092+vec2(0.07,0.02)+vec2(0.31,0.77)+u.wnd.xy*u.cam.w*0.0020).b;
        float li=exp(-m2*2.3);
        vec3 b=vec3(0.0085,0.0120,0.0165)+vec3(0.050,0.063,0.072)*h*h*(1.15-up)*(0.45+0.55*exp(-y*3.0));
        b=b+(vec3(0.13,0.145,0.138)+vec3(0.44,0.44,0.36)*pow(a,7.0)*exp(-y*3.0))*li*(0.06+0.60*a*a*a)*u.key.w*(0.09+0.91*exp(-y*7.0));
        float fd=length(p-u.fb.xyz);
        b=b+fc*(1.60*exp(-fd/380.0)+0.13*exp(-fd/1100.0)+0.005)*(0.40+0.60*exp(-m*1.2))*(0.55+0.9*(1.0-up));
        vec3 bs=vec3(0.070,0.060,0.105)*(0.65+0.5*h)+u.kc.rgb*vec3(0.95,0.52,0.36)*(li*(0.10+1.05*a*a*a)*(0.45+0.55*exp(-y*3.2))+0.06*a);
        b=mix(bs,b,u.mo.x);
        float al=1.0-exp(-m*dt*0.0190*mix(0.42,1.0,u.mo.x));
        b=mix(mix(zen()*1.6,hz,exp(-y*9.0)),b,exp(-s*0.00011));
        L=L+b*al*T;
        T=T*(1.0-al);
      }
    }
    float ed=smoothstep(0.004,0.075,d.y);
    c=mix(c,L+c*T,ed);
  }
  vec2 hd=normalize(d.xz+vec2(0.0001,0.0001));
  float sh=N4(vec2(hd.x*0.33+hd.y*0.21+y*0.10*u.wnd.x,y*0.05+0.2)).b*0.6+N4(vec2(hd.x*0.93-hd.y*0.71+y*0.24,0.6+y*0.02)).b*0.4;
  c=c*(1.0-(0.50*u.par.z)*smoothstep(0.36,0.72,sh)*exp(-y*8.0)*(1.0-0.55*pow(a,12.0)));
  o.col=vec4(sqrt(max(c,vec3(0.0,0.0,0.0))*0.25)+vec3(dither(i.uv))*0.5,1.0);
}` };

/* 구름 그림을 화면에 깐다 */
var BACK = {
  vary: [['uv', 'vec2']],
  vs: `void vs(){ float x=float((vid/2)*4)-1.0; float y=float((vid-(vid/2)*2)*4)-1.0; o.uv=vec2(x,y)*0.5+vec2(0.5,0.5); o.pos=vec4(x,y,0.99999,1.0); }`,
  fs: `void fs(){ vec2 e=vec2(1.25,1.25)/u.sky.xy; vec2 f=vec2(e.x,-e.y); vec3 s=SK4(i.uv).rgb*0.25+(SK4(i.uv+vec2(e.x,0.0)).rgb+SK4(i.uv-vec2(e.x,0.0)).rgb+SK4(i.uv+vec2(0.0,e.y)).rgb+SK4(i.uv-vec2(0.0,e.y)).rgb)*0.125+(SK4(i.uv+e).rgb+SK4(i.uv-e).rgb+SK4(i.uv+f).rgb+SK4(i.uv-f).rgb)*0.0625; vec3 c=s*s*4.0; o.col=vec4(tone(c)+vec3(dither(i.uv)),1.0); }` };

/* ── 2. 바다 ── */
var SEA = {
  attr: [['p', 'vec2']],
  vary: [['w', 'vec3'], ['p0', 'vec2']],
  vs: `
void vs(){
  float r=3.0+(exp(a.p.y*5.4)-1.0)/220.40*u.grd.w;
  float th=a.p.x*u.grd.z;
  vec2 f=normalize(u.cz.xz+vec2(0.00001,0.0));
  vec2 dr=f*cos(th)+vec2(-f.y,f.x)*sin(th);
  vec2 p=u.grd.xy+dr*r;
  float D=length(p-u.cam.xz);
  vec3 q=vec3(p.x,0.0,p.y);
  for(int j=0;j<${NG};j++){
    vec4 v=u.wv[j];
    float fd=1.0-smoothstep(LODN,LODF,D*v.z);
    if(fd>0.0){
      float g=v.z*dot(v.xy,p)-u.wp[j].x;
      float cg=cos(g)*u.wp[j].y*v.w*fd;
      q=q+vec3(v.x*cg,sin(g)*v.w*fd,v.y*cg);
    }
  }
  o.p0=p; o.w=q; o.pos=u.vp*vec4(q,1.0);
}`,
  fs: `
float hullOcc(vec3 w,vec3 r,int j){
  vec4 hl=u.hul[j];
  vec2 q=w.xz-hl.xy;
  vec3 lo=vec3(q.x*hl.w-q.y*hl.z,w.y-2.6,q.x*hl.z+q.y*hl.w)/vec3(5.2,8.4,22.0);
  vec3 rd=vec3(r.x*hl.w-r.z*hl.z,r.y,r.x*hl.z+r.z*hl.w)/vec3(5.2,8.4,22.0);
  float b=dot(lo,rd);
  float aa=dot(rd,rd);
  float t=max(-b/aa,0.0);
  vec3 n=lo+rd*t;
  return 1.0-smoothstep(0.62,1.12,length(n));
}
float ggx(float nh,float rg){ float a2=rg*rg; float k=nh*nh*(a2-1.0)+1.0; return a2/(PI*k*k); }
void fs(){
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec2 p=i.p0;
  float fp=max(length(fwidth(p))*0.7,0.0005);
  vec3 n=vec3(0.0,1.0,0.0);
  float xx=0.0; float zz=0.0; float xz=0.0;
  for(int j=0;j<${NG};j++){
    vec4 v=u.wv[j];
    float at=1.0-smoothstep(0.9,2.6,v.z*fp);
    float g=v.z*dot(v.xy,p)-u.wp[j].x;
    float wa=v.z*v.w*at;
    float s=sin(g);
    float cc=cos(g);
    float qs=u.wp[j].y*wa*s;
    n=n-vec3(v.x*wa*cc,qs,v.y*wa*cc);
    xx=xx+v.x*v.x*qs; zz=zz+v.y*v.y*qs; xz=xz+v.x*v.y*qs;
  }
  for(int j=${NG};j<${NG}+ND;j++){
    vec4 v=u.wv[j];
    float at=1.0-smoothstep(0.7,2.2,v.z*fp);
    if(at>0.0){
      float g=v.z*dot(v.xy,p)-u.wp[j].x+n.x*1.7+n.z*1.1;
      float e=exp(sin(g)-1.0)*v.z*v.w*at;
      n=n-vec3(v.x*e*cos(g)*1.6,0.0,v.y*e*cos(g)*1.6);
    }
  }
  float J=(1.0-xx)*(1.0-zz)-xz*xz;
  vec2 pw=p+u.wnd.zw;
  float tm=u.cam.w;
  vec2 wd=u.wnd.xy;
  vec2 wq=vec2(dot(pw,wd),dot(pw,vec2(-wd.y,wd.x)));
  vec4 r1=N4(wq*0.060+vec2(-tm*0.050,0.0));
  vec4 r2=N4(vec2(wq.x*0.8-wq.y*0.6,wq.x*0.6+wq.y*0.8)*0.147+vec2(-tm*0.080,tm*0.021));
  vec4 r3=N4(vec2(wq.x*0.6+wq.y*0.8,-wq.x*0.8+wq.y*0.6)*0.43+vec2(-tm*0.13,-tm*0.05));
  float gu=N4(wq*0.0031+vec2(-tm*0.012,0.0)).b;
  float rp=(0.34+0.60*u.par.y)*(0.45+1.1*gu);
  float f1=1.0-smoothstep(1.0,7.0,fp);
  float f3=1.0-smoothstep(0.06,0.60,fp);
  vec2 sl=(r1.xy-vec2(0.5,0.5))*0.62*f1+(r2.xy-vec2(0.5,0.5))*0.62*f1+(r3.xy-vec2(0.5,0.5))*0.38*f3;
  vec2 sw=wd*sl.x+vec2(-wd.y,wd.x)*sl.y;
  n=n-vec3(sw.x*rp,0.0,sw.y*rp);
  n=vec3(n.x,max(n.y,0.12),n.z);
  vec3 N=normalize(n);
  float nv=dot(N,-V);
  if(nv<0.03){ N=normalize(N-V*(0.03-nv)); nv=0.03; }
  vec3 R=reflect(V,N);
  R=normalize(vec3(R.x,abs(R.y)+0.02,R.z));
  float rough=clamp(0.10+0.12*u.par.y+0.16*smoothstep(0.2,6.0,fp),0.05,0.45);
  float F=0.022+0.978*pow(1.0-nv,5.0)*(1.0-0.55*rough);
  float occ=0.0;
  for(int j=0;j<4;j++){
    if(float(j)<u.mo.w){ occ=max(occ,hullOcc(i.w,R,j)); }
  }
  vec3 sk=skyFast(normalize(R+vec3(0.0,rough*0.28,0.0)));
  sk=mix(sk,vec3(0.012,0.012,0.012)+flc()*0.05,occ*0.92);

  float cr=sat(i.w.y/max(u.par.w,0.5)*0.62+0.28);
  vec3 K=u.key.xyz;
  vec3 kc=u.kc.rgb*u.key.w;
  vec3 fl=u.fl.xyz;
  vec3 fc=flc();
  float sd=1.0;
  vec2 hq=i.w.xz-u.hul[0].xy;
  if(dot(hq,hq)<6400.0){ sd=shadow(i.w,vec3(0.0,1.0,0.0)); }
  float sk1=mix(sd,1.0,u.fb.w);
  float sf=mix(1.0,sd,u.fb.w);
  float thin=pow(cr,2.2)*(0.35+0.65*(1.0-nv));
  float bk=pow(sat(dot(normalize(V.xz),normalize(K.xz))*0.5+0.5),3.0);
  float bf=pow(sat(dot(normalize(V.xz),normalize(fl.xz+vec2(0.0001,0.0001)))*0.5+0.5),2.0);
  vec3 body=mix(vec3(0.0080,0.0230,0.0360),vec3(0.0030,0.0105,0.0140),u.mo.x)*(0.75+0.7*cr)+vec3(0.007,0.036,0.036)*thin*(0.35+1.5*bk)*u.key.w*sk1*mix(0.16,1.0,u.mo.x);
  body=body+fc*(vec3(0.0015,0.008,0.011)+vec3(0.008,0.056,0.066)*thin*(0.25+1.5*bf))*sf;
  vec3 c=mix(body,sk,F);

  vec3 H=normalize(K-V);
  float g1=ggx(sat(dot(N,H)),rough)*(0.03+0.97*pow(1.0-sat(dot(K,H)),5.0));
  c=c+kc*min(g1,14.0)*mix(0.20,0.060,u.mo.x)*sat(dot(N,K)*3.0+0.2)*sk1*(1.0-occ);
  vec3 H2=normalize(fl-V);
  float g2=ggx(sat(dot(N,H2)),rough+0.06)*(0.03+0.97*pow(1.0-sat(dot(fl,H2)),5.0));
  c=c+fc*min(g2,16.0)*0.55*sat(dot(N,fl)*2.0+0.1)*sf*(1.0-occ);

  /* 물거품: 접히는 마루(J), 바람 줄무늬, 뱃전과 항적 */
  vec4 l1=N4(wq*0.085+vec2(-tm*0.012,0.0));
  vec4 l2=N4(vec2(wq.x*0.6-wq.y*0.8,wq.x*0.8+wq.y*0.6)*0.231);
  float lace=l1.a*0.58+l2.a*0.42;
  float st=N4(vec2(wq.x*0.0105-tm*0.004,wq.y*0.075)).b*N4(vec2(wq.x*0.024,wq.y*0.21)).b;
  float fj=1.0-smoothstep(0.22,0.86,J);
  float fo=fj*1.45*smoothstep(0.34,0.74,cr+0.25*gu);
  fo=fo+(0.55*smoothstep(0.42,0.95,cr)+0.42)*smoothstep(0.17,0.40,st)*u.par.y*sat(u.par.x*1.4);
  float nz=l1.b;
  for(int j=0;j<4;j++){
    if(float(j)<u.mo.w){
      vec4 hl=u.hul[j];
      vec2 q=(i.w.xz-hl.xy)*1.3636;
      vec2 hs=vec2(q.x*hl.w-q.y*hl.z,q.x*hl.z+q.y*hl.w);
      float zn=clamp(hs.y/30.0,-1.0,1.0);
      float hb=6.5*pow(max(1.0-pow(abs(zn),3.2),0.0),0.55);
      float dx=abs(hs.x)-hb;
      float inz=1.0-smoothstep(29.0,34.0,abs(hs.y));
      float ring=exp(-max(dx,0.0)*(0.42-0.16*nz))*inz*(0.75+0.55*nz);
      float bw=exp(-abs(dx-0.30*(hs.y+31.0)-0.8)*0.42)*smoothstep(-33.0,-27.0,hs.y)*exp(-max(hs.y+27.0,0.0)*0.040);
      float az=max(hs.y-27.0,0.0);
      float wk=exp(-pow(abs(hs.x)/(5.4+az*0.085),2.0))*exp(-az*mix(0.0042,0.0125,u.mo.x))*smoothstep(27.0,33.0,hs.y)*(0.55+0.6*nz);
      float arm=(abs(hs.x)-4.0-az*0.31)/(1.6+az*0.035);
      wk=wk+exp(-arm*arm)*exp(-az*0.0085)*smoothstep(27.0,40.0,hs.y)*(0.30+0.55*nz)*(1.0-u.mo.x)*0.75;
      fo=fo+(ring*1.05+bw*0.85)*mix(0.62,1.0,u.mo.x)+wk*u.mo.z;
    }
  }
  float k=smoothstep(1.02-fo*0.92,1.40-fo*0.62,lace+0.36);
  k=mix(k,sat(fo*0.42),smoothstep(0.6,4.5,fp));
  k=sat(k*sat(fo*2.2));
  float gr=0.62+0.38*l2.a+0.25*(r3.x-0.5);
  vec3 fa=mix(vec3(0.34,0.29,0.32),vec3(0.078,0.098,0.108),u.mo.x)*(0.55+0.45*N.y)+kc*vec3(0.30,0.29,0.26)*mix(1.5,1.0,u.mo.x)*(0.10+0.9*sat(dot(N,K)*1.4+0.18))*sk1*0.55;
  fa=fa+fc*(0.035+0.56*sat(dot(N,fl)*0.95+0.05))*sf;
  c=mix(c,fa*gr*(1.0-0.35*occ),k*0.94);

  vec3 lv=u.lmp.xyz-i.w;
  float ld=length(lv);
  vec3 lh=normalize(lv/ld-V);
  c=c+vec3(1.0,0.52,0.16)*u.lmp.w*(0.10*k+0.012+0.55*min(ggx(sat(dot(N,lh)),0.20),5.0)*(0.03+0.97*pow(1.0-sat(dot(lh,lv/ld)),5.0)))*sat(dot(N,lv/ld)+0.2)/(1.0+ld*ld*0.0065);

  c=fogged(c,V,D);
  o.col=vec4(tone(c)+vec3(dither(fract(i.w.xz*0.013))),1.0);
}` };

/* ── 3. 배 ── 재질 번호는 해전 v4 와 같다: 0 나무 1 돛 3 등불 5 깃발 8 도금 9 밧줄 10 갑판 11 쇠 12 칠 14 유리 18 활대 */
var SHIPV = `
vec3 shipPos(vec4 p,float m){
  vec3 q=p.xyz*(32767.0/32000.0);
  float tm=u.cam.w;
  if(m>0.5&&m<1.5){ float s=p.w*0.0062*(sin(tm*3.1+q.x*21.0+q.y*17.0)+0.6*sin(tm*7.3+q.y*41.0)*u.par.y); q=q+vec3(s*0.6,0.0,-s); }
  if(m>4.5&&m<5.5){ float s=p.w*(0.012*sin(p.w*13.0-tm*11.0)+0.006*sin(p.w*29.0-tm*19.0)); q=q+vec3(-s*0.75,s*0.5+0.010*p.w*sin(tm*2.3),-s*0.75); }
  return q;
}`;
var SHIP = {
  attr: [['p', 'vec4'], ['n', 'vec4'], ['c', 'vec4']],
  vary: [['w', 'vec3'], ['n', 'vec3'], ['c', 'vec4'], ['l', 'vec3'], ['m', 'float']],
  vs: SHIPV + `
void vs(){ float m=floor(a.n.w*31.75+0.5); vec3 q=shipPos(a.p,m); vec4 g=u.sh[iid]*vec4(q,1.0); o.w=g.xyz; o.n=normalize((u.sh[iid]*vec4(a.n.xyz,0.0)).xyz); o.c=a.c; o.l=q; o.m=m; o.pos=u.vp*g; }`,
  fs: `
void fs(){
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  vec3 N=normalize(i.n);
  if(dot(N,V)>0.0){ N=-N; }
  float m=floor(i.m+0.5);
  vec3 b=i.c.rgb*i.c.rgb*0.92;
  float ao=i.c.a;
  float cloth=0.0;
  float gl=0.34;
  vec4 t1=N4(vec2(i.l.z*7.0,i.l.y*9.0+i.l.x*5.0));
  vec4 t2=N4(vec2(i.l.z*2.1+i.l.x*3.0,i.l.y*31.0));
  float em=0.0;
  if(m<0.5||m>16.5||(m>9.5&&m<10.5)||(m>11.5&&m<12.5)){
    float pl=abs(fract(i.l.y*118.0)-0.5);
    if(m>9.5&&m<10.5){ pl=abs(fract(i.l.x*150.0)-0.5); }
    float ln=1.0-smoothstep(0.0,0.10,0.5-pl);
    b=b*(0.62+0.55*t1.b+0.30*(t2.b-0.5))*(1.0-0.42*ln*(1.0-smoothstep(130.0,260.0,D)));
    N=normalize(N+vec3(t1.x-0.5,t1.y-0.5,t2.x-0.5)*0.22);
    gl=0.26;
  }
  if(m>0.5&&m<1.5){
    cloth=1.0;
    float sm=abs(fract(i.l.x*46.0)-0.5);
    b=b*(0.62+0.24*t1.b)*(1.0-0.20*(1.0-smoothstep(0.0,0.06,0.5-sm)));
    b=b*mix(0.80,1.0,smoothstep(0.2,0.6,t1.a));
    N=normalize(N+vec3(t1.x-0.5,(t1.y-0.5)*0.6,t1.x-0.5)*0.30);
    gl=0.62;
  }
  if(m>4.5&&m<5.5){ cloth=1.0; gl=0.7; }
  if(m>2.5&&m<3.5){ em=5.2; }
  if(m>13.5&&m<14.5){ em=0.85; }
  if(m>7.5&&m<8.5){ gl=0.20; b=b*0.8; }
  if(m>8.5&&m<9.5){ b=vec3(0.016,0.014,0.012); gl=0.6; }
  if(m>10.5&&m<11.5){ gl=0.22; }
  float wet=smoothstep(-0.02,0.10,i.l.y);
  b=b*mix(0.55,0.80,wet);
  vec3 K=u.key.xyz;
  vec3 kc=u.kc.rgb*u.key.w;
  vec3 fl=u.fl.xyz;
  vec3 fc=flc();
  float s=shadow(i.w,N);
  float s1=mix(s,1.0,u.fb.w);
  float s2=mix(1.0,s,u.fb.w);
  float nk=dot(N,K);
  float nf=dot(N,fl);
  vec3 am=mix(mix(vec3(0.040,0.040,0.056),vec3(0.120,0.120,0.165),N.y*0.5+0.5),mix(vec3(0.010,0.018,0.021),vec3(0.060,0.076,0.086),N.y*0.5+0.5),u.mo.x)+hor(N)*0.42;
  vec3 c=b*am*ao*1.75;
  c=c+b*kc*(max(nk,0.0)*1.05*s1+cloth*max(-nk,0.0)*mix(0.62,0.42,u.mo.x));
  c=c+b*fc*(max(nf,0.0)*3.0*s2+cloth*max(-nf,0.0)*1.25+0.055*ao);
  vec3 R=reflect(V,N);
  float fr=0.035+0.70*pow(1.0-sat(dot(N,-V)),4.0);
  vec3 rs=mix(hor(R),zen()*2.0,sat(R.y*2.2));
  c=c+rs*fr*ao*(1.0-gl)*(1.0-cloth*0.85);
  float e=2.0/(gl*gl*gl*gl+0.002);
  c=c+kc*pow(sat(dot(R,K)),e*0.25)*0.55*(1.0-gl)*s1*(1.0-cloth*0.8);
  c=c+fc*pow(sat(dot(R,fl)),e*0.25)*2.6*(1.0-gl)*s2*(1.0-cloth*0.7);
  vec3 lv=u.lmp.xyz-i.w;
  float ld=length(lv);
  c=c+b*vec3(1.0,0.50,0.15)*u.lmp.w*2.6*sat(dot(N,lv/ld)*0.7+0.3)*ao/(1.0+ld*ld*0.055);
  c=c+vec3(1.0,0.50,0.15)*em*u.lmp.w;
  c=fogged(c,V,D);
  o.col=vec4(tone(c),1.0);
}` };
var CAST = { attr: SHIP.attr, vary: [], vs: SHIPV + `
void vs(){ float m=floor(a.n.w*31.75+0.5); vec3 q=shipPos(a.p,m); o.pos=u.smat*(u.sh[iid]*vec4(q,1.0)); }`, fs: null };

/* ── 4. 번개 줄기: 선분마다 네모 하나 ── */
var BOLT = {
  attr: [['q', 'vec4'], ['r', 'vec4']],
  vary: [['uv', 'vec2'], ['k', 'float']],
  vs: `
void vs(){
  float e=float(vid-(vid/2)*2);
  float s=float(vid/2);
  if(vid==3){ e=1.0; s=0.0; }
  if(vid==4){ e=0.0; s=1.0; }
  if(vid==5){ e=1.0; s=1.0; }
  if(vid==2){ e=0.0; s=1.0; }
  vec4 A=u.vp*vec4(a.q.xyz,1.0);
  vec4 B=u.vp*vec4(a.r.xyz,1.0);
  vec2 asp=vec2(u.res.x/u.res.y,1.0);
  vec2 dv=(B.xy/max(B.w,1.0)-A.xy/max(A.w,1.0))*asp;
  vec2 dn=normalize(dv+vec2(0.000001,0.0));
  vec4 P=A;
  if(e>0.5){ P=B; }
  float wd=max(a.q.w/max(P.w,1.0)*u.res.w,1.35/u.res.y)*9.0;
  vec2 ofs=(vec2(-dn.y,dn.x)*(s*2.0-1.0)+dn*(e*2.0-1.0)*0.35)*wd/asp;
  o.uv=vec2(s*2.0-1.0,e*2.0-1.0);
  o.k=a.r.w;
  o.pos=vec4(P.xy+ofs*P.w,P.z,P.w);
  if(A.w<1.0||B.w<1.0){ o.pos=vec4(0.0,0.0,-2.0,1.0); }
}`,
  fs: `void fs(){ float x=abs(i.uv.x); float g=exp(-x*x*90.0)*1.5+exp(-x*5.5)*0.22*(1.0-x); o.col=vec4(vec3(0.80,0.89,1.0)*g*i.k,0.0); }` };

/* ── 5. 빗줄기: 자리는 번호로 정하고 카메라 둘레 상자 안에서 되돌아온다 ── */
var RAIN = {
  vary: [['uv', 'vec2'], ['k', 'float']],
  vs: `
void vs(){
  float fi=float(iid);
  vec3 h=vec3(hash1(vec2(fi,1.7)),hash1(vec2(fi,9.2)),hash1(vec2(fi,23.1)));
  vec3 bx=vec3(64.0,46.0,64.0);
  float sp=0.85+0.35*hash1(vec2(fi,5.5));
  vec3 ve=vec3(u.wnd.x*(5.0+17.0*u.par.y),-24.0,u.wnd.y*(5.0+17.0*u.par.y))*sp;
  vec3 ce=u.cam.xyz+u.cz.xyz*27.0;
  vec3 q=h+ve*u.cam.w/bx-ce/bx;
  vec3 p=(fract(q)-vec3(0.5,0.5,0.5))*bx+ce;
  float e=float(vid-(vid/2)*2);
  float s=float(vid/2);
  if(vid==3){ e=1.0; s=0.0; }
  if(vid==4){ e=0.0; s=1.0; }
  if(vid==5){ e=1.0; s=1.0; }
  if(vid==2){ e=0.0; s=1.0; }
  vec3 tv=normalize(ve);
  vec3 vw=p-u.cam.xyz;
  float D=length(vw);
  vec3 sd=normalize(cross(tv,vw/D));
  float px=D*u.res.z;
  float wd=max(0.011,px*0.62);
  p=p+tv*(e-0.5)*(1.15+0.8*u.par.y)*sp+sd*(s-0.5)*wd*2.0;
  o.uv=vec2(s*2.0-1.0,e*2.0-1.0);
  o.k=min(0.011/(px*0.62),1.0)*smoothstep(1.2,5.0,D)*(1.0-smoothstep(38.0,58.0,D));
  o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `void fs(){ float a=(1.0-abs(i.uv.x))*(1.0-i.uv.y*i.uv.y)*i.k; vec3 c=vec3(0.30,0.35,0.37)*(0.55+0.45*u.key.w)+flc()*0.62; float t=a*(0.20+0.30*u.par.z); o.col=vec4(c*t,t*0.55); }` };

/* ── 6. 물보라 ── */
var MIST = {
  attr: [['q', 'vec4'], ['r', 'vec4']],
  vary: [['uv', 'vec2'], ['w', 'vec3'], ['k', 'vec2']],
  vs: `
void vs(){
  float e=float(vid-(vid/2)*2);
  float s=float(vid/2);
  if(vid==3){ e=1.0; s=0.0; }
  if(vid==4){ e=0.0; s=1.0; }
  if(vid==5){ e=1.0; s=1.0; }
  if(vid==2){ e=0.0; s=1.0; }
  vec2 q=vec2(s*2.0-1.0,e*2.0-1.0);
  float an=a.r.y*6.2831;
  vec2 g=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));
  vec2 vs2=vec2(dot(a.r.zw,u.cx.xz)*0.0,0.0);
  vec3 p=a.q.xyz+(u.cx.xyz*(g.x+vs2.x)+u.cy.xyz*g.y)*a.q.w;
  o.uv=q; o.w=p; o.k=vec2(a.r.x*smoothstep(2.0,9.0,length(a.q.xyz-u.cam.xyz)),a.r.y); o.pos=u.vp*vec4(p,1.0);
}`,
  fs: `
void fs(){
  float r=dot(i.uv,i.uv);
  vec4 n=N4(i.uv*0.105+vec2(i.k.y*7.3,i.k.y*3.1));
  vec4 n2=N4(i.uv*0.31+vec2(i.k.y*2.3,i.k.y*5.7));
  float a=smoothstep(0.30,0.80,(1.0-r)*0.72+(n.b-0.5)*0.75+(n2.a-0.5)*0.40)*sat((1.0-r)*2.4)*i.k.x;
  vec3 V=i.w-u.cam.xyz;
  float D=length(V);
  V=V/D;
  float fk=pow(sat(dot(V,u.key.xyz)*0.5+0.5),4.0);
  float ff=pow(sat(dot(V,u.fl.xyz)*0.5+0.5),2.0);
  vec3 c=mix(vec3(0.30,0.26,0.29),vec3(0.105,0.130,0.142),u.mo.x)+u.kc.rgb*u.key.w*(0.05+0.34*fk)+flc()*(0.30+0.60*ff);
  c=fogged(c,V,D);
  o.col=vec4(tone(c)*a,a);
}` };

/* ═ 옮기기 ═ */
var GT = { float: 'f32', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', mat2: 'mat2x2f', mat3: 'mat3x3f', mat4: 'mat4x4f', int: 'i32', bool: 'bool' };
var TY = 'float|vec2|vec3|vec4|mat2|mat3|mat4|int|bool';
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
function defs(s, D) { return s.replace(/\b(NS|ND|LODN|LODF)\b/g, function (k) { return D[k]; }); }

function toWGSL(S, D) {
  var body = function (s) { return wgslBody(defs(s, D)).replace(/void (vs|fs)\(\)\{/, '@@$1{'); };
  var h = 'diagnostic(off,derivative_uniformity);\nstruct UB{' + UBO.map(function (x) { return x[0] + ':' + (x[2] ? 'array<' + GT[x[1]] + ',' + x[2] + '>' : GT[x[1]]); }).join(',') + '}\n' +
    '@group(0) @binding(0) var<uniform> u:UB;@group(0) @binding(1) var tN:texture_2d<f32>;@group(0) @binding(2) var sN:sampler;@group(0) @binding(3) var tK:texture_2d<f32>;@group(0) @binding(4) var tS:texture_depth_2d;@group(0) @binding(5) var sS:sampler_comparison;@group(0) @binding(6) var sK:sampler;\n' +
    'fn N4(p:vec2f)->vec4f{return textureSample(tN,sN,p);}\nfn SK4(p:vec2f)->vec4f{return textureSampleLevel(tK,sK,vec2f(p.x,1.0-p.y),0.0);}\nfn SH4(p:vec2f,z:f32)->f32{return textureSampleCompareLevel(tS,sS,vec2f(p.x,1.0-p.y),z);}\nfn SZ(z:f32)->f32{return z;}\n';
  if (S.attr) h += 'struct A{' + S.attr.map(function (x, i) { return '@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join(',') + '}\n';
  h += 'struct V{@builtin(position) pos:vec4f' + S.vary.map(function (x, i) { return ',@location(' + i + ') ' + x[0] + ':' + GT[x[1]]; }).join('') + '}\nstruct F{@location(0) col:vec4f}\n';
  var vs = body(S.vs).replace('@@vs{', '@vertex fn vs(' + (S.attr ? 'a:A,' : '') + '@builtin(vertex_index) vi_:u32,@builtin(instance_index) ii_:u32)->V{var o:V;let vid=i32(vi_);let iid=i32(ii_);').replace(/\}\s*$/, 'return o;}');
  var fs = S.fs ? body(S.fs).replace('@@fs{', '@fragment fn fs(i:V)->F{var o:F;').replace(/\}\s*$/, 'return o;}') : '';
  return h + body(COMMON) + vs + '\n' + fs;
}
function toGLSL(S, D) {
  var h = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\nlayout(std140) uniform UB{' + UBO.map(function (x) { return x[1] + ' ' + x[0] + (x[2] ? '[' + x[2] + ']' : '') + ';'; }).join('') + '} u;\n';
  var tex = 'uniform sampler2D tN;uniform sampler2D tK;uniform sampler2DShadow tS;\nvec4 N4(vec2 p){return texture(tN,p);}\nvec4 SK4(vec2 p){return textureLod(tK,p,0.0);}\nfloat SH4(vec2 p,float z){return texture(tS,vec3(p,z));}\nfloat SZ(float z){return z*0.5+0.5;}\n';
  var vy = function (d) { return S.vary.map(function (x) { return d + ' ' + x[1] + ' v_' + x[0] + ';'; }).join(''); };
  var vs = defs(strip(S.vs), D).replace('void vs()', 'void main()').replace(/\bo\.pos\b/g, 'gl_Position').replace(/\bo\.(\w+)/g, 'v_$1').replace(/\ba\.(\w+)/g, function (m, n) { return S.attr && S.attr.some(function (x) { return x[0] === n; }) ? 'a_' + n : m; }).replace(/\bvid\b/g, 'gl_VertexID').replace(/\biid\b/g, 'gl_InstanceID');
  var fs = S.fs ? defs(strip(S.fs), D).replace('void fs()', 'void main()').replace(/\bo\.col\b/g, 'outc').replace(/\bi\.(\w+)/g, 'v_$1') : 'void main(){}';
  return {
    vs: h + tex + (S.attr || []).map(function (x, i) { return 'layout(location=' + i + ') in ' + x[1] + ' a_' + x[0] + ';'; }).join('') + vy('out') + strip(COMMON) + vs,
    fs: h + tex + vy('in') + 'out vec4 outc;' + strip(COMMON) + fs
  };
}
w.OCEAN_SHADERS = { NG: NG, UBO: UBO, SKY: SKY, BACK: BACK, SEA: SEA, SHIP: SHIP, CAST: CAST, BOLT: BOLT, RAIN: RAIN, MIST: MIST, toWGSL: toWGSL, toGLSL: toGLSL };
})(window);
