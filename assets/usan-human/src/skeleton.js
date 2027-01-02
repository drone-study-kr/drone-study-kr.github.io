/* 우산 사람 뼈대 규격 v1. 시대와 상관없이 모든 인물이 이 뼈대로 움직임을 주고받는다
   단위 m · 위 +Y · 앞 +Z · 인물의 왼쪽 +X · 쉬는 자세는 T 자(팔은 옆으로, 손바닥 아래) · 쉬는 자세의 모든 관절 회전은 0. VRM 1.0 의 정규화 뼈대와 이름 · 축이 같다
   이 파일은 three.js 에 기대지 않는다(노드 · 일꾼에서도 돈다) */
export const VERSION = '1.0';
const side = s => { const L = s > 0, k = L ? 'left' : 'right'; return { [k + 'UpperArm']: ['chest', [.170 * s, 1.368, -.014]], [k + 'LowerArm']: [k + 'UpperArm', [.455 * s, 1.368, -.014]], [k + 'Hand']: [k + 'LowerArm', [.710 * s, 1.368, -.014]], [k + 'UpperLeg']: ['hips', [.092 * s, .905, -.004]], [k + 'LowerLeg']: [k + 'UpperLeg', [.096 * s, .490, .010]], [k + 'Foot']: [k + 'LowerLeg', [.098 * s, .088, -.016]], [k + 'Toes']: [k + 'Foot', [.098 * s, .022, .112]] }; };
/* 이름: [어버이, 쉬는 자리(키 1.75 m 기준)] */
export const BONES = Object.assign({ hips: [null, [0, .935, -.006]], spine: ['hips', [0, 1.05, 0]], chest: ['spine', [0, 1.20, 0]], neck: ['chest', [0, 1.445, -.018]], head: ['neck', [0, 1.535, -.006]] }, side(1), side(-1));
export const NAMES = Object.keys(BONES), REQUIRED = NAMES.filter(n => !/Toes$/.test(n)), HEIGHT = 1.75;
/* 장비 소켓: 어느 뼈에, 어느 자리에. 말의 소켓 saddle 은 말 뼈대의 몸통에 붙는다 */
export const SOCKETS = { Hand_R: ['rightHand', [-.075, -.03, 0]], Hand_L: ['leftHand', [.075, -.03, 0]], Back: ['chest', [0, .05, -.16]], Hip_L: ['hips', [.19, .02, 0]], Hip_R: ['hips', [-.19, .02, 0]], Head: ['head', [0, .10, 0]], Forearm_L: ['leftLowerArm', [.15, 0, -.05]], Saddle: ['horse:body', [0, .61, -.03]] };
/* 바깥 뼈 이름 → 규격 이름. 앞에서부터 가장 많이 맞는 표를 고른다 */
const sym = (o, l = ['left', 'L'], r = ['right', 'R']) => { const q = {}; for (const [k, v] of Object.entries(o)) if (k.includes('*')) { q[k.replace('*', 'left')] = v.replace(/\*/g, l[0]).replace(/#/g, l[1]); q[k.replace('*', 'right')] = v.replace(/\*/g, r[0]).replace(/#/g, r[1]); } else q[k] = v; return q; };
export const MAPS = {
  usan: Object.fromEntries(NAMES.map(n => [n, n])),
  aaa: sym({ hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', '*UpperArm': 'uarm#', '*LowerArm': 'farm#', '*Hand': 'hand#', '*UpperLeg': 'thigh#', '*LowerLeg': 'shin#', '*Foot': 'foot#' }),
  mixamo: sym({ hips: 'mixamorigHips', spine: 'mixamorigSpine', chest: 'mixamorigSpine2', neck: 'mixamorigNeck', head: 'mixamorigHead', '*UpperArm': 'mixamorig*Arm', '*LowerArm': 'mixamorig*ForeArm', '*Hand': 'mixamorig*Hand', '*UpperLeg': 'mixamorig*UpLeg', '*LowerLeg': 'mixamorig*Leg', '*Foot': 'mixamorig*Foot', '*Toes': 'mixamorig*ToeBase' }, ['Left', 'L'], ['Right', 'R']),
  unity: sym({ hips: 'Hips', spine: 'Spine', chest: 'Chest', neck: 'Neck', head: 'Head', '*UpperArm': '*UpperArm', '*LowerArm': '*LowerArm', '*Hand': '*Hand', '*UpperLeg': '*UpperLeg', '*LowerLeg': '*LowerLeg', '*Foot': '*Foot', '*Toes': '*Toes' }, ['Left', 'L'], ['Right', 'R'])
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), deg = 180 / Math.PI, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b) || 1)))) * deg, clean = n => n.replace(/^mixamorig[:_]?/i, 'mixamorig').replace(/[:.]/g, '');
/* 뼈대 검사. nodes: [{name, parent(이름) | null, p:[x,y,z] 쉬는 자세의 모형 좌표}] → {ok, map, scale, pose 'T'|'A', problems:[…], fixes:[…]}
   ok 가 아니면 부른 쪽은 그 GLB 를 쓰지 않고 절차로 만든 모형으로 되돌아간다 */
