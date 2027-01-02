// 기마전: 길과 공방을 미리 셈해 둔다. 시각 하나로 모든 것이 정해지므로 어느 시각으로 옮겨도, 어느 시점으로 보아도 같은 사건이다.
// 작품은 대본(script) 하나만 적는다. 꼴은 engine/README.md 의 '기마전 대본'을 본다.
import { strideHz, foot, HOOF } from './horse.js';
import { V, D, cl, ss, mix, ax } from './util.js';
export const HZ = 60; const PI = Math.PI;
export const TIME = { thrust: [.50, .18, .55], cut: [.72, .24, .62], heavy: [1.05, .34, .85], pair: [.60, .22, .60], feint: [.55, .10, .45] };
export class Battle {
  constructor(script) {
    const sc = this.sc = script, R = this.R = script.riders, ids = this.ids = Object.keys(R), END = this.end = script.end, N = END * HZ + HZ + 1; this.gh = script.ground || (() => 0); this.tr = {};
    for (const id of ids) {
      const X = new Float32Array(N), Z = new Float32Array(N), H = new Float32Array(N), Vv = new Float32Array(N), P = new Float32Array(N), Tn = new Float32Array(N), raw = []; for (let i = 0; i < N; i++) raw.push(R[id].at(i / HZ));
      const W = 9, g = []; for (let j = -W; j <= W; j++) g.push(Math.exp(-(j * j) / 40)); const gs = g.reduce((a, b) => a + b); for (let i = 0; i < N; i++) { let x = 0, z = 0; for (let j = -W; j <= W; j++) { const q = raw[cl(i + j, 0, N - 1)]; x += q[0] * g[j + W]; z += q[1] * g[j + W]; } X[i] = x / gs; Z[i] = z / gs; }
      let h = R[id].h0 || 0, ph = .13 * ids.indexOf(id), v0 = 0; for (let i = 0; i < N; i++) { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), dx = (X[b] - X[a]) * HZ / (b - a), dz = (Z[b] - Z[a]) * HZ / (b - a), v = Math.hypot(dx, dz), want = v > .18 ? Math.atan2(dx, dz) : h; let e = want - h; e -= Math.round(e / (2 * PI)) * 2 * PI; const r = cl(e * 9, -4.2, 4.2); h += r / HZ * (i ? 1 : 0); if (i === 0 && v > 1) h = want; H[i] = h; Vv[i] = v0 = i ? mix(v0, v, .2) : v; ph += strideHz(Vv[i]) / HZ; P[i] = ph; Tn[i] = r; }
      this.tr[id] = { X, Z, H, V: Vv, P, T: Tn };
    }
    this.steps = this.footfalls(); this.ev = (script.clash || []).map(([t, a, d, k, f], i) => this.plan({ t, a, d, k, f: f || (R[a].reach + .30) / (R[a].reach + R[d].reach + .60), y: k === 'feint' ? 2.42 : 2.18 + .22 * Math.sin(i * 2.4) })); this.byId = Object.fromEntries(ids.map(id => [id, this.ev.filter(e => e.a === id || e.d === id)]));
  }
  at(id, t, o = {}) { const r = this.tr[id], f = cl(t, 0, this.end + .98) * HZ, i = Math.floor(f), k = f - i, l = n => r[n][i] + (r[n][i + 1] - r[n][i]) * k; o.x = l('X'); o.z = l('Z'); o.h = l('H'); o.v = l('V'); o.ph = l('P'); o.turn = l('T'); o.y = this.gh(o.x, o.z); return o; }
  // 그 시각에 누구를 보고 있는가
  lookOf(id, t) { let r = null; for (const [a, b] of this.R[id].look || []) if (t >= a) r = b; return r; }
  center(t) { return this.sc.center(t, this); }
  // 발굽이 땅에 닿는 순간을 모두 적는다: 시각, 자리, 속력, 방향, 앞발인가
  footfalls() { const o = []; for (const id of this.ids) { const r = this.tr[id]; for (let n = 0; n < 4; n++) { let p = 0; for (let i = 0; i < r.X.length; i++) { const f = foot(r.V[i], r.P[i], n); if (i && r.V[i] > .4 && p > .6 && f.q < .4) { const c = Math.cos(r.H[i]), s = Math.sin(r.H[i]), fast = ss(4, 9, r.V[i]), x = HOOF[n][0] * (1 - .18 * fast), z = HOOF[n][1] + f.reach + (n % 2 ? .05 : -.02) * fast; o.push({ t: i / HZ, x: r.X[i] + x * c + z * s, z: r.Z[i] - x * s + z * c, v: r.V[i], h: r.H[i], f: n % 2, id }); } p = f.q; } } } return o.sort((a, b) => a.t - b.t); }
  // 맞은 쪽 말이 밀리는 정도(기수의 말 좌표)
  shove(id, t) { const o = { x: 0, z: 0, roll: 0, pitch: 0 }; for (const e of this.byId[id]) { const u = t - e.t; if (u < 0 || u > 1.3) continue; const k = (e.k === 'heavy' ? 1.35 : .9) * (e.d === id ? 1 : -.42), a = (1 - Math.exp(-u * 16)) * Math.exp(-u * 4.2) * k, l = e.d === id ? e.dd : e.da; o.x += l.x * .10 * a; o.z += l.z * .07 * a; o.roll -= l.x * .075 * a; o.pitch -= l.z * .050 * a; } return o; }
  // 세계의 점을 기수의 몸 좌표로
  local(S, p, id) { const dx = p.x - S.x, dz = p.z - S.z, c = Math.cos(S.h), s = Math.sin(S.h), k = this.R[id].height / 1.86; return V((dx * c - dz * s) / k, (p.y - S.y - (1.545 - k)) / k, (dx * s + dz * c + .03) / k); }
  // 접점을 세계 좌표로 정하고 두 기수의 몸 좌표로 옮긴다
  plan(e) { const A = this.at(e.a, e.t), B = this.at(e.d, e.t), fx = Math.sin(A.h) + Math.sin(B.h) * .2, fz = Math.cos(A.h) + Math.cos(B.h) * .2, l = Math.hypot(fx, fz) || 1, duel = Math.cos(A.h - B.h) < -.7, off = e.k === 'feint' || !duel ? 0 : .42, cc = this.sc.center(e.t, this), p0 = [mix(A.x, B.x, e.f), mix(A.z, B.z, e.f)], cx = cc[0] - p0[0], cz = cc[1] - p0[1], cl_ = Math.hypot(cx, cz) || 1, inn = duel || e.k === 'feint' ? 0 : .26, p = V(mix(A.x, B.x, e.f) + fx / l * off, (A.y + B.y) / 2 + e.y, mix(A.z, B.z, e.f) + fz / l * off).add(V(cx / cl_ * inn, 0, cz / cl_ * inn)); const la = this.local(A, p, e.a), bz = Math.atan2(la.x + .1, la.z - .26), cut = e.k === 'cut' || e.k === 'heavy', lx = cut ? Math.cos(bz) : Math.sin(bz), lz = cut ? -Math.sin(bz) : Math.cos(bz), w = V(lx * Math.cos(A.h) + lz * Math.sin(A.h), 0, -lx * Math.sin(A.h) + lz * Math.cos(A.h)), lc = S => ({ x: w.x * Math.cos(S.h) - w.z * Math.sin(S.h), z: w.x * Math.sin(S.h) + w.z * Math.cos(S.h) }); return { ...e, p, T: (this.sc.time && this.sc.time[e.k]) || TIME[e.k], la, ld: this.local(B, p, e.d), dd: lc(B), da: lc(A), w }; }
  // 한 기수의 상체와 무기. 돌려주는 값은 Hero 의 pose 와 같은 꼴에 weapon = {p 손 자리, b 방위, e 높이, c 접점, g 접점에 맞추는 정도}
  // hb = 말의 몸짓 {pitch, lean, bob}
  fight(id, t, hb = {}) {
    const B = this, K = B.R[id], pair = !!K.pair, S = B.at(id, t), br = K.breath, q = Math.sin(t * br[0] * 1.9) * br[1], fast = ss(5, 11, S.v), r = K.ready, r2 = K.ready2 || [0, 0, 0, 0, 0], M = { b: r[0], e: r[1], hp: [r[2], r[3], r[4]], b2: r2[0], e2: r2[1], h2: [r2[2], r2[3], r2[4]], cy: 0, cp: q * -.9 + fast * 9, cr: 0, sp: fast * 7 }; if (K.mood) K.mood(t, M); M.e += Math.sin(t * 1.3) * 2;
    let { b, e, hp, b2, e2, h2, cy, cp, cr, sp } = M, hip = [0, 0, 0], jolt = 0, cw = 0, cv = null, nod = 0;
    for (const E of B.byId[id]) {
      const [w0, f0, r0] = E.T, u = t - E.t; if (u < -w0 || u > r0 + .35) continue; const me = E.a === id, L = me ? E.la : E.ld, HOLD = .05, uf = Math.max(0, u - HOLD), pw = E.k === 'heavy' ? 1.35 : E.k === 'thrust' ? .8 : 1, rb = u > HOLD ? (1 - Math.exp(-uf * 20)) * Math.exp(-uf * 4.4) * pw : 0, rec = u > 0 ? Math.exp(-u * 9) * Math.sin(u * 42) * pw : 0, late = u > .05 ? Math.exp(-(u - .05) * 7) * Math.sin((u - .05) * 26) * pw : 0; jolt += rec; nod += late; const gc = ss(-.10, 0, u) * (1 - ss(HOLD, HOLD + .07, u)); if (gc > 0 && E.k !== 'feint') { cw = gc; cv = E.p; } if (E.k === 'feint' && me) { cw = ss(-.20, .0, u) * (1 - ss(.05, .30, u)); cv = E.p; }
      if (me) {
        const side = pair, hc = side ? [.30, 1.20, .34] : [-.20 + .20 * Math.sin(Math.atan2(L.x, L.z)), E.k === 'heavy' ? 1.34 : 1.24, .26], [bc, ec] = aim(L, hc), th = E.k === 'thrust' || E.k === 'feint'; let k0 = E.k === 'heavy' ? ss(-w0, -.52, u) : ss(-w0, -.24, u), k1 = E.k === 'heavy' ? ss(-.30, 0, u) ** 1.4 : ss(-.24, 0, u), k2 = ss(0, f0, u), k3 = ss(f0, r0 + .3, u); if (u >= 0) k0 = k1 = 1;     // 무거운 베기는 들어 올린 채 잠깐 멈춘다
        const wb = th ? bc - 5 : bc - (E.k === 'heavy' ? 82 : 68), we = th ? ec + 7 : Math.min(72, ec + (E.k === 'heavy' ? 64 : 48)), fb = th ? bc - 7 * rb : bc - 30 * rb, fe = th ? ec + 9 * rb : ec + 17 * rb, an = ss(-w0, -w0 * .55, u) * (1 - ss(-w0 * .55, -.16, u)); let B1 = u > 0 ? fb : mix(wb, bc, k1) - (th ? 0 : 9 * an), E1 = (u > 0 ? fe : mix(we, ec, k1) + (th ? 0 : 6 * an)) + rec * 2.2; const a = ax(bc, ec), pl = th ? (u > 0 ? .16 - .15 * rb - .10 * k2 : mix(-.30 - .07 * an, .16, k1)) : -.05 * rb, Hh = [hc[0] + a.x * pl, hc[1] + a.y * pl + (E.k === 'heavy' ? .10 * k0 * (1 - k1) : 0), hc[2] + a.z * pl];
        const g = k0 * (1 - k3); if (E.k === 'feint') { const back = ss(.04, .22, u); B1 += -14 * back; E1 += 30 * back; }
        if (side) { b2 = mix(b2, B1, g); e2 = mix(e2, E1, g); h2 = h2.map((v, i) => mix(v, Hh[i], g)); b = mix(b, B1 - 40, g); e = mix(e, 44, g); } else { b = mix(b, B1, g); e = mix(e, E1, g); hp = hp.map((v, i) => mix(v, Hh[i], g)); }
        cy += cl(bc * .5, -20, 52) * g + (th ? 10 : -26 * (1 - k1) + 12 * k2) * g; cp += (th ? 12 * k1 - 6 * (1 - k1) : 9 * k1) * g; sp += 5 * k1 * g; cy -= (th ? 9 : 15) * an; cp -= 7 * an + 5 * rb; sp -= 4 * an; hip = [0, (-.022 * an + .035 * k1 * (1 - ss(0, .3, u))) * g, (-.030 * an + .040 * k1 - .035 * rb) * g];
      } else if (E.k === 'feint') { const g = ss(-.28, .02, u) * (1 - ss(.35, .9, u)); cr -= 26 * g; cp -= 14 * g; cy -= 18 * g; b = mix(b, 24, g); e = mix(e, 70, g); b2 = mix(b2, 10, g); e2 = mix(e2, 74, g); }
      else { const g = ss(-.42, -.06, u) * (1 - ss(.22, .62, u)), hc = pair ? [.32, 1.12, .34] : [-.16 + .18 * Math.sin(Math.atan2(L.x, L.z)), 1.02, .28], [bc, ec] = aim(L, hc); if (pair) { b2 = mix(b2, bc, g); e2 = mix(e2, ec + 3 * rec, g); h2 = h2.map((v, i) => mix(v, hc[i], g)); } else { b = mix(b, bc, g); e = mix(e, ec - rec * 6, g); hp = hp.map((v, i) => mix(v, hc[i], g)); } const br = ss(-.34, -.05, u) * (1 - ss(0, .10, u)); b += E.dd.x * 15 * rb * g; e -= (E.k === 'heavy' ? 15 : 5) * rb * g; hp = [hp[0] + E.dd.x * .07 * rb * g, hp[1] - (E.k === 'heavy' ? .09 : .03) * rb * g, hp[2] - .07 * rb * g]; cy += (cl(bc * .5, -20, 52) + E.dd.x * 13 * rb) * g; cr += E.dd.x * 9 * rb * g; cp += (7 * br + E.dd.z * 11 * rb) * g; sp += 4 * br * g; hip = [E.dd.x * .035 * rb, -.020 * br - .030 * rb * (E.k === 'heavy' ? 1.4 : .6), E.dd.z * .035 * rb]; }
    }
    cy = cl(cy, -40, 62); { const p = (hb.pitch || 0) * 57.3, l = (hb.lean || 0) * 57.3; sp -= p * .9; cp -= p * .25; cr -= l * .8; hip[1] -= (hb.bob || 0) * .42; }     // 말이 기울고 들썩이는 만큼 기수는 허리로 받아 낸다
    const o = { hip, hips: [-fast * 3, 0, 0], spine: [sp * .5, cy * .35, cr * .4], chest: [cp + sp * .4 + jolt * 2.5, cy * .65, cr * .6], neck: [-cp * .30, -cy * .25, 0], head: [-cp * .42 + nod * 7, -cy * .30 + nod * 2, -cr * .4], gaze: [0, 0], weapon: { p: hp, b, e, c: pair ? null : cv, g: cw }, S };
    if (pair) o.weapon2 = { p: h2, b: b2, e: e2, c: cv, g: cw }; if (K.after) K.after(t, o); return o;
  }
}
const aim = (l, hp) => { const x = l.x - hp[0], y = l.y - hp[1], z = l.z - hp[2]; return [Math.atan2(x, z) / D, Math.atan2(y, Math.hypot(x, z)) / D]; };
