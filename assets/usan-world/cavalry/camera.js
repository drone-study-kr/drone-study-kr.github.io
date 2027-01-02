// 시네마틱 카메라 4프리셋: 24mm 전장 와이드, 35mm 기마 추적, 50mm 무기 충돌, 85mm 장수·군마 클로즈업.
// 흔들림을 넣지 않는다. 자리는 시각 하나로 정해지므로 되감거나 건너뛰어도 같은 구도다.
import * as T from 'three';
import { cl, ss, mix } from './math.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
// wide: 세로 화면에서 물러나는 비율. 좁아진 가로 폭만큼 피사체를 지킨다
export const LENS = { 24: { mm: 24, wide: 1.12 }, 35: { mm: 35, wide: 1.45 }, 50: { mm: 50, wide: 1.9 }, 85: { mm: 85, wide: 1.2 } };
// 35mm 판(긴 변 36mm) 기준의 세로 화각(도). 세로 화면은 카메라를 세워 든 것과 같다
export const lensFov = (mm, aspect) => 2 * Math.atan(18 / mm / Math.max(1, aspect)) * 180 / Math.PI;
/* riders: { id: { at(t, out) → { x, y, z, h } } }, events: [{ t, p, a 공격, d 방어 }], ground(x, z), sun: 해 쪽 단위벡터, center(t) → Vector3 싸움의 한가운데
   track, close: 장면표 [{ t 시작, id, mode 'run' 나란히 달린다 | 'pan' 서서 따라 본다, side, ahead, dist, of 'rider' | 'horse' }] */
