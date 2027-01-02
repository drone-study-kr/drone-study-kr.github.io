/* 이벤트 훅: 화면에서 무슨 일이 언제 어디서 일어났는지만 알린다. 이 엔진은 소리를 내지 않는다. 오디오는 따로 만드는 모듈이 이 이름을 듣고 맡는다
   engine.on(이름, f) → 그만 듣는 함수. f({name, t 장면 초, at [x, y, z] 장면 좌표 m, distance 카메라까지 m, pan -1 왼쪽 ~ 1 오른쪽, delay 소리가 닿기까지 초, energy J, size 튄 자리의 크기 m, seed, …})
   앞으로 재생하는 동안에만 한 번 울린다. 장면 이동 · 멈춤 · 촬영에서는 울리지 않는다 */
export const HOOKS = ['onSceneChange', 'onShotChange', 'onPinClick', 'onCannonFire', 'onExplosion', 'onGroundImpact', 'onWaterImpact', 'onWallCollapse', 'onWeaponClash', 'onHoofStep', 'onFootstep'];
const KIND = { water: 'onWaterImpact', ground: 'onGroundImpact', blast: 'onExplosion', fall: 'onWallCollapse' };
export function makeHooks() {
  const H = new Map(), all = new Set(); let cues = [], sorted = true;
  const api = {
    on(n, f) { if (n === '*') { all.add(f); return () => all.delete(f); } if (!HOOKS.includes(n)) throw new Error('hook ' + n + ' (있는 이름: ' + HOOKS.join(', ') + ')'); if (!H.has(n)) H.set(n, new Set()); H.get(n).add(f); return () => H.get(n).delete(f); },
    emit(n, d = {}) { const e = Object.assign({ name: n }, d); for (const f of [...(H.get(n) || []), ...all]) try { f(e); } catch (x) { console.error(x); } },
    /* 정해진 때에 울릴 일: {t, name | kind, at [x, y, z] 또는 t => [x, y, z], …} */
    cue(c) { cues.push(Object.assign({}, c, { name: c.name || KIND[c.kind] })); sorted = false; }, clear() { cues = []; }, get cues() { return cues; },
    /* t0 < 때 ≤ t1 인 일만 울린다 */
    run(t0, t1, cam) { if (!(t1 > t0) || t1 - t0 > .5 || (!H.size && !all.size)) return; if (!sorted) { cues.sort((a, b) => a.t - b.t); sorted = true; } let a = 0, b = cues.length; while (a < b) { const m = a + b >> 1; cues[m].t <= t0 ? a = m + 1 : b = m; } for (; a < cues.length && cues[a].t <= t1; a++) { const c = cues[a], p = typeof c.at === 'function' ? c.at(c.t) : c.at || [0, 0, 0], q = cam.position, d = [p[0] - q.x, p[1] - q.y, p[2] - q.z], L = Math.hypot(...d) || 1, e = cam.matrixWorld.elements; if (c.within && L > c.within) continue; api.emit(c.name, Object.assign({}, c, { at: p, distance: L, pan: (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / L, delay: L / 340 })); } }
  }; return api;
}
