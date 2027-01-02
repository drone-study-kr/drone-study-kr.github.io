/* 우산노트 · era-kit.js v1.0.0 (2027-01-02) — 다음 지도 10편이 함께 쓰는 시대 에셋 키트
   외부 라이브러리 없이 WebGL2 로 그린다. 모형 하나 = 메시 하나 = 재질 하나 = 그리기 호출 한 번이고, 같은 모형은 몇 기를 세워도 한 번이다(인스턴싱).
   모형  models/<이름>.bin(가까이) · models/map.bin(지도용 14종 전부). 굽는 도구는 tools/make_kit.py, 한 점 16바이트
   재질  몽골 편의 재질판 ../mongol-fx/tex/pbr-a.webp · pbr-n.webp 를 그대로 쓴다. 새 그림 파일 0개
   쓰는 법은 README.md, 시대·치수·근거·라이선스는 kit.json */
(function(root){
'use strict';
var BASE=(function(){ var s=document.currentScript; return s&&s.src?s.src.replace(/[^\/]*$/,''):'/assets/era-kit/'; })(), V='?v=1.0.0', TEX=BASE+'../mongol-fx/tex/', TAU=Math.PI*2;
/* 움직임 표: leg = 다리 넷의 축 [x, y, 위상(0~1)] 와 [진폭, 발 들기(m), 한 걸음(m), 몸 흔들림] · oar = 노의 [앞뒤, 위아래] m · rep = 재질 되풀이 배율 · draft = 물에 잠기는 배 */
var SPEC={
  elephant:{kind:'unit',leg:[[.80,1.55,.25],[.80,1.55,.75],[-.96,1.55,0],[-.96,1.55,.5]],walk:[.30,.16,2.1,.035],rep:.75},
  gunner_ram:{kind:'unit',leg:[[0,.90,0],[0,.90,.5]],walk:[.42,.06,1.45,.02],rep:1.5}, gunner_match:{kind:'unit',leg:[[0,.90,0],[0,.90,.5]],walk:[.42,.06,1.45,.02],rep:1.5},
  janissary:{kind:'unit',leg:[[0,.90,0],[0,.90,.5]],walk:[.42,.06,1.45,.02],rep:1.5},
  cannon12:{kind:'unit',rep:1}, bombard:{kind:'unit',rep:.6},
  longship:{kind:'ship',oar:[1.0,.42],rep:.42}, trireme:{kind:'ship',oar:[.72,.34],rep:.36}, baochuan:{kind:'ship',rep:.15},
  theodosian:{kind:'site',rep:.30}, hagia:{kind:'site',rep:.26}, machu:{kind:'site',rep:.24}, templo:{kind:'site',rep:.20}, parthenon:{kind:'site',rep:.22}
};
var IDS=Object.keys(SPEC), OPT={A:1,B:2};
function clamp(v,a,b){ return v<a?a:v>b?b:v; }

/* ── 읽기 ── */
var mem={}, mapP=null, texP=null;
function parse(B){ var n=new DataView(B).getUint32(0,true), L=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,n))), o=4+n, P={}; L.forEach(function(d){ var vb=d.n*16, ib=d.i*(d.w?4:2), b=B.slice(o+vb,o+vb+ib); P[d.id]={d:d,v:B.slice(o,o+vb),i:d.w?new Uint32Array(b):new Uint16Array(b)}; o+=vb+ib; o+=(4-(vb+ib)%4)%4; }); return P; }
function bin(u){ return fetch(u).then(function(r){ if(!r.ok) throw Error('era-kit: '+u+' '+r.status); return r.arrayBuffer(); }); }
function near(id){ if(!SPEC[id]) return Promise.reject(Error('era-kit: '+id)); return mem[id]||(mem[id]=bin(BASE+'models/'+id+'.bin'+V).then(function(B){ return parse(B)[id]; }).catch(function(e){ delete mem[id]; throw e; })); }
function map(){ return mapP||(mapP=bin(BASE+'models/map.bin'+V).then(parse).catch(function(e){ mapP=null; throw e; })); }
function image(u){ return new Promise(function(ok,no){ var i=new Image(); i.decoding='async'; i.onload=function(){ ok(i); }; i.onerror=function(){ no(Error('era-kit: '+u)); }; i.src=u; }); }
function textures(){ return texP||(texP=Promise.all([image(TEX+'pbr-a.webp?v=1.0'),image(TEX+'pbr-n.webp?v=1.0')]).catch(function(e){ texP=null; throw e; })); }
/* 2048 재질판을 16장으로 나눈다 */
function tiles(img,size){ var c=document.createElement('canvas'), x, o=[]; c.width=c.height=size; x=c.getContext('2d',{willReadFrequently:true}); x.imageSmoothingQuality='high'; var out=new Uint8Array(size*size*64), k; for(k=0;k<16;k++){ x.drawImage(img,(k%4)*512,(k>>2)*512,512,512,0,0,size,size); out.set(x.getImageData(0,0,size,size).data,k*size*size*4); } return out; }

