/* characters-glb · GLB 가 없을 때 서는 절차적 사람과 말. GLB 를 읽은 결과와 같은 모양({ scene, animations })으로 내놓아 뒤쪽 코드가 둘을 구분하지 않는다
   멀리서 보는 윤곽용이다. 얼굴과 손가락은 만들지 않는다 */
import { REST, PARENT, JOINTS } from './rig.js';
const TAU = Math.PI * 2, sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
const LOOK = {
  ancient:  { skin: '#b98a68', cloth: '#6b423a', plate: '#857657', leg: '#8a6a50', boot: '#3c2b20', hat: 'crest', hem: .58, arm: 'spear' },
  medieval: { skin: '#c0936f', cloth: '#2f4560', plate: '#5b6068', leg: '#4a4038', boot: '#2b211a', hat: 'brim', hem: .50, arm: 'spear' },
  steppe:   { skin: '#b0825e', cloth: '#5d4a33', plate: '#6e5138', leg: '#4b3a2b', boot: '#33241a', hat: 'fur', hem: .46, arm: 'sword' },
  modern:   { skin: '#c0936f', cloth: '#5c5a3e', plate: '#6a6547', leg: '#5a573c', boot: '#33271c', hat: 'bowl', hem: .78, arm: 'rifle' }
};
export const LOOKS = Object.keys(LOOK), armOf = (s) => (LOOK[s] || LOOK.ancient).arm;

/* 고리를 이어 만드는 통 */
class Mold {
  constructor(T) { this.T = T; this.p = []; this.c = []; this.i = []; this.si = []; this.sw = []; }
  vert(x, y, z, c, w) { w = w.filter((e) => e[1] > .003).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, e) => a + e[1], 0); this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / s : 0); } return this.p.length / 3 - 1; }
  /* rings: [가운데[3], 반폭, 반깊이] · dir 통이 뻗는 쪽. w(가운데, x, y, z) → [[뼈, 몫]] */
  tube(rings, dir, color, w, n, cap) {
    const T = this.T, c = new T.Color(color), d = new T.Vector3(...dir).normalize(), u = Math.abs(d.x) > .8 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), v = new T.Vector3().crossVectors(d, u).normalize(); u.crossVectors(v, d); n = n || 10; let was = null, first = 0;
    rings.forEach((r, k) => { const at = this.p.length / 3; for (let j = 0; j < n; j++) { const a = j / n * TAU, x = Math.cos(a) * r[1], y = Math.sin(a) * r[2], q = [0, 1, 2].map((m) => r[0][m] + u.getComponent(m) * x + v.getComponent(m) * y); this.vert(...q, c, w(r[0], ...q)); } if (was !== null) for (let j = 0; j < n; j++) { const a = was + j, b = was + (j + 1) % n, e = at + j, f = at + (j + 1) % n; this.i.push(a, b, f, a, f, e); } else first = at; was = at; });
    if (cap !== false) for (const [r, at, flip] of [[rings[0], first, 1], [rings[rings.length - 1], was, 0]]) { const m = this.vert(...r[0], c, w(r[0], ...r[0])); for (let j = 0; j < n; j++) { const a = at + j, b = at + (j + 1) % n; flip ? this.i.push(m, b, a) : this.i.push(m, a, b); } }
  }
  ball(at, r, color, w, n, m, from, to) { const R = []; n = n || 10; m = m || 7; for (let k = 0; k <= m; k++) { const a = mix(from === undefined ? 0 : from, to === undefined ? Math.PI : to, k / m), s = Math.max(.02, Math.sin(a)); R.push([[at[0], at[1] + Math.cos(a) * r[1], at[2]], r[0] * s, r[2] * s]); } this.tube(R, [0, -1, 0], color, w, n, true); }
  geometry() { const T = this.T, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
function wrap(T, mold, bones, rootBone, name) {
  const scene = new T.Group(), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: .04, side: T.DoubleSide }), mesh = new T.SkinnedMesh(mold.geometry(), mat);
  scene.name = name; scene.add(rootBone, mesh); scene.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones), new T.Matrix4()); mesh.frustumCulled = false; return { scene, animations: [], procedural: true };
}

