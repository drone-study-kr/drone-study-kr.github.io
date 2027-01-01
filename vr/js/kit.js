/* One Earth VR · 장면 만들기 공통 도구: 난수, 하늘, 무늬, 타원 고리, 발판, 모형 읽기
   그림과 모형은 저장소에 이미 있는 것을 읽기만 한다(assets/war-engine, assets/usan-world). 이 폴더 밖의 파일은 고치지 않는다 */
import * as THREE from 'three';

export const ROOT = new URL('../../', import.meta.url).href;      /* 사이트 맨 위 */
export const HERE = new URL('../', import.meta.url).href;         /* vr/ */
const WAR = ROOT + 'assets/war-engine/';

/* ── 셈 ── */
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let a = Math.imul(s ^ s >>> 15, 1 | s); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function n2(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); }
export function fbm(x, y, o = 4) { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x + i * 17.3, y + i * 9.1); t += a; a *= .5; x *= 2.03; y *= 2.03; } return s / t; }

/* ── 그림 ── */
const TL = new THREE.TextureLoader(), cache = new Map();
function load(url) { if (!cache.has(url)) cache.set(url, TL.loadAsync(url).catch(e => { cache.delete(url); throw new Error('그림을 불러오지 못했습니다: ' + url); })); return cache.get(url); }
/* 재질 무늬. c0 도장 강판 · c1 녹슨 강판 · c2 나무 · c3 콘크리트 · c5 구름 얼룩 · c6 흙, n* 은 요철(RG = 기울기, B = 거칠기) */
export async function tile(name, rep = 1, color = true) {
  const t = (await load(WAR + 'tex/' + name + '.webp')).clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(rep); t.anisotropy = 4; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
/* 얼룩이 센 무늬를 평균 쪽으로 눌러 넓은 면에 쓴다. k = 남길 대비 */
export async function soft(name, rep, k = .5) {
  const im = (await load(WAR + 'tex/' + name + '.webp')).image, S = 512, c = document.createElement('canvas'), q = document.createElement('canvas'); c.width = c.height = S; q.width = q.height = 1; const x = c.getContext('2d'), y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(im, 0, 0, 1, 1); const [r, g, b] = y.getImageData(0, 0, 1, 1).data;
  x.drawImage(im, 0, 0, S, S); x.globalAlpha = 1 - k; x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, S, S); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(rep); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export async function picture(url) { const t = await load(url); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; }
/* n* 무늬의 B 에는 거칠기가 들어 있어, 법선의 z 는 RG 에서 되살린다 */
export function rg(m) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]+;/, 'vec3 mapN = vec3( texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0, 1.0 );')); }; m.customProgramCacheKey = () => 'rg'; return m; }

