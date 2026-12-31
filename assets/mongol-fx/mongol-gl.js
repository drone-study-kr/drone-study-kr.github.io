/* 우산노트 · mongol-gl.js v1.0 (2027-01-01) — 몽골 제국 편의 3D 기병. 외부 라이브러리 없이 WebGL2 로 그린다
   메시   cavalry.bin        거리장으로 빚은 말·마구·기수·보병(점마다 뼈 무게와 주변광 가림). 굽는 도구: tools/make_cavalry.py
   재질   tex/pbr-a.webp·pbr-n.webp  2048×2048 재질판(털·말총·가죽·찰갑·펠트·비단·쇠·나무·살갗·모피·벽돌·돌·기와·유약 타일·회벽·다진 흙). 굽는 도구: tools/make_textures.py
   질주   pose() 가 한 걸음 주기를 뼈 21개의 행렬로 풀고, 32장으로 구워 꼭짓점 셰이더가 사이를 이어 그린다. 지도(mongol-fx.js)와 3D 장면(cine/epic-mongol.js)이 같은 것을 쓴다 */
(function(root){
'use strict';
var BASE=(function(){ var s=document.currentScript; return s&&s.src?s.src.replace(/[^\/]*$/,''):'assets/mongol-fx/'; })(), V='?v=1.0', NB=21, NF=32, CLIPS=['gallop','walk','stand'], TAU=Math.PI*2;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function ss(a,b,x){ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }
/* ── 뼈 ── 행렬 = [x축.xy, y축.xy, 옮김.xy] 만 있으면 된다(모든 관절은 z축 둘레로만 돈다) */
function mul(A,B){ return [A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]]; }
function turn(px,py,a){ var c=Math.cos(a),s=Math.sin(a); return [c,s,-s,c,px-c*px+s*py,py-s*px-c*py]; }
function gait(t,st,f0,b0,kn){ t-=Math.floor(t); if(t<st){ var q=t/st; return [f0+(b0-f0)*q,kn*.07*Math.sin(q*Math.PI),.24*Math.sin(q*Math.PI)]; } var s=(t-st)/(1-st), e=ss(0,.86,s), over=.16*ss(.60,.86,s)*(1-ss(.86,1,s)); return [b0+(f0-b0)*e+over,kn*Math.pow(Math.sin(Math.PI*Math.pow(s,.82)),1.25),-.95*Math.pow(Math.sin(Math.PI*Math.min(1,s*1.12)),1.4)]; }
function pose(clip,u){
  var M=[], i, G=clip===0, W=clip===1, w=u*TAU, B, y=0, pit=0, L;
  if(G){ y=.075*Math.sin(w-.6)+.02; pit=.085*Math.sin(w+.55); } else if(W){ y=.014*Math.sin(w*2); pit=.012*Math.sin(w*2+1); } else y=.005*Math.sin(w);
  B=mul([1,0,0,1,0,y],turn(-.05,1.1,pit)); M[0]=B;
  /* 다리: 왼앞 오른앞 왼뒤 오른뒤. [땅에 닿는 때, 땅을 딛는 몫, 앞으로, 뒤로, 무릎] */
  L=G?[[.52,.27,.62,-.66,-1.72],[.40,.27,.56,-.62,-1.62],[.12,.28,.66,-.62,1.18],[0,.28,.60,-.58,1.10]]:W?[[.25,.62,.30,-.30,-.72],[.75,.62,.30,-.30,-.72],[0,.62,.30,-.30,.52],[.5,.62,.30,-.30,.52]]:null;
  for(i=0;i<4;i++){ var F=i<2, g=L?gait(u-L[i][0],L[i][1],L[i][2],L[i][3],L[i][4]):[F?(i?-.03:.05):(i===2?-.06:.05),0,0], up=mul(B,F?turn(.47,1.06,g[0]):turn(-.59,1.12,g[0])), lo=mul(up,F?turn(.485,.49,g[1]):turn(-.712,.565,g[1])); M[1+i*3]=up; M[2+i*3]=lo; M[3+i*3]=mul(lo,F?turn(.483,.17,g[2]):turn(-.697,.175,g[2])); }
  var nk=G?-.22-.13*Math.sin(w+.9):W?-.04+.05*Math.sin(w*2+.8):.02+.025*Math.sin(w), hd=G?.10+.10*Math.sin(w+1.5):W?.03*Math.sin(w*2+2):-.05*Math.sin(w+1);
  M[13]=mul(B,turn(.58,1.32,nk)); M[14]=mul(M[13],turn(1.06,1.80,hd)); M[15]=mul(B,turn(-.90,1.27,G?-1.02+.14*Math.sin(w+2):W?-.16+.05*Math.sin(w):-.06+.03*Math.sin(w))); M[16]=mul(M[15],turn(-1.05,.95,G?.26+.30*Math.sin(w+.6):.10*Math.sin(w*(W?2:1)+.4)));
  var sy=G?.045*Math.sin(w-1.35)+.02:y*.4; M[17]=mul([1,0,0,1,0,sy-y*0],turn(-.05,1.55,G?-.05+pit*.35:0)); if(!G) M[17]=mul(B,[1,0,0,1,0,0]); M[18]=mul(M[17],turn(-.05,1.68,G?-.20+.05*Math.sin(w-.4):W?-.02+.02*Math.sin(w*2):.012*Math.sin(w))); M[19]=mul(M[18],turn(.0,2.18,G?.14-.03*Math.sin(w-.4):.0)); M[20]=M[18]; return M; }
function bake(){ var D=new Float32Array(NB*2*NF*CLIPS.length*4), k=0; for(var c=0;c<CLIPS.length;c++) for(var f=0;f<NF;f++){ var M=pose(c,f/NF); for(var b=0;b<NB;b++){ var m=M[b]; D[k++]=m[0];D[k++]=m[1];D[k++]=m[2];D[k++]=m[3];D[k++]=m[4];D[k++]=m[5];D[k++]=0;D[k++]=0; } } return D; }
/* ── 자료 ── */
function image(u){ return new Promise(function(ok,no){ var i=new Image(); i.decoding='async'; i.onload=function(){ ok(i); }; i.onerror=no; i.src=u; }); }
function bin(u){ return fetch(BASE+u+V).then(function(r){ if(!r.ok) throw Error(u+' '+r.status); return r.arrayBuffer(); }); }
function head(B){ var n=new DataView(B).getUint32(0,true); return {o:4+n,I:JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,n)))}; }
function riders(B){ var h=head(B), o=h.o, P={}; h.I.forEach(function(d){ var vb=d[2]*20, ib=d[3]*2; P[d[0]+d[1]]={n:d[2],m:d[3],v:B.slice(o,o+vb),i:new Uint16Array(B.slice(o+vb,o+vb+ib))}; o+=vb+ib; o+=(4-(o-h.o)%4)%4; }); return P; }
function models(B){ var h=head(B), o=h.o, P={}; h.I.forEach(function(d){ var vb=d.n*16, ib=d.i*(d.w?4:2), b=B.slice(o+vb,o+vb+ib); P[d.id]={d:d,v:B.slice(o,o+vb),i:d.w?new Uint32Array(b):new Uint16Array(b)}; o+=vb+ib; o+=(4-(o-h.o)%4)%4; }); return P; }
var tex=null, L1=null, L0=null, MM=null;
function textures(){ return tex||(tex=Promise.all([image(BASE+'tex/pbr-a.webp'+V),image(BASE+'tex/pbr-n.webp'+V)])); }
function load(){ return L1||(L1=Promise.all([bin('cavalry-lo.bin'),bin('mon/map.bin'),textures()]).then(function(q){ return {part:riders(q[0]),mon:models(q[1]),A:q[2][0],N:q[2][1],bones:bake()}; })); }
function close(){ return L0||(L0=bin('cavalry.bin').then(riders)); }   /* 가까이 보는 고운 메시 */
function monument(id){ MM=MM||{}; return MM[id]||(MM[id]=bin('mon/'+id+'.bin').then(function(B){ return models(B)[id]; })); }
/* 2048 재질판을 16칸으로 나눈다 */
function tiles(img,size){ var c=document.createElement('canvas'), x, o=[]; c.width=c.height=size; x=c.getContext('2d',{willReadFrequently:true}); x.imageSmoothingQuality='high'; for(var k=0;k<16;k++){ x.drawImage(img,(k%4)*512,Math.floor(k/4)*512,512,512,0,0,size,size); o.push(x.getImageData(0,0,size,size).data); } var U=new Uint8Array(size*size*4*16); o.forEach(function(d,i){ U.set(d,i*size*size*4); }); return U; }
/* 재질마다 1m 에 몇 번 되풀이하는가 · 쇠붙이인가 */
var REP=[2.6,3.2,3.4,3.0,2.6,2.7,2.6,2.2,4.5,5.0,1.5,.8,1.0,1.3,.9,.7], ARC=[.5,.8,.6,.6,.45,.5,.35,.42,1,1,.42,.26,.40,.42,.16,.15], MET=[0,0,0,.72,0,0,.92,0,0,0,0,0,0,0,0,0];
/* 뼈로 움직이는 꼭짓점: 지도와 3D 장면이 함께 쓴다 */
var SKIN='uniform sampler2D uBone;uniform float uTime;\n'+
'mat4 bn(float b,float fr){int x=int(b+.5)*2,f=int(fr);vec4 a=texelFetch(uBone,ivec2(x,f),0),c=texelFetch(uBone,ivec2(x+1,f),0);return mat4(a.x,a.y,0,0, a.z,a.w,0,0, 0,0,1,0, c.x,c.y,0,1);}\n'+
'mat4 bones(vec4 b,float clip,float u){float f=fract(u)*'+NF+'.,i=floor(f),k=f-i,r=clip*'+NF+'.,j=mod(i+1.,'+NF+'.);mat4 A=bn(b.x,r+i)*(1.-k)+bn(b.x,r+j)*k;if(b.z>.004){mat4 B=bn(b.y,r+i)*(1.-k)+bn(b.y,r+j)*k;A=A*(1.-b.z)+B*b.z;}return A;}\n'+
'vec3 flutter(vec3 p,float w,float t){float s=w*w*.6+w*.4;p.z+=s*(.13*sin(w*9.-t*11.)+.05*sin(w*17.-t*17.+p.y*6.));p.y+=s*.05*sin(w*7.-t*9.+1.)-.10*w*w;return p;}\n';
/* 세 방향에서 비춘 재질(법선까지) */
function flo(a){ return 'float[16]('+a.map(function(v){ return v.toFixed(3); }).join(',')+')'; }
var PBR='uniform highp sampler2DArray uA,uN;\n#ifdef ARCH\nconst float REP[16]='+flo(ARC)+';\n#define NS .72\n#else\nconst float REP[16]='+flo(REP)+';\n#define NS 1.15\n#endif\nuniform float uTex;const float MET[16]=float[16]('+MET.map(function(v){ return v.toFixed(2); }).join(',')+');\n'+
'void surf(int m,vec3 p,vec3 n,out vec3 al,out vec3 N,out float ro,out float me){float k=REP[m]*uTex;vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;float L=float(m);vec2 a=vec2(p.z*sign(n.x),-p.y)*k,b=vec2(p.x,p.z)*k,c=vec2(p.x*sign(n.z),-p.y)*k;'+
'al=texture(uA,vec3(a,L)).rgb*w.x+texture(uA,vec3(b,L)).rgb*w.y+texture(uA,vec3(c,L)).rgb*w.z;al*=al;vec3 A=texture(uN,vec3(a,L)).rgb,B=texture(uN,vec3(b,L)).rgb,C=texture(uN,vec3(c,L)).rgb;ro=A.b*w.x+B.b*w.y+C.b*w.z;me=MET[m];'+
'vec2 u=A.xy*2.-1.,v=B.xy*2.-1.,x=C.xy*2.-1.;N=normalize(n+(vec3(0.,u.y,u.x*sign(n.x))*w.x+vec3(v.x,0.,-v.y)*w.y+vec3(x.x*sign(n.z),x.y,0.)*w.z)*NS);}\n';
/* ── 지도 위 그리기 ── 비스듬히 내려다보는 직교 투영. 자리는 화면 px 로 받는다 */
var VS='#version 300 es\nprecision highp float;precision highp int;layout(location=0) in vec3 p;layout(location=1) in vec2 wm;layout(location=2) in vec4 nt;layout(location=3) in vec4 co;layout(location=4) in vec4 bw;'+
'layout(location=5) in vec4 i0;layout(location=6) in vec4 i1;layout(location=7) in vec4 i2;layout(location=8) in vec4 i3;uniform vec2 uR;uniform vec3 uL;uniform float uSh,uTilt;out vec3 vP,vN,vC,vX,vY,vZ;flat out int vM;out float vO,vA,vH;\n'+SKIN+
'void main(){vec4 b=vec4(floor(bw.x*255.+.5),floor(bw.y*255.+.5),bw.z,0.);vec3 q=p*4.095875;if(wm.x>.001)q=flutter(q,wm.x,uTime+i1.y*6.);mat4 M=bones(b,i1.z,i1.y);q=(M*vec4(q,1.)).xyz;float cy=cos(i1.x),sy=sin(i1.x);mat3 Y=mat3(cy,0.,sy, 0.,1.,0., -sy,0.,cy);vec3 w=Y*q;'+
'float ct=cos(uTilt),st=sin(uTilt),z=w.z,y=w.y;if(uSh>.5){w.xz-=uL.xz/uL.y*w.y;w.y=0.;}vec2 s=i0.xy+vec2(w.x,-(w.y*ct)+w.z*st)*i0.z;float d=i0.y/uR.y*1.5+(w.y*st+w.z*ct)*i0.z/uR.y*.55;gl_Position=vec4(s.x/uR.x*2.-1.,1.-s.y/uR.y*2.,uSh>.5?.995:clamp(.45-d*.38,-.98,.98),1.);'+
'vP=p*4.095875;vN=nt.xyz;mat3 K=Y*mat3(M);vX=K[0];vY=K[1];vZ=K[2];vM=int(wm.y*255.+.5);int t=int(co.a*0.+floor(nt.w*127.+.5));vec3 c=co.rgb*co.rgb*2.;vC=t==1?c*i2.rgb:t==2?c*i3.rgb:t==3?c*i2.rgb*i2.a:c;vO=co.a;vA=i0.w;vH=q.y;}';
var LIGHT='uniform vec3 uL;uniform float uSh,uTilt;\nvec3 ggx(vec3 N,vec3 V,vec3 L,vec3 f0,float a){vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),.05),a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);return (f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.))*D*G*nl;}\n'+
'vec3 lit(vec3 al,vec3 N,float ro,float me,float oc){vec3 E=vec3(0.,sin(uTilt),cos(uTilt)),f0=mix(vec3(.04),al,me);if(dot(N,E)<0.)N-=E*dot(N,E)*1.6;float a=max(ro*ro,.03);vec3 key=vec3(3.5,2.85,2.05),rim=vec3(1.5,1.05,.55),L2=normalize(vec3(.75,.38,-.62));'+
'vec3 c=al*(1.-me)*(key*max(dot(N,uL),0.)*mix(.55,1.,oc)+rim*max(dot(N,L2),0.)*oc)*.36;c+=(ggx(N,E,uL,f0,a)*key+ggx(N,E,L2,f0,a)*rim)*mix(.35,1.,oc);c+=(al*(1.-me)+f0*(1.-ro*.75))*mix(vec3(.15,.12,.09),vec3(.42,.47,.58),N.y*.5+.5)*oc;return c+vec3(1.,.72,.36)*pow(1.-max(dot(N,E),0.),3.)*.20*oc;}\n'+
'vec4 film(vec3 c,float a){c*=.92;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}\n';
var FS='#version 300 es\nprecision highp float;precision highp int;in vec3 vP,vN,vC,vX,vY,vZ;flat in int vM;in float vO,vA,vH;out vec4 o;\n'+PBR+LIGHT+
'void main(){if(uSh>.5){o=vec4(0.,0.,0.,.50*vA);return;}vec3 al,N;float ro,me;surf(vM,vP,normalize(vN),al,N,ro,me);al*=vC;N=normalize(mat3(vX,vY,vZ)*N);o=film(lit(al,N,ro,me,vO*vO*.75+vO*.25)*mix(.72,1.,smoothstep(.0,.55,vH)),vA);}';
/* 건물: 네 단계로 짓는다. 0~.25 기초 · .25~.65 벽이 켜켜이 오른다 · .65~.95 지붕과 꼭대기가 차례로 얹힌다 · 1 완공 */
var MV='#version 300 es\n#define ARCH\nprecision highp float;precision highp int;layout(location=0) in vec3 p;layout(location=1) in vec2 ms;layout(location=2) in vec3 nt;layout(location=3) in vec4 co;layout(location=4) in float tt;uniform vec2 uR;uniform vec4 uAt;uniform vec4 uBox;uniform float uP,uYaw;uniform vec3 uL;uniform float uSh,uTilt;out vec3 vP,vN,vC;flat out int vM;out float vO,vTop,vA,vE;flat out vec2 vS;\n'+
'void main(){vec3 q=p*1.0240234*uBox.x;vP=q;float st=floor(ms.y*255.+.5),t0=tt;vS=vec2(st,0.);vE=0.;vA=1.;vTop=1e6;'+
'if(st<1.5){float k=smoothstep(.0,.22,uP);q.xz*=mix(.55,1.,k);q.y*=k;vA=smoothstep(0.,.06,uP);}else if(st<2.5){vTop=mix(uBox.z-.5,uBox.w+.02,smoothstep(.22,.66,uP))+(uP>.66?1e5:0.);}else{float a=clamp((uP-.64-t0*.24)/.09,0.,1.);float e=1.-pow(1.-a,3.);q.y+=(1.-e)*uBox.x*.22;vA=smoothstep(0.,.5,a);vE=1.-a;if(a<=0.)vTop=-1e6;}'+
'float cy=cos(uYaw),sy=sin(uYaw);mat3 Y=mat3(cy,0.,sy, 0.,1.,0., -sy,0.,cy);vec3 w=Y*q;vN=Y*nt.xyz;if(uSh>.5){w.xz-=uL.xz/uL.y*max(w.y,0.);w.y=0.;}float ct=cos(uTilt),sn=sin(uTilt);vec2 s=uAt.xy+vec2(w.x,-(w.y*ct)+w.z*sn)*uAt.z;float d=uAt.y/uR.y*1.5+(w.y*sn+w.z*ct)*uAt.z/uR.y*.55;'+
'gl_Position=vec4(s.x/uR.x*2.-1.,1.-s.y/uR.y*2.,uSh>.5?.995:clamp(.45-d*.38,-.98,.98),1.);vM=int(ms.x*255.+.5);vC=co.rgb*co.rgb*2.;vO=co.a;}';
var MF='#version 300 es\n#define ARCH\nprecision highp float;precision highp int;in vec3 vP,vN,vC;flat in int vM;in float vO,vTop,vA,vE;flat in vec2 vS;uniform vec4 uAt,uBox;uniform float uP,uYaw,uHi;out vec4 o;\n'+PBR+LIGHT+
'void main(){if(vP.y>vTop||vA<.01||(uBox.y<-1.&&vP.y<-.35))discard;if(uSh>.5){o=vec4(0.,0.,0.,.42*uAt.w*vA);return;}vec3 al,N;float ro,me,cy=cos(uYaw),sy=sin(uYaw);'+
/* 결 법선은 메시 좌표에서 얻으므로 같은 각도로 돌린다 */
'mat3 Y=mat3(cy,0.,sy, 0.,1.,0., -sy,0.,cy);vec3 gN=normalize(vN),lN=normalize(transpose(Y)*gN);surf(vM,vP,lN,al,N,ro,me);al*=vC;N=normalize(Y*N);float oc=vO*vO*.8+vO*.2;vec3 c=lit(al,N,ro,me,oc);if(vTop<1e4)c+=vec3(1.,.62,.24)*exp(-max(vTop-vP.y,0.)/(uBox.x*.012))*.9;c+=vec3(1.,.70,.32)*vE*.45;c*=1.+.18*uHi;o=film(c,uAt.w*vA);}';
var TILT=.62, LIT=(function(){ var v=[-.52,.74,.42], l=Math.hypot(v[0],v[1],v[2]); return [v[0]/l,v[1]/l,v[2]/l]; })();
var COATS=[[.42,.21,.10,.30],[.62,.42,.22,.42],[.13,.085,.06,.8],[.60,.57,.52,.9],[.33,.145,.075,.5],[.72,.60,.42,1.15]];
function create(d,opt){
  opt=opt||{}; var cv=document.createElement('canvas'), gl; cv.width=cv.height=16; gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true,powerPreference:'low-power'}); if(!gl) return null;
  var R,Q,G={},B={},lost=false,TS=opt.lite?128:256,W=1,H=1,PX=1,cw=0,ch=0;
  function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw Error('mongol-gl: '+gl.getShaderInfoLog(o)); return o; }
  function prog(a,b){ var p=gl.createProgram(), u={}; gl.attachShader(p,sh(gl.VERTEX_SHADER,a)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,b)); gl.linkProgram(p); ['uR','uL','uSh','uTilt','uBone','uTime','uA','uN','uTex','uAt','uBox','uP','uYaw','uHi'].forEach(function(n){ u[n]=gl.getUniformLocation(p,n); }); return {p:p,u:u}; }
  function arr(img,unit){ var t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY,t); gl.pixelStorei(gl.UNPACK_ALIGNMENT,4); gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,TS,TS,16,0,gl.RGBA,gl.UNSIGNED_BYTE,tiles(img,TS)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameterf(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LOD,Math.log2(TS)-2); }
  function attr(L,st){ L.forEach(function(a,i){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,a[0],a[1],a[2],st,a[3]); }); }
  function rider(P){ Object.keys(P).forEach(function(n){ if(G[n]) return; var m=P[n], g=G[n]={n:m.m}, k; g.vao=gl.createVertexArray(); gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW); attr([[3,gl.SHORT,true,0],[2,gl.UNSIGNED_BYTE,true,6],[4,gl.BYTE,true,8],[4,gl.UNSIGNED_BYTE,true,12],[4,gl.UNSIGNED_BYTE,true,16]],20);
    g.ib=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,g.ib); for(k=0;k<4;k++){ gl.enableVertexAttribArray(5+k); gl.vertexAttribPointer(5+k,4,gl.FLOAT,false,64,k*16); gl.vertexAttribDivisor(5+k,1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW); }); gl.bindVertexArray(null); }
  function mon(id){ var m=d.mon[id], b=B[id]; if(b||!m) return b; b=B[id]={n:m.i.length,t:m.d.w?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,d:m.d}; b.vao=gl.createVertexArray(); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW); attr([[3,gl.SHORT,true,0],[2,gl.UNSIGNED_BYTE,true,6],[3,gl.BYTE,true,8],[4,gl.UNSIGNED_BYTE,true,12]],16); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4,1,gl.UNSIGNED_BYTE,true,16,11); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW); gl.bindVertexArray(null); return b; }
  function setup(){ G={}; B={}; R=prog(VS,FS); Q=prog(MV,MF); arr(d.A,0); arr(d.N,1); var t=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,NB*2,NF*CLIPS.length,0,gl.RGBA,gl.FLOAT,d.bones); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); rider(d.part); }
  setup(); cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); lost=true; }); cv.addEventListener('webglcontextrestored',function(){ setup(); lost=false; });
  function use(o,tilt){ gl.useProgram(o.p); var u=o.u; gl.uniform2f(u.uR,W,H); gl.uniform3f(u.uL,LIT[0],LIT[1],LIT[2]); gl.uniform1f(u.uTilt,tilt); gl.uniform1i(u.uA,0); gl.uniform1i(u.uN,1); return u; }
  function run(key,A){ var g=G[key], k=A.length/16; if(!g||!k) return; gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER,g.ib); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(A),gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0,k); }
  var self={ get lost(){ return lost||gl.isContextLost(); }, canvas:cv, info:function(id){ return d.mon[id]&&d.mon[id].d; },
    /* 한 화면 시작. 화면 px 크기와 배율 */
    begin:function(w,h,px){ W=w; H=h; PX=px; cw=Math.round(w*px); ch=Math.round(h*px); if(cv.width<cw||cv.height<ch){ cv.width=Math.max(cv.width,cw); cv.height=Math.max(cv.height,ch); } gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,cv.height-ch,cw,ch); gl.enable(gl.SCISSOR_TEST); gl.scissor(0,cv.height-ch,cw,ch); gl.clearColor(0,0,0,0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); },
    end:function(c,x,y){ c.drawImage(cv,0,0,cw,ch,x||0,y||0,W,H); },
    /* L = [{kind,x,y,s(px/m),yaw,u(걸음 0~1),clip,coat,col[3],a}]. pass 0 = 그림자, 1 = 몸 */
    riders:function(L,time,pass){ var K={}; L.forEach(function(q){ var c=COATS[(q.coat||0)%COATS.length], I=[q.x,q.y,q.s,q.a,q.yaw,q.u,q.clip||0,0,c[0]*1.35,c[1]*1.35,c[2]*1.35,c[3],q.col[0],q.col[1],q.col[2],1]; (q.kind==='foot'?['foot']:['horse',q.kind]).forEach(function(k){ k+=!opt.lite&&q.s*PX>=46&&G[k+0]?0:1; var b=K[k]||(K[k]=[]); for(var j=0;j<16;j++) b.push(I[j]); }); });
      var u=use(R,TILT); gl.uniform1f(u.uTime,time||0); gl.uniform1i(u.uBone,2); gl.uniform1f(u.uTex,1); gl.uniform1f(u.uSh,pass?0:1); Object.keys(K).forEach(function(k){ run(k,K[k]); }); gl.bindVertexArray(null); },
    /* o = {x,y,s(px/m),yaw,p,a,tilt,hi,tex} */
    mon:function(id,o,pass){ var b=mon(id); if(!b||o.p<=0) return; var u=use(Q,o.tilt||TILT); gl.bindVertexArray(b.vao); gl.uniform4f(u.uAt,o.x,o.y,o.s,o.a===undefined?1:o.a); gl.uniform4f(u.uBox,b.d.size,b.d.y0,b.d.lo2,b.d.hi2); gl.uniform1f(u.uP,o.p); gl.uniform1f(u.uYaw,o.yaw||0); gl.uniform1f(u.uHi,o.hi||0); gl.uniform1f(u.uTex,o.tex||.5); gl.uniform1f(u.uSh,pass?0:1); gl.drawElements(gl.TRIANGLES,b.n,b.t,0); gl.bindVertexArray(null); },
    more:function(P){ if(!lost){ Object.keys(P).forEach(function(k){ d.part[k]=P[k]; }); rider(P); } } }; return self; }
