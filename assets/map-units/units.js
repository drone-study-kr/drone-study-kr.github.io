/* map-units · units.js v1.0 — 군단을 길에 태워 움직이는 층(Layer)
   모든 자리는 시각 t 의 함수다. 같은 t 는 언제나 같은 그림이라 되감기·촬영·구간 렌더가 그대로 이어진다
   · 종류×LOD 마다 InstancedMesh 하나. 화면에서의 키(px)로 LOD 를 고르고, 화면 밖은 올리지 않는다
   · 땅 유닛은 바다에, 배는 땅에 놓이지 않는다: surface.snap 이 옮기고, 못 옮기면 그리지 않는다 */
(function(W){
'use strict';
var M=W.MapUnits, U=M.util, clamp=U.clamp, ss=U.ss, hash=U.hash, TAU=Math.PI*2;

var RIG='attribute vec4 aRig;attribute vec3 aMeta;attribute vec4 iA;attribute vec4 iB;uniform float uT;\n'+
'vec2 rr(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}\n'+
'void rig(inout vec3 p,inout vec3 n,out float trk){trk=-1e3;int b=int(aMeta.x+.5);if(b==0)return;float ph=iA.x,ac=iA.y,am=iA.z,ax=iB.w;vec4 v=aRig;'+
'if(b<=2){float a=sin(ph+(b==2?3.14159:0.))*.66*am;p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==3){float a=sin(ph)*.28*am*(1.-ax)+ax*(.45+.25*sin(ac*6.2832));p.xy=rr(p.xy-v.xy,a)+v.xy;}'+
'else if(b==4){float a=-ax*1.30;p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);p.x+=ax*.34*pow(max(sin(ac*6.2832),0.),2.);}'+
'else if(b==5){float a=sin(ph)*.2*am*(1.-ax)+ax*(.55-1.25*pow(max(sin(ac*6.2832),0.),1.5));p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==6){float a=mix(-.9,.28,ax);p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==7){float a=mix(-.9,.28,ax);p.x-=ax*.30*smoothstep(.15,.85,ac)*step(ac,.97);p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==8){float a=mix(-.10,-1.50,ax);p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b>=10&&b<18){int l=b>=14?b-14:b-10;float o=l==0?0.:l==1?.9:l==2?3.3:4.2;float a=sin(ph+o)*.74*am;if(b>=14){float k=max(0.,cos(ph+o))*1.35*am*(l<2?-1.:-.85);p.xy=rr(p.xy-v.xy,k)+v.xy;n.xy=rr(n.xy,k);}p.xy=rr(p.xy-v.zw,a)+v.zw;n.xy=rr(n.xy,a);}'+
'else if(b==18){float a=(sin(ph+.6)*.13-.16)*am;p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==19){float a=-1.05*am+sin(ph*.5+uT*2.)*.14;p.xy=rr(p.xy-v.xy,a)+v.xy;}'+
'else if(b==21){float s=sign(v.z),y=sin(ph)*.52*am,z=cos(ph)*.24*am+mix(-.30,.0,am);vec3 q=p-vec3(v.x,v.y,v.z);q.yz=rr(q.yz,-z*s);q.xz=rr(q.xz,y*s);p=q+vec3(v.x,v.y,v.z);}'+
'else if(b==22){float w=v.x;p.x+=w*(.05*sin(uT*2.3+p.y*2.+iA.w)+.03*sin(uT*5.1+p.z*3.+iA.w));}'+
'else if(b==23){float w=v.x;float q=uT*7.-w*5.5+iA.w;p.z+=sin(q)*.17*w;p.y+=cos(q*.7)*.05*w;n.x+=cos(q)*.55*w;n=normalize(n);}'+
'else if(b==24||b==25){float d=b==24?v.z:v.w;if(b==25)p.x-=(d<0.?-1.:1.)*v.z*ac;if(d!=0.){float y=(d>0.?ax:ax-(ax<0.?-1.:1.)*3.14159)*am;p.xz=rr(p.xz-v.xy,y)+v.xy;n.xz=rr(n.xz,y);}}'+
'else if(b==26){float a=-ph*v.z;p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==27){float a=uT*31.+iA.w;p.yz=rr(p.yz-v.xy,a)+v.xy;n.yz=rr(n.yz,a);}'+
'else if(b==28){float a=-1.62*(smoothstep(0.,.035,ac)-smoothstep(.30,.86,ac))*ax;p.xy=rr(p.xy-v.xy,a)+v.xy;n.xy=rr(n.xy,a);}'+
'else if(b==29){trk=p.x*5.+(p.y>.4?-1.:1.)*ph*.8;}'+
'else if(b==31){p.x+=.22*sin(ac*6.2832)*ax;}}\n';
M.RIG=RIG;
/* 땅 위 물체 공통 빛: 쇠 반짝임과 가장자리 빛. 점토처럼 밋밋해 보이지 않게 천과 쇠를 나눈다 */
var SHINE='\n#if NUM_DIR_LIGHTS>0\nvec3 mV=normalize(vViewPosition);vec3 mH=normalize(directionalLights[0].direction+mV);float mS=pow(max(dot(normal,mH),0.),mix(10.,42.,vGl))*vGl;outgoingLight+=directionalLights[0].color*mS*.42*mix(vec3(1.),diffuseColor.rgb*2.2,.5);outgoingLight+=diffuseColor.rgb*pow(1.-max(dot(normal,mV),0.),3.)*.55*vGl+diffuseColor.rgb*pow(1.-max(dot(normal,mV),0.),4.)*.25;\n#endif\n';
M.SHINE=SHINE;

M.Layer=function(T,sf,o){
  o=o||{}; var self=this; this.T=T; this.sf=sf; this.group=new T.Group(); this.group.name='map-units'; this.corps=[]; this.byId={}; this.kits={}; this.t=0; this.dur=o.dur||60;
  this.uT={value:0}; this.q=null; this.shadowMap=false; this.hidden=0; this.drawn=[0,0,0]; this.sun=o.sun||[-.55,.72,.42];
  this.mat=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide});
  function vs(s,depth){ s.uniforms.uT=self.uT; s.vertexShader=RIG+(depth?'':'varying float vGl;varying float vTk;\n')+s.vertexShader.replace('#include <begin_vertex>',depth?'vec3 mN=vec3(0.,1.,0.);float mT;vec3 transformed=position;rig(transformed,mN,mT);':'vec3 transformed=mP;').replace('#include <beginnormal_vertex>',depth?'#include <beginnormal_vertex>':'vec3 mP=position;vec3 objectNormal=normal;float mT;rig(mP,objectNormal,mT);vTk=mT;vGl=aMeta.z;');
    if(!depth) s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor=mix(color,color*iB.rgb*1.12,aMeta.y);if(abs(aMeta.z-.13)<.004)vColor*=mix(vec3(.45,.43,.42),vec3(1.55,1.45,1.35),fract(iA.w*3.73));'); }
  this.mat.onBeforeCompile=function(s){ vs(s,false); s.fragmentShader='varying float vGl;varying float vTk;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(vTk>-900.)diffuseColor.rgb*=.55+.75*step(.45,fract(vTk));').replace('#include <opaque_fragment>',SHINE+'#include <opaque_fragment>'); };
  this.dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}); this.dep.onBeforeCompile=function(s){ vs(s,true); };
  /* 접지 그림자: 발밑의 부드러운 얼룩. 항공기는 날개 모양 그림자가 고도만큼 해 반대쪽으로 비켜 땅에 떨어진다 */
  var g=new T.InstancedBufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,-1,0,1,1,0,1,1,0,-1],3)); g.setIndex([0,1,2,0,2,3]); this.shN=0; this.shCap=4200;
  this.sA=new T.InstancedBufferAttribute(new Float32Array(this.shCap*4),4); this.sB=new T.InstancedBufferAttribute(new Float32Array(this.shCap*4),4); this.sC=new T.InstancedBufferAttribute(new Float32Array(this.shCap*3),3); [this.sA,this.sB,this.sC].forEach(function(a){ a.setUsage(T.DynamicDrawUsage); }); g.setAttribute('iP',this.sA); g.setAttribute('iQ',this.sB); g.setAttribute('iN',this.sC);
  this.shMat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{uK:{value:1}},
    vertexShader:'attribute vec4 iP;attribute vec4 iQ;attribute vec3 iN;varying vec2 vU;varying float vA;varying float vS;void main(){vU=position.xz;vA=iP.w;vS=iQ.w;vec3 u=iN;vec3 f=normalize(vec3(iQ.x,0.,iQ.y));f=normalize(f-u*dot(f,u));vec3 r=cross(f,u);vec2 s=vec2(iQ.z,abs(iQ.w));vec3 w=iP.xyz+f*position.x*s.x+r*position.z*s.y+u*.035;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'uniform float uK;varying vec2 vU;varying float vA;varying float vS;void main(){float a;if(vS<0.){vec2 p=vec2(vU.x,abs(vU.y));float e=.11;float bd=smoothstep(.13+e,.13-e,p.y)*smoothstep(1.,.8,abs(p.x));float wg=smoothstep(.24+e,.24-e*.5,abs(p.x-.18+p.y*.10))*smoothstep(1.,.86,p.y);float tl=smoothstep(.12+e,.12-e,abs(p.x+.82))*smoothstep(.40,.30,p.y);a=max(bd,max(wg,tl))*.62;}else{float d=length(vU);a=smoothstep(1.,.15,d);a*=.62;}a*=vA*uK;if(a<.006)discard;gl_FragColor=vec4(.015,.02,.035,a);}'});
  this.shMesh=new T.Mesh(g,this.shMat); this.shMesh.frustumCulled=false; this.shMesh.renderOrder=2; this.group.add(this.shMesh);
  this.setQuality(o.quality||'standard');
};
var L=M.Layer.prototype;
M.QUALITY={ standard:{dens:.46,lod:1.5,puffs:900,segs:700,shadow:false}, ultra:{dens:1,lod:1,puffs:2600,segs:2200,shadow:true} };
L.setQuality=function(q){ this.q=q; this.Q=M.QUALITY[q]; this.shadowMap=this.Q.shadow; this.shMat.uniforms.uK.value=this.shadowMap?.55:1; for(var k in this.kits) this.kits[k].forEach(function(m){ m.castShadow=this.shadowMap; m.receiveShadow=this.shadowMap; },this); this.corps.forEach(function(c){ c.N=c.count(this.Q.dens); },this); };
L._kit=function(type){ if(this.kits[type]) return this.kits[type]; var T=this.T, D=M.MODELS[type], self=this, need=this.corps.reduce(function(a,c){ return a+(c.d.unit===type?c.d.n:0); },0)||1;
  return this.kits[type]=[0,1,2].map(function(l){ var k=new M.Kit(); D.make(k,l); var g=k.done(T,D.dom==='air'?0:.42), m=new T.InstancedMesh(g,self.mat,need); m.customDepthMaterial=self.dep; m.frustumCulled=false; m.count=0; m.name=type+'·'+l; m.castShadow=m.receiveShadow=self.shadowMap;
    var a=new T.InstancedBufferAttribute(new Float32Array(need*4),4), b=new T.InstancedBufferAttribute(new Float32Array(need*4),4); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); m.instanceMatrix.setUsage(T.DynamicDrawUsage); g.setAttribute('iA',a); g.setAttribute('iB',b); m.userData={a:a,b:b,tris:g.userData.tris}; self.group.add(m); return m; }); };

