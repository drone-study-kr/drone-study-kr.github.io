/* characters-glb · 원경. 인물 하나를 500~900 삼각형으로 줄이고 동작 8종을 그림 한 장(뼈 행렬 표)에 구워, 같은 인물 수백 명을 그리기 한 번으로 그린다
   WebGLRenderer 전용이다(재질이 onBeforeCompile 을 쓴다) */
import { weaponFor } from './mannequin.js';
import { steady } from './hold.js';
export const WEAPON = { spear: 1, sword: 2, rifle: 3 };
let simp = null;
const simplifier = () => simp || (simp = import('../vendor/meshopt_simplifier.js').then(async (m) => { await m.MeshoptSimplifier.ready; return m.MeshoptSimplifier; }));

/* 그림에서 점 하나의 색 */
function sampler(T, mat, cache) {
  const c = mat.color ? mat.color.clone() : new T.Color(1, 1, 1), m = mat.map, img = m && m.image; if (!img || !(img.width > 0) || m.isCompressedTexture) return () => c; let px = cache.get(img);
  if (!px) { try { const w = Math.min(256, img.width), h = Math.min(256, img.height), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); px = { w, h, d: x.getImageData(0, 0, w, h).data }; } catch (e) { px = { w: 0 }; } cache.set(img, px); } if (!px.w) return () => c; m.updateMatrix(); const uv = new T.Vector2(), o = new T.Color();
  return (u, v) => { uv.set(u, v).applyMatrix3(m.matrix); const X = Math.min(px.w - 1, (uv.x - Math.floor(uv.x)) * px.w | 0), y = uv.y - Math.floor(uv.y), Y = Math.min(px.h - 1, (m.flipY ? 1 - y : y) * px.h | 0), i = (Y * px.w + X) * 4; return o.setRGB(px.d[i] / 255, px.d[i + 1] / 255, px.d[i + 2] / 255, T.SRGBColorSpace).multiply(c); };
}
/* 모양: 망을 모두 합치고, 자리가 같은 점을 붙인 뒤 줄인다 */
async function shape(T, A, target) {
  const pal = [], key = new Map(), P = [], C = [], W = [], I = [], cache = new Map(), v = new T.Vector3(), c = new T.Color(), slot = (bone, inv, tag) => { let k = key.get(tag); if (k === undefined) { k = pal.length; pal.push({ bone, inv }); key.set(tag, k); } return k; }, groups = [];
  const all = []; A.scene.traverse((o) => { if (o.isMesh) all.push(o); });
  for (const m of all) {
    const g = m.geometry, at = g.attributes, n = at.position.count, mask = WEAPON[m.userData.weapon] || 0, mats = [].concat(m.material), s = sampler(T, mats[0], cache), uv = at['uv' + (mats[0].map && mats[0].map.channel || '')] || at.uv, weld = new Map(), id = new Uint32Array(n), base = P.length / 3, cnt = [], q = A.height * 2e-3, tag = m.uuid; let bi = null; if (m.isSkinnedMesh) bi = m.skeleton.boneInverses.map((b) => b.clone().multiply(m.bindMatrix));
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(at.position, i); const w = []; if (bi) { for (let j = 0; j < 4; j++) { const x = at.skinWeight.getComponent(i, j); if (x > 0) w.push([at.skinIndex.getComponent(i, j), x]); } w.sort((a, b) => b[1] - a[1]); } const d = w.length ? w[0][0] : 0; /* 좌표 단위는 파일마다 다르므로 뼈를 입힌 자리로 견준다 */ let r = v; if (bi) { r = v.clone(); m.applyBoneTransform(i, r); r.applyMatrix4(m.matrixWorld); } else r = v.clone().applyMatrix4(m.matrixWorld); const k = Math.round(r.x / q) + ',' + Math.round(r.y / q) + ',' + Math.round(r.z / q);
      c.copy(uv ? s(uv.getX(i), uv.getY(i)) : s(0, 0)); if (at.color && mats[0].vertexColors) { c.r *= at.color.getX(i); c.g *= at.color.getY(i); c.b *= at.color.getZ(i); } let t = weld.get(k); if (t === undefined) { t = P.length / 3; weld.set(k, t); P.push(r.x, r.y, r.z); C.push(0, 0, 0); cnt.push(0); if (bi) { const a = slot(m.skeleton.bones[d], bi[d], m.skeleton.uuid + d), b = w[1] ? slot(m.skeleton.bones[w[1][0]], bi[w[1][0]], m.skeleton.uuid + w[1][0]) : a; W.push(a, b, w[1] ? w[0][1] / (w[0][1] + w[1][1]) : 1, mask); } else { const a = slot(m, new T.Matrix4(), tag); W.push(a, a, 1, mask); } }
      id[i] = t; C[t * 3] += c.r; C[t * 3 + 1] += c.g; C[t * 3 + 2] += c.b; cnt[t - base]++;
    }
    cnt.forEach((k, i) => { for (let j = 0; j < 3; j++) C[(base + i) * 3 + j] /= k; }); const ix = g.index, N = ix ? ix.count : n, idx = []; for (let i = 0; i < N; i += 3) { const a = id[ix ? ix.getX(i) : i], b = id[ix ? ix.getX(i + 1) : i + 1], e = id[ix ? ix.getX(i + 2) : i + 2]; if (a !== b && b !== e && a !== e) idx.push(a, b, e); } groups.push({ idx, mask });
  }
  let body = groups.filter((g) => !g.mask).flatMap((g) => g.idx); const arms = groups.filter((g) => g.mask).flatMap((g) => g.idx), full = body.length / 3; if (body.length > target * 3) try { const S = await simplifier(), f = new Float32Array(P); let r = S.simplify(new Uint32Array(body), f, 3, target * 3, .08)[0]; if (r.length > target * 3 * 1.4) { const z = S.simplifySloppy(new Uint32Array(body), f, 3, null, target * 3, .12)[0]; if (z.length > target) r = z; } body = Array.from(r); } catch (e) { console.warn('characters-glb: 원경 줄이기를 건너뜁니다 -', e.message); }
  for (const i of body.concat(arms)) I.push(i); /* 쓰는 점만 남긴다. 자리는 제 뼈 좌표로 되돌려 놓지 않고 서 있는 자세 그대로 두고, 행렬 쪽에서 선 자세를 뺀다 */
  const use = new Map(), p = [], col = [], w = [], ind = I.map((i) => { let k = use.get(i); if (k === undefined) { k = p.length / 3; use.set(i, k); p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); w.push(W[i * 4], W[i * 4 + 1], W[i * 4 + 2], W[i * 4 + 3]); } return k; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aW', new T.Float32BufferAttribute(w, 4)); g.setIndex(ind); g.computeVertexNormals();
  return { g, pal, tris: ind.length / 3, full };
}
/* 동작 표: 가로 = 뼈 × 3, 세로 = 장. 선 자세에서 그 장의 자세로 가는 행렬을 담는다 */
function pose(T, A, pal, slots, fps) {
  const rows = {}, rest = pal.map((b) => b.bone.matrixWorld.clone().invert()), list = []; let n = 0; for (const s of slots) { const d = A.clips[s].clip.duration, k = Math.max(2, Math.ceil(d * fps) + 1); rows[s] = { at: n, n: k - 1, d }; list.push([s, k]); n += k; }
  const W = pal.length * 3, D = new Float32Array(W * n * 4), m = new T.Matrix4(), mx = new T.AnimationMixer(A.scene), tmp = {};
  for (const [s, k] of list) { const c = A.clips[s], a = mx.clipAction(c.clip); a.reset().play(); a.setEffectiveWeight(1); for (let i = 0; i < k; i++) { const u = i / (k - 1); a.time = Math.min(c.clip.duration - 1e-5, u * c.clip.duration); mx.update(0); A.scene.updateMatrixWorld(true); for (const q in A.weapons || {}) { steady(T, A.scene, A.weapons[q], [[s, 1, c.source]], tmp); A.weapons[q].updateMatrixWorld(true); } pal.forEach((b, j) => { m.multiplyMatrices(b.bone.matrixWorld, rest[j]); const e = m.elements, o = ((rows[s].at + i) * W + j * 3) * 4; for (let r = 0; r < 3; r++) { D[o + r * 4] = e[r]; D[o + r * 4 + 1] = e[4 + r]; D[o + r * 4 + 2] = e[8 + r]; D[o + r * 4 + 3] = e[12 + r]; } }); } a.stop(); }
  mx.uncacheRoot(A.scene); for (const [o, q] of A.info.rest) { o.quaternion.copy(q.lq); o.position.copy(q.lp); } for (const q in A.weapons || {}) { const o = A.weapons[q]; if (o.userData.home) o.quaternion.copy(o.userData.home); } A.scene.updateMatrixWorld(true); const t = new T.DataTexture(D, W, n, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return { tex: t, rows, D, W, bytes: D.byteLength };
}
const HEAD = `attribute vec4 aW; attribute vec4 aA; attribute vec2 aG; uniform highp sampler2D uPose; mat4 cgM;
mat4 cgRow(float b, float r) { int x = int(b + .5) * 3, y = int(r); vec4 p = texelFetch(uPose, ivec2(x, y), 0), q = texelFetch(uPose, ivec2(x + 1, y), 0), s = texelFetch(uPose, ivec2(x + 2, y), 0);
#ifdef CG_LERP
float k = fract(r); if (k > .01) { p = mix(p, texelFetch(uPose, ivec2(x, y + 1), 0), k); q = mix(q, texelFetch(uPose, ivec2(x + 1, y + 1), 0), k); s = mix(s, texelFetch(uPose, ivec2(x + 2, y + 1), 0), k); }
#endif
return mat4(p.x, q.x, s.x, 0., p.y, q.y, s.y, 0., p.z, q.z, s.z, 0., p.w, q.w, s.w, 1.); }
mat4 cgAt(float r) { return aW.z > .99 ? cgRow(aW.x, r) : cgRow(aW.x, r) * aW.z + cgRow(aW.y, r) * (1. - aW.z); }
void cgInit() { cgM = cgAt(aA.x); if (aA.z > .001) cgM = cgM * (1. - aA.z) + cgAt(aA.y) * aA.z; if (aW.w > .5 && abs(aW.w - aA.w) > .5) cgM *= 0.; }
`;
function patch(mat, tex, depth) { mat.onBeforeCompile = (s) => { s.uniforms.uPose = { value: tex }; s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', (depth ? 'cgInit();\n' : '') + 'vec3 transformed = (cgM * vec4(position, 1.)).xyz; transformed.y += dot(aG, transformed.xz) * (1. - smoothstep(.30, .95, transformed.y));'); if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'cgInit();\nvec3 objectNormal = mat3(cgM) * normal + vec3(0., 1e-5, 0.);'); }; mat.customProgramCacheKey = () => 'usan-cg-far2-' + (depth ? 'd' : 'c') + (mat.defines && mat.defines.CG_LERP ? 1 : 0); return mat; }

export class FarMesh {
  static async make(T, A, mount, o) {
    const me = new FarMesh(); me.T = T; me.asset = A; A.scene.updateMatrixWorld(true); const s = await shape(T, A, o.tris); A.scene.updateMatrixWorld(true); const slots = A.kind === 'mount' ? ['idle', 'walk', 'gallop']  : Object.keys(A.clips).filter((k) => mount || !/^ride/.test(k)), p = pose(T, A, s.pal, slots, o.fps); me.rows = p.rows; me.tex = p.tex; me.D = p.D; me.W = p.W; me.pal = s.pal; me.lerp = !!o.lerp; if (A.kind === 'mount') me.seats(); me.tris = s.tris; me.full = s.full; me.bytes = p.bytes; me.geo = s.g;
    me.mat = patch(o.lite ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: .03, side: T.DoubleSide }), me.tex, false); if (o.lerp) me.mat.defines = Object.assign({}, me.mat.defines, { CG_LERP: 1 }); if (o.shadow) { me.depth = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), me.tex, true); if (o.lerp) me.depth.defines = Object.assign({}, me.depth.defines, { CG_LERP: 1 }); } me.shadow = !!o.shadow; me.group = new T.Group(); me.grow(o.cap || 64); return me;
  }
  grow(n) { const T = this.T, old = this.mesh, g = this.geo; this.cap = n; this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(T.DynamicDrawUsage); g.setAttribute('aA', this.a); this.g = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.g.setUsage(T.DynamicDrawUsage); g.setAttribute('aG', this.g); const m = new T.InstancedMesh(g, this.mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = this.shadow; m.receiveShadow = this.shadow; if (this.depth) m.customDepthMaterial = this.depth; m.count = 0; m.name = 'far-' + this.asset.id; if (old) { this.group.remove(old); old.dispose(); } this.mesh = m; this.group.add(m); }
  row(slot, t) { const r = this.rows[slot]; return r.at + Math.min(r.n - .001, t / r.d * r.n); }
  /* 셰이더가 그리는 것과 똑같이 셈한 뼈 위의 한 점. p 는 선 자세에서의 자리. 안장 맞추기와 QA 가 쓴다 */
  point(j, p, slot, t, out) { const r = this.row(slot, t), i = r | 0, k = this.lerp ? r - i : 0, D = this.D, a = (i * this.W + j * 3) * 4, b = a + (k > .01 ? this.W * 4 : 0); for (let c = 0; c < 3; c++) { const q = c * 4, f = (x) => D[a + q + x] + (D[b + q + x] - D[a + q + x]) * k; out[c] = f(0) * p[0] + f(1) * p[1] + f(2) * p[2] + f(3); } return out; }
  bone(name) { return this.pal.findIndex((b) => b.bone && b.bone.name === name); }
  /* 말: 안장 자리를 이 표에서 읽는다. 휴대폰은 장 사이를 잇지 않으므로 안장도 같은 장을 써야 기수가 뜨지 않는다 */
  seats() { const A = this.asset; this.sj = Math.max(0, this.bone(A.seatBone.name)); this.sp = A.seatRest ? A.seatRest.toArray() : [0, A.height * .7, 0]; this.tmp = [[0, 0, 0], [0, 0, 0]]; }
  seat(h) { const a = this.point(this.sj, this.sp, h.slot, h.t, this.tmp[0]); if (h.k < 1 && h.prev) { const b = this.point(this.sj, this.sp, h.prev, h.pt, this.tmp[1]); for (let i = 0; i < 3; i++) a[i] = b[i] + (a[i] - b[i]) * h.k; } return a; }
  begin() { this.n = 0; }
  /* m: 세계 행렬 16칸. s: { slot, t, prev, pt, k } 인 시계. gx · gz: 그 사람 기준 땅의 기울기 */
  put(m, s, weapon, gx, gz) { if (this.n >= this.cap) { const a = this.mesh.instanceMatrix.array.slice(), b = this.a.array.slice(), c = this.g.array.slice(); this.grow(this.cap * 2); this.mesh.instanceMatrix.array.set(a); this.a.array.set(b); this.g.array.set(c); } const i = this.n++, A = this.a.array, q = i * 4, mix = s.k < 1 && s.prev; this.mesh.instanceMatrix.array.set(m, i * 16); A[q] = this.row(s.slot, s.t); A[q + 1] = mix ? this.row(s.prev, s.pt) : 0; A[q + 2] = mix ? 1 - s.k : 0; A[q + 3] = weapon; this.g.array[i * 2] = gx || 0; this.g.array[i * 2 + 1] = gz || 0; return i; }
  end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; this.g.needsUpdate = true; } }
  dispose() { this.mesh.dispose(); this.geo.dispose(); this.mat.dispose(); if (this.depth) this.depth.dispose(); this.tex.dispose(); this.group.removeFromParent(); }
}
export const weaponId = (slot, arm) => WEAPON[weaponFor(slot, arm)] || 0;
