// 머리카락, 수염, 망토, 갈기, 꼬리의 2차 동작. 쉬는 자세로 당기는 힘 + 바람 + 몸의 가속도
import * as T from 'three';
const V = () => new T.Vector3(), E_ = V(), a = V(), b = V(), c = V(), d = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
export function initSprings(list, p0) {
  return list.map((s, i) => { const o = { ...s, ph: i * 1.7, pts: [], prev: [], len: [], dir: [] }, tip = new T.Vector3(...s.tip); s.bones.forEach((n, k) => { const t = k + 1 < s.bones.length ? p0[s.bones[k + 1]] : tip, v = t.clone().sub(p0[n]); o.len.push(v.length()); o.dir.push(v.normalize()); o.pts.push(t.clone()); o.prev.push(t.clone()); }); return o; });
}
// h: {W, R, p0, bones, springs, wind(Vector3), windPower, calm, acc(Vector3) 몸이 받는 가속도(무리 좌표)}
export function stepSprings(h, dt, t) {
  const { W, R, p0: p, bones: B } = h, n = Math.min(3, Math.max(1, Math.round(dt * 60))), gust = h.calm ? 0 : h.windPower, ax = h.acc ? h.acc.x : 0, ay = h.acc ? h.acc.y : 0, az = h.acc ? h.acc.z : 0;
  for (const s of h.springs) {
    const pr = B[s.bones[0]].parent.name; if (s.col === undefined) { const c = (h.cols || []).filter(k => k.on.test(s.bones[0])); s.col = c.length ? c : null; }
    for (let k = 0; k < n; k++) { let hx = pr; s.bones.forEach((bn, i) => {
      const H = W[bn].copy(p[bn]).sub(p[hx]).applyQuaternion(R[hx]).add(W[hx]), cur = s.pts[i], prv = s.prev[i]; b.copy(s.dir[i]).applyQuaternion(R[hx]).lerp(s.dir[i], s.grav).normalize(); a.copy(H).addScaledVector(b, s.len[i]);
      const f = (i + 1) / s.bones.length, w1 = .80 + Math.sin(t * 2.1 + s.ph - f * 2.2) * .26 + Math.sin(t * 4.3 + s.ph * 2 - f * 3.4) * .16, w2 = Math.sin(t * 2.7 + s.ph * 1.3 - f * 2.8) * .42, g = gust * s.wind * f * .0016, m = f * .0011 * s.wind;
      d.copy(cur).sub(prv).multiplyScalar(1 - s.drag); prv.copy(cur); cur.add(d).addScaledVector(a.sub(cur), s.stiff); cur.x += (h.wind.x * w1 - h.wind.z * w2) * g - ax * m; cur.z += (h.wind.z * w1 + h.wind.x * w2) * g - az * m; cur.y += (w2 * .25 + Math.abs(h.wind.z) * .18 * w1) * g - ay * m;
      d.copy(cur).sub(H).normalize(); const ca = d.dot(b); if (ca < .55) d.addScaledVector(b, .80 - ca).normalize(); cur.copy(H).addScaledVector(d, s.len[i]); if (s.col) for (const k of s.col) { E_.copy(cur).sub(W[k.n]).sub(b.copy(k.o).applyQuaternion(R[k.n])).applyQuaternion(q2.copy(R[k.n]).invert()); const e = Math.hypot(E_.x / k.r.x, E_.y / k.r.y, E_.z / k.r.z); if (e < 1) { E_.multiplyScalar(1 / Math.max(e, .2)).applyQuaternion(R[k.n]).add(b).add(W[k.n]); d.copy(E_).sub(H).normalize(); cur.copy(H).addScaledVector(d, s.len[i]); } } q2.setFromUnitVectors(c.copy(s.dir[i]).applyQuaternion(R[hx]), d); R[bn].copy(q2).multiply(R[hx]); hx = bn; }); }
    let hx = pr; for (const bn of s.bones) { B[bn].quaternion.copy(q1.copy(R[hx]).invert()).multiply(R[bn]); hx = bn; }
  }
}
