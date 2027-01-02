// 시점: 영상(작품이 적은 컷), 각 기수의 눈, 땅에 선 사람, 위에서, 자유. 모두 같은 시각의 같은 사건을 본다
import * as T from 'three';
import { V, cl, ss, mix } from './util.js';
// B 전투, R[id] = { h: Hero, hs: Horse, head(), tip() }, cuts(도구) -> [[시작 시각, t => ({ p 자리, l 바라보는 점, f 화각 })], ...], eye = 땅에 선 사람의 [x, z]
export function makeCameras(B, R, { cuts = () => [], eye = [8.5, 20], high = [15.5, 12.5] } = {}) {
  const gh = B.gh, sm = {}, at = (id, t) => { const s = B.at(id, t); return { s, p: V(s.x, s.y, s.z), F: V(Math.sin(s.h), 0, Math.cos(s.h)), L: V(Math.cos(s.h), 0, -Math.sin(s.h)) }; };
  const k = {
    V, cl, ss, mix, gh, at, R, head: id => R[id].head(), tip: id => R[id].tip(),
    // 기수를 기준으로 앞 f, 왼쪽 l, 높이 y
    off: (o, f, l, y) => o.p.clone().addScaledVector(o.F, f).addScaledVector(o.L, l).setY(o.p.y + y),
    ctr: t => { const c = B.center(t); return V(c[0], gh(c[0], c[1]), c[1]); },
    orb: (c, a, r, y) => V(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r),
    // 손에 든 카메라의 흔들림
    sh: (t, a) => V(Math.sin(t * 11.3) * .5 + Math.sin(t * 23.1) * .3, Math.sin(t * 13.7 + 1) * .5 + Math.sin(t * 27.3) * .3, 0).multiplyScalar(a),
    // 얼굴 컷: 그 사람이 보고 있는 쪽에서, 무기가 가리지 않는 각도로 비켜 잡는다
    face: (id, t, d, a, y, f, dy = -.07) => { const h = k.head(id), o = at(id, t), fl = B.lookOf(id, t), g = (fl && R[fl] ? at(fl, t).p : k.off(o, 9, 0, 0)).clone().sub(o.p).setY(0).normalize(), c = Math.cos(a), s = Math.sin(a), w = V(g.x * c + g.z * s, 0, -g.x * s + g.z * c), m = sm['f' + id] || (sm['f' + id] = w.clone()); m.lerp(w, .12).normalize(); return { p: h.clone().addScaledVector(m, d).add(V(0, y, 0)).add(k.sh(t, .008)), l: h.clone().add(V(0, dy, 0)), f }; },
    // 맞붙는 두 사람: 다른 말이 가리지 않는 바깥쪽에서 싸움의 선을 옆으로 본다
    duel: (i, j, t, d, y, f, e = 0) => { const a = at(i, t).p, b = at(j, t).p, m = a.clone().lerp(b, .5), c = k.ctr(t), n = V(b.z - a.z, 0, a.x - b.x).normalize(), l = b.clone().sub(a).setY(0).normalize(); if (n.dot(m.clone().sub(c)) < 0) n.negate(); const w = sm['d' + i] || (sm['d' + i] = n.clone()); w.lerp(n, .15).normalize(); return { p: m.clone().addScaledVector(w, d).addScaledVector(l, e).setY(m.y + y), l: m.clone().setY(m.y + 1.95), f }; },
  }, CUTS = cuts(k);
  const api = {
    CUTS, center: k.ctr, reset() { for (const n in sm) delete sm[n]; }, cut: t => { let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1][0]) i++; return i; },
    get(v, t, dt) {
      if (v === 'cinematic') { const i = api.cut(t); if (i !== sm.i) { api.reset(); sm.i = i; } const c = CUTS[i][1](t), g = gh(c.p.x, c.p.z) + .28; if (c.p.y < g) c.p.y = g; return { ...c, near: .12 }; }
      if (v === 'tactical') { const c = k.ctr(t), s = sm.t || (sm.t = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 1.5) : 1); return { p: s.clone().add(V(0, high[0], high[1])), l: s.clone().add(V(0, 0, 1)), f: 42, near: .5 }; }
      if (v === 'soldier') { const c = k.ctr(t), s = sm.s || (sm.s = c.clone()), [x, z] = eye; s.lerp(c, dt ? Math.min(1, dt * 2.5) : 1); return { p: V(x + Math.sin(t * .7) * .03, gh(x, z) + 1.63 + Math.sin(t * 1.6) * .012, z), l: s.clone().add(V(0, 1.7, 0)), f: 52, near: .1 }; }
      if (R[v]) { const o = at(v, t), h = k.head(v), id = B.lookOf(v, t), tg = id && R[id] ? k.head(id) : k.off(o, 20, 0, 2.2), d = tg.sub(h).normalize(), ang = cl(d.dot(o.L) < 0 ? -Math.acos(cl(d.dot(o.F), -1, 1)) : Math.acos(cl(d.dot(o.F), -1, 1)), -1.15, 1.45), w = o.F.clone().multiplyScalar(Math.cos(ang)).addScaledVector(o.L, Math.sin(ang)).setY(cl(d.y, -.25, .25) - .06), s = sm[v] || (sm[v] = w.clone()); s.lerp(w, dt ? Math.min(1, dt * 4.5) : 1).normalize(); return { p: h.clone().addScaledVector(o.F, .10).addScaledVector(s, .17).add(V(0, .05, 0)), l: h.clone().add(V(0, .05, 0)).addScaledVector(s, 10), f: 72, near: .16, hide: v }; }
      return null;
    } };
  return api;
}
