/* 공용 인물 생성기 · 머리. 거리장으로 두개골·이마·광대·턱·코·입을 빚고, 눈꺼풀과 입술은 따로 떠서 피부에 잇는다. 셈은 cm, 원점은 두 귀 사이, 앞 +z */
import { V, M, PI, TAU, clamp, sat, mix, ss, gauss, smin, smax, ell, cone, rgb, tint, mixc, rng, noise3 } from './math.js';
import { grid, grad, occl, MODE } from './geo.js';
import { TONES } from './dna.js';
const DEG = PI / 180;
/* 머리 격자의 세로 단계: [t, 올려본각, 원점 y, 원점 z] 정수리 → 얼굴 → 턱 밑 → 목 */
const ROW = [[0, 90, 0, 0], [.13, 58, 0, 0], [.22, 38, 0, 0], [.30, 20, 0, 0], [.66, -50, 0, 0], [.72, -61, 0, 0], [.80, -58, -3.4, -1.0], [.90, -30, -8, -2.2], [1, -4, -15.2, -3.0]];
const BACK = { 4: -38, 5: -44, 6: -40, 7: -22 }; /* 옆과 뒤는 덜 내려다본다: 목 뒤에서 칸이 접히지 않는다 */
const rowEl = (i, p) => BACK[i] === undefined ? ROW[i][1] : mix(ROW[i][1], BACK[i], ss(48 * DEG, 78 * DEG, Math.abs(p)));
const seg = (t, p) => { let i = 0; while (i < ROW.length - 2 && t > ROW[i + 1][0]) i++; const a = ROW[i], b = ROW[i + 1], k = (t - a[0]) / (b[0] - a[0]); return [mix(rowEl(i, p), rowEl(i + 1, p), k) * DEG, mix(a[2], b[2], k), mix(a[3], b[3], k)]; };
/* 가로: 앞쪽 ±75도에 칸의 62% */
const PHI = s => { const u = s * 2 - 1, a = Math.abs(u), k = .62, v = a < k ? a / k * 75 : 75 + (a - k) / (1 - k) * 105; return Math.sign(u) * v * DEG; };
const SPHI = p => { const a = Math.abs(p) / DEG, k = .62, u = a < 75 ? a / 75 * k : k + (a - 75) / 105 * (1 - k); return (Math.sign(p) * u + 1) / 2; };
const TELEV = (e, p) => { e /= DEG; for (let i = 0; i < 5; i++) { const a = rowEl(i, p), b = rowEl(i + 1, p); if (e <= a && e >= b) return mix(ROW[i][0], ROW[i + 1][0], (a - e) / (a - b)); } return .72; };
export const uvOf = p => [SPHI(Math.atan2(p[0], p[2])), TELEV(Math.atan2(p[1], Math.hypot(p[0], p[2])), Math.atan2(p[0], p[2]))];

