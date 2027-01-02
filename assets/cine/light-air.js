/* 우산노트 · light-air.js v1.0 (2027-01-02) — 컷신의 빛과 공기. 성경 지도 · 세계 4대 문명 · 알렉산드로스 지도가 함께 쓴다
   · attach(무대, 값): 이미 만들어진 무대(war-cine.js 의 Stage)에 후처리를 얹는다. 모형, 카메라, 재질은 건드리지 않는다
       빛줄기: 해·달이 구름과 모형 사이로 새어 드는 빛. 깊이 그림으로 하늘만 골라 해 쪽으로 30번 훑는다(화면의 1/4 크기)
       접촉 그늘: 발밑과 벽 모서리의 좁은 그늘(화면의 1/2 크기). 이미 그늘이 있는 무대(alexander-cine)에서는 건너뛴다
       낮은 안개: 땅에 깔려 바람에 흐르는 옅은 층 · 채움빛: 역광에서 검게 뭉개지던 사람과 벽에 하늘빛과 땅빛을 되돌린다
     '가벼운 모형'(휴대폰·표준)에서는 채움빛만 쓴다. 추가로 그리는 그림이 없어 속도가 그대로다
   · birds(무대, 값): 멀리 도는 새 떼 · bolt(무대, 값): 갈라지며 내리꽂는 번개
   모든 움직임은 무대의 시각 uT 하나로만 정해진다. 되감아도 같은 그림이다. */
