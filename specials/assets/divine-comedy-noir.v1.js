/* 우산노트 · 신곡 다크 시네마틱 v1.0 — 바위 절벽 · 은하수 밤하늘 · 비치는 수면 · 고딕 아치 · 빛 기둥
   divine-comedy-3d.html 의 엔진이 K(three 조각 + 공용 셰이더)를 넘기면 장면 그룹에 모형을 더한다.
   좌표·카메라·시간표는 엔진 것을 그대로 쓰므로 자막·낭독 시각은 달라지지 않는다. */
(function(){
'use strict';
var G=window.USN_FORGE, N={}, K, U, PI=Math.PI;
/* ── 밤하늘: 은하수 띠 + 먼지 골 + 성운 + 작은 별 세 겹 ── */
N.STAR=`
vec3 cellStar(vec3 d,float s,float th,float px){vec3 p=d*s,i=floor(p);float h=h31(i);if(h<th)return vec3(0.);vec3 q=i+.5+(vec3(h31(i+7.),h31(i+13.),h31(i+29.))-.5)*.7;if(abs(length(q)-s)>.55)return vec3(0.);
 vec3 c=normalize(q);float r=length(d-c),b=h31(i+3.);b=pow(b,5.)*.95+.05;float z=px*(.62+.8*b);float k=exp(-r*r/(z*z));float tw=.78+.22*sin(uT*(.3+.8*h31(i+5.))+h*60.);
 vec3 hue=mix(vec3(.72,.84,1.),vec3(1.,.86,.68),smoothstep(.55,.95,h31(i+19.)));return hue*(k*b*1.9+exp(-r/(px*3.2))*b*b*.16)*tw;}
vec3 nightSky(vec3 d,float px){vec3 n=normalize(vec3(.42,-1.,-.34));float b=dot(d,n)+(vn(d*2.1+3.)-.5)*.16;float w=exp(-b*b*17.),core=exp(-b*b*70.);
 float f=.5,f2=.5,du=0.,dust=0.;if(w>.015){f=fbm(d*3.2+5.);f2=fbm(d*8.5+f*1.7);du=1.-abs(vn(d*5.1+f*2.2)*2.-1.);du=smoothstep(.52,.97,du*.72+f2*.42)*exp(-b*b*60.);dust=pow(vn(d*190.)*vn(d*97.+3.),3.2);}else f2=vn(d*8.5+3.);
 float ca=.35+.65*smoothstep(-.5,.9,dot(d,normalize(vec3(.70,.12,.70))));
 vec3 c=mix(vec3(.10,.15,.30),vec3(.44,.35,.36),core)*w*(.30+4.6*f*f2)*ca;c*=1.-.86*du;
 c+=vec3(.30,.09,.22)*pow(max(f2-.44,0.)*2.,2.)*w*.9+vec3(.03,.13,.20)*pow(max(vn(d*2.4+11.)*.7+f2*.3-.45,0.)*2.4,2.);
c+=vec3(.62,.68,.85)*dust*w*(1.-du)*1.05*ca;
 c+=cellStar(d,26.,.72,px*1.35)*1.15+cellStar(d,61.,.66,px)*.85;c+=cellStar(d,118.,.60,px*.85)*(.35+.9*w);return c;}
`;
N.skyFrag=N.STAR+`uniform float uHz;void main(){vec3 d=normalize(vD);vec3 c=skyC(d);if(uStar>.003){float px=max(length(fwidth(d))*.72,.0009);float lo=mix(1.,smoothstep(-.01,.24,d.y),uHz);float gl=dot(c,vec3(.4));c+=nightSky(d,px)*uStar*lo*(1.-smoothstep(.35,1.1,gl));}gl_FragColor=vec4(c+dth(),1.);}`;
N.uHz={value:0};
/* 바위 결에 갈라진 면을 더한다: 8칸 보로노이 */
N.FACET=`vec2 wr(vec3 p){vec3 i=floor(p-.5);float a=9.,b=9.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=i+vec3(x,y,z);vec3 o=vec3(h31(g),h31(g+31.),h31(g+57.));vec3 r=g+o-p;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
`;

function geo(f){ var o=f.out(), g=new K.BufferGeometry(); g.setAttribute('position',new K.Attr(o.p,3)); g.setAttribute('normal',new K.Attr(o.n,3)); g.setAttribute('uv',new K.Attr(o.u,2)); g.setAttribute('color',new K.Attr(o.c,3)); return g; }
function F(){ return new G.Forge(); }
function mesh(f,m){ var x=new K.Mesh(geo(f),m); x.frustumCulled=false; return x; }
var TX={}; function tex(kind,seed){ var k=kind+seed; if(TX[k]) return TX[k]; var t=new K.Texture(G.leaf(kind,seed)); t.generateMipmaps=true; t.minFilter=1008; t.magFilter=1006; t.anisotropy=4; t.needsUpdate=true; return TX[k]=t; }

/* 잎·잔가지 판: 뒤에서 오는 빛이 잎을 통과한다 */
function cards(kind,seed,col,o){ o=o||{}; return K.mat({ side:K.Double, vertexShader:`varying vec3 vW,vN,vC;varying vec2 vU;varying float vZ;attribute vec3 color;uniform float uT,uSway;void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=color;vU=uv;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 #ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
 #endif
 vec4 w=modelMatrix*p;float s=uSway*max(position.y,0.);w.x+=sin(uT*.41+w.x*.9+w.z*.5)*s+sin(uT*1.3+w.y*5.+w.x*3.)*s*.35;w.z+=cos(uT*.35+w.z*.8)*s;vW=w.xyz;vN=normalize(n);vec4 m=viewMatrix*w;vZ=length(m.xyz);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`${K.noise}${K.lib}uniform sampler2D uMap;uniform vec3 uCol,uRimC;uniform float uThin,uCut;varying vec3 vW,vN,vC;varying vec2 vU;varying float vZ;void main(){vec4 t=texture2D(uMap,vU);if(t.a<uCut)discard;vec3 n=normalize(vN),v=normalize(vW-cameraPosition);
 float b=vn(vW*2.3);vec3 c=uCol*vC*(t.r*1.35+.05)*(.55+.75*b);vec3 l=mix(uGnd,uSky,smoothstep(-.6,.9,n.y))*(.45+.55*smoothstep(-.5,.7,n.y));l+=uSunC*(max(dot(n,uSun),0.)*1.1+uThin*pow(max(dot(v,uSun),0.),3.)*1.8);
 for(int i=0;i<3;i++){vec3 d=uLP[i].xyz-vW;float r=length(d),q=r/uLP[i].w;l+=uLC[i]*(max(dot(n,d/max(r,.001)),0.)*.7+.3)*exp(-q*q*2.);}
 c*=l;c+=uRimC*uCol*t.r*pow(1.-abs(dot(n,v)),2.2)*.75*smoothstep(-.2,.8,n.y);gl_FragColor=vec4(mix(c,skyC(v),fogF(vZ)),1.);}` },
 { uMap:{value:tex(kind,seed)}, uCol:{value:K.col(col)}, uThin:{value:o.thin==null?1:o.thin}, uCut:{value:o.cut||.36}, uSway:{value:o.sway==null?.008:o.sway} }); }

/* 빛 기둥: 가장자리로 갈수록 사라지는 원뿔 + 흐르는 먼지 결 */
function shaft(r0,r1,h,col,a){ var f=F(); f.lathe(0,0,0,[[r1,0],[r0,h]],40); var m=K.mat({ side:K.Double, transparent:true, depthWrite:false, blending:K.Additive, vertexShader:`varying vec3 vW,vN;varying vec2 vP;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vP=vec2(atan(position.x,position.z),position.y);vec4 m=viewMatrix*w;vZ=length(m.xyz);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`${K.noise}${K.lib}uniform vec3 uCol;uniform float uA,uH;varying vec3 vW,vN;varying vec2 vP;varying float vZ;void main(){vec3 v=normalize(cameraPosition-vW);float e=abs(dot(normalize(vN),v));e=pow(e,2.6);float y=vP.y/uH;float st=.55+.75*vn(vec3(cos(vP.x)*4.,sin(vP.x)*4.,uT*.05))*vn(vec3(cos(vP.x)*11.,sin(vP.x)*11.,3.-uT*.03));float du=.72+.5*fbm(vec3(vW.xz*.7,vW.y*.35-uT*.06));
 gl_FragColor=vec4(uCol*e*st*du*smoothstep(0.,.10,y)*pow(1.-.62*y,1.4)*smoothstep(1.,.72,y)*uA*exp(-vZ*uFogK*.7),1.);}` },{ uCol:{value:K.col(col)}, uA:{value:a}, uH:{value:h} }); var x=new K.Mesh(geo(f),m); x.renderOrder=9; x.frustumCulled=false; x.A=m.uniforms.uA; return x; }
/* 창으로 새는 불빛 */
function glowMat(col,k){ return K.mat({ side:K.Double, vertexShader:'varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vZ=length(m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader:`${K.noise}${K.lib}uniform vec3 uCol;varying vec3 vW;varying float vZ;void main(){float f=.62+.5*vn(vec3(vW*2.2)+uT*.12)+.12*sin(uT*1.7+vW.y*3.);gl_FragColor=vec4(mix(uCol*f*${(k||1.4).toFixed(2)},skyC(normalize(vW-cameraPosition)),fogF(vZ)*.8),1.);}` },{ uCol:{value:K.col(col)} }); }

/* ── 고딕 관문: 겹아치 · 박공 · 첨탑 · 버팀벽 ── ruin 이면 위쪽이 무너져 있다 */
function portal(f,w,h,o){ o=o||{}; var i,x; f.gothicArch(w,h,w*.5,{n:14}); f.at(0,0,-w*.12); f.gothicArch(w*.8,h*.96,w*.34,{n:12,tracery:o.tracery,sill:o.sill||0}); f.end();
  var top=h+w*.98; var ar=G.arch(w,h,1.05,14,w*.2), gb=ar.map(function(q){ var m=Math.min(1,Math.abs(q[0])/(w*.86)); return [q[0]*1.02,Math.max(q[1],top+w*.72-m*(top+w*.72-h-w*.12))]; }); f.band(ar.slice(1,-1),gb.slice(1,-1),w*.16,w*.2); f.box(0,(h+w*.2)/2,-w*.4,w*2.1,h+w*1.2,w*.06); [-1,1].forEach(function(s){ f.tube([[s*w*.92,h+w*.1,w*.22],[s*w*.46,h+w*.98,w*.22],[0,top+w*.82,w*.22]],w*.035,6); for(i=1;i<7;i++) f.box(s*w*.92*(1-i/7),h+w*.1+(top+w*.72-h-w*.1)*i/7+w*.07,w*.22,w*.09,w*.1,w*.09,.4);
    for(x=0;x<2;x++){ var X=s*(w*.86+x*w*.62), H=h*(1.12-x*.3); f.box(X,H*.28,0,w*.36,H*.56,w*.62); f.box(X,H*.58,w*.02,w*.42,w*.06,w*.68,.86); f.box(X,H*.78,0,w*.28,H*.4,w*.46); f.pinnacle(X,H*.96,0,w*.24,w*(1.25-x*.3)); f.at(X,H*.16,w*.32,0,.34); f.gothicArch(w*.62,h*.62,w*.2,{n:7}); f.end(); } });
  f.ring(0,h+w*.98,w*.23,w*.2,w*.03,5); f.box(0,top+w*.86,w*.22,w*.05,w*.34,w*.05); f.box(0,top+w*.9,w*.22,w*.2,w*.05,w*.05); return f; }
/* 수도원 폐허: 회랑 아치가 이어지다가 무너진다 */
function abbey(f,n,w,h,seed){ var r=G.rng(seed); for(var i=0;i<n;i++){ var k=1-Math.max(0,(i-n*.55)/n)*1.1, x=i*w*1.42; f.at(x,0,0); if(k>.62||r()>.4) f.gothicArch(w,h*Math.min(1,k),w*.42,{n:11,tracery:i%2===0&&k>.9,sill:h*.2}); f.box(-w*.71,h*.62*k,0,w*.3,h*1.24*k,w*.62); f.box(-w*.71,h*.4*k,-w*.55,w*.22,h*.8*k,w*.5,1,.4); if(k>.9){ f.pinnacle(-w*.71,h*1.2,0,w*.26,w*1.5); f.box(0,h+w*1.06,0,w*1.5,w*.34,w*.34); f.box(0,h+w*1.27,0,w*1.5,w*.07,w*.44); } else for(var j=0;j<4;j++) f.rock((r()-.5)*w*1.2,w*.1,(r()-.3)*w*1.3,w*.2*r()+.06,w*.16,w*.2,i*9+j,{d:1,cuts:9}); f.end(); } return f; }
/* 먼 대성당: 쌍탑과 첨탑, 날개 버팀벽 */
function cathedral(f,g,s){ var i,j; f.at(0,0,0,0,s); g.at(0,0,0,0,s); f.box(0,1.5,-2.6,1.7,3,5.2); [-1,1].forEach(function(k){ f.quad([k*.95,3,-5.2],[k*.95,3,0],[0,4.2,0],[0,4.2,-5.2]); f.box(k*1.55,.85,-2.6,1.4,1.7,5); f.box(k*1.15,2.6,0,1.0,5.2,1.0); f.box(k*1.15,5.25,0,1.12,.1,1.12); f.box(k*1.15,6.1,0,.8,1.6,.8); for(i=0;i<4;i++) f.pinnacle(k*1.15+(i%2?.42:-.42),5.2,(i>1?.42:-.42),.17,1.35); f.at(k*1.15,6.9,0,PI/8); f.lathe(0,0,0,[[.46,0],[.4,.12],[.02,3.1],[0,3.2]],8); f.end();
    for(i=0;i<6;i++){ var z=-.7-i*.85; f.box(k*2.3,1.15,z,.28,2.3,.2); f.pinnacle(k*2.3,2.25,z,.2,1.0); f.tube([[k*2.25,2.15,z],[k*1.7,2.75,z],[k*.9,2.95,z]],.06,5); g.at(k*.86,1.8,z+.42,k*PI/2); g.slab(G.arch(.34,.5,1.05,6),0,.03); g.end(); g.at(k*2.26,.5,z+.42,k*PI/2); g.slab(G.arch(.34,.42,1.05,6),0,.03); g.end(); }
    g.at(k*1.15,5.45,.42); g.slab(G.arch(.26,.72,1.05,6),0,.02); g.end(); g.at(k*1.15,3.3,.52); g.slab(G.arch(.34,.9,1.05,6),0,.02); g.end(); });
  f.at(0,0,.35,0,.62); f.gothicArch(1.2,1.35,.7,{n:10}); f.end(); f.ring(0,3.35,.06,.46,.07,8); g.lathe(0,0,0,[],3); for(i=0;i<16;i++){ var a=i/16*PI*2,b=(i+1)/16*PI*2; g.tri([0,3.35,.03],[Math.cos(a)*.42,3.35+Math.sin(a)*.42,.03],[Math.cos(b)*.42,3.35+Math.sin(b)*.42,.03]); } g.at(0,0,.2); g.slab(G.arch(.6,.72,1.05,8),0,.02); g.end(); f.at(0,4.1,-3.4,PI/8); f.lathe(0,0,0,[[.34,0],[.3,.5],[.02,3.6],[0,3.7]],8); f.end(); f.end(); g.end(); }

/* ── 비치는 바다 ── 물 위쪽 세상을 거꾸로 한 번 더 그려 물결로 흔든다 */
function sea(mesh,y){ var rt=new K.Target(512,288), cam=new K.Camera(35,1,.4,900), tm=new K.Matrix4(), busy=false, H={k:0}; var m=K.mat({ transparent:false, side:K.Front, vertexShader:'varying vec3 vW;varying vec4 vR;varying float vZ;uniform mat4 uTM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;vec4 m=viewMatrix*w;vZ=length(m.xyz);gl_Position=projectionMatrix*m;}',
 fragmentShader:`${K.noise}${K.lib}uniform sampler2D uRe;uniform float uK;uniform vec3 uDeep;varying vec3 vW;varying vec4 vR;varying float vZ;
 float wv(vec2 p,float t){return vn(vec3(p*vec2(.55,1.),t))*.60+vn(vec3(p*vec2(1.5,2.5)+4.,t*1.6))*.28+vn(vec3(p*vec2(4.2,6.1)+9.,t*2.3))*.12;}
 void main(){vec2 p=mat2(.88,.47,-.47,.88)*vW.xz;float t=uT*.17,e=.07;float a=wv(p,t),x=wv(p+vec2(e,0.),t),z=wv(p+vec2(0.,e),t);float fl=1./(1.+vZ*.028);vec3 n=normalize(vec3((a-x)*2.3*fl,1.,(a-z)*2.3*fl));vec3 v=normalize(vW-cameraPosition),r=reflect(v,n);r.y=abs(r.y);
 float fr=.10+.90*pow(1.-max(dot(-v,n),0.),4.2);vec3 s=skyC(r);if(uK>.01){vec2 u=vR.xy/vR.w;vec2 o=n.xz*vec2(.10,.20);vec3 q=vec3(0.);for(int i=0;i<4;i++){float f=.35+float(i)*.42;q+=texture2D(uRe,clamp(u+o*f,.002,.998)).rgb;}q*=.25;s=mix(s,q,uK);}
 vec3 c=mix(uDeep*(.45+.8*a),s*1.05,clamp(fr+.10,0.,1.));float g=pow(max(dot(r,uSun),0.),48.);c+=uSunC*g*.8;
 for(int i=0;i<3;i++){vec3 d=uLP[i].xyz-vW;float l=length(d),k=l/uLP[i].w;c+=uLC[i]*(pow(max(dot(r,d/l),0.),30.)*1.2*exp(-k*k*.5));}
 float crest=smoothstep(.66,.86,a)*fl;c+=mix(vec3(.10,.16,.24),uSunC,.3)*crest*.30;gl_FragColor=vec4(mix(c,skyC(vec3(v.x,abs(v.y)*.2,v.z)),fogF(vZ)*.72)+dth(),1.);}` },
 { uRe:{value:rt.texture}, uTM:{value:tm}, uK:{value:0}, uDeep:{value:K.col('#071320')} });
  mesh.material=m; mesh.frustumCulled=false; H.m=m; var P=new K.Vector3(), Q=new K.Vector3(), S=new K.Matrix4();
  var tick=0; mesh.onBeforeRender=function(r,sc,c){ if(busy||H.k<.01||c===cam) return; if(H.half&&(tick++&1)) return; busy=true; var e=c.matrixWorld.elements, d=-1; P.set(e[12],2*y-e[13],e[14]); Q.set(e[12]-e[8],2*y-(e[13]-e[9]),e[14]-e[10]); cam.position.copy(P); cam.up.set(e[4],-e[5],e[6]); cam.up.y*=1; cam.lookAt(Q); cam.near=c.near; cam.far=c.far; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(c.projectionMatrix); var p=cam.projectionMatrix.elements; p[8]=-p[8];
    S.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1); tm.copy(S).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    /* 물 아래는 잘라 낸다(기운 앞면) */ var I=cam.matrixWorldInverse.elements, nx=I[4],ny=I[5],nz=I[6], px=I[4]*y+I[12],py=I[5]*y+I[13],pz=I[6]*y+I[14], w=-(nx*px+ny*py+nz*pz), qx=(Math.sign(nx)+p[8])/p[0],qy=(Math.sign(ny)+p[9])/p[5],qz=-1,qw=(1+p[10])/p[14], k=2/(nx*qx+ny*qy+nz*qz+w*qw); p[2]=nx*k; p[6]=ny*k; p[10]=nz*k+1; p[14]=w*k; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    var old=r.getRenderTarget(), size=old||{width:800,height:450}, W=Math.min(720,Math.round(size.width*(H.half?.36:.5))), Hh=Math.max(2,Math.round(W*size.height/size.width)); if(rt.width!==W||rt.height!==Hh) rt.setSize(W,Hh); var px0=U.uPx.value, ac=r.autoClear; U.uPx.value=px0*Hh/size.height; mesh.visible=false; r.autoClear=true; r.setRenderTarget(rt); r.clear(); r.render(sc,cam); r.setRenderTarget(old); r.autoClear=ac; mesh.visible=true; U.uPx.value=px0; busy=false; };
  H.set=function(k){ H.k=k; m.uniforms.uK.value=k; }; return H; }

var ROCK,BARK,STONE,A={};
/* 0 어두운 숲 */
A.darkWood=function(q){ var g=K.ch(0), sets=[[4,1.45,.10,1],[4,1.6,.12,1],[3,1.7,.11,0],[3,1.85,.13,0]], tw=[cards('twig',3,'#2c3438',{sway:.004,thin:.5}),cards('twig',9,'#29343a',{sway:.004,thin:.7})];
  sets.forEach(function(s,i){ if(!q[i].length) return; var f=F(), t=f.tree(21+i*13,{levels:s[0],h:s[1],w:s[2],lean:.5,twist:.42,spread:1.05,boughs:6,split:3,tip:1,roots:s[3]?6:4}); g.add(K.inst(geo(f),BARK,q[i]));
    var c=F(); c.foliage(t,40+i,{n:s[3]?2:2,size:s[3]?.46:.62,sink:.6}); g.add(K.inst(geo(c),tw[i%2],q[i])); });
  /* 지옥문: 절벽을 파고든 고딕 관문 */ var f=F(), a=-.18, X=Math.sin(a), Z=Math.cos(a); f.at(36.4*X,-.25,36.4*Z,.42,1.15); portal(f,1.75,2.7,{tracery:0}); f.end(); g.add(mesh(f,STONE)); var em=F(); em.at(36.4*X,-.25,36.4*Z,.42,1.15); em.slab(G.arch(1.4,2.6,1.05,12),-.34,-.3); em.end(); g.add(mesh(em,glowMat('#260b06',.8)));
  var c=F(), R=G.rng(5), L=[]; [-1,1].forEach(function(s){ for(var i=0;i<5;i++){ var b=a+s*((s>0?.155:.10)+i*.062), r=(s>0?34.6:35.4)+R()*1.2+(i>2?1:0); L.push([Math.sin(b)*r,-.4,(s>0?1.2:1.9)+R()*.8,(5.6-i*.75)*(.8+.4*R())*(s>0?.36:1),Math.cos(b)*r]); } }); L.push([Math.sin(a)*34.2,2.6,2.6,4.6,Math.cos(a)*34.2]); c.cliff(L,7,{scree:2,d:4}); g.add(mesh(c,ROCK));
  /* 길가의 바위 */ var k=F(); for(var i=0;i<46;i++){ var t=(R()-.5)*1.5, r=38+R()*24, x=Math.sin(t)*r, z=Math.cos(t)*r; var dx=x,dz=z-46.5, u=dx*-.93+dz*-.36, w=Math.abs(dx*.36-dz*.93); if(u>-13&&u<48&&w<2.2) continue; var s=.25+R()*R()*1.5; k.rock(x,K.ground(x,z)+s*.1,z,s,s*.75,s*1.1,100+i,{d:s>.8?3:2,cuts:14,rough:.06}); } g.add(mesh(k,ROCK)); };
/* 1~9 지옥: 구덩이 벽을 타고 내려오는 희미한 빛 */
A.hell=function(){ var S=[[2,-2.6,.1,8,'#5c70b8',.34],[4,-2.5,-.2,9,'#8a7a5a',.26],[5,-4.2,.6,9,'#3f8f88',.30],[8,-1.2,.2,10,'#6f78b8',.30],[9,0,0,10,'#58a8c8',.34]]; S.forEach(function(s){ var p=s[0]===9?[0,K.hell[8].y,0]:K.at(s[0]-1,s[1],s[2],0), x=shaft(.35,1.9,s[3],s[4],s[5]); x.position.set(p[0]+(s[0]===9?-2.2:0),p[1],p[2]); x.rotation.z=.10; K.ch(s[0]).add(x); }); };
/* 4 밀리는 바위 */
A.boulder=function(){ var f=F(); f.rock(0,0,0,.56,.56,.56,12,{d:4,cuts:26,rough:.07,ry:0,flat:1}); return geo(f); };

/* 11 연옥 바닷가: 바위곶 · 수도원 폐허 · 먼 대성당 · 빛 기둥 */
A.shore=function(at){ var g=K.ch(11), R=G.rng(14), c=F(), L=[], i;
  /* 왼쪽 산자락에서 바다로 가로지르는 바위곶. 천사의 배가 닿는 자리(15.6, 6.4)는 비워 둔다 */
  for(i=0;i<9;i++){ var t=i/8, p=at(17.6-t*2.6,-6.4+t*8.6,0); L.push([p[0],-.7,1.5+R()*.7,2.5+R()*.9-(i===8?1.2:0),p[2]]); } for(i=0;i<6;i++){ p=at(14.2+R()*2.4,2.6+R()*1.5,0); L.push([p[0],-.5,.5+R()*.6,.5+R()*.8,p[2]]); }
  for(i=0;i<9;i++){ p=at(6.5+i*1.9,-7.2-R()*1.4,0); L.push([p[0],.6,1.5+R(),3.0+R()*3.4,p[2]]); } for(i=0;i<7;i++){ p=at(-5+i*1.3,-5.2-R()*1.1,0); L.push([p[0],.9,.9+R()*.7,1.2+R()*1.6,p[2]]); }
  c.cliff(L,23,{d:4,scree:3}); for(i=0;i<72;i++){ var a=-6+R()*24, e=.4+R()*3.4, z=.06+R()*R()*.5; if(a>-3.4&&a<4.6&&e<2.1) continue; if(a<4.6) z*=.42; p=at(a,e,0); c.rock(p[0],Math.max(-.12,p[1])+z*.05,p[2],z*1.2,z*.7,z,400+i,{d:z>.3?3:2,cuts:12,rough:.06}); } g.add(mesh(c,ROCK));
  /* 곶 위의 무너진 회랑 */ var f=F(), v=F(), q=at(16.9,-4.2,0), q2=at(14.9,2.4,0), ry=Math.atan2(-(q2[2]-q[2]),q2[0]-q[0]); f.at(q[0],1.25,q[2],ry); abbey(f,5,1.22,2.55,3); f.end();
  /* 바다 건너 섬의 대성당 */ var w=at(16.6,21,0), cy=Math.atan2(K.view[0]-w[0],K.view[1]-w[2])+.5, sc=.98; f.at(w[0],1.25,w[2],cy); v.at(w[0],1.25,w[2],cy); cathedral(f,v,sc); f.end(); v.end(); var L2=[]; for(i=0;i<14;i++){ var an=i/14*6.28, rr=3.0+R()*2.8; L2.push([w[0]+Math.cos(an)*rr,-.9,1.7+R()*1.5,1.5+R()*1.5,w[2]+Math.sin(an)*rr]); } L2.push([w[0]-Math.sin(cy)*2.4,-.5,4.6,1.7,w[2]-Math.cos(cy)*2.4]); var c2=F(); c2.cliff(L2,51,{d:3,scree:1}); g.add(mesh(c2,ROCK)); g.add(mesh(f,STONE)); g.add(mesh(v,glowMat('#ffbe72',1.5)));
  var s1=shaft(.7,4.6,44,'#9dbcf0',.40); s1.position.set(w[0],0,w[2]); g.add(s1); p=at(15.9,-1.0,0); var s2=shaft(.3,1.7,17,'#a8c0ea',.30); s2.position.set(p[0],1.0,p[2]); s2.rotation.set(.1,0,.16); g.add(s2); A.s1=s1; };
/* 네 별: 흰 점이 아니라 하늘에 박힌 작은 별빛. 십자 갈래만 가늘게 */
A.fourStars=function(P){ var n=P.length, f=new K.BufferGeometry(), p=[],u=[],s=[]; P.forEach(function(q,i){ [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(function(c){ p.push(q[0],q[1],q[2]); u.push(c[0],c[1]); s.push(i); }); }); f.setAttribute('position',new K.Attr(new Float32Array(p),3)); f.setAttribute('uv',new K.Attr(new Float32Array(u),2)); f.setAttribute('aI',new K.Attr(new Float32Array(s),1));
  var m=K.mat({ transparent:true, depthWrite:false, blending:K.Additive, vertexShader:'attribute float aI;varying vec2 vU;varying float vI;void main(){vU=uv;vI=aI;vec4 m=modelViewMatrix*vec4(position,1.);m.xy+=uv*(6.4+1.2*sin(aI*2.7));gl_Position=projectionMatrix*m;}', fragmentShader:'uniform float uT;varying vec2 vU;varying float vI;void main(){vec2 a=abs(vU);float r=length(vU);float k=.86+.14*sin(uT*.7+vI*2.1);float c=exp(-r*r*900.)*2.6+exp(-r*26.)*.55;float s=(exp(-a.x*150.)*exp(-a.y*5.4)+exp(-a.y*150.)*exp(-a.x*5.4))*.62;float e=smoothstep(1.,.5,r);gl_FragColor=vec4(vec3(.80,.89,1.)*(c+s)*e*k,1.);}' },{}); var x=new K.Mesh(f,m); x.frustumCulled=false; x.renderOrder=51; K.ch(11).add(x); };
/* 12 연옥산 */
A.mountTrees=function(ne){ var g=K.world.B, f=F(), t=f.tree(77,{levels:2,h:.85,w:.055,boughs:7,crown:.55,roots:0,lift:.05,spread:1.1}), c=F(); c.foliage(t,9,{n:2,size:.50,sink:.2}); g.add(K.inst(geo(f),BARK,ne),K.inst(geo(c),cards('pine',4,'#1b2d2b',{sway:.003,thin:.9}),ne)); };
A.mount=function(ie){ var g=K.ch(12), R=G.rng(61), i, j; var P=[[],[],[]], prev=[[26,2.6],[22.5,7.4]].concat(ie.map(function(q){ return [q.r+.2,q.y]; })); for(i=0;i<prev.length;i++){ var a=prev[i], b=prev[i+1]||[9.4,29.6]; for(j=0;j<(K.small?30:44);j++){ var t=R(), r=a[0]+(b[0]-a[0])*t+.15, y=a[1]+(b[1]-a[1])*(.12+.8*t), th=R()*6.283, s=.55+R()*1.5; if(Math.abs(th-.12)<.16&&i<4&&i>0) continue; var ln=s*(1.6+1.7*R()); P[j%3].push([Math.sin(th)*(r-.55),y,Math.cos(th)*(r-.55),s*(.7+.5*R()),ln,s*.8,th+(R()-.5)*.5,-.5,(R()-.5)*.5]); } } for(j=0;j<46;j++){ th=R()*6.283; r=28.5+R()*4.6; s=.5+R()*1.5; if(Math.abs(th-.5)<.34) continue; P[j%3].push([Math.sin(th)*r,.0,Math.cos(th)*r,s*1.2,s*.8,s,R()*6]); } P.forEach(function(q,n){ var f=F(); f.rock(0,0,0,1,1,1,5+n*17,{d:K.small?2:3,cuts:30,rough:.12,f:3.2,flat:.55,ry:0}); K.world.B.add(K.inst(geo(f),ROCK,q)); });
  /* 연옥문 */ var p=F(), v=F(), h=.12; p.at(Math.sin(h)*20.5,10.2,Math.cos(h)*20.5,h,1.25); portal(p,1.5,2.2,{}); for(i=0;i<3;i++) p.box(0,.12+i*.0+.12*(2-i),.9+i*.45,2.6,.24,.5); p.end(); v.at(Math.sin(h)*20.5,10.2,Math.cos(h)*20.5,h,1.25); v.slab(G.arch(1.16,2.12,1.05,12),-.2,-.16); v.end(); K.world.B.add(mesh(p,STONE),mesh(v,glowMat('#ffd49a',1.5)));
  var s=shaft(2.2,8.4,64,'#9fb8ea',.34); s.position.set(0,34,0); g.add(s); };
/* 13 지상 낙원의 솔숲 */
A.garden=function(Pt){ var g=K.ch(13), M=cards('oak',11,'#1f4238',{sway:.006,thin:1.9}), B=K.rock('#5a4a3e',{line:0,grain:4.2,bump:.12}); Pt.forEach(function(q,i){ if(!q.length) return; var f=F(), t=f.tree(55+i*7,{levels:4,h:1.7,w:.07,boughs:7,split:3,crown:.66,lift:.05,spread:1.05,lean:.24,tip:1}), c=F(); c.foliage(t,70+i,{n:3,size:.25,sink:.9,tilt:1.5}); g.add(K.inst(geo(f),B,q),K.inst(geo(c),M,q)); });
  var R=G.rng(8); for(var i=0;i<5;i++){ var p=K.para(-3.4+i*1.7,-3.2+R()*2.4,0), s=shaft(.12,.75+R()*.4,6.2,i%2?'#f0d49a':'#cfe0b0',.24); s.position.set(p[0],p[1],p[2]); s.rotation.set((R()-.5)*.3,0,.34); g.add(s); } };

A.flower=function(){ var f=F(); for(var i=0;i<5;i++){ f.at(0,0,0,i*PI*2/5,1,-.42); f.color(1); f.tri([0,0,0],[-.62,.12,.95],[0,.3,1.7]); f.tri([0,0,0],[0,.3,1.7],[.62,.12,.95]); f.end(); } f.rock(0,.1,0,.34,.34,.34,2,{d:0,cuts:4}); return geo(f); };
function mixn(a,b,t){ return a+(b-a)*t; }
N.init=function(k){ K=k; U=k.U; U.uHz=N.uHz; ROCK=K.rock('#565a62',{line:1.6,grain:1.5,bump:.2}); BARK=K.rock('#3b352f',{line:0,grain:4.4,bump:.14}); STONE=K.rock('#6c6a6a',{line:0,grain:2.6,bump:.06,vc:0}); return A; };
/* 장면마다 화면 속 광원에서 뻗는 빛살(후처리) */
var V=null,T=null; N.frame=function(p,v,cam,post,water){ V=V||new K.Vector3(); var k=0, c=[1,.86,.66], g=post.grade, src=null, B=v.set==='B', m=v.k||0, w=function(i){ return (v.i===i?1-m:0)+(v.j===i&&v.j!==v.i?m:0); }; if(B){ U.uFogLo.value.multiplyScalar(.52); U.uFogHi.value.multiplyScalar(.42); U.uStar.value=Math.min(1.25,U.uStar.value*1.25+.12); U.uSunC.value.multiplyScalar(1-.45*w(11)); if(w(12)>0){ T=T||new K.Color(.70,.82,1.14); U.uSunC.value.lerp(T,w(12)); U.uSky.value.multiplyScalar(1-.62*w(12)); U.uGnd.value.multiplyScalar(1-.5*w(12)); } } if(v.set==='A'&&w(0)>0){ U.uFogLo.value.multiplyScalar(1-.45*w(0)); U.uFogHi.value.multiplyScalar(1-.4*w(0)); U.uSky.value.multiplyScalar(1-.3*w(0)); U.uStar.value=.8*w(0); }
  U.uHz.value=B?Math.max(0,w(11)+w(12)+w(13)):0;
  if(w(0)>.02){ k=.62*w(0); src='sun'; c=[1,.78,.52]; } if(w(11)>.02){ k=.40*w(11); src='sun'; c=[1,.80,.62]; } if(w(13)>.02){ k=.5*w(13); src='sun'; c=[1,.88,.64]; }
  if(src){ V.copy(cam.position).addScaledVector(U.uSun.value,60).project(cam); if(V.z>1) k=0; g.god.value=[(V.x+1)/2,(V.y+1)/2,k*Math.max(0,1-Math.max(0,Math.abs(V.x)-1)*.9)]; g.godC.value=c; } else g.god.value=[0,0,0];
  if(water) water.half=post.quality>0, water.set(B?Math.min(1,(w(11)+w(12))*1.4):0); };
N.sea=sea; window.USN_NOIR=N;
})();
