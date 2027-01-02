/* characters-glb · 뼈대. 어떤 GLB 든 같은 이름 16개로 부르고, 절차적 동작을 그 뼈대에 옮겨 담는다
   · 알아보는 이름: Mixamo, Unreal(pelvis · upperarm_l), VRM, Rigify(DEF-), Blender(.L/.R), CMU BVH
   · 좌표: 앞 +Z, 위 +Y, 왼쪽 +X. 단위 m */

/* 기준 사람(키 1.75 m, 팔을 옆으로 편 자세)의 관절 자리 */
export const REST = {
  hips: [0, .95, 0], spine: [0, 1.06, 0], chest: [0, 1.24, 0], neck: [0, 1.48, 0], head: [0, 1.56, 0],
  uarmL: [.18, 1.43, 0], farmL: [.46, 1.43, 0], handL: [.71, 1.43, 0], uarmR: [-.18, 1.43, 0], farmR: [-.46, 1.43, 0], handR: [-.71, 1.43, 0],
  thighL: [.095, .92, 0], shinL: [.095, .5, 0], footL: [.095, .085, 0], thighR: [-.095, .92, 0], shinR: [-.095, .5, 0], footR: [-.095, .085, 0]
};
export const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', uarmL: 'chest', farmL: 'uarmL', handL: 'farmL', uarmR: 'chest', farmR: 'uarmR', handR: 'farmR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
export const JOINTS = Object.keys(REST);
const NEED = ['hips', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const WORDS = {
  hips: 'hips hip pelvis', neck: 'neck', head: 'head', uarm: 'arm upperarm uparm', farm: 'forearm lowerarm', hand: 'hand wrist',
  thigh: 'upleg thigh upperleg', shin: 'leg calf shin lowerleg', foot: 'foot ankle', trunk: 'spine chest upperchest torso abdomen ribcage'
};
const TABLE = {}; for (const k in WORDS) for (const w of WORDS[k].split(' ')) TABLE[w] = k;

/* 이름 하나 → [부위, 쪽]. 모르면 null */
export function readName(raw) {
  let s = String(raw || '').replace(/^.*[:|]/, '').replace(/^mixamorig\d*/i, '').replace(/^(DEF|ORG|MCH)[-_]?/, '').replace(/^J_(Bip|Sec)_/i, '').replace(/^Bip\d+[ _]*/i, ''), side = '';
  const put = (k) => { side = side || k; return ''; };
  s = s.replace(/left/i, () => put('L')).replace(/right/i, () => put('R'));
  if (!side) s = s.replace(/(^|[_.\- ])([lr])(?=$|[_.\- ])/i, (m, a, c) => put(c.toUpperCase())).replace(/^C_/, '');
  if (!side) s = s.replace(/([a-z])([LR])$/, (m, a, c) => a + put(c));
  const part = TABLE[s.toLowerCase().replace(/[^a-z]/g, '')];
  return part ? [part, side] : null;
}

/* 뼈 찾기. over: 매니페스트에 손으로 적은 { hips: '뼈 이름', … } */
export function mapBones(root, over) {
  const map = {}, trunk = []; over = over || {};
  root.traverse((o) => {
    const name = o.userData.name || o.name, r = readName(name);
    for (const k in over) if (over[k] === name || over[k] === o.name) map[k] = o;
    if (!r || !(o.isBone || o.type === 'Object3D' || o.type === 'Group')) return;
    const [part, side] = r;
    if (part === 'trunk') { if (!side) trunk.push(o); return; }
    const key = /^(hips|neck|head)$/.test(part) ? (side ? null : part) : side ? part + side : null;
    if (key && !over[key] && !map[key]) map[key] = o;
  });
  if (trunk.length && !map.chest) map.chest = trunk[trunk.length - 1];
  if (trunk.length > 1 && !map.spine) map.spine = trunk[0];
  return { map, humanoid: NEED.every((k) => map[k]) };
}

/* 방향 둘(주축 · 보조축)을 다른 둘로 옮기는 회전 */
export function basisQuat(T, d0, p0, d1, p1) {
  const mk = (d, p) => { const y = d.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y)); if (z.lengthSq() < 1e-8) z.set(y.y, y.z, y.x).addScaledVector(y, -(y.y * y.x + y.z * y.y + y.x * y.z)); z.normalize(); return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z); };
  const a = mk(d0, p0), b = mk(d1, p1); return new T.Quaternion().setFromRotationMatrix(b.multiply(a.transpose()));
}

