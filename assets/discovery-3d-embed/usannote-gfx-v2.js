/* USANNOTE · common graphics module v2  (no episode data in here: reusable by every episode)
   ocean with real bathymetry · atmosphere and terminator · thin clouds · DEM normals + AO · procedural 3D ships · quiet lanes */
(function(){
'use strict';
/* ============================================================
   PRESETS.  q = shader tier compiled into the programs
   ============================================================ */
var PRESETS={
  eco:   {q:0,fps:30,dpr:1.0, tex:'2k',rel:2048,msaa:2,cloud:0,  lod:0,aniso:2, name:{ko:'절전',en:'Eco',ja:'省電力','zh-tw':'省電','zh-cn':'省电'}},
  normal:{q:1,fps:30,dpr:1.5, tex:'2k',rel:4096,msaa:2,cloud:1,  lod:1,aniso:4, name:{ko:'일반',en:'Standard',ja:'標準','zh-tw':'標準','zh-cn':'标准'}},
  high:  {q:2,fps:60,dpr:2.0, tex:'4k',rel:8192,msaa:4,cloud:1,  lod:1,aniso:8, name:{ko:'고화질',en:'High',ja:'高画質','zh-tw':'高畫質','zh-cn':'高清'}},
  ultra: {q:3,fps:60,dpr:3.0, tex:'4k',rel:8192,msaa:4,cloud:1,  lod:1,aniso:16,name:{ko:'울트라',en:'Ultra',ja:'ウルトラ','zh-tw':'極致','zh-cn':'极致'}}};

/* ============================================================
   DARK ATLAS (2026-12-31) · 지도 9편 공용 색조. 바다·대륙·해안선·영토의 색은 여기 한 곳에서만 바꾼다
   기준 = 대항해시대 지도. 값은 톤 곡선(ACES×1.55) 앞의 선형값, 괄호는 화면에 보이는 sRGB
   ============================================================ */
var ATLAS={
  sea:['.0085,.0198,.0335',   /* 해안 (#11273b) */
       '.0070,.0163,.0292',   /* 대륙붕 (#0d2136) */
       '.0060,.0134,.0250',   /* 사면 (#0b1b30) */
       '.0051,.0108,.0202',   /* 심해 (#091628) */
       '.0042,.0081,.0153'],  /* 해구 (#07101f) */
  land:'.0186,.0175,.0153',   /* 대륙 (#25231f), 음영까지 더해 #1f1e1a ~ #2a2822 */
  peak:'.0330,.0310,.0262',   /* 높은 산 */
  relief:'.50',               /* 산맥 음영의 세기. 1 = 원래 지형 */
  cloud:.45,                  /* 옅은 구름 */
  rim:.55,                    /* 지구 가장자리 푸른 빛 */
  get coast(){return std()?[.93,.88,.74,.62]:[.80,.76,.64,.46];},    /* 해안선 1px (표시 sRGB + 알파). 표준 = 도해 아틀라스의 상아색 잉크 선 */
  fill:.70,                   /* 영토 면의 불투명도 배율 */
  get edge(){return std()?.62:1.22;},   /* 영토 외곽선 굵기 배율. 표준 = 가늘고 또렷하게 */
  /* 차분한 도해(episode.json globe.atlas:"quiet"): 네온 외곽선 대신 1px 반투명 경계선, 얼룩 대신 고저 기복이 보이는 옅은 영토색
     px 경계선 굵기(화면 px) · line 경계선 불투명도 · ivory 경계선에 섞는 상아색 · sat 영토 채도 · tone 밝기 · fill 면의 불투명도 배율 · relief 산맥 음영 · coast 해안선 불투명도 배율 · rock 가까이에서 보이는 암반 결 */
  quiet:{px:1,line:.34,ivory:.45,sat:.48,tone:1.08,fill:.80,coast:.60,relief:1.15,rock:.35}
};
/* 영토 면: 편마다 다르던 밝기를 하나로 맞추고 반투명하게 깐다 */
function terr(src){
  function rp(re,b){ if(!re.test(src)){ if(window.console) console.warn('[atlas] territory shader text moved: '+re); return; } src=src.replace(re,b); }
  rp(/clamp\(rl\.x,\.36,1\.95\)\*mix\([\d.]+,[\d.]+,smoothstep\(-\.16,\.62,dot\(P,uS\)\)\)/,'mix(1.,clamp(rl.x,.36,1.95),.62)*mix(.34,.68,smoothstep(-.16,.62,dot(P,uS)))');
  rp(/o=vec4\(\(k\*uLit\+gw\)\*al,al\);/,'al*='+ATLAS.fill.toFixed(2)+';o=vec4((k*uLit+gw)*al,al);');
  return src; }
/* ── 표준 모드 = 도해 아틀라스 (2026-12-31) ──
   설정의 그래픽이 '울트라(풀 연출)'가 아니면 표준이다(공용 셸 USHELL.gfx, 셸이 없으면 usannote_mv2_quality_v1). 얇은 경계선, 약한 빛 번짐, 멈춘 고리. 화면 요소는 assets/atlas-std.css 가 html.atlas-std 로 맡는다 */
var SQ={t:-1e9,v:true};
function std(){ var n=performance.now(); if(n-SQ.t>300){ var q=null; try{ q=localStorage.getItem('usannote_mv2_quality_v1'); }catch(e){} SQ.t=n; var h=window.USHELL; SQ.v=h&&h.gfx?h.gfx!=='ultra':!(q==='high'||q==='ultra'); document.documentElement.classList.toggle('atlas-std',SQ.v); } return SQ.v; }
std();
/* 지도 위 2D 캔버스의 원형 빛 번짐(rgba 정지점)만 표준에서 0.32배. 그림 자체(불투명 색)는 그대로 */
(function(){ var P=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype, o=P&&P.createRadialGradient; if(!o) return;
  P.createRadialGradient=function(){ var g=o.apply(this,arguments), a; if(std()&&this.canvas&&this.canvas.closest&&this.canvas.closest('#mapbox')){ a=g.addColorStop; g.addColorStop=function(k,c){ return a.call(g,k,String(c).replace(/^rgba\(([^,]+,[^,]+,[^,]+),\s*([\d.]+)\)$/,function(_,r,v){ return 'rgba('+r+','+(v*.32).toFixed(3)+')'; })); }; } return g; }; })();
/* 영토 외곽선: 같은 색상을 밝게, 거의 불투명하게 */
function edge(l){ if(std()) return [l[0]*.94+.03,l[1]*.94+.03,l[2]*.94+.03,Math.min(1,l[3]*1.18)]; return [l[0]*.90+.10,l[1]*.90+.10,l[2]*.90+.10,Math.min(1,l[3]*1.10)]; }

/* 차분한 도해: 영토 셰이더 끝에서 채도를 낮추고 암반 결을 얹는다. 경계선 색은 영토색에 상아색을 섞은 반투명 선 */
function quiet(src){ var q=ATLAS.quiet, a='al*='+ATLAS.fill.toFixed(2)+';'; if(src.indexOf(a)<0){ if(window.console) console.warn('[atlas] quiet: territory shader text moved'); return src; }
  return src.replace('mix(1.,clamp(rl.x,.36,1.95),.62)','mix(1.,clamp(rl.x,.30,2.2),'+q.relief.toFixed(2)+')').replace(a,a+'al*='+q.fill.toFixed(2)+';{float lq=dot(k,vec3(.30,.55,.15));k=mix(vec3(lq)*vec3(1.05,1.,.92),k,'+q.sat.toFixed(2)+')*'+q.tone.toFixed(2)+';float nr=smoothstep(.62,.10,length(uE)-1.);if(nr>.01){float g=fbm(P*950.)-.48,g2=vn(P*2900.)-.5;k*=1.+nr*'+q.rock.toFixed(2)+'*(g*.80+g2*.30)*(.40+1.9*clamp(abs(rl.x-1.),0.,.8));}}'); }
function quietEdge(l){ var q=ATLAS.quiet, v=[.90,.86,.74]; return [0,1,2].map(function(i){ return l[i]*(1-q.ivory)+v[i]*q.ivory; }).concat(Math.min(1,l[3]*1.1)*q.line); }
/* texture lookup that does not break at the antimeridian */
var TG='vec4 tg(sampler2D s,vec2 u){vec2 a=dFdx(u),b=dFdy(u);a.x-=round(a.x);b.x-=round(b.x);return textureGrad(s,u,a,b);}\n';

/* ---- relief: v1's fine hillshade + true DEM normals lit by the sun + ambient occlusion ---- */
var REL='uniform sampler2D uRel,uNx,uNy,uAo;uniform vec4 uRB;uniform float uRK,uEK;\n'+TG+
'vec2 reliefA(vec2 L,float gain){gain*=mix(.70,1.,smoothstep(.18,.60,length(uE)-1.))*mix(.22,1.,smoothstep(.04,.17,length(uE)-1.));vec2 q=(L-uRB.xy)/uRB.zw;vec2 e=smoothstep(vec2(0),vec2(.05),q)*smoothstep(vec2(0),vec2(.05),1.-q);float m=e.x*e.y;'+
'if(uRK>.5){float g=(texture(uRel,vec2(q.x,1.-q.y)).r-.502)*m;return vec2(clamp(1.+g*2.6*gain,.30,2.3),clamp(.16+max(g,0.)*2.2,0.,1.));}'+
'vec4 r=mix(vec4(.5,.5,.18,0),texture(uRel,q),m);vec2 g=(r.xy-.5)*2.;return vec2(clamp(1.+dot(g,vec2(-.72,.70))*1.5*gain,.32,2.1),r.z);}\n'+
'vec2 relief(vec2 L,float gain){vec2 a=reliefA(L,gain*.80);if(uEK<.01)return a;vec2 u=vec2(L.x/360.+.5,.5-L.y/180.);vec3 N=sph(L),E=normalize(vec3(N.z,0.,-N.x)+1e-6),Q=cross(N,E);'+
'float near=mix(.55,1.,smoothstep(.05,.40,length(uE)-1.));vec2 g=(vec2(tg(uNx,u).r,tg(uNy,u).r)*2.-1.004)*near;vec3 n=normalize(N*sqrt(max(1.-dot(g,g),.05))+(E*g.x+Q*g.y)*1.35*gain);'+
'float l=dot(N,uS),sh=clamp(1.+(dot(n,uS)-l)/max(l,.42)*1.05,.26,2.05),ao=tg(uAo,u).r*2.-1.;float oc=1.-.58*max(ao,0.)+.20*max(-ao,0.);'+
'return vec2(clamp(a.x*mix(1.,sh*oc,uEK),.14,2.7),a.y);}\n';

function shaders(q,P){
var HEAD=P.HEAD+'#define GFXQ '+q+'\n',CAMU=P.CAMU,NOISE=P.NOISE,RAY=P.RAY,VQ=P.VQ,PATHU=P.PATHU;
/* light on the ground: a real terminator, but the night side stays readable */
var SUN='float sunl(vec3 n){return smoothstep(-.16,.62,dot(n,uS));}\n';
return{
copy:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX;out vec4 o;void main(){o=texelFetch(uX,ivec2(gl_FragCoord.xy),0);}'],
sky:[VQ,HEAD+CAMU+NOISE+RAY+SUN+TG+'uniform sampler2D uCoast,uDep,uSea;uniform float uLit,uGa,uSeaK,uEK;uniform vec3 uG;out vec4 o;\n'+
'float star(vec3 d,float s,float th,float px){vec3 p=d*s,i=floor(p);float h=h1(i+7.);if(h<th)return 0.;'+
'vec3 c=.3+.4*vec3(h1(i+1.),h1(i+2.),h1(i+3.));vec3 q=normalize(i+c);float r=length(cross(d,q))/px;'+
'float m=(h-th)/(1.-th);return exp(-r*r*.9)*(.12+.9*m*m*m)*(.9+.1*sin(uT*1.7+h*900.));}\n'+
/* one octave of travelling ripples, as a slope in the tangent plane */
'vec2 rip(vec3 N,vec3 E,vec3 Q_,float f,float s){vec3 p=N*f+vec3(uWt*s,uWt*s*.6,-uWt*s*.8);float a=vn(p),e=.45;return vec2(vn(p+E*e)-a,vn(p+Q_*e)-a)/e;}\n'+
'void main(){vec3 rd=ray(),N;float b,tc;bool hi=hit(rd,N,b,tc);float px=uTan.y/uHf.y;\n'+
'vec3 sp=vec3(.0009,.0016,.0036);float cov=1.-smoothstep(1.-tc*px,1.+tc*px*.4,b);if(tc<0.)cov=0.;\n'+
'if(cov<1.){vec3 M=normalize(vec3(.42,.74,-.52));float g=dot(rd,M);float band=exp(-g*g*16.);'+
'float n=fbm(rd*3.2+4.);float dust=0.;\n#if GFXQ>0\nfloat n2=fbm(rd*8.5+11.);dust=smoothstep(.40,.66,n2)*exp(-g*g*70.);\n#endif\n'+
'sp+=band*(.25+n)*mix(vec3(.0034,.0054,.0110),vec3(.0068,.0082,.0128),smoothstep(.35,.7,n))*(1.-.75*dust);'+
'float st=star(rd,46.,.80,px)*1.0+star(rd,92.,.86,px)*.42+star(rd,170.,.90-.10*band,px)*.17;'+
'sp+=st*.8*mix(vec3(.62,.75,1.),vec3(1.,.86,.66),h1(floor(rd*46.)));}\n'+
'vec3 col=sp;\n'+
'if(cov>0.){vec2 L=geo(N);vec2 u=vec2(L.x/360.+.5,.5-L.y/180.);float alt=length(uE)-1.;'+
'float dt=tg(uDep,u).r,rl=tg(uSea,u).r*2.-1.004;dt=mix(.72,dt,uEK);rl*=uEK;'+
/* depth colours: midnight navy to obsidian (ATLAS.sea). No turquoise shelf */
'vec3 w=mix(vec3('+ATLAS.sea[0]+'),vec3('+ATLAS.sea[1]+'),smoothstep(.02,.17,dt));w=mix(w,vec3('+ATLAS.sea[2]+'),smoothstep(.15,.44,dt));w=mix(w,vec3('+ATLAS.sea[3]+'),smoothstep(.42,.72,dt));w=mix(w,vec3('+ATLAS.sea[4]+'),smoothstep(.70,.93,dt));'+
'float det=mix(.45,1.,smoothstep(.10,.55,alt));w*=1.+clamp(rl,-.85,1.)*.34*det*smoothstep(.10,.34,dt);'+
'float nv=max(dot(N,-rd),0.),sl=sunl(N);\n'+
'#if GFXQ>0\n'+
/* ripple scale follows the camera, so waves are always a few pixels wide and never shimmer */
'vec3 E=normalize(vec3(N.z,0.,-N.x)+1e-6),Q_=cross(N,E);float lv=log2(max(26./max(alt,.03),8.)),l0=floor(lv),lf=lv-l0;float f0=exp2(l0)*3.;'+
'vec2 r=mix(rip(N,E,Q_,f0,.9),rip(N,E,Q_,f0*2.,1.1),lf);\n'+
'#if GFXQ>1\nr+=.6*mix(rip(N.zxy,E.zxy,Q_.zxy,f0*2.3,-.8),rip(N.zxy,E.zxy,Q_.zxy,f0*4.6,-1.),lf);\n#endif\n'+
'vec3 Nr=normalize(N+(E*r.x+Q_*r.y)*.055);vec3 Hh=normalize(uS-rd);float nh=max(dot(Nr,Hh),0.),n0=max(dot(N,Hh),0.);'+
'float fr=.02+.98*pow(1.-max(dot(Hh,-rd),0.),5.);w*=1.+(r.x-r.y)*.085;'+
'float gz=pow(nh,34.)*.0040+pow(nh,420.)*.0060*float(GFXQ>1);vec3 spc=vec3(1.,.90,.74)*(gz+pow(n0,8.)*.0060)*sl*(.75+fr);\n'+
'#else\nvec3 spc=vec3(1.,.93,.80)*pow(max(dot(N,normalize(uS-rd)),0.),10.)*.006*sl;\n#endif\n'+
'w*=mix(vec3(.24,.27,.34),vec3(1.06,1.05,1.02),sl)*mix(.80,1.,smoothstep(0.,.7,nv));'+
/* the sea mirrors the sky at a flat angle */
'w+=vec3(.010,.022,.042)*pow(1.-nv,3.)*sl;w+=spc;'+
'float a=distance(N,uG);w+=vec3(1.,.60,.22)*(.0010*exp(-a*a*1500.)+.0002*exp(-a*a*260.))*uGa;col=mix(col,w*uLit*uSeaK,cov);}\n'+
'o=vec4(col,1);}'],

land:[HEAD+CAMU+'layout(location=0)in vec2 a;out vec2 vL;void main(){vL=a;gl_Position=proj(sph(a));}',
HEAD+CAMU+NOISE+SUN+REL+'in vec2 vL;uniform sampler2D uCoast,uAlb,uElv;uniform float uLit;out vec4 o;\n'+
'void main(){vec3 N=sph(vL);if(dot(N,uE)<1.)discard;vec2 rl=relief(vL,1.);vec2 u=vec2(vL.x/360.+.5,.5-vL.y/180.);float alt=length(uE)-1.;'+
/* dark atlas ground: one charcoal for every continent. The satellite picture only breathes through as light and shade, never as colour */
'float lu=dot(tg(uAlb,u).rgb,vec3(.30,.59,.11));vec3 k=vec3('+ATLAS.land+')*mix(1.,.86+.42*lu,uEK);'+
'float h=tg(uElv,u).r;h*=h;k=mix(k,vec3('+ATLAS.peak+'),smoothstep(.06,.62,h)*.55*uEK);rl.x=mix(1.,rl.x,'+ATLAS.relief+');\n'+
'#if GFXQ>1\n'+ /* close-up: rock grain follows the slopes, instead of a blurred picture */
'float nr=smoothstep(.62,.16,alt);if(nr>.01){float g=fbm(N*900.)-.48,g2=vn(N*2600.)-.5;k*=1.+nr*(g*.75+g2*.22)*(.30+2.2*smoothstep(.01,.25,h));}\n#endif\n'+
'float nv=max(dot(N,normalize(uE-N)),0.);k*=rl.x*mix(vec3(.20,.23,.30),vec3(1.10,1.06,.99),sunl(N))*mix(.62,1.08,smoothstep(0.,.75,nv));'+
'o=vec4(gy(k*uLit,0.),1);}'],

/* a thin veil of real clouds with a soft shadow. Drawn under borders, lanes and names, and gone before a close-up */
cloud:[VQ,HEAD+CAMU+NOISE+RAY+SUN+TG+'uniform sampler2D uCld;uniform float uCa;out vec4 o;\n'+
'float cl(vec3 n){vec2 L=geo(n);return smoothstep(.10,.92,tg(uCld,vec2(L.x/360.+.5+uWt*.00006,.5-L.y/180.)).r);}\n'+
'void main(){vec3 rd=ray(),N;float b,tc;tc=-dot(uE,rd);vec3 C=uE+rd*tc;float R=1.0065,d2=dot(C,C);if(d2>=R*R||tc<0.)discard;N=normalize(uE+rd*(tc-sqrt(R*R-d2)));float nv=dot(N,-rd);'+
'float a=cl(N)*uCa*'+ATLAS.cloud+'*smoothstep(.02,.35,nv);float sh=0.;\n#if GFXQ>1\nsh=cl(normalize(N+uS*.012))*uCa*.75*smoothstep(.1,.5,nv);\n#endif\n'+
'vec3 k=mix(vec3(.030,.038,.056),vec3(.46,.48,.52),sunl(N))*a;o=vec4(k,a+sh*(1.-a));}'],

/* Rayleigh-like rim: inside, blue in-scatter grows toward the limb; outside, two exponential shells. Both follow the sun */
atm:[VQ,HEAD+CAMU+RAY+'uniform float uRim;out vec4 o;\n'+
'void main(){vec3 rd=ray(),N;float b,tc;bool hi=hit(rd,N,b,tc);if(tc<0.)discard;float px=tc*uTan.y/uHf.y,mu=dot(N,uS);float s=mix(.10,1.,smoothstep(-.42,.55,mu));'+
'vec3 A=vec3(.055,.165,.46),B=vec3(.27,.53,.96);'+
'if(hi){float x=1.-max(dot(N,-rd),0.);float f=.034*x*x+.27*pow(x,5.5);f*='+ATLAS.rim+';o=vec4(mix(A,B,x*x*x)*f*s*uRim,f*.55);return;}'+
'float h=b-1.;float e=.34*exp(-h/.0080)+.070*exp(-h/.032);e*=s*uRim*'+ATLAS.rim+'*clamp(1.+h/px,0.,1.);if(e<.0015)discard;'+
'vec3 k=mix(A,B,exp(-h/.0075));k=mix(k,vec3(.95,.52,.26),.16*exp(-pow((mu+.06)/.16,2.)));o=vec4(k*e,e*.7);}'],

/* a sea lane is a fine line of old gold: soft shoulder, calm shimmer, a short afterglow behind the ship */
lane:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform float uPx;out float vX,vS,vV;\n'+
'void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 pa=a.xyz*1.0003,pb=b.xyz*1.0003;vec4 A=proj(pa),B=proj(pb);vec2 s=uHf,d=(B.xy/B.w-A.xy/A.w)*s;d/=max(length(d),1e-4);vec2 n=vec2(-d.y,d.x);'+
'vX=(c.y*2.-1.)*4.;vec4 p=c.x<.5?A:B;p.xy+=(n*vX*uPx)/s*p.w;vS=mix(a.w,b.w,c.x);vV=smoothstep(-.002,vz(.05),dot(c.x<.5?pa:pb,uE)-1.);gl_Position=p;}',
HEAD+CAMU+'in float vX,vS,vV;uniform vec4 uC,uH;/* from, head, comets, dash */uniform float uSp;out vec4 o;\n'+
'void main(){if(vS>uH.y||vS<uH.x)discard;float x=abs(vX);float core=exp(-x*x*11.),halo=.018*exp(-x*1.6);if(uH.w>0.){float s=fract(vS*uH.w);core*=smoothstep(.0,.08,s)*smoothstep(.62,.54,s);}'+
'float ph=fract(vS*uH.z*.5-uT*uSp*.42),cm=pow(ph,10.)*smoothstep(1.,.94,ph),hd=exp(-(uH.y-vS)*26.)*step(uH.y,.9995);'+
'vec3 g=mix(uC.rgb,vec3(.898,.725,.298),.22);vec3 k=g*g*(core*(.44+.50*hd+.34*cm)+halo*(1.+1.4*hd));o=vec4(k*uC.a*vV*(1.-uGy.x*.7),0);}'],

/* the sea around a hull: a small shade, and only a breath of the cargo colour */
glow:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;out vec2 vP;out vec3 vC;\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float a=winA(w)*smoothstep(0.,vz(.10),dot(P,uE)-1.);'+
'vC=c.rgb*a;gl_Position=a>.003?proj(P+(uR*vP.x+uU*(vP.y*.62+.10))*k.z*.95):vec4(2,2,0,1);}',
HEAD+'in vec2 vP;in vec3 vC;out vec4 o;void main(){float r=dot(vP,vP);o=vec4(vC*.105*exp(-r*3.6)*(1.-smoothstep(.7,1.,r)),0);}'],

/* wake: a widening V of broken foam, drawn as one ribbon half per instance (k.w = -1, +1) */
wake:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;out vec3 vA;out vec2 vN2;flat out float vHw;\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q)),L=k.z*(abs(k.w)>1.5?1.25:.95),j=float(gl_VertexID>>1)/14.,e=float(gl_VertexID&1);vec3 T;float len=texelFetch(uPath,ivec2(0,int(k.x)),0).w;'+
'float z=s-(j*L-k.z*.30)/len;vec3 P=at(k.x,z,T);float wd=k.z*(.055+.30*j);P=normalize(P+cross(P,T)*(k.y+sign(k.w)*e*wd));'+
'float run=smoothstep(0.,.05,q)*(1.-smoothstep(.97,1.,q));vA=vec3(e,j,winA(w)*smoothstep(0.,.015,z)*run*smoothstep(0.,vz(.08),dot(P,uE)-1.));vHw=abs(k.w)>1.5?1.:0.;vN2=vec2(j*7.-uWt*1.1,e*3.+sign(k.w)*7.);gl_Position=winA(w)*run>.002?proj(P*1.00015):vec4(2,2,0,1);}',
HEAD+NOISE+'in vec3 vA;in vec2 vN2;flat in float vHw;out vec4 o;void main(){float e=vA.x,j=vA.y;float ed=smoothstep(.45,.90,e)*(1.-smoothstep(.90,1.,e)),ce=exp(-e*e*(5.+16.*j))*.55;float n=.45+.9*vn(vec3(vN2*vec2(1.6,1.),1.));'+
'float a=(ed*.62+ce)*n*pow(1.-j,1.3)*vA.z*mix(.34,1.7,vHw);a=min(a,.95);o=vec4(mix(vec3(.80,.88,.93),vec3(.97,.985,1.),vHw)*a,a);}'],

