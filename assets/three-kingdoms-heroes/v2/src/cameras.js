// 시점 8종. 영상 시점은 아홉 구간의 컷으로 이루어지고, 나머지는 같은 시각의 같은 사건을 다른 자리에서 본다.
import { T } from './index.js';
import { gh, ss, cl, mix, lookOf } from './battle.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const VIEWS = ['cinematic', 'lvbu', 'guanyu', 'zhangfei', 'soldier', 'tactical', 'free'];
export function makeCameras(B, R) {     // R[id] = {h: Hero, pos, F, L, head()}
  const at = (id, t) => { const s = B.at(id, t), F = V(Math.sin(s.h), 0, Math.cos(s.h)), L = V(Math.cos(s.h), 0, -Math.sin(s.h)); return { s, p: V(s.x, s.y, s.z), F, L }; }, off = (o, f, l, y) => o.p.clone().addScaledVector(o.F, f).addScaledVector(o.L, l).setY(o.p.y + y), ctr = t => { const c = B.center(t); return V(c[0], gh(c[0], c[1]), c[1]); }, orb = (c, a, r, y) => V(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r), head = id => R[id].head(), sh = (t, k) => V(Math.sin(t * 11.3) * .5 + Math.sin(t * 23.1) * .3, Math.sin(t * 13.7 + 1) * .5 + Math.sin(t * 27.3) * .3, 0).multiplyScalar(k);
  // 얼굴 컷: 그 사람이 보고 있는 쪽에서, 무기가 가리지 않는 각도로 비켜 잡는다
  const face = (id, t, d, a, y, f, dy = -.07) => { const h = head(id), o = at(id, t), fl = lookOf(id, t), g = (fl && R[fl] ? at(fl, t).p : off(o, 9, 0, 0)).clone().sub(o.p).setY(0).normalize(), c = Math.cos(a), s = Math.sin(a), w = V(g.x * c + g.z * s, 0, -g.x * s + g.z * c), m = sm['f' + id] || (sm['f' + id] = w.clone()); m.lerp(w, .12).normalize(); return { p: h.clone().addScaledVector(m, d).add(V(0, y, 0)).add(sh(t, .008)), l: h.clone().add(V(0, dy, 0)), f }; };
  // 두 사람이 맞붙는 컷: 셋째 말이 가리지 않는 바깥쪽에서 싸움의 선을 옆으로 본다
  const duel = (i, j, t, d, y, f, k = 0) => { const a = at(i, t).p, b = at(j, t).p, m = a.clone().lerp(b, .5), c = ctr(t), n = V(b.z - a.z, 0, a.x - b.x).normalize(), l = b.clone().sub(a).setY(0).normalize(); if (n.dot(m.clone().sub(c)) < 0) n.negate(); const w = sm['d' + i] || (sm['d' + i] = n.clone()); w.lerp(n, .15).normalize(); return { p: m.clone().addScaledVector(w, d).addScaledVector(l, k).setY(m.y + y), l: m.clone().setY(m.y + 1.95), f }; };
  // 시험 장면 15초의 컷. 시각은 원본 60초의 시각을 그대로 쓴다
  const sm = {}; const CUTS = [
    [0, t => { const o = at('guanyu', t), k = ss(30.2, 31.7, t); return { p: off(o, mix(3.4, 2.5, k), mix(2.6, 2.2, k), .34).add(sh(t, .020)), l: off(o, mix(.2, .5, k), 0, mix(.75, 1.15, k)), f: 46 }; }],
    [31.8, t => face('guanyu', t, 1.55, .62 - (t - 31.8) * .10, .02, 27)],
    [33.0, t => { const o = duel('guanyu', 'lvbu', t, mix(5.6, 4.7, ss(33, 34, t)), 1.5, 44, -.6); o.p.add(sh(t, t > 34.1 && t < 34.4 ? .05 : .01)); return o; }],
    [35.15, t => face('lvbu', t, 1.60, -.42 + (t - 35.15) * .12, -.06, 27)],
    [36.55, t => duel('lvbu', 'guanyu', t, 4.3, .75, 48, .5)],
    [38.25, t => { const o = at('guanyu', t), c = ctr(t); return { p: off(o, -2.1, -1.7, 2.75), l: at('lvbu', t).p.lerp(c, .25).add(V(0, 1.95, 0)), f: 42 }; }],
    [39.45, t => face('zhangfei', t, 1.55, .46 - (t - 39.45) * .12, -.02, 29)],
    [40.75, t => { const c = ctr(t), k = ss(40.75, 42.6, t); return { p: orb(c, .9 + (t - 40.75) * .22, mix(3.6, 6.2, k), mix(9.5, 3.6, k)), l: c.add(V(0, mix(.9, 1.7, k), 0)), f: 44 }; }],
    [42.6, t => { const a = at('guanyu', t).p, b = at('lvbu', t).p, m = a.clone().lerp(b, .5), c = ctr(t), n = V(b.z - a.z, 0, a.x - b.x).normalize(); if (n.dot(m.clone().sub(c)) < 0) n.negate(); return { p: m.clone().addScaledVector(n, 4.6).setY(m.y + 1.7), l: m.setY(m.y + 1.95), f: 44 }; }],
    [43.9, t => { const c = ctr(t), k = ss(43.9, 45.2, t); return { p: V(c.x - 5.5 + k * .6, c.y + mix(1.3, 2.2, k), c.z + 9.6 + k * 1.2), l: c.add(V(.4, mix(2.0, 3.3, k), -8)), f: 44 }; }]];
  return {
    cut: t => { let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1][0]) i++; return i; }, CUTS,
    get(v, t, dt) {
      if (v === 'cinematic') { const c = CUTS[this.cut(t)][1](t), g = gh(c.p.x, c.p.z) + .28; if (c.p.y < g) c.p.y = g; return { ...c, near: .12 }; }
      if (v === 'tactical') { const c = ctr(t), s = sm.t || (sm.t = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 1.5) : 1); return { p: s.clone().add(V(0, 15.5, 12.5)), l: s.clone().add(V(0, 0, 1)), f: 42, near: .5 }; }
      if (v === 'soldier') { const c = ctr(t), s = sm.s || (sm.s = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 2.5) : 1); return { p: V(8.5 + Math.sin(t * .7) * .03, gh(8.5, 20) + 1.63 + Math.sin(t * 1.6) * .012, 20), l: s.clone().add(V(0, 1.7, 0)), f: 52, near: .1 }; }
      if (R[v]) { const o = at(v, t), h = head(v), id = lookOf(v, t), tg = id && R[id] ? head(id) : off(o, 20, 0, 2.2), d = tg.sub(h).normalize(), ang = cl(d.dot(o.L) < 0 ? -Math.acos(cl(d.dot(o.F), -1, 1)) : Math.acos(cl(d.dot(o.F), -1, 1)), -1.15, 1.45), w = o.F.clone().multiplyScalar(Math.cos(ang)).addScaledVector(o.L, Math.sin(ang)).setY(cl(d.y, -.25, .25) - .06), s = sm[v] || (sm[v] = w.clone()); s.lerp(w, dt ? Math.min(1, dt * 4.5) : 1).normalize(); return { p: h.clone().addScaledVector(o.F, .10).addScaledVector(s, .17).add(V(0, .05, 0)), l: h.clone().add(V(0, .05, 0)).addScaledVector(s, 10), f: 72, near: .16, hide: v }; }
      return null;
    }, center: ctr };
}
