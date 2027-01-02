/* 배 만들기: 선체 곡면, 갑판, 외판띠, 돛대 · 활대 · 돛 · 삭구, 사람 */
import { V, M4, mix, sm, clamp, curve, rng, TAU } from './geo.js';

/* 선체. o: {L,B, keel(u), sheer(u), plan(u), full(u), tumble, rakeB, rakeS, bul(뱃전 높이)} u: 0 고물 → 1 이물 */
export function hull(k, o) {
  const yk = o.keel, ys = o.sheer, L = o.L, B = o.B / 2, rb = o.rakeB || 0, rs = o.rakeS || 0, th = o.tumble || 0;
  const P = (u, v, off = 0) => { const a = yk(u), y = mix(a, ys(u), v), f = o.full(u), p = mix(1.05, 3.6, f), e = mix(1.25, .52, f); let s = Math.pow(Math.max(0, 1 - Math.pow(1 - clamp(v), p)), e); s *= 1 - th * sm(.55, 1, v) * f; if (v > 1) s *= 1 - (v - 1) * th * .6; const flare = (o.flare || 0) * sm(.5, 1, v) * sm(.7, .95, u);
    const x = -L / 2 + L * u - rb * Math.pow(Math.max(0, 1 - v), 1.6) * sm(.72, 1, u) + rs * Math.max(0, 1 - v) * sm(.3, 0, u) - (v > 1 ? (v - 1) * rs * .7 * sm(.2, 0, u) : 0); return [x, y, Math.max(0, B * o.plan(u) * (s + flare) + off)]; };
  const vOf = (u, y) => (y - yk(u)) / (ys(u) - yk(u));
  const us = (n, lo = 0, hi = 1) => { const r = []; for (let i = 0; i <= n; i++) { const t = i / n; r.push(mix(lo, hi, o.ease === 0 ? t : t - .09 * Math.sin(TAU * t) / 1)); } return r; };
  const h = { P, vOf, o,
    /* 바깥 널. 띠마다 재질을 나눈다 */
    skin(mat, v0 = 0, v1 = 1, opt = {}) { const n = k.seg(opt.n || 56, 14), m = k.seg(opt.m || Math.ceil(18 * (v1 - v0)) + 2, 2), U_ = us(n, opt.u0, opt.u1); k.both(() => k.grid(mat, n, m, (u, v) => P(u, mix(v0, v1, v), opt.off || 0), { us: U_, col: opt.col, mi: n >> 1 })); return h; },
    /* 튀어나온 외판띠 */
    wale(mat, v, w = .22, t = .1, opt = {}) { const n = k.seg(44, 12), U_ = us(n, opt.u0 ?? .0, opt.u1 ?? .995), y = typeof v === 'function' ? v : () => v; k.both(() => { k.sweep(mat, U_.map(u => P(u, y(u), -.02)), [[-.02, -w / 2], [t * .8, -w / 2], [t, -w * .25], [t, w * .25], [t * .8, w / 2], [-.02, w / 2]].map(p => [p[0], p[1]])); }); return h; },
    /* 갑판. y(u): 높이 */
    deck(mat, y, u0 = .01, u1 = .985, inset = .12, opt = {}) { const n = k.seg(opt.n || 30, 8), m = k.seg(8, 2); k.grid(mat, n, m, (a, b) => { const u = mix(u0, u1, a), Y = y(u), p = P(u, Math.min(1, vOf(u, Y))), w = Math.max(.02, p[2] - inset), t = b * 2 - 1; return [-L / 2 + L * u - rb * 0 + (p[0] + L / 2 - L * u) * 1, Y + (1 - t * t) * (opt.camber ?? .08), t * w]; }, { flip: true, uv: (a, b, x, Y, z) => [x / 2, z / 2] }); return h; },
    /* 뱃전 안쪽과 난간 */
    bulwark(mat, rail, y, u0 = .0, u1 = .99, t = .16, opt = {}) { const n = k.seg(40, 10), U_ = us(n, u0, u1), vt = opt.vt || (() => 1); k.both(() => { k.grid(mat, n, 2, (u, v) => { const p = P(u, mix(Math.min(1, vOf(u, y(u) - .05)), vt(u), v)); return [p[0], p[1], Math.max(0, p[2] - t)]; }, { us: U_, flip: true }); if (rail) k.sweep(rail, U_.map(u => { const p = P(u, vt(u)); return [p[0], p[1] + .04, Math.max(0, p[2] - t / 2)]; }), [[-t * .8, -.05], [t * .8, -.05], [t * .8, .05], [-t * .8, .05]]); }); return h; },
    /* 덧올린 뱃전(선루). top(u): 높이 */
    upper(mat, u0, u1, top, opt = {}) { const n = k.seg(opt.n || 18, 4), t = opt.t || .14; k.both(() => { const f = (u, v, d) => { const a = P(u, 1), y = mix(a[1], top(u), v), w = a[2] * (1 - (opt.in ?? .05) * v) - d; return [a[0] - (u < .1 ? (y - a[1]) * (opt.rake ?? .25) * sm(.1, 0, u) : 0), y, Math.max(0, w)]; }; k.grid(mat, n, k.seg(4, 1), (a, v) => f(mix(u0, u1, a), v, 0), {}); k.grid(opt.inner || mat, n, 1, (a, v) => f(mix(u0, u1, a), v, t), { flip: true }); if (opt.rail) { const pts = []; for (let i = 0; i <= n; i++) { const p = f(mix(u0, u1, i / n), 1, t / 2); pts.push([p[0], p[1] + .04, p[2]]); } k.sweep(opt.rail, pts, [[-.13, -.05], [.13, -.05], [.13, .05], [-.13, .05]]); } }); return h; },
    transom(mat, v0, v1, opt = {}) { const u = .0005, n = k.seg(8, 2), m = k.seg(10, 2); k.grid(mat, n, m, (a, v) => { const p = P(u, mix(v0, v1, v)); return [p[0] - (1 - Math.pow(a * 2 - 1, 2)) * (opt.bow ?? .12), p[1], (a * 2 - 1) * p[2]]; }, {}); /* 갑판에서 보이는 안쪽 면 */ k.grid(mat, n, m, (a, v) => { const p = P(u, mix(v0, v1, v)); return [p[0] + .1, p[1], (a * 2 - 1) * p[2]]; }, { flip: true }); k.grid(mat, n, 1, (a, v) => { const p = P(u, v1); return [mix(p[0] - (1 - Math.pow(a * 2 - 1, 2)) * (opt.bow ?? .12), p[0] + .1, v), p[1], (a * 2 - 1) * p[2]]; }, {}); return h; },
    keel(mat, w = .3, d = .4) { const n = k.seg(30, 8), pts = []; for (let i = 0; i <= n; i++) { const p = P(i / n, 0); pts.push([p[0], p[1] - d * .3, 0]); } k.sweep(mat, pts, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]); const st = []; for (let i = 0; i <= 12; i++) { const p = P(1, i / 12 * (o.stemTop || 1.0)); st.push([p[0] + .05, p[1], 0]); } k.sweep(mat, st, [[-w / 2, -d * .7], [w / 2, -d * .7], [w * .4, d * .5], [-w * .4, d * .5]], { up: [-1, .3, 0] }); return h; },
    rudder(mat, iron, top = .55) { const a = P(0, 0), b = P(0, top), w = o.L * .035 + .3; k.at([0, 0, 0], [0, 0, 0], 1, () => { k.plate(mat, [[a[0] - w, a[1]], [a[0] - .06, a[1]], [b[0] - .06, b[1]], [b[0] - w * .55, b[1]]], .22); for (const t of [.2, .5, .8]) k.boxAt(iron, [mix(a[0], b[0], t) - w * .3, mix(a[1], b[1], t), 0], [w * .9, .09, .3]); }); return h; } };
  return h;
}