/* ── 셰이더 ── */
var REP=[2.6,3.2,2.2,3.0,2.6,2.7,2.0,2.2,4.5,2.4,1.5,1.1,1.0,1.3,.9,1.1], MET=[0,0,0,.72,0,0,.92,0,0,0,0,0,0,0,0,0];
function flo(a){ return 'float[16]('+a.map(function(v){ return v.toFixed(3); }).join(',')+')'; }
/* 꼭짓점: i0 = 자리 xyz · 크기(1 = 실물 m) / i1 = 방향 · 걸음(0~1) · 부품(비트) · 걷는 세기 / i2 = 편 색 rgb · 지은 만큼 / i3 = 앞뒤 기울기 · 좌우 기울기 · 밝기 · 투명도 */
var POSE='uniform float uSize,uTime;uniform vec4 uBox;uniform vec4 uLeg[4];uniform vec4 uWalk;uniform vec2 uOar;uniform float uSite;\n'+
'bool pose(inout vec3 q,inout vec3 n,float s,float t,vec4 i1,float pr,out float top,out float glow){top=1e6;glow=0.;int c=int(s*255.+.5),op=int(i1.z+.5);bool A=(op&1)==1,B=(op&2)==2;\n'+
'if((c==20||c==24)&&!A)return false;if(c==21&&A)return false;if((c==22||c==16)&&!B)return false;if(c==23&&B)return false;\n'+
'float w=i1.y*6.28318;\n'+
'if(c>=10&&c<=13){vec4 L=uLeg[c-10];float a=uWalk.x*i1.w*t*sin(w+L.z*6.28318),cs=cos(a),sn=sin(a);vec2 d=q.xy-L.xy;q.xy=L.xy+vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y);n.xy=vec2(cs*n.x-sn*n.y,sn*n.x+cs*n.y);q.y+=uWalk.y*i1.w*t*max(0.,cos(w+L.z*6.28318));}\n'+
'else if(c==14){q.z+=t*t*.16*sin(uTime*.9+i1.y*9.);q.x+=t*t*.10*sin(uTime*.7+i1.y*5.);}\n'+
'else if(c==15){float a=t*.20*sin(uTime*1.7+i1.y*7.);q.x-=a*abs(q.z)*.9;q.z+=sign(q.z)*t*.06*sin(uTime*1.7+i1.y*7.);}\n'+
'else if(c==18)q.z+=t*.13*sin(uTime*1.9+i1.y*3.);\n'+
'else if(c==16){float k=(t-.25)/.75;q.x+=uOar.x*cos(w)*k*i1.w;q.y+=(uOar.y*.45-uOar.y*sin(w))*k*i1.w;}\n'+
'else if(c==17){q.z+=t*(.55*sin(q.x*1.3+uTime*5.)+.18*sin(q.x*2.9+uTime*8.));}\n'+
'else if(c==24)q.x+=t*uSize*.006*sin(uTime*1.6+q.y*.5+q.z*.4);\n'+
'if(c>=10&&c<=18&&c!=16&&c!=17||uWalk.w>0.)q.y+=uWalk.w*i1.w*abs(sin(w*2.));\n'+
/* 유적은 네 단계로 짓는다: 기초 → 벽이 켜켜이 → 지붕과 꼭대기 → 완공 */
'if(uSite>.5&&pr<1.){if(c<=1){float k=smoothstep(0.,.22,pr);q.xz*=mix(.55,1.,k);q.y=uBox.x+(q.y-uBox.x)*k;if(pr<=0.)return false;}else if(c==2){top=mix(uBox.y-.5,uBox.z+.02,smoothstep(.22,.66,pr))+(pr>.66?1e5:0.);}else{float a=clamp((pr-.64-(c==3?t:1.)*.24)/.09,0.,1.);if(a<=0.)return false;q.y+=pow(1.-a,3.)*uSize*.22;glow=1.-a;}}\n'+
'return true;}\n'+
'mat3 turn(vec4 i1,vec4 i3){float cy=cos(i1.x),sy=sin(i1.x),cp=cos(i3.x),sp=sin(i3.x),cr=cos(i3.y),sr=sin(i3.y);mat3 Y=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy),P=mat3(cp,sp,0.,-sp,cp,0.,0.,0.,1.),R=mat3(1.,0.,0.,0.,cr,sr,0.,-sr,cr);return Y*P*R;}\n';
var HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;\n';
var ATTR='layout(location=0) in vec3 p;layout(location=1) in vec2 ms;layout(location=2) in vec3 nt;layout(location=3) in vec4 co;layout(location=4) in float tt;layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;layout(location=7) in vec4 i2;layout(location=8) in vec4 i3;\n';
var BODY='vec3 q=p*1.0240234*uSize,n=nt;vO=co.a;vP=q;vN=n;float top,gl;bool on=pose(q,n,ms.y,tt,i1,i2.a,top,gl);vTop=top;vG=gl;vY=q.y;mat3 M=turn(i1,i3);vec3 w=M*(q*i0.w)+i0.xyz;vW=w;vX=M[0];vYy=M[1];vZ=M[2];int m=int(ms.x*255.+.5);vM=m&47;vC=co.rgb*co.rgb*2.;if((m&16)==16)vC*=i2.rgb;vI=i3.zw;';
var VARY='vec3 vP,vN,vC,vW,vX,vYy,vZ;XX float vO,vTop,vG,vY;XX vec2 vI;';
function vary(d){ return 'flat '+d+' int vM;'+d+' '+VARY.replace(/XX/g,d); }
var VS=HEAD+ATTR+POSE+vary('out')+'uniform mat4 uVP;\nvoid main(){'+BODY+'gl_Position=on?uVP*vec4(w,1.):vec4(2.,2.,2.,1.);}';
var VD=HEAD+ATTR+POSE+'uniform mat4 uVP;out float vY,vTop;\nvoid main(){vec3 q=p*1.0240234*uSize,n=nt;float top,gl;bool on=pose(q,n,ms.y,tt,i1,i2.a,top,gl);vTop=top;vY=q.y;vec3 w=turn(i1,i3)*(q*i0.w)+i0.xyz;gl_Position=on?uVP*vec4(w,1.):vec4(2.,2.,2.,1.);}';
var FD=HEAD+'in float vY,vTop;void main(){if(vY>vTop)discard;}';
/* 세 방향에서 비춘 재질, 해 하나 + 하늘빛 + 테두리빛, 구운 주변광, 그림자 지도 */
var LIT='uniform vec3 uSun,uSunC,uSky,uGnd,uRim,uEye;uniform float uPersp,uShadow,uExp;uniform vec3 uView;uniform mat4 uLP;uniform highp sampler2DShadow uS;\n'+
'float shade(vec3 w,float nl){if(uShadow<.5)return 1.;vec4 c=uLP*vec4(w,1.);vec3 s=c.xyz/c.w*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float b=mix(.0035,.0009,nl),k=1./float(textureSize(uS,0).x),a=0.;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*1.9,t=float(i)*2.39996+fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.283;a+=texture(uS,vec3(s.xy+vec2(cos(t),sin(t))*r*k,s.z-b));}return a/8.;}\n'+
'vec3 ggx(vec3 N,vec3 E,vec3 L,vec3 f0,float a){vec3 H=normalize(E+L);float nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,E),.05),a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);return (f0+(1.-f0)*pow(1.-max(dot(H,E),0.),5.))*min(D*G*nl,8.);}\n'+
'vec3 film(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}\n';
var SURF='uniform highp sampler2DArray uA,uN;uniform float uRep;const float REP[16]='+flo(REP)+';const float MET[16]='+flo(MET)+';\n'+
'void surf(int mm,vec3 p,vec3 n,out vec3 al,out vec3 N,out float ro,out float me){int m=mm&15;float k=REP[m]*uRep;vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;float L=float(m);vec2 a=vec2(p.z*sign(n.x),-p.y)*k,b=vec2(p.x,p.z)*k,c=vec2(p.x*sign(n.z),-p.y)*k;'+
'al=texture(uA,vec3(a,L)).rgb*w.x+texture(uA,vec3(b,L)).rgb*w.y+texture(uA,vec3(c,L)).rgb*w.z;if(uSite>.5){vec2 g=(p.xz+p.y*vec2(.71,.53))*k*.083;al*=clamp(texture(uA,vec3(g,L)).g/max(textureLod(uA,vec3(g,L),9.).g,.05),.55,1.5)*.38+.62;}al*=al;vec3 A=texture(uN,vec3(a,L)).rgb,B=texture(uN,vec3(b,L)).rgb,C=texture(uN,vec3(c,L)).rgb;ro=A.b*w.x+B.b*w.y+C.b*w.z;me=MET[m];if(mm>31){al=vec3(.40)*(.86+.28*dot(al,vec3(.6)));ro=.30+.10*(1.-C.b);}'+
'vec2 u=A.xy*2.-1.,v=B.xy*2.-1.,x=C.xy*2.-1.;N=normalize(n+(vec3(0.,u.y,u.x*sign(n.x))*w.x+vec3(v.x,0.,-v.y)*w.y+vec3(x.x*sign(n.z),x.y,0.)*w.z)*.85);}\n';
var FMAIN='void main(){if(vY>vTop||vI.y<.004)discard;vec3 al,N;float ro,me;vec3 n=normalize(vN);surf(vM,vP,n,al,N,ro,me);al*=vC;mat3 M=mat3(vX,vYy,vZ);vec3 G=normalize(M*n);N=normalize(M*N);if(!gl_FrontFacing){G=-G;N=-N;}vec3 E=uPersp>.5?normalize(uEye-vW):uView;if(dot(N,E)<.02)N=normalize(N+E*(.02-dot(N,E)));'+
'float oc=vO*vO*.7+vO*.3,nl=max(dot(N,uSun),0.),sh=shade(vW+G*.0,max(dot(G,uSun),0.))*smoothstep(-.06,.10,dot(G,uSun));vec3 f0=mix(vec3(.04),al,me);float a=max(ro*ro,.045);'+
'vec3 amb=mix(uGnd,uSky,N.y*.5+.5),c=al*(1.-me)*(uSunC*nl*sh*mix(.62,1.,oc)+amb*oc);vec3 R=reflect(-E,N);vec3 env=mix(uGnd,uSky*1.25,smoothstep(-.25,.45,R.y));c+=ggx(N,E,uSun,f0,a)*uSunC*sh+f0*env*(1.-ro*.72)*oc*mix(.55,1.5,me);'+
'c+=uRim*pow(1.-max(dot(N,E),0.),3.5)*oc*.5*(.35+al);if(vTop<1e4)c+=vec3(1.,.62,.24)*exp(-max(vTop-vY,0.)*6.)*.8;c+=vec3(1.,.70,.32)*vG*.45;o=vec4(film(c*vI.x)*vI.y,vI.y);}';
var FS=HEAD+vary('in')+'out vec4 o;uniform float uSite;\n'+LIT+SURF+FMAIN;

