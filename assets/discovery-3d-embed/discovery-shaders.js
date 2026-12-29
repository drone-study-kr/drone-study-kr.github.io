/* 우산노트 대항해시대 3D — WebGL 셰이더 묶음 (discovery-3d.html 의 셰이더 정의를 그대로 옮김 · 2026-12-29)
   출처: discovery-3d.html (var HEAD … var SH={…};) — 셰이더 문법·상수·룩은 한 글자도 바꾸지 않음 */
(function(){
var HEAD='#version 300 es\nprecision highp float;precision highp int;\n';
var CAMU='float vz(float a);'+'uniform vec4 uGy;/* stillness, colour kept */vec3 gy(vec3 k,float keep){float l=dot(k,vec3(.30,.55,.15));k=mix(vec3(l),k,uGy.y)*mix(.76,1.,uGy.y);return mix(k,l*vec3(.80,.86,1.)*.74,uGy.x*(1.-keep));}\n'+
'uniform vec3 uE,uR,uU,uF,uS;uniform vec2 uTan;uniform float uT;\n'+
'vec4 proj(vec3 P){vec3 v=P-uE;return vec4(dot(v,uR)/uTan.x,dot(v,uU)/uTan.y,0.,dot(v,uF));}\n'+
'float vz(float a){return min(a,(length(uE)-1.)*.45);}\n'+
'vec3 sph(vec2 l){vec2 r=radians(l);float c=cos(r.y);return vec3(c*sin(r.x),sin(r.y),c*cos(r.x));}\n'+
'vec2 geo(vec3 n){return degrees(vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.))));}\n'+
'float day(vec3 n){return mix(.07,1.,smoothstep(-.05,.98,dot(n,uS)));}\n'+
'uniform vec4 uFade;/* lat out, lat in, lon in, lon out */float edgeFade(vec2 l){return smoothstep(uFade.x,uFade.y,l.y)*(1.-smoothstep(uFade.z,uFade.w,l.x));}\n';
var NOISE='float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n'+
'float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);'+
'return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),'+
'mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1)),f.x),f.y),f.z);}\n'+
'float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(17.1,9.2,5.7);a*=.5;}return s;}\n';
var RAY='in vec2 vN;\nvec3 ray(){return normalize(uF+uR*vN.x*uTan.x+uU*vN.y*uTan.y);}\n'+
'bool hit(vec3 rd,out vec3 N,out float b,out float tc){tc=-dot(uE,rd);vec3 C=uE+rd*tc;float d2=dot(C,C);b=sqrt(d2);'+
'if(d2>=1.||tc<0.){N=normalize(C);return false;}N=normalize(uE+rd*(tc-sqrt(1.-d2)));return true;}\n';
var VQ=HEAD+'out vec2 vN;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vN=p*2.-1.;gl_Position=vec4(vN,0,1);}';
/* territory ignition wave, shared by fills and borders */
var WAVE='uniform vec3 uO;uniform vec4 uW;/* t0, direction, reach, duration */\n'+
'vec2 wave(vec3 P,float n){float w=max(uW.z*.28,.012),d=distance(P,uO),k=(uT-uW.x)/uW.w;if(uW.y<0.)d=uW.z-d;'+
'float x=k*(uW.z+w*1.4)-d+(n-.5)*w*.7;float r=k<=0.?0.:smoothstep(0.,w,x);'+
'float hot=r*(1.-smoothstep(w*.4,w*3.2,x))*(1.-smoothstep(1.,1.5,k))+r*.45*exp(-max(uT-uW.x-uW.w*.6,0.)*1.5);'+
'return vec2(r,hot);}\n';

/* v3 · march, sail and frontier lines live in one float texture: row = line, x = arc length */
var PATHU='uniform highp sampler2D uPath;\n'+
'float ez(float x){return mix(x,x*x*(3.-2.*x),.5);}\n'+
'float winA(vec4 w){return smoothstep(w.x,w.y,uT)*(1.-smoothstep(w.z,w.w,uT));}\n'+
'vec3 at0(float r,float s){float x=clamp(s,0.,1.)*511.;float i=min(floor(x),510.);return normalize(mix(texelFetch(uPath,ivec2(int(i),int(r)),0).xyz,texelFetch(uPath,ivec2(int(i)+1,int(r)),0).xyz,x-i));}\n'+
'vec3 at(float r,float s,out vec3 T){s=clamp(s,0.,1.);vec3 P=at0(r,s),d=at0(r,min(s+.008,1.))-at0(r,max(s-.008,0.));vec3 e=normalize(cross(vec3(0,1,0),P));T=normalize(d+e*1e-6);return P;}\n';

/* mountain shading: a shaded-relief picture when geo.relief is given, the procedural ridges otherwise */
var REL='uniform sampler2D uRel;uniform vec4 uRB;uniform float uRK;\n'+
'vec2 relief(vec2 L,float gain){gain*=mix(.70,1.,smoothstep(.18,.60,length(uE)-1.))*mix(.22,1.,smoothstep(.04,.17,length(uE)-1.));vec2 q=(L-uRB.xy)/uRB.zw;vec2 e=smoothstep(vec2(0),vec2(.05),q)*smoothstep(vec2(0),vec2(.05),1.-q);float m=e.x*e.y;'+
'if(uRK>.5){float g=(texture(uRel,vec2(q.x,1.-q.y)).r-.502)*m;return vec2(clamp(1.+g*2.6*gain,.30,2.3),clamp(.16+max(g,0.)*2.2,0.,1.));}'+
'vec4 r=mix(vec4(.5,.5,.18,0),texture(uRel,q),m);vec2 g=(r.xy-.5)*2.;return vec2(clamp(1.+dot(g,vec2(-.72,.70))*1.5*gain,.32,2.1),r.z);}\n';
var SH={
/* a lane of light on the sea: core, halo, and comets running with the trade */
lane:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform float uPx;out float vX,vS,vV;\n'+
'void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 pa=a.xyz*1.0003,pb=b.xyz*1.0003;vec4 A=proj(pa),B=proj(pb);vec2 s=vec2(960,540),d=(B.xy/B.w-A.xy/A.w)*s;d/=max(length(d),1e-4);vec2 n=vec2(-d.y,d.x);'+
'vX=(c.y*2.-1.)*5.;vec4 p=c.x<.5?A:B;p.xy+=(n*vX*uPx)/s*p.w;vS=mix(a.w,b.w,c.x);vV=smoothstep(-.004,vz(.035),dot(c.x<.5?pa:pb,uE)-1.);gl_Position=p;}',
HEAD+CAMU+'in float vX,vS,vV;uniform vec4 uC,uH;/* from, head, comets, dash */uniform float uSp;out vec4 o;\n'+
'void main(){if(vS>uH.y||vS<uH.x)discard;float x=abs(vX);float core=exp(-x*x*4.6),halo=.085*exp(-x*1.25);if(uH.w>0.){float s=fract(vS*uH.w);core*=smoothstep(.0,.08,s)*smoothstep(.62,.54,s);}'+
'float ph=fract(vS*uH.z-uT*uSp);float cm=pow(ph,7.)*smoothstep(1.,.90,ph)*1.5;float hd=exp(-(uH.y-vS)*60.);vec3 k=uC.rgb*uC.rgb*(core*(.62+.9*hd)+halo*(1.+1.6*cm+1.5*hd));k+=mix(uC.rgb,vec3(1.,.95,.82),.35)*exp(-x*x*(3.+6.*(1.-ph)))*cm*.85;'+
'o=vec4(k*uC.a*vV*(1.-uGy.x*.7),0);}'],
/* light a cargo ship carries with it */
glow:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;out vec2 vP;out vec3 vC;\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float a=winA(w)*smoothstep(0.,vz(.10),dot(P,uE)-1.)*(.82+.18*sin(uT*3.1+c.w*6.28));'+
'vC=c.rgb*a;gl_Position=a>.003?proj(P+(uR*vP.x+uU*(vP.y+.28))*k.z*1.05):vec4(2,2,0,1);}',
HEAD+'in vec2 vP;in vec3 vC;out vec4 o;void main(){float r=dot(vP,vP);o=vec4(vC*(.62*exp(-r*3.2)+.35*exp(-r*14.))*(1.-smoothstep(.7,1.,r)),0);}'],
/* sphere of influence: a soft stain that grows from a port; no hard border is claimed */
infl:[HEAD+CAMU+'layout(location=0)in vec2 a;uniform vec3 uO,uQe,uQn;uniform float uRr;out vec3 vP;out vec2 vD;void main(){vD=a*1.5;vec3 P=normalize(uO+(uQe*vD.x+uQn*vD.y)*uRr);vP=P;gl_Position=proj(P);}',
HEAD+CAMU+NOISE+REL+'in vec3 vP;in vec2 vD;uniform vec3 uC0,uC1,uHot;uniform vec4 uK;/* growth, alpha, sea, seed */out vec4 o;\n'+
'void main(){vec3 P=normalize(vP);if(dot(P,uE)<1.)discard;float n=fbm(P*(18.+uK.w)),n2=fbm(P*52.);float d=length(vD)+(n-.47)*.95+(n2-.47)*.30,g=uK.x*1.02;float e=1.-smoothstep(g*.58,g,d);if(e<.004)discard;'+
'float fr=exp(-pow((d-g*.80)/.13,2.))*(1.-smoothstep(.55,1.,uK.x))*step(.01,uK.x);vec2 L=geo(P);vec2 rl=relief(L,.85);float nv=max(dot(P,normalize(uE-P)),0.);'+
'vec3 k=mix(uC0,uC1,clamp(.25+e*.6+(n2-.47)*.5,0.,1.));if(uK.z<.5)k*=clamp(rl.x,.42,1.8);k*=mix(.35,1.,day(P))*mix(.55,1.08,smoothstep(0.,.75,nv));k+=uHot*fr*.075*(uK.z<.5?1.:.4);'+
'float a=e*uK.y;o=vec4(gy(k,0.)*a,a);}'],
/* ---- v3 · units: every position is solved on the GPU from static instance data + uT ---- */
unit:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;layout(location=4)in vec4 f;\n'+
'out vec2 vU;out vec4 vC;out float vW;\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);'+
'float sf=min(f.z,1.),sk=f.z>1.5?smoothstep(w.z,w.w,uT):0.;float a=(f.z>1.5?smoothstep(w.x,w.y,uT)*(1.-smoothstep(.88,1.,sk)):winA(w))*(f.x>1.5?smoothstep(0.,.012,s):f.x>.5?1.:smoothstep(0.,.012,s)*(1.-smoothstep(.975,1.,s)))*(1.-smoothstep(f.y-.045,f.y,s))*smoothstep(0.,vz(.08),dot(P,uE)-1.);'+
'vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1),p=u*2.-1.;float pw=dot(P-uE,uF),ppu=540./uTan.y/pw;'+
/* world-sized: a dolly-out shrinks every icon in proportion; the floor only stops sub-pixel shimmer */
'float z=max(k.z*.5,(k.w>6.5?1.3:4.)/ppu);vec2 d=vec2(dot(T,uR),dot(T,uU));float face=f.w==0.?(d.x<0.?-1.:1.):f.w;'+
'float go=step(.001,q)*step(q,.999);float an=clamp(atan(d.y,abs(d.x)+1e-4),-.22,.22)*face*sf-face*sk*.85;'+
'p.y+=k.w>6.5?0.:.76;p.y+=go*(1.-sf)*.07*abs(sin(uT*8.+c.w*6.283))+sf*.03*sin(uT*2.3+c.w*6.283);'+
'p=vec2(p.x*cos(an)-p.y*sin(an),p.x*sin(an)+p.y*cos(an)-sk*1.25);vW=f.z>1.5?p.y:9.;p*=z;gl_Position=proj(P*1.0004+uR*p.x+uU*p.y);if(a<.003)gl_Position=vec4(2,2,0,1);'+
'float ux=face<0.?1.-u.x:u.x;vU=vec2((k.w+ux)/8.,(1.-u.y)*.5);vC=vec4(mix(c.rgb,c.rgb*vec3(.42,.30,.26),sk),a);}',
HEAD+'in vec2 vU;in vec4 vC;in float vW;uniform sampler2D uX;out vec4 o;void main(){if(vW<-.02)discard;float a=texture(uX,vU,-.35).a,s=texture(uX,vU+vec2(0,.5),-.35).a;'+
'float e=.62*s*(1.-a);o=vec4(vC.rgb*a+vec3(.020,.026,.040)*e,a+e)*vC.a;}'],
arrow:[HEAD+CAMU+PATHU+'uniform float uRow,uHd,uWd,uSp;out float vV,vK;\n'+
'void main(){float j=float(gl_VertexID>>1)/64.,sd=float(gl_VertexID&1)*2.-1.;vec3 T;float len=texelFetch(uPath,ivec2(0,int(uRow)),0).w,hl=min(uWd*3.4/len,uHd*.6),u0=1.-hl/uHd,u=j<.75?j/.75*u0:u0+(j-.75)/.25*(1.-u0);'+
'float w=j<=.75?mix(.18,.62,j/.75):1.75*(1.-(j-.75)/.25);if(uSp>1.5)w=max(w,.0)+.9*(1.-smoothstep(.9,1.,j)*.6);vec3 P=at(uRow,u*uHd,T);P=normalize(P+cross(P,T)*sd*w*uWd*(uSp>1.5?1.5:1.));vV=sd;vK=j;gl_Position=proj(P*1.0004);}',
HEAD+'in float vV,vK;uniform float uGl;uniform vec4 uC;out vec4 o;void main(){float e=abs(vV);if(uGl>.5){float g=pow(max(1.-e,0.),1.7)*uC.a*smoothstep(0.,.25,vK);o=vec4(uC.rgb*vec3(1.,.72,.40)*g,g*.12);}else{float a=uC.a*smoothstep(0.,.22,vK)*(1.-smoothstep(.86,1.,e));o=vec4(mix(uC.rgb,vec3(1.,.96,.82),(1.-e)*.6)*a,a);}}'],
wake:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;out float vX,vA;\n'+
'vec3 pt(float s,float d,float L,out float ok){vec3 T;float len=texelFetch(uPath,ivec2(0,int(k.x)),0).w;float z=s-d*L/len;vec3 P=at(k.x,z,T);ok=smoothstep(0.,.02,z);return normalize(P+cross(P,T)*(k.y+k.w*(k.z*.06+d*L*.15)));}\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q)),L=k.z*2.3,j=float(gl_VertexID>>1)/14.,ok,o2;'+
'vec3 P=pt(s,j,L,ok),Q=pt(s,j+.04,L,o2);vec4 A=proj(P*1.0002),B=proj(Q*1.0002);vec2 sc=vec2(960,540),d=(B.xy/B.w-A.xy/A.w)*sc;d/=max(length(d),1e-4);'+
'float h=mix(.85,.45,j)+.8;vX=(float(gl_VertexID&1)*2.-1.)*h;A.xy+=vec2(-d.y,d.x)*vX/sc*A.w;gl_Position=A;'+
'float run=smoothstep(0.,.06,q)*(1.-smoothstep(.97,1.,q)*.6);vA=.85*pow(1.-j,1.3)*winA(w)*ok*run*smoothstep(0.,vz(.08),dot(P,uE)-1.)*(.86+.14*sin(j*22.-uT*6.));}',
HEAD+'in float vX,vA;out vec4 o;void main(){float a=clamp(1.35-abs(vX),0.,1.)*vA;o=vec4(vec3(.74,.84,.92)*a,a);}'],
shot:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 h;layout(location=3)in vec4 c;out float vX,vU,vW;out vec4 vC;\n'+
'vec3 P(float k){k=clamp(k,0.,1.);return normalize(mix(a.xyz,b.xyz,k))*(1.0010+h.x*4.*k*(1.-k));}\n'+
'void main(){float k=(uT-a.w)/b.w,j=float(gl_VertexID>>1)/15.;float z=k-h.y*(1.-j);vec3 p=P(z);vec4 A=proj(p),B=proj(P(z+.02)),D=proj(P(z-.02));vec2 sc=vec2(960,540),d=(B.xy/B.w-D.xy/D.w)*sc;d/=max(length(d),1e-4);'+
'vW=h.z*mix(.30,1.,j*j)*.5+.8;vX=(float(gl_VertexID&1)*2.-1.)*vW;A.xy+=(vec2(-d.y,d.x)*vX+d*(j>.99?1.2:0.))/sc*A.w;vU=j;'+
'float al=(k<=0.||k>=1.+h.y)?0.:1.;al*=1.-smoothstep(1.,1.+h.y,k);vC=vec4(c.rgb,al*c.a*smoothstep(0.,vz(.05),dot(p,uE)-1.));gl_Position=al>0.?A:vec4(2,2,0,1);}',
HEAD+'in float vX,vU,vW;in vec4 vC;out vec4 o;void main(){float a=clamp(vW-abs(vX),0.,1.)*vC.a*pow(vU,1.4);vec3 k=mix(vC.rgb,vec3(1.,.96,.84),smoothstep(.84,1.,vU)*.85);o=vec4(k*a,a*.9);}'],
puff:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;out vec2 vP;out vec4 vC;\n'+
'void main(){float k=(uT-a.w)/b.x;vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float on=step(0.,k)*step(k,1.),fl=step(c.a,0.);'+
'float z=b.y*mix(.40+.95*sqrt(clamp(k,0.,1.)),.55+.6*k,fl);vec3 P=a.xyz*(1.0006+b.z*k)+uR*(b.w-.5)*b.y*1.5*k;'+
'float al=abs(c.a)*on*mix(smoothstep(0.,.14,k)*pow(max(1.-k,0.),1.5),smoothstep(0.,.08,k)*pow(max(1.-k,0.),2.6),fl)*smoothstep(0.,vz(.08),dot(a.xyz,uE)-1.);'+
'vC=vec4(c.rgb,al*(1.-fl)+.0);vC.rgb*=al;gl_Position=al>.002?proj(P+(uR*vP.x+uU*vP.y)*z):vec4(2,2,0,1);}',
HEAD+'in vec2 vP;in vec4 vC;out vec4 o;void main(){float r=dot(vP,vP);float g=exp(-r*3.4)*(1.-smoothstep(.6,1.,r));o=vC*g;}'],
sky:[VQ,HEAD+CAMU+NOISE+RAY+'uniform sampler2D uCoast;uniform float uLit,uGa,uSeaK;uniform vec3 uG;out vec4 o;\n'+
'float star(vec3 d,float s,float th,float px){vec3 p=d*s,i=floor(p),f=p-i;float h=h1(i+7.);if(h<th)return 0.;'+
'vec3 c=.3+.4*vec3(h1(i+1.),h1(i+2.),h1(i+3.));vec3 q=normalize(i+c);float r=length(cross(d,q))/px;'+
'float m=(h-th)/(1.-th);return exp(-r*r*.9)*(.12+.9*m*m*m)*(.9+.1*sin(uT*1.7+h*900.));}\n'+
'void main(){vec3 rd=ray(),N;float b,tc;bool hi=hit(rd,N,b,tc);float px=uTan.y*2./1080.;\n'+
'vec3 sp=vec3(.0009,.0016,.0036);float cov=1.-smoothstep(1.-tc*px,1.+tc*px*.4,b);if(tc<0.)cov=0.;\n'+
'if(cov<1.){vec3 M=normalize(vec3(.42,.74,-.52));float g=dot(rd,M);float band=exp(-g*g*16.);'+
'float n=fbm(rd*3.2+4.),n2=fbm(rd*8.5+11.);float dust=smoothstep(.40,.66,n2)*exp(-g*g*70.);'+
'sp+=band*(.25+n)*mix(vec3(.0034,.0054,.0110),vec3(.0068,.0082,.0128),smoothstep(.35,.7,n))*(1.-.75*dust);'+
'float st=star(rd,46.,.80,px)*1.0+star(rd,92.,.86,px)*.42+star(rd,170.,.90-.10*band,px)*.17;'+
'sp+=st*mix(vec3(.62,.75,1.),vec3(1.,.86,.66),h1(floor(rd*46.)));}\n'+
'vec3 col=sp;\n'+
'if(cov>0.){vec2 L=geo(N);vec2 uv=vec2(L.x/360.+.5,L.y/180.+.5);vec2 c=textureLod(uCoast,uv,0.).rg;'+
'float shelf=smoothstep(.02,.62,c.r),mid=smoothstep(.0,.75,c.g);'+
'float sw=fbm(N*26.+vec3(0,uT*.05,uT*.03));'+
'vec3 w=vec3(0.01227,0.02025,0.03134)*uSeaK*(.95+.05*mid+.05*shelf)*(.965+.07*sw);'+
'float nv=max(dot(N,-rd),0.);w*=mix(.62,1.02,smoothstep(0.,.75,nv));'+
'float rp=vn(N*210.+vec3(uT*.35,0,-uT*.3))-.5;float a=distance(N,uG)*(1.+rp*.22);'+
'vec3 gl=vec3(1.,.60,.22)*((.050*exp(-a*a*1500.)+.012*exp(-a*a*260.))*(.35+2.4*sw*sw)+.0035*exp(-a*a*40.));'+
'w=w*mix(.72,1.,smoothstep(-.1,.75,dot(N,uS)))+gl*uGa*.02;col=mix(col,w*uLit,cov);}\n'+
'o=vec4(col,1);}'],
land:[HEAD+CAMU+'layout(location=0)in vec2 a;out vec2 vL;void main(){vL=a;gl_Position=proj(sph(a));}',
HEAD+CAMU+REL+'in vec2 vL;uniform sampler2D uCoast;uniform float uLit;out vec4 o;\n'+
'void main(){vec3 N=sph(vL);if(dot(N,uE)<1.)discard;vec2 rl=relief(vL,1.);'+
'float c=textureLod(uCoast,vec2(vL.x/360.+.5,vL.y/180.+.5),0.).r;'+
'float dry=smoothstep(35.,27.,vL.y)*smoothstep(8.,16.,vL.y);'+
'vec3 k=mix(vec3(.030,.031,.032),vec3(.050,.040,.029),dry);k=mix(k,vec3(.115,.108,.100),smoothstep(.35,.95,rl.y)*.75);'+
'k*=mix(1.35,.92,smoothstep(.55,.95,c));float nv=max(dot(N,normalize(uE-N)),0.);'+
'o=vec4(gy(k*rl.x*day(N)*mix(.45,1.1,smoothstep(0.,.8,nv))*uLit,0.),1);}'],
/* one territory: state A gives way to state B behind a travelling front */
terr:[HEAD+CAMU+'layout(location=0)in vec2 a;out vec2 vL;void main(){vL=a;gl_Position=proj(sph(a));}',
HEAD+CAMU+NOISE+WAVE+REL+'in vec2 vL;uniform vec4 uA0,uA1,uA2,uB0,uB1,uB2;/* rgb+alpha, rgb+mix, mottle+ash+hatch+capital */uniform vec3 uHot,uCapP;uniform float uLit,uGold,uKeep;out vec4 o;\n'+
'vec3 mat(vec4 a,vec4 b,vec4 c,float n,float dR){float g=b.w<0.?uGold:b.w;vec3 k=mix(a.rgb,b.rgb,clamp(g+(n-.48)*c.x+exp(-dR*dR*160.)*.22*c.w,0.,1.));'+
'if(c.z>.5){float s=fract((vL.x*.78+vL.y)*2.2);k*=mix(.42,1.,smoothstep(.10,.16,abs(s-.5)));}return k;}\n'+
'void main(){vec3 P=sph(vL);if(dot(P,uE)<1.)discard;float n=fbm(P*34.);vec2 w=wave(P,vn(P*70.));float dR=distance(P,uCapP);'+
'float aA=uA0.a,aB=uB0.a,al=mix(aA,aB,w.x)*edgeFade(vL);float heat=w.y*max(aA,aB)*edgeFade(vL);al=max(al,min(heat,.88));if(al<.003)discard;'+
'vec3 kA=mat(uA0,uA1,uA2,n,dR),kB=mat(uB0,uB1,uB2,n,dR);if(aB<.001)kB=kA;if(aA<.001)kA=kB;aA=max(aA,.001);aB=max(aB,.001);vec3 k=mix(kA*aA,kB*aB,w.x)/mix(aA,aB,w.x);vec2 rl=relief(vL,.80);'+
'float nv=max(dot(P,normalize(uE-P)),0.);k*=clamp(rl.x,.42,1.8)*mix(.35,1.,day(P))*mix(.55,1.08,smoothstep(0.,.75,nv));'+
'float sp=mix(1.,smoothstep(.40,.70,fbm(P*120.+3.))*1.6,uB2.y);k+=uHot*w.y*.30*sp;o=vec4(gy(k*uLit,uKeep)*al,al);}'],
line:[HEAD+CAMU+'layout(location=0)in vec4 ab;uniform float uPx;out vec2 vL;out float vX;\n'+
'void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec4 A=proj(sph(ab.xy)),B=proj(sph(ab.zw));vec2 s=vec2(960,540);'+
'vec2 d=(B.xy/B.w-A.xy/A.w)*s;d=d/max(length(d),1e-4);vec2 n=vec2(-d.y,d.x);float h=uPx*.5+1.;vX=(c.y*2.-1.)*h;'+
'vec4 p=c.x<.5?A:B;p.xy+=(n*vX+d*(c.x*2.-1.)*uPx*.25)/s*p.w;vL=mix(ab.xy,ab.zw,c.x);gl_Position=p;}',
HEAD+CAMU+NOISE+WAVE+'in vec2 vL;in float vX;uniform float uPx,uMode,uLit,uKeep;uniform vec4 uC,uC2;out vec4 o;\n'+
'void main(){vec3 P=sph(vL);float f=dot(P,uE)-1.;if(f<0.)discard;float a=clamp(uPx*.5+.5-abs(vX),0.,1.)*smoothstep(0.,min(.30,(length(uE)-1.)*.9),f)*mix(.4,1.,day(P))*uLit;'+
'if(uMode<.5){a*=uC.a;o=vec4(gy(uC.rgb,0.)*a,a);return;}'+
'vec2 w=wave(P,vn(P*70.));vec4 k=mix(vec4(uC.rgb*uC.a,uC.a),vec4(uC2.rgb*uC2.a,uC2.a),w.x);o=vec4(gy(k.rgb,uKeep)*a*edgeFade(vL)*(1.+w.y*1.2),1);}'],
atm:[VQ,HEAD+CAMU+RAY+'uniform float uRim;out vec4 o;\n'+
/* v2 limb: a deep-blue line, 4 px wide, 20 % opaque. No gold, no halo */
'void main(){vec3 rd=ray(),N;float b,tc;bool hi=hit(rd,N,b,tc);if(hi||tc<0.)discard;float h=(b-1.)/(tc*uTan.y*2./1080.);'+
'float a=.20*uRim*clamp(h+.5,0.,1.)*clamp(5.-h,0.,1.);if(a<.001)discard;vec3 k=mix(vec3(.42,.66,.98),vec3(.065,.165,.44),smoothstep(.4,2.6,h));o=vec4(k*a,a);}'],
ember:[HEAD+CAMU+'layout(location=0)in vec4 a;/* lon lat seed size */uniform vec3 uE0;out float vA,vH;\n'+
'void main(){float life=1.7+fract(a.z*7.31)*1.5,ph=(uT-uE0.x)/life+fract(a.z*3.7)*1.;float k=fract(ph),cyc=floor(ph);vec3 P=sph(a.xy+vec2(sin(cyc*2.4+a.z*9.),cos(cyc*3.1+a.z*5.))*.7);'+
'vec3 e=normalize(cross(vec3(0,1,0),P));float w=sin(uT*1.5+a.z*40.)*.004;vec3 Q=P*(1.+.002+.085*uE0.z*k*(.5+fract(a.z*11.)))+e*(w+k*.018)*uE0.z+uU*.012*uE0.z*k;'+
'gl_Position=proj(Q);float on=smoothstep(uE0.x,uE0.x+1.1,uT)*(1.-smoothstep(uE0.y-1.4,uE0.y,uT))*step(0.,ph);vA=on*smoothstep(0.,.12,k)*pow(1.-k,1.5)*smoothstep(0.,vz(.1),dot(P,uE)-1.);vH=1.-k;gl_PointSize=(2.8+a.w*4.2)*(1.-.45*k)*2.;}',
HEAD+'in float vA,vH;uniform float uLit;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);float s=exp(-r*7.)*1.2+exp(-r*26.)*2.2;'+
'o=vec4(mix(vec3(1.5,.20,.04),vec3(4.2,1.7,.45),vH*vH)*s*vA*(1.-smoothstep(.7,1.,r))*uLit,0);}'],
bright:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX;uniform vec2 uD;uniform float uTh;out vec4 o;void main(){vec2 u=vN*.5+.5;vec3 c=vec3(0);'+
'for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;c+=min(texture(uX,u+q*uD).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh+.9,l),1);}'],
blur:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX;uniform vec2 uD;out vec4 o;void main(){vec2 u=vN*.5+.5;vec3 c=texture(uX,u).rgb*.1964;'+
'c+=(texture(uX,u+uD*1.4118).rgb+texture(uX,u-uD*1.4118).rgb)*.2969;c+=(texture(uX,u+uD*3.2941).rgb+texture(uX,u-uD*3.2941).rgb)*.0945;c+=(texture(uX,u+uD*5.176).rgb+texture(uX,u-uD*5.176).rgb)*.0104;o=vec4(c,1);}'],
post:[VQ,HEAD+NOISE+'in vec2 vN;uniform sampler2D uX,uB1,uB2;uniform float uEnd,uCap,uGrey;out vec4 o;\n'+
'vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}\n'+
'void main(){vec2 u=vN*.5+.5;vec3 c=texelFetch(uX,ivec2(gl_FragCoord.xy),0).rgb;c+=texture(uB1,u).rgb*.20+texture(uB2,u).rgb*.24;'+
'float r=length(vN*vec2(.82,.74));c*=mix(1.,.42,smoothstep(.45,1.25,r));'+
'c*=1.-uCap*.62*smoothstep(.40,.04,u.y)*smoothstep(1.25,.25,abs(vN.x));'+
'c*=1.-.42*smoothstep(.80,1.,u.y)*smoothstep(.0,.9,abs(vN.x));'+
'float el=length(vN*vec2(1.05,2.1)-vec2(0,.06));c*=1.-uEnd*mix(.42,.86,1.-smoothstep(.1,1.35,el));'+
'c=mix(c,vec3(dot(c,vec3(.30,.55,.15)))*vec3(.80,.86,1.)*.78,uGrey);c=aces(c*1.55);c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));'+
/* triangular 1-LSB dither: removes 8-bit steps, invisible as grain */
'vec3 p=vec3(gl_FragCoord.xy,1.);vec3 d=vec3(h1(p)+h1(p+71.),h1(p+13.)+h1(p+97.),h1(p+29.)+h1(p+131.))-1.;o=vec4(c+d/255.*step(.0004,max(c.r,max(c.g,c.b))),1);}'],
arc:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform float uPx,uDrop;out float vX,vS,vV;\n'+
'vec3 P(vec3 p){return mix(p,normalize(p)*1.0004,uDrop);}\n'+
'void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 pa=P(a.xyz),pb=P(b.xyz);vec4 A=proj(pa),B=proj(pb);vec2 s=vec2(960,540);'+
'vec2 d=(B.xy/B.w-A.xy/A.w)*s;d=d/max(length(d),1e-4);vec2 n=vec2(-d.y,d.x);vX=(c.y*2.-1.)*(uPx*.5+1.);vec4 p=c.x<.5?A:B;'+
'p.xy+=(n*vX+d*(c.x*2.-1.)*.3)/s*p.w;vS=mix(a.w,b.w,c.x);vV=smoothstep(0.,vz(.1),dot(c.x<.5?pa:pb,uE)-1.);gl_Position=p;}',
HEAD+'in float vX,vS,vV;uniform float uPx,uHd,uDrop;uniform vec4 uC;out vec4 o;void main(){if(vS>uHd)discard;'+
'float a=clamp(uPx*.5+.5-abs(vX),0.,1.)*uC.a*vV;float k=exp(-(uHd-vS)*9.);a*=mix(mix(.72,1.,k),1.,uDrop);vec3 c=mix(uC.rgb,vec3(1.,.97,.88),k*.75*step(uDrop,0.));o=vec4(c*a,a);}'],
spr:[HEAD+'uniform vec4 uQ;out vec2 vP;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vP=c*2.-1.;vec2 p=uQ.xy+vP*uQ.zw;gl_Position=vec4(p.x/960.-1.,1.-p.y/540.,0,1);}',
HEAD+'in vec2 vP;uniform vec4 uC,uQ;uniform float uKind;out vec4 o;void main(){float r=length(vP)*uQ.z;float a;'+
'if(uKind<.5)a=clamp(3.9-r,0.,1.)+.55*exp(-r*r/38.)*(1.-smoothstep(uQ.z*.6,uQ.z,r));'+
'else if(uKind<1.5)a=clamp(2.9-r,0.,1.)+.8*clamp(1.1-abs(r-7.),0.,1.);else if(uKind>2.5){float q=r/uQ.z;a=exp(-q*q*4.5)*(1.-smoothstep(.8,1.,q));}else a=1.;'+
'a=min(a,1.)*uC.a;o=vec4(uC.rgb*a,a);}'],
text:[HEAD+'uniform vec4 uQ;out vec2 vU;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vU=c;vec2 p=uQ.xy+c*uQ.zw;gl_Position=vec4(p.x/960.-1.,1.-p.y/540.,0,1);}',
HEAD+'in vec2 vU;uniform sampler2D uX;uniform float uA;out vec4 o;void main(){o=texture(uX,vU)*uA;}'],
flat2:[HEAD+'layout(location=0)in vec2 a;void main(){gl_Position=vec4(a.x/180.,a.y/90.,0,1);}',HEAD+'out vec4 o;void main(){o=vec4(1);}'],
relief:[VQ,HEAD+NOISE+'in vec2 vN;out vec4 o;uniform vec4 uM[14];uniform vec2 uMh[14];\n'+
'float ht(vec2 l){vec3 p=vec3(l*.55,3.);float base=fbm(p*1.3)*.30;float s=0.;vec2 wp=l+vec2(vn(p*1.7)-.5,vn(p*1.7+9.)-.5)*1.5;'+
'for(int i=0;i<14;i++){vec2 a=uM[i].xy,b=uM[i].zw,q=wp-a,d=b-a;q.x*=.76;d.x*=.76;float t=clamp(dot(q,d)/dot(d,d),0.,1.);float r=length(q-d*t)/uMh[i].x;s=max(s,exp(-r*r*1.6)*uMh[i].y);}'+
'float rg=0.,am=.55;vec3 z=vec3(l*1.55,1.);for(int i=0;i<5;i++){float v=1.-abs(vn(z)*2.-1.);rg+=am*v*v;z=z*2.07+3.1;z.xy=mat2(.8,.6,-.6,.8)*z.xy;am*=.5;}'+
'return base+s*(.22+.95*rg);}\n'+
'void main(){vec2 l=vec2(-20.,18.)+(vN*.5+.5)*vec2(80.,44.);float e=.035,h=ht(l);vec2 g=vec2(ht(l+vec2(e,0))-h,ht(l+vec2(0,e))-h)/e;'+
'o=vec4(clamp(g*.24,-1.,1.)*.5+.5,clamp(h,0.,1.),1);}']
};


window.__USAN_DSH={HEAD:HEAD,CAMU:CAMU,NOISE:NOISE,RAY:RAY,VQ:VQ,WAVE:WAVE,PATHU:PATHU,REL:REL,SH:SH};
})();