/* ── 하늘 ── 파노라마(가로 = 방위각). half: 위쪽 반구, 세로 = (고도/90°)^.625 · full: 온 구면. 값은 sqrt(밝기) */
export const SKY_GLSL = `
uniform sampler2D skyMap; uniform float skyRot, skyGain; uniform vec3 skyTint, skyLow;
vec3 skyAt(vec3 d){
  float u = atan(d.z, d.x) / 6.2831853 + .5 + skyRot;
#ifdef FULL_SKY
  float v = asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5;
  vec3 c = texture2D(skyMap, vec2(u, v)).rgb; return c * c * skyGain * skyTint;
#else
  float v = pow(max(asin(clamp(d.y, 0., 1.)) / 1.5707963, 1e-5), .625);
  vec3 c = texture2D(skyMap, vec2(u, clamp(v, .002, .998))).rgb; c = c * c * skyGain * skyTint;
  return mix(skyLow, c, smoothstep(-.005, .16, d.y));
#endif
}`;
export function sky(map, { full = false, rot = 0, gain = 1, tint = [1, 1, 1], low = [0, 0, 0] } = {}) {
  const uniforms = { skyMap: { value: map }, skyRot: { value: rot }, skyGain: { value: gain }, skyTint: { value: new THREE.Color(...tint) }, skyLow: { value: new THREE.Color(...low) } };
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false, defines: full ? { FULL_SKY: 1 } : {},
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: SKY_GLSL + `varying vec3 vD; void main(){ gl_FragColor = vec4(skyAt(normalize(vD)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), m); s.renderOrder = -10; s.frustumCulled = false; s.userData.sky = true; return s;
}

/* ── 도형 ── */
export function merge(list) {      /* [{ g, color:[r,g,b], m:Matrix4 }] → 하나의 도형 + 꼭짓점 색 */
  const P = [], N = [], U = [], C = [];
  for (const { g, color = [1, 1, 1], m } of list) {
    let q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m);
    const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); C.push(...color); }
    q.dispose();
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
export const mat4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
export function instanced(g, m, list, colors) {
  const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((q, i) => o.setMatrixAt(i, q)); if (colors) colors.forEach((c, i) => o.setColorAt(i, c));
  o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); return o;
}
/* 타원을 따라 단면을 돌린다. prof: [[a, b, y, 색 밝기]] 이웃한 두 점마다 띠 하나(각이 살아 있게 꼭짓점을 나눈다). shade(i, n, k) 는 칸마다 밝기 */
export function sweep(prof, seg = 200, { uv = .15, flip = false, shade } = {}) {
  const P = [], N = [], U = [], C = [], I = [], T = []; let len = 0;
  for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; T.push([Math.cos(t), Math.sin(t)]); }
  let run = 0;
  for (let k = 0; k + 1 < prof.length; k++) {
    const A = prof[k], B = prof[k + 1]; if (!A || !B) { run = 0; continue; }
    const base = P.length / 3, dr = ((B[0] - A[0]) + (B[1] - A[1])) / 2, dy = B[2] - A[2], L = Math.hypot(dr, dy) || 1e-6; len = 0;
    for (let i = 0; i <= seg; i++) {
      const [c, s] = T[i], ra = (A[0] + A[1]) / 2; let nx = c / (A[0] || 1), nz = s / (A[1] || 1); const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const sg = flip ? -1 : 1, hx = dy / L * sg, hy = -dr / L * sg, u = i / seg * Math.PI * 2 * ra * uv, sh = shade ? shade(i % seg, k) : 1;
      for (const [Q, v] of [[A, run], [B, run + L]]) { P.push(Q[0] * c, Q[2], Q[1] * s); N.push(nx * hx, hy, nz * hx); U.push(u, v * uv); const q = (Q[3] === undefined ? 1 : Q[3]) * sh; C.push(q, q, q); }
    }
    for (let i = 0; i < seg; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
    run += L;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

/* ── 전망 발판 ── 허공에서 어지럽지 않도록 발밑에 늘 보이는 단단한 바닥과 1.1 m 난간을 둔다 */
export async function deck(r = 5, { wood = [.50, .40, .29], rail = [.20, .19, .18], lit = 0 } = {}) {
  const g = new THREE.Group(), map = await soft('c2', .5, .55), floorG = new THREE.CircleGeometry(r, 56); floorG.rotateX(-Math.PI / 2);
  { const p = floorG.attributes.position, u = floorG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); }
  const top = new THREE.Mesh(floorG, new THREE.MeshStandardMaterial({ map, color: new THREE.Color(...wood).multiplyScalar(1.7), roughness: .82 })); top.receiveShadow = true; g.add(top);
  const parts = [], R = r - .12, n = Math.round(r * 2.4), box = new THREE.BoxGeometry(1, 1, 1);
  parts.push({ g: new THREE.CylinderGeometry(r + .05, r - .35, .42, 56, 1, true), m: mat4(0, -.215, 0), color: rail }, { g: new THREE.CircleGeometry(r - .35, 48), m: mat4(0, -.425, 0, 0, 1, 1, 1, Math.PI / 2), color: rail.map(v => v * .7) });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; parts.push({ g: box, m: mat4(Math.cos(a) * R, .55, Math.sin(a) * R, -a, .032, 1.1, .024), color: rail }); }
  for (const [y, t] of [[1.1, .024], [.74, .006], [.4, .006]]) parts.push({ g: new THREE.TorusGeometry(R, t, 6, 72), m: mat4(0, y, 0, 0, 1, 1, 1, Math.PI / 2), color: y > 1 ? rail.map(v => v * 1.9) : rail });
  const frame = new THREE.Mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .35 })); frame.castShadow = true; g.add(frame);
  if (lit) { const e = new THREE.Mesh(new THREE.TorusGeometry(r - .3, .02, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .74, .42).multiplyScalar(lit) })); e.rotation.x = Math.PI / 2; e.position.y = .02; g.add(e); }
  g.userData.r = r; return g;
}

/* ── 모형(.bin) ── assets/war-engine/src/assets.js 와 같은 형식. gzip + 머리말 JSON + 꼭짓점. 색은 tint^2, 그늘은 tint.a */
const bins = new Map();
export function model(name) {
  if (!bins.has(name)) bins.set(name, (async () => {
    const r = await fetch(WAR + 'models/' + name + '.bin'); if (!r.ok) throw new Error(name + ' ' + r.status);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, M = {};
    for (const p of h.parts) {
      const Q = new Uint16Array(b, o + p.P, p.vc * 4), N = new Int8Array(b, o + p.N, p.vc * 4), K = new Uint8Array(b, o + p.C, p.vc * 4), pos = new Float32Array(p.vc * 3), nor = new Float32Array(p.vc * 3), col = new Float32Array(p.vc * 3), g = new THREE.BufferGeometry();
      for (let i = 0; i < p.vc; i++) { const ao = .35 + .65 * K[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + Q[i * 4 + k] / 65535 * p.sz[k]; nor[i * 3 + k] = N[i * 4 + k] / 127; col[i * 3 + k] = (K[i * 4 + k] / 255) ** 2 * ao; } }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, o + p.U, p.vc * 2), 2));
      g.setIndex(new THREE.BufferAttribute(p.i32 ? new Uint32Array(b, o + p.I, p.ic) : new Uint16Array(b, o + p.I, p.ic), 1)); g.computeBoundingSphere(); g.userData = { pv: p.pv, shared: true }; M[p.n] = g;
    }
    return M;
  })().catch(e => { bins.delete(name); throw e; }));
  return bins.get(name);
}

/* 장면을 떠날 때 그래픽 메모리를 비운다. 함께 쓰는 모형과 원본 그림은 남긴다 */
export function dispose(root) {
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { for (const k of ['map', 'normalMap', 'bumpMap', 'alphaMap']) if (m[k]) m[k].dispose(); m.dispose(); }
    if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
  });
}
