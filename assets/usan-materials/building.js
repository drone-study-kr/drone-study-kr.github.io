/* 건축물 모형: 베벨을 깎은 상자, 창과 문이 깊이 들어간 벽. 꼭짓점에 umEdge = (모서리 닳음 0~1, 구석 그늘 0~1)를 담아 index.js 의 wear 가 읽는다
     const b = facade(THREE, um, 'roman', { w: 12, h: 9, cols: 4, rows: 2 });  scene.add(b.group);
   재질마다 모형 하나로 묶으므로 벽 한 채의 그리기 호출은 2~5회다 */
import { BUILDINGS, WEAR } from './building-presets.js';
export { BUILDINGS, WEAR };

/* 삼각형을 모으는 그릇. 꼭짓점 = 자리, 법선, umEdge */
class Mold {
  constructor() { this.p = []; this.n = []; this.e = []; this.i = []; }
  v(p, n, e = 0, o = 1) { const l = Math.hypot(...n) || 1; this.p.push(...p); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.e.push(e, o); return this.p.length / 3 - 1; }
  tri(a, b, c) { const P = k => this.p.slice(k * 3, k * 3 + 3), A = P(a), B = P(b), C = P(c), u = B.map((x, k) => x - A[k]), v = C.map((x, k) => x - A[k]), N = this.n.slice(a * 3, a * 3 + 3), M = this.n.slice(b * 3, b * 3 + 3), d = (u[1] * v[2] - u[2] * v[1]) * (N[0] + M[0]) + (u[2] * v[0] - u[0] * v[2]) * (N[1] + M[1]) + (u[0] * v[1] - u[1] * v[0]) * (N[2] + M[2]); d >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /* 두 둘레를 잇는 띠. A·B = [자리…], 법선은 꼭짓점마다 */
  band(A, B, na, nb, ea, eb, oa = 1, ob = 1, closed = true) { const n = A.length, a = A.map((p, k) => this.v(p, na[k], ea, oa)), b = B.map((p, k) => this.v(p, nb[k], eb, ob)); for (let k = 0; k < (closed ? n : n - 1); k++) { const m = (k + 1) % n; this.quad(a[k], a[m], b[m], b[k]); } }
  geometry(T) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('umEdge', new T.Float32BufferAttribute(this.e, 2)); g.setIndex(this.i); return g; }
}
/* 베벨 상자. 가운데 c, 크기 s, 모서리 b. 면마다 안쪽 띠를 한 줄 더 두어 닳음이 모서리에서 안으로 옅어진다 */
function box(M, c, s, b, { ring = 3, ao = 1, batter = 0 } = {}) {
  const h = s.map(v => v / 2), B = Math.min(b, ...h.map(v => v * .8)); if (B <= 1e-5) ring = 0;
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, line = k => { const r = Math.min(B * ring, h[k] * .9 - B); return B > 1e-5 ? [-h[k], -h[k] + B, -h[k] + B + Math.max(r, B * .1), h[k] - B - Math.max(r, B * .1), h[k] - B, h[k]] : [-h[k], h[k]]; }, U = line(u), W = line(w), id = [];
    U.forEach((x, i) => W.forEach((y, j) => { const p = [0, 0, 0], q = [0, 0, 0]; p[ax] = sg * h[ax]; p[u] = x; p[w] = y; for (let k = 0; k < 3; k++) q[k] = Math.max(-h[k] + B, Math.min(h[k] - B, p[k])); let n = p.map((v, k) => v - q[k]); const L = Math.hypot(...n); if (B > 1e-5) { const face = (i > 0 && i < U.length - 1) && (j > 0 && j < W.length - 1); if (!face) { n = n.map(v => v / L); for (let k = 0; k < 3; k++) p[k] = q[k] + n[k] * B; } else { n = [0, 0, 0]; n[ax] = sg; } } else { n = [0, 0, 0]; n[ax] = sg; }
      const k = B > 1e-5 ? Math.max(i === 0 || i === U.length - 1 ? 1 : i === 1 || i === U.length - 2 ? .75 : 0, j === 0 || j === W.length - 1 ? 1 : j === 1 || j === W.length - 2 ? .75 : 0) : 0, sc = 1 - batter * (p[1] + h[1]) / s[1]; id.push(M.v([c[0] + p[0] * sc, c[1] + p[1], c[2] + p[2] * sc], n, k, ao)); }));
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < W.length - 1; j++) { const a = i * W.length + j, k = W.length; M.quad(id[a], id[a + 1], id[a + k + 1], id[a + k]); }
  }
}
export function bevelBox(THREE, w, h, d, bevel = .02, o) { const M = new Mold(); box(M, [0, 0, 0], [w, h, d], bevel, o); return M.geometry(THREE); }

