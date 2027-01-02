/* WebGL2 셰이더 조각. 면의 기울기는 '화면 한 칸에 높이가 얼마나 바뀌나'(um.g)로 모은 뒤 한 번에 법선으로 바꾼다.
   그래서 UV 나 접선이 없는 모형, 늘어난 모형, 인스턴스에도 그대로 쓴다 */
const f = (x, d = 5) => { const s = (+x).toFixed(d), t = s.includes('.') ? s : s + '.'; return t[0] === '-' ? `(${t})` : t; };
export const num = f, vec = (a, d) => `vec${a.length}(${a.map(x => f(x, d)).join(',')})`;

/* 아치 면의 자리를 곡선을 따라 편다. A = umArch(가로, 세로, 앞뒤, 반지름 + 안벽이면 100, 결만 돌릴 때는 음수), K = (홍예 폭, 홍예석 수, 안벽 돌의 깊이)
   q 는 (호를 따라 잰 길이, 기공점에서 바깥으로 잰 길이), cell 은 홍예석 한 장의 (높이, 폭), skin 은 몰딩의 앞뒤만큼 그림을 미는 값 */
const ARC = `
bool umArc(vec4 A,vec3 ax,vec3 ay,vec3 K,out vec2 q,out vec2 qx,out vec2 qy,out vec2 cell,out vec3 skin){
  float w=abs(A.w);q=qx=qy=vec2(0.);cell=vec2(1.);skin=vec3(0.);if(w<.01||A.y<=0.)return false;bool in_=w>100.;float r=in_?w-100.:w,d=max(length(A.xy),1e-3);if(!in_&&A.w>0.&&d>r+K.x)return false;
  float th=atan(A.x,A.y),rm=in_?r:r+K.x*.5;vec2 tx=vec2((A.y*ax.x-A.x*ax.y)/(d*d),dot(A.xy,ax.xy)/d),ty=vec2((A.y*ay.x-A.x*ay.y)/(d*d),dot(A.xy,ay.xy)/d);cell=vec2(in_?K.z:K.x,rm*3.14159265/K.y);
  q=vec2(th*rm+cell.y*.5,in_?-A.z:r+K.x-d);qx=vec2(tx.x*rm,in_?-ax.z:-tx.y);qy=vec2(ty.x*rm,in_?-ay.z:-ty.y);if(!in_)skin=vec3(A.z,ax.z,ay.z);return true;}`;

