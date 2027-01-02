/* C. 인물: 공용 인물 생성기(assets/characters-aaa)가 만든 사람을 WebGPU · WebGL2 공용 재질로 무리 지어 그린다
   이어받은 것: 얼굴 · 체형 · 복식 · 계급(characters-aaa), 발자국을 먼저 정하고 발을 거기에 못 박는 IK 와 걸음 계획(노르망디 v2 men.js · cast.js), 젖음 · 진흙 · 그을음 재질, 1인칭에서 머리를 뺀 망
   새로 만든 것: 뼈 그림 한 장으로 여러 명을 한 번에 그리기(인스턴싱), 거리 단계와 거리별 자세 갱신 간격, 디딘 발 쪽으로 실리는 무게중심, 비탈에 맞춘 몸 기울기, 가까운 위험에 저마다 다르게 반응하기
   같은 시각이면 같은 자세다. 사람마다 걸음의 위상 · 버릇 · 반응 시간이 달라 동작이 겹치지 않는다 */
import * as T3 from './three.js';
import { attribute, texture, textureLoad, varying, uv, vec2, vec3, vec4, float, int, ivec2, mat4, mix, smoothstep, clamp, step, max, min, abs, pow, sin, cos, dot, normalize, output, positionWorld, cameraPosition, normalWorld, faceDirection, transformNormalToView, normalView, positionGeometry } from './tsl.js';
import { makeDNA, distance } from '../deps/characters-aaa/src/dna.js';
import { build, silhouette, palette, actor as makeActor } from '../deps/characters-aaa/src/build.js';
import { BONES, B } from '../deps/characters-aaa/src/rig.js';
import { Agent } from '../deps/characters-aaa/src/behavior.js';
import { M, V } from '../deps/characters-aaa/src/math.js';
import { solve, P, spine, hold, frame, onChest } from '../deps/characters-aaa/src/pose.js';
import { paintFace } from '../deps/characters-aaa/src/face-paint.js';
import { makeTileTexture, paintDecals } from '../deps/characters-aaa/src/kit.js';
import { ss, lerp, clamp as cl, hash, rng } from './util.js';
import { glow, lift } from './subject.js';
import { plan } from './steps.js';
export { plan };
const TAU = Math.PI * 2;

