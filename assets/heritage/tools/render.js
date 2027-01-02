/* 우산노트 · 유물 도해 굽기 v2.0 — scripts/build_heritage.py --render 가 부른다. 값은 recipe.js, 모형 다시 짓기는 kit-v2.js
     await H.start({ materials, aaa })        재질 엔진과 유적 팩의 주소(공개 가지에서 꺼낸 것도 된다)
     await H.shoot(id, { relic, svg })  →  PNG 주소(1280×800 의 두 배)
   한 장을 그리는 차례: 위치·법선 그림 → 해 20자리와 하늘 72자리에서 본 가림(부드러운 그림자와 접지 AO) → PBR 본그림 → ACES·액자 */
import * as THREE from '../../usan-world/vendor/three-r188/three.js';
import { OUT, LIGHT, VIEW, MAT, AAA, siteOf } from './recipe.js';
import { forge } from './kit-v2.js';
const T = THREE, W = OUT.w * OUT.ss, H = OUT.h * OUT.ss, lin = v => Math.pow(v, 2.2), V3 = a => new T.Vector3(...a);
let R, um, pack, envTex, mats = {}, warned = [];
const QV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const pass = (m, to, clear = true) => { quad.material = m; R.setRenderTarget(to); R.autoClear = clear; R.render(qs, qc); R.autoClear = true; };
const rt = (w, h, type, n = 1, depth = true) => new T.WebGLRenderTarget(w, h, { type, count: n, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: depth, generateMipmaps: false });
let G, VIS, HDR, SM; const SMN = 1536;

