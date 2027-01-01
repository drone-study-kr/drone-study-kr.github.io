/* 말 위의 행동 7종. 인물 생성기(characters-aaa)의 상태 이름 일곱을 그대로 쓰고, 자세만 안장 위의 것으로 새로 짠다
   sprint 돌격 · patrol 살피기 · crawl 말 목에 엎드리기 · cover 가리기 · retreat 고삐 당기며 돌아보기 · command 지휘 손짓 · carry 기(창) 세워 들기
   좌표는 인물 기준(발밑 원점). 등자와 고삐 자리는 말 몸통 뼈에서 받아 오므로 몸이 들썩여도 발이 등자에서 떨어지지 않는다 */
import { V, M, clamp, sat, mix, ss, rng, TAU } from '../../assets/characters-aaa/src/math.js';
import { P, spine, frame, hold, putHand, onChest, chestFrame, solve } from '../../assets/characters-aaa/src/pose.js';
import { SEAT, STIRRUP, J } from './horse-rig.js';
export const RIDE_STATES = ['sprint', 'patrol', 'crawl', 'cover', 'retreat', 'command', 'carry'];
/* 상태마다 말의 빠르기(무리 속도에 곱한다) */
export const PACE = { sprint: 1.07, patrol: .97, crawl: 1.12, cover: .98, retreat: .84, command: 1.0, carry: 1.0 };
const sin = Math.sin, cos = Math.cos, HIPY = .832;
/* 인물의 발밑 원점이 말 몸통 뼈 좌표(선 자세)의 어디인가 */
export const mount = s => [0, SEAT[1] - HIPY * s, SEAT[2]];
const toRider = (p, s) => { const o = mount(s); return [(p[0] - o[0]) / s, (p[1] - o[1]) / s, (p[2] - o[2]) / s]; };
function base(A, c, x, o) {
  const m = c.d.motion, s = c.d.height, L = o.lean + .05 * m.lean; A.fill(0); x.lean = o.lean; const rise = (o.rise === undefined ? .055 : o.rise) * .7;
  A[0] = .012 * sin(x.ph * TAU) * m.side; A[1] = rise - x.bob * .55 / s; A[2] = -.03 - L * .10; A[3] = L * .42 - x.pit * .9; A[4] = (o.yaw || 0) * .25; A[6] = L * .30; A[7] = (o.yaw || 0) * .30; A[9] = L * .28; A[10] = (o.yaw || 0) * .35; A[12] = -L * .30; A[15] = -L * .55 + (o.nod || 0) + .03 * sin(x.ph * TAU + 1); A[13] = (o.look || 0) * .4; A[16] = (o.look || 0) * .75; A[8] = (o.roll || 0);
  const st = toRider(STIRRUP, s); for (const [i, k] of [[P.FL, 1], [P.FR, -1]]) { A[i] = k * (st[0] + .002); A[i + 1] = st[1] + .088; A[i + 2] = st[2] - .085; A[i + 3] = -.10; A[i + 4] = k * .16; A[i + 5] = k * .50; A[i + 6] = .10; A[i + 7] = 1; } return spine(c.S, A);
}
/* 고삐 쥔 왼손: 갈기 바로 위, 말 몸통 기준 */
export const REIN = [.050, 1.50, .27];
const reins = (A, c, x, pull) => { const p = toRider([REIN[0], REIN[1] + .02 * sin(x.ph * TAU + .8), REIN[2] - .06 + .22 * sat(x.lean) - (pull || 0) * .10 + .025 * sin(x.ph * TAU)], c.d.height); putHand(A, P.HL, frame(p, [-.25, -.32, .92], [-.80, -.55, -.30]), [.85, -.75, -.35]); };
const left = (A, c, K, x, pull) => { const g = c.grips; if (g.left) return; if (g.sh) { const f = chestFrame(c.S, K, frame([.27, 1.16, .23], [-1, .05, .25], [.30, .10, 1])); putHand(A, P.HL, M.mul(f, M.inv(g.sh)), [.7, -.5, -.7]); } else reins(A, c, x, pull); };
/* 오른손이 하는 일(활을 든 사람) */
const draw = (A, c, K, x, k) => { const h = onChest(c.S, K), a = frame(h([-.115, 1.03, -.02]), [.1, -.96, -.25], [.9, .1, -.2]), b = frame(h([.10, 1.37, .40]), [.92, .10, .25], [-.15, -.2, -1]), t = k; putHand(A, P.HR, frame(V.lerp(a.p, b.p, t), V.lerp(a.y, b.y, t), V.lerp(a.z, b.z, t)), [-.9, -.15, -.45]); };
function weapon(A, c, K, x, mode) {
  const g = c.grips, p = g.prop, S = c.S, m = c.d.motion, j = m.a - .5, k = m.b - .5, w = sin(x.ph * TAU + m.a * 6), cy = x.cyc; A[P.TWO] = 0; const Hx = (f, pole) => hold(A, g, chestFrame(S, K, f), pole || [-.75, -.55, -.5]); if (!p) { reins(A, c, x); return; }
  if (p.type === 'pole') { /* 창 */
    if (mode === 'sprint') Hx(frame([-.285 - .02 * j, 1.16 + .05 * k + .008 * w, .17 + .05 * j], [.06 + .10 * j, .40 + .16 * k, .92], [1, 0, 0]), [-.8, -.25, -.9]); else if (mode === 'crawl') Hx(frame([-.34, 1.06, .20], [-.02, .62, .78], [1, 0, 0]), [-.9, -.2, -.7]); else if (mode === 'cover') Hx(frame([-.30, 1.14, .18], [.20, .75, .62], [1, 0, 0])); else if (mode === 'command') Hx(frame([-.36, 1.46 + .05 * sin(cy * TAU * 2), .16], [.16 * sin(cy * TAU * 2), 1, .22], [1, 0, 0]), [-.9, -.4, -.3]); else if (mode === 'carry') Hx(frame([-.335, 1.13, .22 + .01 * w], [-.03 + .03 * j, 1, .07 + .12 * x.lean + .02 * w], [1, 0, 0]), [-.85, -.6, -.3]); else Hx(frame([-.33, 1.10, .22], [.02 + .2 * j, .93 + .1 * k, .32 + .02 * w], [1, 0, 0]));
  } else if (p.type === 'blade') { /* 환도 */
    if (mode === 'sprint') { if (m.a < .36) Hx(frame([-.25, 1.50, .42 + .02 * w], [.04, .52 + .04 * w, .86], [0, .86, -.5]), [-.9, -.3, -.2]); else { const u = sin(cy * TAU * (m.b < .5 ? 1 : 2)); Hx(frame([-.30, 1.66 + .05 * u, .10 + .08 * u], [-.10 - .22 * u, .88, .18 + .50 * u], [.1, .35, -.92]), [-.95, .05, -.2]); } } else if (mode === 'crawl') Hx(frame([-.36, 1.02, .14], [-.16, .30, -.92], [0, .95, .3]), [-.9, .2, -.6]); else if (mode === 'cover') Hx(frame([-.20, 1.42, .34], [.72, .62, .10], [-.1, .2, -.97]), [-.95, -.2, -.1]); else if (mode === 'command') { const a = cy * TAU * 2; Hx(frame([-.27 + .05 * cos(a), 1.72, .14 + .05 * sin(a)], [-.10 + .30 * cos(a), 1, .16 + .30 * sin(a)], [0, .2, -.97]), [-.95, .1, -.1]); } else if (mode === 'retreat') Hx(frame([-.33, 1.04, .20], [-.20, .55, .80], [0, .8, -.55])); else Hx(frame([-.285, 1.13, .24 + .01 * w], [-.10 + .1 * j, .84, -.52 + .2 * k], [.1, -.5, -.85]));
  } else if (p.type === 'bow') { /* 활은 왼손 */
    const up = mode === 'sprint' || mode === 'retreat'; if (up) hold(A, g, chestFrame(S, K, frame([.27, 1.36 + .03 * j, .47], [.20 + .25 * k, .95, .30], [-.55, .1, -.83])), [.9, -.45, -.1]); else hold(A, g, chestFrame(S, K, mode === 'command' ? frame([.30, 1.62 + .04 * sin(cy * TAU * 2), .24], [.3 * sin(cy * TAU * 2), .97, .2], [-1, .2, -.1]) : mode === 'crawl' ? frame([.33, 1.05, .22], [.05, .55, .83], [-1, 0, 0]) : frame([.25, 1.16, .30], [.18, .93, .32], [-1, 0, -.15])), [.9, -.6, -.3]);
    if (up) { const q = (cy + m.a) % 1; draw(A, c, K, x, ss(.18, .36, q) * (1 - ss(.86, 1, q))); } else { const r = toRider([-.03, REIN[1], REIN[2] - .06 + .22 * sat(x.lean) + .01 * w], c.d.height); putHand(A, P.HR, frame(r, [.25, -.32, .92], [.80, -.55, -.30]), [-.85, -.75, -.35]); } }
}
export const RIDE = {
  sprint(A, c, x) { const bow = c.grips.left, K = base(A, c, x, { lean: bow ? .34 : .56, rise: .085, look: bow ? .10 : 0, yaw: bow ? -.28 : .06 * c.d.turn }); weapon(A, c, K, x, 'sprint'); left(A, c, K, x); },
  patrol(A, c, x) { const l = .85 * sin(x.cyc * TAU) * c.d.motion.side, K = base(A, c, x, { lean: .20, rise: .035, look: l, yaw: l * .25, nod: -.03 }); weapon(A, c, K, x, 'patrol'); left(A, c, K, x); },
  crawl(A, c, x) { const K = base(A, c, x, { lean: 1.02, rise: .075, look: .12 * c.d.motion.side, nod: -.05 }); weapon(A, c, K, x, 'crawl'); left(A, c, K, x); },
  cover(A, c, x) { const s = c.d.motion.side, K = base(A, c, x, { lean: .46, rise: .0, roll: .12 * s, look: .25 * s, nod: .24, yaw: c.grips.sh ? -.35 : .10 }); weapon(A, c, K, x, 'cover'); if (c.grips.sh) putHand(A, P.HL, M.mul(chestFrame(c.S, K, frame([.15, 1.33, .36], [-1, .05, .05], [.05, .22, 1])), M.inv(c.grips.sh)), [.8, -.5, -.3]); else left(A, c, K, x); },
  retreat(A, c, x) { const s = c.d.motion.side, l = s * ss(.10, .30, x.cyc) * (1 - ss(.70, .90, x.cyc)), K = base(A, c, x, { lean: -.14, rise: .0, look: 1.15 * l, yaw: .75 * l }); weapon(A, c, K, x, 'retreat'); left(A, c, K, x, 1); },
  command(A, c, x) { const l = .55 * sin(x.cyc * TAU + 1) * c.d.motion.side, K = base(A, c, x, { lean: .16, rise: .07, look: l, yaw: l * .35, nod: -.04 }); weapon(A, c, K, x, 'command'); left(A, c, K, x); },
  carry(A, c, x) { const l = .35 * sin(x.cyc * TAU) * c.d.motion.side, K = base(A, c, x, { lean: .24, rise: .045, look: l }); weapon(A, c, K, x, 'carry'); left(A, c, K, x); }
};
/* 행동 고르기: 담력·계급·든 것·위험도(앞줄일수록 높다)로 정하고, 머무는 시간도 사람마다 다르다 */
export class Rider {
  constructor(c, o) { o = o || {}; const m = c.d.motion; this.c = c; this.d = c.d; this.r = rng(c.d.seed, '기승'); this.state = o.state || null; this.lock = o.lock || null; this.cyc = m.phase; this.rate = this.r.f(.42, .72); this.A = new Float32Array(P.N); this.F = new Float32Array(P.N); this.T = new Float32Array(P.N); this.prev = null; this.blend = 1; this.blendT = .6; this.danger = .5; this.left = this.r.f(.4, 5); this.x = { ph: 0, cyc: 0, bob: 0, pit: 0, lean: .2, t: 0 }; if (!this.state) this.state = this.lock || this.choose(); }
  choose() { const m = this.d.motion, k = m.courage, D = this.danger, r = this.r, g = this.c.grips, pole = g.prop && g.prop.type === 'pole', lead = this.d.leader ? 1 : this.d.sub ? .55 : .05, sc = { sprint: 1.5 * (.45 + k) * (.5 + D), patrol: .62 * (1.25 - D), crawl: 1.0 * D * (1.35 - k) + .20, cover: 1.15 * D * (1.35 - k) * (g.sh ? 1.4 : 1) + .12, retreat: .62 * (1.25 - k), command: lead * 1.3 + .46, carry: pole ? .85 : 0 }; if (this.state) sc[this.state] *= .3; let b = 'sprint', v = -1; for (const s in sc) { const q = sc[s] * r.f(.35, 1.65); if (q > v) { v = q; b = s; } } return b; }
  go(s) { if (s === this.state) return; this.F.set(this.A); this.prev = this.state; this.state = s; this.blend = 0; this.blendT = this.r.f(.45, .95); this.left = this.r.f(2.2, 6.5) * (s === 'sprint' ? 1.3 : 1); }
  tick(dt) { this.cyc += dt * this.rate; this.cyc -= Math.floor(this.cyc); if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / this.blendT); if (this.lock) { if (this.state !== this.lock) this.go(this.lock); } else if ((this.left -= dt) <= 0) this.go(this.choose()); }
  /* 말 몸통의 들썩임 bob(m)과 앞뒤 기울기 pit(rad)를 받아 자세를 낸다 */
  pose(ph, bob, pit, out, info) { const x = this.x; x.ph = ph; x.cyc = this.cyc; x.bob = bob; x.pit = pit; RIDE[this.state](this.T, this.c, x); const A = this.A; if (this.blend < 1) { const e = ss(0, 1, this.blend); for (let k = 0; k < P.N; k++) A[k] = this.F[k] + (this.T[k] - this.F[k]) * e; } else A.set(this.T); return solve(this.c.S, this.c.grips, A, out, info); }
}
