// 시점 8종. 영상 시점은 아홉 구간의 컷으로 이루어지고, 나머지는 같은 시각의 같은 사건을 다른 자리에서 본다.
import { T } from './index.js';
import { gh, ss, cl, mix, lookOf } from './battle.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const VIEWS = ['cinematic', 'lvbu', 'guanyu', 'zhangfei', 'liubei', 'soldier', 'tactical', 'free'];
export const SCENES = [0, 4, 8, 13, 18, 26, 33, 42, 48, 55, 60];
export function makeCameras(B, R) {     // R[id] = {h: Hero, pos, F, L, head()}
  const at = (id, t) => { const s = B.at(id, t), F = V(Math.sin(s.h), 0, Math.cos(s.h)), L = V(Math.cos(s.h), 0, -Math.sin(s.h)); return { s, p: V(s.x, s.y, s.z), F, L }; }, off = (o, f, l, y) => o.p.clone().addScaledVector(o.F, f).addScaledVector(o.L, l).setY(o.p.y + y), ctr = t => { const c = B.center(t); return V(c[0], gh(c[0], c[1]), c[1]); }, orb = (c, a, r, y) => V(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r), head = id => R[id].head(), sh = (t, k) => V(Math.sin(t * 11.3) * .5 + Math.sin(t * 23.1) * .3, Math.sin(t * 13.7 + 1) * .5 + Math.sin(t * 27.3) * .3, 0).multiplyScalar(k);
  const CUTS = [
    [0, t => { const o = at('lvbu', t); return { p: off(o, mix(2.3, .7, ss(0, 4, t)), 2.25, .36).add(sh(t, .025)), l: off(o, .35, 0, .62), f: 36 }; }],
    [4, t => { const o = at('lvbu', t), k = ss(4.2, 7.2, t), w = R.lvbu.tip(), h = head('lvbu'); return { p: off(o, mix(4.4, 2.15, k), mix(-1.9, -.62, k), mix(1.5, 2.42, k)).add(sh(t, .012)), l: w.lerp(h, ss(4.8, 6.9, t)), f: mix(38, 26, k) }; }],
    [8, t => { const o = at('lvbu', t), k = ss(8, 10.6, t); return { p: off(o, mix(-2.6, -8.5, k), mix(-.8, -1.6, k), mix(2.9, 5.2, k)), l: off(o, 26, 0, mix(2.2, .4, k)), f: 44 }; }],
    [10.6, t => { const k = ss(10.6, 13, t); return { p: V(mix(-21, -15, k), mix(8.5, 11, k), mix(49, 45, k)), l: V(2, 2.5, mix(-32, -40, k)), f: 42 }; }],
    [13, t => { const o = at('zhangfei', t), k = ss(13.6, 17, t); return { p: off(o, mix(-5.6, -4.3, k), mix(-1.7, -1.3, k), mix(2.6, 2.9, k)).add(sh(t, .035)), l: off(o, 9, mix(0, .4, k), 1.75), f: mix(44, 50, k) }; }],
    [15.9, t => { const o = at('zhangfei', t); return { p: off(o, 4.4, -2.5, 1.35).add(sh(t, .03)), l: off(o, .55, 0, 1.95), f: 38 }; }],
    [17.3, t => ({ p: orb(ctr(t), 1.9 + (t - 17.3) * .16, 6.4, 1.9), l: ctr(t).add(V(0, 1.9, 0)), f: 40 })],
    [21.4, t => { const c = ctr(t); return { p: orb(c, 3.3 - (t - 21.4) * .22, 4.9, 1.05), l: c.add(V(0, 2.05, 0)), f: 46 }; }],
    [24.1, t => { const o = at('lvbu', t), q = at('zhangfei', t); return { p: off(o, -2.2, -1.7, 2.85), l: q.p.add(V(0, 2.0, 0)).lerp(head('lvbu'), .25), f: 46 }; }],
    [26, t => { const o = at('guanyu', t), h = head('guanyu'), k = ss(26, 27.6, t); return { p: off(o, mix(1.95, 2.3, k), mix(-.38, -.70, k), mix(2.42, 2.30, k)), l: h.clone().lerp(R.guanyu.tip(), ss(27.1, 28.4, t) * .9), f: mix(20, 32, ss(27.1, 28.4, t)) }; }],
    [28.7, t => { const o = at('guanyu', t), k = ss(28.7, 32.8, t); return { p: off(o, mix(4.0, 2.4, k), mix(-3.6, -3.1, k), mix(1.0, 1.6, k)).add(sh(t, .025)), l: off(o, .8, 0, 1.75), f: 42 }; }],
    [32.4, t => { const c = ctr(t); return { p: orb(c, -.6 + (t - 32.4) * .13, 7.6, 3.3), l: c.add(V(0, 1.5, 0)), f: 42 }; }],
    [36.4, t => { const c = ctr(t); return { p: orb(c, 2.0 - (t - 36.4) * .25, 5.7, 1.0), l: c.add(V(0, 2.0, 0)), f: 50 }; }],
    [39.5, t => { const o = at('guanyu', t), c = ctr(t); return { p: off(o, -2.3, -1.9, 3.0), l: at('lvbu', t).p.lerp(c, .3).add(V(0, 1.9, 0)), f: 44 }; }],
    [42, t => { const o = at('liubei', t), k = ss(42, 45, t); return { p: off(o, mix(3.6, 2.6, k), mix(3.4, 2.7, k), mix(1.1, 1.7, k)).add(sh(t, .022)), l: off(o, .7, 0, 1.85), f: 40 }; }],
    [45, t => { const o = at('liubei', t), c = ctr(t); return { p: off(o, -4.4, 1.5, 3.0), l: c.lerp(o.p, .25).add(V(0, 1.7, 0)), f: 46 }; }],
    [48, t => { const c = ctr(t), k = ss(48, 54.6, t); return { p: orb(c, .4 + (t - 48) * .24, mix(3.2, 6.8, ss(48.6, 54, t)), mix(15, 2.5, k)), l: c.add(V(0, mix(.5, 1.9, k), 0)), f: mix(40, 44, k) }; }],
    [55, t => { const a = at('lvbu', t).p, b = at('liubei', t).p, m = a.clone().lerp(b, .5), c = ctr(t), n = V(b.z - a.z, 0, a.x - b.x).normalize(); if (n.dot(m.clone().sub(c)) < 0) n.negate(); return { p: m.clone().addScaledVector(n, mix(5.4, 4.6, ss(55, 56, t))).setY(m.y + 2.25), l: m.setY(m.y + 1.95), f: 46 }; }],
    [56.7, t => { const o = at('lvbu', t); return { p: off(o, mix(-4.2, -6.5, ss(56.7, 58.2, t)), .9, mix(2.3, 2.8, ss(56.7, 58.2, t))).add(sh(t, .03)), l: off(o, 9, 0, 2), f: 46 }; }],
    [58.2, t => ({ p: V(-9.6, 1.25 + gh(-9.6, 17) + (t - 58.2) * .12, 17.4), l: V(mix(1.0, -.6, ss(58.2, 60, t)), 3.0, -34), f: 42 })]];
  const sm = {}; return {
    cut: t => { let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1][0]) i++; return i; }, CUTS,
    get(v, t, dt) {
      if (v === 'cinematic') { const c = CUTS[this.cut(t)][1](t), g = gh(c.p.x, c.p.z) + .28; if (c.p.y < g) c.p.y = g; return { ...c, near: .12 }; }
      if (v === 'tactical') { const c = ctr(t), s = sm.t || (sm.t = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 1.5) : 1); return { p: s.clone().add(V(0, 15.5, 12.5)), l: s.clone().add(V(0, 0, 1)), f: 42, near: .5 }; }
      if (v === 'soldier') { const c = ctr(t), s = sm.s || (sm.s = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 2.5) : 1); return { p: V(8.5 + Math.sin(t * .7) * .03, gh(8.5, 20) + 1.63 + Math.sin(t * 1.6) * .012, 20), l: s.clone().add(V(0, 1.7, 0)), f: 52, near: .1 }; }
      if (R[v]) { const o = at(v, t), h = head(v), id = lookOf(v, t), tg = id && R[id] ? head(id) : off(o, 20, 0, 2.2), d = tg.sub(h).normalize(), ang = cl(d.dot(o.L) < 0 ? -Math.acos(cl(d.dot(o.F), -1, 1)) : Math.acos(cl(d.dot(o.F), -1, 1)), -1.15, 1.45), w = o.F.clone().multiplyScalar(Math.cos(ang)).addScaledVector(o.L, Math.sin(ang)).setY(cl(d.y, -.25, .25) - .06), s = sm[v] || (sm[v] = w.clone()); s.lerp(w, dt ? Math.min(1, dt * 4.5) : 1).normalize(); return { p: h.clone().addScaledVector(o.F, .10).addScaledVector(s, .17).add(V(0, .05, 0)), l: h.clone().add(V(0, .05, 0)).addScaledVector(s, 10), f: 72, near: .16, hide: v }; }
      return null;
    }, center: ctr };
}
