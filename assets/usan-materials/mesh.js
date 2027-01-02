/* 모형을 손보는 도구. 셰이더가 아니라 불러올 때 한 번 도는 셈이고, 부르는 쪽의 THREE 만 쓴다
     slots(THREE, mesh, 고르기, { wall: 재질, door: 재질 })   한 덩어리 모형을 재질 자리로 나눈다
     archUV(THREE, geometry, arches)                          아치 면의 그림이 곡선을 따르게 한다(재질에는 arch: {} 를 준다)
     meterUV(THREE, geometry) · uvMeters(geometry)            UV 1 = 1m 로 다시 펴기 · 지금 UV 1 이 몇 m 인지 재기 */

const raw = a => a.isInterleavedBufferAttribute ? { A: a.data.array, s: a.data.stride, o: a.offset } : { A: a.array, s: a.itemSize, o: 0 };
const indexOf = g => g.index ? g.index.array : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
/* 꼭짓점 src[i] 를 i 번째로 옮긴 새 모형. 압축된 값(정수, 정규화)은 그대로 둔다 */
function rebuild(T, g, src, index) {
  const q = new T.BufferGeometry(); q.name = g.name; q.userData = { ...g.userData };
  for (const [k, a] of Object.entries(g.attributes)) { const r = raw(a), n = a.itemSize, B = new r.A.constructor(src.length * n); for (let i = 0; i < src.length; i++) for (let j = 0; j < n; j++) B[i * n + j] = r.A[src[i] * r.s + r.o + j]; q.setAttribute(k, new T.BufferAttribute(B, n, a.normalized)); }
  q.setIndex(new T.BufferAttribute(src.length < 65536 ? Uint16Array.from(index) : Uint32Array.from(index), 1)); g.groups.forEach(x => q.addGroup(x.start, x.count, x.materialIndex)); return q;
}
/* 세모마다 이름표를 붙이고, 이름표가 다른 세모가 함께 쓰던 꼭짓점은 나눈다 */
function cut(g, tag) {
  const I = indexOf(g), n = g.attributes.position.count, src = Array.from({ length: n }, (_, i) => i), own = new Array(n), more = new Map(), out = new Array(I.length), tags = new Array(I.length / 3);
  for (let t = 0; t < tags.length; t++) { const k = tags[t] = tag(I[t * 3], I[t * 3 + 1], I[t * 3 + 2], t); for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; if (own[v] === undefined) { own[v] = k; out[t * 3 + c] = v; } else if (own[v] === k) out[t * 3 + c] = v; else { const id = v + '|' + k; let m = more.get(id); if (m === undefined) { m = src.length; src.push(v); own.push(k); more.set(id, m); } out[t * 3 + c] = m; } } }
  return { src, index: out, tags };
}

/* ── 재질 자리(슬롯) ── */
/* pick(v, g) 는 꼭짓점 번호를 받아 자리 이름을 돌려준다. null 이면 그 세모를 뺀다. 세모의 자리는 첫 꼭짓점이 정한다 */
export function splitSlots(THREE, g, pick) {
  const I = indexOf(g), by = new Map(); let gone = 0; for (let t = 0; t < I.length; t += 3) { const k = pick(I[t], g, I[t + 1], I[t + 2]); if (k == null) { gone++; continue; } if (!by.has(k)) by.set(k, []); by.get(k).push(I[t], I[t + 1], I[t + 2]); }
  const q = new THREE.BufferGeometry(); q.name = g.name; for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a);
  const names = [...by.keys()], all = [].concat(...names.map(k => by.get(k))), info = {}; q.setIndex(new THREE.BufferAttribute(g.attributes.position.count < 65536 ? Uint16Array.from(all) : Uint32Array.from(all), 1));
  let at = 0; names.forEach((k, i) => { const n = by.get(k).length; q.addGroup(at, n, i); at += n; info[k] = n / 3; }); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return { geometry: q, names, tris: info, gone };
}
/* mesh 를 그 자리에서 나눈다. 돌려받은 것의 set('wall', 재질) 로 한 자리만 바꾸고, restore() 로 되돌린다 */
export function slots(THREE, mesh, pick, mats) {
  const s = splitSlots(THREE, mesh.geometry, pick), old = [mesh.geometry, mesh.material], lack = s.names.filter(k => !mats[k]); if (lack.length) throw new Error('usan-materials: 재질이 없는 자리 ' + lack.join());
  mesh.geometry = s.geometry; mesh.material = s.names.map(k => { mats[k].name = mats[k].name || 'um-slot-' + k; return mats[k]; });
  return { names: s.names, tris: s.tris, gone: s.gone, get: k => mesh.material[s.names.indexOf(k)], set(k, m) { const i = s.names.indexOf(k); if (i < 0) throw new Error('usan-materials: 없는 자리 ' + k); mesh.material[i] = m; }, restore() { [mesh.geometry, mesh.material] = old; } };
}