/* ═ 군단 ═
   unit 종류, n 최대 수(울트라), route 길, keys [[t, 길의 몫 0~1]…], cols 행군 줄 수, line 전투 줄 수, gap [앞뒤, 좌우], scale,
   deploy [[t,0~1]…] 행군 대형 → 전투 대형, fight [[t0,t1]…] 백병전, hold [[t0,t1]…] 뒤로 밀려도 적을 본다,
   lag 앞 군단보다 뒤처지는 거리(기차의 객차), keep [[t, 남은 몫]…] 대열이 성기어진다(쓰러지는 모습 없이 흙먼지 속으로 물러난다), ring {r:[긴,짧은], w, at} 말 타고 도는 사격 대형, alt [[t,높이]…] */
function Corps(layer,d){ this.L=layer; this.d=d; this.D=M.MODELS[d.unit]; this.id=d.id; this.col=U.rgb(d.color||'#a8322b'); this.sc=d.scale||.62; this.R=d.route; this.shots=null; this.N=this.count(layer.Q.dens); this.prep(); }
var P=Corps.prototype;
P.count=function(k){ var d=this.d; return d.n<=(d.min||5)?d.n:Math.max(d.min||5,Math.round(d.n*k)); };
P.prep=function(){ var d=this.d, dt=.1, n=Math.ceil(this.L.dur/dt)+2, L=this.R.L, i, s=this.s=new Float32Array(n), tr=this.trav=new Float32Array(n), v=this.v=new Float32Array(n), y=this.yaw=new Float32Array(n); this.dt=dt;
  for(i=0;i<n;i++){ s[i]=(d.hard?U.track(d.keys,i*dt,1):U.flow(d.keys,i*dt))*L; if(i){ tr[i]=tr[i-1]+Math.abs(s[i]-s[i-1]); } }
  for(i=0;i<n;i++){ v[i]=(s[Math.min(n-1,i+1)]-s[Math.max(0,i-1)])/(2*dt); }
  /* 방향 자동 정렬: 길을 거꾸로 가면 몸을 돌린다. hold 동안은 돌리지 않는다 */
  var want=0, cur=0; for(i=0;i<n;i++){ var t=i*dt, h=(d.hold||[]).some(function(q){ return t>=q[0]&&t<q[1]; }); if(h) want=0; else if(v[i]>.03) want=0; else if(v[i]<-.03) want=Math.PI; cur+=clamp(want-cur,-.36,.36); y[i]=cur; } };
