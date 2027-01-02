/* 저장소의 저폴리 모형(USANNOTE_LANDMARKS.builders)을 근경용으로 다시 짓는다. 모형 코드는 고치지 않고, 짓는 도구(Kit)의 도형 몇 개만 바꿔 끼운다
   · 상자(frus): 모서리를 깎고 둥근 법선을 준다. 깎은 자리는 umEdge=1 이라 마모가 모서리부터 든다
   · 회전체(lathe): 둥근 것은 48각 이상, 이어지는 면은 부드러운 법선. 각진 탑(6각 이하, rot 을 준 8각, 별꼴)은 그대로 둔다
   · 아치(bay): 반원을 16조각으로
   돌려주는 것: 삼각형마다 { 어느 도형, 색 } 을 아는 배열 */
const ROOF = { gable: 1, eaves: 1, gableTop: 1 }, PRIM = ['frus', 'lathe', 'beam', 'gable', 'bay', 'eaves', 'gableTop', 'land', 'quad', 'tri'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export function forge(LM, id) {
  const size = LM2(LM, id, 0); return LM2(LM, id, size.span * .0045);
}
function LM2(LM, id, cap) {
  const k = new LM.Kit(), K = Object.getPrototypeOf(k), nor = [], edge = [], piece = [], P = []; let depth = 0, cur = -1, name = '';
  const mp = p => { const m = k.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; };
  const mn = n => { const m = k.m, c = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]]; return unit([c[0] * n[0] + c[1] * n[1] + c[2] * n[2], c[3] * n[0] + c[4] * n[1] + c[5] * n[2], c[6] * n[0] + c[7] * n[1] + c[8] * n[2]]); };
  const push = (a, b, c, col, ns, es) => { const v = [a, b, c].map(mp), f = cross(sub(v[1], v[0]), sub(v[2], v[0])), l = Math.hypot(...f); if (l < 1e-12) return; const g = [f[0] / l, f[1] / l, f[2] / l]; for (let i = 0; i < 3; i++) { k.pos.push(...v[i]); nor.push(...(ns ? mn(ns[i]) : g)); k.col.push(...col); edge.push(es ? es[i] : 0); k.nor.push(0, 0, 0); } piece.push(cur); };
  const face = (q, ns, es, col) => { push(q[0], q[1], q[2], col, [ns[0], ns[1], ns[2]], [es[0], es[1], es[2]]); push(q[0], q[2], q[3], col, [ns[0], ns[2], ns[3]], [es[0], es[2], es[3]]); };
  const raw = {
    tri(a, b, c, col) { push(a, b, c, col); return k; },
    frus(w0, d0, w1, d1, h, x, y, z, c, top) {
      const m = k.m, s = Math.cbrt(Math.abs(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]))) || 1, b = cap ? Math.min(cap / s, Math.min(w0, d0, h) * .22, Math.min(w1, d1) * .25) : 0;
      if (!(b > 1e-5) || h <= 0 || w1 <= 0 || d1 <= 0) return K.frus.call(k, w0, d0, w1, d1, h, x, y, z, c, top);
      const at = (i, j, t, ix, iz) => { const w = w0 + (w1 - w0) * t, d = d0 + (d1 - d0) * t; return [x + i * (w / 2 - ix), y + h * t, z + j * (d / 2 - iz)]; }, t1 = 1 - b / h;
      const sx = (w0 - w1) / 2 / h, sz = (d0 - d1) / 2 / h, N = [unit([0, sz, 1]), unit([1, sx, 0]), unit([0, sz, -1]), unit([-1, sx, 0])], U = [0, 1, 0], cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]], S = [];
      for (let e = 0; e < 4; e++) { const A = cs[e], B = cs[(e + 1) % 4], f = e % 2 === 0, q = [at(...A, 0, f ? b : 0, f ? 0 : b), at(...B, 0, f ? b : 0, f ? 0 : b), at(...B, t1, f ? b : 0, f ? 0 : b), at(...A, t1, f ? b : 0, f ? 0 : b)]; S.push(q); face(q, [N[e], N[e], N[e], N[e]], [.3, .3, .3, .3], c); }
      const R = cs.map(q => at(...q, 1, b, b)), tc = top || c; face(R, [U, U, U, U], [.3, .3, .3, .3], tc);
      for (let e = 0; e < 4; e++) { const n = (e + 1) % 4; face([S[e][1], S[n][0], S[n][3], S[e][2]], [N[e], N[n], N[n], N[e]], [1, 1, 1, 1], c); face([S[e][3], S[e][2], R[n], R[e]], [N[e], N[e], U, U], [1, 1, 1, 1], tc); push(S[e][2], S[n][3], R[n], tc, [N[e], N[n], U], [1, 1, 1]); }
      return k;
    },
    lathe(prof, x, y, z, c, seg, o) {
      o = o || {}; const a0 = o.a0 == null ? (o.rot || 0) : o.a0, a1 = o.a1 == null ? a0 + Math.PI * 2 : o.a1, arc = (a1 - a0) / (Math.PI * 2), round = !o.star && !(seg <= 6 || (seg === 8 && o.rot));
      const n = round ? Math.max(seg, Math.ceil(Math.max(20, 56 * Math.min(1, arc + .15)))) : seg, J = prof.length - 1, B = [];
      for (let j = 0; j < J; j++) { const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dy) || 1; B.push([dy / l, -dr / l]); }
      if (round && J > 1 && !o.cols && !o.fine) { const ln = prof.slice(1).map((b, j) => Math.hypot(b[0] - prof[j][0], b[1] - prof[j][1])), sf = (a, b) => { const i = B.indexOf(a), j = B.indexOf(b); return a[0] * b[0] + a[1] * b[1] > .70 && a[0] * b[0] + a[1] * b[1] < .9995 && Math.max(ln[i], ln[j]) < 3 * Math.min(ln[i], ln[j]); }, out = [prof[0]]; for (let j = 0; j < J; j++) { const a = prof[j], b = prof[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tn = (u, v) => unit([-(u[1] + v[1]), u[0] + v[0], 0]), ta = j && sf(B[j - 1], B[j]) ? tn(B[j - 1], B[j]) : tn(B[j], B[j]), tb = j < J - 1 && sf(B[j + 1], B[j]) ? tn(B[j + 1], B[j]) : tn(B[j], B[j]), m = (j && sf(B[j - 1], B[j])) || (j < J - 1 && sf(B[j + 1], B[j])) ? 4 : 1; for (let i = 1; i <= m; i++) { const s = i / m, s2 = s * s, s3 = s2 * s, h = [2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, -2 * s3 + 3 * s2, s3 - s2]; out.push(i === m ? b : [0, 1].map(q => h[0] * a[q] + h[1] * l * ta[q] + h[2] * b[q] + h[3] * l * tb[q]).map((v, q) => q ? v : Math.max(0, v))); } } if (out.length > prof.length) { depth++; raw.lathe(out, x, y, z, c, seg, { ...o, fine: 1, a0, a1 }); depth--; return k; } }
      const soft = (a, b) => a[0] * b[0] + a[1] * b[1] > .80, pt = (j, a, r) => [x + r * Math.sin(a), y + prof[j][1], z + r * Math.cos(a)];
      for (let j = 0; j < J; j++) { const col = (o.cols && o.cols[j]) || c, lo = j && soft(B[j - 1], B[j]) ? unit([B[j][0] + B[j - 1][0], B[j][1] + B[j - 1][1], 0]) : B[j], hi = j < J - 1 && soft(B[j + 1], B[j]) ? unit([B[j][0] + B[j + 1][0], B[j][1] + B[j + 1][1], 0]) : B[j];
        for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, ru = o.star && i % 2 ? 1 - o.star : 1, rv = o.star && (i + 1) % 2 ? 1 - o.star : 1, q = [pt(j, u, prof[j][0] * ru), pt(j, v, prof[j][0] * rv), pt(j + 1, v, prof[j + 1][0] * rv), pt(j + 1, u, prof[j + 1][0] * ru)], e = [0, 0, 0, 0];
          if (round) { const N = (w, a) => [w[0] * Math.sin(a), w[1], w[0] * Math.cos(a)]; face(q, [N(lo, u), N(lo, v), N(hi, v), N(hi, u)], e, col); } else { push(q[0], q[1], q[2], col); push(q[0], q[2], q[3], col); } } }
      return k;
    },
    bay(A, B, y, h, o, c) { return K.bay.call(k, A, B, y, h, o.flat ? o : { ...o, n: Math.max(o.n || 4, 16) }, c); },
  };
  for (const n of PRIM) { const f = raw[n] || K[n]; if (!f) continue; k[n] = function (...a) { if (!depth) { cur++; name = n; P.push({ prim: n, roof: !!ROOF[n], sphere: n === 'lathe' && a[0].length > 3, seg: n === 'lathe' ? a[5] : 0 }); } depth++; try { f.apply(k, a); } finally { depth--; } return k; }; }
  const dome = K.dome; if (dome) k.dome = function (...a) { const i = cur + 1; dome.apply(k, a); for (let j = i; j <= cur; j++) P[j].dome = true; return k; };
  LM.builders[id].call(null, k);
  const pos = k.pos, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const a = i % 3; if (pos[i] < lo[a]) lo[a] = pos[i]; if (pos[i] > hi[a]) hi[a] = pos[i]; }
  P.forEach(q => { q.lo = [1e9, 1e9, 1e9]; q.hi = [-1e9, -1e9, -1e9]; }); for (let t = 0; t < piece.length; t++) { const q = P[piece[t]]; for (let i = 0; i < 9; i++) { const a = i % 3, v = pos[t * 9 + i]; if (v < q.lo[a]) q.lo[a] = v; if (v > q.hi[a]) q.hi[a] = v; } }
  return { pos, nor, col: k.col, edge, piece, P, lo, hi, span: Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) };
}