/* 3D ships. Position on the globe is solved exactly like v1; the hull is then seen from a steady three-quarter height,
   so it turns with its course and never collapses into a top view */
ship:[HEAD+CAMU+PATHU+'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;layout(location=4)in vec4 f;layout(location=5)in vec4 vp;layout(location=6)in vec4 vn_;uniform float uLk;\n'+
'out vec3 vNn;out vec4 vC;out vec3 vL;flat out float vM;flat out float vHr;out float vSil;invariant gl_Position;\n'+
'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);'+
'float sk=f.z>1.5?smoothstep(w.z,w.w,uT):0.;float a=(f.z>1.5?smoothstep(w.x,w.y,uT)*(1.-smoothstep(.88,1.,sk)):winA(w))*(f.x>1.5?smoothstep(0.,.012,s):f.x>.5?1.:smoothstep(0.,.012,s)*(1.-smoothstep(.975,1.,s)))*(1.-smoothstep(f.y-.045,f.y,s))*smoothstep(0.,vz(.08),dot(P,uE)-1.);'+
'if(a<.004){gl_Position=vec4(2,2,0,1);return;}'+
'float pw=dot(P-uE,uF),ppu=uHf.y/uTan.y/pw,z=max(k.z*.5,5.5*uLk/ppu);vec2 d=vec2(dot(T,uR),dot(T,uU));d=f.w!=0.?vec2(f.w,-.20):d+vec2(1e-5,0);d=normalize(d);'+
'float e=.52,se=sin(e),ce=cos(e);vec3 gy_=uU*se+uF*ce,up=uU*ce-uF*se,F=uR*d.x+gy_*d.y,S=uR*d.y-gy_*d.x;float sd=c.w*6.283,go=step(.001,q)*step(q,.999)*.6+.4;'+
'vec3 p=vp.xyz;p.x+=vp.w*(.020*sin(uWt*3.3+p.y*7.+sd)+.012*sin(uWt*5.1+p.z*9.+sd*2.));p.z+=vp.w*.014*sin(uWt*2.7+p.y*5.+sd);'+
'float ro=.050*sin(uWt*1.25+sd)*go,pi_=.036*sin(uWt*1.62+sd*1.7)*go+sk*.75;ro+=sk*.5;vec3 n=vn_.xyz;'+
'p=vec3(p.x*cos(pi_)-p.y*sin(pi_),p.x*sin(pi_)+p.y*cos(pi_),p.z);p=vec3(p.x,p.y*cos(ro)-p.z*sin(ro),p.y*sin(ro)+p.z*cos(ro));n=vec3(n.x*cos(pi_)-n.y*sin(pi_),n.x*sin(pi_)+n.y*cos(pi_),n.z);n=vec3(n.x,n.y*cos(ro)-n.z*sin(ro),n.y*sin(ro)+n.z*cos(ro));'+
'p.y+=.018*sin(uWt*1.9+sd)*go-sk*1.35;vec3 V=P*1.0004+(F*p.x+up*p.y+S*p.z)*z;vNn=F*n.x+up*n.y+S*n.z;vM=vn_.w;vHr=f.z;vL=p;if(sk<.001)vL.y=max(vL.y,-.01);vC=vec4(mix(c.rgb,c.rgb*vec3(.42,.30,.26),sk),a);vSil=smoothstep(30.,78.,z*2.*ppu/uLk);'+
'float dp=dot(V-uE,uF);vec4 g=proj(V);gl_Position=vec4(g.xy,(dp*.2-1.)*g.w,g.w);}',
HEAD+CAMU+'in vec3 vNn;in vec4 vC;in vec3 vL;flat in float vM;flat in float vHr;in float vSil;out vec4 o;\n'+
'void main(){if(vC.a<.004||vL.y<-.012)discard;vec3 n=normalize(vNn),V=-uF;if(dot(n,V)<0.)n=-n;float l=dot(n,uS),df=max(l,0.);vec3 iv=vec3(.945,.910,.835),fc=vC.rgb;float fac=smoothstep(.10,.30,distance(fc,vec3(.95,.92,.84)));'+
'vec3 k;float am=.42;if(vM<.5){k=vec3(.375,.235,.140)*(.88+.12*sin(vL.y*150.));}else if(vM<1.5)k=vec3(.560,.430,.280);else if(vM<2.5){k=mix(iv,fc,fac*.94);am=.78;k*=.95+.05*sin(vL.y*46.);}'+
'else if(vM<3.5){k=mix(vec3(.74,.30,.18),fc,fac);am=.62;}else if(vM<4.5)k=vec3(.330,.215,.125);else if(vM<5.5)k=vec3(.880,.690,.300);else k=vec3(.075,.055,.045);'+
'float sky=.5+.5*dot(n,uU);vec3 r=k*(am*mix(vM>1.5&&vM<3.5?vec3(.91,.88,.84):vec3(.66,.73,.88),vec3(1.),sky)+vec3(1.04,.97,.86)*df*(vM>1.5&&vM<3.5?.62:.92));if(vM>1.5&&vM<2.5)r+=k*vec3(.16,.13,.08)*max(dot(-n,uS),0.);'+
'if(vM>1.5&&vM<3.5){vec3 hv=normalize(uS+V);float gl=pow(max(dot(n,hv),0.),14.);r+=vHr*vec3(1.,.86,.58)*(gl*(.50+.12*sin(uWt*1.3+vL.y*4.))+.10*df);}r*=mix(.66,1.,vHr);r*=mix(.62,1.,smoothstep(-.02,.16,vL.y));float hz=length(r);r=mix(mix(iv,fc,fac)*mix(.52,1.03,smoothstep(.10,.34,vL.y))*mix(.66,1.06,vHr),r,vSil);'+
'float g=dot(r,vec3(.30,.55,.15));r=mix(r,vec3(g)*vec3(.80,.86,1.),uGy.x*.8);o=vec4(clamp(r,0.,1.)*vC.a,vC.a);}']
};}

