/* 문학 지도 엔진 v0.1 — 읽은 만큼 안개가 걷히는 3D 지도. three r170 만 쓴다(assets/vendor). 글과 단추는 app.js 가 맡는다

   LA.create(canvas, labelsEl, opt) → { load(book), scene(n, {instant}), night(on), bright(0.25~0.4), home(), lock(on), free(rect), … }

   · 단위: 지도 위 1 = 위도 1도. 평면(flat)과 지구본(globe)이 같은 카메라를 쓴다. 카메라 = 보는 자리(lon, lat) + 거리 + 기울기 + 방향
   · 안개: 512칸 가면(mask) 한 장. 장면마다 길을 따라 걷히는 차례(delay)를 셈해 두고 칸마다 옮겨 간다. 아직 열지 않은 장면의 길·핀·이름은 만들지도 않는다
   · 라벨 3종: real 실제 지리(땅에 꽂힌 핀, 이어진 선) · inferred 추정(땅 위의 끊긴 고리, 끊긴 선) · imagined 상상(땅에 닿지 않고 떠 있는 섬, 공중의 점선)
   · 밤의 서재: 카메라는 가속·속도·회전 상한 안에서만 움직인다(아래 NIGHT). 반짝임과 물결 빛은 끈다 */
(function(w){
'use strict';
var T=w.THREE, R=180/Math.PI, D2R=Math.PI/180;
var TIERS=['real','inferred','imagined'];
var INK={real:[1,.80,.42],inferred:[.97,.91,.80],imagined:[.72,.74,1]};
/* 책마다 다른 종이와 바다. 색은 0~1 sRGB */
var LOOK={
  odyssey:{deep:'#34163A',shoal:'#874769',low:'#C9B48E',high:'#F0E4C8',ink:'#2B1626',mist:'#A58FA2',mist2:'#6D5670',sky:'#1A0F22',H:.62,min:3.2,max:48,far:30,rPlace:2.0,rPath:1.25,lift:1.5,night:2.1,grat:5,line:1.1},
  'eighty-days':{deep:'#0B2B2E',shoal:'#2E7470',low:'#B9A266',high:'#E9DCAE',ink:'#0C1D1E',mist:'#93A69E',mist2:'#4E655F',sky:'#050E11',H:1.9,min:17,max:120,far:140,rPlace:9,rPath:6.5,lift:5,night:8.5,grat:15,line:.9},
  sanguo:{deep:'#1D333B',shoal:'#4F7B83',low:'#A9A596',high:'#E6E2D4',ink:'#15191B',mist:'#9CA3A2',mist2:'#596265',sky:'#0D1214',H:.20,min:.95,max:10,far:7,rPlace:.55,rPath:.36,lift:.34,night:.50,grat:1,line:1.3},
  'moby-dick':{deep:'#16232F',shoal:'#4C6A78',low:'#AFA48C',high:'#E6DFD0',ink:'#10161C',mist:'#909CA2',mist2:'#55646D',sky:'#090F15',H:1.9,min:17,max:120,far:140,rPlace:9,rPath:6.5,lift:5,night:8.5,grat:15,line:.9},
  'treasure-island':{deep:'#0B3A42',shoal:'#3E9A8C',low:'#C9AE76',high:'#F2E2B2',ink:'#2A1C10',mist:'#BFAE8A',mist2:'#756447',sky:'#17130B',H:.75,min:5,max:60,far:30,rPlace:2.4,rPath:1.8,lift:1.9,night:3.2,grat:5,line:1.1},
  'twenty-thousand-leagues':{deep:'#071A44',shoal:'#1F5F92',low:'#9AA88C',high:'#DCE3C8',ink:'#081026',mist:'#7E98B8',mist2:'#3A5274',sky:'#050B1C',H:1.9,min:17,max:120,far:140,rPlace:9,rPath:6.5,lift:5,night:8.5,grat:15,line:.9},
  'monte-cristo':{deep:'#1D2654',shoal:'#5868A2',low:'#CDA67E',high:'#F5E0C2',ink:'#221526',mist:'#B39BA0',mist2:'#6A566A',sky:'#140E1F',H:.22,min:1.1,max:20,far:12,rPlace:.62,rPath:.42,lift:.4,night:.85,grat:1,line:1.3}
};
var NIGHT={accel:1/26,cruise:.016,turn:.9*D2R,pitch:27*D2R,reveal:26};   /* 거리의 몇 배를 1초에 가는지 · 1초에 도는 각 · 기울기 · 안개가 걷히는 시간(초) */

function rgb(h){ return new T.Vector3(parseInt(h.substr(1,2),16)/255,parseInt(h.substr(3,2),16)/255,parseInt(h.substr(5,2),16)/255); }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function ease(x){ x=clamp(x,0,1); return x*x*(3-2*x); }
function wrap(a){ return ((a+540)%360+360)%360-180; }
function wrapR(a){ return Math.atan2(Math.sin(a),Math.cos(a)); }

/* 이어 붙는 구름 무늬 256×256 */
function cloud(){
  var N=256,a=new Float32Array(N*N),seed=7; function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  [[4,.5],[8,.27],[16,.14],[32,.07],[64,.035]].forEach(function(o){ var n=o[0],g=[]; for(var i=0;i<n*n;i++) g.push(rnd());
    for(var y=0;y<N;y++) for(var x=0;x<N;x++){ var u=x/N*n,v=y/N*n,i0=u|0,j0=v|0,fx=ease(u-i0),fy=ease(v-j0),i1=(i0+1)%n,j1=(j0+1)%n;
      a[y*N+x]+=o[1]*((g[j0*n+i0]*(1-fx)+g[j0*n+i1]*fx)*(1-fy)+(g[j1*n+i0]*(1-fx)+g[j1*n+i1]*fx)*fy); } });
  var lo=1e9,hi=-1e9; a.forEach(function(v){ lo=Math.min(lo,v); hi=Math.max(hi,v); }); var d=new Uint8Array(N*N); for(var k=0;k<d.length;k++) d[k]=(a[k]-lo)/(hi-lo)*255;
  var t=new T.DataTexture(d,N,N,T.RedFormat); t.wrapS=t.wrapT=T.RepeatWrapping; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t;
}

var COMMON='precision highp float;\nuniform sampler2D tMask,tCloud;uniform float uTime,uHaze,uNight;uniform vec2 uRep;\n'+
 'float cloudAt(vec2 uv,float s,vec2 v){vec2 q=uv*uRep;if(s>1.5)q=vec2(q.x-.5*q.y,q.x+.8*q.y);return texture2D(tCloud,q*s+v*uTime).r;}\n'+
 'float openAt(vec2 uv,out float n){n=cloudAt(uv,1.,vec2(.0011,.0006))*.62+cloudAt(uv,3.,vec2(-.0016,.0009))*.38;float m=texture2D(tMask,uv).r;return smoothstep(.40,.66,m+(n-.5)*.62*smoothstep(0.,.25,m)*(1.-smoothstep(.85,1.,m)));}\n';

function create(canvas,labels,opt){
  opt=opt||{};
  var gl=new T.WebGLRenderer({canvas:canvas,antialias:opt.dpr>1.2?false:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.keep});
  gl.outputColorSpace=T.LinearSRGBColorSpace; gl.setClearColor(0,0);
  var sc=new T.Scene(), cam=new T.PerspectiveCamera(38,1,.01,1000), tCloud=cloud();
  var U={uTime:{value:0},uHaze:{value:1},uNight:{value:0},uRep:{value:new T.Vector2(1,1)},tMask:{value:null},tCloud:{value:tCloud},tGeo:{value:null},uH:{value:1},uPx:{value:new T.Vector2(1,1)},uDash:{value:1}};
  var bk=null,lk=null,globe=false,kx=1,box=null,world=null,geo=null,mask=null,cur=null,now=0,prog=1,revealT=6,items=[],chars={};
  var W=1,H=1,free={x:0,y:0,w:1,h:1},night=false,still=!!opt.still,locked=false,zoom=1,raf=0,alive=true,last=0,slow=0,lev=opt.level==null?1:opt.level;
  var C={lon:0,lat:0,dist:10,pitch:1,head:0,ox:0,oy:0}, G={lon:0,lat:0,dist:10,pitch:1,head:0}, V={lon:0,lat:0,dist:0,pitch:0,head:0}, pan={lon:0,lat:0,head:0,pitch:0};
  var api={}, v1=new T.Vector3(), v2=new T.Vector3();

  /* ── 좌표 ── */
  function up(lon,lat,o){ if(!globe) return o.set(0,1,0); var a=lon*D2R,b=lat*D2R; return o.set(Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)); }
  function at(lon,lat,h,o){ if(globe) return up(lon,lat,o).multiplyScalar(R+h); return o.set((lon-box.cx)*kx,h,-(lat-box.cy)); }
  function east(lon,o){ return globe?o.set(Math.cos(lon*D2R),0,-Math.sin(lon*D2R)):o.set(1,0,0); }
  function uv(lon,lat){ if(globe) lon=wrap(lon); return [(lon-box.x0)/(box.x1-box.x0),(lat-box.y0)/(box.y1-box.y0)]; }
  function height(lon,lat){ if(!geo) return 0; var q=uv(lon,lat),x=clamp(q[0]*geo.w|0,0,geo.w-1),y=clamp((1-q[1])*geo.h|0,0,geo.h-1); return geo.d[(y*geo.w+x)*4]/255*lk.H; }
  function deg(a,b){ var dx=globe?wrap(b[0]-a[0]):b[0]-a[0]; return Math.hypot(dx*Math.cos((a[1]+b[1])/2*D2R),b[1]-a[1]); }

  /* ── 땅과 안개 ── */
  function grid(nx,ny){
    var g=new T.BufferGeometry(),p=new Float32Array((nx+1)*(ny+1)*3),n=new Float32Array(p.length),t=new Float32Array((nx+1)*(ny+1)*2),ix=[],k=0;
    for(var j=0;j<=ny;j++) for(var i=0;i<=nx;i++,k++){ var lon=box.x0+(box.x1-box.x0)*i/nx,lat=box.y0+(box.y1-box.y0)*j/ny; at(lon,lat,0,v1).toArray(p,k*3); up(lon,lat,v1).toArray(n,k*3); t[k*2]=i/nx; t[k*2+1]=j/ny;
      if(i<nx&&j<ny){ var a=k,b=k+1,c=k+nx+1,e=c+1; ix.push(a,b,e,a,e,c); } }
    g.setAttribute('position',new T.BufferAttribute(p,3)); g.setAttribute('normal',new T.BufferAttribute(n,3)); g.setAttribute('uv',new T.BufferAttribute(t,2)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius*=1.3; return g;
  }
  function uni(x){ var o={},k; for(k in U) o[k]=U[k]; for(k in x) o[k]={value:x[k]}; return o; }
  function terrain(){
    var q=lev?1:.6, nx=Math.round((globe?512:480)*q), ny=Math.round(globe?nx/2:nx*(box.y1-box.y0)/(box.x1-box.x0));
    var m=new T.ShaderMaterial({transparent:true,uniforms:uni({cDeep:rgb(lk.deep),cShoal:rgb(lk.shoal),cLow:rgb(lk.low),cHigh:rgb(lk.high),cInk:rgb(lk.ink),cMist:rgb(lk.mist),cMist2:rgb(lk.mist2),uTex:new T.Vector2(geo.tw,geo.th),uGrat:lk.grat,uBox:new T.Vector4(box.x0,box.y0,box.x1-box.x0,box.y1-box.y0),uGlobe:globe?1:0,uLine:lk.line}),
      vertexShader:COMMON+'uniform sampler2D tGeo;uniform float uH;varying vec2 vUv;varying vec3 vP,vN;void main(){vUv=uv;float o=smoothstep(.3,.8,texture2D(tMask,uv).r);vec3 p=position+normal*texture2D(tGeo,uv).r*uH*o;vec4 m=modelViewMatrix*vec4(p,1.);vP=m.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader:COMMON+'uniform sampler2D tGeo;uniform vec3 cDeep,cShoal,cLow,cHigh,cInk,cMist,cMist2;uniform vec2 uTex;uniform vec4 uBox;uniform float uGrat,uGlobe,uLine;varying vec2 vUv;varying vec3 vP,vN;\n'+
      'float ln(float x,float w){float f=fwidth(x);return 1.-smoothstep(w*f,(w+1.)*f,abs(fract(x-.5)-.5));}\n'+
      'void main(){vec3 g=texture2D(tGeo,vUv).rgb;float sd=(g.g*255.-128.)/6.;float aa=max(fwidth(sd)*.75,.12);float land=smoothstep(-aa,aa,sd);float n;float o=openAt(vUv,n);\n'+
      'float fine=cloudAt(vUv,23.,vec2(0.))*.6+cloudAt(vUv,61.,vec2(0.))*.4;float sh=(g.b*255.-128.)/127.;sh*=.62+(fine-.5)*.9;float px=fwidth(vUv.x*uTex.x);float hz=ln((vUv.x*uTex.x*.55+vUv.y*uTex.y*.95+fine*3.)*.75,.25)*clamp(-sh*3.,0.,1.)*(1.-smoothstep(.25,.9,px));\n'+
      /* 땅: 높이에 따라 종이색에서 밝은 색으로, 음영은 잉크로. 물가 안쪽에 가는 먹선 */
      'vec3 L=mix(cLow,cHigh,smoothstep(.10,.62,g.r));L*=.93+.14*fine;vec3 K=mix(cLow*.50,cInk,.30);L=mix(L,K,clamp(-sh*1.15,0.,.62));L=mix(L,K,hz*.5);L=mix(L,vec3(1.,.985,.94),clamp(sh*.6,0.,.30));\n'+
      'float ct=g.r*14.;L=mix(L,cInk,ln(ct,.15)*.13*step(.9,ct)*(1.-smoothstep(.35,.9,fwidth(ct))));L=mix(L,cInk,(1.-smoothstep(0.,2.4,sd))*.42);\n'+
      /* 바다: 물가를 따라 번지는 옛 해도의 물결선 */
      'float d=-sd;vec3 S=mix(cShoal,cDeep,smoothstep(0.,15.,d));float w=pow(max(d,0.),.72)*uLine;float fw=fwidth(w);S=mix(S,cShoal*1.5,ln(w,.2)*.5*(1.-smoothstep(5.,17.,d))*(1.-smoothstep(.35,.8,fw)));\n'+
      'float sw=cloudAt(vUv,11.,vec2(.004,.0025))*.5+cloudAt(vUv,17.,vec2(-.005,.003))*.5;S*=.90+.22*sw;S+=(1.-uNight)*.10*cShoal*smoothstep(.60,.78,sw);\n'+
      'vec3 c=mix(S,L,land);\n'+
      'vec2 ll=(uBox.xy+vUv*uBox.zw)/uGrat;float gr=max(ln(ll.x,.1),ln(ll.y,.1));gr*=(1.-smoothstep(.02,.06,max(fwidth(ll.x),fwidth(ll.y))));c=mix(c,mix(cInk,cHigh,1.-land),gr*.16);\n'+
      /* 안개: 걷힌 가장자리는 젖은 종이처럼 짙다 */
      'vec3 M=mix(cMist2,cMist,smoothstep(.05,1.,n))*(.92+.10*cloudAt(vUv,5.,vec2(.002,-.001)));float rim=o*(1.-o)*4.;c=mix(M,c,o);c=mix(c,cInk,rim*.34);\n'+
      'float dist=length(vP);float a=1.;if(uGlobe<.5){vec2 e=min(vUv,1.-vUv)*vec2(1.,uBox.w/uBox.z);a=smoothstep(0.,.045,min(e.x,e.y));a*=1.-smoothstep(uHaze*.55,uHaze,dist);}else{float f=dot(normalize(vN),normalize(-vP));c=mix(c,cMist*.9,pow(1.-clamp(f,0.,1.),3.)*.75);}\n'+
      'c*=mix(vec3(1.),vec3(1.14,.97,.86),uNight);gl_FragColor=vec4(c*a,a);}'});
    m.blending=T.CustomBlending; m.blendSrc=T.OneFactor; m.blendDst=T.OneMinusSrcAlphaFactor;
    world.add(new T.Mesh(grid(nx,ny),m));
    /* 떠 있는 안개 두 겹. 열린 곳 위에는 옅은 구름만 남는다 */
    var cg=grid(Math.round(nx/4),Math.round(ny/4));
    (lev?[.35,.8]:[.5]).forEach(function(h,i){
      var f=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uni({cMist:rgb(lk.mist),cMist2:rgb(lk.mist2),uUp:h*lk.H*1.5,uK:i,uGlobe:globe?1:0}),
        vertexShader:COMMON+'uniform float uUp;varying vec2 vUv;varying vec3 vP,vN;void main(){vUv=uv;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position+normal*uUp,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}',
        fragmentShader:COMMON+'uniform vec3 cMist,cMist2;uniform float uK,uGlobe;varying vec2 vUv;varying vec3 vP,vN;void main(){float n;float o=openAt(vUv,n);float q=cloudAt(vUv+uK*.37,2.+uK,vec2(.0021-uK*.004,.0012));float a=(1.-o)*smoothstep(.30,.80,q)*.62+o*smoothstep(.66,.95,q)*.09;if(uGlobe<.5){vec2 e=min(vUv,1.-vUv);a*=smoothstep(0.,.05,min(e.x,e.y))*(1.-smoothstep(uHaze*.5,uHaze*.9,length(vP)));}else a*=smoothstep(.12,.5,dot(normalize(vN),normalize(-vP)))*.8;vec3 c=mix(cMist2,cMist*1.12,smoothstep(.3,.9,q));gl_FragColor=vec4(c*a,a);}'});
      f.blending=T.CustomBlending; f.blendSrc=T.OneFactor; f.blendDst=T.OneMinusSrcAlphaFactor; var e=new T.Mesh(cg,f); e.renderOrder=6+i; world.add(e);
    });
    if(globe){ var r=new T.Mesh(new T.SphereGeometry(R*1.045,96,48),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,uniforms:uni({c:rgb(lk.mist)}),vertexShader:'varying vec3 n,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader:'precision highp float;uniform vec3 c;varying vec3 n,p;void main(){float f=clamp(dot(normalize(n),normalize(p)),0.,1.);float a=pow(f,2.2)*.9*smoothstep(0.,.32,f);a*=.5;gl_FragColor=vec4(c*a,a);}'}));
      r.material.blending=T.CustomBlending; r.material.blendSrc=T.OneFactor; r.material.blendDst=T.OneMinusSrcAlphaFactor; r.renderOrder=-1; world.add(r); }
  }

  /* ── 안개 가면 ── */
  function initMask(){
    var w0=512,h0=Math.max(64,Math.round(w0*(box.y1-box.y0)/(box.x1-box.x0))); mask={w:w0,h:h0,v:new Float32Array(w0*h0),base:new Uint8Array(w0*h0),d:new Uint8Array(w0*h0),sc:[],busy:true};
    var t=new T.DataTexture(mask.d,w0,h0,T.RedFormat); t.unpackAlignment=1; t.minFilter=t.magFilter=T.LinearFilter; if(globe) t.wrapS=T.RepeatWrapping; t.needsUpdate=true; mask.t=t; U.tMask.value=t;
  }
  /* 한 장면이 걷는 자리: full 얼마나, del 언제(0~1, 길을 따라 늦어진다) */
  function opening(k){
    if(mask.sc[k]) return mask.sc[k]; var s=bk.scenes[k],full=new Uint8Array(mask.w*mask.h),del=new Uint8Array(mask.w*mask.h).fill(255),L=line(s);
    function stamp(lon,lat,r,q){
      var cx=Math.cos(lat*D2R),c=uv(lon,lat),rx=r/Math.max(cx,Math.abs(lat)>86?.01:.15)/(box.x1-box.x0)*mask.w,ry=r/(box.y1-box.y0)*mask.h,X=c[0]*mask.w,Y=c[1]*mask.h;
      for(var y=Math.max(0,Math.floor(Y-ry));y<=Math.min(mask.h-1,Y+ry);y++) for(var x=Math.floor(X-rx);x<=X+rx;x++){
        var xx=x; if(globe) xx=(x%mask.w+mask.w)%mask.w; else if(x<0||x>=mask.w) continue;
        var e=Math.hypot((x+.5-X)/rx,(y+.5-Y)/ry); if(e>=1) continue; var f=255*(1-ease((e-.45)/.55)),i=y*mask.w+xx; if(f>full[i]) full[i]=f; var t=clamp(q+e*.06,0,1)*255; if(t<del[i]) del[i]=t; } }
    L.pts.forEach(function(p,i){ stamp(p[0],p[1],lk.rPath,L.s[i]); }); [s.place].concat(s.also).forEach(function(id){ var p=bk.places[id]; stamp(p.lon,p.lat,lk.rPlace,when(s,id)); });
    return mask.sc[k]={full:full,del:del};
  }
  /* 장면의 모든 길을 한 줄로 잇고 0~1 로 잰다 */
  function line(s){
    if(s._l) return s._l; var pts=[],d=[0],cut=[]; s.path.forEach(function(g){ var q=dense(g.pts); cut.push([pts.length,pts.length+q.length]); q.forEach(function(p){ pts.push(p); }); });
    for(var i=1;i<pts.length;i++) d.push(d[i-1]+deg(pts[i-1],pts[i])); var n=d[d.length-1]||1; return s._l={pts:pts,s:d.map(function(x){ return x/n*(pts.length?1:0); }),len:pts.length?n:0,cut:cut};
  }
  /* 모서리를 두 번 깎고(check_data.py 가 같은 셈으로 땅·바다를 본다) 고르게 잘게 나눈다 */
  function dense(p){
    for(var r=0;r<2;r++){ var q=[p[0]]; for(var i=0;i<p.length-1;i++){ var a=p[i],b=p[i+1]; if(i) q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25]); if(i<p.length-2) q.push([a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]); } q.push(p[p.length-1]); p=q; }
    var st=lk.rPath*.16,o=[p[0]]; for(i=0;i<p.length-1;i++){ var n=Math.max(1,Math.ceil(deg(p[i],p[i+1])/st)); for(var k=1;k<=n;k++) o.push([p[i][0]+(p[i+1][0]-p[i][0])*k/n,p[i][1]+(p[i+1][1]-p[i][1])*k/n]); } return o;
  }
  function when(s,id){ var L=line(s),p=bk.places[id]; if(!L.pts.length) return 0; var m=1e9,k=0; L.pts.forEach(function(q,i){ var e=deg(q,[p.lon,p.lat]); if(e<m-1e-6){ m=e; k=i; } }); return L.s[k]*.92; }
  function stepMask(dt){
    if(!mask) return; if(prog<1){ prog=Math.min(1,prog+dt/revealT); mask.busy=true; } if(!mask.busy) return;
    var o=opening(now),q=prog*1.16,rate=255*dt/(night?9:.9),moved=false,v=mask.v,b=mask.base; if(still) rate=1e9;
    for(var i=0;i<v.length;i++){ var t=b[i]; if(o.full[i]>t){ var e=clamp((q-o.del[i]/255)/.16,0,1),z=o.full[i]*e; if(z>t) t=z; } var g=t-v[i]; if(g){ v[i]+=g>rate?rate:g<-rate?-rate:g; mask.d[i]=v[i]; moved=true; } }
    if(moved) mask.t.needsUpdate=true; else if(prog>=1) mask.busy=false;
  }

  /* ── 길 ── */
  function ribbon(pts,ss,tier,lift){
    var n=pts.length,P=new Float32Array(n*6),N=new Float32Array(n*6),Q=new Float32Array(n*6),A=new Float32Array(n*8),ix=[],d=0;
    for(var i=0;i<n;i++){ if(i) d+=deg(pts[i-1],pts[i]); var a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],u=uv(pts[i][0],pts[i][1]),l=lift?Math.sin(Math.PI*i/(n-1))*lift*.7+lift*(lift&&i===0?0:.0):0; at(pts[i][0],pts[i][1],0,v1); at(b[0],b[1],0,v2); var q=at(a[0],a[1],0,new T.Vector3()); v2.sub(q).normalize(); var g=up(pts[i][0],pts[i][1],q);
      for(var k=0;k<2;k++){ var j=i*2+k; v1.toArray(P,j*3); g.toArray(N,j*3); v2.toArray(Q,j*3); A[j*4]=k?1:-1; A[j*4+1]=ss[i]; A[j*4+2]=d; A[j*4+3]=l; }
      if(i<n-1) ix.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2); }
    var g2=new T.BufferGeometry(),uvA=new Float32Array(n*4); for(i=0;i<n;i++){ u=uv(pts[i][0],pts[i][1]); uvA[i*4]=uvA[i*4+2]=u[0]; uvA[i*4+1]=uvA[i*4+3]=u[1]; }
    g2.setAttribute('position',new T.BufferAttribute(P,3)); g2.setAttribute('normal',new T.BufferAttribute(N,3)); g2.setAttribute('tan',new T.BufferAttribute(Q,3)); g2.setAttribute('a',new T.BufferAttribute(A,4)); g2.setAttribute('uv',new T.BufferAttribute(uvA,2)); g2.setIndex(ix); g2.computeBoundingSphere(); g2.boundingSphere.radius*=1.2;
    var k3=TIERS.indexOf(tier),m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:uni({uDraw:0,uAge:1,uTier:k3,c:new T.Vector3().fromArray(INK[tier]),cInk:rgb(lk.ink),uW:k3===0?2.6:k3===1?2.6:3.4}),
      vertexShader:COMMON+'uniform sampler2D tGeo;uniform float uH,uW;uniform vec2 uPx;attribute vec3 tan;attribute vec4 a;varying vec4 vA;varying float vO;void main(){vA=a;vO=texture2D(tMask,uv).r;float h=texture2D(tGeo,uv).r*uH*smoothstep(.3,.8,vO)+uH*.035+a.w;vec3 p=position+normal*h;vec4 c=projectionMatrix*modelViewMatrix*vec4(p,1.);vec4 e=projectionMatrix*modelViewMatrix*vec4(p+tan*.01*uH,1.);vec2 t=(e.xy/e.w-c.xy/c.w)*uPx;t=length(t)>1e-7?normalize(t):vec2(1.,0.);c.xy+=vec2(-t.y,t.x)*a.x*(uW+1.6)/uPx*c.w;c.z-=.0004*c.w;gl_Position=c;}',
      fragmentShader:'precision highp float;uniform vec3 c,cInk;uniform float uDraw,uAge,uTier,uW,uDash,uNight;varying vec4 vA;varying float vO;void main(){if(vA.y>uDraw)discard;float x=abs(vA.x)*(uW+1.6);float q=vA.z/uDash;float on=1.;float w=uW;if(uTier>.5&&uTier<1.5){float f=abs(fract(q)-.5)*2.;on=1.-smoothstep(.50,.62,f);}if(uTier>1.5){float f=(fract(q*1.7)-.5);on=1.-smoothstep(.10,.22,abs(f));}float core=(1.-smoothstep(w-1.2,w,x))*on;float halo=(1.-smoothstep(w-.4,w+1.6,x))*.55*on;float end=1.-smoothstep(uDraw-.012,uDraw,vA.y)*step(uDraw,.999);float al=max(core,halo)*uAge*end;vec3 k=mix(cInk,c,core);gl_FragColor=vec4(k*al,al);}'});
    m.blending=T.CustomBlending; m.blendSrc=T.OneFactor; m.blendDst=T.OneMinusSrcAlphaFactor; var e=new T.Mesh(g2,m); e.renderOrder=4; return e;
  }

  /* ── 핀 ── */
  function solid(col,a){ var m=new T.ShaderMaterial({transparent:a<1,depthWrite:a>=1,uniforms:{c:{value:new T.Vector3().fromArray(col)},a:{value:a},k:{value:1}},vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform vec3 c;uniform float a,k;varying vec3 n;void main(){float l=.52+.48*clamp(dot(normalize(n),normalize(vec3(-.45,.75,.5))),0.,1.);float q=a*k;gl_FragColor=vec4(c*l*q,q);}'});
    m.blending=T.CustomBlending; m.blendSrc=T.OneFactor; m.blendDst=T.OneMinusSrcAlphaFactor; return m; }
  function pin(p){
    var g=new T.Group(),m,c=INK[p.tier];
    if(p.tier==='real'){ m=new T.Mesh(new T.CylinderGeometry(.07,.03,1.5,10),solid([.96,.90,.78],1)); m.position.y=.75; g.add(m); m=new T.Mesh(new T.SphereGeometry(.30,20,14),solid(c,1)); m.position.y=1.6; g.add(m); g.top=2.0; }
    else if(p.tier==='inferred'){ for(var i=0;i<10;i++){ m=new T.Mesh(new T.RingGeometry(.80,.98,10,1,i*Math.PI/5,Math.PI/5*.58),solid(c,.95)); m.material.side=T.DoubleSide; m.rotation.x=-Math.PI/2; m.position.y=.06; g.add(m); } m=new T.Mesh(new T.RingGeometry(.14,.26,20),solid(c,.95)); m.material.side=T.DoubleSide; m.rotation.x=-Math.PI/2; m.position.y=.07; g.add(m); g.top=.9; }
    else{ var h=new T.Group(); m=new T.Mesh(new T.IcosahedronGeometry(.62,1),solid([.80,.80,.95],1)); m.scale.y=.34; h.add(m); m=new T.Mesh(new T.CylinderGeometry(.55,.02,.85,9),solid([.52,.50,.72],1)); m.position.y=-.48; h.add(m); m=new T.Mesh(new T.CylinderGeometry(.09,.13,.5,6),solid(c,1)); m.position.y=.36; h.add(m);
      for(i=0;i<3;i++){ m=new T.Mesh(new T.RingGeometry(.95+i*.22,.98+i*.22,40),solid(c,.5-i*.13)); m.material.side=T.DoubleSide; m.rotation.x=-Math.PI/2; m.position.y=-.5-i*.16; h.add(m); } h.position.y=1.5; g.add(h); g.hov=h; g.top=2.5; }
    g.traverse(function(e){ if(e.isMesh) e.renderOrder=5; }); return g;
  }
  /* 길 머리의 등불. 배나 병사를 그리지 않으므로 육지의 배, 바다의 병사가 생기지 않는다 */
  var lamp=(function(){ var g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(3),3)); var m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{s:{value:40},k:{value:0}},vertexShader:'uniform float s;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s;}',fragmentShader:'precision highp float;uniform float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*.55+(1.-smoothstep(.14,.2,d));a*=k*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(vec3(1.,.86,.55)*a,a*.75);}'}); m.blending=T.CustomBlending; m.blendSrc=T.OneFactor; m.blendDst=T.OneMinusSrcAlphaFactor; var e=new T.Points(g,m); e.frustumCulled=false; e.renderOrder=8; return e; })(); sc.add(lamp);

  /* ── 책 열기 · 장면 열기 ── */
  function image(url){ return new Promise(function(ok,no){ var i=new Image(); i.crossOrigin='anonymous';   /* 미리보기 서비스가 그림을 다른 주소로 넘겨도 높이를 읽을 수 있게 */ i.onload=function(){ ok(i); }; i.onerror=function(){ no(new Error(url)); }; i.src=url; }); }
  function drop(o){ o.traverse(function(e){ if(e.geometry) e.geometry.dispose(); if(e.material) e.material.dispose(); }); if(o.parent) o.parent.remove(o); }
  /* 상상의 섬은 안쪽 자리가 너무 촘촘해 한 점으로 보인다. 자료의 좌표는 그대로 두고 화면에서만 가운데(inset)에서 벌려 놓는다 */
  function spread(b){ var q=b.inset; if(!q||q.done) return; q.done=true; for(var k in b.places){ var p=b.places[k]; if(p.tier==='imagined'){ p.lon=q.lon+(p.lon-q.lon)*q.scale; p.lat=q.lat+(p.lat-q.lat)*q.scale; } } }
  api.load=function(book,base){
    return image(base+book.geo+'?v='+book.version).then(function(im){
      if(world) drop(world); items.forEach(function(x){ if(x.el) x.el.remove(); }); items=[]; if(U.tGeo.value) U.tGeo.value.dispose(); if(mask) mask.t.dispose();
      bk=book; spread(book); lk=LOOK[book.id]; globe=book.projection==='globe'; var b=book.box; box={x0:b[0],y0:b[1],x1:b[2],y1:b[3],cx:(b[0]+b[2])/2,cy:(b[1]+b[3])/2}; kx=Math.cos(box.cy*D2R); world=new T.Group(); sc.add(world);
      var t=new T.Texture(im); t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy()); t.generateMipmaps=true; if(globe) t.wrapS=T.RepeatWrapping; t.needsUpdate=true; U.tGeo.value=t; U.uH.value=lk.H;
      var gw=1024,gh=Math.round(gw*im.height/im.width),cv=document.createElement('canvas'); cv.width=gw; cv.height=gh; var g=cv.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,gw,gh); geo={w:gw,h:gh,d:g.getImageData(0,0,gw,gh).data,tw:im.width,th:im.height};
      U.uRep.value.set(globe?4:2.3,globe?2:2.3*(b[3]-b[1])/(b[2]-b[0])); book.scenes.forEach(function(s){ s._l=null; }); initMask(); terrain(); now=-1; pan={lon:0,lat:0,head:0,pitch:0}; api.sky=[lk.sky,lk.mist2]; return book; });
  };
  function first(id){ for(var i=0;i<bk.scenes.length;i++) if(bk.scenes[i].place===id||bk.scenes[i].also.indexOf(id)>=0) return i; }
  /* 장면 k(0부터)까지 연다. 뒤로 가면 뒤의 길과 핀을 지운다 */
  api.scene=function(k,o){
    o=o||{}; var fwd=k>now,jump=o.instant||still; if(k===now) return; var was=now; now=k;
    mask.base.fill(0); for(var i=0;i<k;i++){ var q=opening(i).full; for(var j=0;j<q.length;j++) if(q[j]>mask.base[j]) mask.base[j]=q[j]; }
    prog=fwd&&!jump&&k===was+1||fwd&&!jump&&was<0?0:1; revealT=night?NIGHT.reveal:bk.scenes[k].path.length?5.2:3; mask.busy=true; if(jump) for(j=0;j<mask.v.length;j++) mask.v[j]=mask.d[j]=Math.max(mask.base[j],opening(k).full[j]), mask.t.needsUpdate=true;
    items=items.filter(function(x){ if(x.k<=k) return true; drop(x.o); if(x.el) x.el.remove(); return false; });
    for(i=0;i<=k;i++) (function(s,i){
      if(!items.some(function(x){ return x.k===i; })){
        var L=line(s); s.path.forEach(function(g,n){ var c=L.cut[n],e=ribbon(L.pts.slice(c[0],c[1]),L.s.slice(c[0],c[1]),g.tier,g.tier==='imagined'?lk.lift:0); world.add(e); items.push({k:i,o:e,route:true}); });
        [s.place].concat(s.also).forEach(function(id){ if(first(id)!==i) return; var p=bk.places[id],g=pin(p); g.visible=false; world.add(g); var el=document.createElement('button'); el.type='button'; el.className='la-l t-'+p.tier; el.dataset.place=id; labels.appendChild(el); items.push({k:i,o:g,p:p,id:id,el:el,t:when(s,id),h:height(p.lon,p.lat)}); });
      } })(bk.scenes[i],i);
    var s=bk.scenes[k]; items.forEach(function(x){ x.here=x.id&&(x.id===s.place||s.also.indexOf(x.id)>=0); });
    pan={lon:0,lat:0,head:pan.head*0,pitch:0}; if(!locked) frame(); if(jump||was<0) snap(); nightSeek(k); if(api.onopen) api.onopen(k);
  };
  function snap(){ for(var q in G){ C[q]=G[q]; V[q]=0; } }

  /* ── 카메라 ── */
  function frame(){
    var s=bk.scenes[now],L=line(s),p=bk.places[s.place],P=L.pts.concat([[p.lon,p.lat]]),l0=p.lon,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; if(s.near) P=P.filter(function(q){ return deg(q,[p.lon,p.lat])<=s.near; });   /* 아주 긴 길은 도착한 곳 둘레만 잡는다 */
    s.also.forEach(function(id){ P.push([bk.places[id].lon,bk.places[id].lat]); });
    P.forEach(function(q){ var x=globe?l0+wrap(q[0]-l0):q[0]; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); });
    /* 지구본에서 아주 긴 길은 도착한 쪽으로 당겨 본다 */
    if(globe&&x1-x0>95){ if(l0>(x0+x1)/2) x0=x1-95; else x1=x0+95; }
    var la=(y0+y1)/2,pt=globe?64*D2R:54*D2R,w=(x1-x0)*Math.cos(la*D2R)+lk.rPlace*1.5,h=(y1-y0)*Math.sin(pt)+lk.rPlace*1.5,tv=Math.tan(cam.fov/2*D2R),fw=free.w/W*cam.aspect,fh=free.h/H;
    G.lon=(x0+x1)/2; G.lat=la; G.pitch=pt; G.head=0; G.dist=clamp(Math.max(w/(2*tv*fw),h/(2*tv*fh))*1.06,lk.min,globe?170:lk.max)*zoom; near();
  }
  function near(){ if(globe) C.lon=G.lon+wrap(C.lon-G.lon); }
  function spring(k,t,dt,w0){ var x=C[k]-t,a=-w0*w0*x-2*w0*V[k]; V[k]+=a*dt; C[k]+=V[k]*dt; }

  /* ── 밤의 서재: 앞서 가는 점(lure)을 아주 천천히 뒤따른다 ── */
  var N={k:0,s:0,dir:1,v:0,turn:0,hold:0};
  function nightSeek(k){ N.k=k; N.s=0; N.hold=0; }
  function tourPt(k,s){ var L=line(bk.scenes[k]),p=bk.places[bk.scenes[k].place]; if(!L.pts.length||s>=1) return [p.lon,p.lat]; var i=0; while(i<L.s.length-1&&L.s[i+1]<s) i++; var a=L.pts[i],b=L.pts[Math.min(i+1,L.pts.length-1)],f=(s-L.s[i])/Math.max(1e-6,L.s[Math.min(i+1,L.s.length-1)]-L.s[i]); return [a[0]+(b[0]-a[0])*clamp(f,0,1),a[1]+(b[1]-a[1])*clamp(f,0,1)]; }
  function nightStep(dt){
    var q=tourPt(N.k,N.s),dx=globe?wrap(q[0]-C.lon):q[0]-C.lon,cx=Math.cos(C.lat*D2R),ex=dx*cx,ny=q[1]-C.lat,d=Math.hypot(ex,ny),base=lk.night;
    var want=d>base*.25?Math.atan2(ex,ny):C.head+.5, dh=wrapR(want-C.head), maxT=NIGHT.turn; var tt=clamp(dh*.25,-maxT,maxT); N.turn+=clamp(tt-N.turn,-maxT*.35*dt,maxT*.35*dt); C.head+=N.turn*dt;
    /* 멀면 조금 빨라지되 화면 속의 빠르기는 그대로이게 거리도 함께 물러난다 */
    var far=clamp(d/(base*6),0,1.6),goal=base*(1+far*1.5); V.dist+=((goal-C.dist)*.0030-V.dist*.12)*dt; C.dist+=V.dist*dt; V.pitch+=((NIGHT.pitch+far*.16-C.pitch)*.0030-V.pitch*.12)*dt; C.pitch+=V.pitch*dt;
    var cru=NIGHT.cruise*C.dist*clamp(d/(base*.8),0,1)*(.25+.75*Math.max(0,Math.cos(dh))); N.v+=Math.min((cru-N.v)*Math.min(1,dt/2.5),NIGHT.accel*NIGHT.cruise*C.dist*dt); N.v=Math.min(N.v,NIGHT.cruise*1.15*C.dist);
    if(d>1e-5){ var m=Math.min(N.v*dt,d); C.lon+=ex/d*m/Math.max(cx,.2); C.lat+=ny/d*m; }
    /* 점은 카메라보다 조금만 앞선다. 길을 다 가면 잠시 머물고 다음 장면으로 */
    var L=line(bk.scenes[N.k]).len||base; if(d<base*.7&&N.s<1) N.s=Math.min(1,N.s+NIGHT.cruise*C.dist*1.25*dt/L);
    if(N.s>=1&&d<base*.45){ N.hold+=dt; if(api.onnight) api.onnight(N); }
  }
  api.nightGo=function(k){ nightSeek(k); };
  api.nightAt=function(){ return N; };

  api.night=function(on){ if(night===on) return; night=on; if(on){ N.v=0; N.turn=0; for(var q in V) V[q]=0; nightSeek(now); if(still) snap(); } else { pan={lon:0,lat:0,head:0,pitch:0}; C.head=wrapR(C.head); if(bk){ frame(); } } };
  api.lock=function(on){ locked=on; if(!on&&bk&&now>=0) frame(); };
  api.zoom=function(f){ zoom=clamp(zoom*f,.45,2.5); G.dist=clamp(G.dist*f,lk.min*.4,globe?230:lk.max*1.6); return zoom; };
  api.home=function(){ zoom=1; pan={lon:0,lat:0,head:0,pitch:0}; if(bk&&now>=0) frame(); };
  api.free=function(r){ free=r; if(bk&&now>=0&&!night) { frame(); if(still) snap(); } };
  api.still=function(on){ still=on; };
  api.size=function(w0,h0,dpr){ W=w0; H=h0; gl.setPixelRatio(dpr); gl.setSize(W,H,false); cam.aspect=W/H; U.uPx.value.set(W/2,H/2); };

  function place(dt){
    if(night){ if(!still) nightStep(dt); }
    else{ var w0=still?60:1.15; if(still) snap(); else { ['lon','lat','pitch','head'].forEach(function(k){ spring(k,G[k]+(pan[k]||0),dt,w0); }); var l=Math.log(C.dist),tl=Math.log(G.dist); V.dist+=(-w0*w0*(l-tl)-2*w0*V.dist)*dt; C.dist=Math.exp(l+V.dist*dt); } }
    /* 지도에서 벗어나지 않게 */
    if(!globe){ C.lon=clamp(C.lon,box.x0,box.x1); } C.lat=clamp(C.lat,Math.max(box.y0,-75),Math.min(box.y1,75));
    var p=at(C.lon,C.lat,height(C.lon,C.lat)*(night?.6:.3),new T.Vector3()),u=up(C.lon,C.lat,new T.Vector3()),e=east(C.lon,new T.Vector3()),n=new T.Vector3().crossVectors(u,e),f=n.multiplyScalar(Math.cos(C.head)).addScaledVector(e,Math.sin(C.head));
    cam.position.copy(p).addScaledVector(u,C.dist*Math.sin(C.pitch)).addScaledVector(f,-C.dist*Math.cos(C.pitch)); cam.up.copy(u); cam.lookAt(p); cam.near=C.dist*.03; cam.far=C.dist*(globe?4:30)+(globe?160:0); U.uHaze.value=Math.max(C.dist*(night?5.2:4.2),globe?0:lk.min*3);
    var cx=free.x+free.w/2-W/2,cy=free.y+free.h/2-H/2; if(night) cy=cy*.6; C.ox+=(cx-C.ox)*Math.min(1,dt*(still?60:1.4)); C.oy+=(cy-C.oy)*Math.min(1,dt*(still?60:1.4)); cam.setViewOffset(W,H,-C.ox,-C.oy,W,H); cam.updateMatrixWorld();
    var ds=Math.pow(2,Math.round(Math.log2(C.dist)*2)/2)*.024; U.uDash.value+=(ds-U.uDash.value)*(U.uDash.value>=1||still?1:Math.min(1,dt*(night?.06:2)));
  }

  /* ── 이름표: 지금 장면 먼저, 겹치면 물러난다. 지구본 뒤쪽은 그리지 않는다 ── */
  function put(dt){
    var taken=[],list=[]; items.forEach(function(x){
      if(x.route){ var d=x.k<now?1:prog*1.02; x.o.material.uniforms.uDraw.value=d; x.o.visible=d>.001; var a=x.k===now?1:.5; x.o.material.uniforms.uAge.value+=(a-x.o.material.uniforms.uAge.value)*Math.min(1,dt*(night?.3:2)); return; }
      var on=x.k<now||prog>=x.t; x.a=clamp((x.a||0)+(on?dt/(still?.01:night?8:.7):-1),0,1); x.o.visible=x.a>0; if(!x.a){ x.el.classList.remove('on'); return; }
      up(x.p.lon,x.p.lat,v2); at(x.p.lon,x.p.lat,x.h*.98+(x.p.tier==='imagined'?lk.lift*.35:0),v1); x.o.position.copy(v1); x.o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v2);
      var far=cam.position.distanceTo(v1),hid=globe&&v2.dot(cam.position.clone().sub(v1).normalize())<.12, sz=Math.min(far,C.dist*1.9)*(x.here?.024:.017)*(W<700?1.25:1)*ease(x.a); x.o.scale.setScalar(Math.max(sz,1e-5)); if(hid) x.o.visible=false; if(x.o.hov) x.o.hov.position.y=1.5+(still?0:Math.sin(U.uTime.value*(night?.18:.7)+x.k)*.09);
      v1.addScaledVector(v2,x.o.top*sz).project(cam); var px=(v1.x+1)/2*W,py=(1-v1.y)/2*H; x.x=px; x.y=py; x.ok=!hid&&v1.z<1&&far<U.uHaze.value*.8+ (globe?200:0); x.r=sz*H/(2*Math.tan(cam.fov/2*D2R)*far); list.push(x); });
    /* 지난 장면의 핀이 지금 핀과 거의 같은 자리면 물러난다(한 자리에 두 개를 포개지 않는다) */
    list.forEach(function(x){ if(!x.here&&list.some(function(y){ return y.here&&y.a>.3&&Math.hypot(x.x-y.x,x.y-y.y)<y.r; })){ x.o.visible=false; x.ok=false; } });
    list.sort(function(a,b){ return (b.here?1e3:0)+b.k-(a.here?1e3:0)-a.k; }).forEach(function(x){
      if(!x.w||x.lang!==api.stamp||x.big!==!!x.here){ x.big=!!x.here; x.el.classList.toggle('here',x.big); x.w=x.el.offsetWidth; x.hh=x.el.offsetHeight; x.lang=api.stamp; }
      var ok=x.ok&&x.x>free.x+2&&x.x<free.x+free.w-2&&x.y-x.hh>free.y&&x.y<free.y+free.h,l=0,t=0,hit=true;
      if(ok) for(var n=0;n<3&&hit;n++){ l=clamp(x.x-x.w/2,free.x+6,free.x+free.w-x.w-6); t=n===0?x.y-x.hh-2:n===1?x.y+14:x.y-x.hh/2; if(n===2) l=x.x+14+x.w<free.x+free.w?x.x+14:x.x-14-x.w; if(t<free.y||t+x.hh>free.y+free.h||l<free.x) continue; hit=taken.some(function(r){ return l<r[2]+4&&l+x.w>r[0]-4&&t<r[3]+3&&t+x.hh>r[1]-3; }); }
      if(ok&&!hit){ taken.push([l,t,l+x.w,t+x.hh]); x.el.style.transform='translate3d('+l.toFixed(1)+'px,'+t.toFixed(1)+'px,0)'; x.el.classList.add('on'); } else x.el.classList.remove('on'); });
    /* 등불 */
    var s=bk.scenes[now],lit=prog<1&&s.path.length; lamp.material.uniforms.k.value+=((lit||night?night?.45:1:0)-lamp.material.uniforms.k.value)*Math.min(1,dt*(night?.4:3)); lamp.visible=lamp.material.uniforms.k.value>.01&&!still;
    if(lamp.visible){ var q=night&&prog>=1?tourPt(N.k,N.s):tourPt(now,prog),z=0; if(!night||prog<1){ var L=line(s); s.path.forEach(function(g,i){ var c=L.cut[i],a=L.s[c[0]],b=L.s[c[1]-1]; if(g.tier==='imagined'&&prog>=a&&prog<=b) z=Math.sin(Math.PI*(prog-a)/Math.max(1e-6,b-a))*lk.lift*.7; }); } at(q[0],q[1],height(q[0],q[1])+lk.H*.06+z,v1).toArray(lamp.geometry.attributes.position.array); lamp.geometry.attributes.position.needsUpdate=true; lamp.material.uniforms.s.value=(night?34:30)*gl.getPixelRatio(); }
  }

  function tick(t){
    if(!alive) return; raf=requestAnimationFrame(tick); if(!bk||now<0||api.paused) { last=t; return; } var dt=Math.min(.1,(t-last)/1000||.016); last=t; api.step(dt);
    slow=slow*.97+(dt>.045?.03:0); if(slow>.6&&api.onslow){ slow=0; api.onslow(); }
  }
  api.step=function(dt,blind){ U.uTime.value+=still?0:dt*(night?.35:1); U.uNight.value+=((night?1:0)-U.uNight.value)*Math.min(1,dt*.8); var n=Math.ceil(dt/.034); for(var i=0;i<n;i++) place(dt/n); stepMask(dt); put(dt); if(!blind) gl.render(sc,cam); };
  api.stamp=0; api.state=function(){ return {scene:now,prog:prog,night:night,cam:{lon:C.lon,lat:C.lat,dist:C.dist,pitch:C.pitch,head:C.head},places:items.filter(function(x){ return x.id; }).map(function(x){ return x.id; }),routes:items.filter(function(x){ return x.route; }).length}; };
  api.open=function(lon,lat){ var q=uv(lon,lat),x=clamp(q[0]*mask.w|0,0,mask.w-1),y=clamp(q[1]*mask.h|0,0,mask.h-1); return mask.v[y*mask.w+x]/255; };
  api.destroy=function(){ alive=false; cancelAnimationFrame(raf); gl.dispose(); };

  /* ── 손 ── */
  var P={},pinch=0; function per(){ return 2*Math.tan(cam.fov/2*D2R)*C.dist/H; }
  canvas.addEventListener('pointerdown',function(e){ if(night) return; P[e.pointerId]=[e.clientX,e.clientY]; try{ canvas.setPointerCapture(e.pointerId); }catch(x){} pinch=0; });
  canvas.addEventListener('pointermove',function(e){ var a=P[e.pointerId]; if(!a||!bk) return; var ids=Object.keys(P),dx=e.clientX-a[0],dy=e.clientY-a[1]; a[0]=e.clientX; a[1]=e.clientY;
    if(ids.length===1){ if(e.buttons===2||e.shiftKey){ pan.head-=dx*.005; pan.pitch=clamp((pan.pitch||0)+dy*.004,-.45,.45); } else { var k=per(),c=Math.cos(C.head),s=Math.sin(C.head),x=-dx*k,y=dy*k/Math.sin(C.pitch); pan.lon+=(x*c+y*s)/Math.max(.2,Math.cos(C.lat*D2R)); pan.lat+=-x*s+y*c; if(!globe) pan.lon=clamp(pan.lon,box.x0-G.lon,box.x1-G.lon); pan.lat=clamp(pan.lat,Math.max(box.y0,-70)-G.lat,Math.min(box.y1,70)-G.lat); } }
    else if(ids.length===2){ var p=P[ids[0]],q=P[ids[1]],d=Math.hypot(p[0]-q[0],p[1]-q[1]); if(pinch) api.zoom(clamp(pinch/d,.9,1.1)); pinch=d; } });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){ canvas.addEventListener(n,function(e){ delete P[e.pointerId]; pinch=0; }); });
  canvas.addEventListener('wheel',function(e){ e.preventDefault(); if(!night&&bk) api.zoom(Math.exp(clamp(e.deltaY,-120,120)*.0013)); },{passive:false}); canvas.addEventListener('contextmenu',function(e){ e.preventDefault(); });
  api.start=function(){ if(!raf) raf=requestAnimationFrame(tick); }; api.stop=function(){ cancelAnimationFrame(raf); raf=0; };
  return api;
}
w.LA={create:create,LOOK:LOOK,NIGHT:NIGHT};
})(window);
