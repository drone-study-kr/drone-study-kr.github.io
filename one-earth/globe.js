/* One Earth 박물관 · 지구본 (그리기와 카메라)
   지구는 공 모양 격자가 아니라 화면의 점마다 광선과 구를 맞대어 그린다. 그래서 아무리 가까이 가도 각이 지지 않는다
   · 좌표   지구 반지름 1. (경도, 위도) → x = cosφ·cosλ, y = sinφ, z = -cosφ·sinλ (지구 타임머신과 같다)
   · 카메라 { lon, lat, d(땅에서의 거리), pitch(0 = 바로 위), head(북쪽에서 시계 방향) }. 화면 가운데는 늘 (lon, lat) 이다
   · 그림   tex/earth-*.webp(위성) · masks.webp(능선 · 물 · 땅) · country-id.png(나라 번호). 가까이 가면 assets/earth-tiles/ 의 8K 조각 16장을 그 둘레에만 덧그린다
   · 그리는 횟수  지구 1 · 경계선 1(나라를 고르면 2) · 핀 1 */
(function () {
  'use strict';
  var w = window, d = document, T = w.THREE, PI = Math.PI, RAD = PI / 180, HERE = d.currentScript.src, FOV = 34;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function xyz(lon, lat, r, o) { var c = Math.cos(lat * RAD) * (r || 1); return (o || new T.Vector3()).set(c * Math.cos(lon * RAD), Math.sin(lat * RAD) * (r || 1), -c * Math.sin(lon * RAD)); }
  function wrap(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  /* crossOrigin: 미리보기 서버(githack)처럼 그림만 다른 주소로 넘기는 곳에서도 WebGL 과 getImageData 가 그림을 읽을 수 있게 한다. 잠깐 끊긴 연결은 두 번 더 받아 본다 */
  function load(u, n) { n = n || 0; return new Promise(function (ok, no) { var i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = function () { if (n < 2) setTimeout(function () { load(u, n + 1).then(ok, no); }, 700 * (n + 1)); else no(new Error(u)); }; i.src = new URL(u, HERE).href; }); }

  var FRAG = `precision highp float;
uniform vec3 uC,uX,uY,uZ,uSun;uniform vec2 uTan,uOff,uPx;uniform sampler2D tA,tM,tI,tL,tT,tP,tQ;uniform float uPatch,uNear,uSel,uSelK,uTint,uLoad,uColor,uFloor,uAtlas;uniform vec4 uRect,uFoot;
in vec2 v;out vec4 o;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.)*.3+n3(p*4.1+3.)*.2;}
vec3 stars(vec3 r){vec3 c=vec3(0);for(int k=0;k<2;k++){float s=k==0?90.:170.;vec3 q=r*s,i=floor(q),f=fract(q)-.5;float h=h3(i+float(k)*17.);if(h>.965){vec3 j=vec3(h3(i+3.),h3(i+5.),h3(i+9.))-.5;float e=length(f-j*.6);float b=smoothstep(.10,.0,e)*(h-.965)*(k==0?18.:10.);c+=b*mix(vec3(.72,.82,1.),vec3(1.,.9,.74),h3(i+21.));}}return c;}
/* 나라 번호는 섞이면 안 되므로 네 칸을 따로 읽어 가장자리를 부드럽게 한다 */
vec4 look(vec2 uv,out float sel,out vec4 te){te=vec4(0);vec2 s=vec2(4096.,2048.),q=uv*s-.5,f=fract(q);ivec2 i=ivec2(floor(q));vec4 a=vec4(0);sel=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 c=ivec2((i.x+x+4096)%4096,clamp(i.y+y,0,2047));float id=floor(texelFetch(tI,c,0).r*255.+.5);float k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);a+=texelFetch(tL,ivec2(int(id),0),0)*k;if(uAtlas>.001)te+=texelFetch(tT,ivec2(int(id),0),0)*k;sel+=(uSel>.5&&abs(id-uSel)<.5?1.:0.)*k;}return a;}
void main(){
  vec2 s=v*uTan+uOff;vec3 rd=normalize(uZ+uX*s.x+uY*s.y);float b=dot(uC,rd),c=dot(uC,uC)-1.,h=b*b-c;vec3 col;
  float cl=dot(uC,uC)-b*b;float rim=sqrt(max(cl,0.))-1.;               /* 지구를 비켜 간 광선이 땅에서 떨어진 거리 */
  vec3 air=vec3(.15,.38,.90);
  vec3 pc=normalize(uC-rd*b);float lit=smoothstep(-.35,.75,dot(pc,uSun));
  if(h<0.||b>0.){col=vec3(.0035,.0055,.0115)+stars(rd);float a=exp(-max(rim,0.)*42.)*.46+exp(-max(rim,0.)*11.)*.07;if(b<0.)col+=air*a*(.18+.82*lit)*mix(.6,1.,uColor);}
  else{
    float t=-b-sqrt(h);vec3 p=normalize(uC+rd*t);float cosv=max(-dot(p,rd),0.);
    vec2 uA=vec2(atan(-p.z,p.x)/6.28318530718+.5,acos(clamp(p.y,-1.,1.))/3.14159265359),uB=vec2(fract(uA.x+.5),uA.y);
    vec2 gx=dFdx(uA),gy=dFdy(uA),hx=dFdx(uB),hy=dFdy(uB);if(abs(hx.x)+abs(hy.x)<abs(gx.x)+abs(gy.x)){gx=hx;gy=hy;}
    vec3 al=textureGrad(tA,uA,gx,gy).rgb;vec2 m3=vec2(1.,1./3.);float ym=clamp(uA.y,.002,.998);
    float re=textureGrad(tM,vec2(uA.x,ym/3.),gx*m3,gy*m3).r,wa=textureGrad(tM,vec2(uA.x,(ym+1.)/3.),gx*m3,gy*m3).r,la=textureGrad(tM,vec2(uA.x,(ym+2.)/3.),gx*m3,gy*m3).r;
    if(uPatch>.001){vec2 q=vec2(fract(uA.x-uRect.x),uA.y-uRect.y)/uRect.zw,e=min(q,1.-q);float k=uPatch*smoothstep(.0,.06,min(e.x,e.y));if(k>0.){vec2 dx=gx/uRect.zw,dy=gy/uRect.zw;al=mix(al,textureGrad(tP,q,dx,dy).rgb,k);vec4 z=textureGrad(tQ,q,dx,dy);re=mix(re,z.r,k);wa=mix(wa,z.g,k);}}
    al=pow(al,vec3(2.2));float gr=dot(al,vec3(.3,.59,.11));
    /* 위성 사진의 숲과 바다는 거의 검다(아마존 22·38·10, 먼바다 3·5·20). 어두운 곳일수록 더 밝혀 색이 보이게 하고, 사막과 눈은 그대로 둔다 */
    vec3 land=max(mix(vec3(gr),al,1.10),0.)*pow(max(gr,.004),-.34)*.77+.004,sea=vec3(.008,.048,.136)+al*vec3(.85,1.45,1.25);
    float nz=0.;if(uNear>.001){nz=fb(p*420.)-.5;float n2=fb(p*1700.)-.5;land*=1.+uNear*(nz*.55+n2*.42*smoothstep(.35,1.,uNear));sea*=1.+uNear*(nz*.3+n2*.25);}
    re=(re-.5)*2.;land*=1.+re*1.05;land=mix(land,vec3(.014,.085,.200),wa*.75);vec3 alb=mix(sea,land,la);
    /* 다크 톤(기본): assets/core-v3.js 의 DARK ATLAS 와 같은 먹빛 땅과 남색 바다. 위성 사진은 밝기로만 옅게 비친다 */
    float dk=1.-uColor;if(dk>.001){float g=sqrt(gr);vec3 dl=vec3(.0186,.0175,.0153)*(.86+1.15*g)*1.25;dl=mix(dl,vec3(.0400,.0375,.0318),smoothstep(.34,.80,g)*.6);dl*=(1.+uNear*nz*.6)*(1.+re*1.15);dl=mix(dl,vec3(.0085,.0230,.0400),wa*.85);
      vec3 ds=mix(vec3(.0046,.0112,.0215),vec3(.0100,.0270,.0450),smoothstep(.02,.26,g));alb=mix(alb,mix(ds,dl,la),dk);}
    /* 세계사: 세계사 시리즈 지도(assets/core-v3.js 의 ATLAS)와 같은 갈색 대륙, 산맥 음영, 대륙붕이 보이는 남색 바다, 나라마다 옅은 영토색. 카테고리로 물들이는 동안에는 영토색이 물러난다 */
    float sel;vec4 te;vec4 L=look(uA,sel,te);
    if(uAtlas>.001){float g=sqrt(gr);vec3 dl=vec3(.0330,.0285,.0215)*(.72+1.05*g);dl=mix(dl,dl*.42+mix(vec3(dot(te.rgb,vec3(.3,.59,.11))),te.rgb,.86)*(.17+.27*g),te.a*.84*(1.-.88*uTint));dl*=clamp(1.+re*2.5,.30,2.3)*(1.+uNear*nz*.8);dl=mix(dl,vec3(.030,.085,.135),wa*.85);
      vec3 ds=mix(vec3(.0042,.0092,.0190),vec3(.0080,.0270,.0460),smoothstep(.02,.26,g));alb=mix(alb,mix(ds,dl,la),uAtlas);}
alb=mix(alb,alb*.78+L.rgb*mix(.062,.13,uColor),L.a*uTint*la);alb*=1.-.42*uSelK*(1.-sel)*la-.12*uSelK*(1.-la);sel=smoothstep(.25,.75,sel);alb=mix(alb,alb*1.05+vec3(.085,.054,.014)*mix(.46,1.,uColor),sel*uSelK*.8);
    float nl=dot(p,uSun),df=mix(uFloor,1.,smoothstep(-.25,.95,nl));col=alb*df*1.85;
    vec3 H=normalize(uSun-rd);float wet=(1.-la)+wa*.5;col+=vec3(.62,.78,1.)*pow(max(dot(p,H),0.),mix(70.,28.,uNear))*mix(.045,.16,uColor)*wet*df;
    float fr=pow(1.-cosv,3.2);col=mix(col,vec3(.10,.27,.62)*(.25+.95*lit),clamp(fr*.72+(1.-cosv)*.05,0.,.85)*(1.-uNear*.55)*mix(.62,1.,uColor));
    /* 고른 모형의 발밑: 가는 금빛 고리와 그늘 */
    if(uFoot.w>0.){float e=length(p-uFoot.xyz)/uFoot.w;col*=1.-.62*smoothstep(1.42,.72,e);float g=abs(e-1.42);col+=vec3(1.,.69,.25)*(smoothstep(.011,.0,g)*.5+exp(-g*30.)*.03);}
    float edge=smoothstep(0.,uPx.y*2.2,h/max(-b,.001));col=mix(air*.53*(.18+.82*lit)*mix(.6,1.,uColor),col,clamp(edge,0.,1.));
  }
  col*=uLoad;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));col+=(h3(vec3(gl_FragCoord.xy,1.))-.5)/255.;o=vec4(col,1.);
}`;
  var VERT = 'in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
  /* 땅 위의 것(선, 핀)은 깊이를 쓰지 않고 지평선 너머인지로 숨긴다 */
  var HOR = 'uniform vec3 uCam;float horizon(vec3 p){vec3 q=uCam-p;return dot(normalize(p),normalize(q));}';

  w.OE_GLOBE = function (o) {
    /* o: { canvas, world, mobile, calm, tier() , dpr } */
    var R = new T.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' }); R.autoClear = false; R.info.autoReset = false; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    var G = { renderer: R, FOV: FOV, xyz: xyz }, cam = new T.PerspectiveCamera(FOV, 1, .01, 30), W = 1, H = 1, scene = new T.Scene(), top = new T.Scene(), C = { lon: 108, lat: 24, d: 3, pitch: 0, head: 0 }, off = { x: 0, y: 0, tx: 0, ty: 0 }, fly = null, dirty = true;
    G.cam = cam; G.pose = C; G.models = top;
    var blank = new T.DataTexture(new Uint8Array([8, 12, 24, 255]), 1, 1); blank.needsUpdate = true; var lut = new Uint8Array(256 * 4), lutT = new T.DataTexture(lut, 256, 1); lutT.needsUpdate = true;
    var U = { uC: { value: new T.Vector3() }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uSun: { value: new T.Vector3() }, uTan: { value: new T.Vector2() }, uOff: { value: new T.Vector2() }, uPx: { value: new T.Vector2() }, tA: { value: blank }, tM: { value: blank }, tI: { value: blank }, tL: { value: lutT }, tT: { value: blank }, tP: { value: blank }, tQ: { value: blank }, uPatch: { value: 0 }, uNear: { value: 0 }, uSel: { value: 0 }, uSelK: { value: 0 }, uTint: { value: 0 }, uLoad: { value: 0 }, uColor: { value: 0 }, uFloor: { value: .3 }, uAtlas: { value: 0 }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uFoot: { value: new T.Vector4(0, 0, 0, 0) } };
    var tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); var earth = new T.Mesh(tri, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false })); earth.frustumCulled = false; earth.renderOrder = 0; scene.add(earth);

    function tex(im, near, gl) { var t = new T.Texture(im); t.flipY = false; t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; if (near) { t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.format = T.RedFormat; } else { t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = Math.min(gl || 8, R.capabilities.getMaxAnisotropy()); } t.needsUpdate = true; return t; }
    var idPix = null; G.ready = Promise.all([load(o.mobile ? 'tex/earth-2k.webp?v=1' : 'tex/earth-4k.webp?v=1'), load('tex/masks.webp?v=1'), load('tex/country-id.png?v=1')]).then(function (a) {
      U.tA.value = tex(a[0]); U.tM.value = tex(a[1]); U.tM.value.wrapS = T.RepeatWrapping; U.tI.value = tex(a[2], true); var c = d.createElement('canvas'); c.width = 4096; c.height = 2048; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(a[2], 0, 0); var px = x.getImageData(0, 0, 4096, 2048).data; idPix = new Uint8Array(4096 * 2048); for (var i = 0; i < idPix.length; i++) idPix[i] = px[i * 4]; c.width = c.height = 1; dirty = true; G.up = true;
      if (o.mobile) setTimeout(function () { load('tex/earth-4k.webp?v=1').then(function (im) { var old = U.tA.value; U.tA.value = tex(im, false, 4); old.dispose(); dirty = true; }, function () { }); }, 2500);
    });

    /* ───── 경계선 ───── */
    var WD = o.world, arcs = [], IDS = WD.c.map(function (c) { return c[0]; }), NUM = {}; IDS.forEach(function (c, i) { NUM[c] = i + 1; });
    WD.arcs.forEach(function (a) { var x = 0, y = 0; arcs.push(a.map(function (p) { x += p[0]; y += p[1]; return [x * WD.transform.scale[0] + WD.transform.translate[0], y * WD.transform.scale[1] + WD.transform.translate[1]]; })); });
    function segs(list, flag) { var P = [], K = [], a = new T.Vector3(), b = new T.Vector3(); list.forEach(function (L, at) { for (var i = 1; i < L.length; i++) { var p = L[i - 1], q = L[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.2)); if (Math.abs(p[0]) > 179.99 && Math.abs(q[0]) > 179.99 || p[1] < -89.9 || q[1] < -89.9) continue; for (var k = 0; k < n; k++) { xyz(mix(p[0], q[0], k / n), mix(p[1], q[1], k / n), 1, a); xyz(mix(p[0], q[0], (k + 1) / n), mix(p[1], q[1], (k + 1) / n), 1, b); P.push(a.x, a.y, a.z, b.x, b.y, b.z); if (flag) K.push(flag[at], flag[at]); } } }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (flag) g.setAttribute('aE', new T.Float32BufferAttribute(K, 1)); return g; }
    var uCam = { value: new T.Vector3() };
    function lineMat(col, al) { return new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uCam: uCam, c: { value: new T.Color(col) }, a: { value: al }, uAtlas: U.uAtlas }, vertexShader: HOR + 'attribute float aE;varying float k,e;void main(){e=aE;k=smoothstep(.02,.22,horizon(position));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a,uAtlas;varying float k,e;void main(){if(k<.01)discard;gl_FragColor=vec4(mix(c,vec3(.94,.89,.76),uAtlas*e),mix(a,mix(a,min(1.,a*2.3),e),uAtlas)*k);}' }); }
    /* 두 나라가 함께 쓰는 선은 국경, 한 나라만 쓰는 선은 해안. 세계사 색에서는 해안선을 상아색으로 또렷하게 긋는다 */
    var own = arcs.map(function () { return []; }); WD.c.forEach(function (c, n) { c[1].forEach(function (p) { p.forEach(function (r) { r.forEach(function (i) { var o2 = own[i < 0 ? ~i : i]; if (o2.indexOf(n) < 0) o2.push(n); }); }); }); });
    /* 영토색 일곱. 세계사 시리즈의 장르 색을 차분하게 낮춘 것이며 이웃한 나라는 서로 다른 색을 받는다. 색에 나라마다의 뜻은 없다 */
    (function () { var C7 = ['#8a5f1c', '#7a3a22', '#35506e', '#5b4375', '#2f6360', '#4d6338', '#77382f'].map(function (h) { return new T.Color(h); }), near = {}, got = {}, px = new Float32Array(256 * 4); own.forEach(function (o2) { if (o2.length > 1) o2.forEach(function (a) { o2.forEach(function (b) { if (a !== b) (near[IDS[a]] = near[IDS[a]] || {})[IDS[b]] = 1; }); }); });
      function deg(id) { return Object.keys(near[id] || {}).length; } IDS.slice().sort(function (a, b) { return deg(b) - deg(a) || (a < b ? -1 : 1); }).forEach(function (id) { if (got[id] === undefined) { var bad = {}, k = (id.charCodeAt(0) * 7 + id.charCodeAt(1) * 3) % 7, t = 0; for (var q in near[id] || {}) if (got[q] !== undefined) bad[got[q]] = 1; while (bad[k] && t++ < 7) k = (k + 1) % 7; got[id] = k; } if (id === 'AQ') return; var c = C7[got[id]]; px.set([c.r, c.g, c.b, 1], NUM[id] * 4); });
      G.clash = IDS.filter(function (id, n) { return id !== 'AQ' && IDS.indexOf(id) === n && Object.keys(near[id] || {}).some(function (q) { return q !== id && got[q] === got[id]; }); });   /* 같은 색으로 맞닿은 나라. 검사(tools/qa.py)가 0 인지 본다 */
      var t = new T.DataTexture(px, 256, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; U.tT.value = t; })();
    var line = new T.LineSegments(segs(arcs, own.map(function (o2) { return o2.length > 1 ? 0 : 1; })), lineMat('#ffe9c0', .3)), pick = new T.LineSegments(new T.BufferGeometry(), lineMat('#ffd27a', .95)); line.frustumCulled = pick.frustumCulled = false; line.renderOrder = 1; pick.renderOrder = 2; pick.visible = false; scene.add(line, pick);
    function rings(id) { var L = []; WD.c.forEach(function (c) { if (c[0] === id) c[1].forEach(function (p) { p.forEach(function (r) { r.forEach(function (i) { L.push(arcs[i < 0 ? ~i : i]); }); }); }); }); return L; }
    /* 나라가 차지하는 범위. 먼 섬과 해외 영토에 끌려가지 않게 가장 큰 땅덩이를 쓴다 */
    G.extent = function (id) { var best = null; WD.c.forEach(function (c) { if (c[0] === id) c[1].forEach(function (p) { var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; p[0].forEach(function (i) { arcs[i < 0 ? ~i : i].forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); }); var s = (x1 - x0) * Math.cos((y0 + y1) / 2 * RAD) * (y1 - y0); if (!best || s > best.s) best = { s: s, lon: (x0 + x1) / 2, lat: (y0 + y1) / 2, w: (x1 - x0) * Math.cos((y0 + y1) / 2 * RAD), h: y1 - y0 }; }); }); return best; };
    G.select = function (id) { U.uSel.value = id && NUM[id] || 0; selK = id ? 1 : 0; pick.visible = !!U.uSel.value; if (pick.visible) { pick.geometry.dispose(); pick.geometry = segs(rings(id)); } dirty = true; };
    var selK = 0, tintK = 0;
    /* 고른 카테고리의 항목이 있는 나라를 옅게 물들인다. m: { KR: 0~1 }, 없으면 끈다 */
    G.tint = function (m, hex) { tintK = m ? 1 : 0; if (m) { var c = new T.Color(hex); lut.fill(0); for (var k in m) if (NUM[k]) { lut[NUM[k] * 4] = c.r * 255; lut[NUM[k] * 4 + 1] = c.g * 255; lut[NUM[k] * 4 + 2] = c.b * 255; lut[NUM[k] * 4 + 3] = clamp(m[k], 0, 1) * 255; } lutT.needsUpdate = true; } dirty = true; };
    G.foot = function (lon, lat, r) { if (r) { var p = xyz(lon, lat); U.uFoot.value.set(p.x, p.y, p.z, r); } else U.uFoot.value.w = 0; };

    /* 지구본 색 셋. [밤 면의 최소 밝기, 위성 컬러(0 = 먹빛 땅과 남색 바다), 세계사 지도]. 우주 다크는 어두운 쪽에서도 지형이 읽히게 최소 밝기를 .16 에서 .30 으로, 컬러는 .32 로 올렸다 */
    var SKIN = { dark: [.3, 0, 0], atlas: [.34, 0, 1], color: [.32, 1, 0] }, skin = SKIN.dark; G.skin = function (k, now) { skin = SKIN[k] || SKIN.dark; if (now) { U.uFloor.value = skin[0]; U.uColor.value = skin[1]; U.uAtlas.value = skin[2]; } dirty = true; };

    G.look = function () { return { floor: U.uFloor.value, atlas: U.uAtlas.value, color: U.uColor.value, dim: PU.uDim.value }; };

    /* ───── 핀 ───── 항목이 몇 개든 한 번에 그린다. 모양: 0 점, 1 고리, 2 마름모, 3 박물관(신전 그림이 든 큰 원. 같은 자리의 다른 핀에 덮이지 않게 맨 나중에 그린다) */
    var pins = null, PU = { uCam: uCam, uS: { value: 8 }, uSelI: { value: -1 }, uT: { value: 0 }, uDim: { value: 1 }, uColor: { value: 0 } }, dimK = 1;
    G.dim = function (on) { dimK = on ? .26 : 1; dirty = true; };   /* 한 점을 감상하는 동안 둘레의 핀을 옅게 한다 */
    G.setPins = function (L) {
      var n = L.length, P = new Float32Array(n * 3), K = new Float32Array(n * 3), A = new Float32Array(n * 3), v = new T.Vector3(), c = new T.Color(); L.forEach(function (q, i) { xyz(q.lon, q.lat, 1, v); P.set([v.x, v.y, v.z], i * 3); c.set(q.color); K.set([c.r, c.g, c.b], i * 3); A.set([1, q.shape || 0, i], i * 3); });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aC', new T.BufferAttribute(K, 3)); g.setAttribute('aA', new T.BufferAttribute(A, 3)); g.setIndex(L.map(function (q, i) { return i; }).sort(function (a, b) { return (L[a].shape === 3) - (L[b].shape === 3) || a - b; }));
      pins = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: PU, vertexShader: HOR + 'attribute vec3 aC,aA;uniform float uS,uSelI,uDim;varying vec3 c;varying vec3 f;void main(){float k=smoothstep(.03,.16,horizon(position));bool s=abs(aA.z-uSelI)<.5;c=aC;f=vec3(k,aA.y,s?1.:0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=aA.x<.5||k<.02?0.:uS*(s?2.7:mix(.82,1.,uDim)*(aA.y>2.5?2.05:aA.y>1.5?1.35:1.));if(aA.x<.5||k<.02)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'uniform float uS,uT,uColor,uDim;varying vec3 c;varying vec3 f;void main(){vec2 q=gl_PointCoord*2.-1.;float e=f.y>1.5&&f.y<2.5&&f.z<.5?(abs(q.x)+abs(q.y)):length(q),w=fwidth(e)*1.2;if(f.z>.5){float r=e*2.7;float a=smoothstep(1.+w*2.7,1.,r),p=.62+.3*uT;float g=smoothstep(.05,.0,abs(e-p))*(1.-uT)*.6;gl_FragColor=vec4(mix(vec3(1.,.80,.42),mix(vec3(1.),c,smoothstep(.72,.6,r)),a),max(a,g));return;}float a=smoothstep(1.,1.-w,e);if(f.y>2.5){float z=fwidth(q.y)*.7,ax=abs(q.x),roof=smoothstep(z,-z,max(-.60-q.y+ax*.66,q.y+.20)),col3=smoothstep(z,-z,max(min(ax-.10,abs(ax-.40)-.10),abs(q.y-.10)-.20)),base=smoothstep(z,-z,max(ax-.60,abs(q.y-.46)-.10));vec3 m=mix(vec3(.02,.03,.06),mix(vec3(1.,.97,.9),mix(c,vec3(1.),.42),smoothstep(.84,.84-w,e)),smoothstep(.93,.93-w,e));gl_FragColor=vec4(mix(m,vec3(.05,.06,.12),max(roof,max(col3,base))),a*f.x*uDim);if(a<.01)discard;return;}float h=mix(.93,.74,uColor);vec3 k=mix(vec3(.02,.03,.06),mix(vec3(1.,.97,.9),c,smoothstep(h-mix(.27,.20,uColor),h-mix(.27,.20,uColor)-w,e)),smoothstep(h,h-w,e));if(f.y>.5)k=mix(k,vec3(.02,.03,.06),smoothstep(.40,.40-w,e));gl_FragColor=vec4(k,a*f.x*uDim);if(a<.01)discard;}' }));
      pins.frustumCulled = false; pins.renderOrder = 3; scene.add(pins); dirty = true;
    };
    G.showPins = function (f) { var a = pins.geometry.attributes.aA; for (var i = 0; i < a.count; i++) a.setX(i, f(i) ? 1 : 0); a.needsUpdate = true; dirty = true; }; G.pinSel = function (i) { PU.uSelI.value = i; dirty = true; };

    /* ───── 근접 조각 ───── 지금 보는 곳의 4×4 칸(경도 90도 × 위도 90도). 칸이 바뀔 때만 새로 받는다 */
    var patch = { k: '', on: 0, want: 0, c: null, q: null, n: 0 }, cache = {};
    function tile(x, y) { var k = x + '-' + y; return cache[k] || (cache[k] = load('../assets/earth-tiles/' + k + '.webp').catch(function (e) { delete cache[k]; throw e; })); }
    function patchTick() {
      patch.want = C.d < 1.15 ? 1 : 0; if (!patch.want || patch.busy || !G.up) return; var x0 = Math.round((C.lon + 180) / 22.5) - 2, y0 = clamp(Math.round((90 - C.lat) / 22.5) - 2, 0, 4), k = ((x0 % 16) + 16) % 16 + ':' + y0; if (k === patch.k) return;
      patch.busy = true; var S = o.mobile ? 384 : 512, L = []; for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) L.push([i, j, ((x0 + i) % 16 + 16) % 16, y0 + j]);
      Promise.all(L.map(function (q) { return tile(q[2], q[3]); })).then(function (im) {
        if (!patch.c) { patch.c = d.createElement('canvas'); patch.q = d.createElement('canvas'); patch.c.width = patch.c.height = S * 4; patch.q.width = patch.q.height = S * 2; }
        var a = patch.c.getContext('2d'), b = patch.q.getContext('2d'), z = S / 2; b.globalCompositeOperation = 'source-over'; b.fillStyle = '#000'; b.fillRect(0, 0, S * 2, S * 2);
        im.forEach(function (m, n) { var q = L[n]; a.drawImage(m, 0, 0, 512, 512, q[0] * S, q[1] * S, S, S); });
        function lay(row, col) { var t = lay.c || (lay.c = d.createElement('canvas')); t.width = t.height = S * 2; var x = t.getContext('2d'); im.forEach(function (m, n) { var q = L[n]; x.drawImage(m, 0, 512 * row, 512, 512, q[0] * z, q[1] * z, z, z); }); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, S * 2, S * 2); b.globalCompositeOperation = 'lighter'; b.drawImage(t, 0, 0); } lay(1, '#f00'); lay(2, '#0f0');
        [['tP', patch.c], ['tQ', patch.q]].forEach(function (q) { var t = new T.CanvasTexture(q[1]); t.flipY = false; t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = o.mobile ? 4 : 8; if (U[q[0]].value !== blank) U[q[0]].value.dispose(); U[q[0]].value = t; });
        U.uRect.value.set((((x0 % 16) + 16) % 16) / 16, y0 / 8, .25, .5); patch.k = k; patch.busy = false; patch.n++; dirty = true;
      }).catch(function () { patch.busy = false; patch.k = k; patch.fail = true; });   /* 조각을 못 받으면 넓은 그림 그대로 둔다 */
    }
    G.patch = patch;

    /* ───── 카메라 ───── */
    var P = new T.Vector3(), N = new T.Vector3(), E = new T.Vector3(), F = new T.Vector3(), D = new T.Vector3(), UP = new T.Vector3(), M = new T.Matrix4();
    /* 지구가 화면에 꽉 차는 거리. 세로 화면은 폭에, 가로 화면은 높이에 맞춘다 */
    G.home = function (fill) { var t = Math.tan(FOV * RAD / 2), free = o.free ? o.free() : { w: W, h: H }; var a = Math.atan(t * Math.min(free.w / H, free.h / H) * (fill || .9)); return 1 / Math.sin(a) - 1; };
    G.autoPitch = function (x) { return 46 * smooth(1.25, .16, x); };
    function place() {
      C.lat = clamp(C.lat, -86, 86); C.lon = wrap(C.lon); xyz(C.lon, C.lat, 1, P); N.set(-Math.sin(C.lat * RAD) * Math.cos(C.lon * RAD), Math.cos(C.lat * RAD), Math.sin(C.lat * RAD) * Math.sin(C.lon * RAD)); E.crossVectors(N, P).normalize(); var h = C.head * RAD, p = C.pitch * RAD; F.copy(N).multiplyScalar(Math.cos(h)).addScaledVector(E, Math.sin(h));
      D.copy(P).multiplyScalar(Math.cos(p)).addScaledVector(F, -Math.sin(p)); UP.copy(F).multiplyScalar(Math.cos(p)).addScaledVector(P, Math.sin(p)); cam.position.copy(P).addScaledVector(D, C.d); cam.up.copy(UP); cam.lookAt(P);
      var near = Math.max(.0015, C.d * .03); cam.near = near; cam.far = C.d + 3.2; cam.aspect = W / H; if (off.x || off.y) cam.setViewOffset(W, H, Math.round(off.x), Math.round(off.y), W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      var e = cam.matrixWorld.elements, t = Math.tan(FOV * RAD / 2); U.uC.value.copy(cam.position); uCam.value.copy(cam.position); U.uX.value.set(e[0], e[1], e[2]); U.uY.value.set(e[4], e[5], e[6]); U.uZ.value.set(-e[8], -e[9], -e[10]); U.uTan.value.set(t * W / H, t); U.uOff.value.set(Math.round(off.x) / H * 2 * t, -Math.round(off.y) / H * 2 * t); U.uPx.value.set(W, 2 * t / H * 1.5);
      U.uSun.value.copy(D).multiplyScalar(.72).addScaledVector(UP, .52).addScaledVector(U.uX.value, -.58).normalize(); U.uNear.value = smooth(.62, .1, C.d);
    }
    G.project = function (v) { var q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    G.horizon = function (v) { var q = cam.position; var x = q.x - v.x, y = q.y - v.y, z = q.z - v.z; return (v.x * x + v.y * y + v.z * z) / Math.sqrt(x * x + y * y + z * z) / v.length(); };
    G.ground = function (x, y) { var t = Math.tan(FOV * RAD / 2), s = (x / W * 2 - 1) * t * W / H + U.uOff.value.x, u = (1 - y / H * 2) * t + U.uOff.value.y, r = new T.Vector3().copy(U.uZ.value).addScaledVector(U.uX.value, s).addScaledVector(U.uY.value, u).normalize(), b = cam.position.dot(r), c = cam.position.lengthSq() - 1, h = b * b - c; if (h < 0 || b > 0) return null; r.multiplyScalar(-b - Math.sqrt(h)).add(cam.position).normalize(); return { lat: Math.asin(r.y) / RAD, lon: Math.atan2(-r.z, r.x) / RAD }; };
    /* 누른 자리의 나라. 작은 섬과 해안을 놓치지 않게 둘레 12화소까지 살핀다 */
    G.country = function (x, y) { if (!idPix) return null; for (var r = 0; r <= 12; r += 4) for (var a = 0; a < (r ? 8 : 1); a++) { var g = G.ground(x + Math.cos(a * PI / 4) * r, y + Math.sin(a * PI / 4) * r); if (!g) continue; var v = idPix[clamp(Math.floor((90 - g.lat) / 180 * 2048), 0, 2047) * 4096 + Math.floor((g.lon + 180) / 360 * 4096) % 4096]; if (v) return IDS[v - 1]; } return null; };
    /* 날아가기: 먼 곳으로 갈수록 가운데에서 조금 떠오른다 */
    G.fly = function (to, ms, done) {
      var a = Object.assign({}, C), b = { lon: to.lon === undefined ? C.lon : to.lon, lat: to.lat === undefined ? C.lat : to.lat, d: to.d || C.d, pitch: to.pitch === undefined ? G.autoPitch(to.d || C.d) : to.pitch, head: to.head || 0 }; b.lon = a.lon + wrap(b.lon - a.lon); a.head = wrap(a.head); b.head = a.head + wrap(b.head - a.head);
      var gap = Math.acos(clamp(xyz(a.lon, a.lat).dot(xyz(b.lon, b.lat)), -1, 1)), rise = Math.max(0, Math.min(1.6, gap * 1.15) - Math.max(a.d, b.d)) * (gap > .12 ? 1 : 0); if (o.calm || ms === 0) { Object.assign(C, b); fly = null; dirty = true; if (done) done(); return; }
      fly = { a: a, b: b, t: 0, T: (ms || 900 + Math.min(1500, gap * 900 + Math.abs(Math.log(a.d / b.d)) * 260)) / 1000, rise: rise, done: done };
    };
    G.stop = function () { fly = null; }; G.flying = function () { return !!fly; };
    /* 카드가 가리는 만큼 지구를 옆으로 민다(화소) */
    G.shift = function (x, y, now) { off.tx = x; off.ty = y; if (now || o.calm) { off.x = x; off.y = y; } dirty = true; };
    G.resize = function (cw, ch, dpr) { W = cw; H = ch; R.setPixelRatio(dpr); R.setSize(cw, ch, false); dirty = true; }; G.touch = function () { dirty = true; };
    G.size = function () { return [W, H]; };

    /* ───── 한 장 ───── 움직일 것이 없으면 그리지 않는다 */
    var time = 0; G.stats = { calls: 0, tris: 0, frames: 0, model: 0 };
    function ease(v, t, k) { return Math.abs(t - v) < .002 ? t : v + (t - v) * k; }
    G.frame = function (dt, before, always) {
      time += dt; if (fly) { var f = fly; f.t = Math.min(1, f.t + dt / f.T); var k = f.t * f.t * f.t * (f.t * (f.t * 6 - 15) + 10), kd = k; C.lon = mix(f.a.lon, f.b.lon, k); C.lat = mix(f.a.lat, f.b.lat, k); C.d = Math.exp(mix(Math.log(f.a.d), Math.log(f.b.d), kd)) + f.rise * Math.sin(k * PI); C.pitch = mix(f.a.pitch, f.b.pitch, k); C.head = mix(f.a.head, f.b.head, k); dirty = true; if (f.t >= 1) { fly = null; if (f.done) f.done(); } }
      var q = Math.min(1, dt * 7), v; [['uSelK', selK], ['uTint', tintK], ['uLoad', G.up ? 1 : 0], ['uPatch', patch.want && patch.n ? 1 : 0]].forEach(function (x) { v = o.calm ? x[1] : ease(U[x[0]].value, x[1], x[0] === 'uLoad' ? q * .5 : q); if (v !== U[x[0]].value) { U[x[0]].value = v; dirty = true; } });
      [[U.uFloor, skin[0]], [U.uColor, skin[1]], [U.uAtlas, skin[2]], [PU.uDim, dimK]].forEach(function (x) { v = o.calm ? x[1] : ease(x[0].value, x[1], q); if (v !== x[0].value) { x[0].value = v; dirty = true; } });
      if (Math.abs(off.x - off.tx) + Math.abs(off.y - off.ty) > .6) { off.x += (off.tx - off.x) * q; off.y += (off.ty - off.y) * q; dirty = true; } else if (off.x !== off.tx || off.y !== off.ty) { off.x = off.tx; off.y = off.ty; dirty = true; }
      if (PU.uSelI.value >= 0 && !o.calm) { PU.uT.value = time * .55 % 1; dirty = true; } else PU.uT.value = .3;
      if (!dirty && !always) return false; dirty = false; place(); patchTick(); var dpr = R.getPixelRatio(); PU.uColor.value = Math.max(U.uColor.value, U.uAtlas.value); /* 세계사와 컬러는 땅이 밝아 핀에 짙은 테를 두른다 */ PU.uS.value = mix(mix(9.5, 10.5, PU.uColor.value), mix(13, 14.5, PU.uColor.value), smooth(2.6, .5, C.d)) * dpr * (o.mobile ? .92 : 1); line.material.uniforms.a.value = mix(.2, .42, smooth(3, .7, C.d)) * (.6 + .4 * (1 - selK)) * mix(1.12, 1, U.uColor.value);
      if (before) before(C); R.info.reset(); R.clear(); R.render(scene, cam); var n = R.info.render.calls; R.clearDepth(); R.render(top, cam); G.stats.calls = R.info.render.calls; G.stats.model = R.info.render.calls - n; G.stats.tris = R.info.render.triangles; G.stats.frames++; return true;
    };
    G.place = place; G.ease = { clamp: clamp, mix: mix, smooth: smooth, wrap: wrap }; return G;
  };
})();
