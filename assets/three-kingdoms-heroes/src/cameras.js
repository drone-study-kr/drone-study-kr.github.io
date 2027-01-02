// 시점 12종. 영상 시점은 스물한 개의 컷, 렌즈 4종(24·35·50·85mm)은 ../../usan-world/cavalry/camera.js 의 프리셋, 나머지는 같은 사건을 다른 자리에서 본다.
import { T } from './index.js';
import { makeRig } from '../../usan-world/cavalry/camera.js';
import { gh, ss, cl, mix, lookOf, END } from './battle.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const VIEWS = ['cinematic', 'lens24', 'lens35', 'lens50', 'lens85', 'lvbu', 'guanyu', 'zhangfei', 'liubei', 'soldier', 'tactical', 'free'];
export const REVIEW = ['gate'];     // 검토용 시점. 주소(?v=gate)와 시험 코드로만 열리고 단추에는 나오지 않는다. 같은 자리를 영상의 11.1초 컷이 쓴다
export const SCENES = [0, 4, 8, 13, 18, 26, 33, 42, 48, 55, 60];
// 렌즈 프리셋의 장면표: 그 시각에 누구를 어디서 따라갈지만 적는다
const TRACK = [{ t: 0, id: 'lvbu', mode: 'run', side: 1, ahead: 2.6 }, { t: 7.4, id: 'lvbu', mode: 'pan' }, { t: 13, id: 'zhangfei', mode: 'run', side: -1, ahead: 2.4 }, { t: 17.2, id: 'zhangfei', mode: 'pan' }, { t: 22, id: 'lvbu', mode: 'pan' }, { t: 28.2, id: 'guanyu', mode: 'run', side: 1, ahead: 2.4 }, { t: 32.6, id: 'lvbu', mode: 'pan' }, { t: 37.5, id: 'guanyu', mode: 'pan' }, { t: 41.8, id: 'liubei', mode: 'run', side: 1, ahead: 2.2 }, { t: 46.2, id: 'liubei', mode: 'pan' }, { t: 51, id: 'lvbu', mode: 'pan' }, { t: 56.5, id: 'lvbu', mode: 'run', side: -1, ahead: 1.8 }];
const CLOSE = [{ t: 0, id: 'lvbu', of: 'horse', mode: 'run', side: 1, ahead: 3.4, h: 1.7 }, { t: 4, id: 'lvbu', of: 'rider', mode: 'run', side: 1, ahead: 3.6 }, { t: 8, id: 'lvbu', of: 'rider', mode: 'pan' }, { t: 12.6, id: 'zhangfei', of: 'rider', mode: 'run', side: -1, ahead: 3.6 }, { t: 15.4, id: 'zhangfei', of: 'horse', mode: 'run', side: -1, ahead: 3.6, h: 1.7 }, { t: 17.4, id: 'lvbu', of: 'rider', mode: 'pan' }, { t: 19.8, id: 'zhangfei', of: 'rider', mode: 'pan' }, { t: 22.4, id: 'lvbu', of: 'horse', mode: 'pan' }, { t: 26, id: 'guanyu', of: 'rider', mode: 'run', side: -1, ahead: 4 }, { t: 29.6, id: 'guanyu', of: 'horse', mode: 'run', side: 1, ahead: 3.6, h: 1.7 }, { t: 32.6, id: 'lvbu', of: 'rider', mode: 'pan' }, { t: 35.2, id: 'guanyu', of: 'rider', mode: 'pan' }, { t: 38.2, id: 'zhangfei', of: 'rider', mode: 'pan' }, { t: 41.8, id: 'liubei', of: 'rider', mode: 'run', side: 1, ahead: 3.6 }, { t: 44.4, id: 'liubei', of: 'horse', mode: 'run', side: 1, ahead: 3.6, h: 1.7 }, { t: 46.6, id: 'liubei', of: 'rider', mode: 'pan' }, { t: 49, id: 'lvbu', of: 'rider', mode: 'pan' }, { t: 51.6, id: 'guanyu', of: 'rider', mode: 'pan' }, { t: 54.2, id: 'liubei', of: 'rider', mode: 'pan' }, { t: 56.4, id: 'lvbu', of: 'rider', mode: 'run', side: -1, ahead: 3.6 }];
export function makeCameras(B, R, sun) {     // R[id] = {h: Hero, pos, F, L, head()}
  const at = (id, t) => { const s = B.at(id, t), F = V(Math.sin(s.h), 0, Math.cos(s.h)), L = V(Math.cos(s.h), 0, -Math.sin(s.h)); return { s, p: V(s.x, s.y, s.z), F, L }; }, off = (o, f, l, y) => o.p.clone().addScaledVector(o.F, f).addScaledVector(o.L, l).setY(o.p.y + y), ctr = t => { const c = B.center(t); return V(c[0], gh(c[0], c[1]), c[1]); }, orb = (c, a, r, y) => V(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r), head = id => R[id].head(), sh = (t, k) => V(Math.sin(t * 2.1) * .6 + Math.sin(t * 3.7) * .25, Math.sin(t * 1.7 + 1) * .5 + Math.sin(t * 3.1) * .2, 0).multiplyScalar(k * .4);
  const rig = makeRig({ riders: R, events: B.ev.filter(e => e.k !== 'feint'), ground: gh, sun, center: ctr, duration: END, track: TRACK, close: CLOSE });      // 손에 든 느낌은 1cm 안의 느린 흐름만. 빠른 떨림은 쓰지 않는다
  // 성문 근접: 문짝(6.2 × 7.7m) 앞 16m(k = 0) → 13m(k = 1). shade 는 그림자를 계산할 자리와 반폭(성벽과 문이 그늘을 드리운다)
  const gateShot = k => { const x = mix(4.4, 3.2, k), z = mix(-105.5, -108.6, k); return { p: V(x, gh(x, z) + 1.7, z), l: V(.35, mix(4.7, 4.3, k), -121.3), f: 44, shade: { F: V(0, 1, -113), half: 17 } }; };
  const CUTS = [
    [0, t => { const o = at('lvbu', t); return { p: off(o, mix(2.3, .7, ss(0, 4, t)), 2.25, .36).add(sh(t, .025)), l: off(o, .35, 0, .62), f: 36 }; }],
    [4, t => { const o = at('lvbu', t), k = ss(4.2, 7.2, t), w = R.lvbu.tip(), h = head('lvbu'); return { p: off(o, mix(4.4, 2.15, k), mix(-1.9, -.62, k), mix(1.5, 2.42, k)).add(sh(t, .012)), l: w.lerp(h, ss(4.8, 6.9, t)), f: mix(38, 26, k) }; }],
    [8, t => { const o = at('lvbu', t), k = ss(8, 9.9, t); return { p: off(o, mix(-2.6, -8.5, k), mix(-.8, -1.6, k), mix(2.9, 5.2, k)), l: off(o, 26, 0, mix(2.2, .4, k)), f: 44 }; }],
    [9.7, t => { const k = ss(9.3, 11.7, t); return { p: V(mix(-21, -15, k), mix(8.5, 11, k), mix(49, 45, k)), l: V(2, 2.5, mix(-32, -40, k)), f: 42 }; }],
    [11.1, t => gateShot(mix(.30, .72, (t - 11.1) / 1.9))],      // 관 전경에서 성문으로 들어간다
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
    get(v, t, dt, aspect) {
      if (v.startsWith('lens')) return { ...rig.get(v.slice(4), t, aspect), lens: true };
      if (v === 'cinematic') { const c = CUTS[this.cut(t)][1](t), g = gh(c.p.x, c.p.z) + .28; if (c.p.y < g) c.p.y = g; return { ...c, near: .12 }; }
      if (v === 'tactical') { const c = ctr(t), s = sm.t || (sm.t = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 1.5) : 1); return { p: s.clone().add(V(0, 15.5, 12.5)), l: s.clone().add(V(0, 0, 1)), f: 42, near: .5 }; }
      if (v === 'gate') return { ...gateShot(ss(0, 8, t)), near: .12 };      // 8초 동안 다가간다
      if (v === 'soldier') { const c = ctr(t), s = sm.s || (sm.s = c.clone()); s.lerp(c, dt ? Math.min(1, dt * 2.5) : 1); return { p: V(8.5 + Math.sin(t * .7) * .03, gh(8.5, 20) + 1.63 + Math.sin(t * 1.6) * .012, 20), l: s.clone().add(V(0, 1.7, 0)), f: 52, near: .1 }; }
      if (R[v]) { const o = at(v, t), h = head(v), id = lookOf(v, t), tg = id && R[id] ? head(id) : off(o, 20, 0, 2.2), d = tg.sub(h).normalize(), ang = cl(d.dot(o.L) < 0 ? -Math.acos(cl(d.dot(o.F), -1, 1)) : Math.acos(cl(d.dot(o.F), -1, 1)), -1.15, 1.45), w = o.F.clone().multiplyScalar(Math.cos(ang)).addScaledVector(o.L, Math.sin(ang)).setY(cl(d.y, -.25, .25) - .06), s = sm[v] || (sm[v] = w.clone()); s.lerp(w, dt ? Math.min(1, dt * 4.5) : 1).normalize(); return { p: h.clone().addScaledVector(o.F, .10).addScaledVector(s, .17).add(V(0, .05, 0)), l: h.clone().add(V(0, .05, 0)).addScaledVector(s, 10), f: 72, near: .16, hide: v }; }
      return null;
    }, center: ctr };
}