P.tab=function(a,t){ var k=clamp(t/this.dt,0,a.length-1.001), i=Math.floor(k); return a[i]+(a[i+1]-a[i])*(k-i); };
P.slot=function(i,cols,o){ var d=this.d, r=Math.floor(i/cols), c=i-r*cols, last=Math.ceil(this.N/cols)-1, m=r===last?((this.N-1)%cols)+1:cols, g=d.gap||[.62,.55]; o[0]=r*g[0]; o[1]=(c-(m-1)/2)*g[1]; return r; };
var A=[0,0,0,0], S1=[0,0], S2=[0,0], Q=[0,0];
/* i 번째 유닛의 t 때 자리. o: x z fx fz 줄 걸음몫 속도 보임 */
P.at=function(i,t,o){ var d=this.d, s=this.tab(this.s,t), dp=d.deploy?clamp(U.track(d.deploy,t),0,1):0, r1=this.slot(i,d.cols||4,S1), r=r1, back=S1[0]+(d.lag||0), side=S1[1], h1=hash(i,7), h2=hash(i,13);
  if(dp>0){ r=this.slot(i,d.line||d.cols||4,S2); back+=(S2[0]+(d.lag||0)-back)*dp; side+=(S2[1]-side)*dp; }
  var loose=d.loose==null?(this.D.kind==='horse'?.24:.10):d.loose, mel=d.fight?this.fighting(t):0; back+=(h1-.5)*loose*2; side+=(h2-.5)*loose*2;
  /* 백병전에서는 줄이 흐트러지고 앞줄이 울퉁불퉁해진다 */
  if(mel>0){ var gg=d.gap||[.62,.55]; back+=((h1-.62)*1.5*gg[0]+Math.sin(t*.9+side*1.3)*.22*gg[0])*mel; side+=(h2-.5)*1.1*gg[1]*mel; }
  this.R.at(s-back,A); var aw=Math.abs(side); if(aw>.5) this.R.dir(s-back,aw*1.7,A); var x=A[0]-A[3]*side, z=A[1]+A[2]*side, fx=A[2], fz=A[3], sp=Math.abs(this.tab(this.v,t)), trav=this.tab(this.trav,t);
  /* 대열을 펼 때만 조금 더 걷는다 */
  if(d.ring){ var w=dp, e=d.ring, an=(i/this.N)*TAU*(e.turns||1)+(t*(e.w||.5))+(h1-.5)*.25, rr=1+(h2-.5)*.62; if(w>0){ var cx=e.at?e.at[0]:A[0], cz=e.at?e.at[1]:A[1]; if(e.to){ var k=U.track(e.to,t); cx+=(e.at2[0]-cx)*k; cz+=(e.at2[1]-cz)*k; } var ca=Math.cos(an), sa=Math.sin(an), c0=Math.cos(e.rot||0), s0=Math.sin(e.rot||0), ex=ca*e.r[0]*rr, ez=sa*e.r[1]*rr, vx=-sa*e.r[0], vz=ca*e.r[1], X=cx+ex*c0-ez*s0, Z=cz+ex*s0+ez*c0, VX=vx*c0-vz*s0, VZ=vx*s0+vz*c0, l=Math.hypot(VX,VZ)||1, W1=(e.w||.5)<0?-1:1;
      x+=(X-x)*w; z+=(Z-z)*w; fx=fx*(1-w)+VX/l*W1*w; fz=fz*(1-w)+VZ/l*W1*w; l=Math.hypot(fx,fz)||1; fx/=l; fz/=l; var vs=l?Math.hypot(VX,VZ)*Math.abs(e.w||.5)*rr:0; sp=sp*(1-w)+vs*w; trav+=t*vs*w; } }
  var ya=this.tab(this.yaw,t); if(ya){ var c=Math.cos(ya*(h1>.5?1:-1)), q=Math.sin(ya*(h1>.5?1:-1)), f=fx; fx=f*c-fz*q; fz=f*q+fz*c; }
  o.x=x; o.z=z; o.fx=fx; o.fz=fz; o.row=r; o.sp=sp; o.tr=trav; o.k=1;
  /* 길이 시작하는 곳(상륙 해변, 성문, 역)을 지나기 전에는 나오지 않는다 */
  if(s-back<0&&!(d.ring&&dp>.5)) o.k=clamp(1+(s-back)/.5,0,1);
  if(d.keep){ var K=U.track(d.keep,t,1), hk=(i+.5)/this.N; /* 앞줄부터가 아니라 고르게 */ hk=hash(i,31); if(K<1) o.k*=clamp((K-hk)/.05+1,0,1); }
  if(d.show){ o.k*=ss(d.show[0],d.show[0]+.6,t)*(1-ss(d.show[1]-.6,d.show[1],t)); }
  Q[0]=x; Q[1]=z; var D=this.D; o.ok=this.L.sf.snap(Q,D.dom,(d.margin==null?D.r*this.sc*(D.dom==='sea'?1.25:1)+.12:d.margin)); o.x=Q[0]; o.z=Q[1]; if(!o.ok) o.k=0; return o; };
