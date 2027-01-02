/* One Earth 박물관 · 지구본 위의 모형 14점 (세계 10대 유적 + 판테온 · 에펠탑 + 백경 · 노틸러스호)
   유적 10점은 assets/monuments/aaa, 명작은 assets/literary-assets 의 것을 museum-lobby/exhibit-worker.js 가, 판테온과 에펠탑은 construct-sites.js 의 것을 construct-worker.js 가 지어 보내 준 덩어리를 그대로 쓴다
   · 먼 모습 14점을 한 덩어리로 합쳐 그리기 2번(몸체 1 + 나뭇잎 1)에 모두 그린다. 모형마다의 자리와 크기는 uM[N], 재질 값은 tPar(7 × 48N칸), 무늬는 그림 배열 한 벌
   · 짓는 모습 X.alt(id) 가 덩어리를 돌려주면(construct.js) 그 모형 자리에 그것을 대신 세운다. 자리, 크기, 기울기는 똑같이 정한다
   · 가까운 모습 고른 한 점만 따로 지어 1~2번에 그린다. 그동안 그 모형은 먼 덩어리에서 빠진다
   · 그늘과 스포트라이트의 그림자: 먼 모습은 꼭짓점에 미리 셈해 두고, 가까운 모습은 3D 격자(tVol)에서 읽는다
   · 세우는 법 좌표 위에만 세운다. 멀리서는 정수리만 보이지 않게 보는 쪽으로 몸을 기울이고, 다가가면 땅에 똑바로 선다. 겹치면 차례가 뒤인 모형이 물러나고 그 자리에는 핀이 남는다 */