/* ── 지도의 유적 자리(assets/monuments)에 이 편의 모형을 끼운다 ── 자리·단계·해설·바다 판정은 monuments.js 가 그대로 맡고, 그리기만 바꾼다 */
var SHOW={'samarkand-afrasiab':['afrasiab',60,24.7,.62],'karakorum':['karakorum',52,12.2,.66],'baghdad-zumurrud':['zumurrud',14.5,29.5,.46],'dadu-white-stupa':['stupa',35.5,51,.42],'quanzhou-ship':['ship',18.4,25.2,.44]}, shared=null, wait=[], puff=null;
function common(){ return load().then(function(d){ if(!shared){ shared=create(d,{lite:!!(root.USHELL&&USHELL.eco)}); wait.splice(0).forEach(function(f){ f(); }); } return shared; }); }
function dust(){ if(puff) return puff; puff=document.createElement('canvas'); puff.width=puff.height=128; var c=puff.getContext('2d'), I=c.createImageData(128,128), D=I.data, N=[], k, x, y; for(k=0;k<4;k++){ N[k]=[]; for(x=0;x<400;x++) N[k].push(Math.random()); }
  function vn(k,x,y){ var i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); function h(a,b){ return N[k][((a%20)+20)%20*20+((b%20)+20)%20]; } return (h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g; }
  for(y=0;y<128;y++) for(x=0;x<128;x++){ var u=(x-64)/64, v=(y-64)/64, r=Math.hypot(u,v), n=0, a=.5; for(k=0;k<4;k++){ n+=a*vn(k,x/28*Math.pow(2,k),y/28*Math.pow(2,k)); a*=.5; } var q=clamp((1-r)*1.7,0,1), m=clamp((n*1.25+q*.75-.88)*2.4,0,1)*q, l=clamp(.80-.30*v-.18*u+(n-.45)*.9,0,1.2), i=(y*128+x)*4; D[i]=Math.min(255,222*l); D[i+1]=Math.min(255,186*l); D[i+2]=Math.min(255,140*l); D[i+3]=255*m*.9; } c.putImageData(I,0,0); return puff; }