/* 높은 땅 위에서는 그만큼 떠오른다(검사 기준: 땅에서 1칸 이상) */
var QA={};
P.alt=function(i,t){ var d=this.d, sf=this.L.sf, g; this.at(i,t,QA); g=Math.max(0,sf.height(QA.x,QA.z),sf.height(QA.x+QA.fx*2,QA.z+QA.fz*2),sf.height(QA.x-QA.fx*2,QA.z-QA.fz*2)); return Math.max(0,g-2)*.8+U.track(d.alt||[[0,9]],t)+Math.sin(t*.9+i*1.7)*.18+(hash(i,3)-.5)*(d.altv||1.2); };
P.fighting=function(t){ var f=this.d.fight, k=0; if(f) for(var i=0;i<f.length;i++) k=Math.max(k,ss(f[i][0]-.5,f[i][0]+.3,t)*(1-ss(f[i][1]-.3,f[i][1]+.5,t))); return k; };
P.last=function(i,t){ var a=this.shots&&this.shots[i]; if(!a) return null; var l=-1,k; for(k=0;k<a.length;k++) if(a[k].t<=t) l=k; else break; return {prev:l<0?null:a[l],next:a[l+1]||null}; };
M.Corps=Corps;
L.add=function(d){ if(!M.MODELS[d.unit]) throw Error('map-units: 모르는 유닛 '+d.unit); var c=new Corps(this,d); this.corps.push(c); if(d.id) this.byId[d.id]=c; return c; };