export function validate(nodes) {
  const by = new Map(nodes.map(n => [clean(n.name), n])), problems = [], fixes = []; let best = null, hit = -1; for (const [id, m] of Object.entries(MAPS)) { const c = REQUIRED.filter(n => m[n] && by.has(clean(m[n]))).length; if (c > hit) { hit = c; best = id; } }
  const map = {}; for (const n of NAMES) { const b = MAPS[best][n] && by.get(clean(MAPS[best][n])); if (b) map[n] = b.name; } const miss = REQUIRED.filter(n => !map[n]); if (miss.length) return { ok: false, map, profile: best, scale: 1, problems: ['뼈가 없음: ' + miss.join(', ')], fixes };
  const P = n => by.get(clean(map[n])).p, up = n => { let b = by.get(clean(map[n])), k = 0; const set = new Map(Object.entries(map).map(([a, c]) => [clean(c), a])); while (b && b.parent && k++ < 12) { b = by.get(clean(b.parent)); if (b && set.has(clean(b.name))) return set.get(clean(b.name)); } return null; };
  for (const n of REQUIRED) { let q = BONES[n][0]; const u = up(n); if (q && u !== q) problems.push(`계층: ${n} 의 어버이가 ${q} 가 아니라 ${u}`); }
  const bad = nodes.filter(n => !n.p.every(Number.isFinite)); if (bad.length) problems.push('좌표가 숫자가 아님: ' + bad.map(b => b.name).join(', '));
  const H = (P('head')[1] - (P('leftFoot')[1] + P('rightFoot')[1]) / 2) / (1.535 - .088) * HEIGHT; let scale = 1; if (H > 60 && H < 260) { scale = .01; fixes.push('단위 cm → m'); } else if (H > 600 && H < 2600) { scale = .001; fixes.push('단위 mm → m'); } const h = H * scale; if (!(h > 1.2 && h < 2.3)) problems.push(`키 ${h.toFixed(2)} m: 단위가 맞지 않거나 사람 크기가 아님`);
  const u = sub(P('head'), P('hips')); if (ang(u, [0, 1, 0]) > 25) problems.push(`위쪽 축이 +Y 가 아님(${ang(u, [0, 1, 0]).toFixed(0)}° 기움)`); if (P('leftUpperArm')[0] <= P('rightUpperArm')[0]) problems.push('왼쪽이 +X 가 아님(앞뒤가 뒤집혔거나 좌우가 바뀜)'); if (map.leftToes && map.rightToes && P('leftToes')[2] - P('leftFoot')[2] < 0) problems.push('앞이 +Z 가 아님(발끝이 뒤를 향함)');
  const A = ['left', 'right'].map(k => ang(sub(P(k + 'Hand'), P(k + 'UpperArm')), [k === 'left' ? 1 : -1, 0, 0])), pose = Math.max(...A) < 22 ? 'T' : Math.max(...A) < 68 ? 'A' : null; if (!pose) problems.push(`쉬는 자세가 T 자도 A 자도 아님(팔 ${A.map(a => a.toFixed(0) + '°').join(', ')})`); else if (pose === 'A') fixes.push(`쉬는 자세 A 자(팔 ${A[0].toFixed(0)}° 내림) → T 자로 환산`); if (Math.abs(A[0] - A[1]) > 8) problems.push('좌우 팔의 쉬는 각이 다름');
  const lim = (a, b, c) => { const l = len(sub(P(b), P(a))) * scale, r = len(sub(P(c), P(b))) * scale; return [l, r]; }; for (const k of ['left', 'right']) { const [t, s] = lim(k + 'UpperLeg', k + 'LowerLeg', k + 'Foot'); if (t / s < .7 || t / s > 1.5) problems.push(`${k} 허벅지와 정강이의 비가 ${(t / s).toFixed(2)}`); }
  return { ok: !problems.length, map, profile: best, scale, pose, height: +h.toFixed(3), problems, fixes, limbs: limbs(n => P(n).map(v => v * scale)) };
}
/* 체형 보정에 쓰는 길이 */
export const limbs = P => ({ leg: len(sub(P('leftLowerLeg'), P('leftUpperLeg'))) + len(sub(P('leftFoot'), P('leftLowerLeg'))), arm: len(sub(P('leftLowerArm'), P('leftUpperArm'))) + len(sub(P('leftHand'), P('leftLowerArm'))), hip: P('hips')[1], shoulder: P('leftUpperArm')[0] - P('rightUpperArm')[0], spine: P('neck')[1] - P('hips')[1] });
export const STANDARD = limbs(n => BONES[n][1]);