/* 돛대 한 대. segs: [[길이, 반지름]], 마디마다 겹침과 철띠, 장루 */
export function mast(k, x, y, o) {
  const m = o.mat || 'wood', rk = o.rake || 0, T_ = []; let Y = y, r = o.r, X_ = x;
  o.segs.forEach((l, i) => {
    const r0 = r * Math.pow(.66, i), r1 = r0 * .78, x1 = X_ - l * rk, off = i * r * .9; k.bar(m, [X_ + off, Y, 0], [x1 + off, Y + l, 0], r0, r1, 12);
    if (i === 0 && k.mid) for (let j = 1; j < Math.min(9, l / 1.1); j++) { const t = j / (l / 1.1); k.at([X_ - l * rk * t, Y + l * t, 0], [0, 0, rk], 1, () => k.cyl(o.hoop || 'ironRust', r0 * 1.06, r0 * 1.06, .1, 12, { open: true })); }
    const top = [x1 + off, Y + l, 0];
    if (i < o.segs.length - 1) { const s = (o.top || 1) * (i ? .5 : 1), yy = Y + l * .9; k.at([x1 + off + r * .4, yy, 0], [0, 0, 0], 1, () => {
      for (const z of [-.28, .28]) k.boxAt('woodDark', [0, -.1, z * s], [1.9 * s, .16, .13]); for (const q of [-.55, 0, .55]) k.boxAt('woodDark', [q * s, 0, 0], [.13, .12, 2.5 * s]);
      if (!i && o.round) { k.lathe('deck', [[.2, .05], [1.25 * s, .05], [1.45 * s, .8], [1.38 * s, .8], [1.2 * s, .12], [.2, .12]], 20); k.torus && k.at([0, .8, 0], [Math.PI / 2, 0, 0], 1, () => k.torus(m, 1.42 * s, .05, 24, 6)); } else if (!i) { k.boxAt('deck', [-.1 * s, .1, 0], [1.9 * s, .07, 2.7 * s], [0, 0, 0], .03); } });
      k.boxAt('ironRust', [x1 + off * .5 + r * .5, Y + l - .1, 0], [r * 3.4, .18, r * 2.2]); }
    T_.push(top); Y += l * .88; X_ = X_ - l * .88 * rk; });
  const e = T_[T_.length - 1]; k.at([e[0], e[1], 0], [0, 0, 0], 1, () => k.sphere(o.cap || 'brass', r * .5, 10)); T_.y0 = y; return T_;
}
/* 가로돛. 바람은 +x 로 민다. 돌려주는 값은 네 귀퉁이 */
export function square(k, o) {
  const { x, yT, yB, wT, wB } = o, yaw = o.yaw || 0, bl = o.belly ?? wT * .16, mat = o.mat || 'sail', n = k.seg(16, 5), m = k.seg(12, 4), R = (px, y, z) => [x + px * Math.cos(yaw) + z * Math.sin(yaw), y, -px * Math.sin(yaw) + z * Math.cos(yaw)], foot = o.foot ?? .07, H = yT - yB;
  const f = (u, v) => { const s = u * 2 - 1, w = mix(wT, wB, v) / 2, b = Math.pow(1 - s * s, .8) * Math.sin(Math.PI * clamp(v * .78 + .08)) ; const arc = foot * H * (1 - s * s) * v; return R(.28 + bl * b + (o.drop || 0) * v, yT - .18 - (H - .18) * v + arc + .12 * Math.sin(u * 19) * (1 - v) * .25, s * w * (1 - .05 * Math.sin(Math.PI * v))); };
  k.grid(mat, n, m, f, { uv: (u, v) => [u * mix(wT, wB, .5) / 4, -v * H / 4], skip: o.holes });
  const edge = []; for (let i = 0; i <= m; i++) edge.push(f(0, i / m)); for (let i = 1; i <= n; i++) edge.push(f(i / n, 1)); for (let i = m - 1; i >= 0; i--) edge.push(f(1, i / m)); if (k.mid) k.tube('rope', edge, .045, 4, { thin: true });
  if (k.hi) for (const v of o.reef || [.2, .36]) for (let i = 1; i < 12; i++) { const p = f(i / 12, v); k.rope([p[0] + .03, p[1], p[2]], [p[0] + .1, p[1] - .55, p[2]], .016, 0, 1, 'rope', 3); }
  const yr = o.r || wT * .013 + .05; k.push(M4([x, yT, 0], [0, yaw, 0])); k.spar(o.ymat || 'wood', [.0, 0, -wT * .56], [.0, 0, wT * .56], yr, 9); if (k.mid) { for (let i = -5; i <= 5; i++) k.at([0, 0, i * wT * .095], [Math.PI / 2, 0, 0], 1, () => k.torus('rope', yr * 1.12, .03, 10, 4)); k.rope([-.1, -.5, -wT * .5], [-.1, -.55, 0], .02, .25); k.rope([-.1, -.55, 0], [-.1, -.5, wT * .5], .02, .25); } k.pop();
  return { tl: f(0, 0), tr: f(1, 0), bl: f(0, 1), br: f(1, 1), yl: R(0, yT, -wT * .55), yr: R(0, yT, wT * .55) };
}
/* 감아 올린 돛 */
export function furled(k, o) { const { x, y, w } = o, yaw = o.yaw || 0; k.push(M4([x, y, 0], [0, yaw, 0])); k.spar(o.ymat || 'wood', [0, 0, -w * .56], [0, 0, w * .56], o.r || w * .013 + .05, 9); const n = k.seg(26, 8), p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([.05, .22 - .05 * Math.sin(t * 40), (t - .5) * w]); } k.tube(o.mat || 'sail', p, t => .26 * (1 - Math.pow(Math.abs(t * 2 - 1), 3) * .6) * (1 + .16 * Math.sin(t * 60)), 8); if (k.mid) for (let i = -6; i <= 6; i++) k.at([.03, .16, i * w * .07], [Math.PI / 2, 0, 0], 1, () => k.torus('rope', .3, .025, 10, 4)); k.pop(); return { yl: [x + -w * .55 * Math.sin(yaw), y, -w * .55 * Math.cos(yaw)], yr: [x + w * .55 * Math.sin(yaw), y, w * .55 * Math.cos(yaw)] }; }
/* 세모돛: a 위, b 앞아래, c 뒤아래 */
export function tri(k, a, b, c, o = {}) { const mat = o.mat || 'sail', n = k.seg(12, 4), m = k.seg(12, 4), B = o.belly || [0, 0, 1], W = V(a[0] - c[0], a[1] - c[1], a[2] - c[2]).length(), f = (u, v) => { const p = [0, 1, 2].map(i => mix(mix(a[i], b[i], u), c[i], v)), q = Math.sin(Math.PI * clamp(u)) * Math.sin(Math.PI * Math.pow(v, .75)) * (1 - v * .3); return [p[0] + B[0] * q, p[1] + B[1] * q - (o.foot || 0) * Math.sin(Math.PI * v) * u * u, p[2] + B[2] * q]; }; const Lu = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]).length(); k.grid(mat, n, m, f, { uv: (u, v) => [(v * W) / 4, u * (1 - v) * Lu / 4] }); if (k.mid) { const e = []; for (let i = 0; i <= n; i++) e.push(f(i / n, 0)); for (let i = 1; i <= m; i++) e.push(f(1, i / m)); k.tube('rope', e, .035, 3, { thin: true }); const g = []; for (let i = 0; i <= m; i++) g.push(f(0, i / m)); k.tube('rope', g, .035, 3, { thin: true }); } return f; }
/* 옆줄과 줄사다리 */
export function shrouds(k, base, top, o = {}) {
  const n = base.length, r = o.r || .035; for (const b of base) { k.rope(b, top, r, 0, 1, 'ropeTar', 4); if (k.hi && o.dead !== 0) { const d = V(top[0] - b[0], top[1] - b[1], top[2] - b[2]).normalize(); for (const s of [.25, .95]) k.at([b[0] + d.x * s, b[1] + d.y * s, b[2] + d.z * s], [Math.PI / 2, 0, 0], 1, () => k.sphere('woodDark', .11, 7)); } }
  if (!k.mid) return; const H = top[1] - base[0][1], st = (o.step || .42) * (k.hi ? 1 : 2), m = Math.floor(H * (o.to || .93) / st); for (let j = 2; j < m; j++) { const t = j * st / H, p = base.map(b => [mix(b[0], top[0], t), mix(b[1], top[1], t) - .0, mix(b[2], top[2], t)]); k.tube('rope', p, .018, 3, { thin: true }); } }