/* ============================================================
   PROCEDURAL HULLS.  x forward, y up, z starboard; length ~1.6 like the v1 icon it replaces
   materials: 0 hull 1 deck 2 sail 3 pennant 4 spar 5 gilding 6 gun port
   ============================================================ */
function ship(kind,hi){
  var v=[];
  function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function crs(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function nrm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
  function pt(p,n,m,s){v.push(p[0],p[1],p[2],s||0,n[0],n[1],n[2],m);}
  function grid(fn,nu,nv,mat,sway){ /* smooth surface patch; normals by differences */
    nu=hi?nu:Math.max(1,Math.round(nu*.4));nv=hi?nv:Math.max(1,Math.round(nv*.5));var e=1e-3,P=[],N=[],i,j;
    for(i=0;i<=nu;i++)for(j=0;j<=nv;j++){var u=i/nu,w=j/nv;P.push(fn(u,w));var a=sub(fn(Math.min(1,u+e),w),fn(Math.max(0,u-e),w)),b=sub(fn(u,Math.min(1,w+e)),fn(u,Math.max(0,w-e))),n=crs(a,b);
      if(Math.hypot(n[0],n[1],n[2])<1e-12){var uu=Math.min(.98,Math.max(.02,u)),ww=Math.min(.98,Math.max(.02,w));n=crs(sub(fn(uu+e,ww),fn(uu-e,ww)),sub(fn(uu,ww+e),fn(uu,ww-e)));}N.push(nrm(n));}
    for(i=0;i<nu;i++)for(j=0;j<nv;j++){var q=[i*(nv+1)+j,(i+1)*(nv+1)+j,(i+1)*(nv+1)+j+1,i*(nv+1)+j+1];[0,1,2,0,2,3].forEach(function(k){var c=q[k],uu=(k===1||k===2?i+1:i)/nu,ww=(k>=2?j+1:j)/nv;pt(P[c],N[c],mat,sway?sway(uu,ww):0);});}}
  function quad(a,b,c,d,mat,s){var n=nrm(crs(sub(b,a),sub(c,a)));[a,b,c,a,c,d].forEach(function(p,i){pt(p,n,mat,s?s[[0,1,2,0,2,3][i]]:0);});}
  function spar(a,b,r0,r1,mat){var d=nrm(sub(b,a)),x=nrm(crs(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=crs(d,x),n=hi?6:3;
    for(var i=0;i<n;i++){var c0=i/n*6.28319,c1=(i+1)/n*6.28319;function q(c,p,r){return[p[0]+(x[0]*Math.cos(c)+y[0]*Math.sin(c))*r,p[1]+(x[1]*Math.cos(c)+y[1]*Math.sin(c))*r,p[2]+(x[2]*Math.cos(c)+y[2]*Math.sin(c))*r];}quad(q(c0,a,r0),q(c1,a,r0),q(c1,b,r1),q(c0,b,r1),mat==null?4:mat);}}
  /* hull from its beam and sheer curves; both sides, deck, transom, wales */
  function hull(o){var X=function(u){return o.x0+(o.x1-o.x0)*u;};
    function side(g){grid(function(u,w){var b=o.beam(u),y=-.03+(o.sheer(u)+.03)*w,f=w<.35?.66+.34*Math.sin(w/.35*1.5708):1-(o.tumble||.10)*Math.pow((w-.35)/.65,2);return[X(u)+(o.rake||0)*w*Math.pow(u,6),y,g*b*f];},22,6,0);
      (hi?o.wales||[.62,.88]:[.86]).forEach(function(w0){grid(function(u,w){var ww=w0+w*.055,b=o.beam(u),f=1-(o.tumble||.10)*Math.pow((ww-.35)/.65,2);return[X(u)+(o.rake||0)*ww*Math.pow(u,6),-.03+(o.sheer(u)+.03)*ww,g*(b*f+.006)];},20,1,5);});}
    side(1);side(-1);
    grid(function(u,w){var b=o.beam(u)*(1-(o.tumble||.10))*.98;return[X(u)+(o.rake||0)*Math.pow(u,6),o.sheer(u)-.014,(w*2-1)*b];},16,1,1);
    var bs=o.beam(0),ys=o.sheer(0);quad([o.x0,-.03,-bs*.7],[o.x0,-.03,bs*.7],[o.x0,ys,bs*.9],[o.x0,ys,-bs*.9],0);}
  /* castle: raised superstructure that follows the beam */
  function castle(o,u0,u1,h0,h1,gild){var X=function(u){return o.x0+(o.x1-o.x0)*u;},U=function(k){return u0+(u1-u0)*k;};
    [1,-1].forEach(function(g){grid(function(k,w){var u=U(k),b=o.beam(u)*(1-(o.tumble||.10));return[X(u),o.sheer(u)+h0+(h1-h0)*w,g*b*(1-.10*w)];},8,1,0);
      if(gild)grid(function(k,w){var u=U(k),b=o.beam(u)*(1-(o.tumble||.10));return[X(u),o.sheer(u)+h1-.022+.022*w,g*(b*.90+.007)];},8,1,5);});
    grid(function(k,w){var u=U(k),b=o.beam(u)*(1-(o.tumble||.10))*.90;return[X(u),o.sheer(u)+h1-.012,(w*2-1)*b];},6,1,1);
    [u0,u1].forEach(function(u){var b=o.beam(u)*(1-(o.tumble||.10)),y=o.sheer(u);quad([X(u),y+h0,-b],[X(u),y+h0,b],[X(u),y+h1,b*.9],[X(u),y+h1,-b*.9],0);});}
  /* square sail on a braced yard, full of wind */
  function square(x,y0,y1,w0,w1,br,belly){var c=Math.cos(br),s=Math.sin(br);
    grid(function(u,w){var z=(u*2-1)*(w0+(w1-w0)*w),y=y0+(y1-y0)*w,b=belly*Math.sin(Math.PI*(.12+.80*w))*(1-Math.pow(u*2-1,2)*.75)+.02;y+=(1-w)*.035*(1-Math.pow(u*2-1,2));return[x+b*c-z*s,y,b*s+z*c];},8,7,2,function(u,w){return Math.sin(Math.PI*w)*.9+(1-w)*.35;});
    spar([x+w1*1.10*s,y1+.012,-w1*1.10*c],[x-w1*1.10*s,y1+.012,w1*1.10*c],.011,.011);}
  function lateen(A,B,C,belly){grid(function(u,w){var p=[0,1,2].map(function(i){var a=A[i]+(B[i]-A[i])*u,b=A[i]+(C[i]-A[i])*u;return a+(b-a)*w;});p[2]+=belly*Math.sin(Math.PI*Math.pow(u,.8))*Math.sin(Math.PI*(.15+.7*w));return p;},9,6,2,function(u,w){return u*w;});
    var d=sub(B,A);spar([A[0]-d[0]*.06,A[1]-d[1]*.06,A[2]],[B[0]+d[0]*.05,B[1]+d[1]*.05,B[2]],.012,.007);}
  function pennant(x,y,l,h){grid(function(u,w){return[x-l*u,y+(w-.5)*h*(1-u*.72)+.012*Math.sin(u*6),.012*Math.sin(u*7)];},7,1,3,function(u){return u*2.4;});}
  function shrouds(x,y,h,b,n){if(!hi)return;[1,-1].forEach(function(g){for(var i=0;i<n;i++){var dx=(i-(n-1)/2)*.055-.03;spar([x+dx,y,g*b],[x,h,0],.0032,.0022,4);}});}
  function ports(o,u0,u1,n,w){if(!hi)return;[1,-1].forEach(function(g){for(var i=0;i<n;i++){var u=u0+(u1-u0)*i/(n-1),x=o.x0+(o.x1-o.x0)*u,b=o.beam(u)*(1-(o.tumble||.10)*Math.pow((w-.35)/.65,2))+.008,y=-.03+(o.sheer(u)+.03)*w,h=.017;quad([x-h,y-h,g*b],[x+h,y-h,g*b],[x+h,y+h,g*b],[x-h,y+h,g*b],6);}});}
  var o;
  if(kind===1){ /* galleon: high stern, three masts, square rig with a lateen mizzen */
    o={x0:-.68,x1:.62,rake:.10,tumble:.20,beam:function(u){return .165*Math.pow(Math.max(0,1-Math.pow(Math.max(0,(u-.42)/.58),2.6)),.62)*(u<.42?1-.20*Math.pow((.42-u)/.42,2):1)+.004;},sheer:function(u){return .200+.090*Math.pow(1-u,3)+.055*Math.pow(u,3);},wales:[.50,.74,.93]};
    hull(o);castle(o,0,.36,0,.105,1);castle(o,0,.20,.105,.195,1);castle(o,.74,.90,0,.070,1);ports(o,.18,.76,7,.60);
    spar([.66,.27,0],[1.00,.47,0],.018,.009);spar([.38,.20,0],[.38,.98,0],.019,.008);spar([.02,.18,0],[.02,1.24,0],.022,.008);spar([-.40,.30,0],[-.40,.92,0],.015,.007);
    square(.40,.40,.64,.270,.225,.80,.085);square(.40,.67,.88,.205,.150,.80,.065);square(.04,.40,.74,.330,.275,.80,.105);square(.04,.78,1.08,.250,.180,.80,.080);
    lateen([-.24,.40,.02],[-.60,.90,.02],[-.62,.44,.02],.07);pennant(.02,1.255,.22,.060);pennant(.38,.995,.15,.045);pennant(-.69,.62,.17,.085);
    shrouds(.02,.22,.98,.135,4);shrouds(.38,.24,.80,.105,3);
    if(hi){spar([1.00,.47,0],[.38,.96,0],.0028,.0022);spar([.38,.96,0],[.02,1.20,0],.0028,.0022);}
  }else if(kind===2){ /* galley: long, low, oars and one lateen */
    o={x0:-.74,x1:.70,rake:.06,tumble:.04,beam:function(u){return .105*Math.pow(Math.max(0,Math.sin(Math.PI*(.13+.80*u))),.75)+.004;},sheer:function(u){return .105+.10*Math.pow(1-u,5)+.030*Math.pow(u,4);},wales:[.80]};
    hull(o);castle(o,0,.14,0,.075,1);castle(o,.84,.95,0,.045,1);spar([.74,.115,0],[1.0,.135,0],.016,.006);spar([.08,.10,0],[.08,.88,0],.017,.008);
    lateen([.52,.24,.02],[-.40,1.06,.02],[-.44,.26,.02],.12);pennant(.08,.90,.18,.055);pennant(-.75,.42,.15,.075);
    var nO=hi?13:5;[1,-1].forEach(function(g){for(var i=0;i<nO;i++){var x=-.46+i*(.94/(nO-1));quad([x-.006,.090,g*.095],[x+.006,.090,g*.095],[x-.040,.004,g*.285],[x-.066,.004,g*.285],4);}});
  }else if(kind===3){ /* junk: flat ends, battened lugsails */
    o={x0:-.66,x1:.66,rake:.05,tumble:.02,beam:function(u){return .165*Math.pow(Math.max(0,Math.sin(Math.PI*(.20+.66*u))),.55);},sheer:function(u){return .165+.17*Math.pow(Math.abs(u-.46)/.54,2.4);},wales:[.86]};
    hull(o);castle(o,0,.22,0,.075,1);
    [[.36,.80,.20,.30,.36],[-.04,1.08,.27,.44,.44],[-.46,.74,.14,.34,.26]].forEach(function(M){var x=M[0],h=M[1],w=M[2],y0=M[3]-.06,H=h-y0;spar([x,.14,0],[x,h+.05,0],.018,.009);
      grid(function(u,k){var y=y0+H*k,hw=w*(1-.42*Math.pow(k,2.2));return[x-.05+(u*2-1)*hw-.03*k,y+(u-.5)*-.03+(k>.85?(k-.85)*.6*(1-u):0),.03+.045*Math.sin(Math.PI*u)*Math.sin(Math.PI*(.1+.8*k))+.012*Math.sin(k*31.4)];},6,14,2,function(u,k){return .3*u;});
      for(var i=0;i<(hi?6:3);i++){var k=(i+.2)/(hi?6:3),hw=w*(1-.42*Math.pow(k,2.2));spar([x-.05-hw-.03*k,y0+H*k+.015,.045],[x-.05+hw-.03*k,y0+H*k-.015,.045],.008,.008);}});
    pennant(-.04,1.145,.18,.055);
  }else{ /* caravel: light hull, low castle, lateen rig */
    o={x0:-.62,x1:.60,rake:.10,tumble:.10,beam:function(u){return .150*Math.pow(Math.max(0,1-Math.pow(Math.max(0,(u-.45)/.55),2.4)),.65)*(u<.45?1-.25*Math.pow((.45-u)/.45,2):1)+.004;},sheer:function(u){return .150+.085*Math.pow(1-u,3)+.085*Math.pow(u,3);},wales:[.60,.90]};
    hull(o);castle(o,0,.30,0,.085,1);spar([.62,.21,0],[.84,.31,0],.013,.007);
    spar([.16,.14,0],[.18,1.00,0],.020,.008);spar([-.24,.18,0],[-.23,.84,0],.016,.007);spar([-.54,.28,0],[-.54,.66,0],.012,.006);
    lateen([.60,.30,.02],[-.16,1.18,.02],[-.17,.30,.02],.13);lateen([-.06,.32,.02],[-.52,.95,.02],[-.54,.33,.02],.09);lateen([-.42,.36,.02],[-.74,.74,.02],[-.75,.38,.02],.06);
    pennant(.18,1.03,.18,.055);pennant(-.62,.52,.13,.065);shrouds(.16,.17,.84,.120,3);shrouds(-.24,.21,.70,.110,2);
  }
  /* fit the old icon's footprint, so every label computed around it stays valid */
  var mx=0,my=0,i;for(i=0;i<v.length;i+=8){mx=Math.max(mx,Math.abs(v[i]));my=Math.max(my,v[i+1]);}
  var sc=Math.min(1.12/mx,1.62/my);for(i=0;i<v.length;i+=8){v[i]*=sc;v[i+1]*=sc;v[i+2]*=sc;}
  return{v:new Float32Array(v),n:v.length/8,tris:v.length/24};
}

/* great-circle curve through the historical waypoints: centripetal Catmull-Rom on the sphere itself */
function curve(pts,ll,step){
  var P=pts.map(function(p){return ll(p[0],p[1]);}),n=P.length,d=[],i,j;
  function mix(a,b,k){return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];}
  function un(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
  function gap(a,b){return Math.max(1e-5,Math.sqrt(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])));}
  for(i=0;i<n-1;i++){var b=P[i],c=P[i+1],a=i?P[i-1]:un(mix(b,c,-1)),e=i<n-2?P[i+2]:un(mix(b,c,2)),t0=0,t1=t0+gap(a,b),t2=t1+gap(b,c),t3=t2+gap(c,e);
    for(j=0;j<step;j++){var t=t1+(t2-t1)*j/step,A1=mix(a,b,(t-t0)/(t1-t0)),A2=mix(b,c,(t-t1)/(t2-t1)),A3=mix(c,e,(t-t2)/(t3-t2)),B1=mix(A1,A2,(t-t0)/(t2-t0)),B2=mix(A2,A3,(t-t1)/(t3-t1));d.push(un(mix(B1,B2,(t-t1)/(t2-t1))));}}
  d.push(P[n-1]);return d;
}
/* row: equal-arc samples. sigma in samples. The caller lowers it until no new land is touched */
function soften(row,sg){var n=row.length,o=[],R=Math.ceil(sg*2.5);if(sg<.5)return row.slice();for(var i=0;i<n;i++){var s=Math.min(sg,i/2.5,(n-1-i)/2.5);if(s<.4){o.push(row[i]);continue;}var a=[0,0,0],w=0,r=Math.min(R,i,n-1-i);for(var j=-r;j<=r;j++){var k=Math.exp(-j*j/(2*s*s)),p=row[i+j];a[0]+=p[0]*k;a[1]+=p[1]*k;a[2]+=p[2]*k;w+=k;}var l=Math.hypot(a[0],a[1],a[2]);o.push([a[0]/l,a[1]/l,a[2]/l]);}return o;}
/* ── v2.1 · sea lanes, the same for every episode ──
   ll: waypoints. road: [[i,j],...] legs that are overland on purpose. Sea legs become one smooth curve each and meet the road at the port.
   Result: M points at equal distance; .road[i] = 1 overland, 2 = the check found land where there should be sea (no ship ever goes there) */
function lane(ll,road,geo,M,onLand){
  var cut=[0],kind=[],n=ll.length,i,j,d=[],f=[];
  (road||[]).forEach(function(q){if(q[0]>cut[cut.length-1]){cut.push(q[0]);kind.push(0);}cut.push(q[1]);kind.push(1);});
  if(cut[cut.length-1]<n-1){cut.push(n-1);kind.push(0);}
  for(i=0;i<kind.length;i++){var c=curve(ll.slice(cut[i],cut[i+1]+1),geo,80);if(i)c.shift();for(j=0;j<c.length;j++){d.push(c[j]);f.push(kind[i]);}}
  var L=[0],o=[],k=1;for(i=1;i<d.length;i++)L.push(L[i-1]+Math.hypot(d[i][0]-d[i-1][0],d[i][1]-d[i-1][1],d[i][2]-d[i-1][2]));
  var T=L[L.length-1]||1e-6;o.road=new Uint8Array(M);o.hits=0;o.len=T;
  for(i=0;i<M;i++){var x=T*i/(M-1);while(k<L.length-1&&L[k]<x)k++;var h=Math.max(0,Math.min(1,(x-L[k-1])/((L[k]-L[k-1])||1))),a=d[k-1],b=d[k],p=[a[0]+(b[0]-a[0])*h,a[1]+(b[1]-a[1])*h,a[2]+(b[2]-a[2])*h],l=Math.hypot(p[0],p[1],p[2]);p=[p[0]/l,p[1]/l,p[2]/l];o.push(p);
    if(f[k])o.road[i]=1;else if(onLand&&onLand(Math.atan2(p[0],p[2])*57.29577951308232,Math.asin(Math.max(-1,Math.min(1,p[1])))*57.29577951308232)){o.road[i]=2;o.hits++;}}
  return o;}
/* stretches of open water, as index pairs */
function runs(flag,min){var o=[],s=-1,i;for(i=0;i<=flag.length;i++){var w=i<flag.length&&!flag[i];if(w&&s<0)s=i;if(!w&&s>=0){if(i-1-s>=min)o.push([s,i-1]);s=-1;}}return o;}
/* fewer points for the flat map, within tol degrees */
function thin(p,tol){if(p.length<3)return p;var keep=new Uint8Array(p.length),st=[[0,p.length-1]];keep[0]=keep[p.length-1]=1;while(st.length){var q=st.pop(),a=p[q[0]],b=p[q[1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1e-9,m=0,mi=-1;for(var i=q[0]+1;i<q[1];i++){var e=Math.abs((p[i][0]-a[0])*dy-(p[i][1]-a[1])*dx)/l;if(e>m){m=e;mi=i;}}if(m>tol){keep[mi]=1;st.push([q[0],mi],[mi,q[1]]);}}return p.filter(function(_,i){return keep[i];});}
/* the same fact twice: one full date in both, or the same words in another order */
function sameFact(a,b){function dt(s){return(String(s).match(/\d{3,4}\.\d{1,2}(?:\.\d{1,2})?/g)||[]);}function wd(s){return String(s).toLowerCase().split(/[\s·,()~→\-–—]+/).filter(Boolean).sort().join('|');}
  var x=dt(a),y=dt(b);return wd(a)===wd(b)||x.some(function(v){return y.indexOf(v)>=0;});}
/* ── v2.2 · 경로 하나에 진행률 하나 ──
   몸통 리본을 만들 때 쓴 꼭짓점 표(x,y,z,s)를 화살촉도 그대로 읽는다. 셰이더가 몸통을 자르는 값과 같은 t 를 넣으면
   몸통 끝과 촉의 중심이 같은 점이다. getPointAt(t) · getTangentAt(t) 의 t 는 길이 비율(0~1) */
function path(rows,len){
  var n=rows.length/4;
  function at(t){var a=0,b=n-1,m;while(b-a>1){m=(a+b)>>1;if(rows[m*4+3]<=t)a=m;else b=m;}var p=a*4,q=b*4,d=rows[q+3]-rows[p+3],k=d>0?Math.max(0,Math.min(1,(t-rows[p+3])/d)):1;return[rows[p]+(rows[q]-rows[p])*k,rows[p+1]+(rows[q+1]-rows[p+1])*k,rows[p+2]+(rows[q+2]-rows[p+2])*k];}
  /* span: 촉이 덮는 길이. 그 길이만큼의 방향이라 꺾인 길에서도 촉이 떨지 않는다 */
  function tan(t,span){span=Math.max(1e-4,Math.min(1,span||.01));var a=Math.max(0,Math.min(1-span,t-span)),p=at(a),q=at(a+span),d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(d[0],d[1],d[2])||1;return[d[0]/l,d[1]/l,d[2]/l];}
  return{len:len||1,getPointAt:at,getTangentAt:tan};
}
/* 화살촉 정점: 중심(3) 옆(3) 앞(3) uv(2). w = 촉 1칸의 크기, uv = 촉의 꼭짓점들 */
function head(P,t,w,uv,long){
  var c=P.getPointAt(t),f=P.getTangentAt(t,long*w/P.len),r=c[0]*c[0]+c[1]*c[1]+c[2]*c[2],k=(f[0]*c[0]+f[1]*c[1]+f[2]*c[2])/r,l,s,o=new Float32Array(uv.length*11);
  f=[f[0]-c[0]*k,f[1]-c[1]*k,f[2]-c[2]*k];l=Math.hypot(f[0],f[1],f[2])||1;f=[f[0]/l,f[1]/l,f[2]/l];
  s=[c[1]*f[2]-c[2]*f[1],c[2]*f[0]-c[0]*f[2],c[0]*f[1]-c[1]*f[0]];l=Math.hypot(s[0],s[1],s[2])||1;s=[s[0]/l,s[1]/l,s[2]/l];
  for(var i=0;i<uv.length;i++)o.set([c[0],c[1],c[2],s[0],s[1],s[2],f[0],f[1],f[2],uv[i][0],uv[i][1]],i*11);
  return o;
}
/* 막 출발한 길에서는 촉이 몸통보다 길지 않다 */
function grow(P,t,w,long){return Math.max(.001,Math.min(1,t*P.len/(long*w)));}
/* 화면 좌표로 그리는 화살표(1·2차 대전): 길이 비율 t 까지의 몸통, 그 끝점, 끝점의 방향. neck = 점선이어도 촉에 이어 붙일 실선 길이 */
function cut(r,t,span,neck){
  var L=[0],i,n=r.length;for(i=1;i<n;i++)L.push(L[i-1]+Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]));
  var T=L[n-1],x=T*Math.max(0,Math.min(1,t));if(!(T>0)||!(x>0))return null;
  function at(d){for(var j=1;j<n-1&&L[j]<d;)j++;var k=Math.max(0,Math.min(1,(d-L[j-1])/((L[j]-L[j-1])||1)));return[r[j-1][0]+(r[j][0]-r[j-1][0])*k,r[j-1][1]+(r[j][1]-r[j-1][1])*k];}
  function part(a,b){var o=[at(a)];for(var j=0;j<n;j++)if(L[j]>a&&L[j]<b)o.push(r[j]);o.push(at(b));return o;}
  span=Math.min(T,span);var a=Math.max(0,Math.min(T-span,x-span)),p=at(a),q=at(a+span),m=Math.max(0,x-(neck||0));
  return{pts:part(0,x),p:at(x),ang:Math.atan2(q[1]-p[1],q[0]-p[0]),len:x,body:m>0?part(0,m):null,neck:part(m,x)};
}
/* ── v2.2 · 카메라 비행 ──
   임계 감쇠 스프링의 정확한 해. 프레임 간격(dt)이 들쭉날쭉해도 같은 곡선을 지나고, 출발할 때 튀지 않으며, 비행 중 목표가 바뀌어도 속도가 이어진다.
   손으로 돌리거나 즉시 옮긴 축은 남은 속도를 버린다. o.log = 고도를 로그로, o.eps = 멈춤 문턱(도), o.pad = 자막·버튼 여백의 목표 */
function fly(S,dt,tau,o){
  var F=S.fl||(S.fl={v:[0,0,0,0,0]}),V=F.v,w=1.58/tau,e=Math.exp(-w*dt),ep=o.eps,mv=false,ch=false;
  function go(i,x,to){var d=x-to,m=(V[i]+w*d)*dt;V[i]=(V[i]-w*m)*e;return to+(d+m)*e;}
  if(F.lon!==S.lon||F.lat!==S.lat||(S.tlon===S.lon&&S.tlat===S.lat))V[0]=V[1]=0;
  if(F.dist!==S.bdist||S.tdist===S.bdist)V[2]=0;
  if(Math.abs(S.tlon-S.lon)>ep||Math.abs(S.tlat-S.lat)>ep||Math.abs(V[0])+Math.abs(V[1])>ep/16){S.lon=go(0,S.lon,S.tlon);S.lat=Math.max(-85,Math.min(85,go(1,S.lat,S.tlat)));mv=true;}else V[0]=V[1]=0;
  if(Math.abs(S.tdist-S.bdist)>ep*.027||Math.abs(V[2])>ep*.0017){if(o.log&&S.bdist>1&&S.tdist>1)S.bdist=1+Math.exp(go(2,Math.log(S.bdist-1),Math.log(S.tdist-1)));else S.bdist=go(2,S.bdist,S.tdist);mv=true;}else V[2]=0;
  F.lon=S.lon;F.lat=S.lat;F.dist=S.bdist;
  var p=o.pad,z=S.W+'x'+S.H;
  if(p){if(!S.padE||F.z!==z||S.reduce){V[3]=V[4]=0;S.padE={t:p.t,b:p.b};F.z=z;}
    else if(Math.abs(S.padE.t-p.t)>.2||Math.abs(S.padE.b-p.b)>.2){S.padE={t:go(3,S.padE.t,p.t),b:go(4,S.padE.b,p.b)};ch=true;}
    else if(S.padE.t!==p.t||S.padE.b!==p.b){V[3]=V[4]=0;S.padE={t:p.t,b:p.b};ch=true;}}
  /* 비행 중에만 60fps. 기기가 따라오지 못하면 고르게 30fps 로 돌아가고, 30초·1분·2분… 간격으로만 다시 시도한다 */
  if(mv&&S.flying&&!slow(S)){F.n=(F.n||0)+1;if(dt>24)F.bad=(F.bad||0)+1;if(F.n>=24){if(F.bad>F.n*.3){S.back=Math.min(240,(S.back||15)*2);S.no60=performance.now()+S.back*1000;}F.n=F.bad=0;}}
  S.flying=mv;return mv||ch;
}
function slow(S){return S.no60>performance.now();}
function rate(S,preset){return S.flying&&!slow(S)&&preset.q>0?Math.max(60,preset.fps):preset.fps;}
/* 9편 공통: 화면 배율은 1.5 까지만 쓴다. 이 파일 뒤에 만들어지는 모든 캔버스에 적용된다 */
(function(){try{var d=Object.getOwnPropertyDescriptor(window,'devicePixelRatio'),g=d&&d.get;if(g&&d.configurable)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:function(){return Math.min(1.5,g.call(window)||1);}});}catch(e){}})();
window.USAN_GFX={version:'2.4',std:std,ATLAS:ATLAS,terr:terr,quiet:quiet,edge:edge,quietEdge:quietEdge,path:path,head:head,grow:grow,cut:cut,fly:fly,rate:rate,lane:lane,runs:runs,thin:thin,sameFact:sameFact,PRESETS:PRESETS,ORDER:['eco','normal','high','ultra'],REL:REL,shaders:shaders,ship:ship,curve:curve,soften:soften};
})();