export function makeRig({ riders, events, ground, sun, center, duration, track, close }) {
  const ids = Object.keys(riders), at = (id, t) => riders[id].at(cl(t, 0, duration), {}), memo = new Map(), back = V(-sun.x, 0, -sun.z).normalize(), lit = Math.atan2(back.x, back.z);
  // 길을 앞뒤 시각과 섞어 고르게 편다: 몸의 흔들림이 카메라로 옮겨 오지 않는다
  const path = (id, t, w) => { const p = V(), f = V(); let n = 0; for (let i = -4; i <= 4; i++) { const k = Math.exp(-i * i / 6), s = at(id, t + i / 4 * w); p.x += s.x * k; p.y += s.y * k; p.z += s.z * k; f.x += Math.sin(s.h) * k; f.z += Math.cos(s.h) * k; n += k; } return { p: p.multiplyScalar(1 / n), F: f.normalize(), L: V(f.z, 0, -f.x) }; };
  const aim = (id, t, of) => { const o = path(id, t, .22); return of === 'horse' ? o.p.addScaledVector(o.F, 1.24).add(V(0, 1.46, 0)) : o.p.addScaledVector(o.F, .08).add(V(0, of === 'rider' ? 2.34 : 1.55, 0)); };
  // 서서 찍을 자리: 시선이 가리지 않고, 얼굴이 보이고, 해를 마주 보는 쪽을 고른다
  function stand(key, t0, t1, look, { dist, h, face, weight = .55, only = [], prefer = null }) {
    if (memo.has(key)) return memo.get(key); const block = weight > 1 ? 1.45 : 1.15, ts = [0, .25, .5, .75, 1].map(k => mix(t0, t1, k)), L = ts.map(look), mid = L.reduce((a, b) => a.add(b), V()).multiplyScalar(1 / L.length); let best = null;
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * Math.PI * 2, d = V(Math.sin(a), 0, Math.cos(a)), p = mid.clone().addScaledVector(d, dist); p.y = Math.max(mid.y + h, ground(p.x, p.z) + .35); let s = .55 * Math.cos(a - lit); if (prefer) s += 1.1 * Math.abs(d.dot(prefer));
      ts.forEach((t, k) => { for (const id of ids) { const r = at(id, t), to = L[k], dx = to.x - p.x, dz = to.z - p.z, len = Math.hypot(dx, dz), u = ((r.x - p.x) * dx + (r.z - p.z) * dz) / (len * len), off = Math.abs((r.x - p.x) * dz - (r.z - p.z) * dx) / len, near = Math.hypot(r.x - p.x, r.z - p.z); if (near < 2.6) s -= 2.6 - near; if (!only.includes(id) && u > .05 && u < .98 && off < block) s -= (block - off) * (weight > 1 ? 1.9 : .9); } if (face) { const r = at(face, t), c = Math.sin(r.h) * d.x + Math.cos(r.h) * d.z; s += (c > 0 ? 1 - Math.abs(c - .78) : 2 * c) * weight; } });
      if (!best || s > best.s) best = { s, p };
    }
    memo.set(key, best.p); return best.p;
  }
  // 서서 찍는 클로즈업에서 말이 한 바퀴 돌아 버리면 등만 남는다: 몸이 크게 돈 만큼 컷을 나눈다(한 컷은 1.4초 이상)
  const split = list => list.flatMap((s, i) => { const end = i + 1 < list.length ? list[i + 1].t : duration, out = [s]; if (s.mode !== 'pan') return out; let from = s.t, turned = 0, h = at(s.id, s.t).h; for (let t = s.t + .1; t < end - 1.4; t += .1) { const k = at(s.id, t).h; turned += Math.abs(Math.atan2(Math.sin(k - h), Math.cos(k - h))); h = k; if (turned > 1.9 && t - from >= 1.4) { out.push({ ...s, t }); from = t; turned = 0; } } return out; });
  const closeups = split(close);
  const pick = (list, t) => { let i = list.length - 1; while (i > 0 && t < list[i].t) i--; return [list[i], i, i + 1 < list.length ? list[i + 1].t : duration]; };
  function follow(kind, list, t, wide, size) {
    const [s, i, end] = pick(list, t), d = (s.dist || size.dist) * wide, l = aim(s.id, t, s.of); let p;
    if (s.mode === 'run') { const o = path(s.id, t, .55), k = ss(s.t, end, t); p = o.p.clone().addScaledVector(o.L, (s.side || 1) * d * .9).addScaledVector(o.F, mix(s.ahead ?? 1.6, (s.ahead ?? 1.6) * .55, k)).setY(o.p.y + (s.h ?? size.h)); }
    else p = stand(kind + i + wide, s.t, end, u => aim(s.id, u, s.of), { dist: d, h: size.up, face: s.id, weight: s.of ? 1.5 : .55, only: s.of ? [s.id] : [] }).clone();
    return { p, l, cut: kind + i };
  }
  const shots = events.map((e, i) => ({ e, from: i ? Math.max((events[i - 1].t + e.t) / 2, events[i - 1].t + .45) : e.t - 1.1, to: i + 1 < events.length ? Math.max((e.t + events[i + 1].t) / 2, e.t + .45) : e.t + 1.1 }));
  const view = {
    24(t, wide) { const c = V(); for (let i = -3; i <= 3; i++) c.add(center(cl(t + i * .35, 0, duration))); c.multiplyScalar(1 / 7); const a = lit - .24 + .20 * Math.sin(t * Math.PI * 2 / duration), d = 10.2 * wide, p = c.clone().add(V(Math.sin(a) * d, 0, Math.cos(a) * d)); p.y = ground(p.x, p.z) + 1.45; return { p, l: c.clone().add(V(0, 2.55, 0)), cut: 'w' }; },
    35(t, wide) { return follow('t', track, t, wide, { dist: 6.2, h: 1.5, up: .05 }); },
    50(t, wide) {
      const i = shots.findIndex(s => t >= s.from && t < s.to); if (i < 0) return follow('u', track, t, wide, { dist: 6.4, h: 1.8, up: .2 });
      const { e, from, to } = shots[i], A = at(e.a, e.t), D = at(e.d, e.t), ax = V(D.x - A.x, 0, D.z - A.z).normalize(), side = V(ax.z, 0, -ax.x), l = e.p.clone().add(V(0, -.16, 0)), p = stand('c' + i + wide, Math.max(from, e.t - .35), Math.min(to, e.t + .35), () => l, { dist: 5.3 * wide, h: .05, prefer: side, only: [] });
      return { p: p.clone().lerp(l, .05 * ss(from, to, t)), l, cut: 'c' + i };      // 밀고 들어가는 거리는 5%뿐
    },
    85(t, wide) { return follow('f', closeups, t, wide, { dist: 5.0, h: 2.2, up: .02 }); },
  };
  return { lenses: Object.keys(LENS), get(lens, t, aspect = 1.6) { const L = LENS[lens], c = view[lens](t, aspect < 1 ? L.wide : 1), g = ground(c.p.x, c.p.z) + .3; if (c.p.y < g) c.p.y = g; return { ...c, f: lensFov(L.mm, aspect), near: .12 }; } };
}
