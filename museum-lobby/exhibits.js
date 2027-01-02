/* 디지털 박물관 로비 · 중앙 전시 (세계 10대 유적 + 백경 · 노틸러스호)
   지구본 둘레의 전시대 12곳에 미니어처를 세운다. 모양은 exhibit-build.js 가 작업자 안에서 짓고, 이 파일은 세우고 비추고 단계를 바꾼다
   · LOD   멀면 원경, 중간이면 중경. 가까이 다가가거나 카드를 열면 그때 근경을 지어 바꿔 끼우고, 멀어지면 비운다. 바닥에 비친 그림은 늘 원경
   · 빛     받침마다 천장 등 하나(그림자는 격자에 미리 셈한 값), 바닥 대리석에서 되비치는 빛, 밤에는 하늘창 달빛과 횃불. 밤의 서재 스위치와 함께 바뀐다
   · 글     이름·연도·설명은 assets/search/ 의 확인된 글을 읽는다. 여기에 새 사실을 적지 않는다. 명작 둘은 assets/literary-assets/lib/i18n.js
   · 점검   ?lod=0|1|2 로 단계를 고정한다 */
(function () {
  'use strict';
  var w = window, d = document, T = w.THREE, K = w.LOBBY_KIT, PI = Math.PI, HERE = d.currentScript.src, FORCE = (/[?&]lod=([012])\b/.exec(location.search) || [])[1];

  /* ───── 전시품 ───── at: 전시대 번호(hall.stands 차례). s: [작품 쪽, 장면 번호] 를 적으면 그 장면의 연도·설명·장소를 카드에 쓴다 */
  var ARCH = 'museum/world-architecture-3d.html', LOST = 'museum/lost-cities-10-3d.html';
  var LIST = [
    { id: 'geunjeong', s: [ARCH, 8] }, { id: 'colosseum', s: [ARCH, 2] }, { id: 'petra', s: [LOST, 6], n: ['페트라 알카즈네', 'Al-Khazneh, Petra', 'ペトラ エル・カズネ', '佩特拉卡茲尼神殿', '佩特拉卡兹尼神殿'], pl: ['요르단 페트라', 'Petra, Jordan', 'ヨルダン・ペトラ', '約旦佩特拉', '约旦佩特拉'] }, { id: 'parthenon', s: [ARCH, 4] },
    { id: 'angkor', s: [ARCH, 6] }, { id: 'machu', s: [LOST, 11], n: ['마추픽추', 'Machu Picchu', 'マチュ・ピチュ', '馬丘比丘', '马丘比丘'], pl: ['페루 쿠스코', 'Cusco, Peru', 'ペルー・クスコ', '祕魯庫斯科', '秘鲁库斯科'] },
    { id: 'moby-dick', lit: 'moby-dick' }, { id: 'nautilus', lit: 'nautilus', p: 'museum/20000-leagues-3d.html', w: '20000-leagues-3d' },
    { id: 'greatwall', n: ['만리장성', 'Great Wall of China', '万里の長城', '萬里長城', '万里长城'], pl: ['중국 베이징', 'Beijing, China', '中国・北京', '中國北京', '中国北京'], d: ['특정 구간이 아니라 베이징 근교 산성 구간의 생김새를 합친 모형입니다.', 'Not one particular stretch: this model combines features of the mountain sections near Beijing.', '特定の区間ではなく、北京近郊の山あいの区間の姿を合わせた模型です。', '並非某一特定段落，而是綜合北京近郊山區長城樣貌的模型。', '并非某一特定段落，而是综合北京近郊山区长城样貌的模型。'] },
    { id: 'taihe', s: [ARCH, 7] }, { id: 'giza', s: [ARCH, 1], n: ['기자 대피라미드와 스핑크스', 'Great Pyramid and Sphinx of Giza', 'ギザの大ピラミッドとスフィンクス', '吉薩大金字塔與獅身人面像', '吉萨大金字塔与狮身人面像'] }, { id: 'notredame', s: [ARCH, 9] }
  ];
  var KIND = [['세계 10대 유적 · 모식 재현', 'Ten World Monuments · schematic model', '世界の遺跡10選・模式再現', '世界十大古蹟・示意重現', '世界十大古迹・示意重现'], ['명작 속 모형 · 모식 재현', 'From the Classics · schematic model', '名作のモデル・模式再現', '名著模型・示意重現', '名著模型・示意重现']];
  /* 카드 자료. ix: search-index.json, L: 언어별 줄(ko, en, ja, zh-TW, zh-CN), nx: 공개 작품(next-works.json)의 쪽 주소 */
  function cards(ix, L, nx, color) {
    var row = {}, lit; ix.rows.forEach(function (r, i) { if (r[0] === 's') row[ix.works[r[1]][0] + '#' + r[2]] = i; });
    LIST.forEach(function (x) { var i = x.s && row[x.s[0] + '#' + x.s[1]], W = x.card = { id: x.id, ex: true, color: color, k: KIND[x.lit ? 1 : 0], t: x.n || ['', '', '', '', ''], y: x.pl || ['', '', '', '', ''], d: x.d || ['', '', '', '', ''], pic: 'img/ex-' + x.id + '.webp', h: '' };
      if (i !== undefined) { if (!x.n) W.t = ix.rows[i][4]; W.y = L.map(function (s, n) { return s.rows[i][0] + ' · ' + (x.pl ? x.pl[n] : s.rows[i][2]); }); W.d = L.map(function (s) { return s.rows[i][1]; }); W.h = x.s[0] + '?scene=' + x.s[1] + '&lang='; } if (x.w && nx[x.w]) W.h = nx[x.w].p + '?lang='; });
    lit = import('../assets/literary-assets/lib/i18n.js').then(function (m) { var G = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], z = function (s, n) { return n > 2 ? s.replace(/,/g, '，') : s; }; LIST.forEach(function (x) { if (!x.lit) return; var W = x.card; W.t = G.map(function (l) { return x.lit === 'nautilus' ? m.L10N[l].views.nautilus : m.L10N[l].works[x.lit].t; }); W.y = G.map(function (l) { var q = m.L10N[l].works[x.lit]; return (x.lit === 'nautilus' ? q.t + ' · ' : '') + q.by.replace('~', '–'); }); W.d = G.map(function (l, n) { return z(m.L10N[l].works[x.lit].n, n); }); }); });
    return lit.then(function () { return LIST.map(function (x) { return x.card; }); });
  }

  /* ───── 셰이더 ───── 한 모형의 모든 재질을 한 번에 그린다. 재질 값은 작은 표(tPar)에서, 무늬는 그림 배열에서 읽는다 */
  var VTX = 'attribute vec4 aTint;attribute float aMat;varying vec4 vTint;varying vec3 vL;varying vec3 vNL;flat varying float vMat;\n';
  var FRG = ['uniform sampler2DArray tA,tN;uniform sampler2D tMac,tPar;uniform sampler3D tVol,tTor;uniform vec3 uMin,uInv,uTInv,uTorCol,uSpotD,uSpotC,uMoonC,uFloorC;uniform float uCell,uTorch,uHall,uEnv,uR;uniform mat3 normalMatrix;',
    'varying vec4 vTint;varying vec3 vL;varying vec3 vNL;flat varying float vMat;vec4 P0,P1,P2,P3,P4,P5,P6;float aaAO,aaTA;vec4 aaNR;float aaMoss,aaD;',
    'float aaOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}',
    '#ifdef AA_FAR\nfloat aaVol(vec3 p,vec3 n){float c=uCell;float o=aaOcc(p+n*c*2.4,1.)*.55+aaOcc(p+(n*.85+vec3(0.,.3,0.))*c*9.,2.6)*.62;return clamp(1.-o*1.05,0.,1.);}\n#else\n', /* 원경은 멀어서 작다: 그늘 두 번만 읽고 빗물 자국은 건너뛴다 */
    'float aaVol(vec3 p,vec3 n){float c=uCell;float o=aaOcc(p+n*c*1.5,0.)*.26+aaOcc(p+n*c*3.2,1.)*.30+aaOcc(p+n*c*6.5,2.)*.30+aaOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34;return clamp(1.-o*1.05,0.,1.);}\n#endif\n'].join('\n');
  var F_MAP = ['vec3 aaN=normalize(vNL);', '#ifdef DOUBLE_SIDED', 'if(!gl_FrontFacing)aaN=-aaN;', '#endif', '#ifdef AA_LEAF',
    'vec4 aaT=texture2D(map,vMapUv);diffuseColor*=aaT;diffuseColor.rgb*=vTint.rgb*1.992;diffuseColor.a=(diffuseColor.a-.45)/max(fwidth(diffuseColor.a),.0001)+.5;if(diffuseColor.a<.5)discard;diffuseColor.a=1.;P0=vec4(1.,1.,1.,0.);P5=vec4(0.,1.,.6,0.);P6=vec4(0.,.45,0.,1.);aaTA=1.;aaNR=vec4(.5,.5,.92,0.);aaAO=mix(1.,aaVol(vL,normalize(aaN+vec3(0.,.8,0.))),.7);', '#else',
    'int aaI=int(vMat+.5);P0=texelFetch(tPar,ivec2(0,aaI),0);P1=texelFetch(tPar,ivec2(1,aaI),0);P2=texelFetch(tPar,ivec2(2,aaI),0);P3=texelFetch(tPar,ivec2(3,aaI),0);P4=texelFetch(tPar,ivec2(4,aaI),0);P5=texelFetch(tPar,ivec2(5,aaI),0);P6=texelFetch(tPar,ivec2(6,aaI),0);',
    'vec3 aaU=vec3(vMapUv,P5.w);vec4 aaT=texture(tA,aaU);aaNR=texture(tN,aaU);diffuseColor.rgb*=aaT.rgb*P0.rgb;aaTA=mix(vTint.a,1.,P6.x);',
    'aaAO=mix(1.,aaVol(vL,aaN),P5.y)*aaTA;diffuseColor.rgb*=vTint.rgb*1.992;',
    'vec3 aaM=texture2D(tMac,vMapUv*P1.x).rgb;float aaUp=max(aaN.y,0.);diffuseColor.rgb*=1.+(aaM.r-.5)*2.*P1.y;',
    '#ifndef AA_FAR', 'float aaS=texture2D(tMac,vec2(vMapUv.x*P1.x*2.7+.37,vMapUv.y*P1.x*.34)).g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*P2.rgb,smoothstep(.5,.82,aaS)*P1.z*(1.-aaUp));', '#endif',
    'diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.50,.43,.36),vec3(1.),smoothstep(.05,.85,aaAO)),P1.w);',
    'aaMoss=smoothstep(.52,.74,aaM.b+aaUp*.17+(1.-aaAO)*.22-(1.-P2.w)*.5)*step(.001,P2.w);diffuseColor.rgb=mix(diffuseColor.rgb,P3.rgb*(.45+1.1*aaT.g),aaMoss*.82);',
    'aaD=P3.w*smoothstep(.55,.95,aaUp)*(.4+.6*aaM.g);diffuseColor.rgb=mix(diffuseColor.rgb,P4.rgb*(.7+.5*aaT.g),aaD);',
    /* 바다 거품: 꼭짓점에 적어 둔 세기를 잔무늬로 레이스처럼 끊는다 */
    'if(P6.x>.5){float fo=1.-vTint.a;float q=texture2D(tMac,vL.xz*.17).g*.5+texture2D(tMac,vL.xz*.53+.4).b*.5;float lace=1.-abs(q*2.-1.)*2.2;float k=smoothstep(1.02-fo*.95,1.3-fo*.95,lace*.55+q*.62+fo*.12)*step(.02,fo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.66,.69),k*.9);aaD=k;}', '#endif'].join('\n');
  var F_NRM = ['{vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv);vec3 a=cross(q1,normal),b=cross(normal,q0);vec3 Tt=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float dt=max(dot(Tt,Tt),dot(B,B));float sc=dt==0.?0.:inversesqrt(dt);', 'vec2 xy=(aaNR.xy*2.-1.)*P5.x*(1.-aaMoss*.4);vec3 m=vec3(xy,sqrt(max(.05,1.-dot(xy,xy))));normal=normalize(-Tt*sc*m.x-B*sc*m.y+normal*m.z);}'].join('\n');
  var F_LIT = ['reflectedLight.indirectDiffuse*=aaAO*(.35+.65*aaAO);reflectedLight.indirectSpecular*=clamp(pow(max(dot(normal,geometryViewDir),0.)+aaAO,exp2(-16.*material.roughness-1.))-1.+aaAO,0.,1.)*P5.z*uEnv;reflectedLight.indirectDiffuse*=uEnv;',
    /* 홀의 큰 등에는 그림자가 없다: 모형 위에서는 접지 그늘로 누르고 힘을 뺀다 */
    'reflectedLight.directDiffuse*=uHall*mix(.62,1.,aaTA)*mix(.25,1.,aaAO);reflectedLight.directSpecular*=uHall*aaAO;',
    '{vec4 g=texture(tVol,(vL+aaN*uCell*1.7-uMin)*uInv);float vis=smoothstep(.08,.92,g.g)*mix(.7,1.,aaTA);float pool=mix(.55,1.,smoothstep(1.15,.35,length(vL.xz)/uR));vec3 sd=normalize(normalMatrix*uSpotD);directLight.visible=true;directLight.direction=sd;directLight.color=uSpotC*vis*pool;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);',
    'reflectedLight.directDiffuse+=uSpotC*vis*pool*P6.y*max(0.,-dot(normal,sd))*diffuseColor.rgb*.32;',
    'directLight.direction=normalize(normalMatrix*vec3(-.18,.86,-.47));directLight.color=uMoonC*aaAO*aaAO;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);',
    /* 바닥 대리석에서 되비친 빛: 아래를 보는 면과 벽 아래쪽 */
    'float up=.5-.5*aaN.y;reflectedLight.indirectDiffuse+=uFloorC*diffuseColor.rgb*(.25+.75*up)*aaAO*exp(-max(vL.y-uMin.y,0.)/(uR*.55));}',
    'if(uTorch>.001){vec4 t=texture(tTor,(vL+aaN*uCell*1.4-uMin)*uTInv);vec3 L=normalize(normalMatrix*(t.rgb*2.-1.)+1e-4);float I=t.a*t.a*2.*uTorch;float nl=max(0.,dot(normal,L)*.8+.2);vec3 Hh=normalize(L+geometryViewDir);float sp=pow(max(0.,dot(normal,Hh)),mix(60.,6.,material.roughness))*(1.-material.roughness)*.8;reflectedLight.directDiffuse+=uTorCol*I*(nl*diffuseColor.rgb+sp)*mix(.6,1.,aaAO)*aaTA;}'].join('\n');

  w.LOBBY_EXHIBITS = function (o) {
    /* o: { renderer, scene, cam, hall, tier(), calm, mobile, size } */
    var hall = o.hall, scene = o.scene, mobile = o.mobile, items = [], hits = [], night = 0, time = 0, calm = o.calm, X = { items: items, hits: hits, ready: false, error: '' }, pack = w.USAN_AAA.create(T), white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    var C = { uTorch: pack.torch, uTorCol: { value: new T.Color(1, .5, .17) }, uSpotD: { value: new T.Vector3(.46, .68, .57).normalize() }, uSpotC: { value: new T.Color() }, uMoonC: { value: new T.Color() }, uFloorC: { value: new T.Color() }, uHall: { value: .3 }, uEnv: { value: .6 }, tMac: { value: white } }, leafMap = null;
    /* 그림 배열 두 벌: 유적(폰은 128², 그 밖은 256²)과 명작(256²) */
    function bank(size, n) { var mk = function (srgb) { var t = new T.DataArrayTexture(new Uint8Array(size * size * 4 * n), size, size, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = mobile ? 2 : 6; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }; return { size: size, n: n, used: {}, k: 0, a: mk(true), b: mk(false) }; }
    var B = { mon: bank(mobile ? 128 : 256, 40), lit: bank(256, 40) };
    function put(b, x) { var i = b.k++; if (i >= b.n) throw new Error('그림 층이 모자람'); b.used[x.n] = i; [[b.a, x.a], [b.b, x.b]].forEach(function (q) { q[0].image.data.set(q[1], i * b.size * b.size * 4); q[0].addLayerUpdate(i); q[0].needsUpdate = true; }); }

    function material(kind, e, far) {
      var leaf = kind === 'leaf', m = new T.MeshStandardMaterial({ map: leaf ? leafMap : white, roughness: 1, metalness: 0, side: kind === 'solid' ? T.FrontSide : T.DoubleSide }); if (leaf) m.defines.AA_LEAF = 1; if (far) m.defines.AA_FAR = 1;
      m.onBeforeCompile = function (h) { Object.assign(h.uniforms, C, e.U); h.vertexShader = VTX + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=aTint;vL=position;vNL=normal;vMat=aMat;');
        h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + FRG).replace('#include <map_fragment>', F_MAP).replace('#include <alphatest_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(aaNR.b*P6.w,.95,max(aaMoss,aaD)),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(P0.a*aaNR.a*(1.-aaD),0.,1.);').replace('#include <normal_fragment_maps>', leaf ? '' : F_NRM).replace('#include <aomap_fragment>', F_LIT).replace('#include <emissivemap_fragment>', leaf ? '' : 'totalEmissiveRadiance+=aaT.rgb*aaT.rgb*P0.rgb*P4.w*(P6.z+uTorch);'); };
      m.customProgramCacheKey = function () { return 'lobby-ex-' + kind + (far ? '-far' : ''); }; return m;
    }
    function drop() { this.array = null; }
    function mesh(g, m) {
      var q = new T.BufferGeometry(), ib = new T.InterleavedBuffer(g.n, 4), p = new T.BufferAttribute(g.p, 3), u = new T.BufferAttribute(g.u, 2), c = new T.BufferAttribute(g.c, 4, true), i = new T.BufferAttribute(g.i, 1); q.setAttribute('position', p); q.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 0, true)); q.setAttribute('aMat', new T.InterleavedBufferAttribute(ib, 1, 3)); q.setAttribute('uv', u); q.setAttribute('aTint', c); q.setIndex(i); q.computeBoundingSphere(); q.userData.tris = g.i.length / 3;
      [p, u, c, i, ib].forEach(function (a) { a.onUpload(drop); }); var x = new T.Mesh(q, m); x.matrixAutoUpdate = false; return x;
    }
    function tex3(v, w0, h, dp, rg, mip) { var t = new T.Data3DTexture(v, w0, h, dp); t.format = rg ? T.RGFormat : T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = mip; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

    /* ───── 작업자 ───── 유적 하나, 명작 하나. 작업자를 못 쓰는 브라우저는 화면 쪽에서 한 점씩 짓는다 */
    var lanes = { mon: { q: [] }, lit: { q: [] } }, local = null;
    function pump(L) { if (L.busy || !L.q.length) return; var j = L.q.shift(); L.busy = j; if (L.local) { local = local || import('./exhibit-build.js?v=1'); local.then(function (m) { setTimeout(function () { var r; try { r = m.job(j.q).res; } catch (e) { r = { id: j.q.id, error: String(e && e.stack || e) }; } done(L, r); }, 30); }, function (e) { done(L, { id: j.q.id, error: String(e) }); }); return; } L.w.postMessage(j.q); }
    function done(L, r) { var j = L.busy; L.busy = null; if (r.error) { X.error = r.id + ': ' + r.error; console.warn('lobby exhibit ' + X.error); } else try { j.cb(r); } catch (e) { X.error = String(e); console.warn('lobby exhibit: ' + e); } j.end && j.end(); pump(L); }
    Object.keys(lanes).forEach(function (k) { var L = lanes[k]; function fall() { if (L.local) return; L.local = true; if (L.busy) { L.q.unshift(L.busy); L.busy = null; } pump(L); } try { L.w = new Worker(new URL('exhibit-worker.js?v=1', HERE), { type: 'module' }); L.w.onmessage = function (e) { if (e.data.hello) { L.up = true; return; } done(L, e.data); }; L.w.onerror = function (e) { if (e.preventDefault) e.preventDefault(); if (!L.up) fall(); else { var b = L.busy; done(L, { id: b ? b.q.id : k, error: e.message || 'worker' }); } }; } catch (e) { L.local = true; } });
    function ask(e, lods, extra, cb, end) { var L = lanes[e.x.lit ? 'lit' : 'mon'], b = e.b; L.q.push({ q: Object.assign({ id: e.id, lods: lods, size: b.size, res: mobile ? .78 : 1 }, extra), cb: cb, end: end }); pump(L); }

    /* ───── 세우기 ───── */
    function rowsOf(e, r) { r.tex.forEach(function (x) { put(e.b, x); }); for (var i in r.mats) { var m = r.mats[i]; e.par.set(m.p, i * 28); e.par[i * 28 + 23] = e.b.used[m.t]; } e.parT.needsUpdate = true; }
    function level(e, l, L) { var G = new T.Group(), k, tris = 0, n = 0; for (k in L) { var mk = k + (l === 2 ? '-far' : ''); e.m[mk] = e.m[mk] || material(k, e, l === 2); var x = mesh(L[k], e.m[mk]); G.add(x); tris += x.geometry.userData.tris; n++; } G.visible = false; e.obj.add(G); e.lv[l] = G; e.info[l] = { tris: tris, draws: n }; }
    function show(e, l) { if (e.cur === l || !e.lv[l]) return; if (e.lv[e.cur]) e.lv[e.cur].visible = false; e.lv[l].visible = true; e.cur = l; }
    LIST.forEach(function (x, n) {
      var st = hall.stands[n], b = x.lit ? B.lit : B.mon, e = { id: x.id, x: x, n: n, st: st, b: b, lv: [null, null, null], cur: -1, info: [null, null, null], m: {}, obj: new T.Group(), par: new Float32Array(28 * 48), at: new T.Vector3(st.x, hall.DIM.show.h + .45, st.z), used: 0, flame: null }; e.parT = new T.DataTexture(e.par, 7, 48, T.RGBAFormat, T.FloatType); e.obj.position.set(st.x, hall.DIM.show.h, st.z); e.obj.rotation.y = st.rot; scene.add(e.obj); items.push(e);
      var h = new T.Mesh(new T.CylinderGeometry(.98, .8, 1.75, 10), new T.MeshBasicMaterial({ visible: false })); h.position.set(st.x, .88, st.z); h.userData = { work: x.card, obj: true }; hits.push(h); scene.add(h); h.updateMatrixWorld();
    });
    function raise(e, r, i) {
      if (r.macro) { var t = new T.DataTexture(r.macro, e.b.size, e.b.size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; C.tMac.value = t; }
      if (r.leaf) { leafMap = new T.DataTexture(r.leaf.data, r.leaf.w, r.leaf.h); leafMap.flipY = true; leafMap.colorSpace = T.SRGBColorSpace; leafMap.magFilter = T.LinearFilter; leafMap.minFilter = T.LinearMipmapLinearFilter; leafMap.generateMipmaps = true; leafMap.wrapS = leafMap.wrapT = T.RepeatWrapping; leafMap.anisotropy = 4; leafMap.needsUpdate = true; }
      rowsOf(e, r); var v = r.vol, v3 = function (a) { return { value: new T.Vector3(a[0], a[1], a[2]) }; }, s = (e.x.lit ? 1.07 : 1) / Math.max(r.R, (r.top - r.bottom) * .95); e.R = r.R; e.s = s;
      e.U = { tA: { value: e.b.a }, tN: { value: e.b.b }, tPar: { value: e.parT }, tVol: { value: tex3(v.spot.data, v.spot.w, v.spot.h, v.spot.d, true, true) }, tTor: { value: tex3(v.tor.data, v.tor.w, v.tor.h, v.tor.d, false, false) }, uMin: v3(v.min), uInv: v3(v.inv), uTInv: v3(v.tinv), uCell: { value: v.cell }, uR: { value: r.R } };
      for (var l in r.lods) level(e, +l, r.lods[l]); e.obj.scale.setScalar(s); e.obj.position.y = hall.DIM.show.h - r.bottom * s; e.top = (r.top - r.bottom) * s; e.at.y = hall.DIM.show.h + e.top * .5; e.nl = r.lights.length; e.flame = pack.flames(r.lights); if (e.flame) { e.obj.add(e.flame); e.flame.visible = false; } e.ms = r.ms; show(e, 2); e.on = true; if (X.onraise) X.onraise(e);
    }
    /* 입구에서 가까운 것부터 짓는다 */
    var left = items.length, first = { mon: true }; X.start = function () { items.forEach(function (e) { var k = e.x.lit ? 'lit' : 'mon', ex = { vol: true }; if (first[k] && k === 'mon') { ex.macro = ex.leaf = true; first[k] = false; } ask(e, [2, 1], ex, function (r) { raise(e, r); }, function () { if (!--left) { X.ready = true; } }); }); };

    /* ───── 단계 고르기 ───── 가까움의 기준은 받침 가운데까지의 거리(m). 경계에서 깜박이지 않게 벗어날 때는 조금 더 멀어야 한다 */
    var NEAR = [0, 2.3, 2.9, 3.3], MID = [0, 3.2, 3.8, 4.6], tick = 0, fw = new T.Vector3();
    function pickLod() {
      var c = o.cam, tier = o.tier(), cap = mobile ? 1 : 2, L = [], p = c.position; c.getWorldDirection(fw);
      items.forEach(function (e) { if (!e.on) return; var dx = e.st.x - p.x, dz = e.st.z - p.z, D = Math.hypot(dx, dz), sel = X.sel === e.id, a = e.cur === 0 ? 1.14 : 1, b = e.cur <= 1 ? 1.1 : 1; e.dist = D; if (FORCE) { e.want = +FORCE; return; } e.want = D < MID[tier] * b ? 1 : 2; if ((D < NEAR[tier] * a || sel && D < 5.5) && dx * fw.x + dz * fw.z > -.3) L.push([sel ? -1 : D, e]); });
      L.sort(function (a, b) { return a[0] - b[0]; }); L.slice(0, FORCE ? 99 : cap).forEach(function (q) { q[1].want = 0; });
      items.forEach(function (e) { if (!e.on) return; var W = e.want; if (W === 0) { e.used = ++tick; if (!e.lv[0]) { W = e.cur === 0 ? 0 : 1; if (!e.ask) { e.ask = true; ask(e, [0], {}, function (r) { rowsOf(e, r); level(e, 0, r.lods[0]); }, function () { e.ask = false; }); } } } show(e, W); });
      var N = items.filter(function (e) { return e.lv[0]; }); if (!FORCE && N.length > cap + 1) { N.sort(function (a, b) { return a.used - b.used; }); var x = N[0]; if (x.cur !== 0) { x.obj.remove(x.lv[0]); x.lv[0].children.forEach(function (m) { m.geometry.dispose(); }); x.lv[0] = null; } }
    }
    /* 바닥에 비친 그림은 흐려서 원경이면 충분하다 */
    X.mirror = function (on) { items.forEach(function (e) { if (!e.on) return; if (on) { e.back = e.cur; if (!FORCE) show(e, 2); } else show(e, e.back); }); };
    X.setNight = function (n) { night = n; C.uSpotC.value.setRGB(1, .93, .80).multiplyScalar(3.7 * (1 - n)).add(new T.Color(1, .74, .44).multiplyScalar(.26 * n)); C.uMoonC.value.setRGB(.34, .48, .95).multiplyScalar(1.15 * n + .1); C.uFloorC.value.setRGB(.13, .16, .24).multiplyScalar(1 - n).add(new T.Color(.15, .075, .03).multiplyScalar(n)); C.uEnv.value = .62 - .34 * n; C.uHall.value = .2 + .04 * n; flick(); if (X.label) X.label.material.color.setScalar(1 - .22 * n); items.forEach(function (e) { if (e.flame) e.flame.visible = n > .02; }); };
    function flick() { pack.time.value = calm ? 1.3 : time; pack.torch.value = 4.8 * night * (calm ? 1 : 1 + .07 * Math.sin(time * 7.3) * Math.sin(time * 3.1) + .04 * Math.sin(time * 17)); }
    var fr = 0; X.tick = function (t, dt) { time += dt; if (night > .01) flick(); if (fr++ % 6 === 0) pickLod(); };
    X.raiseNight = X.onraise = function (e) { if (e.flame) e.flame.visible = night > .02; };
    X.stats = function () { return items.map(function (e) { return { id: e.id, cur: e.cur, dist: e.dist, info: e.info, lights: e.nl, ms: e.ms }; }); };

    /* ───── 전시대 ───── 모두 합쳐 세 번에 그린다 */
    (function () {
      var k = new K.Kit(), H = hall.DIM.show.h, P = function (a, b, h) { var g = K.prism(a, b, h); g.rotateY(PI / 6); return g; };
      hall.stands.forEach(function (s) { var at = function (y) { return { p: [s.x, y, s.z], r: [0, s.rot, 0] }; };
        k.add('gloss', P(.66, .72, .09), '#0b1222', at(.045)); k.add('gloss', P(.5, .58, .1), '#16233f', at(.14)); k.add('gloss', P(.44, .46, H - .36), '#101a31', at(H / 2)); k.add('gloss', P(.62, .46, .1), '#16233f', at(H - .15)); k.add('gloss', P(1.1, 1.06, .09), '#0c1428', at(H - .046)); k.add('metal', P(1.106, 1.106, .016), '#d6a545', at(H - .012)); k.add('metal', P(.585, .585, .014), '#b98634', at(.195)); k.add('metal', P(.47, .47, .014), '#b98634', at(H - .2)); k.add('glow', P(1.07, 1.07, .012), K.C('#ffc060').multiplyScalar(.42), at(H - .085)); });
      k.build(K.mats(), scene);
    })();
    /* 이름표 열두 장을 그림 한 장에 모아 한 번에 그린다. write(언어 번호, 글꼴)로 다시 쓴다 */
    (function () {
      var W = 1024, RH = 88, c = d.createElement('canvas'); c.width = W; c.height = RH * 6; var tx = new T.CanvasTexture(c), p = [], u = [], ix = [], H = hall.DIM.show.h, lw = .96, lh = lw * RH / 512; tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
      hall.stands.forEach(function (s, n) { var col = n % 2, r = n >> 1, cs = Math.cos(s.rot), sn = Math.sin(s.rot), tl = .3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var x = q[0] * lw / 2, y = H - .155 + q[1] * lh / 2 * Math.cos(tl), z = .985 - q[1] * lh / 2 * Math.sin(tl); p.push(s.x + x * cs + z * sn, y, s.z - x * sn + z * cs); u.push((col + (q[0] + 1) / 2) / 2, 1 - (r + (1 - q[1]) / 2) / 6); }); var b = n * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); X.label = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, toneMapped: false, side: T.DoubleSide })); scene.add(X.label); hall.noReflect.push(X.label);
      X.write = function (li, fam) { var x = c.getContext('2d'); LIST.forEach(function (q, n) { var X0 = n % 2 * 512, Y0 = (n >> 1) * RH, s = q.card.t[li], z = 42; x.fillStyle = '#0a1122'; x.fillRect(X0, Y0, 512, RH); x.strokeStyle = '#c9973f'; x.lineWidth = 4; x.strokeRect(X0 + 4, Y0 + 4, 504, RH - 8); x.fillStyle = '#f6e7c2'; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = '600 ' + z + 'px ' + fam; z--; } while (z > 14 && x.measureText(s).width > 470); x.fillText(s, X0 + 256, Y0 + RH / 2 + 2); }); tx.needsUpdate = true; };
    })();
    X.setNight(0); return X;
  };
  w.LOBBY_EXHIBITS.cards = cards; w.LOBBY_EXHIBITS.LIST = LIST;
})();