/* ── 작은 행렬 ── */
function mul(a,b){ var o=new Float32Array(16), i, j; for(i=0;i<4;i++) for(j=0;j<4;j++) o[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3]; return o; }
function look(e,t){ var z=norm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]), x=norm(cross(Math.abs(z[1])>.999?[0,0,-1]:[0,1,0],z)), y=cross(z,x); return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]); }
function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; } function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; } function norm(a){ var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function persp(fov,as,n,f){ var t=1/Math.tan(fov/2), d=1/(n-f); return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)*d,-1,0,0,2*f*n*d,0]); }
function ortho(w,h,n,f){ return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]); }
/* 카메라. camera = 원근, oblique = 지도(비스듬한 직교, 자리를 화면 px 로 적는다) */
function camera(eye,at,fov,aspect,n,f){ return {vp:mul(persp(fov,aspect,n,f),look(eye,at)),eye:eye,persp:1,view:norm([eye[0]-at[0],eye[1]-at[1],eye[2]-at[2]])}; }
function oblique(w,h,tilt){ var s=Math.sin(tilt), c=Math.cos(tilt), d=1/(h*3); return {vp:new Float32Array([2/w,0,0,0, 0,2*c/h,-s*d,0, 0,-2*s/h,-c*d,0, -1,1,.9,1]),eye:[0,0,0],persp:0,view:[0,s,c],tilt:tilt}; }

