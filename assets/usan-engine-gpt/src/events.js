/* 사건 연쇄: 사건 하나의 시각 · 자리 · 질량 · 속도만 적으면 파문, 너울, 배의 흔들림, 물보라, 먼지, 사람의 반응, 카메라 흔들림이 모두 거기서 셈해진다.
   효과마다 시작 시각을 따로 적지 않는다. 늦게 닿는 것은 거리와 퍼지는 빠르기로 정해진다
   사건: {kind 'water' | 'ground' | 'blast' | 'fall', t, at:[x, y, z], mass kg, speed m/s, size? m, dir?:[x, z], color?} */
import { clamp, hash } from './util.js';
import { ship as shipOf, ring } from './mass.js';
import { splash, dust, debris } from './layers.js';
const G = 9.81, RHO = { water: 1025, ground: 1600, blast: 1600, fall: 1600 }, SOUND = 340;
export const energy = e => .5 * (e.mass || 1) * (e.speed || 1) ** 2;
/* 튀는 자리의 크기: 운동 에너지가 물(흙)을 들어 올리는 일과 같다고 두면 r = (E / ρg)^¼ */
export const reach = e => e.size || (energy(e) / (RHO[e.kind] * G)) ** .25 * (e.kind === 'water' ? 1 : .62);
export function makeEvents(C) {
  let L = [], log = null;
  const note = (e, what, t0, r) => { if (log) log.push({ id: e.id, kind: e.kind, effect: what, event: e.t, start: t0, r }); };
  const api = {
    list: () => L,
    add(e) { L.push(Object.assign({ id: L.length, seed: hash(e.t * 7.7 + e.at[0], e.at[2] + 3) * 97 }, e)); L.sort((a, b) => a.t - b.t); return api; }, clear() { L = []; },
    /* 한 장면. 모든 효과가 같은 e.t 를 읽는다 */
    update(t, P, D) {
      const sea = C.sea, W = C.windAt ? C.windAt(t) : [1, 0]; C.trauma = 0; C.kick = [0, 0, 0]; let th = C.people ? C.people.threats : null; if (th) th.length = 0;
      for (const e of L) { const a = t - e.t; if (a < 0 || a > 24) continue; const r = reach(e), [x, y, z] = e.at, E = energy(e);
        if (e.kind === 'water') { const cg = Math.sqrt(G * r * 2.4) * .9; if (sea) { for (let i = 0; i < 3; i++) sea.ring(x, z, a - i * .28 * Math.sqrt(r), Math.min(1, .5 + r * .25) * (1 - i * .25), Math.max(1, r * 2.2)); const R = cg * a; if (r > .8) sea.swellRing(x, z, R, r * .16 * Math.exp(-a * .35) / Math.sqrt(1 + R / (r * 3)) * clamp(a * 2)); } splash(C, P, D, sea, t, e, a, r, W); note(e, 'splash', e.t, r); note(e, 'ring', e.t, r); }
        else if (e.kind === 'ground') { dust(P, D, t, e, a, r, W, e.color); note(e, 'dust', e.t, r); }
        else if (e.kind === 'fall') { debris(C, P, D, t, e, a, r, W); dust(P, D, t, e, a, r * 1.5, W, e.color); note(e, 'debris', e.t, r); note(e, 'dust', e.t, r); }
        else if (e.kind === 'blast') { dust(P, D, t, e, a, r, W, e.color); debris(C, P, D, t, e, a, r * .6, W); const k = Math.exp(-a * 9); if (a < .6 && C.flash) C.flash([x, y + r * .4, z], k * 1.4); note(e, 'flash', e.t, r); note(e, 'dust', e.t, r); }
        /* 사람: 소리의 빠르기로 닿고, 가까울수록 크게 움츠린다 */ if (th && (e.kind === 'blast' || e.kind === 'fall' || E > 2e4)) { th.push({ x, z, t: e.t, r: r * 7 + 4, k: clamp(r / 2, .25, 1) }); note(e, 'people', e.t, r); }
        /* 카메라: 거리에 반비례하는 충격 한 번 */ const c = C.cam.position, d = Math.hypot(x - c.x, y - c.y, z - c.z), b = a - d / SOUND; if (b > 0 && b < 1.6) { const k = clamp(r * 2.2 / (d + r)) * b / .09 * Math.exp(1 - b / .09); C.trauma = Math.max(C.trauma, clamp(r * 2.2 / (d + r)) * Math.exp(-b * 3.2)); C.kick[1] += k * .05; } }
    },
    /* 배에 닿은 너울: [위아래 m, 앞뒤 도, 좌우 도]. 물결이 닿는 때는 거리 ÷ 무리 속도, 크기는 배의 무게가 정한다 */
    push(x, z, yaw, len, beam, t) { const S = shipOf(len, beam), o = [0, 0, 0]; for (const e of L) { if (e.kind !== 'water' || t < e.t) continue; const r = reach(e), d = Math.max(.5, Math.hypot(x - e.at[0], z - e.at[2]) - len * .3), v = Math.sqrt(G * r * 2.4) * .9, a = t - e.t - d / v; if (a <= 0) continue; note(e, 'ship', e.t + d / v, r); const A = r * .16 / Math.sqrt(1 + d / (r * 3)), q = Math.min(1, A * 1025 * G * len * beam * .25 / (S.mass * 1.2)), br = Math.atan2(-(e.at[2] - z), e.at[0] - x) - yaw; o[0] += A * .7 * ring(a, S.pitch); o[1] += q * 7 * Math.cos(br) * ring(a, S.pitch); o[2] += q * 16 * Math.sin(br) * ring(a, S.roll, .06); } return o; },
    /* 검사용: 어떤 효과가 어느 사건에서 언제 나왔는지 */
    trace(f) { log = []; f(); const o = log; log = null; return o; }
  }; return api;
}