export function makePerson(T, style) {
  const L = LOOK[style] || LOOK.ancient, m = new Mold(T), B = {}, bones = JOINTS.map((k) => { const b = new T.Bone(); b.name = 'cg_' + k; B[k] = b; return b; }), I = {}; JOINTS.forEach((k, i) => { I[k] = i; const p = PARENT[k], r = REST[k]; if (p) { B[p].add(B[k]); B[k].position.set(r[0] - REST[p][0], r[1] - REST[p][1], r[2] - REST[p][2]); } else B[k].position.set(...r); });
  const trunk = (c, x, y) => { const a = ss(.98, 1.10, y), b = ss(1.14, 1.27, y); return [[I.hips, 1 - a], [I.spine, a * (1 - b)], [I.chest, b]]; }, one = (k) => () => [[I[k], 1]];
  m.tube([[[0, .88, 0], .150, .108], [[0, .98, 0], .158, .112], [[0, 1.08, 0], .146, .104], [[0, 1.20, .004], .164, .116], [[0, 1.32, .004], .182, .120], [[0, 1.41, -.004], .168, .098], [[0, 1.465, -.006], .088, .070]], [0, 1, 0], L.plate, trunk, 14);
  /* 옷자락: 두 넓적다리를 따라 벌어진다 */
  const hem = (c, x, y) => { const k = ss(.96, .72, y) * .92, s = ss(-.09, .09, x); return [[I.hips, 1 - k], [I.thighL, k * s], [I.thighR, k * (1 - s)]]; }, H = L.hem; m.tube([[[0, 1.03, 0], .160, .116], [[0, .93, 0], .178, .130], [[0, mix(.93, H, .5), 0], .205, .160], [[0, H, 0], .235, .195]], [0, -1, 0], L.cloth, hem, 14, false);
  m.tube([[[0, 1.055, 0], .166, .122], [[0, 1.005, 0], .170, .126]], [0, -1, 0], L.boot, trunk, 14, false);
  for (const S of ['L', 'R']) {
    const s = S === 'L' ? 1 : -1, arm = (c, x) => { const d = s * x, e = ss(.43, .49, d), h = ss(.69, .73, d), a = ss(.13, .20, d); return [[I.chest, 1 - a], [I['uarm' + S], a * (1 - e)], [I['farm' + S], a * e * (1 - h)], [I['hand' + S], a * e * h]]; }, X = (x) => [s * x, 1.43, 0];
    m.tube([[X(.10), .062, .070], [X(.18), .070, .074], [X(.30), .056, .058], [X(.45), .048, .050], [X(.55), .046, .048], [X(.67), .036, .036]], [s, 0, 0], L.cloth, arm, 9); m.ball([s * .185, 1.445, 0], [.098, .066, .092], L.plate, (c, x) => [[I.chest, .35], [I['uarm' + S], .65]], 9, 5, 0, 1.75);
    m.tube([[X(.66), .032, .034], [X(.72), .040, .046], [X(.79), .042, .048], [X(.84), .030, .034]], [s, 0, 0], L.skin, arm, 8);
    const lx = s * .095, leg = (c, x, y) => { const t = ss(.96, .86, y), k = ss(.55, .45, y), a = ss(.13, .07, y); return [[I.hips, 1 - t], [I['thigh' + S], t * (1 - k)], [I['shin' + S], t * k * (1 - a)], [I['foot' + S], t * k * a]]; };
    m.tube([[[lx, .93, 0], .086, .092], [[lx, .78, 0], .084, .090], [[lx, .60, .004], .066, .072], [[lx, .50, .010], .058, .062], [[lx, .40, 0], .060, .066], [[lx, .30, -.006], .056, .062]], [0, -1, 0], L.leg, leg, 10);
    m.tube([[[lx, .36, -.004], .064, .070], [[lx, .22, -.002], .052, .056], [[lx, .10, .004], .046, .054], [[lx, .03, .006], .048, .060]], [0, -1, 0], L.boot, leg, 10); m.tube([[[lx, .042, -.060], .038, .040], [[lx, .046, .02], .047, .046], [[lx, .034, .12], .050, .034], [[lx, .024, .185], .034, .020]], [0, 0, 1], L.boot, one('foot' + S), 8);
  }
  m.tube([[[0, 1.44, -.006], .060, .060], [[0, 1.54, 0], .054, .056]], [0, 1, 0], L.skin, (c, x, y) => { const k = ss(1.47, 1.55, y); return [[I.neck, 1 - k], [I.head, k]]; }, 8); m.ball([0, 1.635, .012], [.076, .108, .094], L.skin, one('head'), 12, 8);
  const hd = one('head');
  if (L.hat === 'crest') { m.ball([0, 1.655, .004], [.092, .112, .108], '#9a8250', hd, 12, 5, 0, 1.75); m.tube([[[0, 1.70, .105], .010, .03], [[0, 1.80, .06], .013, .05], [[0, 1.815, -.03], .013, .055], [[0, 1.73, -.13], .010, .04]], [0, 0, -1], '#7a3a33', hd, 6); }
  else if (L.hat === 'brim') { m.ball([0, 1.665, .004], [.094, .115, .110], L.plate, hd, 12, 5, 0, 1.65); m.tube([[[0, 1.685, .004], .096, .112], [[0, 1.662, .004], .150, .165]], [0, -1, 0], L.plate, hd, 14, false); m.tube([[[0, 1.77, 0], .012, .012], [[0, 1.86, 0], .003, .003]], [0, 1, 0], '#8c2f26', hd, 5); }
  else if (L.hat === 'fur') { m.tube([[[0, 1.67, .004], .112, .126], [[0, 1.705, .004], .116, .130], [[0, 1.735, .004], .098, .112]], [0, 1, 0], '#3b2d22', hd, 12, false); m.tube([[[0, 1.71, 0], .098, .110], [[0, 1.79, 0], .066, .072], [[0, 1.86, 0], .010, .010]], [0, 1, 0], '#70392c', hd, 12); }
  else { m.ball([0, 1.665, .004], [.108, .108, .128], '#4d4c36', hd, 12, 5, 0, 1.62); m.tube([[[0, 1.18, -.16], .125, .07], [[0, 1.30, -.17], .135, .08], [[0, 1.42, -.15], .115, .06]], [0, 1, 0], '#6b6346', one('chest'), 8); }
  return Object.assign(wrap(T, m, bones, B.hips, 'procedural-' + style), { bones: Object.fromEntries(JOINTS.map((k) => [k, 'cg_' + k])) });
}