/* ── 그리기 ── */
var DAY={sun:[-.52,.74,.42],sunC:[3.3,2.85,2.25],sky:[.52,.60,.74],gnd:[.30,.25,.20],rim:[1,.78,.46],exp:.86};
function create(cv,opt){
  opt=opt||{}; var gl=cv.getContext('webgl2',{alpha:opt.alpha!==false,antialias:opt.antialias!==false,premultipliedAlpha:true,powerPreference:opt.power||'default',preserveDrawingBuffer:!!opt.keep}); if(!gl) return null;
  var P,D,geo={},lost=false,T=null,tx={},smap=null,stat={draws:0,tris:0,shadow:0}, SZ=opt.tex||256, SM=opt.shadow||0;
  function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw Error('era-kit: '+gl.getShaderInfoLog(o)); return o; }
  function prog(a,b){ var p=gl.createProgram(), u={}, i, n, A; gl.attachShader(p,sh(gl.VERTEX_SHADER,a)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,b)); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw Error('era-kit: '+gl.getProgramInfoLog(p)); n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(i=0;i<n;i++){ A=gl.getActiveUniform(p,i).name.replace('[0]',''); u[A]=gl.getUniformLocation(p,A); } return {p:p,u:u}; }
  function arr(img,unit){ var t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY,t); gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,SZ,SZ,16,0,gl.RGBA,gl.UNSIGNED_BYTE,tiles(img,SZ)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); var e=gl.getExtension('EXT_texture_filter_anisotropic'); if(e) gl.texParameterf(gl.TEXTURE_2D_ARRAY,e.TEXTURE_MAX_ANISOTROPY_EXT,4); return t; }
  function setup(){ geo={}; P=prog(VS,FS); D=null; smap=null; if(T){ tx.a=arr(T[0],0); tx.n=arr(T[1],1); } if(SM) shadowMap(); dummy(); }
  function dummy(){ if(smap) return; var t=tx.d=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,1,1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); }
  function shadowMap(){ D=prog(VD,FD); var t=gl.createTexture(), f=gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SM,SM,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null); [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]); }); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0); gl.bindFramebuffer(gl.FRAMEBUFFER,null); smap={t:t,f:f}; }
  function mesh(key,m){ var g=geo[key]; if(g) return g; g=geo[key]={n:m.i.length,t:m.i.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,d:m.d,b:[]}; function buf(t,d,u){ var b=gl.createBuffer(); g.b.push(b); gl.bindBuffer(t,b); if(d) gl.bufferData(t,d,u); return b; }
    g.vao=gl.createVertexArray(); gl.bindVertexArray(g.vao); buf(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW); [[3,gl.SHORT,0],[2,gl.UNSIGNED_BYTE,6],[3,gl.BYTE,8],[4,gl.UNSIGNED_BYTE,12],[1,gl.UNSIGNED_BYTE,11]].forEach(function(a,i){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,a[0],a[1],true,16,a[2]); });
    g.ib=buf(gl.ARRAY_BUFFER,null); for(var k=0;k<4;k++){ gl.enableVertexAttribArray(5+k); gl.vertexAttribPointer(5+k,4,gl.FLOAT,false,64,k*16); gl.vertexAttribDivisor(5+k,1); } buf(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW); gl.bindVertexArray(null); return g; }
  function group(L){ var K={}, O=[]; L.forEach(function(q){ if(!q.model) return; var key=q.key||(q.model.d.id+(q.model.d.lo||0)), g=K[key]; if(!g){ g=K[key]={key:key,m:q.model,s:q.spec||SPEC[q.model.d.id]||{},a:[]}; O.push(g); } var c=q.team||[1,1,1]; g.a.push(q.x||0,q.y||0,q.z||0,q.s==null?1:q.s, q.yaw||0,q.step||0,q.opt||0,q.walk||0, c[0],c[1],c[2],q.p==null?1:q.p, q.pitch||0,q.roll||0,q.hi==null?1:q.hi,q.a==null?1:q.a); }); return O; }
  function run(U,O,time,count){ O.forEach(function(g){ var b=mesh(g.key,g.m), d=g.m.d, s=g.s, i, L=new Float32Array(16), W=s.walk||[0,0,0,0], k=g.a.length/16; for(i=0;i<4;i++) if(s.leg&&s.leg[i]) L.set(s.leg[i],i*4);
      gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER,b.ib); if(count) gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.a),gl.DYNAMIC_DRAW); gl.uniform1f(U.uSize,d.size); gl.uniform1f(U.uTime,time||0); gl.uniform4f(U.uBox,d.y0,d.lo2,d.hi2,d.H); gl.uniform4fv(U.uLeg,L); gl.uniform4f(U.uWalk,W[0],W[1],W[2],W[3]); gl.uniform2f(U.uOar,s.oar?s.oar[0]:0,s.oar?s.oar[1]:0); gl.uniform1f(U.uSite,s.kind==='site'||s.build?1:0); if(U.uRep) gl.uniform1f(U.uRep,s.rep||1);
      gl.drawElementsInstanced(gl.TRIANGLES,b.n,b.t,0,k); if(count===2){ stat.draws++; stat.tris+=b.n/3*k; } else stat.shadow++; }); gl.bindVertexArray(null); }
  cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); lost=true; }); cv.addEventListener('webglcontextrestored',function(){ lost=false; setup(); self.onrestore&&self.onrestore(); });
  var self={ gl:gl, canvas:cv, stat:stat, get lost(){ return lost||gl.isContextLost(); }, light:Object.assign({},DAY),
    ready:textures().then(function(q){ T=q; if(!self.lost) setup(); return self; }),
    /* L = [{model, x,y,z, s, yaw, step, walk, opt, team:[r,g,b], p, pitch, roll, hi, a}] · o = {cam, time, clear:[r,g,b,a], shadow:{at:[x,y,z], r}, before:fn, viewport:[x,y,w,h]} */
    draw:function(L,o){ if(!P||self.lost) return false; var G=group(L), E=self.light, S=norm(E.sun), LP=null, u, vp=o.viewport||[0,0,cv.width,cv.height]; stat.draws=stat.tris=stat.shadow=0; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); var filled=0;
      if(smap&&o.shadow){ var r=o.shadow.r, a=o.shadow.at; LP=mul(ortho(r,r,.1,r*6),look([a[0]+S[0]*r*3,a[1]+S[1]*r*3,a[2]+S[2]*r*3],a)); gl.bindFramebuffer(gl.FRAMEBUFFER,smap.f); gl.viewport(0,0,SM,SM); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6,2); gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.uVP,false,LP); run(D.u,G,o.time,1); filled=1; gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER,null); }
      gl.viewport(vp[0],vp[1],vp[2],vp[3]); if(o.clear){ gl.clearColor(o.clear[0],o.clear[1],o.clear[2],o.clear[3]); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); } else if(o.clear!==false) gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY,tx.a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY,tx.n); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,smap?smap.t:tx.d);
      if(o.before) o.before(LP,S); gl.useProgram(P.p); u=P.u; gl.uniformMatrix4fv(u.uVP,false,o.cam.vp); gl.uniform1i(u.uA,0); gl.uniform1i(u.uN,1); gl.uniform1i(u.uS,2); gl.uniform3fv(u.uSun,S); gl.uniform3fv(u.uSunC,E.sunC); gl.uniform3fv(u.uSky,E.sky); gl.uniform3fv(u.uGnd,E.gnd); gl.uniform3fv(u.uRim,E.rim); gl.uniform1f(u.uExp,E.exp); gl.uniform3fv(u.uEye,o.cam.eye); gl.uniform3fv(u.uView,o.cam.view); gl.uniform1f(u.uPersp,o.cam.persp); gl.uniform1f(u.uShadow,LP?1:0); if(LP) gl.uniformMatrix4fv(u.uLP,false,LP);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); run(u,G,o.time,2); return stat; },
    drop:function(key){ Object.keys(geo).forEach(function(k){ if(key&&k!==key) return; gl.deleteVertexArray(geo[k].vao); geo[k].b.forEach(function(b){ gl.deleteBuffer(b); }); delete geo[k]; }); },
    dispose:function(){ self.drop(); [tx.a,tx.n,tx.d,smap&&smap.t].forEach(function(t){ if(t) gl.deleteTexture(t); }); if(smap) gl.deleteFramebuffer(smap.f); if(P) gl.deleteProgram(P.p); if(D) gl.deleteProgram(D.p); P=D=null; } };
  return self;
}