/* ── 아치 곡률 UV ── */
/* arches = [{ c: [x, y, z] 기공점(아치 아래 수평선의 가운데, 벽 겉면), right, out 단위 벡터, r 반지름, sx 가로로 늘어난 배율, ring 홍예 폭, depth 벽 두께, front 겉으로 나온 몰딩 두께 }]
   꼭짓점 속성 umArch = (가로, 세로, 앞뒤, 반지름). 안벽(천장)은 반지름에 100 을 더해 알린다. 안벽의 법선도 둥글게 고친다 */
export function archUV(THREE, g, arches, { tol = .035, smooth = true } = {}) {
  const P = g.attributes.position, cell = Math.max(...arches.map(a => a.r + (a.ring || .6))) * 1.3, hash = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  arches.forEach((a, i) => { for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const k = key(a.c[0] + x * cell, a.c[1] + y * cell, a.c[2] + z * cell); (hash.get(k) || hash.set(k, []).get(k)).push(i); } });
  const loc = (v, a) => { const x = P.getX(v) - a.c[0], y = P.getY(v) - a.c[1], z = P.getZ(v) - a.c[2]; return [(x * a.right[0] + z * a.right[2]) / (a.sx || 1), y, x * a.out[0] + z * a.out[2]]; }, S = { face: 0, soffit: 0 };
  const tag = (i, j, k) => {
    let cand = null; for (const v of [i, j, k]) { const h = hash.get(key(P.getX(v), P.getY(v), P.getZ(v))); if (h) { cand = cand || new Set(); h.forEach(x => cand.add(x)); } } if (!cand) return -1;
    for (const n of cand) { const a = arches[n], L = [loc(i, a), loc(j, a), loc(k, a)], R = a.ring ?? .6, D = a.depth ?? 1, F = a.front ?? .05; if (L.some(p => p[2] > F + .03 || p[2] < -D - .05) || L.every(p => p[1] < .01)) continue;
      const d = L.map(p => Math.hypot(p[0], p[1])), u = L[1].map((x, q) => x - L[0][q]), w = L[2].map((x, q) => x - L[0][q]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1, fz = Math.abs(N[2]) / l;
      if (fz < .3 && d.every(x => Math.abs(x - a.r) < a.r * tol) && L.every(p => p[1] > -.01 && p[2] < F + .01)) { S.soffit++; return n * 2 + 1; }
      const on = d.some((x, q) => x < (a.r + R) * 1.01 && x > a.r * .98 && L[q][1] > -.01); if (!on) continue;
      if (fz >= .3 || (d.every(x => x > a.r * .98 && x < a.r + R + .06) && Math.hypot(...u) < 1.2 && Math.hypot(...w) < 1.2)) { S.face++; return n * 2; } }
    return -1; };
  const c = cut(g, tag), q = rebuild(THREE, g, c.src, c.index), A = new Float32Array(c.src.length * 4), nm = q.attributes.normal, done = new Uint8Array(c.src.length);
  c.tags.forEach((t, i) => { if (t < 0) return; const a = arches[t >> 1], so = t & 1; for (let j = 0; j < 3; j++) { const v = c.index[i * 3 + j]; if (done[v]) continue; done[v] = 1; const p = loc(c.src[v], a); A.set([p[0], p[1], p[2], a.r + so * 100], v * 4);
    if (so && smooth && nm) { const l = Math.hypot(p[0], p[1]) || 1, x = -p[0] / l, y = -p[1] / l; nm.setXYZ(v, x * a.right[0], y, x * a.right[2]); } } });
  q.setAttribute('umArch', new THREE.BufferAttribute(A, 4)); q.boundingSphere = g.boundingSphere; q.userData.arch = { ...S, added: c.src.length - P.count }; return q;
}
/* 원이나 타원으로 둘러선 아치 줄(경기장, 극장). n 칸이 둘레를 나누고, at(z) 만큼 벽면에서 안팎으로 물러선다.
   point(x, y, z) 는 펼친 자리(둘레를 따라 잰 길이, 높이, 앞뒤)를 실제 자리로 옮기는 함수 */