/* 꼭짓점 배열 → 버퍼 두 벌(WebGPU 의 꼭짓점 버퍼 한도 8개 안). 실수 20바이트 + 정수 24바이트 */
function pack(a) {
  const n = a.position.length / 3, F = new Float32Array(n * 5), I = new Uint8Array(n * 24), q = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let k = 0; k < n; k++) { F.set([a.position[k * 3], a.position[k * 3 + 1], a.position[k * 3 + 2], a.uv[k * 2], a.uv[k * 2 + 1]], k * 5); const o = k * 24, held = a.skinIndex[k * 4] === B.prop || a.skinIndex[k * 4] === B.load;
    for (let j = 0; j < 3; j++) { I[o + j] = q(a.normal[k * 3 + j] * .5 + .5); I[o + 4 + j] = q(a.color[k * 3 + j] / 1.6); } I[o + 3] = held ? 255 : 0; I[o + 7] = [0, 3, 4, 5].includes(a.aMat[k * 4 + 3]) ? 0 : 255; I[o + 8] = a.aMat[k * 4]; I[o + 9] = q(a.aMat[k * 4 + 1]); I[o + 10] = q(a.aMat[k * 4 + 2]); I[o + 11] = a.aMat[k * 4 + 3]; for (let j = 0; j < 4; j++) { I[o + 12 + j] = q(Math.abs(a.aWx[k * 4 + j])); I[o + 16 + j] = a.skinIndex[k * 4 + j]; I[o + 20 + j] = q(a.skinWeight[k * 4 + j]); } }
  const g = new T3.InstancedBufferGeometry(), f = new T3.InterleavedBuffer(F, 5), u = new T3.InterleavedBuffer(I, 24), A = (b, s, o, nrm) => new T3.InterleavedBufferAttribute(b, s, o, nrm); g.setAttribute('position', A(f, 3, 0)); g.setAttribute('uv', A(f, 2, 3)); ['bN', 'bC', 'bM', 'bW', 'bI', 'bG'].forEach((k, i) => g.setAttribute(k, A(u, 4, i * 4, true))); g.setIndex(new T3.BufferAttribute(a.index, 1)); g.userData.tris = a.index.length / 3; return g;
}
/* 원경 윤곽(1~2천 삼각형)을 같은 버퍼 모양으로 */
function packFar(f, pal) { const n = f.position.length / 3, a = { position: f.position, normal: f.normal, uv: new Float32Array(n * 2), color: new Float32Array(n * 3), aMat: new Float32Array(n * 4), aWx: new Float32Array(n * 4), skinIndex: new Uint8Array(n * 4), skinWeight: new Float32Array(n * 4), index: f.index }; for (let k = 0; k < n; k++) { const s = f.aBone[k * 4 + 3]; for (let j = 0; j < 3; j++) a.color[k * 3 + j] = pal[s * 4 + j]; a.aMat.set([0, s === 5 ? .45 : .86, s === 5 ? .8 : 0, s === 0 ? 3 : 2], k * 4); a.skinIndex.set([f.aBone[k * 4], f.aBone[k * 4 + 1], 0, 0], k * 4); const w = f.aBone[k * 4 + 2]; a.skinWeight.set([w, 1 - w, 0, 0], k * 4); } return pack(a); }
/* 1인칭: 머리와 목의 삼각형만 뺀다. 자기 투구 안쪽이 화면을 가리지 않는다 */
function headless(a) { const keep = [], top = v => { let w = 0; for (let j = 0; j < 4; j++) { const b = a.skinIndex[4 * v + j]; if (b === B.head || b === B.neck) w += a.skinWeight[4 * v + j]; } return w > .2; }; for (let k = 0; k < a.index.length; k += 3) if (!top(a.index[k]) && !top(a.index[k + 1]) && !top(a.index[k + 2])) keep.push(a.index[k], a.index[k + 1], a.index[k + 2]); return Object.assign({}, a, { index: new Uint32Array(keep) }); }