export function faceParams(d) {
  const g = d.g, f = d.sex === 'f' ? 1 : 0, r = d.face === 'round' ? 1 : 0, a = d.face === 'angular' ? 1 : 0, l = d.face === 'long' ? 1 : 0, P = {}, e = d.expr; let sh = e === 'shout' ? 1 : 0, fo = e === 'focus' ? 1 : 0, we = e === 'weary' ? 1 : 0;
  /* d.mix {sh, fo, we, bl}: 표정을 0~1 로 섞는다(함성·집중·피로·눈 감기). 표정 변화(build 의 faces)가 쓴다 */ if (d.mix) { sh = d.mix.sh || 0; fo = d.mix.fo || 0; we = d.mix.we || 0; }
  P.f = f; P.sh = sh; P.fo = fo; P.we = we; P.bl = d.mix && d.mix.bl || 0; P.old = d.old;
  P.W = 1 + .05 * r - .05 * l + .02 * a + g.faceW * .05 - f * .03; P.L = 1 - .045 * r + .075 * l + g.faceL * .05 - f * .03;
  P.jawW = 3.75 + .55 * r + 1.05 * a - .1 * l + g.jawW * .5 - f * .55; P.jawR = 2.15 + .5 * r - .35 * a; P.jawY = -5.6 - .3 * a + .3 * r;
  P.chinW = 1.15 + .55 * r + 1.0 * a + .1 * l + g.chinW * .5 - f * .55; P.chinZ = 6.7 + .35 * a - .2 * r + g.chinZ * .6 - f * .15; P.chinR = 1.75 + .1 * r - f * .1;
  P.cheekR = .5 * r - .35 * l + .2 * a + g.cheek * .55 + f * .2; P.fat = .75 * r - .55 * l - .5 * a + g.fat * .7 + d.build * .5 + f * .15 - d.old * .35;
  P.browR = .9 + .3 * a + g.browR * .45 - f * .62 + (d.eye === 'deep' ? .4 : 0) - (d.eye === 'mono' ? .28 : 0); P.fore = g.fore * .5 + f * .35;
  P.ex = 3.2 + g.eyeX * .2 - f * .03; P.ey = .1 + g.eyeY * .22; P.er = 1.38; P.ez = 6.55 - (d.eye === 'deep' ? .28 : 0) + (d.eye === 'mono' ? .15 : 0);
  const N = { straight: [0, 0, 0, 0, 0], aquiline: [.55, .55, -.15, .75, -.35], broad: [-.25, -.25, .62, 0, .0], button: [-.6, -.35, .1, -.3, .5] }[d.nose];
  P.nL = 4.15 + N[0] * .6 + g.noseL * .5 - f * .38 + d.old * .2; P.nZ = 9.85 + N[1] * .6 + g.noseZ * .5 - f * .3; P.nW = 1.16 + N[2] * (1 - f * .4) + g.noseW * .26 - f * .2; P.hump = N[3] + g.bridge * .3; P.tipUp = N[4] + f * .15; P.nz0 = 7.95 + g.bridge * .35 - (d.eye === 'mono' ? .35 : 0) + (d.nose === 'aquiline' ? .3 : 0); P.nT = d.nose === 'broad' ? 1.12 : d.nose === 'button' ? 1.05 : .88;
  P.mY = -6.22 + g.mouthY * .24 + f * .16; P.mW = 2.5 + g.mouthW * .36 - f * .12 + sh * .12; P.lu = .60 + g.lip * .22 + f * .16 + (d.tone > 4 ? .22 : 0) - d.old * .16; P.ll = .80 + g.lip * .22 + g.lipR * .14 + f * .14 + (d.tone > 4 ? .2 : 0) - d.old * .16;
  P.open = sh * 1.5; P.drop = sh * 1.35; P.corner = sh * .25 - we * .3 - fo * .08 + (e === 'calm' ? .1 : 0);
  P.neckR = 5.0 + d.build * .42 + g.neck * .35 - f * .75; P.nas = .25 + d.old * .8 + sh * .7 + we * .2 - f * .1; P.as = [g.as1 * .16, g.as2 * .12, g.as3 * .12];
  P.ear = 1 + g.ear * .1 - f * .07 + d.old * .05; P.earOut = .38 + g.earOut * .14;
  return P;
}
/* 머리 거리장(반쪽 대칭). hole: 눈구멍·입구멍을 판다(몸 망용). 눈꺼풀·입술은 파지 않은 면에 잇는다 */
export function headSDF(P) {
  const L = P.L, W = P.W, dr = P.drop, oy = y => y < 0 ? y * L : y, my = oy(P.mY) - dr * .18, cy = oy(-8.95 + P.f * .25) - dr, jy = oy(P.jawY) - dr * .55, nb = P.ey - P.nL, tipY = nb + .55 + P.tipUp * .35;
  const jaw = [P.jawW * W, jy, .4], chin = [P.chinW, cy, P.chinZ - dr * .25], ex = P.ex;
  const f = (x0, y, z, hole) => {
    const x = Math.abs(x0);
    let d = ell(x, y - 2.5, z + 1.1, 7.55 * W, 8.75, 9.5);
    d = smin(d, ell(x, y - 3.9, z - 2.7 - P.fore * .3, 6.3 * W, 5.0, 5.75), 2.4);                                      /* 이마 */
    d = smin(d, ell(x, y - oy(-3.2), z - 2.3, 6.05 * W, 6.0 * L + dr * .3, 5.95), 2.2);                                 /* 얼굴 판 */
    d = smin(d, cone(x, y, z, jaw, chin, P.jawR * .9, P.chinR), 2.0);                                                     /* 턱선 */
    d = smin(d, ell(x, y - cy - .1, z - P.chinZ + .25 + dr * .25, P.chinW + 1.45, 1.55, 1.75), 1.3);                      /* 턱 끝 */
    d = smin(d, ell(x - 4.5 * W, y - oy(-2.3), z - 4.75, 2.1 + P.cheekR * .25, 1.35, 2.35 + P.cheekR * .3), 1.7);        /* 광대 */
    d = smin(d, ell(x - 3.5 * W, y - oy(-4.8) + dr * .3, z - 4.5, 1.9, 2.5, 2.05 + P.fat * .5), 2.0);                     /* 볼살 */
    d = smin(d, ell(x, y - my, z - 6.15, 3.35, 2.7, 2.35), 1.7);                                                          /* 입 둘레 */
    /* 눈두덩과 눈확 */
    d = smin(d, cone(x, y, z, [.9, P.ey + 1.72 - P.fo * .25, 7.35 + P.browR * .35], [ex + 1.7, P.ey + 1.75, 5.5 + P.browR * .2], .95, .8), 1.25);
    d = smax(d, -ell(x - ex, y - P.ey - .05, z - 8.75, 2.35, 1.5, 1.75), 1.35);
    d = smin(d, ell(x - ex, y - P.ey, z - P.ez + .55, 1.95, 1.5, 1.9), .8);                                                /* 눈꺼풀이 얹히는 불룩한 면 */
    /* 코 */
    const hm = P.hump * .42;
    let n = cone(x, y, z, [0, P.ey + .55, P.nz0 - .42], [0, P.ey - 1.55, mix(P.nz0, P.nZ, .48) - .32 + hm], .62, .68); n = smin(n, cone(x, y, z, [0, P.ey - 1.55, mix(P.nz0, P.nZ, .48) - .32 + hm], [0, tipY + .15, P.nZ - .92], .68, P.nT * .9), .5);
    n = smin(n, ell(x, y - tipY, z - P.nZ + .9, P.nT * 1.02, P.nT * .88, .95), .62);
    n = smin(n, ell(x - P.nW, y - nb - .5, z - P.nZ + 2.15, .76, .74, 1.15), .55);                                        /* 콧방울 */
    d = smin(d, n, 1.05);
    d = smax(d, -ell(x - P.nW * .62, y - nb + .22, z - P.nZ + 1.5, .36 + P.nW * .06, .42, .62), .22);                      /* 콧구멍 */
    d -= -.14 * gauss(x, .28) * ss(nb - .2, nb - .9, y) * ss(my + .5, my + 1.1, y) * (z > 5 ? 1 : 0);                       /* 인중 */
    { /* 팔자 주름 */ const t = sat((nb + .4 - y) / (nb + .4 - my + .6)), lx = mix(P.nW + .85, P.mW + .95, t), q = gauss(x - lx, .3) * ss(nb + .8, nb, y) * ss(my - 1.3, my + .1, y) * (z > 3 ? 1 : 0); d += q * .16 * P.nas; d -= gauss(x - lx - .75, .55) * ss(nb + .8, nb, y) * ss(my - 1.3, my + .1, y) * (z > 3 ? .1 : 0) * P.nas; }
    d += .1 * gauss(y - my + 1.55 + dr * .5, .34) * gauss(x, 1.5) * (z > 5 ? 1 : 0);                                         /* 아랫입술 밑 */
    if (P.fo) { d += gauss(x - .55, .14) * gauss(y - P.ey - 1.9, .7) * (z > 6 ? .1 : 0); }
    /* 목 */
    let k = cone(x, y, z, [0, -4.5, -2.6], [0, -17, -3.6], P.neckR * .94, P.neckR * 1.06); k = smin(k, cone(x, y, z, [5.4, -5, -2], [1.6, -16, 2.0], 1.25, 1.1), 2.0); if (!P.f) k = smin(k, ell(x, y + 11.6, z - 2.2, .85, 1.1, 1.0), 1.0);
    d = smin(d, k, 1.5);
    if (hole) { d = smax(d, -ell(x - ex - .04, y - P.ey, z - P.ez - 1.0, 1.62, .98, 1.9), .3); d = smax(d, -ell(x, y - my + P.open * .32, z - 8.1, P.mW * .9, .3 + P.open * .72, P.open ? 3.4 : 1.1), .2); }
    return d;
  };
  f.my = my; f.cy = cy; f.nb = nb; f.tipY = tipY; return f;
}
/* 좌우 비대칭: 코끝·입·턱이 아주 조금씩 다르다 */
const skew = (P, p) => { const z = ss(3, 8, p[2]); p[0] += z * (P.as[0] * gauss(p[1] - P.ey + P.nL - .5, 1.3) + P.as[1] * ss(-4, -9, p[1])); if (z) p[1] += z * P.as[2] * clamp(p[0] / 2.5, -1, 1) * gauss(p[1] + 6.4, 1.3); return p; };