(function () {
  'use strict';
  var w = window, T = w.THREE, d = document, PI = Math.PI, HERE = d.currentScript.src, WORK = '../museum-lobby/exhibit-worker.js?v=2', BUILD = '../museum-lobby/exhibit-build.js?v=2', CWORK = 'construct-worker.js?v=2', CBUILD = 'construct-build.js?v=2', CON = { pantheon: 1, eiffel: 1 }, FORCE = (/[?&]lod=([01])\b/.exec(location.search) || [])[1];
  var V_HEAD = '#ifdef OE_BATCH\nuniform mat4 uM[OE_N];attribute vec4 aX;flat varying float vRow;varying vec2 vBake;flat varying vec3 vSun;mat3 oeR;\n#else\nuniform vec3 uSunL;flat varying vec3 vSun;\n#endif\n#ifdef OE_BUILD\nattribute vec4 aW,aA,aS;uniform float uT,uDrop,uK0;uniform vec4 uK;varying vec3 vW;varying vec2 vBake;\n#endif\nattribute vec4 aTint;attribute float aMat;varying vec4 vTint;varying vec3 vL;varying vec3 vNL;flat varying float vMat;\n';
  var V_NORM = '#ifdef OE_BATCH\noeR=mat3(uM[int(aX.x+.5)]);float oeS=length(oeR[0]);objectNormal=oeR*objectNormal/max(oeS,1e-9);vRow=aX.x*48.;vBake=aX.yz/255.;vSun=normalize((viewMatrix*vec4(oeR*vec3(.46,.68,.57),0.)).xyz);\n#else\nvSun=normalize(normalMatrix*uSunL);vL=position;\n#endif\n';
  var V_POS = 'vL=position;vNL=normal;vTint=aTint;vMat=aMat;\n#ifdef OE_BATCH\ntransformed=(uM[int(aX.x+.5)]*vec4(position,1.)).xyz;vMat+=vRow;\n#endif\n#ifdef OE_BUILD\n{vec2 w=aW.xy*(255./254.);float e=clamp((uT-w.x)*46.,0.,1.);transformed.y+=uDrop*aW.z*(1.-e)*(1.-e);vW=vec3(w,e);vBake=vec2(dot(aA,uK),dot(aS,uK))+uK0;}\n#endif\n';
  var F_HEAD = ['uniform sampler2DArray tA,tN;uniform sampler2D tMac,tPar;uniform float uShow,uTop;varying vec4 vTint;varying vec3 vL;varying vec3 vNL;flat varying float vMat;flat varying vec3 vSun;vec4 P0,P1,P2,P3,P4,P5,P6;float aaAO,aaTA,aaVis;vec4 aaNR;float aaMoss,aaD;',
    '#ifdef OE_BUILD', 'uniform float uT,uHot;varying vec3 vW;varying vec2 vBake;float aaVol(vec3 p,vec3 n){return vBake.x;}float aaSun(vec3 p,vec3 n){return vBake.y;}', '#elif defined(OE_BATCH)', 'flat varying float vRow;varying vec2 vBake;float aaVol(vec3 p,vec3 n){return vBake.x;}float aaSun(vec3 p,vec3 n){return vBake.y;}', '#else',
    'uniform sampler3D tVol;uniform vec3 uMin,uInv;uniform float uCell;float aaOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}',
    'float aaVol(vec3 p,vec3 n){float c=uCell;float o=aaOcc(p+n*c*1.5,0.)*.26+aaOcc(p+n*c*3.2,1.)*.30+aaOcc(p+n*c*6.5,2.)*.30+aaOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34;return clamp(1.-o*1.05,0.,1.);}',
    'float aaSun(vec3 p,vec3 n){return smoothstep(.08,.92,texture(tVol,(p+n*uCell*1.7-uMin)*uInv).g);}', '#endif\n'].join('\n');
  var F_MAP = ['#ifdef OE_BUILD', 'if(uT<vW.x-.0006||uT>=vW.y-.0006)discard;', '#endif', 'vec3 aaN=normalize(vNL);', '#ifdef DOUBLE_SIDED', 'if(!gl_FrontFacing)aaN=-aaN;', '#endif', '#ifdef AA_LEAF',
    'vec4 aaT=texture2D(map,vMapUv);diffuseColor*=aaT;diffuseColor.rgb*=vTint.rgb*1.992;diffuseColor.a=(diffuseColor.a-.45)/max(fwidth(diffuseColor.a),.0001)+.5;if(diffuseColor.a<.5)discard;diffuseColor.a=1.;P0=vec4(1.,1.,1.,0.);P5=vec4(0.,1.,.6,0.);P6=vec4(0.,.45,0.,1.);aaTA=1.;aaNR=vec4(.5,.5,.92,0.);aaAO=mix(1.,aaVol(vL,normalize(aaN+vec3(0.,.8,0.))),.7);', '#else',
    'int aaI=int(vMat+.5);P0=texelFetch(tPar,ivec2(0,aaI),0);P1=texelFetch(tPar,ivec2(1,aaI),0);P2=texelFetch(tPar,ivec2(2,aaI),0);P3=texelFetch(tPar,ivec2(3,aaI),0);P4=texelFetch(tPar,ivec2(4,aaI),0);P5=texelFetch(tPar,ivec2(5,aaI),0);P6=texelFetch(tPar,ivec2(6,aaI),0);',
    'vec3 aaU=vec3(vMapUv,P5.w);vec4 aaT=texture(tA,aaU);aaNR=texture(tN,aaU);diffuseColor.rgb*=aaT.rgb*P0.rgb;aaTA=mix(vTint.a,1.,P6.x);aaAO=mix(1.,aaVol(vL,aaN),P5.y)*aaTA;diffuseColor.rgb*=vTint.rgb*1.992;',
    'vec3 aaM=texture2D(tMac,vMapUv*P1.x).rgb;float aaUp=max(aaN.y,0.);diffuseColor.rgb*=1.+(aaM.r-.5)*2.*P1.y;',
    '#ifndef OE_BATCH', 'float aaS=texture2D(tMac,vec2(vMapUv.x*P1.x*2.7+.37,vMapUv.y*P1.x*.34)).g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*P2.rgb,smoothstep(.5,.82,aaS)*P1.z*(1.-aaUp));', '#endif',
    'diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.50,.43,.36),vec3(1.),smoothstep(.05,.85,aaAO)),P1.w);aaMoss=smoothstep(.52,.74,aaM.b+aaUp*.17+(1.-aaAO)*.22-(1.-P2.w)*.5)*step(.001,P2.w);diffuseColor.rgb=mix(diffuseColor.rgb,P3.rgb*(.45+1.1*aaT.g),aaMoss*.82);',
    'aaD=P3.w*smoothstep(.55,.95,aaUp)*(.4+.6*aaM.g);diffuseColor.rgb=mix(diffuseColor.rgb,P4.rgb*(.7+.5*aaT.g),aaD);',
    'if(P6.x>.5){float fo=1.-vTint.a;float q=texture2D(tMac,vL.xz*.17).g*.5+texture2D(tMac,vL.xz*.53+.4).b*.5;float lace=1.-abs(q*2.-1.)*2.2;float k=smoothstep(1.02-fo*.95,1.3-fo*.95,lace*.55+q*.62+fo*.12)*step(.02,fo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.66,.69),k*.9);aaD=k;}', '#endif'].join('\n');
  var F_NRM = '{vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv);vec3 a=cross(q1,normal),b=cross(normal,q0);vec3 Tt=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float dt=max(dot(Tt,Tt),dot(B,B));float sc=dt==0.?0.:inversesqrt(dt);vec2 xy=(aaNR.xy*2.-1.)*P5.x*(1.-aaMoss*.4);vec3 m=vec3(xy,sqrt(max(.05,1.-dot(xy,xy))));normal=normalize(-Tt*sc*m.x-B*sc*m.y+normal*m.z);}';
  /* 빛: 오른쪽 위의 해 하나(그림자는 격자에서), 하늘, 땅에서 되비친 빛 */
  var F_LIT = ['reflectedLight.indirectDiffuse*=aaAO*(.35+.65*aaAO);reflectedLight.indirectSpecular*=clamp(pow(max(dot(normal,geometryViewDir),0.)+aaAO,exp2(-16.*material.roughness-1.))-1.+aaAO,0.,1.)*P5.z;',
    '{float vis=mix(1.,aaSun(vL,aaN),step(.01,P5.y))*mix(.7,1.,aaTA);directLight.visible=true;directLight.direction=vSun;directLight.color=vec3(1.,.93,.81)*4.3*vis;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);reflectedLight.directDiffuse+=vec3(1.,.93,.81)*4.3*vis*P6.y*max(0.,-dot(normal,vSun))*diffuseColor.rgb*.32;',
    'float up=.5-.5*aaN.y;reflectedLight.indirectDiffuse+=vec3(.13,.15,.20)*diffuseColor.rgb*(.25+.75*up)*aaAO;}'].join('\n');

  w.OE_MODELS = function (o) {
    /* o: { globe, items:[{ id, lat, lon }](차례 = 겹칠 때 먼저 서는 차례), mobile, calm, tier() } */
    var G = o.globe, N = o.items.length, size = o.mobile ? 128 : 256, LAY = 84, white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), X = { ready: 0, error: '', items: [], near: null }; white.needsUpdate = true;
    function arr(srgb) { var t = new T.DataArrayTexture(new Uint8Array(size * size * 4 * LAY), size, size, LAY); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = o.mobile ? 2 : 6; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
    var A = arr(true), B = arr(false), used = {}, top = 0, par = new Float32Array(28 * 48 * N), parT = new T.DataTexture(par, 7, 48 * N, T.RGBAFormat, T.FloatType), leafMap = null, uM = []; for (var i = 0; i < N; i++) uM.push(new T.Matrix4().makeScale(0, 0, 0));
    var C = { tA: { value: A }, tN: { value: B }, tMac: { value: white }, tPar: { value: parT }, uM: { value: uM } };
    /* 하늘빛: 위는 푸른 하늘, 아래는 어두운 땅 */
    (function () { var s = new T.Scene(), g = new T.SphereGeometry(5, 24, 16), c = [], p = g.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i) / 5, k = Math.max(0, y), q = new T.Color().setRGB(.16, .18, .22).lerp(new T.Color().setRGB(.62, .78, 1.1), Math.pow(k, .6)); if (y > .55 && p.getX(i) > 0) q.add(new T.Color(1.6, 1.4, 1.1)); c.push(q.r, q.g, q.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); var m = new T.PMREMGenerator(G.renderer); G.models.environment = m.fromScene(s, .04).texture; G.models.environmentIntensity = .85; m.dispose(); })();

    function material(leaf, batch, U, con) {
      var m = new T.MeshStandardMaterial({ map: leaf && leafMap || white, roughness: 1, metalness: 0, side: T.DoubleSide }); if (leaf) m.defines.AA_LEAF = 1; if (batch) { m.defines.OE_BATCH = 1; m.defines.OE_N = N; } if (con) m.defines.OE_BUILD = 1;
      m.onBeforeCompile = function (h) { Object.assign(h.uniforms, C, U); h.vertexShader = V_HEAD + h.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + V_NORM).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V_POS);
        h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + F_HEAD).replace('#include <map_fragment>', F_MAP).replace('#include <alphatest_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(aaNR.b*P6.w,.95,max(aaMoss,aaD)),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(P0.a*aaNR.a*(1.-aaD),0.,1.);').replace('#include <normal_fragment_maps>', leaf ? '' : F_NRM).replace('#include <aomap_fragment>', F_LIT).replace('#include <emissivemap_fragment>', (leaf ? '' : 'totalEmissiveRadiance+=aaT.rgb*aaT.rgb*P0.rgb*P4.w*P6.z;') + (con ? '\ntotalEmissiveRadiance+=vec3(1.,.62,.2)*(1.-vW.z)*uHot*.5;' : '')); };
      m.customProgramCacheKey = function () { return 'oe-' + (leaf ? 'leaf' : 'body') + (batch ? '-batch' : con ? '-con' : ''); }; return m;
    }

    /* ───── 먼 덩어리 ───── 모형이 도착할 때마다 뒤에 이어 붙인다 */
    function Batch(leaf) {
      var S = { nv: 0, ni: 0, cv: 0, ci: 0 }, mesh = null, D = {};
      S.add = function (g, k, bake) {
        var nv = g.n.length / 4, ni = g.i.length; if (S.nv + nv > S.cv || S.ni + ni > S.ci) { S.cv = Math.max(S.nv + nv, Math.ceil(S.cv * 1.6), leaf ? 30000 : 120000); S.ci = Math.max(S.ni + ni, Math.ceil(S.ci * 1.6), leaf ? 45000 : 330000); var Z = { p: new Float32Array(S.cv * 3), n: new Int16Array(S.cv * 4), u: new Float32Array(S.cv * 2), c: new Uint8Array(S.cv * 4), x: new Uint8Array(S.cv * 4), i: new Uint32Array(S.ci) }; for (var q in D) Z[q].set(D[q]); D = Z; }
        D.p.set(g.p, S.nv * 3); D.n.set(g.n, S.nv * 4); D.u.set(g.u, S.nv * 2); D.c.set(g.c, S.nv * 4); for (var v = 0; v < nv; v++) { D.x[(S.nv + v) * 4] = k; D.x[(S.nv + v) * 4 + 1] = bake[v * 2]; D.x[(S.nv + v) * 4 + 2] = bake[v * 2 + 1]; } for (var j = 0; j < ni; j++) D.i[S.ni + j] = S.nv + g.i[j]; S.nv += nv; S.ni += ni;
        var b = new T.BufferGeometry(), ib = new T.InterleavedBuffer(D.n, 4); b.setAttribute('position', new T.BufferAttribute(D.p, 3)); b.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 0, true)); b.setAttribute('aMat', new T.InterleavedBufferAttribute(ib, 1, 3)); b.setAttribute('uv', new T.BufferAttribute(D.u, 2)); b.setAttribute('aTint', new T.BufferAttribute(D.c, 4, true)); b.setAttribute('aX', new T.BufferAttribute(D.x, 4)); b.setIndex(new T.BufferAttribute(D.i, 1)); b.setDrawRange(0, S.ni);
        if (!mesh) { mesh = new T.Mesh(b, material(leaf, true, {})); mesh.frustumCulled = false; G.models.add(mesh); S.mesh = mesh; } else { mesh.geometry.dispose(); mesh.geometry = b; } if (leaf && leafMap) { mesh.material.map = leafMap; mesh.material.needsUpdate = true; } G.touch();
      }; return S;
    }
    var body = Batch(false), leaf = Batch(true);
    /* 꼭짓점마다 그늘과 해를 미리 셈한다. 셰이더(aaVol · aaSun)와 같은 식을 격자에서 바로 읽는다 */
    function bake(g, v) {
      var D = v.spot.data, a = v.spot.w, b = v.spot.h, c = v.spot.d, n = g.n.length / 4, out = new Uint8Array(n * 2), cs = v.cell; function at(x, y, z, q, r) { var i = Math.round((x - v.min[0]) * v.inv[0] * a - .5), j = Math.round((y - v.min[1]) * v.inv[1] * b - .5), k = Math.round((z - v.min[2]) * v.inv[2] * c - .5); if (!r) { if (i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= c) return q ? 255 : 0; return D[(i + a * (j + b * k)) * 2 + q]; } var s = 0; for (var e = 0; e < 7; e++) s += at2(i + (e === 1 ? r : e === 2 ? -r : 0), j + (e === 3 ? r : e === 4 ? -r : 0), k + (e === 5 ? r : e === 6 ? -r : 0), q); return s / 7; } function at2(i, j, k, q) { return i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= c ? (q ? 255 : 0) : D[(i + a * (j + b * k)) * 2 + q]; }
      for (var i = 0; i < n; i++) { var x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], nx = g.n[i * 4] / 32767, ny = g.n[i * 4 + 1] / 32767, nz = g.n[i * 4 + 2] / 32767, oc = at(x + nx * cs * 1.6, y + ny * cs * 1.6, z + nz * cs * 1.6, 0) * .26 + at(x + nx * cs * 3.4, y + ny * cs * 3.4, z + nz * cs * 3.4, 0, 1) * .34 + at(x + nx * cs * 7, y + (ny + .3) * cs * 7, z + nz * cs * 7, 0, 3) * .46; out[i * 2] = Math.max(0, 255 - oc * 1.05); out[i * 2 + 1] = at(x + nx * cs * 1.9, y + ny * cs * 1.9, z + nz * cs * 1.9, 1, 1); } return out;
    }

    /* ───── 작업자 ───── 유적은 여럿이 나눠 짓고 명작은 하나가 맡는다. 작업자를 못 쓰는 브라우저는 화면 쪽에서 한 점씩 짓는다 */
    var lanes = [], local = {}; function Lane(kind) { var L = { kind: kind, q: [], first: true }; function fall() { if (L.local) return; L.local = true; if (L.busy) { L.q.unshift(L.busy); L.busy = null; } pump(L); } try { L.w = new Worker(new URL(kind === 'con' ? CWORK : WORK, HERE), { type: 'module' }); L.w.onmessage = function (e) { if (e.data.hello) { L.up = true; return; } done(L, e.data); }; L.w.onerror = function (e) { if (e.preventDefault) e.preventDefault(); if (!L.up) fall(); else done(L, { id: L.busy ? L.busy.q.id || L.busy.q.build : kind, error: e.message || 'worker' }); }; } catch (e) { L.local = true; } lanes.push(L); return L; }
    function pump(L) { if (L.busy || !L.q.length) return; var j = L.q.shift(); L.busy = j; if (L.local) { var src = L.kind === 'con' ? CBUILD : BUILD; (local[src] || (local[src] = import(new URL(src, HERE).href))).then(function (m) { setTimeout(function () { var r; try { r = m.job(j.q).res; } catch (e) { r = { id: j.q.id, error: String(e && e.stack || e) }; } done(L, r); }, 30); }, function (e) { done(L, { id: j.q.id, error: String(e) }); }); return; } L.w.postMessage(j.q); }
    function done(L, r) { var j = L.busy; L.busy = null; if (r.error) { X.error = r.id + ': ' + r.error; console.warn('one-earth model ' + X.error); } else try { j.cb(r); } catch (e) { X.error = String(e); console.warn('one-earth model: ' + e); } if (j.end) j.end(); pump(L); }
    function ask(e, lods, extra, cb, end) { var kind = e.con ? 'con' : e.lit ? 'lit' : 'mon', L = lanes.filter(function (l) { return l.kind === kind; }).sort(function (a, b) { return (e.lane === b) - (e.lane === a) || a.q.length + !!a.busy - b.q.length - !!b.busy; })[0]; e.lane = L; L.q.push({ q: Object.assign({ id: e.id, lods: lods, size: size, res: o.mobile ? .78 : 1 }, extra), cb: cb, end: end }); pump(L); }
    /* 짓는 모습 한 점을 부탁한다. 답은 construct-build.js 의 job({ build }) */
    X.build = function (id, lod, cb, end) { var L = lanes.filter(function (l) { return l.kind === 'con'; })[0]; L.q.push({ q: { build: id, lod: lod, size: size, res: o.mobile ? .78 : 1 }, cb: cb, end: end }); pump(L); };
    X.material = function (isLeaf, U) { return material(isLeaf, false, U, true); };
    X.table = function (r) { sheets(r, ''); var P = new Float32Array(28 * 48), t; for (var i in r.mats) { P.set(r.mats[i].p, +i * 28); P[+i * 28 + 23] = used[r.mats[i].t] || 0; } t = new T.DataTexture(P, 7, 48, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
    function sheets(r, pre) {
      if (r.macro && C.tMac.value === white) { var t = new T.DataTexture(r.macro, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; C.tMac.value = t; }
      if (r.leaf && !leafMap) { leafMap = new T.DataTexture(r.leaf.data, r.leaf.w, r.leaf.h); leafMap.flipY = true; leafMap.colorSpace = T.SRGBColorSpace; leafMap.magFilter = T.LinearFilter; leafMap.minFilter = T.LinearMipmapLinearFilter; leafMap.generateMipmaps = true; leafMap.wrapS = leafMap.wrapT = T.RepeatWrapping; leafMap.anisotropy = 4; leafMap.needsUpdate = true; if (leaf.mesh) { leaf.mesh.material.map = leafMap; leaf.mesh.material.needsUpdate = true; } }
      r.tex.forEach(function (x) { var k = pre + x.n; if (k in used) return; if (top >= LAY) throw new Error('그림 층이 모자람'); used[k] = top; [[A, x.a], [B, x.b]].forEach(function (q) { q[0].image.data.set(q[1], top * size * size * 4); q[0].addLayerUpdate(top); q[0].needsUpdate = true; }); top++; });
    }
    function rows(e, r) { var pre = e.lit ? 'lit|' : ''; sheets(r, pre);
      for (var i in r.mats) { var m = r.mats[i], at = (e.n * 48 + +i) * 28; par.set(m.p, at); par[at + 23] = used[pre + m.t] || 0; } parT.needsUpdate = true;
    }

    /* ───── 열네 점 ───── */
    var left = o.items.length; o.items.forEach(function (q, n) { var e = { id: q.id, n: n, lat: q.lat, lon: q.lon, lit: q.id === 'moby-dick' || q.id === 'nautilus', con: !!CON[q.id], at: G.xyz(q.lon, q.lat), k: 0, want: 0, m: new T.Matrix4(), obj: null, used: 0, tris: 0 }; X.items.push(e); X[q.id] = e; });
    X.start = function () {
      var c = G.cam.position; Lane('lit'); Lane('con'); for (var i = 0; i < (o.mobile ? 2 : 3); i++) Lane('mon');
      X.items.slice().sort(function (a, b) { return b.at.dot(c) - a.at.dot(c); }).forEach(function (e) { ask(e, [2], { vol: true, macro: !e.lit && !e.con, leaf: !e.lit && !e.con }, function (r) { rows(e, r); e.R = r.R; e.bottom = r.bottom; e.top = r.top; e.ms = r.ms; for (var k in r.lods[2]) { var g = r.lods[2][k]; e.tris += g.i.length / 3; (k === 'leaf' ? leaf : body).add(g, e.n, bake(g, r.vol)); } e.on = true; e.born = performance.now(); }, function () { left--; X.ready = o.items.length - left; if (X.onready) X.onready(e); G.touch(); }); });
    };

    /* ───── 가까운 모습 ───── 고른 것 하나만 */
    function near(e, l) {
      if (e.con || e.busy || e.obj && e.lod <= l) return; e.busy = true; ask(e, [l], { vol: true, macro: false }, function (r) {
        rows(e, r); drop(X.near); drop(e); var v = r.vol, v3 = function (a) { return { value: new T.Vector3(a[0], a[1], a[2]) }; }, t = new T.Data3DTexture(v.spot.data, v.spot.w, v.spot.h, v.spot.d); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true;
        var U = { tVol: { value: t }, uMin: v3(v.min), uInv: v3(v.inv), uCell: { value: v.cell }, uSunL: { value: new T.Vector3(.46, .68, .57).normalize() } }, P = new Float32Array(par.buffer.slice(e.n * 48 * 112, (e.n + 1) * 48 * 112)), pt = new T.DataTexture(P, 7, 48, T.RGBAFormat, T.FloatType); pt.needsUpdate = true; U.tPar = { value: pt };
        var O = new T.Group(); O.matrixAutoUpdate = false; e.draws = 0; e.ntris = 0; var two = r.lods[l]; for (var k in two) { var g = two[k], q = new T.BufferGeometry(), ib = new T.InterleavedBuffer(g.n, 4); q.setAttribute('position', new T.BufferAttribute(g.p, 3)); q.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 0, true)); q.setAttribute('aMat', new T.InterleavedBufferAttribute(ib, 1, 3)); q.setAttribute('uv', new T.BufferAttribute(g.u, 2)); q.setAttribute('aTint', new T.BufferAttribute(g.c, 4, true)); q.setIndex(new T.BufferAttribute(g.i, 1)); var x = new T.Mesh(q, material(k === 'leaf', false, U)); x.frustumCulled = false; O.add(x); e.draws++; e.ntris += g.i.length / 3; }
        e.obj = O; e.lod = l; e.res = [t, pt]; X.near = e; O.visible = false; G.models.add(O);
      }, function () { e.busy = false; G.touch(); });
    }
    function drop(e) { if (!e || !e.obj) return; G.models.remove(e.obj); e.obj.children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); e.res.forEach(function (t) { t.dispose(); }); e.obj = null; e.lod = 9; if (X.near === e) X.near = null; }

    /* ───── 자리 잡기 ───── sel: 고른 모형 id, show(id): 지금 카테고리에서 보일지 */
    var q = new T.Vector3(), up = new T.Vector3(), f = new T.Vector3(), r = new T.Vector3(), M = new T.Matrix4(), last = 0; X.sel = null; X.show = function () { return true; }; X.alt = function () { return null; }; X.boxes = [];
    X.radius = function () { return .034; };   /* 다가섰을 때 모형의 반지름(지구 반지름 = 1). 화면에서 알아볼 수 있게 키운 미니어처다 */
    X.place = function (C) {
      var cam = G.cam, S = G.size(), H = S[1], tan = Math.tan(G.FOV * PI / 360), now = performance.now(), dt = Math.min(.1, (now - last) / 1000), moving = false; last = now; X.boxes = []; X.live = false; var px = o.mobile ? G.ease.mix(40, 58, G.ease.smooth(3, .9, C.d)) : G.ease.mix(58, 84, G.ease.smooth(3, .7, C.d)), E = cam.matrixWorld.elements;
      X.items.forEach(function (e) {
        e.sp = G.project(e.at); e.hz = G.horizon(e.at); var D = cam.position.distanceTo(e.at), sel = X.sel === e.id, rad = Math.min(px / 2 / H * 2 * tan * D, X.radius() * (sel ? 1 : G.ease.mix(1.1, 3.2, G.ease.smooth(.4, 2.4, C.d)))); e.big = o.calm ? +sel : Math.max(0, Math.min(1, (e.big || 0) + (sel ? dt : -dt) * 1.6)); if (e.big !== +sel) moving = true; rad = G.ease.mix(rad, Math.max(rad, X.radius()), e.big * e.big * (3 - 2 * e.big)); e.rad = rad; e.px = rad / (tan * D) * H; /* 화면에서의 지름 */
        var A = X.alt(e.id), ok = (e.on || A) && X.show(e.id) && e.hz > .1; if (ok && !sel) ok = e.hz > .16 && !X.boxes.some(function (b) { return Math.hypot(b.x - e.sp[0], b.y - e.sp[1]) < (b.s + e.px) * .47; }) && !(X.sel && X[X.sel].on && Math.hypot(X[X.sel].sp[0] - e.sp[0], X[X.sel].sp[1] - e.sp[1]) < (X[X.sel].px || 0) * .55 + e.px * .5);
        e.want = ok ? 1 : 0; if (ok) X.boxes.push({ id: e.id, x: e.sp[0], y: e.sp[1], s: e.px, sel: sel });
        var k = o.calm ? e.want : e.k + Math.sign(e.want - e.k) * Math.min(Math.abs(e.want - e.k), dt * 3.2); if (k !== e.k) { e.k = k; moving = true; }
        var s = k * k * (3 - 2 * k) * rad; if (s < 1e-6) { uM[e.n].makeScale(0, 0, 0); e.vis = false; if (e.obj) e.obj.visible = false; if (A) A.obj.visible = false; return; } e.vis = true;
        /* 몸을 기울인다: 멀리서는 어느 모형이나 33도쯤 내려다본 모습으로 서고(정수리만 보이지 않게), 다가갈수록 땅에 똑바로 선다 */
        q.copy(cam.position).sub(e.at).normalize(); var el = Math.asin(Math.max(-1, Math.min(1, q.dot(e.at)))), lean = G.ease.smooth(.28, .75, C.d); if (lean < .001) up.copy(e.at); else { r.set(E[4], E[5], E[6]).addScaledVector(q, -q.x * E[4] - q.y * E[5] - q.z * E[6]).normalize(); up.copy(q).multiplyScalar(.56).addScaledVector(r, .83); if (lean < 1) up.lerp(e.at, 1 - lean); up.normalize(); }
        /* 정면은 멀리서 보는 쪽, 다가서면 남쪽으로 고정한다. 그래야 돌려 볼 수 있다 */
        f.copy(q).addScaledVector(up, -q.dot(up)).normalize(); if (lean < 1) { r.set(0, -1, 0).addScaledVector(up, up.y).normalize(); f.lerp(r, 1 - lean).addScaledVector(up, -f.dot(up)).normalize(); } f.applyAxisAngle(up, e.lit ? .3 : .5); r.crossVectors(up, f); var Q = A || e, z = s / Q.R, b = Q.bottom * z; M.makeBasis(r, up, f); M.scale(new T.Vector3(z, z, z)); M.setPosition(e.at.x - up.x * b, e.at.y - up.y * b, e.at.z - up.z * b); uM[e.n].copy(M); e.tip = (e.tip || new T.Vector3()).copy(e.at).addScaledVector(up, ((Q.top || 0) - Q.bottom) * z); if (A) { A.obj.visible = true; A.obj.matrix.copy(M); A.obj.matrixWorldNeedsUpdate = true; uM[e.n].makeScale(0, 0, 0); if (e.obj) e.obj.visible = false; } else if (!e.obj) X.live = true; else { e.obj.visible = true; e.obj.matrix.copy(M); e.obj.matrixWorldNeedsUpdate = true; uM[e.n].makeScale(0, 0, 0); }
      });
      /* 화면에서 커지면 중간 단계, 성능이 넉넉하면 근경까지 */
      var s = X.sel && X[X.sel]; if (s && s.on && s.px > 120 && !X.alt(s.id)) near(s, FORCE ? +FORCE : o.tier() > 2 && s.px > 260 ? 0 : 1); if (X.near && (X.near.id !== X.sel || X.alt(X.near.id))) drop(X.near); if (body.mesh) body.mesh.visible = X.live; if (leaf.mesh) leaf.mesh.visible = X.live && !!leafMap; if (moving) G.touch(); return moving;
    };
    X.hit = function (x, y) { var b = X.boxes.filter(function (b) { return Math.abs(x - b.x) < b.s * .55 && y > b.y - b.s * .75 && y < b.y + b.s * .45; }).sort(function (p, q) { return Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y); })[0]; return b ? b.id : null; };
    X.stats = function () { return { ready: X.ready, error: X.error, layers: top, tris: body.ni / 3 + leaf.ni / 3, verts: body.nv + leaf.nv, near: X.near && { id: X.near.id, lod: X.near.lod, draws: X.near.draws, tris: X.near.ntris }, batch: (body.mesh && body.mesh.visible ? 1 : 0) + (leaf.mesh && leaf.mesh.visible ? 1 : 0), items: X.items.map(function (e) { return { id: e.id, tris: e.tris, ms: e.ms, vis: !!e.vis, px: Math.round(e.px || 0) }; }) }; };
    return X;
  };
})();
