/* 로마 콜로세움 상공 — 189 × 156 m 타원, 바깥벽 48.5 m, 층마다 아치 80개(값은 assets/wordbook/world-architecture-3d.json 과 같다). 1 단위 = 1 m */
import * as THREE from 'three';
import { ROOT, picture, sky, tile, rg, soft, sweep, merge, mat4, instanced, deck, rng, fbm, lerp, ss } from '../kit.js';

const A = 94.5, B = 78, a0 = 41.5, b0 = 24, N = 80;
const SUN = new THREE.Vector3(-.50, .70, -.42).normalize();

export async function build({ low }) {
  const g = new THREE.Group(), r = rng(80), seg = low ? 160 : 240;
  const [pano, stoneC, stoneN, sandC, plaster, tileC] = await Promise.all([picture(ROOT + 'assets/war-engine/tex/sky-day.webp'), soft('c3', .17, .42), tile('n3', .17, false), soft('c6', .3, .5), tile('c5', .5), soft('c4', .6, .6)]);
  g.add(sky(pano, { rot: 0, gain: .92, tint: [1.02, 1.0, .96], low: [.50, .575, .65] }));
  const fog = new THREE.FogExp2(new THREE.Color(.50, .575, .65), .00038);
  const sun = new THREE.DirectionalLight(new THREE.Color(1, .90, .74), 3.5); sun.position.copy(SUN).multiplyScalar(420); sun.castShadow = true;
  { const c = sun.shadow.camera; c.left = c.bottom = -165; c.right = c.top = 165; c.near = 100; c.far = 800; sun.shadow.mapSize.setScalar(low ? 2048 : 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25; }
  g.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(.62, .74, .95), new THREE.Color(.66, .52, .38), 1.5));

  /* 석회화(트래버틴) */
  const stone = rg(new THREE.MeshStandardMaterial({ map: stoneC, normalMap: stoneN, normalScale: new THREE.Vector2(.5, .5), color: new THREE.Color(2.15, 1.86, 1.44), vertexColors: true, roughness: .92 }));
  const add = (geo, m = stone, sh = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = sh; g.add(o); return o; };

  /* 타원 둘레를 같은 길이로 80칸 */
  const T = []; { const M = 7200, L = [0]; for (let i = 1; i <= M; i++) { const u = (i - 1) / M * 2 * Math.PI, v = i / M * 2 * Math.PI; L.push(L[i - 1] + Math.hypot(A * (Math.cos(v) - Math.cos(u)), B * (Math.sin(v) - Math.sin(u)))); } for (let i = 0, k = 0; i <= N * 2; i++) { const t = L[M] * i / (N * 2); while (L[k] < t) k++; T.push(k / M * 2 * Math.PI); } }
  const at = (t, off = 0) => { let nx = Math.cos(t) / A, nz = Math.sin(t) / B; const l = Math.hypot(nx, nz); nx /= l; nz /= l; return { x: A * Math.cos(t) + nx * off, z: B * Math.sin(t) + nz * off, ry: Math.atan2(nx, nz) }; };
  const bays = T.slice(0, N * 2).filter((_, i) => i % 2), piers = T.slice(0, N * 2).filter((_, i) => !(i % 2)), W = 6.86;

  /* 아치 한 칸. 세 층의 높이가 조금씩 다르다 */
  const LV = [[0, 12.6, 7.3], [13.2, 24.4, 6.6], [25.0, 36.0, 6.4]];
  for (const [y0, y1, sp] of LV) {
    const w = W / 2 + .04, o = 2.12, h = y1 - y0, s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-o, 0); s.lineTo(-o, sp); s.absarc(0, sp, o, Math.PI, 0, true); s.lineTo(o, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(-w, h); s.closePath();
    const body = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false, curveSegments: 9 }); body.translate(0, 0, -2.6);
    const ring = new THREE.Shape(); ring.absarc(0, 0, o + .52, 0, Math.PI, false); ring.absarc(0, 0, o, Math.PI, 0, true); const arch = new THREE.ExtrudeGeometry(ring, { depth: .16, bevelEnabled: false, curveSegments: 9 }); arch.translate(0, sp, 0);
    const im = new THREE.BoxGeometry(W - 2 * o + .1, .42, .22); im.translate(-W / 2, sp - .1, .1);
    g.add(instanced(merge([{ g: body, color: [.94, .94, .94] }, { g: arch }, { g: im }]), stone, bays.map(t => { const p = at(t); return mat4(p.x, y0, p.z, p.ry); })));
    /* 반기둥 */
    const H = h - .2, col = merge([{ g: new THREE.CylinderGeometry(.56, .66, H - 1.5, 12, 1).translate(0, H / 2, 0) }, { g: new THREE.BoxGeometry(1.5, .75, 1.1).translate(0, .37, 0) }, { g: new THREE.CylinderGeometry(.86, .58, .7, 12).translate(0, H - .5, 0) }, { g: new THREE.BoxGeometry(1.6, .3, 1.3).translate(0, H, 0) }]);
    g.add(instanced(col, stone, piers.map(t => { const p = at(t, .28); return mat4(p.x, y0, p.z, p.ry); })));
  }
  /* 층 사이의 띠와 맨 위층 벽(안팎) */
  const e = d => [A + d, B + d];
  add(sweep([[...e(.1), 12.4], [...e(.5), 12.5], [...e(.55), 13.0], [...e(1.15), 13.3], [...e(1.2), 13.6], [...e(-2.6), 13.62]], seg));
  add(sweep([[...e(.1), 24.2], [...e(.5), 24.3], [...e(.55), 24.8], [...e(1.15), 25.1], [...e(1.2), 25.4], [...e(-2.6), 25.42]], seg));
  add(sweep([[...e(.1), 35.8], [...e(.5), 35.9], [...e(.55), 36.4], [...e(1.15), 36.7], [...e(1.2), 37.0], [...e(.0), 37.05], [...e(0), 47.2], [...e(.5), 47.4], [...e(1.0), 47.9], [...e(1.05), 48.4], [...e(.9), 48.5], [...e(-2.2), 48.5], [...e(-2.2), 39.4, .86]], seg));
  g.add(instanced(merge([{ g: new THREE.BoxGeometry(1.25, 9.6, .5).translate(0, 4.8, 0) }, { g: new THREE.BoxGeometry(1.5, .7, .7).translate(0, 9.7, 0) }]), stone, piers.map(t => { const p = at(t, .12); return mat4(p.x, 37.1, p.z, p.ry); })));
  /* 차일 기둥 받침과 기둥 */
  { const q = [], m = []; for (const t of bays) for (const d of [-.0265, 0, .0265]) { const p = at(t + d, .62); q.push(mat4(p.x, 43.6, p.z, p.ry)); const z = at(t + d, .95); m.push(mat4(z.x, 48.2, z.z, z.ry)); } g.add(instanced(merge([{ g: new THREE.BoxGeometry(.5, .8, 1.1) }]), stone, q)); g.add(instanced(merge([{ g: new THREE.CylinderGeometry(.13, .17, 9, 6), color: [.34, .24, .16] }]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), m)); }
  /* 창: 한 칸 건너 하나 */
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(.045, .036, .028), roughness: 1 });
  g.add(instanced(new THREE.BoxGeometry(1.5, 2.1, .3), dark, bays.filter((_, i) => i % 2).map(t => { const p = at(t, 0); return mat4(p.x, 41.2, p.z, p.ry); })));
  /* 아치 안쪽의 회랑: 뒷벽은 어둡고 바닥이 층마다 있다 */
  const inn = d => [A - d, B - d];
  add(sweep([[...inn(7.2), 0, .50], [...inn(7.2), 12.2, .34], null, [...inn(2.4), 13.0, .8], [...inn(7.2), 13.0, .5], [...inn(7.2), 24, .30], null, [...inn(2.4), 24.9, .8], [...inn(7.2), 24.9, .5], [...inn(7.2), 36, .28]], seg));
  add(sweep([[...inn(7.2), 12.3, .3], [...inn(2.4), 12.3, .5], null, [...inn(7.2), 24.1, .3], [...inn(2.4), 24.1, .5], null, [...inn(7.2), 35.9, .28], [...inn(2.4), 35.9, .5]], seg));

  /* 관람석. 바깥에서 경기장 쪽으로 내려간다. 16칸마다 통로 */
  const q = (s, y, c) => [lerp(a0, A, s), lerp(b0, B, s), y, c], rows = (s1, s0, y1, y0, n, c = 1) => { const L = []; for (let i = 0; i < n; i++) { const u = lerp(s1, s0, i / n), v = lerp(s1, s0, (i + 1) / n), y = lerp(y1, y0, i / n), w = lerp(y1, y0, (i + 1) / n); L.push(q(u, y, c), q(v, y, c * .97), q(v, w, c * .74)); } return L; };
  const aisle = low ? 10 : 15, shade = i => i % aisle === 0 ? .64 : (i + Math.floor(aisle / 2)) % aisle === 0 ? .9 : 1;
  const k = low ? .6 : 1;
  add(sweep([q(.965, 39.5, .8), q(.84, 39.5, .95), ...rows(.84, .655, 39.2, 31.6, Math.round(13 * k), .93)], seg, { shade }));
  add(sweep([q(.655, 31.6), q(.632, 31.6), q(.632, 27.2, .82), q(.60, 27.2), ...rows(.60, .37, 27, 14.6, Math.round(19 * k))], seg, { shade }));
  add(sweep([q(.37, 14.6), q(.345, 14.6), q(.345, 12.2, .82), q(.325, 12.2), ...rows(.325, .085, 12, 4.6, Math.round(14 * k), 1.06)], seg, { shade }));
  const marble = new THREE.MeshStandardMaterial({ map: await soft('c5', .2, .22), color: new THREE.Color(1.9, 1.78, 1.58), vertexColors: true, roughness: .55 });
  add(sweep([q(.085, 4.6), q(.02, 4.3), q(.02, 5.2, .95), q(0, 5.2, 1.1), q(0, 4.6, .9), q(0, 1.0, .9), q(0, 1.0, .42), q(0, 0, .42)], seg), marble);
  /* 관람석 출입구 */
  { const box = merge([{ g: new THREE.BoxGeometry(2.7, 3.1, 1.3), color: [.95, .95, .95] }]), door = new THREE.BoxGeometry(1.6, 2.4, .2), P = [], D = [], put = (s, y, n, off) => { for (let i = 0; i < n; i++) { const t = (i + off) / n * Math.PI * 2, x = lerp(a0, A, s) * Math.cos(t), z = lerp(b0, B, s) * Math.sin(t), ry = Math.atan2(-x / (A * A), -z / (B * B)); P.push(mat4(x, y + 1.3, z, ry)); D.push(mat4(x + Math.sin(ry) * .62, y + 1.15, z + Math.cos(ry) * .62, ry)); } }; put(.50, 21.6, 32, .5); put(.22, 8.6, 16, .5); put(.645, 28, 40, .25); g.add(instanced(box, stone, P), instanced(door, dark, D)); }
  /* 맨 위 회랑의 기둥과 지붕 */
  { const P = []; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; P.push(mat4(lerp(a0, A, .852) * Math.cos(t), 39.5, lerp(b0, B, .852) * Math.sin(t), -t)); } g.add(instanced(merge([{ g: new THREE.CylinderGeometry(.34, .4, 5.6, 10).translate(0, 2.8, 0), color: [1.05, 1.03, 1] }, { g: new THREE.BoxGeometry(1.05, .4, 1.05).translate(0, 5.8, 0) }, { g: new THREE.BoxGeometry(1.05, .3, 1.05).translate(0, .15, 0) }]), marble, P)); add(sweep([[...inn(2.2), 47.3, .8], [lerp(a0, A, .835), lerp(b0, B, .835), 46.2, .8], [lerp(a0, A, .835), lerp(b0, B, .835), 45.5, .6]], seg), new THREE.MeshStandardMaterial({ map: tileC, color: new THREE.Color(1.3, .95, .8), vertexColors: true, roughness: .95 })); }
  /* 나무 바닥 위의 모래 */
  { const f = new THREE.CircleGeometry(1, 96); f.rotateX(-Math.PI / 2); const p = f.attributes.position, u = f.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * (a0 + .1), z = p.getZ(i) * (b0 + .1); p.setXYZ(i, x, 0, z); u.setXY(i, x, z); } add(f, new THREE.MeshStandardMaterial({ map: sandC, color: new THREE.Color(1.95, 1.65, 1.15), roughness: 1 })).castShadow = false; const L = []; for (const x of [-28, -14, 14, 28]) for (const z of [-9, 9]) L.push(mat4(x, .015, z)); const t = instanced(new THREE.BoxGeometry(2.6, .03, 2.6), new THREE.MeshStandardMaterial({ map: await tile('c2', .4), color: new THREE.Color(.9, .7, .5), roughness: .9 }), L); t.castShadow = false; g.add(t); }

  /* 둘레의 포장과 땅 */
  const ground = new THREE.CircleGeometry(3800, 96, 0, Math.PI * 2); ground.rotateX(-Math.PI / 2); { const p = ground.attributes.position, u = ground.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); }
  const earth = await soft('c6', .012, .6); add(ground, new THREE.MeshStandardMaterial({ map: earth, color: new THREE.Color(.80, .74, .56), roughness: 1 })).position.y = -.5; 
  const pave = await soft('c3', .12, .4); add(sweep([[A + 44, B + 44, -.45, .9], [A + 43.6, B + 43.6, 0, .9], [A + 20, B + 20, 0], [A - 3, B - 3, 0, .8]], 120, { uv: 1 }), new THREE.MeshStandardMaterial({ map: pave, color: new THREE.Color(1.5, 1.36, 1.12), vertexColors: true, roughness: .95 })).castShadow = false;

  /* 둘레의 집과 소나무: 블록을 나눠 놓는다. 특정 건물을 본뜬 것이 아니다 */
  const wall = [], wc = [], roof = [], rc = [], tree = [], tc = [], step = low ? 31 : 23.5, far = low ? 620 : 860;
  for (let gx = -far; gx <= far; gx += step) for (let gz = -far; gz <= far; gz += step) {
    const d = Math.hypot(gx, gz), rot = .35 * Math.sin(gx * .0031 + 1) + .3 * Math.sin(gz * .0037), x = gx + (r() - .5) * 7, z = gz + (r() - .5) * 7, el = Math.hypot(x / (A + 58), z / (B + 58)), street = Math.abs(((gx + 30 + far) / step) % 6 - 3) < .55 || Math.abs(((gz + far) / step) % 7 - 3) < .55;
    if (el < 1 || d > far) continue; const p = fbm(x * .006 + 9, z * .006 + 4, 3), keep = (1 - ss(far * .55, far, d)) * (.66 + .6 * p);
    if (!street && r() < keep) { const w = 11 + r() * 11, l = 11 + r() * 12, h = 6 + Math.pow(r(), 1.6) * 13, ry = rot + (r() < .5 ? 0 : Math.PI / 2); wall.push(mat4(x, h / 2 - .5, z, ry, w, h, l)); const t = .72 + r() * .35; wc.push(new THREE.Color(t * (1 + r() * .1), t * (.88 + r() * .08), t * (.70 + r() * .12))); roof.push(mat4(x, h - .5, z, ry, w * 1.06, 1.6 + r() * 1.5, l * 1.05)); const q = .65 + r() * .5; rc.push(new THREE.Color(q, q * .9, q * .85)); }
    else if (r() < .55 * p + .12) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) { const s = .75 + r() * .7; tree.push(mat4(x + (r() - .5) * 20, -.5, z + (r() - .5) * 20, r() * 6, s, s * (.85 + r() * .4), s)); const q = .6 + r() * .6; tc.push(new THREE.Color(q, q * (1 + r() * .15), q * .9)); }
  }
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8d2c8'; x.fillRect(0, 0, 128, 128); const q = rng(5); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${q() < .5 ? '90,70,50' : '255,248,235'},${q() * .10})`; x.fillRect(q() * 128, q() * 128, 4 + q() * 26, 2 + q() * 14); } for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { x.fillStyle = j === 3 ? '#4a3524' : '#3b2c20'; x.fillRect(9 + i * 24, 12 + j * 30, j === 3 ? 13 : 8, j === 3 ? 22 : 13); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const w = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), wall, wc); w.receiveShadow = false; w.castShadow = false; g.add(w);
    const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]), pr = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); pr.translate(0, 0, -.5); const u = pr.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * 4); const o = instanced(pr, new THREE.MeshStandardMaterial({ map: tileC.clone(), color: new THREE.Color(1.9, 1.15, .85), roughness: .95 }), roof, rc); o.castShadow = o.receiveShadow = false; g.add(o); }
  { const cap = new THREE.IcosahedronGeometry(1, 2), p = cap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .78 + .5 * fbm(x * 3.2 + 7, z * 3.2 + y * 2.4, 3); p.setXYZ(i, x * 4.6 * k, y * (y > 0 ? 1.7 : .8) * k + 9.4, z * 4.6 * k); } cap.computeVertexNormals(); const t = instanced(merge([{ g: cap, color: [.085, .125, .05] }, { g: new THREE.CylinderGeometry(.22, .38, 9, 6).translate(0, 4.5, 0), color: [.20, .14, .10] }]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), tree, tc); t.castShadow = t.receiveShadow = false; g.add(t); }
  /* 먼 언덕 */
  { const P = [], C = [], I = [], n = 180, m = 7; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, d = 950 + j * 400, h = ss(0, 3, j) * (150 * fbm(Math.cos(t) * 2.1 + 5, Math.sin(t) * 2.1 + j * .35 + 5, 4) - 48); P.push(Math.cos(t) * d, Math.max(-1, h), Math.sin(t) * d); const k = .8 + .5 * fbm(t * 9, j * 2, 3); C.push(.19 * k, .21 * k, .11 * k); if (i < n && j < m) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); h.setIndex(I); h.computeVertexNormals(); add(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), false); }

  /* 전망 발판 둘. 허공에서도 발밑에 단단한 바닥과 난간이 보인다 */
  const D1 = [-92, 78, -88], D2 = [-58, 60, 48], R1 = 5, R2 = 4.4;
  for (const [p, R] of [[D1, R1], [D2, R2]]) { const d = await deck(R); d.traverse(o => { o.castShadow = false; }); d.position.set(p[0], p[1], p[2]); g.add(d); }
  const face = (x, z, tx = 0, tz = 0) => Math.atan2(-(tx - x), -(tz - z));
  const edge = (p, k) => { const l = Math.hypot(p[0], p[2]); return [p[0] - p[0] / l * k, p[1], p[2] - p[2] / l * k]; };
  return {
    group: g, fog, exposure: .92, still: true, shadow: sun,
    areas: [{ x: D1[0], z: D1[2], r: R1 - .55, y: D1[1] }, { x: D2[0], z: D2[2], r: R2 - .55, y: D2[1] }, { x: 0, z: 0, a: a0 - 1.5, b: b0 - 1.5, y: 0 }, { x: 0, z: 0, a: A + 42, b: B + 42, in: [A + 2.4, B + 2.4], y: 0 }],
    pads: [
      { id: 'high', p: edge(D1, 3.7), yaw: face(D1[0], D1[2]), pitch: -.5 },
      { id: 'rim', p: edge(D2, 3.2), yaw: face(D2[0], D2[2], 20, -10), pitch: -.55 },
      { id: 'arena', p: [-22, 0, 5], yaw: face(-22, 5, 30, 24), pitch: .12 },
      { id: 'street', p: [-120, 0, -62], yaw: face(-120, -62, -40, -18), pitch: .2 }
    ]
  };
}