/* 사람. pose: stand | row | throw | steer */
export function man(k, p, yaw = 0, o = {}) {
  k.push(M4(p, [0, yaw, 0], o.s || 1)); const c = o.c || [.8, .8, .8], coat = o.coat || 'coat', J = (m, a, b, r0, r1) => k.bar(m, a, b, r0, r1, 8), sit = o.pose === 'row' || o.pose === 'sit';
  const hip = sit ? .48 : .92, ln = o.lean || 0, sh = [hip * 0 + ln, hip + .56, 0];
  k.tinted(c, () => { k.push(M4([0, hip, 0], [0, 0, -Math.atan2(ln, .56)])); k.lathe(coat, [[0, -.1], [.17, -.08], [.17, .1], [.16, .2], [.21, .44], [.19, .55], [.08, .62], [0, .63]], 10, { crease: 70 }); k.pop(); });
  const hd = [sh[0] + .04 + ln * .2, sh[1] + .21, 0]; k.at(hd, [0, 0, 0], [1, 1.2, .9], () => k.sphere('skin', .105, 10)); k.tinted(o.hc || [.5, .42, .36], () => { k.at([hd[0], hd[1] + .05, 0], [0, 0, -.1], 1, () => k.lathe(coat, o.hat === 'wide' ? [[.0, .0], [.24, -.01], [.24, .015], [.125, .03], [.115, .14], [0, .15]] : [[.0, -.0], [.128, -.01], [.125, .06], [.08, .12], [0, .135]], 10)); });
  for (const s of [-1, 1]) { const S_ = [sh[0], sh[1] - .04, s * .2]; let E, Hn; if (o.pose === 'throw') { E = s > 0 ? [sh[0] - .2, sh[1] + .18, .34] : [sh[0] + .28, sh[1] - .02, -.25]; Hn = s > 0 ? [sh[0] - .05, sh[1] + .42, .32] : [sh[0] + .45, sh[1] + .2, -.05]; } else if (o.pose === 'row') { E = [sh[0] + .22, sh[1] - .24, s * .24]; Hn = [sh[0] + .48, sh[1] - .22, s * .1]; } else if (o.pose === 'steer') { E = [sh[0] - .1, sh[1] - .28, s * .28]; Hn = [sh[0] + .12, sh[1] - .42, .25]; } else { E = [sh[0] - .03, sh[1] - .3, s * .26]; Hn = [sh[0] + .1, sh[1] - .55, s * .24]; }
    k.tinted(c, () => { J(coat, S_, E, .07, .055); J(coat, E, Hn, .055, .042); }); k.at(Hn, [0, 0, 0], 1, () => k.sphere('skin', .05, 6));
    k.tinted(o.lc || [.55, .5, .45], () => { if (sit) { J(coat, [0, hip, s * .1], [.42, hip + .03, s * .13], .09, .07); J(coat, [.42, hip + .03, s * .13], [.5, .06, s * .13], .065, .05); } else if (!(o.peg && s > 0)) { const st = o.stride || .06; J(coat, [0, hip, s * .09], [s * st, .46, s * .12], .095, .07); J(coat, [s * st, .46, s * .12], [s * st * 1.5, .06, s * .13], .07, .05); } else { J(coat, [0, hip, .09], [.02, .48, .12], .095, .075); } });
    if (o.peg && s > 0) J('ivory', [.02, .48, .12], [.03, 0, .13], .045, .028); else k.boxAt('leather', sit ? [.54, .04, s * .13] : [s * (o.stride || .06) * 1.5 + .05, .04, s * .13], [.26, .08, .1], [0, 0, 0], .03); }
  k.pop();
}