function makeMaterial(C, R, far) {
  const { U } = C, m = new T3.MeshStandardNodeMaterial({ side: T3.DoubleSide }), bN = attribute('bN', 'vec4'), bC = attribute('bC', 'vec4'), bM = attribute('bM', 'vec4'), bW = attribute('bW', 'vec4'), iA = attribute('iA', 'vec4') /* x y z yaw */, iB = attribute('iB', 'vec4') /* 크기 · 줄 · 씨앗 · 진흙 */, iC = attribute('iC', 'vec4') /* 천 색 rgb · 젖음 */;
  /* 뼈 행렬은 그림 한 장에서 읽는다: 한 줄이 한 사람 */
  const row = int(iB.y.add(.5)), id = attribute('bI', 'vec4').mul(255).add(.5).floor(), gw = attribute('bG', 'vec4'), el = (b, c) => textureLoad(R.tex, ivec2(int(b).mul(4).add(c), row)), skin = f => { let s = null; for (const k of far ? ['x', 'y'] : ['x', 'y', 'z', 'w']) { const q = f(id[k]).mul(gw[k]); s = s ? s.add(q) : q; } return s.div(max(far ? gw.x.add(gw.y) : gw.x.add(gw.y).add(gw.z).add(gw.w), .001)); };
  const c = cos(iA.w), s = sin(iA.w), spin = v => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))), p0 = positionGeometry, n0 = bN.xyz.mul(2).sub(1), q = skin(b => el(b, 0).xyz.mul(p0.x).add(el(b, 1).xyz.mul(p0.y)).add(el(b, 2).xyz.mul(p0.z)).add(el(b, 3).xyz)), nn = skin(b => el(b, 0).xyz.mul(n0.x).add(el(b, 1).xyz.mul(n0.y)).add(el(b, 2).xyz.mul(n0.z)));
  m.positionNode = spin(q).mul(iB.x).add(iA.xyz); const wn = varying(spin(nn)); m.normalNode = transformNormalToView(normalize(wn)).mul(faceDirection);
  const cloth = varying(bC.w), C0 = varying(bC.rgb.mul(1.6)).mul(mix(vec3(1), varying(iC.rgb), cloth)), rest = varying(p0), sp = varying(bM), ly = sp.x.mul(255).add(.5).floor(), md = sp.w.mul(255).add(.5).floor(), h = mix(rest.y, 1.05, varying(bN.w)), mudK = varying(iB.w), wetK = varying(iC.w), seed = varying(iB.z), q2 = rest.xy.add(rest.zx.mul(.53));
  if (far) { m.colorNode = C0.mul(.9); m.roughnessNode = sp.y; m.metalnessNode = sp.z; m.emissiveNode = rim(U, C0).mul(.8).add(glow(U, C0.mul(.9))); m.outputNode = vec4(output.rgb, U.oa); return lift(U, m); }
  const face = step(md, .5), patch = step(4.5, md), skinK = step(2.5, md).mul(step(md, 3.5)).add(face).min(1), steel = smoothstep(.35, .7, sp.z), fab = texture(R.tiles, q2.mul(6)).depth(int(ly)), grime = texture(R.tiles, q2.mul(1.35).add(seed.mul(1.7))).depth(int(16)).toVar(), fine = texture(R.tiles, rest.zy.add(rest.xz.mul(.61)).mul(4.3).add(seed)).depth(int(16)).toVar(), blotch = grime.r.sub(.5).mul(.8).add(grime.a.sub(.5).mul(.35)).toVar(), W = varying(bW);
  /* 젖은 금과 진흙의 높이는 선 자세로 정하므로 앉거나 엎드려도 옷에 붙어 있다. 사람마다 높이와 양이 다르다 */
  const line = mix(.46, 1.22, wetK), soak = smoothstep(line.add(.07), line.sub(.12), h.add(blotch.mul(.34))).mul(smoothstep(.02, .2, wetK)), drip = smoothstep(.52, .86, fine.a.mul(.6).add(grime.a.mul(.5)).add(wetK.mul(.22))).mul(.6).mul(smoothstep(.02, .3, wetK)), wet = clamp(max(max(soak, drip), U.rain.mul(.8)), 0, 1).mul(mix(1, .55, skinK)).toVar();
  const coat = smoothstep(mix(.2, .62, mudK), mix(.02, .24, mudK), h.add(blotch.mul(.42)).add(fine.r.sub(.5).mul(.16))).mul(grime.r.mul(.3).add(.62)), spray = smoothstep(.66, .84, fine.g.add(smoothstep(1.3, .3, h).mul(.2)).add(mudK.mul(.08))).mul(smoothstep(1.45, .6, h)).mul(.5), mud = clamp(max(coat, max(spray, W.x.mul(smoothstep(.35, .8, grime.r)).mul(.5))), 0, .92).mul(mix(1, .35, skinK)).mul(smoothstep(.3, .75, sp.z).mul(-.85).add(1)).mul(smoothstep(0, .12, mudK)).toVar();
  const soot = smoothstep(.34, .95, grime.r.add(W.y.mul(.55))).mul(W.y).mul(mix(.85, .5, skinK)).mul(U.soot), worn = W.w.mul(smoothstep(.58, .94, grime.b)).mul(.34).mul(U.age), ins = texture(R.patches, uv());
  let col = C0.mul(mix(vec3(1), texture(R.faces, uv()).rgb, face)); col = mix(col.mul(fab.b.mul(1.27)), ins.rgb, patch); col = col.mul(mix(1, grime.r.mul(.34).add(.8), skinK.oneMinus())); col = mix(col, vec3(.27, .25, .21), worn); col = mix(col, vec3(.018, .014, .012), soot); col = mix(col, col.mul(vec3(.63, .62, .61)), wet.mul(steel.oneMinus())); col = mix(col, U.mud.rgb.mul(grime.r.mul(.5).add(.62)).mul(mix(1, .66, wet)), mud);
  m.colorNode = col; m.opacityNode = mix(1, ins.a, patch); m.alphaTest = .42; const dry = sp.y.add(fab.a.sub(.5)), gloss = mix(mix(float(.52), .36, skinK), mix(.34, .16, smoothstep(.55, .72, fine.a)), steel); m.roughnessNode = clamp(mix(mix(dry, gloss, wet), .6, mud.mul(.8)), .15, 1); m.metalnessNode = sp.z.mul(mud.oneMinus());
  /* 살갗: 빛이 살 속으로 번지는 만큼 그늘 쪽이 붉다 */ m.emissiveNode = rim(U, col).add(glow(U, col)).add(col.mul(vec3(.42, .12, .05)).mul(U.keyC).mul(smoothstep(-.5, .25, dot(normalWorld, U.key)).mul(smoothstep(.55, .0, dot(normalWorld, U.key)))).mul(skinK).mul(.35));
  const pk = max(max(output.r, output.g), output.b); m.outputNode = vec4(output.rgb.div(max(pk.div(2.6), 1)), U.oa); return lift(U, m);
}
const rim = (U, col) => { const V_ = cameraPosition.sub(positionWorld).normalize(), f = pow(float(1).sub(clamp(dot(normalWorld, V_), 0, 1)), 3.2), bk = smoothstep(.35, -.75, dot(V_, U.key)).mul(.8).add(.2); return U.keyC.mul(f).mul(bk).mul(smoothstep(-.45, .5, dot(normalWorld, U.key))).mul(U.rim).mul(vec3(.55).add(col.mul(2))); };

