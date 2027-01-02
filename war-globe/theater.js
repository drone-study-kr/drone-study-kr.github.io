/* USAN WAR GLOBE · 전역(戰域) 그리기. one-earth/globe.js 의 지구본은 한 글자도 고치지 않고 그 위(G.models)에 얹는다
   · 판     지구본에 붙는 굽은 판 한 장. 육지, 강, 두 편이 잡은 땅, 전선을 한 셰이더가 그린다. 날짜를 옮길 때 다시 굽는 것이 없어 슬라이더가 끊기지 않는다
   · 선     해안선 · 국경(LineSegments), 항로와 항공로(굵기가 있는 띠)
   · 세 층  land(판의 전선과 영역) · sea(항로) · air(lift 만큼 떠 있는 항공로와 기둥). 층마다 따로 켜고 끈다
   그리는 횟수: 판 1 + 해안선 1 + 국경 1 + 길 1 = 4 */
(function () {
  'use strict';
  var w = window, d = document, T = w.THREE, F = w.WG_FRONT, HERE = d.currentScript.src;
  var HOR = 'uniform vec3 uCam;float horizon(vec3 p){vec3 q=uCam-p;return dot(normalize(p),normalize(q));}';
  function img(u) { return new Promise(function (ok, no) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { ok(i); }; i.onerror = no; i.src = new URL(u, HERE).href; }); }

  var PATCH_V = HOR + 'varying vec2 ll;varying float vh;void main(){ll=uv;vh=horizon(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  var PATCH_F = `precision highp float;varying vec2 ll;varying float vh;
uniform sampler2D tM,tN,tE,tAw,tBw,tAf,tBf;uniform vec4 uBox,uFine;uniform float uK,uIn,uLand,uEst,uPx,uT;uniform vec3 uSkin;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
/* 가까이서만 보이는 밭과 산울타리의 결(보카주). 실제 필지가 아니라 무늬다 */
vec3 field(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(float(x),float(y)),r=c+vec2(h2(i+c),h2(i+c+19.7))*.78+.11-f;float e=max(abs(r.x+.25*r.y),abs(r.y));if(e<a){b=a;a=e;id=h2(i+c+5.3);}else if(e<b)b=e;}return vec3(id,b-a,0.);}
void main(){
  if(vh<.02||uIn<.004)discard;
  vec2 a=(ll-uBox.xy)/(uBox.zw-uBox.xy),b=(ll-uFine.xy)/(uFine.zw-uFine.xy);
  vec2 ea=min(a,1.-a)*(uBox.zw-uBox.xy),eb=min(b,1.-b)*(uFine.zw-uFine.xy);
  float edge=smoothstep(0.,1.3,min(ea.x*.66,ea.y)),fi=smoothstep(.0,.12,min(eb.x*.66,eb.y));
  vec4 m=texture2D(tM,vec2(a.x,1.-a.y));if(fi>0.)m=mix(m,texture2D(tN,vec2(b.x,1.-b.y)),fi);
  float pw=mix(texture2D(tAw,a).r,texture2D(tBw,a).r,uK),p=pw;if(fi>0.)p=mix(pw,mix(texture2D(tAf,b).r,texture2D(tBf,b).r,uK),fi);
  vec2 eu=vec2((ll.x+22.5)/45.,(67.5-ll.y)/22.5);vec3 sat=texture2D(tE,vec2(eu.x,eu.y*.5)).rgb;float re=(texture2D(tE,vec2(eu.x,eu.y*.5+.5)).r-.5)*2.,g=dot(sat,vec3(.3,.59,.11));
  float nz=n2(ll*vec2(66.,100.))*.5+(n2(ll*vec2(210.,320.))-.5)*.34*smoothstep(.0060,.0020,uPx)+(n2(ll*vec2(700.,1060.))-.5)*.24*smoothstep(.0018,.0006,uPx)-.25,near=smoothstep(.10,.022,uPx*9.);
  float la=smoothstep(.35,.65,m.r),riv=m.g;
  /* 지구본의 세 색(우주 다크 · 세계사 · 컬러)에 맞춘 바탕 */
  vec3 lD=vec3(.155,.165,.185)*(.78+.55*g),lA=vec3(.315,.270,.205)*(.74+.62*g),lC=mix(vec3(g),sat,.8)*1.05+.03;
  vec3 sD=vec3(.040,.085,.135),sA=vec3(.058,.112,.160),sC=vec3(.040,.118,.185);
  vec3 land=lD*uSkin.x+lA*uSkin.y+lC*uSkin.z,sea=sD*uSkin.x+sA*uSkin.y+sC*uSkin.z;
  land*=clamp(1.+re*1.25,.45,1.8)*(1.+nz*(.16+.20*near));
  if(near>.01){vec3 q=field(ll*vec2(46.,70.)),q2=field(ll*vec2(118.,180.)+3.);float wood=smoothstep(.56,.70,n2(ll*vec2(15.,23.)+7.));land*=mix(1.,(.86+.30*q.x)*(.93+.14*q2.x)*(.84+.16*smoothstep(.0,.09,q.y)),near*(1.-wood*.7));land=mix(land,land*vec3(.72,.86,.70),wood*near*.75);}sea*=1.+nz*.10;
  float shore=smoothstep(.02,.5,m.r);sea=mix(sea,sea*1.55+.012,shore*(1.-la)*.8);
  float fw=max(fwidth(p),1e-6),neu=m.b,hold=uLand*la*(1.-neu);
  vec3 cA=vec3(.235,.455,.720),cX=vec3(.640,.235,.190);float s=smoothstep(-fw,fw,p);
  float deep=exp(-abs(p)/max(uPx*60.,.004));                      /* 전선 가까이일수록 짙게 */
  vec3 ter=mix(cX,cA,s);float lum=dot(land,vec3(.3,.59,.11));land=mix(land,ter*(.50+1.35*lum),hold*mix(.20+.50*deep,.30+.34*deep,s));
  land=mix(land,vec3(.18,.37,.50),riv*.62);
  vec3 col=mix(sea,land,la);
  /* 전선. 사료 지도의 날은 이어진 선, 날짜 사이를 이은 [추정]은 끊어진 선 */
  float e=abs(p)/fw,line=1.-smoothstep(1.15,2.1,e),halo=1.-smoothstep(2.,5.2,e);
  float dash=smoothstep(.0,.12,abs(fract((gl_FragCoord.x+gl_FragCoord.y)/(uT*9.))-.5)-.17);line*=mix(1.,dash,uEst);
  col=mix(col,vec3(.02,.025,.04),halo*hold*.62);col=mix(col,vec3(1.,.925,.74),line*hold);
  col+=(h2(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(col,edge*uIn*smoothstep(.02,.12,vh));
}`;
  var LINE_V = HOR + 'varying float k;uniform vec4 uEdge;varying vec2 q;attribute vec2 aLL;void main(){k=smoothstep(.02,.18,horizon(position));q=aLL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  var LINE_F = 'precision highp float;varying float k;varying vec2 q;uniform vec3 c;uniform float a,uIn;uniform vec4 uBox;void main(){vec2 e=min(q-uBox.xy,uBox.zw-q);gl_FragColor=vec4(c,a*k*uIn*smoothstep(.1,1.3,min(e.x*.66,e.y)));if(gl_FragColor.a<.004)discard;}';
  /* 굵기가 있는 띠: 점마다 이웃 점을 함께 넘겨 화면에서 벌린다. aL = [앞으로 간 거리, 뜬 높이, 켜고 끄는 층, 기둥인지] */
  var RIB_V = HOR + 'attribute vec3 aN;attribute float aS;attribute vec4 aL;uniform float uLift,uW;uniform vec2 uRes,uOn;varying vec4 f;varying float k,e;vec3 up(vec3 p,float h){return p*(1.+h*uLift);}void main(){vec3 p=up(position,aL.y),n=up(aN,aL.w>.5?1.-aL.y:aL.y);vec4 A=projectionMatrix*modelViewMatrix*vec4(p,1.),B=projectionMatrix*modelViewMatrix*vec4(n,1.);vec2 a=A.xy/A.w*uRes,b=B.xy/B.w*uRes,t=b-a;float L=length(t);t=L>1e-5?t/L:vec2(1.,0.);t*=aL.w>.5&&aL.y>.5?-1.:1.;float on=aL.z<.5?uOn.x:uOn.y;k=smoothstep(.02,.18,horizon(position))*on;f=aL;float sg=sign(aS);e=abs(aS)>1.5?-sg:sg;float ww=uW*(aL.w>.5?.45:1.);A.xy+=vec2(-t.y,t.x)*sg*ww/uRes*A.w;if(k<.01)A=vec4(2.,2.,2.,1.);gl_Position=A;}';
  var RIB_F = 'precision highp float;varying vec4 f;varying float k,e;uniform float uT,uIn,uD;uniform vec3 cS,cA;void main(){float w=fwidth(e),s=1.-smoothstep(1.-w*1.4,1.,abs(e)),g;if(f.w>.5)g=.5;else{float q=fract(f.x/uD-uT);g=.22+.78*smoothstep(0.,.08,q)*(1.-smoothstep(.50,.60,q));}gl_FragColor=vec4(f.z<.5?cS:cA,s*g*k*uIn*.95);if(gl_FragColor.a<.004)discard;}';

  w.WG_THEATER = function (o) {
    /* o: { globe, th(theater-west.json), front(WG_FRONT.make), routes, mobile, calm } */
    var G = o.globe, R = G.renderer, TH = o.th, FR = o.front, K = TH.k, group = new T.Group(), cams = { value: new T.Vector3() }, uIn = { value: 0 }, box = new T.Vector4().fromArray(TH.box), A = { on: false, want: 0, layers: { land: 1, sea: 1, air: 1 }, lay: { land: 1, sea: 1, air: 1 }, day: 0 };
    group.visible = false; G.models.add(group);
    var land = TH.land.map(function (a) { return F.unpack(a, K); }), riv = TH.rivers.map(function (a) { return [a[0], F.unpack(a, K, 1)]; }), bor = TH.border.map(function (a) { return F.unpack(a, K); }), neu = TH.neutral.map(function (a) { return F.unpack(a, K); }); A.landPolys = land;
    /* 육지(R) · 강(G) · 중립국(B) 그림. 전역 전체 한 장, 노르망디 한 장 */
    function mask(b, W) {
      var H = Math.round(W * (b[3] - b[1]) / (b[2] - b[0]) / F.CX), c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), sx = W / (b[2] - b[0]), sy = H / (b[3] - b[1]); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      function path(L) { L.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo']((p[0] - b[0]) * sx, (b[3] - p[1]) * sy); }); }
      x.fillStyle = '#f00'; x.beginPath(); land.forEach(function (L) { path(L); x.closePath(); }); x.fill('evenodd'); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#00f'; x.beginPath(); neu.forEach(function (L) { path(L); x.closePath(); }); x.fill();
      x.strokeStyle = '#0f0'; x.lineJoin = 'round'; riv.forEach(function (r) { x.lineWidth = Math.max(1, sx * (r[0] === 1 ? .0105 : .006)); x.beginPath(); path(r[1]); x.stroke(); });
      var t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = o.mobile ? 4 : 8; return t;
    }
    var one = new T.DataTexture(new Uint8Array([40, 44, 50, 255]), 1, 1); one.needsUpdate = true;
    var U = { uCam: cams, tM: { value: mask(TH.box, o.mobile ? 2048 : 4096) }, tN: { value: mask(TH.fine, o.mobile ? 1536 : 2048) }, tE: { value: one }, tAw: { value: null }, tBw: { value: null }, tAf: { value: null }, tBf: { value: null }, uBox: { value: box }, uFine: { value: new T.Vector4().fromArray(TH.fine) }, uK: { value: 0 }, uIn: uIn, uLand: { value: 1 }, uEst: { value: 0 }, uPx: { value: .001 }, uT: { value: 1 }, uSkin: { value: new T.Vector3(0, 1, 0) } };
    var nx = 96, ny = 40, P = [], UV = [], I = [], v = new T.Vector3(); for (var j = 0; j <= ny; j++) for (var i = 0; i <= nx; i++) { var lo = TH.box[0] + (TH.box[2] - TH.box[0]) * i / nx, la = TH.box[1] + (TH.box[3] - TH.box[1]) * j / ny; G.xyz(lo, la, 1, v); P.push(v.x, v.y, v.z); UV.push(lo, la); if (i < nx && j < ny) { var q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); pg.setIndex(I);
    function add(m, n) { m.renderOrder = n; m.frustumCulled = false; group.add(m); return m; }
    add(new T.Mesh(pg, new T.ShaderMaterial({ uniforms: U, vertexShader: PATCH_V, fragmentShader: PATCH_F, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })), 1);
    /* 지구본의 8K 조각에서 이 둘레 두 장만 빌려 땅의 결과 높낮이를 얹는다. 위 반쪽은 색, 아래 반쪽은 음영 */
    Promise.all([img('../assets/earth-tiles/7-1.webp'), img('../assets/earth-tiles/8-1.webp')]).then(function (a) { var c = d.createElement('canvas'); c.width = 1024; c.height = 1024; var x = c.getContext('2d'); a.forEach(function (m, n) { x.drawImage(m, 0, 0, 512, 1024, n * 512, 0, 512, 1024); }); var t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; U.tE.value = t; G.touch(); }, function () { });
    function lines(L, skipEdge) { var P = [], Q = [], a = new T.Vector3(), b = new T.Vector3(), B = TH.clip; function rim(p, q) { return Math.abs(p[0] - B[0]) < 1e-3 && Math.abs(q[0] - B[0]) < 1e-3 || Math.abs(p[0] - B[2]) < 1e-3 && Math.abs(q[0] - B[2]) < 1e-3 || Math.abs(p[1] - B[1]) < 1e-3 && Math.abs(q[1] - B[1]) < 1e-3 || Math.abs(p[1] - B[3]) < 1e-3 && Math.abs(q[1] - B[3]) < 1e-3; } L.forEach(function (R) { for (var i = 1; i < R.length; i++) { var p = R[i - 1], q = R[i]; if (skipEdge && rim(p, q)) continue; G.xyz(p[0], p[1], 1, a); G.xyz(q[0], q[1], 1, b); P.push(a.x, a.y, a.z, b.x, b.y, b.z); Q.push(p[0], p[1], q[0], q[1]); } }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aLL', new T.Float32BufferAttribute(Q, 2)); return g; }
    function lmat(c, a) { return new T.ShaderMaterial({ uniforms: { uCam: cams, uIn: uIn, uBox: { value: box }, c: { value: new T.Color(c) }, a: { value: a } }, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthTest: false, depthWrite: false }); }
    var bl = add(new T.LineSegments(lines(bor), lmat('#e9dcc0', .26)), 2), cl = add(new T.LineSegments(lines(land, true), lmat('#f0e3c0', .72)), 3);

    /* ───── 길 ───── */
    var RU = { uCam: cams, uIn: uIn, uT: { value: 0 }, uLift: { value: .01 }, uW: { value: 2 }, uRes: { value: new T.Vector2(1, 1) }, uOn: { value: new T.Vector2(1, 1) }, uD: { value: .01 }, cS: { value: new T.Color(.48, .80, .93) }, cA: { value: new T.Color(.98, .90, .62) } }, rib = null, ribKey = '';
    function spline(L) { var C = new T.CatmullRomCurve3(L.map(function (p) { return new T.Vector3(p[0], p[1], 0); }), false, 'centripetal'); return C.getPoints(Math.max(24, L.length * 12)); }
    function routes(day) {
      var L = o.routes.filter(function (r) { return day >= r.from - 1e-6 && day <= r.to + 1e-6; }), k = L.map(function (r) { return r.id; }).join(); if (k === ribKey) return; ribKey = k; if (rib) { group.remove(rib); rib.geometry.dispose(); rib = null; } if (!L.length) return;
      var P = [], N = [], S = [], X = [], I = [], n = 0, a = new T.Vector3(), b = new T.Vector3();
      function quad(p, q, l0, l1, h0, h1, ly, st) { [[p, q, 1, l0, h0], [p, q, -1, l0, h0], [q, p, -2, l1, h1], [q, p, 2, l1, h1]].forEach(function (z) { P.push(z[0].x, z[0].y, z[0].z); N.push(z[1].x, z[1].y, z[1].z); S.push(st && z[4] > .5 ? -z[2] : z[2]); X.push(z[3], z[4], ly, st); }); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4; }
      L.forEach(function (r) { var C = spline(r.ll), at = 0, ly = r.layer === 'air' ? 1 : 0, m = C.length - 1; for (var i = 1; i <= m; i++) { a = G.xyz(C[i - 1].x, C[i - 1].y); b = G.xyz(C[i].x, C[i].y); var e = a.distanceTo(b); quad(a, b, at, at + e, r.lift ? 1 : 0, r.lift ? 1 : 0, ly, 0); at += e; } if (r.lift) [.25, .5, .75].forEach(function (t) { var c = C[Math.round(m * t)], p = G.xyz(c.x, c.y); quad(p, p.clone(), 0, 0, 0, 1, ly, 1); }); });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aN', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 1)); g.setAttribute('aL', new T.Float32BufferAttribute(X, 4)); g.setIndex(I);
      routes.m = routes.m || new T.ShaderMaterial({ uniforms: RU, vertexShader: RIB_V, fragmentShader: RIB_F, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }); rib = add(new T.Mesh(g, routes.m), 4);
    }

    /* ───── 날짜 ───── 거리 그림은 처음 쓸 때 한 번 셈해 텍스처로 둔다(날마다 2장) */
    var tx = {}; function sdf(i, which) { var id = i + which; if (tx[id]) return tx[id]; var g = FR.G[which], a = FR.grid(i, which), h = new Uint16Array(a.length); for (var n = 0; n < a.length; n++) h[n] = T.DataUtils.toHalfFloat(a[n]); var t = new T.DataTexture(h, g.w, g.h, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 2; t.needsUpdate = true; return tx[id] = t; }
    A.setDay = function (day) { A.day = day; var s = FR.span(day); U.tAw.value = sdf(s.a, 'wide'); U.tBw.value = sdf(s.b, 'wide'); U.tAf.value = sdf(s.a, 'fine'); U.tBf.value = sdf(s.b, 'fine'); U.uK.value = s.k; U.uEst.value = s.est ? 1 : 0; routes(day); G.touch(); return s; };
    /* 쉬는 틈에 나머지 날짜를 미리 셈한다 */
    A.warm = function () { var q = []; FR.keys.forEach(function (_, i) { q.push([i, 'fine'], [i, 'wide']); }); (function go() { if (!q.length || !A.on) return; var z = q.shift(); sdf(z[0], z[1]); (w.requestIdleCallback || function (f) { setTimeout(f, 30); })(go, { timeout: 900 }); })(); };
    A.show = function (on) { A.on = on; A.want = on ? 1 : 0; if (on) group.visible = true; G.touch(); };
    A.layer = function (k, on) { A.layers[k] = on ? 1 : 0; G.touch(); }; A.skin = function (k) { A.sk = { dark: [1, 0, 0], atlas: [0, 1, 0], color: [0, 0, 1] }[k] || [0, 1, 0]; G.touch(); }; A.skin('atlas');
    A.lift = function () { return RU.uLift.value; }; A.moving = function () { return !o.calm && A.on && uIn.value > .5 && !!rib && (A.lay.sea > .01 || A.lay.air > .01); };
    var t0 = 0; A.place = function (C, dt) {
      if (!group.visible) return; var k = o.calm ? 1 : Math.min(1, (dt || .016) * 6), v = uIn.value + ((A.want * G.ease.smooth(1.5, .7, C.d)) - uIn.value) * k; uIn.value = Math.abs(v - A.want) < .004 ? A.want : v; if (!A.want && uIn.value < .004) { uIn.value = 0; group.visible = false; return; }
      for (var q in A.lay) { var z = A.lay[q] + (A.layers[q] - A.lay[q]) * k; A.lay[q] = Math.abs(z - A.layers[q]) < .004 ? A.layers[q] : z; if (A.lay[q] !== A.layers[q]) G.touch(); } if (uIn.value !== A.want && C.d < .7) G.touch();
      var S = U.uSkin.value, s = A.sk; S.x += (s[0] - S.x) * k; S.y += (s[1] - S.y) * k; S.z += (s[2] - S.z) * k; if (Math.abs(S.x - s[0]) + Math.abs(S.y - s[1]) + Math.abs(S.z - s[2]) < .01) S.set(s[0], s[1], s[2]); else G.touch();
      var sz = G.size(), dpr = R.getPixelRatio(); cams.value.copy(G.cam.position); U.uLand.value = A.lay.land; U.uPx.value = 2 * C.d * Math.tan(G.FOV * Math.PI / 360) / sz[1] * 57.3; U.uT.value = dpr; RU.uRes.value.set(sz[0], sz[1]); RU.uW.value = o.mobile ? 3.8 : 4.6; RU.uOn.value.set(A.lay.sea, A.lay.air); RU.uLift.value = C.d * .115; RU.uD.value = C.d * .085; t0 += dt || 0; RU.uT.value = o.calm ? 0 : t0 * .55 % 1; bl.material.uniforms.a.value = .30 * G.ease.smooth(.05, .12, C.d);
    };
    A.coast = cl; return A;
  };
})();