/* ── 2D 지도(캔버스) 위에 그리기 ── 화면 px 로 자리를 받는다. L = [{id, x, y, s(px/m), yaw, …}]. 그린 그림은 ctx 에 옮겨 담는다 */
var TILT=.62, mapR=null, mapM=null;
function onMap(){ return Promise.all([map(),textures()]).then(function(q){ mapM=q[0]; if(!mapR){ mapR=create(document.createElement('canvas'),{tex:128,antialias:true,power:'low-power'}); return mapR&&mapR.ready.then(function(){ return stamp; }); } return stamp; }); }
function stamp(ctx,L,o){ o=o||{}; if(!mapR||mapR.lost) return false; var W=ctx.canvas.width, H=ctx.canvas.height, k=o.px||1, t=o.tilt||TILT, st=Math.sin(t), c=mapR.canvas; if(c.width!==W||c.height!==H){ c.width=W; c.height=H; }
  var r=mapR.draw(L.map(function(q){ return Object.assign({},q,{model:mapM[q.id],x:q.x*k,y:0,z:q.y*k/st,s:q.s*k}); }),{cam:oblique(W,H,t),time:o.time||0,clear:[0,0,0,0]}); if(r){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(c,0,0); ctx.restore(); } return r; }
/* 기존 유적 층(assets/monuments)의 자리에 이 키트의 모형을 끼운다. 자리·건설 단계·해설은 monuments.js 가 그대로 맡는다.
   landmarks-3d.js 다음, monuments-gl.js 앞에서 EraKit.adopt({'hagia-sophia':'hagia'}) 처럼 한 번 부른다 */