/* 모형 만들기는 일꾼(Worker)에게 맡긴다. 못 쓰면 한 명씩 나눠 만든다 */
function maker(C) { let w = []; const wait = new Map(); let id = 0; if (C.workerURL && typeof Worker !== 'undefined') try { for (let i = 0; i < Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); i++) { const q = new Worker(C.workerURL, { type: 'module' }); q.onmessage = e => { const r = wait.get(e.data.id); wait.delete(e.data.id); r && (e.data.error ? r[1](new Error(e.data.error)) : r[0](e.data)); }; q.onerror = e => { e.preventDefault && e.preventDefault(); w = []; for (const [, r] of wait) r[1](new Error('worker')); wait.clear(); }; w.push(q); } } catch (e) { w = []; }
  const here = async (d, q) => { await new Promise(r => setTimeout(r)); const a = build(d, q).a; return { a, pal: palette(a, d), far: null }; };
  return { make: (d, q) => { if (!w.length) return here(d, q); const k = ++id; return new Promise((ok, no) => { wait.set(k, [ok, no]); w[k % w.length].postMessage({ id: k, d, q }); }).catch(() => here(d, q)); }, dispose() { w.forEach(q => q.terminate()); } }; }

/* o: {role, rank?, count, variants 서로 다른 얼굴·체형의 수, seed, dna(i) 더할 값, hero 몸마다 따로 만드는 앞사람 수, tint(i) 천 색} */
export async function makePeople(C, groups) {
  const { scene, tier, U } = C, N = groups.reduce((s, g) => s + g.men.length, 0); if (!N) return null;
  const bones = new Float32Array(BONES * 16 * N), tex = new T3.DataTexture(bones, BONES * 4, N, T3.RGBAFormat, T3.FloatType); tex.needsUpdate = true; const canvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; const t = new T3.CanvasTexture(c); t.flipY = false; t.colorSpace = T3.SRGBColorSpace; return { t, x: c.getContext('2d') }; };
  const kinds = [], people = []; let row = 0;
  groups.forEach((g, gi) => { const K = Math.min(g.variants || 8, g.men.length, tier.variants), D = []; for (let k = 0; k < K; k++) { let best = null, bd = -1; for (let n = 0; n < 16; n++) { const d = makeDNA((g.seed || 'usan') + '/' + gi + '/' + k + '.' + n, Object.assign({ role: g.role, era: g.era, prop: g.prop }, g.dna ? g.dna(k) : {})), m = D.reduce((s, q) => Math.min(s, distance(d, q)), 99); if (m > bd) { bd = m; best = d; } if (m > 3.2) break; } D.push(best); kinds.push({ d: best, g, gi, k, men: [], near: null, far: null }); }
    g.men.forEach((m, i) => { const kd = kinds[kinds.length - K + (i < K ? i : Math.floor(hash(i * 7.3, gi + 11) * K))], r = rng(Math.floor(hash(i, gi + 3) * 1e9)), p = { i: row, id: i, g, kind: kd, o: m, row, seed: r() * 9, size: cl((m.height || kd.d.height * (1 + (r() - .5) * .07)), .88, 1.12), mud: cl((g.mud == null ? .3 : g.mud) * (.4 + 1.2 * r()), 0, 1), wet: cl((m.wet == null ? g.wet || 0 : m.wet) * (.45 + 1.1 * r()), 0, 1), tint: g.tint ? g.tint(i, r) : (() => { const k = .80 + r() * .36, h = (r() - .5) * .07; return [k * (1 + h), k, k * (1 - h * 1.3)]; })(), delay: .06 + .5 * r(), sep: r() * 7, nerve: r() }; row++; kd.men.push(p); people.push(p); }); });
  const n1 = Math.ceil(Math.sqrt(kinds.length)), S = tier.face, faces = canvas(n1 * S), patches = canvas(512); paintDecals(patches.x, 0, 0, 512); const tiles = makeTileTexture(T3, 128), R = { tex, faces: faces.t, patches: patches.t, tiles }, near = makeMaterial(C, R, false), far = makeMaterial(C, R, true), job = maker(C);
  await Promise.all(kinds.map(async (kd, i) => { const r = await job.make(kd.d, tier.body), a = r.a, fm = silhouette(a, tier.farCell || .09), x = i % n1, y = Math.floor(i / n1); paintFace(faces.x, x * S, y * S, S, kd.d, headOf(kd.d)); for (let k = 0; k < a.uv.length / 2; k++) if (a.aMat[4 * k + 3] === 0) { a.uv[2 * k] = (x + a.uv[2 * k]) / n1; a.uv[2 * k + 1] = (y + a.uv[2 * k + 1]) / n1; } kd.actor = makeActor(kd.d); const cap = kd.men.length, mesh = (geo, mat) => { const ib = new T3.InstancedInterleavedBuffer(new Float32Array(cap * 12), 12); ib.setUsage(T3.DynamicDrawUsage);['iA', 'iB', 'iC'].forEach((q, j) => geo.setAttribute(q, new T3.InterleavedBufferAttribute(ib, 4, j * 4))); geo.instanceCount = 0; const q = new T3.Mesh(geo, mat); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.visible = false; scene.add(q); return { q, ib, n: 0 }; }; kd.near = mesh(pack(a), near); kd.far = mesh(packFar(fm, r.pal), far); if (kd.g.pov) { kd.bare = mesh(pack(headless(a)), near); } }));
  faces.t.needsUpdate = patches.t.needsUpdate = true; job.dispose();
  /* 물에 비치는 것은 앞줄까지만 */ kinds.forEach(k => { k.near.q.layers.enable(C.SHIP); k.near.q.userData.mirror = !!k.g.mirror; });
  people.forEach(p => { const d = Object.assign({}, p.kind.d, { motion: Object.assign({}, p.kind.d.motion, { a: hash(p.id, 21), b: hash(p.id, 22), side: hash(p.id, 23) > .5 ? 1 : -1, lean: hash(p.id, 24) * 2 - 1, width: .85 + .4 * hash(p.id, 25), arm: .75 + .5 * hash(p.id, 26), bob: .8 + .45 * hash(p.id, 27), look: .5 + hash(p.id, 28) }) }); p.act = Object.assign({}, p.kind.actor, { d }); p.agent = new Agent(p.act); p.info = {}; p.seen = -1; });
  const box = new T3.Sphere(), fr = new T3.Frustum(), pv = new T3.Matrix4();
  const api = { people, kinds, threats: [], stats: { near: 0, far: 0, culled: 0, posed: 0 }, mats: [near, far],
    /* 가까운 위험(폭발 · 낙석)까지의 거리와 소리가 닿는 시간으로 반응을 셈한다 */
    shock(p, t, x, z) { let k = 0, dx = 0, dz = 0; for (const e of api.threats) { const r = Math.hypot(x - e.x, z - e.z), a = t - e.t - r / 340 - p.delay * .5; if (a < 0 || a > 2.2) continue; const s = Math.exp(-r / (e.r || 22)) * ss(0, .1, a) * Math.exp(-Math.max(0, a - .25) * (1.6 + p.nerve)) * (.7 + .6 * (1 - p.nerve)) * (e.k || 1); if (s > k) { k = s; dx = (x - e.x) / (r || 1); dz = (z - e.z) / (r || 1); } } return { k: Math.min(1, k), x: dx, z: dz }; },
    /* 카메라를 정하기 전에 모두의 자리만 먼저 셈한다. 1인칭이면 그 사람의 눈까지 */
    place(t, ground, hero) { for (const p of people) { const [x, z] = p.o.plan ? p.o.plan.pos(t) : [p.o.x, p.o.z]; p.x = x; p.z = z; p.y = ground(x, z); p.yaw = p.o.plan ? p.o.plan.yaw(t) : p.o.yaw || 0; } if (hero) pose(C, api, hero, t, ground, bones); }, bones,
    update(t, ground, pov) {
      const cam = C.cam, e = cam.position, L = tier.lod, fnum = C.frame; pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv); kinds.forEach(k => { k.near.n = k.far.n = 0; if (k.bare) k.bare.n = 0; }); const st = api.stats; st.near = st.far = st.culled = st.posed = 0;
      for (const p of people) {
        const s = p.o.plan ? null : p.o, [x, z] = s ? [s.x, s.z] : p.o.plan.pos(t), gy = ground(x, z), d = Math.hypot(x - e.x, gy + 1 - e.y, z - e.z); box.center.set(x, gy + .9, z); box.radius = 2; const seen = fr.intersectsSphere(box), eye = pov && pov.p === p && pov.on, hide = p.o.from > t || p.o.to < t;
        /* 화면 밖은 그림자가 들어올 거리(12m)까지만 남긴다 */ if (hide || (!seen && d > 12 && !eye)) { st.culled++; p.out = true; continue; }
        const nearK = eye || d < L[0], every = C.still ? 1 : d < L[0] * .6 ? 1 : d < L[1] ? 2 : d < L[2] ? 4 : 8; if (p.out || p.seen < 0 || Math.abs(t - p.last) > .3 || (fnum + p.row) % every === 0) { pose(C, api, p, t, ground, bones); p.seen = fnum; p.last = t; st.posed++; } p.out = false;
        const b = eye && p.kind.bare ? p.kind.bare : nearK ? p.kind.near : p.kind.far, a = b.ib.array, o = b.n++ * 12; nearK ? st.near++ : st.far++; a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = p.yaw + Math.PI / 2; a[o + 4] = p.size; a[o + 5] = p.row; a[o + 6] = p.seed; a[o + 7] = p.mud; a[o + 8] = p.tint[0]; a[o + 9] = p.tint[1]; a[o + 10] = p.tint[2]; a[o + 11] = p.wet;
      }
      tex.needsUpdate = true; kinds.forEach(k => [k.near, k.far, k.bare].forEach(b => { if (!b) return; b.q.visible = b.n > 0; b.q.geometry.instanceCount = b.n; b.ib.needsUpdate = true; }));
    },
    /* 발이 땅에 닿은 모든 순간. 발자국 · 먼지 · 파문이 같은 자리와 때를 쓴다 */
    steps(f) { const o = []; people.forEach(p => { if (p.o.plan && (!f || f(p))) p.o.plan.feet.forEach((F, j) => F.forEach(e => { if (e.a0 > -1e8) o.push({ p, j, x: e.x, z: e.z, a: e.a, t: e.a0, t1: e.a1, run: e.run || 0 }); })); }); return o.sort((a, b) => a.t - b.t); },
    dispose() { kinds.forEach(k => [k.near, k.far, k.bare].forEach(b => { if (b) { scene.remove(b.q); b.q.geometry.dispose(); } })); [tex, faces.t, patches.t, tiles].forEach(t => t.dispose()); near.dispose(); far.dispose(); } };
  return api;
}
import { buildHead } from '../deps/characters-aaa/src/head.js';
const headOf = d => buildHead(d, null);