(function(){
'use strict';
var A=window.USN_AIR={version:'1.0'};
function rng(s){ return function(){ s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff; }; }
var VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
var N2='float hA(vec2 p){p=fract(p*vec2(.1031,.1137)+.137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.13);}float nA(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hA(i),hA(i+vec2(1.,0.)),f.x),mix(hA(i+vec2(0.,1.)),hA(i+vec2(1.,1.)),f.x),f.y);}float fA(vec2 p){return nA(p)*.55+nA(p*2.1+7.)*.30+nA(p*4.3+3.)*.15;}';

/* o: ray 빛줄기 세기 · rayC 빛깔 · dir 해 방향(없으면 무대의 해) · ao 그늘 세기 · aoR 그늘 반지름(m) · mist [높이, 두께, 짙기] · mistC · fill [하늘빛, 땅빛, 세기] */
A.attach=function(S,o){
  var T=window.THREE, R=S.R; o=Object.assign({ray:.8,ao:.85,aoR:.55,mist:null,fill:null},o||{});
  if(o.fill) S.scene.add(new T.HemisphereLight(new T.Color(o.fill[0]),new T.Color(o.fill[1]),o.fill[2]));
  if(S.lite||S.airy) return S; S.airy=true;
  var own=!S.aoM, fin=own?S.fx:S.fx2, hf={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
  if(own){ S.rt.dispose(); S.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}); S.rt.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType); }
  var ga=own?new T.WebGLRenderTarget(2,2,hf):null, gr=new T.WebGLRenderTarget(2,2,hf), qs=new T.Scene(), qc=new T.OrthographicCamera(-1,1,1,-1,0,1), qm=new T.Mesh(new T.PlaneGeometry(2,2)); qm.frustumCulled=false; qs.add(qm);
  function P(u,f){ return new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:VS,fragmentShader:f}); }
  var dir=new T.Vector3().fromArray(o.dir||S.o.moon).normalize(), rc=o.rayC?new T.Color().fromArray(o.rayC):new T.Color().fromArray(S.o.moonC);
  /* 1. 그늘(r)과 안개(g) */
  var mA=own?P({d:{value:null},ip:{value:new T.Matrix4()},pr:{value:new T.Matrix4()},iv:{value:new T.Matrix4()},px:{value:new T.Vector2()},ra:{value:o.aoR},mi:{value:new T.Vector3().fromArray(o.mist||[0,1,0])},cp:{value:new T.Vector3()},uT:S.sky.uT},
   'uniform sampler2D d;uniform mat4 ip,pr,iv;uniform vec2 px;uniform float ra,uT;uniform vec3 mi,cp;varying vec2 vU;'+N2+
   'vec3 vp(vec2 u){float z=texture2D(d,u).x;vec4 p=ip*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}'+
   'void main(){float z0=texture2D(d,vU).x;vec3 P=vp(vU);float o=0.;if(z0<.99999){vec3 l=P-vp(vU-vec2(px.x,0.)),r=vp(vU+vec2(px.x,0.))-P,b=P-vp(vU-vec2(0.,px.y)),t=vp(vU+vec2(0.,px.y))-P;vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(b.z)<abs(t.z)?b:t;vec3 N=normalize(cross(dx,dy)+vec3(0.,0.,1e-7));'+
   'float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;float R=ra*(1.+max(0.,-P.z-14.)*.03);for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float a=an+float(i)*2.39996;vec2 of=vec2(cos(a),sin(a))*sqrt(k)*R*pr[1][1]*.5/max(.1,-P.z);of.x*=pr[0][0]/pr[1][1];vec3 q=vp(vU+of)-P;float L=length(q);o+=max(0.,dot(q/max(L,1e-4),N)-.12)*smoothstep(R*1.7,R*.4,L);}o/=12.;}'+
   'float m=0.;if(mi.z>0.){vec3 w=(iv*vec4(P,1.)).xyz;vec3 v=w-cp;float D=min(length(v),240.);v=normalize(v);/* 시선이 안개층을 지나는 만큼 네 번 잰다 */for(int i=0;i<4;i++){float s=D*(float(i)+.6)/4.;vec3 q=cp+v*s;float n=fA(q.xz*.045+vec2(uT*.11,uT*.035)+q.y*.05);m+=exp(-max(q.y-mi.x,0.)/mi.y)*smoothstep(.28,.78,n)*D*.25;}m=1.-exp(-m*mi.z*.02);}'+
   'gl_FragColor=vec4(1.-clamp(o*2.3,0.,1.),clamp(m,0.,1.),0.,1.);}'):null;
  /* 2. 빛줄기 */
  var mR=P({d:{value:null},t:{value:null},s:{value:new T.Vector3()},as:{value:1},uT:S.sky.uT},
   'uniform sampler2D d,t;uniform vec3 s;uniform float as,uT;varying vec2 vU;'+N2+
   'void main(){vec3 c=vec3(0.);if(s.z>.001){vec2 dl=(s.xy-vU)*.92/30.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float g=1.;for(int i=0;i<30;i++){vec2 q=vU+dl*(float(i)+j);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float k=step(.99999,texture2D(d,q).x);vec2 e=(q-s.xy)*vec2(as,1.);float w=exp(-dot(e,e)*7.);c+=min(texture2D(t,q).rgb,vec3(2.2))*k*w*g;}g*=.962;}'+
   'vec2 r=(vU-s.xy)*vec2(as,1.);float an=atan(r.y,r.x);float st=.55+.75*nA(vec2(an*7.+uT*.05,uT*.07))*nA(vec2(an*17.-uT*.04,3.));c*=st*s.z/30.*(.12+.88*exp(-dot(r,r)*2.6));c=c/(1.+max(c.r,max(c.g,c.b))*1.4);}gl_FragColor=vec4(c,1.);}');
  /* 3. 마지막 그림에 얹기 */
  var U=fin.uniforms; U.airR={value:gr.texture}; U.airK={value:o.ray}; U.airC={value:rc.multiplyScalar(1/Math.max(rc.r,rc.g,rc.b,1e-3))}; if(own){ U.airA={value:ga.texture}; U.airP={value:new T.Vector2()}; U.airO={value:o.ao}; U.airM={value:new T.Color(o.mistC||S.o.hor)}; }
  var f=fin.fragmentShader, head='uniform sampler2D airR;uniform float airK;uniform vec3 airC;'+(own?'uniform sampler2D airA;uniform vec2 airP;uniform float airO;uniform vec3 airM;':''), add='{vec2 e=vec2(.0016,.0026);vec3 w=(texture2D(airR,vU+e).rgb+texture2D(airR,vU-e).rgb+texture2D(airR,vU+vec2(e.x,-e.y)).rgb+texture2D(airR,vU+vec2(-e.x,e.y)).rgb)*.25;float lm=max(c.r,max(c.g,c.b));c+=w*airC*airK/(1.+lm*.8);}';
  if(own) f=f.replace('vec3 c=max(texture2D(t,vU).rgb,0.)+texture2D(b,vU).rgb*bk;c*=ex;','vec3 c=max(texture2D(t,vU).rgb,0.);{vec2 a=vec2(0.);for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++)a+=texture2D(airA,vU+(vec2(float(i),float(j))-.5)*airP).rg;a/=16.;float lm=max(c.r,max(c.g,c.b));float q=mix(1.,mix(a.x,1.,smoothstep(.5,1.5,lm)),airO);c*=vec3(q)+vec3(.07,.045,.035)*(1.-q);c=mix(c,airM+lm*.25,a.y);}c+=texture2D(b,vU).rgb*bk;'+add+'c*=ex;');
  else f=f.replace('c+=texture2D(b,vU).rgb*bk;c*=ex;','c+=texture2D(b,vU).rgb*bk;'+add+'c*=ex;');
  if(f===fin.fragmentShader){ if(window.console) console.info('[light-air] skip'); return S; }
  fin.fragmentShader=head+f; fin.needsUpdate=true;
  var sz=S.size; S.size=function(w,h,d){ sz.call(S,w,h,d); if(ga) ga.setSize(Math.max(2,S.rt.width>>1),Math.max(2,S.rt.height>>1)); gr.setSize(Math.max(2,S.rt.width>>2),Math.max(2,S.rt.height>>2)); };
  var V=new T.Vector3();
  function pass(m,to){ qm.material=m; R.setRenderTarget(to); R.render(qs,qc); }
  /* 마지막 그림을 그리기 바로 앞에서 끼어든다(three.js 의 Reflector 와 같은 방식) */
  S.qm.onBeforeRender=function(r,sc,cam,geo,mat){ if(mat!==fin) return; var keep=R.getRenderTarget(), u;
    if(mA){ u=mA.uniforms; u.d.value=S.rt.depthTexture; u.pr.value.copy(S.cam.projectionMatrix); u.ip.value.copy(S.cam.projectionMatrixInverse); u.iv.value.copy(S.cam.matrixWorld); u.cp.value.setFromMatrixPosition(S.cam.matrixWorld); u.px.value.set(1/S.rt.width,1/S.rt.height); pass(mA,ga); U.airP.value.set(1/ga.width,1/ga.height); }
    V.copy(dir).transformDirection(S.cam.matrixWorldInverse); var z=-V.z, k=0, x=.5, y=.5, pm=S.cam.projectionMatrix.elements; if(z>.05){ x=.5+.5*V.x/z*pm[0]; y=.5+.5*V.y/z*pm[5]; var e=Math.max(Math.abs(x-.5),Math.abs(y-.5)); k=Math.max(0,Math.min(1,(1.15-e)/.55))*Math.min(1,(z-.05)*4); }
    u=mR.uniforms; u.d.value=S.rt.depthTexture; u.t.value=S.rt.texture; u.s.value.set(x,y,k*1.55); u.as.value=S.cam.aspect; pass(mR,gr); R.setRenderTarget(keep); };
  var dp=S.dispose; S.dispose=function(){ S.qm.onBeforeRender=function(){}; if(own&&S.rt.depthTexture) S.rt.depthTexture.dispose(); if(ga) ga.dispose(); gr.dispose(); if(mA) mA.dispose(); mR.dispose(); qm.geometry.dispose(); dp.call(S); };
  return S; };