/* 구멍의 둘레: g 만큼 키운 모양. 점 수가 같아 띠로 잇기 쉽다 */
function ringOf(o, g, seg) { const x0 = o.x - o.w / 2 - g, x1 = o.x + o.w / 2 + g, y0 = o.y - (o.door ? 0 : g), r = o.w / 2 + g, P = [[x0, y0], [x1, y0]]; if (o.arch) { const cy = o.y + o.h - o.w / 2; for (let k = 0; k <= seg; k++) { const a = Math.PI * k / seg; P.push([o.x + Math.cos(a) * r, cy + Math.sin(a) * r]); } } else P.push([x1, o.y + o.h + g], [x0, o.y + o.h + g]); return P; }
const out = P => P.map((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], d = (s, t) => { const x = t[0] - s[0], y = t[1] - s[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }, m = d(a, p), n = d(p, b); return [m[0] + n[0], m[1] + n[1]]; });

/* 창과 문이 뚫린 벽. 앞면이 +z. openings = [{ x, y, w, h, arch, door }] (x 는 가운데, y 는 아래) */
export function wall(THREE, { w, h, depth = .5, bevel = .02, reveal = .3, batter = 0, openings = [], seg = 14 }) {
  const M = new Mold(), R = Math.max(bevel * 3, .03), bt = y => -batter * y, hw = y => w / 2 - batter * y * .5, at = (p, z) => [p[0], p[1], z + bt(p[1])], Z = (n) => [0, batter, 1], sq = g => [[-hw(0) + g, 0], [hw(0) - g, 0], [hw(h) - g, h - g], [-hw(h) + g, h - g]];
  const o0 = sq(0), o1 = sq(bevel), o2 = sq(bevel + R), sideN = [[-1, 0, 0], [1, 0, 0], [1, .6, 0], [-1, .6, 0]], F = o0.map(() => [0, batter, 1]);
  const shape = o2.map(p => new THREE.Vector2(...p)), holes = openings.map(o => ringOf(o, bevel + R, seg).map(p => new THREE.Vector2(...p)).reverse()), flat = shape.concat(...holes), id = flat.map(p => M.v(at([p.x, p.y], 0), [0, batter, 1], 0, 1));
  THREE.ShapeUtils.triangulateShape(shape, holes).forEach(t => M.tri(id[t[0]], id[t[1]], id[t[2]]));
  M.band(o2.map(p => at(p, 0)), o1.map(p => at(p, 0)), F, F, 0, .75); M.band(o1.map(p => at(p, 0)), o0.map(p => at(p, -bevel)), F, sideN, .8, 1);
  /* 옆과 위 */
  const S = [[1, 2], [2, 3], [3, 0]]; for (const [a, b] of S) { const n = a === 1 ? [1, batter * .5, 0] : a === 2 ? [0, 1, 0] : [-1, batter * .5, 0], q = [[a, -bevel, 1], [b, -bevel, 1], [b, -bevel - R, 0], [a, -bevel - R, 0], [b, -depth, 0], [a, -depth, 0]].map(([k, z, e]) => M.v(at(o0[k], z), n, e, 1)); M.quad(q[0], q[1], q[2], q[3]); M.quad(q[3], q[2], q[4], q[5]); }
  for (const o of openings) { const a = ringOf(o, bevel + R, seg), b = ringOf(o, bevel, seg), c = ringOf(o, 0, seg), n = a.map(() => [0, batter, 1]), q = out(c).map(v => [-v[0], -v[1], 0]), cl = true;
    M.band(a.map(p => at(p, 0)), b.map(p => at(p, 0)), n, n, 0, .75, 1, 1, cl); M.band(b.map(p => at(p, 0)), c.map(p => at(p, -bevel)), n, q, .8, 1, 1, .95, cl);
    /* 안벽은 둥글지 않은 곳에서 면마다 법선을 따로 준다 */
    for (let k = 0; k < c.length; k++) { const m = (k + 1) % c.length, d = [c[m][0] - c[k][0], c[m][1] - c[k][1]], fl = [-d[1], d[0], 0], ar = o.arch && k >= 2 && k < c.length - 1, n0 = ar ? q[k] : fl, n1 = ar ? q[m] : fl, y = [[k, -bevel, 1, .92], [m, -bevel, 1, .92], [m, -bevel - R, 0, .80], [k, -bevel - R, 0, .80], [m, -reveal, 0, .42], [k, -reveal, 0, .42]].map(([i, z, e, s]) => M.v(at(c[i], z), i === k ? n0 : n1, e, s)); M.quad(y[0], y[1], y[2], y[3]); M.quad(y[3], y[2], y[4], y[5]); } }
  return M.geometry(THREE);
}