export function buildHead(d, q) {
  /* q: {nu, nv, lid, eye, ear} */
  const P = faceParams(d), f = headSDF(P), open = (x, y, z) => f(x, y, z), cut = (x, y, z) => f(x, y, z, 1);
  const cast = (fn, el, phi, oy, oz, r0) => { const c = Math.cos(el), dx = Math.sin(phi) * c, dy = Math.sin(el), dz = Math.cos(phi) * c; let t = r0 || 16; for (let k = 0; k < 40; k++) { const v = fn(dx * t, oy + dy * t, oz + dz * t); if (v < .004) break; t -= v * .82; if (t < .5) break; } return [dx * t, oy + dy * t, oz + dz * t, t]; };
  /* 반지름 표: 머리카락·수염·투구·화장이 함께 쓴다 */
  const TU = 96, TV = 64, T = new Float32Array((TU + 1) * (TV + 1)), E0 = 90 * DEG, E1 = -62 * DEG; for (let b = 0; b <= TV; b++) for (let a = 0; a <= TU / 2; a++) { const r = cast(open, mix(E0, E1, b / TV), (a / TU * 2 - 1) * PI, 0, 0)[3]; T[b * (TU + 1) + a] = T[b * (TU + 1) + TU - a] = r; }
  const R = (phi, el) => { let u = ((phi / TAU + .5) % 1 + 1) % 1 * TU, v = clamp((el - E0) / (E1 - E0), 0, 1) * TV, a = Math.min(TU - 1, Math.floor(u)), b = Math.min(TV - 1, Math.floor(v)); u -= a; v -= b; const k = b * (TU + 1) + a; return mix(mix(T[k], T[k + 1], u), mix(T[k + TU + 1], T[k + TU + 2], u), v); };
  const pol = (phi, el, off) => { const r = R(phi, el) + (off || 0), c = Math.cos(el); return [Math.sin(phi) * c * r, Math.sin(el) * r, Math.cos(phi) * c * r]; };
  const front = (x, y, off) => { let z = 8; for (let k = 0; k < 6; k++) { const e = Math.atan2(y, Math.hypot(x, z)), ph = Math.atan2(x, z); z = Math.cos(e) * Math.cos(ph) * R(ph, e); } return [x, y, z + (off || 0)]; };
  const H = { P, sdf: open, R, pol, front, my: f.my, cy: f.cy, nb: f.nb, tipY: f.tipY, skew: p => skew(P, p.slice()) };
  if (!q) return H; /* 화장과 그림만 쓸 때 */
  /* 본체 */
  const parts = []; const body = grid(q.nu, q.nv, (u, v) => { const ph = PHI(u), [el, oy, oz] = seg(v, ph), p = cast(cut, el, ph, oy, oz), n = grad(cut, p[0], p[1], p[2], .05), a = q.ao ? occl(cut, p[0], p[1], p[2], n[0], n[1], n[2], 1.5) : 1; return { p: skew(P, [p[0], p[1], p[2]]), n, uv: [u, v], c: [Math.min(1, a * 1.04 + .03), a, a * .985] }; }, { flip: true });
  parts.push({ g: body, mat: [0, .56, 0, MODE.FACE], k: 'skin' });
  /* 눈 */
  const T_ = { almond: [1, .47, .43, .07, .16], round: [.98, .56, .50, .03, .2], mono: [1.02, .40, .38, .10, 0], deep: [.99, .46, .44, .03, .2], hooded: [1, .42, .44, .05, .05], downturned: [1, .48, .46, -.11, .14] }[d.eye], g = d.g, es = 1 + g.eyeS * .09 + P.f * .05;
  const hu = (T_[1] * (1 + P.f * .10) + P.sh * .1 - P.fo * .11 - P.we * .17) * es * (1 - .94 * P.bl), hl = (T_[2] - P.fo * .07 - P.sh * .06 + P.we * .02) * es * (1 - .30 * P.bl), hw = 1.36 * T_[0] * (1 + g.eyeS * .05), tl = T_[3] + g.eyeT * .07, crease = T_[4];
  H.eye = { hu, hl, hw, tl };
  const skinAt = (p, a) => ({ uv: uvOf(p), c: a });
  for (const s of [1, -1]) {
    const C = [s * P.ex, P.ey, P.ez], er = P.er, nA = q.lid, nB = q.lid > 20 ? 9 : 6;
    /* 눈꺼풀: 각도 th 한 바퀴. 안쪽 테는 눈알에 닿고 바깥 테는 얼굴 면과 정확히 만난다 */
    const edge = (th, o) => { const c = Math.cos(th), sn = Math.sin(th), lat = c, x = c * hw, up = sn > 0, h = up ? hu * 1.04 : hl, k = up ? Math.pow(Math.abs(sn), .88) : Math.pow(Math.abs(sn), 1.0), sh = up ? 1 - .12 * (lat - .15) * (lat - .15) + .1 * (-lat) * (d.eye === 'downturned' ? -1 : .2) : 1; return [x, (up ? 1 : -1) * h * k * sh + tl * lat * 1.15 - (lat < -.82 ? (-.82 - lat) * .35 : 0), 0]; };
    const lid = grid(nA, nB, (u, v, a, b) => {
      const th = u * TAU, E = edge(th), up = Math.sin(th) > 0, t = Math.max(0, (b - 2) / (nB - 2)), ox = Math.cos(th) * (hw + .62 + .15 * (Math.cos(th) > 0 ? 1 : 0)), oy = Math.sin(th) * (up ? 1.42 : 1.22) + tl * Math.cos(th);
      const th0 = .13, k = b === 0 ? 0 : t, x = mix(E[0], ox, Math.pow(k, .95)), y = mix(E[1], oy, k) + (b === 1 ? 0 : 0), rr = b === 0 ? er + .015 : er + th0 + (b === 1 ? -.03 : 0);
      const zz = Math.sqrt(Math.max(.30, rr * rr - x * x - y * y)), S = [C[0] + s * x, C[1] + y, C[2] + zz], F = H.front(C[0] + s * x, C[1] + y), w = b < 2 ? 0 : ss(.0, 1, (k - .12) / .88); let z = mix(S[2], F[2], w);
      if (b > 1 && b < nB) { z = Math.max(z, mix(S[2], F[2], Math.pow(w, 2.2)) - .2); if (up) { z += -crease * .55 * gauss(k - .34, .09) + (d.eye === 'hooded' || d.eye === 'mono' ? .12 : .05) * gauss(k - .55, .2) * (1 + d.old); } else z += (P.we * .1 + d.old * .1) * gauss(k - .5, .2) - (.05 + P.we * .05) * gauss(k - .82, .1); }
      const p = [S[0], S[1], z], e = b <= 1 ? 1 : 0, wet = b === 0 ? [.78, .48, .44] : null, ao = b === 0 ? (up ? .22 : .55) : up ? (b === 1 ? .42 : mix(.72 - crease * .5 * gauss(k - .34, .1), 1, sat(k * 1.3))) : (b === 1 ? .72 : mix(.86, 1, k)), lash = b === 1 && up ? .34 : 1;
      const r = skinAt(p, wet && !up ? wet : [ao * lash, ao * lash * .95, ao * lash * .93]); r.p = skew(P, p.slice()); if (b === nB) { r.n = grad(open, p[0], p[1], p[2], .05); } return r;
    }, { wrap: true, flip: s > 0 });
    parts.push({ g: lid, mat: [0, .5, 0, MODE.FACE], k: 'skin' });
    /* 눈알: 시선 축을 극으로 하는 동심원. 홍채·동공·흰자가 정점 색이라 가까이에서도 또렷하다 */
    const gz = V.norm([s * .015 + (P.we ? 0 : 0), P.we ? -.14 : -.015, 1]), fr = M.aim(C, gz, [0, 1, 0]), ir = rgb(d.iris), rs = rng(d.seed, 'iris' + s), fib = Array.from({ length: q.eye + 1 }, () => rs.f(.65, 1.35)); fib[q.eye] = fib[0];
    const RG = [[0, 'p'], [7.0, 'p'], [8.2, 'i0'], [13, 'i1'], [19, 'i2'], [23, 'i3'], [25.2, 'l'], [28, 's0'], [38, 's'], [55, 's'], [80, 's2'], [115, 's2']], ball = grid(q.eye, RG.length - 1, (u, v, a, b) => {
      const t = RG[b][0] * DEG, h = u * TAU, rr = er + .10 * gauss(RG[b][0], 15), loc = [Math.sin(t) * Math.cos(h) * rr, Math.cos(t) * rr, Math.sin(t) * Math.sin(h) * rr], p = M.pt(fr, loc), n = V.norm(V.sub(p, C)), k = fib[a], dy = p[1] - C[1], sh = mix(.34, 1, ss(hu + .1, hu - .5, dy)) * mix(.7, 1, ss(-hl - .2, -hl + .2, dy)) * mix(.62, 1, ss(hw + .05, hw - .55, Math.abs(p[0] - C[0])));
      const c = { p: [.004, .003, .003], i0: V.mul(ir, .55 * k), i1: V.mul(ir, 1.5 * k), i2: V.mul(ir, 1.15 * k), i3: V.mul(ir, .7), l: V.mul(ir, .16), s0: [.52, .47, .45], s: [.70, .655, .63], s2: [.62, .47, .43] }[RG[b][1]]; return { p: skew(P, p), n, uv: [0, 0], c: V.mul(c, sh) };
    }, { wrap: true, flip: true }); parts.push({ g: ball, mat: [0, .07, 0, MODE.GLOSS], k: 'eye' });
    /* 속눈썹 */
    if (q.lid > 20) { const LN = 22, ls = grid(LN, 1, (u, v) => { const th = mix(.12, PI - .1, u), E = edge(th), x = E[0], y = E[1] + .02, z = Math.sqrt(Math.max(.3, (er + .12) ** 2 - x * x - y * y)), len = (.16 + P.f * .16) * (Math.sin(u * PI) * .5 + .5) * v; return { p: skew(P, [C[0] + s * (x + Math.cos(th) * len * .5), C[1] + y + len * .45, C[2] + z + len * .8]), c: [.02, .015, .012], uv: [0, 0] }; }, {}); parts.push({ g: ls, mat: [0, .8, 0, MODE.GLOSS], k: 'lash', fade: 1 }); }
    /* 눈물 언덕 */
    if (q.lid > 20) { const cp = [C[0] - s * hw * .93, C[1] - tl * 1.05 - .02, C[2] + .62]; parts.push({ g: grid(8, 5, (u, v) => { const t = v * PI, h = u * TAU, n = [Math.sin(t) * Math.cos(h), Math.cos(t), Math.sin(t) * Math.sin(h)]; return { p: skew(P, [cp[0] + n[0] * .17, cp[1] + n[1] * .13, cp[2] + n[2] * .16]), n, c: [.55, .2, .17], uv: [0, 0] }; }, { wrap: true, flip: true }), mat: [0, .2, 0, MODE.GLOSS], k: 'eye' }); }
  }
  /* 입술: 입구멍 테 → 안쪽 → 붉은 테 → 피부 */
  { const op = P.open, mw = P.mW, cx = 0, cyM = H.my - op * .3, nA = q.lid > 20 ? 40 : 22, prof = [[-.05, -1.15, .0], [0, -.30, .25], [.20, .02, .6], [.50, .13, 1], [.80, .07, .9], [1, .01, .4], [1.5, 0, 0]], nB = prof.length - 1, lipc = (() => { const c = rgb(TONES[d.tone]), k = sat((d.tone - 2) / 4), f = P.f * .12; return [c[0] * mix(1.0, 1.06, k), c[1] * (mix(.74, .90, k) - f), c[2] * (mix(.78, .92, k) - f)]; })(), sk = rgb(TONES[d.tone]);
    const lips = grid(nA, nB, (u, v, a, b) => {
      const th = u * TAU, c = Math.cos(th), s = Math.sin(th), up = s >= 0, q0 = prof[b], as = Math.abs(s), cor = Math.pow(Math.abs(c), 5), h0 = (up ? op * .46 : op * .62) + .012, yi = (up ? 1 : -1) * h0 * Math.pow(as, .8) + P.corner * Math.pow(Math.abs(c), 2.2) - (up ? .10 * gauss(c, .2) : 0) * (op ? 0 : 1), H1 = (up ? P.lu : P.ll) * (op ? .86 : 1), bow = up ? 1 - .2 * gauss(c, .12) + .1 * gauss(Math.abs(c) - .28, .14) : 1, yo = H1 * Math.pow(as, up ? .72 : .66) * bow * (1 - cor * .5);
      const x = c * (mw + q0[0] * .22), y = yi + (up ? 1 : -1) * yo * clamp(q0[0], 0, 9) * (q0[0] > 1 ? 1 : 1) + (q0[0] > 1 ? (up ? 1 : -1) * (q0[0] - 1) * .35 * as : 0), X = cx + x, Y = cyM + op * .3 - op * .3 + y, F = H.front(X, Y), full = Math.pow(as, .5); let z = F[2] + q0[1] * (up ? .85 : 1.1) * (b < 2 ? 1 : full) + (b > 1 && b < nB ? .05 : 0) * full; if (b < 2) z -= .12 * (1 - full);
      const p = [X, Y, z], lip = q0[2], base = skinAt(p), col = b >= nB ? [1, 1, 1] : V.mul(V.lerp(sk, lipc, Math.min(1, lip * 1.15)), 1), ao = b === 0 ? .16 : b === 1 ? .42 : up ? .82 : 1; base.c = b >= nB ? [1, 1, 1] : [col[0] / sk[0] * ao, col[1] / sk[1] * ao, col[2] / sk[2] * ao]; base.p = skew(P, p.slice()); if (b === nB) base.n = grad(open, p[0], p[1], p[2], .05); return base;
    }, { wrap: true, flip: false }); parts.push({ g: lips, mat: [0, .43, 0, MODE.FACE], k: 'skin' });
    if (op || d.mouth) { /* 이와 혀, 입안. d.mouth 면 다문 입에도 넣어 둔다: 함성으로 섞을 때 격자가 같아야 한다 */
      const ar = (y0, y1, z0, col, s) => grid(20, 2, (u, v) => { const x = (u * 2 - 1) * mw * .74, Z = H.front(0, H.my)[2] - .85 - x * x * .24 - z0, e = Math.abs((u * 20) % 2 - 1) * .0, gap = .84 + .16 * Math.abs(Math.sin(u * 10 * PI)); return { p: [x, mix(y0, y1, v) + e, Z + .1 * Math.sin(v * PI)], c: V.mul(col, gap * (v > .9 ? .8 : 1) * mix(.55, 1, 1 - Math.abs(u * 2 - 1))), uv: [0, 0] }; }, { flip: s });
      parts.push({ g: ar(H.my + op * .52, H.my + op * .12, 0, [.72, .67, .56], true), mat: [0, .18, 0, MODE.GLOSS], k: 'teeth' }, { g: ar(H.my - op * .95, H.my - op * .68, .25, [.55, .5, .42], false), mat: [0, .2, 0, MODE.GLOSS], k: 'teeth' });
      parts.push({ g: grid(14, 8, (u, v) => { const t = v * PI, h = u * TAU, n = [Math.sin(t) * Math.cos(h), Math.cos(t), Math.sin(t) * Math.sin(h)]; return { p: [n[0] * mw * .5, H.my - op * .78 + n[1] * .5, 5.1 + n[2] * 2.1], n, c: [.36, .1, .09], uv: [0, 0] }; }, { wrap: true, flip: true }), mat: [0, .25, 0, MODE.GLOSS], k: 'teeth' });
      parts.push({ g: grid(16, 8, (u, v) => { const t = v * PI, h = u * TAU, n = [Math.sin(t) * Math.cos(h), Math.cos(t), Math.sin(t) * Math.sin(h)]; return { p: [n[0] * mw * .98, H.my - op * .25 + n[1] * op * 1.05, 5.6 + n[2] * 2.2], n: V.mul(n, -1), c: [.05, .012, .01], uv: [0, 0] }; }, { wrap: true }), mat: [0, .7, 0, MODE.GLOSS], k: 'teeth' }); }
  }
  /* 귀: 귓바퀴·맞둘레·귓구멍을 높낮이로 새긴 원판 */
  for (const s of [1, -1]) {
    const e = P.ear, sz = 3.15 * e, sil = h => { const c = Math.cos(h), sn = Math.sin(h); return [(sn > 0 ? .60 : .46 + .1 * gauss(sn + .25, .4)) * c * (c < 0 ? .92 : 1.05), sn * (sn > 0 ? 1 : 1.02)]; }, y0 = -1.0 * P.L, ph = 91 * DEG, el = Math.atan2(y0, 7.2), b0 = H.pol(s * ph, el), fx = V.norm([s * Math.cos(P.earOut) * .0 + s * Math.sin(P.earOut), 0, -Math.cos(P.earOut)]), nn = V.norm(V.cross([0, 1, 0], V.mul(fx, -s))), out = V.mul(nn, V.dot(nn, [s, 0, 0]) < 0 ? -1 : 1);
    const rel = (r, h) => { const sn = Math.sin(h), c = Math.cos(h), up = ss(-.5, .1, sn), hel = gauss(r - .9, .085) * .36 * ss(-.75, -.2, sn + (c > 0 ? .2 : 0)), anti = gauss(r - .60, .10) * .27 * (c > -.3 ? 1 : .3) * ss(-.9, -.35, sn), con = -.62 * ss(.50, .12, r), scap = -.12 * gauss(r - .75, .07) * up, lobe = .16 * ss(-.55, -.95, sn) * gauss(r - .7, .3), tr = gauss(r - .48, .14) * gauss(Math.abs(Math.atan2(Math.sin(h - PI), Math.cos(h - PI))), .32) * .5; return hel + anti + con + scap + lobe + tr; };
    const nu = q.ear, nb = q.ear > 16 ? 12 : 6, W = (r, h, k) => { const o = sil(h), x = o[0] * r * sz, y = o[1] * r * sz, c = V.add(b0, [s * .18, 0, -1.0]), cup = .28 * r * r; let p = V.add(c, V.add(V.mul(fx, x + .35 * y / sz * 1.0), [0, y, 0])); return V.mad(p, out, k + cup); };
    const fr_ = grid(nu, nb, (u, v) => { const h = u * TAU, r = v, k = rel(r, h), ao = clamp(.72 + k * 1.1, .3, 1.02); return { p: W(r, h, k * (1 - ss(.93, 1, r) * .55)), c: [ao * 1.1, ao * .93, ao * .9], uv: [.16, .45] }; }, { wrap: true, pole0: true, flip: s > 0 });
    const bk = grid(nu, 3, (u, v) => { const h = u * TAU, r = 1 - v * .55; return { p: W(r, h, (v ? -.32 - v * .25 : rel(1, h) * .45)), c: [.84, .76, .74], uv: [.16, .45] }; }, { wrap: true, flip: s > 0 }); for (const g_ of [fr_, bk]) parts.push({ g: g_, mat: [0, .52, 0, MODE.FACE], k: 'skin' });
  }
  H.parts = parts; return H;
}