/* ═ 새 떼 ═ c 도는 곳 · r 반지름 · h 높이 차 · n 마리 · s 몸집 · sp 빠르기 */
A.birds=function(S,o){ var T=window.THREE, n=o.n||22, g=new T.BufferGeometry(), r=rng(o.seed||5), a=new Float32Array(n*4), b=new Float32Array(n*4), i;
  /* 몸통 하나와 두 마디 날개 둘 */ var p=[], k=[]; function tri(q,w){ q.forEach(function(v,j){ p.push(v[0],v[1],v[2]); k.push(w[j]); }); }
  tri([[0,0,.55],[-.07,0,-.35],[.07,0,-.35]],[0,0,0]); tri([[0,0,-.30],[-.13,0,-.62],[.13,0,-.62]],[0,0,0]);
  [-1,1].forEach(function(s){ tri([[0,0,.28],[s*.62,0,.20],[0,0,-.16]],[0,s*.62,0]); tri([[s*.62,0,.20],[s*.56,0,-.14],[0,0,-.16]],[s*.62,s*.56,0]); tri([[s*.62,0,.20],[s*1.30,0,-.16],[s*.56,0,-.14]],[s*.62,s*1.30,s*.56]); });
  g=new T.InstancedBufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('aW',new T.Float32BufferAttribute(k,1)); for(i=0;i<n;i++){ a.set([r(),r(),r(),r()],i*4); b.set([r(),r(),r(),r()],i*4); } g.setAttribute('aA',new T.InstancedBufferAttribute(a,4)); g.setAttribute('aB2',new T.InstancedBufferAttribute(b,4)); g.instanceCount=n;
  var m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uT:S.sky.uT,uC:{value:new T.Vector3().fromArray(o.c)},uO:{value:new T.Vector4(o.r||26,o.h||6,o.s||.5,o.sp||.16)},uK:{value:new T.Color(o.col||'#15131a')},uF:S.uFog,uFd:{value:o.fog||.0042}},
   vertexShader:'attribute float aW;attribute vec4 aA,aB2;uniform float uT;uniform vec3 uC;uniform vec4 uO;varying float vD;void main(){float t=uT*uO.w*(.85+.3*aA.y)+aA.x*6.2831*.35;float r=uO.x*(.55+.7*aA.z);float y=uC.y+uO.y*(aA.w-.5)+sin(t*2.+aB2.x*6.)*uO.y*.12;vec3 P=vec3(uC.x+cos(t)*r+(aB2.y-.5)*9.,y,uC.z+sin(t)*r*.62+(aB2.z-.5)*9.);vec3 f=normalize(vec3(-sin(t)*r,0.,cos(t)*r*.62));float gl=smoothstep(-.1,.5,sin(uT*.7+aB2.w*6.2831));float w=sin(uT*(8.+3.*aB2.x)+aB2.y*6.)*.62*gl+.16;float bk=.38;vec3 q=position;float aw=abs(aW);q.y+=aw*sin(w)*1.05+max(0.,aw-.6)*sin(w-.5)*.5;q.x*=cos(w*.8);q*=uO.z*(.8+.4*aB2.z);float cb=cos(bk),sb=sin(bk);q=vec3(q.x*cb-q.y*sb,q.x*sb+q.y*cb,q.z);vec3 rt=normalize(cross(vec3(0.,1.,0.),f));vec3 w3=P+rt*q.x+vec3(0.,1.,0.)*q.y+f*q.z;vec4 mv=viewMatrix*vec4(w3,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
   fragmentShader:'uniform vec3 uK,uF;uniform float uFd;varying float vD;void main(){float f=1.-exp(-vD*vD*uFd*uFd);gl_FragColor=vec4(mix(uK,uF,f),1.);}'});
  var x=new T.Mesh(g,m); x.frustumCulled=false; S.scene.add(x); return x; };