export const PARS = (q) => `
precision highp sampler2DArray;
uniform sampler2DArray umA,umB; uniform sampler2D umN; uniform float umUnit,umBump,umMacro;
varying vec3 vUmP,vUmG,vUmD;
struct Um{vec3 c;float h,r,ao,m;vec2 g;}; Um um;
float umH1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 umH3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
${q.manual ? `/* 비스듬한 면을 손으로 네 번 나눠 읽는다: textureGrad 의 비등방을 무시하는 그래픽 장치용 */
vec4 umG(sampler2DArray t,vec3 q,vec2 x,vec2 y){bool k=dot(x,x)>dot(y,y);vec2 M=k?x:y,m=k?y:x,g=M*.25;return(textureGrad(t,q+vec3(M*-.375,0.),g,m)+textureGrad(t,q+vec3(M*-.125,0.),g,m)+textureGrad(t,q+vec3(M*.125,0.),g,m)+textureGrad(t,q+vec3(M*.375,0.),g,m))*.25;}` : '#define umG textureGrad'}
/* 조각 섞기: 평면을 세모 그물로 나누고 그물점마다 그림을 다른 자리·각도로 읽는다. 높은 쪽이 이기게 섞어 흐려지지 않는다 */
void umHex(vec2 uv,vec2 dx,vec2 dy,float L,float turn,out vec4 a,out vec4 b){
  vec2 st=mat2(1.,0.,-.57735027,1.15470054)*uv*1.35,i=floor(st);vec3 t=vec3(fract(st),0.);t.z=1.-t.x-t.y;float s=step(0.,-t.z),k=2.*s-1.;
  vec3 w=vec3(-t.z*k,s-t.y*k,s-t.x*k);vec2 v[3];v[0]=i+s;v[1]=i+vec2(s,1.-s);v[2]=i+vec2(1.-s,s);w=w*w*w;w/=w.x+w.y+w.z;
  a=vec4(0.);b=vec4(0.);float W=0.;
  for(int j=0;j<3;j++){if(w[j]<.015)continue;vec3 h=umH3(v[j]);float A=(h.z-.5)*turn,c=cos(A),n=sin(A);mat2 R=mat2(c,n,-n,c);
    vec3 q=vec3(R*uv+h.xy,L);vec4 x=umG(umA,q,R*dx,R*dy),y=umG(umB,q,R*dx,R*dy);y.xy=(y.xy-.50196)*R+.50196;float g=w[j]*(.12+x.a*x.a);a+=x*g;b+=y*g;W+=g;}
  a/=W;b/=W;}
/* 한 방향에서 비춘 그림 한 겹을 um 에 더한다. q 는 m, tile 로 나눠 읽는다 */
void umTap(inout Um o,float w,vec2 q,vec2 qx,vec2 qy,float L,float tile,float rng,float turn,bool hex,bool metal){
  vec2 uv=q/tile,dx=qx/tile,dy=qy/tile;vec4 a,b;
  ${q.taps === 3 ? 'if(hex)umHex(uv,dx,dy,L,turn,a,b);else{a=umG(umA,vec3(uv,L),dx,dy);b=umG(umB,vec3(uv,L),dx,dy);}' : q.taps === 2 ? `/* 휴대폰용 반복 제거: 얼룩 그림으로 자리를 번갈아 밀고, 바뀌는 띠에서만 두 번 읽는다 */
  if(hex){float k=texture2D(umN,uv*.071+.19).r*9.,i=floor(k),f=smoothstep(.34,.66,k-i);vec2 o0=sin(vec2(3.1,7.3)*i),o1=sin(vec2(3.1,7.3)*(i+1.));
    if(f<.01||f>.99){vec3 u=vec3(uv+(f<.5?o0:o1),L);a=umG(umA,u,dx,dy);b=umG(umB,u,dx,dy);}
    else{vec4 a1=umG(umA,vec3(uv+o1,L),dx,dy);a=umG(umA,vec3(uv+o0,L),dx,dy);f=clamp((f-.5)*1.6+.5+(a1.a-a.a)*.8,0.,1.);a=mix(a,a1,f);b=mix(umG(umB,vec3(uv+o0,L),dx,dy),umG(umB,vec3(uv+o1,L),dx,dy),f);}}
  else{a=umG(umA,vec3(uv,L),dx,dy);b=umG(umB,vec3(uv,L),dx,dy);}` : `a=umG(umA,vec3(uv,L),dx,dy);b=umG(umB,vec3(uv,L),dx,dy);
  {vec3 m=umG(umA,vec3(uv*.2137+.37,L),dx*.2137,dy*.2137).rgb;float l=dot(m,vec3(.3,.6,.1));a.rgb*=hex?clamp(.55+.45*l/max(.02,dot(a.rgb,vec3(.3,.6,.1))*.5+l*.5),.7,1.3):1.;}`}
  vec2 s=(b.xy-.50196)*2.*rng;
  ${q.detail ? `{float fade=smoothstep(.012,.0015,length(dx)+length(dy));if(fade>.01){vec3 u=vec3(uv.yx*5.37+.21,L);vec4 x=umG(umA,u,dx.yx*5.37,dy.yx*5.37),y=umG(umB,u,dx.yx*5.37,dy.yx*5.37);a.rgb*=mix(1.,.72+.56*x.a,fade*.7);s+=(y.yx-.50196)*2.*rng*.42*fade;b.a*=mix(1.,y.a,fade*.4);}}` : ''}
  o.c+=a.rgb*w;o.h+=(metal?.5:a.a)*w;o.m+=(metal?a.a:0.)*w;o.r+=b.z*w;o.ao+=b.w*w;o.g+=vec2(dot(s,qx),dot(s,qy))*w;}
vec3 umW(vec3 n,float jit){vec3 w=pow(abs(n),vec3(${q.proj === 1 ? '3.' : '6.'}));
  ${q.proj === 1 ? 'w*=vec3(1.+jit,1.,1.-jit);float m=max(w.x,max(w.y,w.z));w=step(vec3(m),w);w.y*=1.-w.x;w.z*=(1.-w.x)*(1.-w.y);return w;' : q.proj === 2 ? 'w/=w.x+w.y+w.z;float m=min(w.x,min(w.y,w.z));w=max(w-m-.02,0.);return w/(w.x+w.y+w.z);' : 'return w/(w.x+w.y+w.z);'}}
/* 세 방향에서 비추기. flip: 결을 세워서 쓴다(기둥) */
void umSurf(inout Um o,float amt,vec3 p,vec3 px,vec3 py,vec3 w,float L,float tile,float rng,float turn,bool hex,bool metal,bool flip){
  if(w.x>.02)umTap(o,amt*w.x,flip?p.yz:vec2(p.z,-p.y),flip?px.yz:vec2(px.z,-px.y),flip?py.yz:vec2(py.z,-py.y),L,tile,rng,turn,hex,metal);
  if(w.y>.02)umTap(o,amt*w.y,flip?p.zx:p.xz,flip?px.zx:px.xz,flip?py.zx:py.xz,L,tile,rng,turn,hex,metal);
  if(w.z>.02)umTap(o,amt*w.z,flip?p.yx:vec2(p.x,-p.y),flip?px.yx:vec2(px.x,-px.y),flip?py.yx:vec2(py.x,-py.y),L,tile,rng,turn,hex,metal);}
${q.arch ? ARC : ''}
/* 벽돌·마름돌·널: 가장 가까운 줄눈까지의 거리로 깎는다. a=(h,w,gap,deep) b=(round,jit,vary,shift). 돌려주는 값 = (돌마다 다른 수 둘, 줄눈) */
vec3 umLay(vec2 q,vec2 qx,vec2 qy,vec4 a,vec4 b,inout vec2 g){
  vec2 wob=(texture2D(umN,q*.23).rg-.5)*min(.022,min(a.x,a.y)*.07);vec2 p=q+wob;float y=p.y/a.x,r=floor(y),x=p.x/a.y+r*b.w+umH1(vec2(r,7.))*b.y,i=floor(x);
  float l=i+b.y*(umH1(vec2(i,r))-.5)*.9,R=i+1.+b.y*(umH1(vec2(i+1.,r))-.5)*.9;if(x<l){i-=1.;R=l;l=i+b.y*(umH1(vec2(i,r))-.5)*.9;}else if(x>R){i+=1.;l=R;R=i+1.+b.y*(umH1(vec2(i+1.,r))-.5)*.9;}
  float ex=min(x-l,R-x)*a.y,ey=min(y-r,1.-y+r)*a.x,pxl=max(length(qx),length(qy)),j=a.z*.5,e=b.x+pxl*.7;
  float kx=clamp((ex-j)/e,0.,1.),ky=clamp((ey-j)/e,0.,1.),fade=clamp(1.6-pxl/(a.z+b.x*.5),0.,1.);
  vec2 dir=vec2(x-l<R-x?1.:-1.,y-r<.5?1.:-1.);vec2 s=dir*vec2(ex>j?(1.-kx)*(1.-kx):0.,ey>j?(1.-ky)*(1.-ky):0.)*3.*a.w/e*fade;s=s/(1.+length(s)*.6);g+=vec2(dot(s,qx),dot(s,qy));
  float joint=(1.-smoothstep(j*.55,j*1.15+pxl,min(ex,ey)))*clamp(a.z*1.6/pxl,0.,1.);return vec3(umH1(vec2(i,r)+3.7),umH1(vec2(i,r)+91.3),joint);}
`;