function wrap(base){ return { get lost(){ return base.lost; },
  size:function(id,lod){ var q=SHOW[id]; if(!q) return base.size(id,lod); var sp=Math.sin(q[3]), cp=Math.cos(q[3]), w=q[1]*2.06, h=q[2]*cp*1.03+q[1]*sp*2.0, k=Math.min(1.16/w,1.16/h); return {w:w*k,h:h*k,tris:0,k:k}; },
  draw:function(id,lod,p,yaw,t,hi,c){ var q=SHOW[id]; if(!q) return base.draw(id,lod,p,yaw,t,hi,c); var W=c.canvas.width, H=c.canvas.height; if(!shared){ wait.push(function(){ if(c.canvas.width===W) self_(id,p,yaw,t,hi,c,q); }); if(wait.length>12) wait.shift(); return true; } return self_(id,p,yaw,t,hi,c,q); },
  drop:function(k){ base.drop(k); } }; }
function self_(id,p,yaw,t,hi,c,q){ if(shared.lost) return false; var W=c.canvas.width, H=c.canvas.height, s=W/(q[1]*2.06), sp=Math.sin(q[3]), y=H-q[1]*sp*1.0*s, x=W/2, i, g; yaw=(q[0]==='ship'?.45:q[0]==='karakorum'||q[0]==='afrasiab'?.50:.45)+(yaw+.55)*.8; if(q[0]==='ship') y=H-(q[1]*sp*.62)*s;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H); if(q[0]!=='ship'){ g=c.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,'rgba(6,5,8,.55)'); g.addColorStop(.62,'rgba(6,5,8,.34)'); g.addColorStop(1,'rgba(6,5,8,0)'); c.save(); c.translate(x,y); c.scale(q[1]*1.05*s*Math.min(1,p*6),q[1]*1.05*s*sp*Math.min(1,p*6)); c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore(); }
  else { c.save(); c.translate(x,y); c.scale(1,.34); g=c.createRadialGradient(0,0,0,0,0,q[1]*s); g.addColorStop(0,'rgba(170,214,236,.34)'); g.addColorStop(.6,'rgba(120,180,214,.16)'); g.addColorStop(1,'rgba(120,180,214,0)'); c.fillStyle=g; c.fillRect(-W,-W,W*2,W*2); c.restore(); y+=Math.sin(t*1.3)*.25*s; }
  shared.begin(W,H,1); var o={x:x,y:y,s:s,yaw:yaw,p:p,a:1,tilt:q[3],hi:hi,tex:clamp(3.2/s*.0+.42,.2,1)}; if(q[0]!=='ship') shared.mon(q[0],o,0); shared.mon(q[0],o,1); shared.end(c);
  if(p<.97&&p>.01){ var a=Math.min(1,p*8)*(1-ss(.80,.97,p)); for(i=0;i<9;i++){ var u=(t*.35+i*.137)%1, an=i*2.4, r=q[1]*s*(.35+.55*((i*.37)%1)), z=W*(.16+.22*u); c.globalAlpha=a*.55*Math.sin(u*Math.PI); c.drawImage(dust(),x+Math.cos(an)*r-z/2,y+Math.sin(an)*r*sp-u*H*.10-z*.6,z,z*.8); } c.globalAlpha=1; } return true; }
(function(){ var v; try{ Object.defineProperty(root,'USANNOTE_MONUMENT_GL',{configurable:true,enumerable:true,get:function(){ return v; },set:function(g){ v={version:g.version,shape:g.shape,create:function(o){ var b=g.create(o); common().catch(function(){}); return b&&wrap(b); }}; }}); }catch(e){} })();
root.USN_MGL={version:'1.0',base:BASE,load:load,close:close,monument:monument,textures:textures,common:common,create:create,pose:pose,bake:bake,tiles:tiles,dust:dust,SKIN:SKIN,PBR:PBR,TILT:TILT,COATS:COATS,NB:NB,NF:NF,CLIPS:CLIPS,ARC:ARC,REP:REP,MET:MET};
})(window);