function adopt(M){ var prev=Object.getOwnPropertyDescriptor(root,'USANNOTE_MONUMENT_GL'), v; onMap().catch(function(){});
  function wrap(b){ return { get lost(){ return b.lost; }, drop:function(k){ b.drop(k); },
    size:function(id,lod){ var q=mapM&&M[id]&&mapM[M[id]]; if(!q) return b.size(id,lod); var d=q.d, w=d.R*2.06, h=d.H*Math.cos(TILT)*1.03+d.R*Math.sin(TILT)*2, k=Math.min(1.16/w,1.16/h); return {w:w*k,h:h*k,tris:0,k:k}; },
    draw:function(id,lod,p,yaw,t,hi,c){ var q=mapM&&M[id]&&mapM[M[id]]; if(!q||!mapR||mapR.lost) return b.draw(id,lod,p,yaw,t,hi,c); var W=c.canvas.width, H=c.canvas.height, d=q.d, s=W/(d.R*2.06); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H); return !!stamp(c,[{id:M[id],x:W/2,y:H-d.R*Math.sin(TILT)*s,s:s,yaw:.45+(yaw+.55)*.8,p:p,hi:1+.18*(hi||0)}],{time:t}); } }; }
  Object.defineProperty(root,'USANNOTE_MONUMENT_GL',{configurable:true,enumerable:true,get:function(){ return v||(prev&&prev.get?prev.get():prev&&prev.value); },set:function(g){ if(prev&&prev.set) { prev.set(g); g=prev.get(); } v={version:g.version,shape:g.shape,create:function(o){ var b=g.create(o); return b&&wrap(b); }}; }}); }