/* ── 말 ── */
const LEG = { F: { z: .50, x: .135, top: 1.02, kn: .56, an: .13, bend: 1 }, H: { z: -.56, x: .145, top: 1.02, kn: .60, an: .13, bend: -1 } };
export function makeHorse(T) {
  const m = new Mold(T), names = ['body', 'chest', 'neck', 'head', 'tail'], at = { body: [0, 1.18, -.35], chest: [0, 1.20, .28], neck: [0, 1.38, .62], head: [0, 1.82, 1.02], tail: [0, 1.28, -.86] }, up = { body: null, chest: 'body', neck: 'chest', head: 'neck', tail: 'body' };
  for (const e of ['FL', 'FR', 'HL', 'HR']) { const q = LEG[e[0]], s = e[1] === 'L' ? 1 : -1; at['up' + e] = [s * q.x, q.top, q.z]; at['lo' + e] = [s * q.x, q.kn, q.z + .02 * q.bend]; at['ho' + e] = [s * q.x, q.an, q.z]; up['up' + e] = e[0] === 'F' ? 'chest' : 'body'; up['lo' + e] = 'up' + e; up['ho' + e] = 'lo' + e; names.push('up' + e, 'lo' + e, 'ho' + e); }
  const B = {}, I = {}, bones = names.map((k, i) => { const b = new T.Bone(); b.name = 'horse_' + k; B[k] = b; I[k] = i; return b; }); names.forEach((k) => { const p = up[k]; if (p) { B[p].add(B[k]); B[k].position.set(...at[k].map((v, i) => v - at[p][i])); } else B[k].position.set(...at[k]); });
  const coat = '#5a3a25', dark = '#241812', trunk = (c, x, y, z) => { const k = ss(-.15, .15, z); return [[I.body, 1 - k], [I.chest, k]]; };
  m.tube([[[0, 1.25, -.90], .07, .10], [[0, 1.24, -.80], .20, .22], [[0, 1.22, -.58], .265, .285], [[0, 1.18, -.25], .255, .285], [[0, 1.17, .08], .265, .295], [[0, 1.20, .40], .245, .300], [[0, 1.24, .62], .190, .255], [[0, 1.28, .76], .09, .14]], [0, 0, 1], coat, trunk, 14);
  const nk = (c, x, y, z) => { const k = ss(.50, .72, z + (y - 1.3) * .4), h = ss(1.72, 1.88, y); return [[I.chest, 1 - k], [I.neck, k * (1 - h)], [I.head, k * h]]; }; m.tube([[[0, 1.24, .48], .15, .27], [[0, 1.42, .66], .115, .215], [[0, 1.62, .82], .085, .150], [[0, 1.80, .96], .072, .115]], [0, .74, .67], coat, nk, 12); const hd = () => [[I.head, 1]];
  m.tube([[[0, 1.885, .945], .060, .070], [[0, 1.86, 1.05], .080, .115], [[0, 1.75, 1.18], .066, .095], [[0, 1.62, 1.32], .050, .064], [[0, 1.56, 1.385], .044, .050]], [0, -.62, .78], coat, hd, 10); for (const s of [1, -1]) m.tube([[[s * .045, 1.91, .975], .024, .014], [[s * .055, 2.02, .985], .004, .004]], [0, 1, 0], coat, hd, 5);
  m.tube([[[0, 1.56, .52], .016, .07], [[0, 1.74, .70], .018, .09], [[0, 1.93, .88], .016, .07]], [0, .7, .7], dark, nk, 6); m.tube([[[0, 1.30, -.86], .035, .035], [[0, 1.24, -1.02], .055, .055], [[0, 1.0, -1.10], .060, .060], [[0, .72, -1.10], .020, .020]], [0, -1, -.3], dark, () => [[I.tail, 1]], 7);
  m.tube([[[0, 1.487, -.34], .15, .02], [[0, 1.50, -.24], .16, .035], [[0, 1.475, -.04], .15, .025], [[0, 1.515, .10], .09, .035]], [0, 0, 1], '#4b2d1e', trunk, 10); m.tube([[[0, 1.20, -.34], .275, .30], [[0, 1.19, .02], .278, .305]], [0, 0, 1], '#7a3c2e', trunk, 14, false);
  for (const e of ['FL', 'FR', 'HL', 'HR']) { const q = LEG[e[0]], x = at['up' + e][0], F = e[0] === 'F', w = (c, X, y) => { const t = ss(1.14, .94, y), k = ss(q.kn + .07, q.kn - .07, y), a = ss(q.an + .05, q.an - .03, y); return [[I[F ? 'chest' : 'body'], 1 - t], [I['up' + e], t * (1 - k)], [I['lo' + e], t * k * (1 - a)], [I['ho' + e], t * k * a]]; }, z = q.z;
    m.tube([[[x, 1.12, z], F ? .085 : .105, F ? .12 : .17], [[x, .92, z], F ? .075 : .088, F ? .095 : .125], [[x, .72, z], .052, .062], [[x, q.kn, z + .02 * q.bend], .046, .054], [[x, .42, z], .033, .038], [[x, .22, z], .033, .038]], [0, -1, 0], coat, w, 8); m.tube([[[x, .24, z], .034, .039], [[x, .10, z + .02], .038, .046], [[x, 0, z + .035], .056, .066]], [0, -1, 0], dark, w, 8); }
  const a = wrap(T, m, bones, B.body, 'procedural-horse'); a.animations = [horseClip(T, B, at, 'gallop', .5, 4.5, .24, { FL: .52, FR: .40, HL: .12, HR: 0 }, .30), horseClip(T, B, at, 'walk', 1.1, 1.8, .62, { FL: .25, FR: .75, HL: 0, HR: .5 }, .10), horseClip(T, B, at, 'idle', 4, 0, 1, { FL: 0, FR: 0, HL: 0, HR: 0 }, 0)]; return a;
}
/* 네 발의 디딤 차례. S 한 바퀴에 나아가는 거리 */
function horseClip(T, B, at, name, dur, S, duty, ph, lift) {
  const n = Math.max(12, Math.round(dur * 30)), t = [], tr = {}, E = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), put = (k, q) => { (tr[k] = tr[k] || []).push(q.x, q.y, q.z, q.w); }, pos = [], run = name === 'gallop', idle = !S, L = S * duty;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = TAU * u; t.push(u * dur); const pitch = run ? .085 * Math.sin(a + .9) : 0, y = run ? .07 * Math.sin(a - .9) - .04 : idle ? 0 : .012 * Math.cos(2 * a) - .012; pos.push(at.body[0], at.body[1] + y, at.body[2]);
    const qb = E(pitch, 0, 0), qc = E(run ? -.10 * Math.sin(a + .3) : 0, 0, 0), cw = qb.clone().multiply(qc), pb = new T.Vector3(0, at.body[1] + y, at.body[2]), pc = new T.Vector3(...at.chest).sub(new T.Vector3(...at.body)).applyQuaternion(qb).add(pb); put('body', qb); put('chest', qc); put('neck', E(run ? .30 + .10 * Math.sin(a + 2.2) : idle ? .05 * Math.sin(a) : .05 * Math.cos(2 * a), idle ? .08 * Math.sin(a) : 0, 0)); put('head', E(run ? -.34 - .05 * Math.sin(a + 2.2) : 0, 0, 0)); put('tail', E(run ? .75 + .12 * Math.sin(a) : .05 * Math.sin(a * 2), 0, .06 * Math.sin(a)));
    for (const e of ['FL', 'FR', 'HL', 'HR']) {
      const q = LEG[e[0]], F = e[0] === 'F', o = F ? cw : qb, top = new T.Vector3(...at['up' + e]).sub(new T.Vector3(...at[F ? 'chest' : 'body'])).applyQuaternion(o).add(F ? pc : pb), v = (u + 1 - ph[e]) % 1, c = F ? .46 : .42; let z, h = 0, hoof = 0;
      if (idle) z = 0; else if (v < duty) z = L * c * 1 - v / duty * L; else { const k = (v - duty) / (1 - duty), z0 = L * c, z1 = z0 - L, mm = -S * (1 - duty) * (run ? .35 : 1); z = z1 + (z0 - z1) * (3 * k * k - 2 * k * k * k) + mm * (k * (1 - k) * (1 - k) + k * k * (k - 1)); h = lift * Math.sin(Math.PI * Math.pow(k, .85)) * (F ? 1.15 : 1); hoof = (run ? 1.1 : .7) * Math.sin(Math.PI * Math.min(1, k * 1.25)); }
      const to = new T.Vector3(at['ho' + e][0], q.an + h, q.z + z), l1 = q.top - q.kn, l2 = q.kn - q.an, d = to.clone().sub(top); let D = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, l1 * l1 - x * x)), nn = new T.Vector3(0, 0, q.bend); nn.addScaledVector(d, -nn.dot(d)).normalize(); const kn = top.clone().addScaledVector(d, x).addScaledVector(nn, hh), end = top.clone().addScaledVector(d, D), dn = new T.Vector3(0, -1, 0), qu = new T.Quaternion().setFromUnitVectors(dn, kn.clone().sub(top).normalize()), ql = new T.Quaternion().setFromUnitVectors(dn, end.sub(kn).normalize());
      put('up' + e, o.clone().invert().multiply(qu)); put('lo' + e, qu.clone().invert().multiply(ql)); put('ho' + e, ql.clone().invert().multiply(E(hoof, 0, 0)));
    }
  }
  const K = Object.keys(tr).map((k) => new T.QuaternionKeyframeTrack(B[k].name + '.quaternion', t, tr[k])); K.push(new T.VectorKeyframeTrack(B.body.name + '.position', t, pos)); return new T.AnimationClip(name, dur, K);
}