/* 디딘 발은 계획한 발자국에 못 박고, 내딛는 발은 두 자국 사이를 지난다 */
function ankle(track, j, t, ground, run) { let k = 0; while (track[k + 1] && track[k + 1].a0 <= t) k++; const a = track[k], b = track[k + 1], u = b ? ss(a.a1, b.a0, t) : 0, E = u ? { x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), a: lerp(a.a, b.a, u) } : a, lift = Math.sin(u * Math.PI) * (.145 + .075 * run), dx = .09 * Math.cos(E.a), dz = -.09 * Math.sin(E.a), pitch = Math.atan2(ground(E.x - dx, E.z - dz) - ground(E.x + dx, E.z + dz), .18), side = Math.atan2(ground(E.x + dz, E.z - dx) - ground(E.x - dz, E.z + dx), .18); return { E, lift, down: !u, pitch: pitch + .42 * Math.sin(Math.PI * u), roll: side, y: ground(E.x, E.z) + lift }; }
function pose(C, api, p, t, ground, bones) {
  const { agent, act, info, o } = p, { S, grips } = act, sc = p.size, pl = o.plan, i = p.id, [x, z] = pl ? pl.pos(t) : [o.x, o.z], y = ground(x, z), yaw = pl ? pl.yaw(t) : o.yaw || 0, v = pl ? pl.speed(t) : 0, run = ss(1.55, 3, v), hit = api.shock(p, t, x, z), K = hit.k, A = agent.A, F = agent.F, tt = t + p.sep; p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.shock = K;
  const moving = v > .05 || (pl && t < pl.t1), walk = o.walk || 'patrol', rest = typeof o.rest === 'function' ? o.rest(t) : o.rest || 'idle', go = run > .5 && walk !== 'carry' ? 'sprint' : walk, k = pl ? ss(pl.t1 - .44, pl.t1 + .32, t) : 1; Object.assign(agent, { t: tt, ph: pl ? pl.phase(t) + p.seed : 0, bt: tt * (2.2 + 1.6 * run) + i, look: .34 * Math.sin(1.1 * tt + i) * (1 - K), fear: K, peek: 1 - K, effort: .25 + .6 * run });
  if (k < 1) { agent.pose(A, go); if (walk !== 'carry' && run > 0 && run < 1) { agent.pose(A, walk); agent.pose(F, 'sprint'); for (let j = 0; j < P.STOW; j++) A[j] = lerp(A[j], F[j], run); } } if (k > 0) { agent.pose(k < 1 ? F : A, rest); if (k < 1) for (let j = 0; j < A.length; j++) A[j] = j >= P.STOW ? (k > .5 ? F[j] : A[j]) : lerp(A[j], F[j], k); }
  p.state = k > .5 ? rest : go; const lay = rest === 'crawl' && k > .5, sn = Math.sin(yaw), cs = Math.cos(yaw); let feet = null;
  if (pl && !lay) { feet = pl.feet.map((f, j) => ankle(f, j, t, ground, run)); if (rest === 'cover' && k >= 1) feet = null; else feet.forEach(({ E, y: fy, pitch, roll }, j) => { const b = j ? P.FR : P.FL, dx = (E.x - x) / sc, dz = (E.z - z) / sc; A[b] = -dx * sn - dz * cs; A[b + 1] = (fy - y) / sc + .082; A[b + 2] = dx * cs - dz * sn; A[b + 3] = pitch; A[b + 4] = E.a - yaw; A[b + 5] += cl(roll, -.3, .3) * .6; }); }
  else if (!lay) for (const b of [P.FL, P.FR]) { /* 서 있는 발도 저마다의 땅 높이를 딛는다 */ const wx = x + (A[b + 2] * cs - A[b] * sn) * sc, wz = z + (-A[b + 2] * sn - A[b] * cs) * sc; A[b + 1] += (ground(wx, wz) - y) / sc; }
  /* 비탈: 오를 때 앞으로, 내려갈 때 뒤로 기운다. 속도가 바뀌면 그쪽으로 몸이 먼저 간다 */
  const sl = (ground(x + cs * .5, z - sn * .5) - ground(x - cs * .5, z + sn * .5)), sd = ground(x - sn * .4, z - cs * .4) - ground(x + sn * .4, z + cs * .4), ac = pl ? cl((pl.speed(t + .12) - pl.speed(t - .12)) / .24, -5, 5) : 0, low = lay ? 0 : 1; A[P.SPR] += (cl(Math.atan(sl) * .55, -.28, .42) + ac * .018 + (o.lean || 0)) * low; A[5] += cl(sd, -.3, .3) * .22 * low;
  /* 무게중심: 골반을 디딘 발 위로 옮긴다 */
  if (feet) { const w = feet.map(f => f.down ? 1 : .12), m = w[0] + w[1], tx = (A[P.FL] * w[0] + A[P.FR] * w[1]) / m; A[0] = lerp(A[0], tx, .42 * (1 - run * .5)); } p.feet = feet;
  /* 폭발에서 멀어지는 쪽으로 몸을 접고 비튼다 */
  const side = hit.x * sn + hit.z * cs, ahead = hit.x * cs - hit.z * sn; A[P.SPR] += (.2 + .12 * ahead) * K * low; A[P.SPR + 2] += .16 * side * K * low; A[P.CHR] += .24 * K * low; A[P.CHR + 1] += (.05 * Math.sin(i + tt * 1.3) + .34 * K * side) * low; A[P.HDR] += .34 * K * low; A[P.HDR + 1] += .18 * Math.sin(tt * 1.1 + i * .82) * (1 - K) + .3 * K * side; A[1] -= .15 * K * low;
  if (o.pose) o.pose(A, P, t, { act, grips, S, frame, hold, onChest, spine, k });
  /* 다리가 닿지 않으면 골반을 낮춘다. 발을 늘이지 않는다 */
  if (!lay) { const hips = spine(S, A).hips; for (const [j, s] of [[P.FL, 1], [P.FR, -1]]) { const h = M.pt(hips, [s * S.hip[0], -.03, .002]), gap = (A[j] - h[0]) ** 2 + (A[j + 2] - h[2]) ** 2, top = A[j + 1] + Math.sqrt(Math.max(.001, ((S.lt + S.ls) * .997) ** 2 - gap)); A[1] = Math.min(A[1], top - h[1] + hips.p[1] - .935); } }
  const out = bones.subarray(p.row * BONES * 16, (p.row + 1) * BONES * 16); solve(S, grips, A, out, info); for (let n = 0; n < 3 && A[P.TWO] > .999 && info.missL > 1e-4; n++) { const hand = M.mul(info.prop, grips.g2), sh = onChest(S, info.K)(S.sh), pull = V.norm(V.sub(sh, hand.p)); for (let j = 0; j < 3; j++) A[P.HR + j] += pull[j] * (info.missL + .002); solve(S, grips, A, out, info); }
  const hd = M.pt(info.K.head, [0, .087, .115]); p.eye = [x + (hd[2] * cs - hd[0] * sn) * sc, y + hd[1] * sc, z + (-hd[2] * sn - hd[0] * cs) * sc];
}
/* 접지 검사: 디딘 발의 밑창과 땅의 차이, 자국 위에서 미끄러진 거리(m) */
export function footError(p, bones, ground) { const o = []; if (!p.feet) return o; p.feet.forEach((f, j) => { if (!f.down) return; const b = (j ? B.footR : B.footL) * 16 + p.row * BONES * 16, at = q => { const e = bones, X = e[b] * q[0] + e[b + 4] * q[1] + e[b + 8] * q[2] + e[b + 12], Y = e[b + 1] * q[0] + e[b + 5] * q[1] + e[b + 9] * q[2] + e[b + 13], Z = e[b + 2] * q[0] + e[b + 6] * q[1] + e[b + 10] * q[2] + e[b + 14], c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + (Z * c - X * s) * p.size, p.y + Y * p.size, p.z + (-Z * s - X * c) * p.size]; }, r = p.act.S.rest[j ? B.footR : B.footL].p, a = at(r); o.push({ gap: a[1] - ground(a[0], a[2]) - .088 * p.size, slip: Math.hypot(a[0] - f.E.x, a[2] - f.E.z), x: a[0], z: a[2], key: p.row + ':' + j + ':' + f.E.a0 }); }); return o; }