/* ── three.js 장면에 넣기 ── 같은 셰이더를 RawShaderMaterial 로 쓴다. 모형 하나 = InstancedBufferGeometry 하나 = 그리기 한 번.
   var A = await EraKit.three(THREE, 'longship', {count:12, size:512}); A.set(0,{x:0,z:0,opt:EraKit.OPT.A,team:[.7,.2,.1]}); scene.add(A.mesh); 매 장면 A.update(초, camera) */
function three(THREE,id,o){ o=o||{}; return Promise.all([o.lod?map().then(function(m){ return m[id]; }):near(id),textures()]).then(function(q){
  var m=q[0], d=m.d, s=SPEC[id], n=o.count||1, G=new THREE.InstancedBufferGeometry(), sz=o.size||256, IB, A, E=Object.assign({},DAY,o.light||{}), i; function at(name,T,c,off,norm){ G.setAttribute(name,new THREE.InterleavedBufferAttribute(T,c,off,norm)); }
  var i16=new THREE.InterleavedBuffer(new Int16Array(m.v),8), u8=new THREE.InterleavedBuffer(new Uint8Array(m.v),16), i8=new THREE.InterleavedBuffer(new Int8Array(m.v),16); at('p',i16,3,0,true); at('ms',u8,2,6,true); at('nt',i8,3,8,true); at('tt',u8,1,11,true); at('co',u8,4,12,true); G.setIndex(new THREE.BufferAttribute(m.i,1));
  A=new Float32Array(n*16); IB=new THREE.InstancedInterleavedBuffer(A,16,1); IB.setUsage(THREE.DynamicDrawUsage); ['i0','i1','i2','i3'].forEach(function(k,j){ at(k,IB,4,j*4,false); }); G.instanceCount=n; G.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);
  if(!three.tex||three.tex.T!==THREE||three.tex.sz!==sz){ var mk=function(img){ var t=new THREE.DataArrayTexture(tiles(img,sz),sz,sz,16); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; }; three.tex={T:THREE,sz:sz,a:mk(q[1][0]),n:mk(q[1][1])}; }
  var L=[0,1,2,3].map(function(j){ var l=s.leg&&s.leg[j]||[0,0,0]; return new THREE.Vector4(l[0],l[1],l[2],0); }), W=s.walk||[0,0,0,0], sun=norm(E.sun), v3=function(a){ return new THREE.Vector3(a[0],a[1],a[2]); }, val=function(v){ return {value:v}; };
  var U={uSize:val(d.size),uTime:val(0),uBox:val(new THREE.Vector4(d.y0,d.lo2,d.hi2,d.H)),uLeg:val(L),uWalk:val(new THREE.Vector4(W[0],W[1],W[2],W[3])),uOar:val(new THREE.Vector2(s.oar?s.oar[0]:0,s.oar?s.oar[1]:0)),uSite:val(s.kind==='site'?1:0),uRep:val(s.rep||1),uA:val(three.tex.a),uN:val(three.tex.n),uSun:val(v3(sun)),uSunC:val(v3(E.sunC)),uSky:val(v3(E.sky)),uGnd:val(v3(E.gnd)),uRim:val(v3(E.rim)),uExp:val(E.exp),uEye:val(new THREE.Vector3()),uView:val(new THREE.Vector3(0,0,1)),uPersp:val(1)};
  /* three 의 그림자 지도는 쓰지 않는다: 구운 주변광만. 행렬은 three 것 */
  var strip=function(t){ return t.replace('#version 300 es\n','').replace(/layout\(location=\d\) /g,''); };
  var vs=strip(VS).replace('uniform mat4 uVP;','uniform mat4 projectionMatrix,viewMatrix,modelMatrix;').replace('uVP*vec4(w,1.)','projectionMatrix*viewMatrix*vec4(w,1.)').replace('vW=w;','w=(modelMatrix*vec4(w,1.)).xyz;M=mat3(modelMatrix)*M;vW=w;'), fs=strip(FS).replace('uniform mat4 uLP;uniform highp sampler2DShadow uS;','').replace(/float shade\(vec3 w,float nl\)\{.*?return a\/8\.;\}/,'float shade(vec3 w,float nl){return 1.;}');
  var mat=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,vertexShader:vs,fragmentShader:fs,side:THREE.DoubleSide}), mesh=new THREE.Mesh(G,mat); mesh.name='era-'+id; mesh.frustumCulled=false;
  var R={mesh:mesh,info:d,uniforms:U,set:function(i,q){ var c=q.team||[1,1,1]; A.set([q.x||0,q.y||0,q.z||0,q.s==null?1:q.s,q.yaw||0,q.step||0,q.opt||0,q.walk||0,c[0],c[1],c[2],q.p==null?1:q.p,q.pitch||0,q.roll||0,q.hi==null?1:q.hi,q.a==null?1:q.a],i*16); IB.needsUpdate=true; return R; },update:function(t,cam){ U.uTime.value=t; if(cam) cam.getWorldPosition(U.uEye.value); return R; },dispose:function(){ G.dispose(); mat.dispose(); }}; for(i=0;i<n;i++) R.set(i,{s:i?0:1}); return R; }); }

root.EraKit={version:'1.0.0',base:BASE,ids:IDS,spec:SPEC,OPT:OPT,DAY:DAY,near:near,map:map,parse:parse,textures:textures,create:create,camera:camera,oblique:oblique,onMap:onMap,adopt:adopt,three:three,glsl:{head:HEAD,light:LIT},math:{mul:mul,look:look,persp:persp,ortho:ortho,norm:norm,cross:cross,dot:dot}};
})(window);