/* ── 손에 쥐는 것 ── 쥐는 자리가 원점, 가리키는 쪽이 +Z */
export function makeWeapon(T, kind) {
  const m = new Mold(T), w = () => [[0, 1]], Z = [0, 0, 1];
  if (kind === 'spear') { m.tube([[[0, 0, -.95], .014, .014], [[0, 0, 1.25], .012, .012]], Z, '#5b4029', w, 6); m.tube([[[0, 0, 1.22], .017, .017], [[0, 0, 1.30], .034, .010], [[0, 0, 1.50], .002, .002]], Z, '#a9adb2', w, 6); }
  else if (kind === 'rifle') { m.tube([[[0, -.055, -.46], .020, .052], [[0, -.03, -.16], .020, .036], [[0, 0, .05], .022, .028], [[0, .01, .48], .018, .022]], Z, '#5a3b23', w, 6); m.tube([[[0, .024, .0], .010, .010], [[0, .024, .66], .008, .008]], Z, '#2c2e31', w, 6); m.tube([[[0, .008, .62], .004, .014], [[0, .008, .90], .001, .002]], Z, '#a9adb2', w, 5); }
  else if (kind === 'sword') { m.tube([[[0, 0, -.09], .014, .014], [[0, 0, .07], .013, .013]], Z, '#3b2a1e', w, 6); m.tube([[[0, 0, .07], .012, .055], [[0, 0, .09], .012, .055]], Z, '#8d7443', w, 6); m.tube([[[0, 0, .09], .004, .024], [[0, .010, .45], .004, .023], [[0, .045, .78], .003, .018], [[0, .075, .92], .001, .002]], Z, '#b4b8bd', w, 6); }
  else return null;
  const g = m.geometry(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3, side: T.DoubleSide })); o.name = 'weapon-' + kind; return o;
}
/* 동작마다 손에 드는 것 */
export function weaponFor(slot, arm) { if (!arm || arm === 'none') return null; slot = slot.replace(/^ride:/, ''); if (slot === 'spear_thrust') return arm === 'rifle' ? 'rifle' : 'spear'; if (slot === 'sword_slash' || slot === 'cavalry_gallop_slash') return 'sword'; return arm; }