/* 정점: 놓인 크기를 곱한 자리(m). space 가 'object' 면 모형을 따라다니고 'world' 면 땅에 붙는다 */
export const VERT = (o) => `{
  ${o.skin ? 'vec3 umO=position,umV=normal;' : 'vec3 umO=position,umV=normal;'}mat4 umM=modelMatrix;
  #ifdef USE_INSTANCING
  umM=modelMatrix*instanceMatrix;
  #endif
  vec3 umS=vec3(length(umM[0].xyz),length(umM[1].xyz),length(umM[2].xyz));
  vUmG=(umM*vec4(umO,1.)).xyz*umUnit;
  ${o.space === 'object' ? 'vUmP=umO*umS*umUnit+fract(umM[3].xyz*.137)*float(' + (o.scatter ? 7 : 0) + ');vUmD=umV;' : 'vUmP=vUmG;vUmD=normalize(mat3(umM)*(umV/max(umS*umS,vec3(1e-9))));'}
}`;

export const NORMAL = `
{vec3 umX=dFdx(-vViewPosition),umY=dFdy(-vViewPosition),R1=cross(umY,normal),R2=cross(normal,umX);float det=dot(umX,R1);vec2 g=um.g*umBump/umUnit;
 vec3 q=abs(det)*normal-sign(det)*(g.x*R1+g.y*R2);float l=dot(q,q);if(l>1e-20)normal=q*inversesqrt(l);}`;
