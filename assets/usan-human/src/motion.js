/* 움직임의 원본. 사람 걸음의 관절 각 · 골반 움직임 · 디딤 비율을 수로 적어 두고, 규격 뼈대의 자세로 바꾼다. tools/bake_motions.mjs 가 이것을 클립으로 굽는다
   위상 0 = 왼발이 닿는 순간, 0.5 = 오른발이 닿는 순간. 모든 클립은 제자리 동작이고, 나아가는 거리(stride)는 따로 적는다 → 이중 이동이 생기지 않는다 */
const TAU = Math.PI * 2, { sin, cos } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k; export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* 걸음새. stride 한 바퀴(두 걸음) m, duty 디딤 비율, mid 몸이 발 위를 지나는 때(디딤의 몇 할), list 골반 기울기, twist 골반 비틂, bob 위아래, sway 좌우, lean 앞 기울기, arm 팔 흔들기(rad), elbow 팔꿈치, strike 뒤꿈치로 닿는 각, push 밀어 차는 각, clear 발 드는 높이, heel 뒤로 차올리는 높이 */
export const GAITS = {
  walk: { v: 1.30, stride: 1.28, duty: .60, mid: .40, list: .070, twist: .090, bob: .018, bobAt: .05, sway: .024, lean: .045, arm: .36, elbow: .30, strike: .32, push: .74, clear: .030, heel: .09, width: .80, sink: .040 },
  march: { v: 1.25, stride: 1.30, duty: .60, mid: .40, list: .050, twist: .075, bob: .020, bobAt: .05, sway: .018, lean: .030, arm: .42, elbow: .18, strike: .30, push: .70, clear: .050, heel: .11, width: .80, sink: .040 },
  wade: { v: .95, stride: 1.02, duty: .64, mid: .43, list: .100, twist: .120, bob: .028, bobAt: .05, sway: .045, lean: .16, arm: .50, elbow: .80, strike: .08, push: .52, clear: .16, heel: .12, width: 1.15, sink: .044 },
  jog: { v: 2.6, stride: 1.86, duty: .39, mid: .34, list: .085, twist: .115, bob: .034, bobAt: .20, sway: .014, lean: .120, arm: .55, elbow: 1.35, strike: .08, push: .92, clear: .050, heel: .24, width: .55, sink: .078 },
  run: { v: 4.0, stride: 2.62, duty: .30, mid: .41, list: .095, twist: .140, bob: .040, bobAt: .16, sway: .010, lean: .180, arm: .74, elbow: 1.50, strike: .05, push: 1.08, clear: .060, heel: .36, width: .42, sink: .098 }
};
const KEYS = Object.keys(GAITS.walk), SEQ = ['walk', 'jog', 'run'];
/* 빠르기에 맞는 걸음새를 섞는다. style 이 있으면 걷는 구간을 그것으로 바꾼다 */
export function gaitAt(v, style = 'walk') { const S = [style, 'jog', 'run'].map(k => GAITS[k]); let a = S[0], b = S[0], k = 0; if (v > S[0].v) { if (v < S[1].v) { a = S[0]; b = S[1]; k = ss(0, 1, (v - S[0].v) / (S[1].v - S[0].v)); } else { a = S[1]; b = S[2]; k = cl((v - S[1].v) / (S[2].v - S[1].v)); } } const o = {}; for (const q of KEYS) o[q] = mix(a[q], b[q], k); o.stride *= v < S[0].v ? mix(.55, 1, Math.pow(cl(v / S[0].v), .7)) : v > S[2].v ? 1 + .05 * (v - S[2].v) : 1; o.run = ss(1.9, 2.7, v); return o; }
/* 물속: 깊을수록 무릎을 높이 들고 보폭이 준다. k 0~1 */
export const wadeIn = (g, k) => { if (!(k > .01)) return g; const w = GAITS.wade, o = Object.assign({}, g); for (const q of ['duty', 'mid', 'list', 'bob', 'sway', 'arm', 'strike', 'clear', 'width', 'sink']) o[q] = mix(g[q], w[q], k); o.stride = g.stride * (1 - .16 * k); o.lean = g.lean + .07 * k; return o; };
/* 기울인 발은 앞꿈치(+) · 뒤꿈치(-) 한 점을 축으로 돈다. 그 점은 땅에서 움직이지 않는다 */
export const BALL = .112, HEEL = -.045, ANKLE = .088, piv = a => a > 0 ? BALL : HEEL, footY = a => ANKLE * cos(a) + piv(a) * sin(a), footZ = a => piv(a) * (1 - cos(a)) + ANKLE * sin(a);
/* 디딤 중의 발 각. q 0 닿음 ~ 1 뗌 */
export const stance = (q, g) => -g.strike * (1 - ss(0, .17, q)) + g.push * ss(mix(.58, .42, g.run || 0), 1, q);
/* 내딛는 발. u 0 뗌 ~ 1 닿음 → {e 앞으로 간 몫, lift 더 드는 높이, pitch} */
export function swing(u, g) { const r = g.run || 0, e0 = cl((u - .02 * r) / (1 - .02 * r)), e = mix(e0 * e0 * (3 - 2 * e0), e0 * e0 * e0 * (e0 * (e0 * 6 - 15) + 10), .35), k = u / .42; return { e, lift: g.heel * Math.exp(-(((u - .34) / .19) ** 2)) * ss(0, .16, u) * ss(1, .72, u) + g.clear * sin(Math.PI * u), pitch: mix(g.push + (.25 + .45 * r) * sin(Math.PI * cl(u * 1.7)), -g.strike, ss(.18, .92, u)) }; }
/* 몸통과 팔(발은 아래에서 따로). ph 0~1 → 오일러(YXZ, rad)와 골반 자리 */
export function trunk(ph, g) {
  const a = TAU * ph, c1 = cos(a), m = cos(TAU * (ph - g.duty / 2)), r = g.run || 0, tw = -g.twist * (c1 + .18 * cos(3 * a)), ls = g.list * (m - .12 * cos(3 * a)) * .9;
  const hips = { x: g.sway * m, y: -g.sink - g.bob * cos(2 * TAU * (ph - g.bobAt)), z: .008 * cos(2 * TAU * (ph - .2)), r: [g.lean * .40 + .018 * cos(2 * a), tw, ls] };
  /* 허리는 골반의 비틂과 기울기를 되돌리고, 가슴은 팔과 함께 반대로 돈다. 머리는 앞을 본다 */
  const sp = [g.lean * .30 - .012 * cos(2 * a), -tw * .55, -ls * .62], ch = [g.lean * .24, -tw * 1.05 - .02 * c1, -ls * .42], sum = [hips.r[0] + sp[0] + ch[0], hips.r[1] + sp[1] + ch[1], hips.r[2] + sp[2] + ch[2]], lag = .012 * cos(2 * TAU * (ph - g.bobAt) - 1.1) * (1 + r);
  return { hips, spine: sp, chest: ch, neck: [-sum[0] * .38 + lag, -sum[1] * .45, -sum[2] * .5], head: [-sum[0] * .50 - lag * 1.4, -sum[1] * .5, -sum[2] * .5], arm: s => { const q = s > 0 ? -c1 : c1, f = g.arm * (q * .92 + .08 * cos(2 * a)) - (r ? .18 * r : 0); return { swing: f, elbow: g.elbow + (.16 + .34 * r) * Math.max(-.6, q), out: mix(.09, .17, r), in: .10 + .32 * r }; } };
}
/* 제자리에서 걷는 발: 몸 기준 (z 앞뒤, y 발목 높이, pitch). v 로 땅이 뒤로 흐른다 */
export function tread(ph, g) { ph -= Math.floor(ph); const st = g.stride, d = g.duty; if (ph < d) { const q = ph / d, p = stance(q, g); return { z: st * (d * g.mid - ph) + footZ(p), y: footY(p), pitch: p, down: 1 }; } const u = (ph - d) / (1 - d), s = swing(u, g), z0 = -st * d * (1 - g.mid) + footZ(g.push), z1 = st * d * g.mid + footZ(-g.strike); return { z: mix(z0, z1, s.e), y: mix(footY(g.push), footY(-g.strike), ss(0, 1, u)) + s.lift, pitch: s.pitch, down: 0 }; }
/* 서 있기: 숨 쉬고, 무게를 한쪽 다리에서 다른 쪽으로 옮긴다. t 초(8초에 한 바퀴) */
export function idle(t) { const u = t / 8, w = sin(TAU * u) + .28 * sin(TAU * 2 * u + 1), b = sin(TAU * 2 * u * 1), br = sin(TAU * t / 4); return { hips: { x: .026 * w, y: -.006 - .007 * Math.abs(w), z: .004 * b, r: [.012, .03 * sin(TAU * u + .6), -.042 * w] }, spine: [.014 + .006 * br, -.012 * w, .026 * w], chest: [.012 - .012 * br, -.02 * sin(TAU * u + .6), .022 * w], neck: [.02, 0, 0], head: [-.03 + .004 * br, .05 * sin(TAU * u + 2), -.008 * w], arm: s => ({ swing: .04 + .012 * w * s, elbow: .20, out: .10, in: .08 }) }; }