/* 하늘: 다크 아틀라스 남색 + 해 쪽의 따뜻한 지평선 + 오른쪽 뒤의 차가운 띠조명 */
function sky() {
  const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sun: { value: V3(LIGHT.sun).normalize() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.30,.27,.26),vec3(.20,.28,.44),smoothstep(-.02,.30,y));c=mix(c,vec3(.11,.17,.31),smoothstep(.30,.95,y));
    c=mix(c,vec3(.30,.225,.155),smoothstep(.02,-.12,y));c=mix(c,vec3(.085,.070,.055),smoothstep(-.35,-.85,y));float g=max(0.,dot(n,sun));c+=vec3(1.,.66,.38)*(pow(g,5.)*.55+pow(g,40.)*3.2);
    c+=vec3(.62,.78,1.)*2.1*smoothstep(.90,.985,dot(n,normalize(vec3(.86,.34,-.42))))+vec3(1.,.90,.76)*.9*smoothstep(.86,.97,dot(n,normalize(vec3(.15,.95,.30))))+vec3(1.,.88,.72)*1.15*smoothstep(.80,.96,dot(n,normalize(vec3(-.35,.42,.84))));gl_FragColor=vec4(c,1.);}` });
  s.add(new T.Mesh(new T.SphereGeometry(1, 48, 32), m)); return new T.PMREMGenerator(R).fromScene(s, .015, .1, 10).texture;
}
/* 본그림 재질에 가림 그림을 꽂는다: 직접광 × 해 가림, 환경광 × 하늘 가림 */
const VU = { hVis: { value: null }, hRes: { value: new T.Vector2(W, H) } };
const LIT = `{vec4 hv=texture2D(hVis,gl_FragCoord.xy/hRes);float sk=hv.g*hv.g*(3.-2.*hv.g)*.35+hv.g*.65;vec3 bn=mix(vec3(1.),vec3(1.10,1.,.88),(1.-hv.g)*.8);
 outgoingLight=(reflectedLight.directDiffuse+reflectedLight.directSpecular)*hv.r+(reflectedLight.indirectDiffuse*bn+reflectedLight.indirectSpecular*mix(.35,1.,hv.g))*sk+totalEmissiveRadiance;}`;
const HOOK = { pars: 'uniform sampler2D hVis;uniform vec2 hRes;', light: LIT };
function chain(m) { const old = m.onBeforeCompile, key = m.customProgramCacheKey && m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { if (old) old.call(m, s, r); Object.assign(s.uniforms, VU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HOOK.pars).replace('#include <opaque_fragment>', LIT + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'heritage|' + key; return m; }
/* 기와 골: 비탈을 따라 내려오는 골과 장마다의 겹침 */
const TILES = `{vec3 tn=normalize(Nn+vec3(1e-4,0.,0.));vec2 tg=normalize(vec2(tn.z,-tn.x)+vec2(1e-4,0.));float sl=1.-abs(tn.y);if(sl>.02){vec3 dn=normalize(vec3(tn.x*tn.y,-(tn.x*tn.x+tn.z*tn.z),tn.z*tn.y));float a=dot(vUmG.xz,tg)/hTile,b=dot(vUmG,dn)/(hTile*1.35);
 float fa=fract(a)-.5,fb=fract(b),aw=clamp(1.3-fwidth(a)*1.6,0.,1.),bw=clamp(1.3-fwidth(b)*1.6,0.,1.);float rid=cos(fa*6.2832);um.ao*=1.-.55*aw*smoothstep(.1,-1.,rid);um.c*=1.-.35*aw*smoothstep(.0,-1.,rid)-.30*bw*smoothstep(.12,.0,fb);um.c*=1.+.22*(fract(sin(dot(floor(vec2(a,b)),vec2(12.99,78.23)))*43758.5)-.5)*aw;
 hTn=vec3(tg.x,0.,tg.y)*sin(fa*6.2832)*.75*aw+dn*(smoothstep(.16,.0,fb)*.55-.10)*bw;}}`;
function mat(key, site) {
  const d = MAT[key]; if (!d) throw new Error('재질 없음 ' + key); const k = [key, site.wear, site.unit].join(); if (mats[k]) return mats[k];
  if (d.kind === 'water') return mats[k] = um.water({ unit: site.unit, tile: 5, foam: .12, choppy: .8, side: T.DoubleSide, uniforms: VU, hook: HOOK });
  const h = { ...HOOK }; if (d.tiles) { h.pars += `vec3 hTn;const float hTile=${(.030 * site.unit).toFixed(4)};`; h.surface = 'hTn=vec3(0.);' + TILES; h.normal = 'normal=normalize(normal+(viewMatrix*vec4(hTn,0.)).xyz);'; }
  const soft = { gold: .25, cloth: .5, paper: .2, dark: 0 }[key], wear = soft != null ? { from: site.wear, moss: 0, dust: .12 * soft, base: 0, dirt: .5, streak: .2 * soft } : site.ship || site.metal || site.unit < 4 ? { from: site.wear, base: 0, moss: 0, dust: .06 } : /tile|glaze|lead/.test(key) ? { from: site.wear, base: 0, moss: site.wear === 'ruin' ? .25 : .03, dust: .10 } : { from: site.wear, moss: site.wear === 'ruin' ? .25 : .03, dust: site.wear === 'desert' ? .42 : .16, streak: .38 };
  return mats[k] = um.material(d.kind, { color: [1, 1, 1], pattern: d.pattern, tile: d.tile, bump: d.bump, rough: d.rough, rust: d.rust, wear, edge: true, vertexColors: true, unit: site.unit, side: T.DoubleSide, macro: d.kind === 'metal' ? .25 : .42, uniforms: VU, hook: h });
}
const gold0 = ([r, g, b]) => r > .8 && g > .55 && g < .86 && b < .48;
/* 모형의 색과 도형을 보고 재료를 정한다 → [재질, 선형색] */
function pick(q, c, s, F) {
  const [r, g, b] = c, hx = (Math.round(r * 255) << 16 | Math.round(g * 255) << 8 | Math.round(b * 255)).toString(16).padStart(6, '0'), L = c.map(lin), lum = r * .3 + g * .59 + b * .11, sat = Math.max(r, g, b) - Math.min(r, g, b), sz = q.hi.map((v, i) => (v - q.lo[i]) / F.span), big = Math.max(...sz), flat = sz[1] < .05, low = (q.hi[1] - F.lo[1]) / (F.hi[1] - F.lo[1] || 1) < .12, k = (a, m) => a.map(v => v * m);
  const mute = a => { const m = a[0] * .3 + a[1] * .59 + a[2] * .11; return a.map(v => v * .74 + m * .30); }, gh = (q.hi[1] - F.lo[1]) / (F.hi[1] - F.lo[1] || 1);
  if (s.bronze && (gold0(c) || g > r)) return ['bronze', gold0(c) ? [.62, .38, .14] : [.130, .255, .180]];
  if (b > r * 1.3 && flat && low && big > .3) return ['water', [1, 1, 1]];
  if (hx === '173b5c' || hx === '1f5c75' || hx === '0f202e') return ['water', [1, 1, 1]];
  if (hx === 'ffb342' || hx === 'ffd173' || hx === 'ffcc6b') return ['gold', [1, .62, .22]];
  if (lum < .13) return ['dark', [.018, .016, .014]];
  if (g > r * 1.15 && g > b * 1.05 && big > (s.turf ? .10 : .2) && (gh < .25 || s.turf)) return ['soil', [.085, .115, .038]];
  const gold = r > .8 && g > .55 && g < .86 && b < .48 && sat > .4, deep = hx === '9c6a25' || hx === '6b491d' || hx === '845a21';
  if (s.ship === 1) { if (lum > .78 || q.prim === 'quad' && lum > .62) return ['cloth', [.66, .58, .44]]; if (gold) return big > .18 ? ['plank', [.30, .165, .070]] : ['wood', [.42, .25, .10]]; if (r > .55 && g < .3) return ['cloth', [.42, .060, .040]]; return ['plank', r > .6 ? [.25, .135, .060] : [.155, .078, .034]]; }
  if (s.ship === 2) { if (r > .4 && g < .25 && b < .25) return ['steel', [.30, .075, .045]]; if (b > r * 1.5) return ['steel', [.07, .13, .28]]; if (deep || hx === '80542e') return ['plank', [.27, .17, .085]]; if (/5c472e|4d3b26/.test(hx)) return ['soil', k(L, .9)]; return ['steel', k(L, 2.1)]; }
  if (s.brass && lum < .32 && r > b * 1.5 && (q.prim === 'lathe' || q.dome)) return ['bronze', [.40, .235, .095]];
  if (s.stele && lum < .25) return ['marble', [.030, .030, .033]];
  if (s.figure && gold && q.hi[1] > F.lo[1] + (F.hi[1] - F.lo[1]) * .50) return s.figure;
  if (s.iron && (gold || deep)) return ['iron', deep ? [.115, .070, .042] : [.20, .125, .075]];
  if (s.wood && (gold || deep || r > g * 1.3)) return ['plank', gold ? [.34, .20, .09] : k(L, .85)];
  if (s.clay) return big > .5 ? ['soil', [.30, .185, .10]] : ['marble', gold || deep ? [.34, .190, .105] : lum > .85 ? [.42, .265, .165] : [.36, .235, .150]];
  if (s.cloth && (hx === 'f2e6c7' || hx === 'ede6c' || hx === 'edede6' || hx === 'a83324' || hx === '214d94' || hx === '613880')) return ['cloth', k(L, .8)];
  if (s.paper) { if (lum > .6) return ['paper', [.62, .47, .27]]; if (r > .5 && g < .3) return ['paper', [.45, .045, .025]]; if (lum < .22) return ['paper', [.022, .018, .015]]; return ['wood', [.20, .105, .046]]; }
  if (s.rock && !(lum > .9) && (gold || r > .5) && big > .16) return ['rock', s.unit === 22 ? [.50, .255, .165] : k(L, .85)];
  if (s.metal && lum > .8 && !low) return ['gold', [.98, .66, .24]];
  if (gold || deep) {
    if (s.metal) return q.prim === 'frus' && low && !(s.unit === 2) ? ['wood', [.13, .062, .028]] : ['gold', deep ? [.62, .36, .10] : [.95, .62, .20]];
    if (q.roof) return s.roof; if (q.dome || q.sphere && big > .12) return q.dome && s.dome ? s.dome : big > .2 || s.gilt === 0 ? s.dome : ['gold', [.90, .57, .18]];
    if (big > .17 || flat && big > .10) return s.roof[0] === 'stone' || q.hi[1] > F.lo[1] + (F.hi[1] - F.lo[1]) * .45 ? s.roof : ['stone', [.50, .39, .25]];
    if (big < .075) return s.gilt === 0 ? ['stone', [.56, .44, .27]] : [s.trim || big < .05 ? 'gold' : 'stone', s.trim || big < .05 ? [.86, .54, .17] : [.60, .47, .29]];
    return ['stone', deep ? [.26, .165, .085] : [.56, .44, .27]];
  }
  if (r > .5 && r > g * 1.5 && g > .22 && b < .36) return s.cloth ? ['cloth', [.20, .052, .036]] : q.roof || q.dome || flat ? ['tile', [.44, .175, .085]] : ['brick', k(L, .85)];
  if (b > r * 1.35 && b > .3) return ['glaze0', mute(k(L, 1.1))];
  if (q.roof && lum < .5 && s.roof[0] === 'tile') return s.roof;
  if (g > r * 1.1 && g > b) return q.roof || q.dome || flat && gh > .5 && big > .2 || q.prim === 'lathe' && gh > .6 ? [s.roof[0] === 'tile' ? 'tile' : 'lead', s.roof[0] === 'tile' ? s.roof[1] : mute(k(L, 1.1))] : ['plaster', mute(k(L, 1.8))];
  if (r > .4 && g < .30 && b < .30) return [q.roof ? 'tile' : s.wall === 'brick' && big > .08 ? 'brick' : 'plaster', mute(k(L, 1.1))];
  if (flat && low && big > .3 && sat > .15 && lum < .72) return ['sand', k(L, .8)];
  if (r > g * 1.3 && lum < .5) return ['plank', k(L, lum < .3 ? 2.2 : 1.1)];
  const soft = q.prim === 'lathe' || q.prim === 'beam' || Math.max(sz[0], sz[2]) < .05 || flat; let w = s.plain ? 'stone' : soft ? (s.wall === 'marble' ? 'marble' : s.wall === 'plaster' ? 'plaster' : 'stone') : s.wall;
  if (sat < .09 && lum < .5) w = s.plain || soft ? 'stone' : w; if (low && big > .6 && s.wall !== 'marble') w = 'stone';
  return [w, s.wall === 'brick' && sat > .12 ? [L[0] * .74, L[1] * .60, L[2] * .50] : [L[0] * .76, L[1] * .72, L[2] * .68]];
}
MAT.glaze0 = { kind: 'stone', pattern: { from: 'brick', h: .16, w: .46, gap: .010 }, rough: .45, bump: .4 }; MAT.paper = { kind: 'stone', bump: .12, tile: 1.2 };
const geo = (b) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); if (b.c) g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); if (b.e) g.setAttribute('umEdge', new T.Float32BufferAttribute(b.e, 2)); if (b.i) g.setIndex(b.i); return g; };
function fromKit(id, site) {
  const F = forge(USANNOTE_LANDMARKS, id), B = {}, memo = new Map(), g = new T.Group();
  F.piece.forEach((pi, t) => { const i = t * 9, c = [F.col[i], F.col[i + 1], F.col[i + 2]], key = pi + '/' + c.map(v => v.toFixed(3)); let h = memo.get(key); if (!h) { h = pick(F.P[pi], c, site, F); const j = 1 + (Math.sin(pi * 91.7) * 43758.5 % 1) * .07; h = [h[0], h[1].map(v => v * j)]; memo.set(key, h); } const b = B[h[0]] || (B[h[0]] = { p: [], n: [], c: [], e: [] }); for (let v = 0; v < 9; v++) { b.p.push(F.pos[i + v]); b.n.push(F.nor[i + v]); } for (let v = 0; v < 3; v++) { b.c.push(...h[1]); b.e.push(F.edge[t * 3 + v], 1); } });
  for (const k in B) { const m = new T.Mesh(geo(B[k]), mat(k, site)); m.name = k; g.add(m); } return g;
}
/* 유물 팩(relic-viewer.js)의 모형: 그림과 재질 값을 그대로 옮겨 같은 조명 아래 세운다. 받침과 바닥판은 빼고 공용 전시대를 쓴다 */
async function fromRelic(id) {
  document.body.innerHTML = '<div id="h" style="position:fixed;inset:0;width:640px;height:400px"></div>'; const v = RelicViewer.mount('#h', id, { mode: 'clean', pins: false, title: false, bg: 'navy', spin: 0 }); await v.ready; v.pause(true); v.tt.rotation.y = 0; v.s.updateMatrixWorld(true);
  const g = new T.Group(), tx = (t, srgb) => { if (!t || !t.image) return null; const c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; const x = c.getContext('2d'); if (t.image.data) { const d = x.createImageData(c.width, c.height), a = t.image.data, n = a.length / c.width / c.height; for (let i = 0; i < c.width * c.height; i++) for (let k = 0; k < 4; k++) d.data[i * 4 + k] = k < n ? a[i * n + k] : 255; x.putImageData(d, 0, 0); } else x.drawImage(t.image, 0, 0); const o = new T.CanvasTexture(c); o.wrapS = t.wrapS; o.wrapT = t.wrapT; o.repeat.copy(t.repeat); o.offset.copy(t.offset); o.rotation = t.rotation; o.flipY = t.flipY; o.anisotropy = 8; o.channel = 0; if (srgb) o.colorSpace = T.SRGBColorSpace; return o; };
  const skip = new Set(); v.ped.traverse(o => skip.add(o));
  v.s.traverse(x => { if (!x.isMesh || skip.has(x) || !x.visible) return; const a = x.geometry.attributes, q = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) if (a[k]) { const s = a[k], A = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let j = 0; j < s.itemSize; j++) A[i * s.itemSize + j] = s.getComponent(i, j); q.setAttribute(k, new T.BufferAttribute(A, s.itemSize)); } if (x.geometry.index) q.setIndex(Array.from(x.geometry.index.array));
    const o = x.material, m = new T.MeshPhysicalMaterial({ metalness: o.metalness, roughness: o.roughness, side: T.DoubleSide, map: tx(o.map, true), normalMap: tx(o.normalMap), bumpMap: tx(o.bumpMap), bumpScale: o.bumpScale, roughnessMap: tx(o.roughnessMap), metalnessMap: tx(o.metalnessMap), vertexColors: !!o.vertexColors, clearcoat: o.clearcoat || 0, clearcoatRoughness: o.clearcoatRoughness || 0, envMapIntensity: o.envMapIntensity ?? 1 }); m.color.setRGB(o.color.r, o.color.g, o.color.b); if (o.normalScale) m.normalScale.set(o.normalScale.x, o.normalScale.y); chain(m);
    if (x.isInstancedMesh) for (let i = 0; i < x.count; i++) { const M = new T.Matrix4().fromArray(x.instanceMatrix.array, i * 16), y = new T.Mesh(q, m); y.matrixAutoUpdate = false; y.matrix.fromArray(x.matrixWorld.elements).multiply(M); g.add(y); } else { const y = new T.Mesh(q, m); y.matrixAutoUpdate = false; y.matrix.fromArray(x.matrixWorld.elements); g.add(y); } });
  g.userData.yaw = v.m.yaw || 0; v.destroy(); return g;
}
/* 선 그림뿐이던 점토판·갑골·파피루스: 그림의 무늬를 그대로 새긴 입체로 세운다 */
async function fromSvg(id, svg) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, NS = 'http://www.w3.org/2000/svg', keep = { cuneiform: ['g[fill="#6b4727"]', 'g[stroke="#8c6138"],g[fill="#a9805a"]'], 'oracle-bone': ['g[fill="#4b3415"]', 'g[stroke="#7b2f16"]'], papyrus: ['g[fill="#3c2a12"]'] }[id];
  const ink = async sel => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('xmlns', NS); s.setAttribute('viewBox', '0 0 480 360'); s.setAttribute('width', 1920); s.setAttribute('height', 1440); sel.forEach(q => doc.querySelectorAll(q).forEach(n => s.append(n.cloneNode(true)))); const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await im.decode(); const c = document.createElement('canvas'); c.width = 1920; c.height = 1440; const x = c.getContext('2d', { willReadFrequently: true }); x.filter = id === 'papyrus' ? 'none' : 'blur(1.6px)'; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, 1920, 1440).data; const px = (X, Y) => d[(Math.min(1439, Math.max(0, Y)) * 1920 + Math.min(1919, Math.max(0, X))) * 4 + 3] / 255; return id === 'cuneiform' ? (u, v) => { const X = u * 4 - .5, Y = v * 4 - .5, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j; return (px(i, j) * (1 - a) + px(i + 1, j) * a) * (1 - b) + (px(i, j + 1) * (1 - a) + px(i + 1, j + 1) * a) * b; } : (u, v) => px(u * 4 | 0, v * 4 | 0); };
  const A = await ink([keep[0]]), B2 = keep[1] ? await ink([keep[1]]) : () => 0, g = new T.Group(), ns = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }, sm = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b); return (ns(X, Y) * (1 - f) + ns(X + 1, Y) * f) * (1 - h) + (ns(X, Y + 1) * (1 - f) + ns(X + 1, Y + 1) * f) * h; }, fb = (x, y) => sm(x, y) * .5 + sm(x * 2.1, y * 2.1) * .28 + sm(x * 4.3, y * 4.3) * .22;
  /* 바깥선 안쪽 거리 0(가장자리)~1(속) */
  const poly = id === 'oracle-bone' ? (() => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', [...doc.querySelectorAll('path')].find(n => n.getAttribute('fill') === 'url(#b)').getAttribute('d')); const L = p.getTotalLength(), o = []; for (let i = 0; i < 360; i++) { const q = p.getPointAtLength(L * i / 360); o.push([q.x, q.y]); } return o; })() : null;
  const box = { cuneiform: [136, 46, 344, 300], 'oracle-bone': [110, 22, 370, 330], papyrus: [92, 74, 388, 290] }[id], cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, S = 1 / 150, thick = { cuneiform: .17, 'oracle-bone': .055, papyrus: .004 }[id];
  const ray = a => { if (!poly) { const w = (box[2] - box[0]) / 2, h = (box[3] - box[1]) / 2, n = 7, c = Math.abs(Math.cos(a)) / w, s = Math.abs(Math.sin(a)) / h; return (1 + (fb(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 9) - .5) * .05) / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n); } const dx = Math.cos(a), dy = Math.sin(a); let best = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue; const t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / D, u = ((p[0] - cx) * dy - (p[1] - cy) * dx) / D; if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); } return best; };
  const C = { cuneiform: [.50, .315, .175], 'oracle-bone': [.66, .55, .36], papyrus: [.60, .44, .215] }[id], P = [], N = [], K = [], E = [], I = [];
  if (id === 'papyrus') {
    const nx = 1500, ny = 1080, X = (i) => box[0] + (box[2] - box[0]) * i / nx, Y = j => box[1] + (box[3] - box[1]) * j / ny, z = (u, v) => .10 * Math.pow((u - cx) / 148, 2) + .012 * (fb(u * .03, v * .03) - .5) + .0010 * (Math.sin(v * 1.1) + Math.sin(u * 1.3));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = X(i), v = Y(j) + (fb(u * .05, j ? 9 : 3) - .5) * (j === 0 || j === ny ? 5 : 0), k = A(u, v), r = B2(u, v), f = .90 + .10 * (ns(Math.floor(v * 1.7), Math.floor(u / 23)) * .5 + ns(Math.floor(u * 1.5), Math.floor(v / 31) + 77) * .5) + (fb(u * .02, v * .02) - .5) * .35; const c = C.map(q => q * f); P.push((u - cx) * S, (cy - v) * S, z(u, v)); K.push(...c.map((q, a) => q * (1 - k * .93) * (1 - r) + [.30, .045, .018][a] * r)); E.push(.3, 1); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  } else {
    const cu = id === 'cuneiform', na = cu ? 2600 : 1100, rows = (side) => { const nr = cu ? side > 0 ? 760 : 60 : 340, o = P.length / 3; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2, e = RAY[i % na], t = Math.pow(j / nr, cu ? 1 : .72), u = cx + Math.cos(a) * e * t, v = cy + Math.sin(a) * e * t, rim = Math.sqrt(Math.max(0, 1 - Math.pow(t, id === 'cuneiform' ? 9 : 14))), k = side > 0 ? A(u, v) : 0, q = side > 0 ? B2(u, v) : 0; let h = thick * rim * (1 + (id === 'cuneiform' ? .22 * (1 - t * t) : .5 * (1 - t * t))) + (fb(u * .045, v * .045) - .5) * .014 * rim; h -= k * (cu ? .032 : .014) + q * (cu ? .006 + .016 * fb(u * .35, v * .35) : .008); let d = 0; if (id === 'oracle-bone' && side > 0) { const su = Math.min(Math.abs(u - cx), ...[104, 160, 226, 278].map(y => Math.abs(v - y - 9 * Math.sin((u - cx) * .025)))); d = Math.exp(-su * su * .9); h -= d * .010; } const f = .82 + fb(u * .03 + 4, v * .03) * .38; P.push((u - cx) * S, (cy - v) * S, side * h); K.push(...C.map((c, m) => c * f * (1 - k * (id === 'cuneiform' ? .55 : .94)) * (1 - d * .45) * (1 - q * (cu ? .20 : [.55, .8, .85][m])))); E.push(t > .97 ? .9 : .3, 1); }
      for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = o + j * (na + 1) + i, b = a + na + 1; side > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); } }, RAY = Array.from({ length: na }, (_, i) => ray(i / na * Math.PI * 2)); rows(1); rows(-1);
  }
  const q = geo({ p: P, n: N.length ? N : new Array(P.length).fill(0), c: K, e: E, i: I }); q.computeVertexNormals(); const site = { ...siteOf(id), wear: 'used', unit: id === 'papyrus' ? 1.2 : 1.1, metal: 1 }, body = new T.Group(), key = id === 'cuneiform' ? 'plaster' : 'paper'; body.add(new T.Mesh(q, mat(key, site)));
  const tint = (g0, c) => { const n = g0.attributes.position.count; g0.setAttribute('color', new T.Float32BufferAttribute(new Array(n).fill(c).flat(), 3)); g0.setAttribute('umEdge', new T.Float32BufferAttribute(new Array(n).fill([.3, 1]).flat(), 2)); return g0; };
  const hh = (box[3] - box[1]) / 2 * S; if (id === 'papyrus') for (const s of [-1, 1]) { const roll = []; for (let i = 0; i <= 420; i++) { const a = i / 420 * Math.PI * 10, r = .035 + .060 * i / 420; roll.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } const p = [], n = [], ix = [], ny = 40; roll.forEach((w, i) => { for (let j = 0; j <= ny; j++) { const y = -hh - .03 + (hh * 2 + .06) * j / ny + (fb(i * .08, j ? 5 : 1) - .5) * (j === 0 || j === ny ? .035 : 0); p.push(w.x, y, w.y); n.push(0, 0, 0); } }); for (let i = 0; i < 420; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j; ix.push(a, a + 1, a + ny + 1, a + 1, a + ny + 2, a + ny + 1); } const rg = geo({ p, n, i: ix }); rg.computeVertexNormals(); const m = new T.Mesh(tint(rg, C.map(v => v * .92)), mat('paper', site)); m.position.set(s * (148 * S + .055), 0, .10); m.scale.x = s; body.add(m); const rod = new T.Mesh(tint(new T.CylinderGeometry(.022, .022, hh * 2 + .30, 24), [.13, .065, .030]), mat('wood', site)); rod.position.copy(m.position); body.add(rod); }
  /* 세움대: 놋쇠 팔 둘과 나무 받침 */
  body.position.y = hh + .13; body.rotation.x = -.20; g.add(body); const bar = (w, h, d, x, y, z, rx, k, c) => { const m = new T.Mesh(tint(new T.BoxGeometry(w, h, d, 1, 1, 1), c), mat(k, site)); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); }, hw = id === 'papyrus' ? .78 : .42; bar(hw * 2.3, .07, .52, 0, .035, -.02, 0, 'wood', [.085, .040, .020]);
  for (const s of [-1, 1]) { bar(.035, .09, .30, s * hw * .72, .11, .06, 0, 'gold', [.72, .46, .16]); bar(.035, .12, .03, s * hw * .72, .17, .215, -.2, 'gold', [.72, .46, .16]); bar(.030, hh * 1.5, .03, s * hw * .55, hh * .75 + .06, -.19 - hh * .17, -.20, 'gold', [.72, .46, .16]); }
  if (id === 'cuneiform') { const c = new T.Mesh(tint(new T.CylinderGeometry(.020, .012, .78, 3), [.48, .34, .15]), mat('wood', site)); c.rotation.set(0, .5, 1.5708 - .05); c.position.set(.30, .022, .47); g.add(c); }
  g.userData.yaw = -.42; return g;
}
/* 공용 전시대: 남색 석재 원판, 놋쇠 테 둘, 흙빛 윗면 없이 어느 도해나 같은 크기 */
function plinth() {
  const g = new T.Group(), L = (p, n = 160) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), site = { wear: 'used', unit: 3, metal: 1 }, add = (q, k, c) => { const n = q.attributes.position.count; q.setAttribute('color', new T.Float32BufferAttribute(new Array(n).fill(c).flat(), 3)); q.setAttribute('umEdge', new T.Float32BufferAttribute(new Array(n).fill([.3, 1]).flat(), 2)); q.computeVertexNormals(); const m = new T.Mesh(q, mat(k, site)); m.name = 'plinth'; g.add(m); };
  add(L([[1e-4, 0], [.955, 0]]), 'marble', [.050, .062, .088]); add(L([[.955, 0], [.960, .006], [.985, .006], [.992, 0], [.992, -.012], [.985, -.018]]), 'gold', [.80, .52, .19]); add(L([[.985, -.018], [.985, -.085], [1.000, -.100]]), 'marble', [.036, .046, .068]); add(L([[1.000, -.100], [1.022, -.100], [1.028, -.108], [1.028, -.120], [1.020, -.126]]), 'gold', [.66, .41, .14]); add(L([[1.020, -.126], [1.060, -.132], [1.060, -.170], [1.050, -.178]]), 'marble', [.030, .039, .058]);
  const f = new T.CircleGeometry(7, 96); f.rotateX(-Math.PI / 2); f.translate(0, -.178, 0); add(f, 'marble', [.010, .0165, .029]); g.children[g.children.length - 1].name = 'floor'; return g;
}
const GM = (o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { m: { value: o.map || null } }, vertexShader: 'out vec3 p,n;out vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*normal;u=uv;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `layout(location=0) out vec4 A;layout(location=1) out vec4 B;in vec3 p,n;in vec2 u;uniform sampler2D m;void main(){${o.map ? 'if(texture(m,u).a<.5)discard;' : ''}vec3 f=normalize(cross(dFdx(p),dFdy(p)));vec3 N=normalize(n+f*1e-4);if(dot(N,f)<0.&&abs(dot(N,f))>.25)N=-N;A=vec4(p,1.);B=vec4(N,1.);}` });
const DM = (o = {}) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { m: { value: o.map || null } }, vertexShader: 'varying float z;varying vec2 u;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);z=gl_Position.z*.5+.5;u=uv;}', fragmentShader: `varying float z;varying vec2 u;uniform sampler2D m;void main(){${o.map ? 'if(texture2D(m,u).a<.5)discard;' : ''}gl_FragColor=vec4(z,0.,0.,1.);}` });
const MASK = [0, 0xffffff].map(c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })), gm = GM(), dm = DM(), swap = (S, f) => { const L = []; S.traverse(x => { if (x.isMesh) { L.push([x, x.material]); x.material = f(x.material); } }); return () => L.forEach(([x, m]) => { x.material = m; }); };
const ACC = new T.ShaderMaterial({ blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, transparent: true, uniforms: { A: { value: null }, B: { value: null }, S: { value: null }, M: { value: new T.Matrix4() }, d: { value: new T.Vector3() }, k: { value: new T.Vector4() }, px: { value: 0 } }, vertexShader: QV,
  fragmentShader: `varying vec2 v;uniform sampler2D A,B,S;uniform mat4 M;uniform vec3 d;uniform vec4 k;uniform float px;void main(){vec4 a=texture2D(A,v);if(a.a<.5){gl_FragColor=vec4(0.);return;}vec3 n=texture2D(B,v).xyz;float c=dot(n,d),s=0.;if(c>0.||k.x>0.){vec3 q=(M*vec4(a.xyz+n*(px*1.6*sqrt(max(0.,1.-c*c))+px*.35),1.)).xyz*.5+.5;vec2 t=q.xy/px*SZ-.5,f=fract(t),o=(floor(t)+.5);o=o/RES;float e=1./RES,z=q.z-BI;
  vec4 h=vec4(texture2D(S,o).r,texture2D(S,o+vec2(e,0.)).r,texture2D(S,o+vec2(0.,e)).r,texture2D(S,o+vec2(e,e)).r);vec4 l=step(vec4(z),h);s=mix(mix(l.x,l.y,f.x),mix(l.z,l.w,f.x),f.y);}c=max(c,0.);gl_FragColor=vec4(s*k.x,s*c*k.y,c*k.y,0.);}`.replace(/RES/g, SMN + '.').replace('q.xy/px*SZ', 'q.xy*' + SMN + '.').replace('BI', '.0009') });
const NORMV = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { S: { value: null } }, vertexShader: QV, fragmentShader: 'varying vec2 v;uniform sampler2D S;void main(){vec4 s=texture2D(S,v);gl_FragColor=vec4(s.r,s.b>0.?clamp(s.g/s.b*1.18,0.,1.):1.,0.,1.);}' });
function visibility(S, cam, rad) {
  let un = swap(S, m => m.alphaTest ? GM({ map: m.map }) : gm); R.setRenderTarget(G); R.setClearColor(0, 0); R.clear(); R.render(S, cam); un();
  const lc = new T.OrthographicCamera(-rad, rad, rad, -rad, .01, rad * 6), U = ACC.uniforms, mid = new T.Vector3(0, .5, 0), floor = S.getObjectByName('floor'); U.A.value = G.textures[0]; U.B.value = G.textures[1]; U.S.value = SM.texture; U.px.value = rad * 2 / SMN;
  un = swap(S, m => m.alphaTest ? DM({ map: m.map }) : dm); R.setRenderTarget(VIS[0]); R.setClearColor(0, 0); R.clear();
  const shot = (d, kx, ky, ground) => { lc.position.copy(mid).addScaledVector(d, rad * 3); lc.up.set(Math.abs(d.y) > .97 ? 1 : 0, Math.abs(d.y) > .97 ? 0 : 1, 0); lc.lookAt(mid); lc.updateMatrixWorld(); const hid = []; if (!ground) S.traverse(x => { if (x.isMesh && (x.name === 'plinth' || x.name === 'floor')) { x.visible = false; hid.push(x); } }); else if (floor) { floor.visible = false; hid.push(floor); } R.setRenderTarget(SM); R.setClearColor(0xffffff, 1); R.clear(); R.render(S, lc); hid.forEach(x => { x.visible = true; }); U.M.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); U.d.value.copy(d); U.k.value.set(kx, ky, 0, 0); pass(ACC, VIS[0], false); };
  const sun = V3(LIGHT.sun).normalize(), a = new T.Vector3().crossVectors(sun, new T.Vector3(0, 1, 0)).normalize(), b = new T.Vector3().crossVectors(sun, a); for (let i = 0; i < LIGHT.rays; i++) { const r = Math.sqrt((i + .5) / LIGHT.rays) * LIGHT.soft, t = i * 2.39996; shot(sun.clone().addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)).normalize(), 1 / LIGHT.rays, 0, true); }
  for (let i = 0; i < LIGHT.sky; i++) { const y = 1 - 1.5 * (i + .5) / LIGHT.sky, r = Math.sqrt(1 - y * y), t = i * 2.39996 + .3; shot(new T.Vector3(r * Math.cos(t), y, r * Math.sin(t)), 0, y > 0 ? 1 : .42, y > 0); }
  un(); NORMV.uniforms.S.value = VIS[0].texture; pass(NORMV, VIS[1]); VU.hVis.value = VIS[1].texture;
}
/* ACES(three 의 ACESFilmic) · 번짐 · 다크 아틀라스 바탕 · 금선 액자 */
const OUTM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { S: { value: null }, A: { value: null }, r: { value: new T.Vector2(W, H) }, pc: { value: new T.Vector2() } }, vertexShader: QV, fragmentShader: `varying vec2 v;uniform sampler2D S,A;uniform vec2 r,pc;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float box(vec2 p,vec2 b,float q){vec2 d=abs(p)-b+q;return length(max(d,0.))+min(max(d.x,d.y),0.)-q;}
void main(){vec3 c=texture2D(S,v).rgb,w=texture2D(A,v).xyz;float a=texture2D(A,v).a,u=r.y/800.;vec2 p=(v-.5)*r/u;
vec3 bg=mix(vec3(.0042,.0092,.0190),vec3(.0125,.0265,.0500),exp(-dot((p-vec2(0.,-30.))/vec2(520.,330.),(p-vec2(0.,-30.))/vec2(520.,330.))*1.2));
/* 지도의 경위선: 아주 옅은 금선 */
vec2 g=p-vec2(0.,-1180.);float R=length(g),an=atan(g.x,g.y);float l=smoothstep(1.3,.3,abs(mod(R+55.,110.)-55.))+smoothstep(1.3,.3,abs(mod(an*R+75.*R/1180.,150.*R/1180.)-75.*R/1180.));bg+=vec3(.95,.70,.34)*.0085*min(l,1.)*smoothstep(-210.,60.,p.y);
float fl=(w.y<-.17&&a>.5)?smoothstep(3.0,1.05,length(w.xz)):a;c=mix(bg,c,fl);
vec3 b=vec3(0.);float n=0.;for(int i=0;i<110;i++){float f=float(i);vec2 o=vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/110.)*24.*u/r;b+=min(max(texture2D(S,v+o).rgb-.95,0.),3.)*texture2D(A,v+o).a;n++;}c+=b/n*.28;
c*=1.-.30*smoothstep(.55,1.25,length(p/vec2(640.,400.)));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
vec3 o=gl_FragColor.rgb;float e=box(p,vec2(624.,384.),14.),s1=smoothstep(1.5,.5,abs(e)),e2=box(p,vec2(615.,375.),7.),s2=smoothstep(1.,.2,abs(e2))*.42;vec3 au=mix(vec3(.62,.47,.24),vec3(.95,.83,.58),.5+.5*sin((p.x-p.y)*.0045+.8));o=mix(o,au,s1*.85);o=mix(o,au,s2);o*=1.-.45*smoothstep(0.,8.,e);
gl_FragColor=vec4(o+(h(gl_FragCoord.xy)-.5)/255.,1.);}` });
export async function start(o) {
  document.title = 'heritage'; const cv = document.createElement('canvas'); R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.toneMapping = T.NoToneMapping;
  G = rt(W, H, T.FloatType, 2); VIS = [rt(W, H, T.FloatType, 1, false), rt(W, H, T.HalfFloatType, 1, false)]; HDR = rt(W, H, T.HalfFloatType); SM = rt(SMN, SMN, T.FloatType); HDR.texture.minFilter = HDR.texture.magFilter = T.LinearFilter;
  const M = await import(o.materials + 'index.js'); um = await M.create(T, { tier: o.tier || 'HIGH', set: { aniso: 8, glint: 1 } }).load(['stone', 'soil', 'sand', 'wood', 'metal', 'cloth', 'water']); pack = USAN_AAA.create(T, { texSize: 1024, anisotropy: 8 }); envTex = sky(); return { um: um.stats(), gl: R.capabilities.maxTextureSize };
}
export async function shoot(id, o = {}) {
  const site = siteOf(id), S = new T.Scene(), holder = new T.Group(); let obj, src, done = null, yaw = VIEW.yaw;
  if (o.svg) { obj = await fromSvg(id, o.svg); src = 'svg-3d'; yaw = obj.userData.yaw; } else if (o.relic) { obj = await fromRelic(o.relic); src = 'relic'; yaw = o.yaw ?? obj.userData.yaw; }
  else if (AAA[id] && !o.plain) { const m = pack.build(AAA[id], { base: !!site.land }); done = m; obj = new T.Group(); const L0 = m.lod.levels[0].object; L0.removeFromParent(); obj.add(L0); L0.children.filter(x => /^(plinth|brass)$/.test(x.name)).forEach(x => x.removeFromParent()); Object.values(m.mats).forEach(chain); L0.traverse(x => { if (x.isMesh) { x.matrixAutoUpdate = true; } }); src = 'aaa'; yaw = o.yaw ?? site.yaw ?? VIEW.yaw; } else { obj = fromKit(id, site); src = 'kit-v2'; yaw = site.yaw ?? yaw; }
  /* 전시대 위에 앉힌다 */
  obj.updateMatrixWorld(true); const pts = [], q = new T.Vector3(); let tri = 0, r = 0, lo = 1e9, hi = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; obj.traverse(x => { if (!x.isMesh) return; const p = x.geometry.attributes.position; tri += (x.geometry.index ? x.geometry.index.count : p.count) / 3; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld); pts.push(q.x, q.y, q.z); lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } });
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < pts.length; i += 3) r = Math.max(r, Math.hypot(pts[i] - cx, pts[i + 2] - cz)); let k = Math.min(VIEW.foot / r, VIEW.tall / (hi - lo)); holder.add(obj); obj.position.set(-cx, -lo, -cz); holder.scale.setScalar(k); holder.rotation.y = yaw; S.add(holder, plinth());
  const cam = new T.PerspectiveCamera(VIEW.fov, W / H, .5, 30), D = VIEW.dist, look = new T.Vector3(0, VIEW.look, 0); cam.position.set(0, look.y + D * Math.sin(VIEW.pitch), D * Math.cos(VIEW.pitch)); cam.lookAt(look); cam.updateMatrixWorld(); S.updateMatrixWorld(true);
  for (let n = 0; n < 12; n++) { let top = 0, side = 0; for (let i = 0; i < pts.length; i += 3) { q.set(pts[i] - cx, pts[i + 1] - lo, pts[i + 2] - cz).multiplyScalar(k).applyAxisAngle(cam.up, yaw).project(cam); top = Math.max(top, q.y); side = Math.max(side, Math.abs(q.x)); } const f = Math.max(top / .885, side / .90); if (f <= 1.002) break; k /= f * 1.004; } holder.scale.setScalar(k); S.updateMatrixWorld(true);
  const sun = new T.DirectionalLight(new T.Color().setRGB(...LIGHT.sunC), LIGHT.sunI); sun.position.copy(V3(LIGHT.sun)); S.add(sun); S.environment = envTex; S.environmentIntensity = LIGHT.env; S.traverse(x => { x.frustumCulled = false; });
  visibility(S, cam, 1.62); R.setRenderTarget(HDR); R.setClearColor(0, 0); R.clear(); R.render(S, cam);
  OUTM.uniforms.S.value = HDR.texture; OUTM.uniforms.A.value = G.textures[0]; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = LIGHT.exp; OUTM.needsUpdate = true; pass(OUTM, null); R.toneMapping = T.NoToneMapping; const url = R.domElement.toDataURL('image/png');
  /* 점검용: 모형만 흰색인 그림 */
  R.setClearColor(0, 1); const L = []; S.traverse(x => { if (x.isMesh) { L.push([x, x.material]); x.material = /^(plinth|floor)$/.test(x.name) ? MASK[0] : MASK[1]; } }); R.setRenderTarget(null); R.render(S, cam); const mask = R.domElement.toDataURL('image/webp', .9); L.forEach(([x, m]) => { x.material = m; });
  const err = R.getContext().getError(); if (done) done.dispose(); S.traverse(x => { if (x.geometry) x.geometry.dispose(); }); Object.values(mats).forEach(m => m.dispose()); mats = {}; R.renderLists.dispose(); return { url, mask, info: { src, tris: Math.round(tri), before: USANNOTE_LANDMARKS.builders[id] ? (() => { const k = new USANNOTE_LANDMARKS.Kit(); USANNOTE_LANDMARKS.builders[id].call(null, k); return k.pos.length / 9; })() : 0, scale: +k.toFixed(4), err } };
}