/* ═ 번개 ═ 가운데를 거듭 꺾어 만든 줄기와 곁가지. 언제나 카메라를 보는 띠라서 통짜 막대처럼 보이지 않는다 */
A.bolt=function(S,o){ var T=window.THREE, r=rng(o.seed||3), L=[];
  function split(a,b,d,k){ if(!k) return [a,b]; var m=[(a[0]+b[0])/2+(r()-.5)*d,(a[1]+b[1])/2+(r()-.5)*d*.35,(a[2]+b[2])/2+(r()-.5)*d*.4]; return split(a,m,d*.54,k-1).slice(0,-1).concat(split(m,b,d*.54,k-1)); }
  var H=Math.hypot(o.a[0]-o.b[0],o.a[1]-o.b[1],o.a[2]-o.b[2]), M=split(o.a,o.b,H*.20,6), i; L.push([M,1,0]);
  for(i=0;i<(o.br||6);i++){ var k=Math.floor(M.length*(.12+.62*(i+r()*.7)/(o.br||6))), A0=M[k], s=i%2?1:-1, l=H*(.16+.20*r()); var B=split(A0,[A0[0]+s*l*(.45+.5*r()),A0[1]-l*(.6+.4*r()),A0[2]+(r()-.5)*l*.4],l*.26,5); L.push([B,.42+.2*r(),k/M.length]); if(r()<.6){ var q=B[Math.floor(B.length*.45)], e=l*.45; L.push([split(q,[q[0]-s*e*.5,q[1]-e,q[2]],e*.26,4),.24,k/M.length]); } }
  var p=[],n=[],u=[],ix=[]; L.forEach(function(z){ var Q=z[0], b=p.length/3; Q.forEach(function(v,j){ var w=Q[Math.min(Q.length-1,j+1)], y=Q[Math.max(0,j-1)]; [-1,1].forEach(function(s){ p.push(v[0],v[1],v[2]); n.push(w[0]-y[0],w[1]-y[1],w[2]-y[2]); u.push(s,z[1]*(z[1]<1?1-.8*j/Q.length:1)); }); if(j<Q.length-1){ var c=b+j*2; ix.push(c,c+1,c+2,c+1,c+3,c+2); } }); });
  var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('aN',new T.Float32BufferAttribute(n,3)); g.setAttribute('uv',new T.Float32BufferAttribute(u,2)); g.setIndex(ix);
  var U={uK:{value:0},uW:{value:o.w||1.2},uC:{value:new T.Color(7.5,9.0,13.5)}}, m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:U,vertexShader:'attribute vec3 aN;uniform float uW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vec3 s=normalize(cross(aN,w.xyz-cameraPosition)+vec3(1e-5));w.xyz+=s*uv.x*uW*(.35+.65*uv.y);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform float uK;uniform vec3 uC;varying vec2 vU;void main(){float x=abs(vU.x);float c=exp(-x*x*170.)*1.6+exp(-x*x*11.)*.085*(1.-x);gl_FragColor=vec4(uC*c*uK*vU.y,1.);}'});
  var x=new T.Mesh(g,m); x.frustumCulled=false; x.renderOrder=19; x.visible=false; S.scene.add(x); return {mesh:x,set:function(a){ U.uK.value=a; x.visible=a>.015; }}; };
})();
