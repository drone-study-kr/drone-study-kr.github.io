/* 공용 인물 생성기 · 캔버스 페이스. 머리 격자와 같은 펼침 위에 살결·홍조·눈썹 털·수염 자국·주름을 그린다. 좌표는 얼굴 정면의 cm */
import { clamp, mix, rng, TAU, gauss } from './math.js';
import { uvOf } from './head.js';
import { TONES } from './dna.js';
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = (c, a) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join(',')},${a})`;
const blend = (a, b, t) => a.map((v, k) => mix(v, b[k], t));
export function hairRGB(d) { return blend(hx(d.hairColor), [150, 146, 140], d.grey); }
/* ctx: 2D, (X,Y,S): 아틀라스 안의 칸. H: buildHead 가 돌려준 머리 */
export function paintFace(ctx, X, Y, S, d, H) {
  const P = H.P, r = rng(d.seed, 'paint'), base = hx(TONES[d.tone]), dark = d.tone > 4, old = d.old, K = S / 512, f = P.f;
  const uv = (x, y) => { const q = uvOf(H.front(x, y)); return [X + q[0] * S, Y + q[1] * S]; }, uvd = (ph, el) => { const q = uvOf([Math.sin(ph) * Math.cos(el), Math.sin(el), Math.cos(ph) * Math.cos(el)]); return [X + q[0] * S, Y + q[1] * S]; };
  ctx.save(); ctx.beginPath(); ctx.rect(X, Y, S, S); ctx.clip(); ctx.fillStyle = css(base, 1); ctx.fillRect(X, Y, S, S);
  const red = blend(base, dark ? [120, 50, 34] : [205, 92, 78], .55), shade = blend(base, dark ? [18, 10, 8] : [96, 58, 52], .62), lite = blend(base, [255, 236, 214], .4), yel = blend(base, [214, 170, 110], .4);
  const blob = (x, y, rx, ry, c, a) => { const p = uv(x, y), q = uv(x + rx, y), w = uv(x, y + ry), ax = Math.abs(q[0] - p[0]), ay = Math.abs(w[1] - p[1]); ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(ax, ay); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, css(c, a)); g.addColorStop(.55, css(c, a * .45)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); };
  const two = (x, y, rx, ry, c, a) => { blob(x, y, rx, ry, c, a); blob(-x, y, rx, ry, c, a); };
  const line = (pts, w, c, a, blur) => { ctx.save(); ctx.strokeStyle = css(c, a); ctx.lineWidth = w * K; ctx.lineCap = ctx.lineJoin = 'round'; if (blur) { ctx.shadowColor = css(c, a); ctx.shadowBlur = blur * K; } ctx.beginPath(); pts.forEach((p, k) => { const q = uv(p[0], p[1]); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.restore(); };
  /* 살결 얼룩: 큰 것에서 잔 것으로 */
  for (let k = 0; k < 90; k++) { const c = r.pick([red, lite, yel, shade]), R = r.f(14, 52) * K, x = X + r() * S, y = Y + r() * S, g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, css(c, r.f(.04, .12))); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); }
  /* 홍조·이마·턱의 세 띠 */
  const rd = d.ruddy * (dark ? .3 : .42); two(4.3, -2.6, 3.1, 2.4, red, rd); blob(0, H.tipY - .1, 1.9, 1.4, red, rd * .95); two(P.nW, H.nb + .4, .9, .9, red, rd * .6); blob(0, 5.4, 5.5, 2.6, lite, .22); blob(0, H.cy + .2, 2.4, 1.6, red, rd * .35); blob(0, 0, 1.0, 3.2, lite, .2);
  /* 눈 둘레 */
  const ex = P.ex, ey = P.ey; two(ex, ey - .95, 1.75, .85, blend(shade, [110, 60, 96], dark ? .1 : .3), .26 + old * .2 + P.we * .42); two(ex, ey + .6, 1.9, 1.0, shade, .24 + (d.eye === 'deep' ? .2 : 0)); two(ex - 1.5, ey - .1, .7, 1.1, shade, .3); two(ex, ey, 1.6, .9, red, .2);
  if (P.we) two(ex, ey - 1.25, 1.35, .28, shade, .4);
  /* 콧방울 그늘, 입술 둘레 */
  two(P.nW + .75, H.nb + .35, .5, .8, shade, .24); blob(0, H.nb - .05, 1.2, .3, shade, .22); blob(0, H.my - 1.35 - P.drop * .4, 1.8, .5, shade, .28);
  const lip = blend(base, dark ? [116, 50, 48] : [186, 74, 70], .6); blob(0, H.my + .1, P.mW * 1.02, P.lu * 1.5, lip, .5); blob(0, H.my - .35 - P.open * .5, P.mW * .95, P.ll * 1.6, lip, .5);
  /* 수염 자국과 민머리 자국 */
  const hr = hairRGB(d), stub = { none: f ? 0 : d.age > 20 ? .22 : .06, stubble: 1, mustache: .5, goatee: .5, full: .9, long: .7 }[d.beard], jawMask = (x, y) => { const a = Math.abs(x); if (a > 6.3 || a > 5.2 - Math.max(0, H.cy + 2.2 - y) * 1.15) return 0; const top = mix(H.nb - .35, -1.6, clamp((a - 2.2) / 4.2, 0, 1)); return clamp((top - y) / .8, 0, 1) * clamp((H.cy - 1.5 - y) / -1.2, 0, 1) * (Math.hypot(x / (P.mW + .15), (y - H.my + P.open * .35) / (.75 + P.open * .6)) < 1 ? 0 : 1); };
  if (stub) { two(3.3, H.my - 1.2, 3.4, 3.0, blend(base, hr, .55), .26 * stub); blob(0, H.cy + .9, 3.6, 2.2, blend(base, hr, .55), .3 * stub); blob(0, (H.nb + H.my) / 2 + .1, 2.4, .6, blend(base, hr, .55), .3 * stub);
    const n = Math.round((d.beard === 'stubble' ? 6400 : 2600 * stub) * Math.min(1, K + .3)); for (let k = 0; k < n; k++) { const x = r.s(7.2), y = r.f(H.cy - 1.4, -1.4), m = jawMask(x, y); if (r() > m) continue; const fz = H.front(x, y)[2]; if (fz < 3.4 || y / Math.hypot(x, fz) < -1.45) continue; const q = uv(x, y), L = (d.beard === 'stubble' ? 1.7 : 1.0) * K; ctx.strokeStyle = css(hr, r.f(.25, .7) * (d.beard === 'stubble' ? 1 : .6)); ctx.lineWidth = .75 * K; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + r.s(.5) * L + x * .05 * K, q[1] + L); ctx.stroke(); } }
  /* 주름 */
  if (old > .12) { const a = old * .5; for (let k = 0; k < 3; k++) { const y = 4.1 + k * 1.05 + r.s(.15), w = 3.6 - k * .4; line([[-w, y - .25], [-w * .5, y + .1 + r.s(.1)], [0, y + r.s(.1)], [w * .5, y + .1 + r.s(.1)], [w, y - .25]], 1.6, shade, a * .7, 3); } for (const s of [1, -1]) { for (let k = -1; k < 2; k++) line([[s * (ex + 1.9), ey + .1 + k * .25], [s * (ex + 2.8), ey + .15 + k * .62]], 1.1, shade, a * .8, 2); line([[s * (ex - 1.1), ey - 1.05], [s * ex, ey - 1.45], [s * (ex + 1.2), ey - 1.15]], 1.3, shade, a, 3); } }
  for (const s of [1, -1]) line([[s * (P.nW + .75), H.nb + .7], [s * (P.nW + 1.25), H.nb - .5], [s * (P.mW + .9), H.my + .2]], 2.2, shade, (f ? .03 : .10) + old * .3 + P.sh * .22, 5);
  if (P.fo) for (const s of [1, -1]) line([[s * .42, ey + 2.5], [s * .5, ey + 1.5]], 1.5, shade, .5, 3);
  /* 눈썹: 한 올씩 */
  const B = { straight: [.0, .1, .50, 1, 1], arched: [.0, .55, .42, .95, 1], bushy: [.02, .2, .72, 1.5, 1.05], thin: [.1, .4, .24, .7, .95], angled: [-.12, .42, .50, 1.1, 1.05], sparse: [.06, .14, .42, .42, .92] }[d.brow], bl = blend(hr, [10, 7, 6], .35), bw = B[2] * (f ? .78 : 1), by = ey + 1.72 + (P.sh * .35) - P.fo * .22, sW = H.R ? 1 : 1;
  for (const s of [1, -1]) {
    const N = Math.round(330 * B[3] * (K > .6 ? 1 : .7)), sk = s * d.g.as3 * .08; ctx.lineCap = 'round';
    const mid = t => { const inn = -P.fo * .42 * (1 - t) * (1 - t) + P.we * .34 * (1 - t) - P.we * .22 * t; return [mix(.95, 4.55 * B[4], t), by + B[0] + inn + sk + B[1] * Math.sin(Math.min(1, t * 1.25) * 2.05) - 1.0 * Math.max(0, t - .62) * (1 + B[1])]; };
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < (pass ? N : 26); k++) { const t = pass ? Math.pow(r(), .92) : k / 25, m = mid(t), th = bw * (Math.sin(Math.PI * clamp(.16 + t * .84, 0, 1)) * .85 + .15) * .5, o = pass ? r.g(.5, 1) * 1.0 : 0;
      if (!pass) { blob(s * m[0], m[1], .5, th * 1.9, bl, .15 * B[3] * (dark ? .6 : 1)); continue; }
      if (t < .1 && r() < .55) continue; const x = m[0] + (t < .06 ? r.s(.18) : 0), y = m[1] + o * th * 1.15, a = mix(1.25, .12, t) + r.s(.25) - o * .5, l = r.f(.35, .72) * mix(.8, 1, t) * (d.brow === 'bushy' ? 1.2 : 1), p = uv(s * x, y), q = uv(s * (x + Math.cos(a) * l), y + Math.sin(a) * l * .8); ctx.strokeStyle = css(blend(bl, r() < d.grey * .6 ? [190, 186, 180] : bl, .5), r.f(.45, .92)); ctx.lineWidth = r.f(.7, 1.35) * K; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .6 * K, q[0], q[1]); ctx.stroke(); }
  }
  /* 점·주근깨·흉터·먼지 */
  if (d.marks.freckle && d.tone < 4) for (let k = 0; k < 170; k++) { const x = r.g(3), y = -1.6 + r.g(1.3), q = uv(x, y); ctx.fillStyle = css(blend(base, [130, 70, 40], .6), r.f(.15, .5) * d.marks.freckle); ctx.beginPath(); ctx.arc(q[0], q[1], r.f(.5, 1.3) * K, 0, TAU); ctx.fill(); }
  if (d.marks.mole) { const q = uv(d.marks.mole[0], d.marks.mole[1]); ctx.fillStyle = css(blend(base, [40, 20, 14], .8), .9); ctx.beginPath(); ctx.arc(q[0], q[1], 1.9 * K, 0, TAU); ctx.fill(); }
  if (d.marks.scar) { const [t, s] = d.marks.scar, g = Math.sign(s) || 1, L = [[[g * 2.2, 3.4], [g * 2.9, 1.9], [g * 3.1, .9]], [[g * 3.0, -3.2], [g * 4.2, -4.3], [g * 4.9, -5.6]], [[g * 4.6, -.9], [g * 5.0, -2.2], [g * 4.7, -3.4]]][t]; line(L, 3.2, shade, .4, 2); line(L, 1.5, lite, .95); }
  if (d.marks.dirt > .25) for (let k = 0; k < 16; k++) blob(r.s(6), r.f(-9, 6), r.f(.5, 2), r.f(.4, 1.5), [70, 52, 36], .17 * d.marks.dirt);
  /* 머리카락 아래 두피와 깎은 자국 */
  if (d.hair === 'shaved' || d.hair === 'braids') { const bare = d.role === 'egypt-priest', n = bare ? 1500 : 9000; for (let k = 0; k < n * Math.min(1, K + .25); k++) { const ph = r.s(Math.PI), el = r.f(-.5, 1.5), a = Math.abs(ph); const top = a < 1.1 ? mix(.68, .5, a / 1.1) : a < 1.5 ? .25 : -.35; if (el < top + r.s(.05)) continue; const q = uvd(ph, el); ctx.fillStyle = css(hr, (bare ? .22 : .5) * r.f(.4, 1)); ctx.fillRect(q[0], q[1], 1.3 * K, 1.5 * K); } }
  /* 잔결 */
  const im = ctx.getImageData(X, Y, S, S), a = im.data, st = dark ? 5 : 7; let w = 0; for (let k = 0; k < a.length; k += 4) { w = w * .35 + (r() - .5) * st; a[k] += w; a[k + 1] += w * .95; a[k + 2] += w * .9; } ctx.putImageData(im, X, Y); ctx.restore();
}