var O={x:0,z:0,fx:1,fz:0,row:0,sp:0,tr:0,k:1,ok:true}, O2=Object.assign({},O), N3=[0,1,0];
L.shadow=function(x,y,z,a,fx,fz,lx,lz,n){ var i=this.shN; if(i>=this.shCap||a<.02) return; this.shN++; var p=this.sA.array,q=this.sB.array,m=this.sC.array; p[i*4]=x;p[i*4+1]=y;p[i*4+2]=z;p[i*4+3]=a;q[i*4]=fx;q[i*4+1]=fz;q[i*4+2]=lx;q[i*4+3]=lz;m[i*3]=n[0];m[i*3+1]=n[1];m[i*3+2]=n[2]; };
/* cam: {p:[x,y,z], planes:[[nx,ny,nz,d]…], f: 화면 높이/(2·tan(fov/2))} */
L.update=function(t,cam){ var self=this, sf=this.sf, T=this.T, cnt={}, i, l; this.t=t; this.camP=cam.p; this.uT.value=t; this.shN=0; this.hidden=0; this.drawn[0]=this.drawn[1]=this.drawn[2]=0; this.tris=0;
  for(var c=0;c<this.corps.length;c++){ var C=this.corps[c], d=C.d, D=C.D, kit=this._kit(d.unit), k=cnt[d.unit]||(cnt[d.unit]=[0,0,0]), sc=C.sc, fight=C.fighting(t), kind=D.kind;
    if(d.show&&(t<d.show[0]||t>d.show[1])) continue;
    for(i=0;i<C.N;i++){ C.at(i,t,O); if(O.k<=.01){ if(!O.ok) this.hidden++; continue; }
      var h1=hash(i,5), x=O.x, z=O.z, y, s=sc*O.k*(1+(h1-.5)*(kind==='foot'?.12:.04)), ux=0,uy=1,uz=0, fy=0, ph, ac=0, am=clamp(O.sp/(kind==='horse'?2.2:kind==='ship'?.8:.7)/Math.max(.35,sc),0,1), ax=0, fx=O.fx, fz=O.fz, sh=1, L1=C.last(i,t);
      ph=O.tr/(D.st*sc)*TAU+h1*(kind==='foot'||kind==='horse'?TAU:0);
      if(D.dom==='air'){ y=C.alt(i,t); C.at(i,t+.25,O2); var cr=fx*O2.fz-fz*O2.fx, rl=clamp(cr*6,-.85,.85), dy=(C.alt(i,t+.2)-y)/Math.max(.3,O.sp*.2); var hl=1/Math.sqrt(1+dy*dy); fx*=hl; fz*=hl; fy=dy*hl; /* 오른쪽으로 돌면 오른쪽으로 기운다 */ var rx=-O.fz, rz=O.fx; ux=-fy*O.fx*Math.cos(rl)+rx*Math.sin(rl); uy=hl*Math.cos(rl); uz=-fy*O.fz*Math.cos(rl)+rz*Math.sin(rl); }
      else if(D.dom==='sea'){ var b=t*1.15+h1*9; y=-.02+Math.sin(b)*.035*sc; fy=Math.sin(b*.9+1)*.022; var ro=Math.sin(b*.7+h1*5)*.05; ux=-O.fz*ro-fy*fx; uz=O.fx*ro-fy*fz; uy=1; }
      else { y=sf.height(x,z); if(kind!=='foot'){ var e=Math.max(.3,D.r*sc*.8); if(kind==='horse') e*=.7; sf.normal(x,z,e,N3); ux=N3[0]; uy=N3[1]; uz=N3[2]; fy=-(fx*ux+fz*uz)/uy; var fl=Math.sqrt(fx*fx+fy*fy+fz*fz); fx/=fl; fy/=fl; fz/=fl;
            /* 차체가 언덕 마루에 파묻히지 않게: 앞뒤 끝에서 땅보다 낮으면 그만큼 올린다 */
            var R=D.r*sc*.9, a1=sf.height(x+O.fx*R,z+O.fz*R)-(y+fy*R), a2=sf.height(x-O.fx*R,z-O.fz*R)-(y-fy*R), up=Math.max(0,a1,a2); y+=Math.min(up,.35); }
        if(kind==='foot'){ y+=Math.abs(Math.sin(ph))*.035*am*s; } else if(kind==='horse'){ y+=Math.max(0,Math.sin(ph*1+.8))*.10*am*s; fy+=Math.sin(ph+2.2)*.075*am; } }
      /* 동작 */
      if(kind==='foot'||kind==='horse'){ if(L1&&(L1.prev||L1.next)){ var p0=L1.prev, n0=L1.next, per=d.per||2.4; if(n0&&n0.t-t<per){ ac=clamp(1-(n0.t-t)/per,0,1); ax=ss(0,.25,ac); } if(p0&&t-p0.t<.5) ax=Math.max(ax,1-ss(.25,.5,t-p0.t)); if(ax>0&&(p0||n0)){ var w=(n0&&n0.t-t<per?n0:p0); var tx=w.tx-x, tz=w.tz-z; if(tx===tx&&w.ready){ var tl=Math.hypot(tx,tz)||1, kk=ax*(kind==='foot'?1:0); fx=fx*(1-kk)+tx/tl*kk; fz=fz*(1-kk)+tz/tl*kk; tl=Math.hypot(fx,fz)||1; fx/=tl; fz/=tl; } } }
        else { var front=d.charge?1:O.row<2?1:O.row<4?.55:.0; ax=fight*front; ac=(t*(.75+h1*.5)+h1*7)%1; if(d.couch) ax=Math.max(ax,U.track(d.couch,t)); if(fight>0&&O.row<2&&kind==='foot'){ var lg=Math.max(0,Math.sin(ac*TAU))*.16*fight*sc; x+=fx*lg; z+=fz*lg; Q[0]=x; Q[1]=z; if(!sf.snap(Q,D.dom,D.r*sc)){ x=O.x; z=O.z; } y=sf.height(x,z); } } }
      else if(kind==='ship'||kind==='track'||kind==='gun'){ var aim=0, W0=0; if(L1&&(L1.prev||L1.next)){ var q=(L1.next&&L1.next.t-t<2.2)?L1.next:(L1.prev&&t-L1.prev.t<2.2?L1.prev:null); if(L1.prev) ac=Math.exp(-(t-L1.prev.t)*4.5)*ss(0,.04,t-L1.prev.t); if(q&&q.ready){ var dx=q.tx-x, dz=q.tz-z; aim=Math.atan2(dx*-O.fz+dz*O.fx,dx*O.fx+dz*O.fz); W0=q===L1.next?ss(2.2,.7,q.t-t):1-ss(1.2,2.2,t-q.t); if(L1.next&&L1.prev&&L1.next.t-L1.prev.t<4.2) W0=1; } }
        if(kind==='track'){ ax=W0>.001?aim*W0+Math.sin(t*.5+h1*9)*.5*(1-W0):Math.sin(t*.5+h1*9)*.5; am=1; if(ac>.02){ y+=.0; fy+=ac*.05; } } else if(D.gun){ ax=aim; if(kind==='ship') am=W0; if(kind==='gun') { am=0; if(q&&q.ready&&O.sp<.1){ var ll=Math.hypot(q.tx-x,q.tz-z)||1; fx=(q.tx-x)/ll; fz=(q.tz-z)/ll; } } } }
      else if(kind==='wheel'){ if(L1&&(L1.prev||L1.next)){ var p1=L1.prev; if(p1){ ac=clamp((t-p1.t)/(d.per||4),0,1); ax=1; } var qq=L1.next||p1; if(qq&&qq.ready&&O.sp<.2){ var l3=Math.hypot(qq.tx-x,qq.tz-z)||1; fx=(qq.tx-x)/l3; fz=(qq.tz-z)/l3; } } else if(fight>0){ ac=(t*.6+h1)%1; ax=fight; } }
      /* 그림자 */
      var SH=D.sh;
      if(D.dom==='air'){ /* 카메라 코앞을 지나는 항공기는 작게 줄여 화면을 덮지 않는다 */ s*=ss(1,9,Math.hypot(x-cam.p[0],y-cam.p[1],z-cam.p[2])); var gy=sf.sd(x,z)>0?sf.height(x,z):0, H=y-gy, sx=x-this.sun[0]/this.sun[1]*H*.55, sz=z-this.sun[2]/this.sun[1]*H*.55; if(sf.inside(sx,sz,.5)){ gy=Math.max(0,sf.height(sx,sz)); var gr=1+H*.02; N3[0]=0;N3[1]=1;N3[2]=0; if(gy>0) sf.normal(sx,sz,.8,N3); this.shadow(sx,gy+.03,sz,O.k*clamp(1.15-H*.035,.35,1),O.fx,O.fz,SH[0]*s*gr,-SH[1]*s*gr,N3); } }
      else { if(D.dom==='sea'){ N3[0]=0;N3[1]=1;N3[2]=0; this.shadow(x-this.sun[0]*.3*s,.01,z-this.sun[2]*.3*s,.85*O.k,O.fx,O.fz,SH[0]*s*1.06,SH[1]*s*1.5,N3); } else { if(kind==='foot') sf.normal(x,z,.35,N3); else { N3[0]=ux;N3[1]=uy;N3[2]=uz; } var of=kind==='foot'?.16:.10; this.shadow(x-this.sun[0]*of*s,y-(kind==='foot'?Math.abs(Math.sin(ph))*.035*am*s:0),z-this.sun[2]*of*s,O.k,O.fx,O.fz,SH[0]*s*1.15,SH[1]*s*1.25,N3); } }
      if(d.onput) d.onput(i,x,y,z,O.fx,O.fz,ph/TAU,am);
      /* 화면 밖·거리 */
      var rad=D.h*s*(D.dom==='sea'?1.4:1.1)+.3, out=false; for(l=0;l<cam.planes.length;l++){ var pl=cam.planes[l]; if(pl[0]*x+pl[1]*(y+D.h*s*.5)+pl[2]*z+pl[3]<-rad){ out=true; break; } } if(out&&!cam.all) continue;
      var ddx=x-cam.p[0], ddy=y-cam.p[1], ddz=z-cam.p[2], px=D.h*s*cam.f/Math.sqrt(ddx*ddx+ddy*ddy+ddz*ddz)/this.Q.lod; l=px>(kind==='foot'||kind==='horse'?30:26)?0:px>(kind==='foot'||kind==='horse'?13:10)?1:2; if(cam.lod!=null) l=cam.lod;
      var m=kit[l], j=k[l]++; if(j>=m.instanceMatrix.count){ k[l]--; continue; }
      var e2=m.instanceMatrix.array, v=j*16; /* 오른쪽 = 앞 × 위 */
      var X1=fx,Y1=fy,Z1=fz, rX=Y1*uz-Z1*uy, rY=Z1*ux-X1*uz, rZ=X1*uy-Y1*ux, rl2=1/(Math.sqrt(rX*rX+rY*rY+rZ*rZ)||1); rX*=rl2; rY*=rl2; rZ*=rl2; var fl2=1/Math.sqrt(X1*X1+Y1*Y1+Z1*Z1); X1*=fl2; Y1*=fl2; Z1*=fl2; var UX=rY*Z1-rZ*Y1, UY=rZ*X1-rX*Z1, UZ=rX*Y1-rY*X1;
      e2[v]=X1*s;e2[v+1]=Y1*s;e2[v+2]=Z1*s;e2[v+3]=0;e2[v+4]=UX*s;e2[v+5]=UY*s;e2[v+6]=UZ*s;e2[v+7]=0;e2[v+8]=rX*s;e2[v+9]=rY*s;e2[v+10]=rZ*s;e2[v+11]=0;e2[v+12]=x;e2[v+13]=y;e2[v+14]=z;e2[v+15]=1;
      var a=m.userData.a.array, b2=m.userData.b.array; v=j*4; a[v]=ph%(TAU*64); a[v+1]=ac; a[v+2]=am; a[v+3]=h1*9; var ti=.90+.20*hash(i,17); b2[v]=C.col[0]*ti; b2[v+1]=C.col[1]*ti; b2[v+2]=C.col[2]*ti; b2[v+3]=ax; this.drawn[l]++; this.tris+=m.userData.tris;
    } }
  if(this.extra) this.extra(this,t);
  for(var ty in this.kits) for(l=0;l<3;l++){ var me=this.kits[ty][l], nn=cnt[ty]?cnt[ty][l]:0; me.count=nn; me.visible=nn>0; if(nn){ up1(me.instanceMatrix,nn*16); up1(me.userData.a,nn*4); up1(me.userData.b,nn*4); } }
  this.shMesh.geometry.instanceCount=this.shN; this.shMesh.visible=this.shN>0; up1(this.sA,this.shN*4); up1(this.sB,this.shN*4); up1(this.sC,this.shN*3);
};
function up1(a,n){ a.clearUpdateRanges(); a.addUpdateRange(0,n); a.needsUpdate=true; }
M._up=up1;
/* 규칙 검사: 지금 그리고 있는 모든 유닛을 훑어 위반을 센다 */
L.audit=function(t){ var r={units:0,shipOnLand:0,landOnSea:0,buried:0,floating:0,offMap:0,heading:0,worst:0}, sf=this.sf, a={}, b={}; Object.assign(a,O); Object.assign(b,O);
  for(var ty in this.kits){ var D=M.MODELS[ty]; this.kits[ty].forEach(function(m){ var e=m.instanceMatrix.array; for(var j=0;j<m.count;j++){ var v=j*16, x=e[v+12], y=e[v+13], z=e[v+14], s=Math.hypot(e[v+4],e[v+5],e[v+6]); r.units++; var sd=sf.sd(x,z); if(D.dom==='air'){ if(y<sf.height(x,z)+1) r.buried++; continue; } if(!sf.inside(x,z,.2)) r.offMap++; if(D.dom==='sea'){ if(sd>0) r.shipOnLand++; if(Math.abs(y)>.3) r.floating++; continue; } if(sd<=0) r.landOnSea++; var h=sf.height(x,z), df=y-h; r.worst=Math.max(r.worst,Math.abs(df)); if(df<-.02) r.buried++; if(df>.40*Math.max(.6,s)) r.floating++; } }); }
  this.corps.forEach(function(c){ if(c.d.free) return; /* 사람을 따라다니는 것(군기)은 그 사람의 검사가 본다 */ if(c.fighting(t)>0||c.fighting(t+.2)>0) return; if(c.d.show&&(t<c.d.show[0]||t>c.d.show[1]-.2)) return; if((c.d.hold||[]).some(function(q){ return t>=q[0]-.9&&t<q[1]+.9; })||c.d.deploy&&Math.abs(U.track(c.d.deploy,t)-U.track(c.d.deploy,t+.12))>.0005) return; for(var i=0;i<c.N;i+=3){ c.at(i,t,a); c.at(i,t+.1,b); if(a.k<1||b.k<1) continue; var dx=b.x-a.x, dz=b.z-a.z, q=Math.hypot(dx,dz); if(q<.06) continue; var ya=c.tab(c.yaw,t); if(ya>.02&&ya<3.1) continue; if((dx*a.fx+dz*a.fz)/q<.5) r.heading++; } });
  return r; };
})(window);