export function arcade(point, list) {
  return list.map(o => { const e = .01, c = point(o.x, o.y, o.z), a = point(o.x - e, o.y, o.z), b = point(o.x + e, o.y, o.z), f = point(o.x, o.y, o.z + e), rx = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(rx[0], rx[2]), ow = [f[0] - c[0], 0, f[2] - c[2]], m = Math.hypot(ow[0], ow[2]); return { ...o, c, right: rx.map(v => v / l), out: ow.map(v => v / m), sx: l / (2 * e) }; });
}

/* ── 월드 단위 UV ── */
/* 지금 UV 1 이 실제로 몇 m 인지 면적으로 재어 [가로, 세로] 를 돌려준다. um.material(…, { coords: 'uv', uvScale: uvMeters(g) }) 로 쓴다. scale 은 모형이 놓인 크기 */
export function uvMeters(g, scale = [1, 1, 1]) {
  const P = g.attributes.position, U = g.attributes.uv, I = indexOf(g); if (!U) throw new Error('usan-materials: UV 가 없는 모형'); let su = 0, sv = 0, W = 0; const p = v => [P.getX(v) * scale[0], P.getY(v) * scale[1], P.getZ(v) * scale[2]];
  for (let t = 0; t < I.length; t += 3) { const a = p(I[t]), b = p(I[t + 1]), c = p(I[t + 2]), e = b.map((x, i) => x - a[i]), f = c.map((x, i) => x - a[i]), u0 = U.getX(I[t]), v0 = U.getY(I[t]), x1 = U.getX(I[t + 1]) - u0, y1 = U.getY(I[t + 1]) - v0, x2 = U.getX(I[t + 2]) - u0, y2 = U.getY(I[t + 2]) - v0, d = x1 * y2 - x2 * y1; if (Math.abs(d) < 1e-12) continue;
    const du = e.map((x, i) => (x * y2 - f[i] * y1) / d), dv = e.map((x, i) => (f[i] * x1 - x * x2) / d), ar = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; su += Math.hypot(...du) * ar; sv += Math.hypot(...dv) * ar; W += ar; }
  return W ? [su / W, sv / W] : [1, 1];
}
/* 면마다 가장 잘 보이는 방향에서 비춰 UV 1 = 1m 로 다시 편다(셰이더를 쓰지 않고 um.maps() 를 그대로 꽂을 때, 그림의 repeat 는 1 / 타일 크기) */
export function meterUV(THREE, g, { scale = [1, 1, 1], name = 'uv' } = {}) {
  const P = g.attributes.position, p = v => [P.getX(v) * scale[0], P.getY(v) * scale[1], P.getZ(v) * scale[2]], tag = (i, j, k) => { const a = p(i), b = p(j), c = p(k), e = b.map((x, q) => x - a[q]), f = c.map((x, q) => x - a[q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = n.map(Math.abs); return m[1] >= m[0] && m[1] >= m[2] ? 1 : m[0] > m[2] ? (n[0] > 0 ? 0 : 3) : (n[2] > 0 ? 2 : 5); };
  const c = cut(g, tag), q = rebuild(THREE, g, c.src, c.index), U = new Float32Array(c.src.length * 2); c.tags.forEach((t, i) => { for (let j = 0; j < 3; j++) { const v = c.index[i * 3 + j], [x, y, z] = p(c.src[v]); U.set(t === 1 ? [x, -z] : t === 0 ? [-z, y] : t === 3 ? [z, y] : t === 2 ? [x, y] : [-x, y], v * 2); } }); q.setAttribute(name, new THREE.BufferAttribute(U, 2)); return q;
}