/* 벽 한 채. o: w 폭 · h 높이 · cols·rows 창의 칸 · door 문을 둘 칸(-1 이면 없음) · bevel·reveal·wear 로 프리셋 값을 바꾼다 · lights 창 안쪽 불빛(0~1) */
export function facade(THREE, um, name, o = {}) {
  const base = typeof name === 'string' ? BUILDINGS[name] : name; if (!base) throw new Error('usan-materials: 없는 건물 프리셋 ' + name);
  const B = { ...base, ...o }, w = o.w || 10, h = o.h || 7, cols = o.cols ?? 3, rows = o.rows ?? 2, dc = o.door === undefined ? Math.floor(cols / 2) : o.door, ops = [], fit = (v, m) => Math.min(v, m), rh = h / rows, cw = w * (1 - B.batter) / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * cw; if (r === 0 && c === dc) ops.push({ x, y: 0, w: fit(B.door[0], cw * .8), h: fit(B.door[1], (rows === 1 ? h : rh * 1.0) * .92), arch: B.doorArch || B.arch, door: 1 }); else { const ww = fit(B.win[0], cw * .62), hh = fit(B.win[1], rh * .66); ops.push({ x, y: r * rh + (rh - hh) * .52, w: ww, h: hh, arch: B.arch }); } }
  const P = { wall: wall(THREE, { w, h, depth: B.depth, bevel: B.bevel, reveal: B.reveal, batter: B.batter, openings: ops }) }, trim = new Mold(), wood = new Mold(), dark = new Mold(), bz = y => -B.batter * y, b2 = B.bevel * .8;
  for (const p of ops) { const z = -B.reveal + bz(p.y + p.h / 2), f = B.frame, W = p.w, H = p.h, cy = p.y + H / 2, rect = p.arch ? H - W / 2 : H;
    /* 창 안쪽: 어두운 방. 벽 뒤로 조금 넓혀 비스듬히 봐도 틈으로 하늘이 보이지 않는다 */
    const e = .18, q = [[p.x - W / 2 - e, p.y - (p.door ? 0 : e)], [p.x + W / 2 + e, p.y - (p.door ? 0 : e)], [p.x + W / 2 + e, p.y + H + e], [p.x - W / 2 - e, p.y + H + e]].map(v => dark.v([v[0], v[1], z + bz(v[1]) - bz(cy) - (f ? .05 : .02) - (B.batter ? .03 : 0)], [0, 0, 1], 0, .5)); dark.quad(...q);
    if (p.door && f) { const n = Math.max(3, Math.round(W / .24)), t = W / n; for (let k = 0; k < n; k++) box(wood, [p.x - W / 2 + t * (k + .5), p.y + H / 2, z + .03], [t * .97, H, .07], .008, { ao: .8 }); for (const y of [.18, .55, .86]) box(wood, [p.x, p.y + rect * y, z + .085], [W * .96, .16, .05], .012, { ao: .85 }); }
    else if (f) { for (const s of [-1, 1]) box(wood, [p.x + s * (W / 2 - f / 2), p.y + rect / 2, z + .03], [f, rect, .09], .010, { ao: .75 }); for (const y of p.arch ? [f / 2, rect] : [f / 2, rect - f / 2]) box(wood, [p.x, p.y + y, z + .03], [W - f * 2, f, .09], .010, { ao: .75 });
      for (let k = 1; k < B.bars[0]; k++) box(wood, [p.x - W / 2 + W * k / B.bars[0], p.y + (p.arch ? H - .02 : rect) / 2, z + .025], [f * .42, p.arch ? H - .04 : rect, .05], .006, { ao: .75 }); for (let k = 1; k < B.bars[1]; k++) box(wood, [p.x, p.y + rect * k / B.bars[1], z + .022], [W, f * .36, .04], .006, { ao: .75 }); }
    if (B.sill && !p.door) box(trim, [p.x, p.y - .055, B.sill / 2 - B.reveal * .25 + bz(p.y)], [W + .22, .13, B.reveal * .5 + B.sill], b2);
    if (B.lintel) box(trim, [p.x, p.y + H + B.lintel / 2, -B.reveal * .5 + .04 + bz(p.y + H)], [W + .44, B.lintel, B.reveal + .02], b2);
    /* 아치 돌: 부채꼴로 놓인 홍예석 */
    if (p.arch) { const n = Math.max(7, Math.round(W / 2 * Math.PI / .30) | 1), r0 = W / 2 - .004, r1 = W / 2 + (p.door ? .42 : .30), cy2 = p.y + H - W / 2, zf = .045 + bz(cy2 + r0); for (let k = 0; k < n; k++) { const a0 = Math.PI * (k + .02) / n, a1 = Math.PI * (k + .98) / n, key = k === (n - 1) / 2 ? .08 : 0, pt = (r, a, z) => [p.x + Math.cos(a) * r, cy2 + Math.sin(a) * r, z], am = (a0 + a1) / 2, N = [0, 0, 1], e = .02, ring = (g, z) => [pt(r0 + g, a0 + g / r0, z), pt(r0 + g, a1 - g / r0, z), pt(r1 + key - g, a1 - g / r1, z), pt(r1 + key - g, a0 + g / r1, z)], sN = [[-Math.cos(am), -Math.sin(am), 0], [-Math.cos(am), -Math.sin(am), 0], [Math.cos(am), Math.sin(am), 0], [Math.cos(am), Math.sin(am), 0]], F = [N, N, N, N], zz = zf + key * .5, a = ring(e * 2.6, zz), b = ring(e, zz), c = ring(0, zz - e), d = ring(0, zz - .30); const id = a.map(v => trim.v(v, N, 0, 1)); trim.quad(...id); trim.band(a, b, F, F, 0, .75); trim.band(b, c, F, sN, .8, 1); trim.band(c, d, sN, sN, .6, 0, 1, .6); } }
    if (B.shutters && !p.door) for (const s of [-1, 1]) { const sw = W * .52, x = p.x + s * (W / 2 + sw / 2 + .03); box(wood, [x, p.y + H / 2, .045], [sw, H, .045], .008); const n = Math.round(H / .11); for (let k = 0; k < n; k++) box(wood, [x, p.y + .07 + (H - .14) * (k + .5) / n, .074], [sw - .12, .070, .022], .006, { ao: .8 }); } }
  const tw = w - B.batter * h;
  if (B.top === 'cornice') [[.16, .10, 0], [.20, .22, .16], [.10, .30, .36]].forEach(([a, d, y]) => box(trim, [0, h + y + a / 2, d / 2 - B.depth / 2 + bz(h)], [tw + d * 2, a * .985, B.depth + d], b2));
  if (B.top === 'cavetto') { box(trim, [0, h + .10, -B.depth / 2 + .06 + bz(h)], [tw + .24, .20, B.depth + .24], .09); const H = .85, n = 9, row = []; for (let k = 0; k <= n; k++) { const t = k / n, d = .50 * (1 - Math.sqrt(1 - t * t * .96)); row.push([d, h + .20 + H * t, Math.atan2(.96 * .5 * t, H)]); } for (let k = 0; k < n; k++) { const [d0, y0, a0] = row[k], [d1, y1, a1] = row[k + 1], e = k === n - 1 ? .8 : 0, zz = d => d + bz(h), X = tw / 2, q = [[-X - d0, y0, zz(d0), a0, 0], [X + d0, y0, zz(d0), a0, 0], [X + d1, y1, zz(d1), a1, e], [-X - d1, y1, zz(d1), a1, e]].map(([x, y, z, a, e]) => trim.v([x, y, z], [0, -Math.sin(a * 1.3), Math.cos(a * 1.3)], e, .7 + .3 * k / n)); trim.quad(...q); for (const s of [-1, 1]) { const q = [[d0, y0], [d1, y1]].flatMap(([d, y]) => [[s * (X + d), y, zz(d)], [s * (X + d), y, -B.depth - d + bz(h)]]).map(p => trim.v(p, [s, -.2, 0], 0, .9)); trim.quad(q[0], q[1], q[3], q[2]); } } const d = row[n][0]; box(trim, [0, h + .20 + H + .13, -B.depth / 2 + bz(h)], [tw + d * 2, .26, B.depth + d * 2], .05); }
  if (B.top === 'merlon') { const n = Math.max(3, Math.round(tw / 1.5)), t = tw / n; box(trim, [0, h + .08, -B.depth / 2 + .05 + bz(h)], [tw + .16, .16, B.depth + .26], b2); for (let k = 0; k < n; k++) box(trim, [-tw / 2 + t * (k + .5), h + .16 + .48, -.25 + bz(h)], [t * .62, .96, .46], b2); }
  const g = new THREE.Group(), add = (geo, mat, nm, sh = true) => { const m = new THREE.Mesh(geo, mat); m.name = 'um-' + nm; m.castShadow = sh; m.receiveShadow = true; g.add(m); return m; }, mk = q => um.material(q.kind, { edge: true, wear: B.wear, ground: o.ground || 0, ...q });
  add(P.wall, mk(B.wall), 'wall'); if (trim.i.length) add(trim.geometry(THREE), mk(B.trim), 'trim'); if (wood.i.length) add(wood.geometry(THREE), mk({ ...B.wood, turn: true }), 'wood');
  add(dark.geometry(THREE), new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: B.frame ? .12 : .95, metalness: 0, emissive: 0xffa04a, emissiveIntensity: (o.lights || 0) * .9 }), 'room', false);
  let tris = 0; g.traverse(x => { if (x.isMesh) tris += x.geometry.index.count / 3; }); return { group: g, openings: ops, info: { tris, draws: g.children.length }, preset: B, dispose() { g.traverse(x => { if (x.isMesh) { x.geometry.dispose(); x.material.dispose(); } }); } };
}