/* 지금 자세의 세계 회전 · 자리를 root 기준으로 읽어 둔다 */
export function readRest(T, root, map) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), rest = new Map(), m = new T.Matrix4(), s = new T.Vector3();
  root.traverse((o) => { const e = { p: new T.Vector3(), q: new T.Quaternion(), lq: o.quaternion.clone(), lp: o.position.clone() }; m.multiplyMatrices(inv, o.matrixWorld).decompose(e.p, e.q, s); e.s = s.x; rest.set(o, e); });
  const align = {}, v = (k) => rest.get(map[k]).p;
  for (const S of ['L', 'R']) for (const [a, b] of [['uarm', 'farm'], ['farm', 'hand'], ['thigh', 'shin'], ['shin', 'foot']]) {
    if (!map[a + S] || !map[b + S]) continue; const has = v(b + S).clone().sub(v(a + S)).normalize(), want = new T.Vector3().fromArray(REST[b + S]).sub(new T.Vector3().fromArray(REST[a + S])).normalize();
    align[a + S] = new T.Quaternion().setFromUnitVectors(has, want);
  }
  for (const S of ['L', 'R']) if (align['farm' + S]) align['hand' + S] = align['farm' + S];
  return { rest, align };
}

/* 절차적 동작 → 이 뼈대의 AnimationClip. motion.at(u) 는 { q: {관절: 세계 회전}, hips: Vector3 } 를 준다 */
export function retarget(T, root, map, info, motion, name) {
  const { rest, align } = info, back = new Map(), order = [], n = Math.max(2, Math.round(motion.dur * (motion.speed && !motion.mounted ? 72 : 30))), times = [], out = new Map();
  for (const k in map) back.set(map[k], k);
  const hip = map.hips, hr = rest.get(hip), leg = ['thighL', 'shinL', 'footL'].map((k) => rest.get(map[k]).p), k = (leg[0].distanceTo(leg[1]) + leg[1].distanceTo(leg[2])) / .835;
  (function walk(o) { order.push(o); o.children.forEach(walk); })(root);
  const used = order.filter((o) => back.has(o)); used.forEach((o) => out.set(o, []));
  const hp = [], hb = new T.Vector3().fromArray(REST.hips), pm = new T.Matrix4(), v = new T.Vector3(), w = new Map();
  /* 골반 부모의 좌표 */ root.updateWorldMatrix(true, true); pm.copy(root.matrixWorld).invert().multiply(hip.parent.matrixWorld).invert();
  for (let i = 0; i <= n; i++) {
    const f = motion.at(i / n); times.push(i / n * motion.dur);
    for (const o of order) {
      if (o === root) { w.set(o, new T.Quaternion()); continue; }
      const up = w.get(o.parent), key = back.get(o), r = rest.get(o); let q;
      if (key && f.q[key]) { q = f.q[key].clone(); if (align[key]) q.multiply(align[key]); q.multiply(r.q); const l = up.clone().invert().multiply(q), a = out.get(o), p = a.length - 4; if (p >= 0 && l.x * a[p] + l.y * a[p + 1] + l.z * a[p + 2] + l.w * a[p + 3] < 0) l.set(-l.x, -l.y, -l.z, -l.w); a.push(l.x, l.y, l.z, l.w); }
      else q = up.clone().multiply(r.lq);
      w.set(o, q);
    }
    v.copy(f.hips).sub(hb).multiplyScalar(k).add(hr.p).applyMatrix4(pm); hp.push(v.x, v.y, v.z);
  }
  const tracks = used.filter((o) => out.get(o).length).map((o) => new T.QuaternionKeyframeTrack(o.name + '.quaternion', times, out.get(o)));
  tracks.push(new T.VectorKeyframeTrack(hip.name + '.position', times, hp));
  return new T.AnimationClip(name, motion.dur, tracks);
}
