/* 실제 범선 세 척: assets/literary-assets 의 피쿼드호 · 해적 갤리온 · 3단 노선을 물리로 움직이는 배로 바꾼다.
   원본 모형 파일은 고치지 않는다. 모형이 쌓일 때(Kit) 돛과 활대만 가로채서
     돛  → UsanPhysics.Cloth (원래 부푼 모양을 쉬는 모양으로 쓴다)
     활대 → 돛대마다 한 묶음. 바람 쪽으로 돌아간다(브레이스)
   로 나누고, 나머지 선체는 원본 그대로 쓴다. 좌표: +x 앞, +y 위, +z 우현 */
import * as T from '../literary-assets/vendor/three-r188/three.js';
import { Kit, V, M4, mix, clamp } from '../literary-assets/lib/geo.js';
import { paint } from '../literary-assets/lib/textures.js';
import { U, enhance, float } from '../literary-assets/lib/world.js';
import { Inst } from '../literary-assets/lib/fx.js';
import { NavalShip, Armor } from './naval-physics.js';

const P = window.UsanPhysics, TAU = Math.PI * 2, SAIL = new Set(['sail', 'sailOld', 'sailSkull', 'sailG', 'sailRust', 'sailStripe']), RY = new T.Matrix4().makeRotationY(-Math.PI / 2);

/* ───── 배마다 다른 값 ───── skin: 뱃전 곡면을 얻을 재질 이름. yaw: 원본 활대가 틀어진 각 */
const DEF = {
  pequod: { work: 'moby-dick', asset: 'pequod', L: 33, skin: 'hullDark', yaw: .22, masts: [10.2, -1.2, -11.0], mastR: .4, deck: (v, u) => v.top(u) - 1.12, board: 'hullPine',
    armor: { u0: .07, u1: .9, lift: .1, step: 1.5, board: .3 }, guns: [[.18, 0], [.34, 0], [.5, 0], [.66, 0], [.82, 0]].map(g => [g[0], v => mix(v.bot(g[0]), v.top(g[0]), .8) - .25, 1]),
    flags: [{ m: 1, w: 4.6, h: 2.5, mat: 'flagP', pole: 3.4 }, { m: 0, w: 5.4, h: .7, taper: .85, mat: 'black', pole: 1.4 }] },
  galleon: { work: 'treasure-island', asset: 'galleon', L: 42, skin: 'hullOak', yaw: .14, masts: [12.9, -.9, -12.4], mastR: .52, deck: (v, u) => u < .19 ? mix(9.7, 8.9, u / .2) : u < .36 ? mix(7.2, 6.3, u / .36) : u > .745 ? mix(6.1, 7.2, clamp((u - .74) / .23)) : v.top(u) - 1.35, board: 'hullOak',
    armor: { u0: .37, u1: .735, lift: .1, step: 1.5, board: .34 }, guns: [...Array.from({ length: 9 }, (_, i) => [mix(.17, .80, i / 8), () => 1.28, 1]), ...Array.from({ length: 8 }, (_, i) => [mix(.215, .765, i / 7), () => 2.78 + .35 * Math.pow(Math.abs(i / 7 * 2 - 1), 2), .9])],
    flags: [{ m: 1, w: 6.2, h: 3.8, mat: 'roger', pole: 4.6 }, { m: 0, w: 6.0, h: .8, taper: .85, mat: 'black', pole: 1.6 }] },
  trireme: { work: 'odyssey', asset: 'trireme', L: 36.8, skin: 'hullPine', yaw: null, masts: [1.84], mastR: .24, deck: () => 3.14, board: 'woodRed',
    armor: { u0: .17, u1: .86, lift: .02, step: 1.45, board: .3, half: () => 1.74, sheer: () => 3.08 }, guns: [],
    flags: [{ at: [1.84, 11.7, 0], w: 4.2, h: .75, taper: .8, mat: 'flagT', pole: 1.5 }, { at: [-16.6, 5.4, 0], w: 2.6, h: 1.5, mat: 'flagT', pole: 2.4 }] },
};
export const VESSELS = Object.keys(DEF);

/* ───── 원본 모형의 build 함수를 꺼낸다 ───── 배 말고 다른 것(고래, 섬, 보물상자)은 만들지 않는다 */
async function grab(d, mats, tier) {
  const mod = (await import(`../literary-assets/models/${d.work}.js`)).default; let got = null, no = () => {};
  mod.build({ mats, tier, root: new T.Group(), world: { lamp: no, hull: no }, T, V, U, float, glowList: [], glows: () => new T.Group(), n: () => 1, asset: (id, o) => { const a = new T.Object3D(); a.key = id; a.o = o; if (id === d.asset) got = o; return a; } });
  if (!got) throw new Error('모형 없음: ' + d.asset); return got;
}

/* ───── 돛과 활대를 가로채는 키트 ───── */
class ShipKit extends Kit {
  constructor(q, mats, d) { super(q, mats); this.d = d; this.sails = []; this.yards = new Map(); this.skin = null; this.lock = -1; }
  grid(mat, nu, nv, f, o = {}) {
    if (mat === this.d.skin && !this.skin && o.us) this.skin = f;
    if (SAIL.has(mat) && !o.wrapU && !o.wrapV && nu > 2 && nv > 2) { const m = this.m.clone(), v = V(0, 0, 0), F = (a, b) => { const p = f(a, b); v.set(p[0], p[1], p[2]).applyMatrix4(m); return [v.x, v.y, v.z]; }, s = { mat, f: F, uv: o.uv, near: [] }; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 16; j++) s.near.push(F(i / 20, j / 16)); this.sails.push(s); return this; }
    return super.grid(mat, nu, nv, f, o);
  }
  onSail(pts, r) { const s = this.sails[this.sails.length - 1]; if (!s || this.lock >= 0) return false; const v = V(0, 0, 0); return pts.every(p => { v.set(...(p.isVector3 ? [p.x, p.y, p.z] : p)).applyMatrix4(this.m); return s.near.some(q => (q[0] - v.x) ** 2 + (q[1] - v.y) ** 2 + (q[2] - v.z) ** 2 < r * r); }); }
  /* 돛 위에 얹힌 밧줄 테두리와 고리는 천과 함께 움직일 수 없으므로 뺀다. 테두리는 천의 정점 색으로 그린다 */
  tube(mat, pts, r, side, o) { if (mat === 'rope' && this.onSail(pts, .62)) return this; return super.tube(mat, pts, r, side, o); }
  torus(mat, R, r, seg, side, o) { if (mat === 'brass' && R < .08 && this.onSail([[0, 0, 0]], .5)) return this; return super.torus(mat, R, r, seg, side, o); }
  push(m) {
    const e = m.elements; if (this.d.yaw != null && this.lock < 0 && this.stack.length === 0 && Math.abs(e[8] - Math.sin(this.d.yaw)) < 1e-6 && e[14] === 0 && e[13] > 6) { let k = 0; this.d.masts.forEach((x, i) => { if (Math.abs(x - e[12]) < Math.abs(this.d.masts[k] - e[12])) k = i; }); if (!this.yards.has(k)) this.yards.set(k, new Map()); this.keep = this.b; this.b = this.yards.get(k); super.push(m); this.lock = this.stack.length; return this; }
    return super.push(m);
  }
  pop() { super.pop(); if (this.lock >= 0 && this.stack.length < this.lock) { this.b = this.keep; this.lock = -1; } return this; }
}

/* ───── 포탄 구멍 ───── 배마다 여덟 개까지. 널이 뜯긴 자리는 어둡고, 둘레는 부러진 나무의 밝은 결이 드러난다 */
const HOLE = fr => fr.replace('#include <common>', '#include <common>\nuniform vec4 uHole[8];').replace('#include <map_fragment>', `#include <map_fragment>
  float hCut=0.,hRim=0.; for(int i=0;i<8;i++){ vec4 h=uHole[i]; if(h.w<=0.) continue; vec3 q=vOP-h.xyz; float l=length(q*vec3(.72,1.,.8)); if(l>h.w*2.6) continue; float n=texture2D(uNoise,vec2(vOP.x*.055,vOP.y*.52)+h.xy*.31).a-.5, n2=texture2D(uNoise,vOP.xy*.16+h.xy).b-.5; float e=l/h.w+n*1.1+n2*.5; hCut=max(hCut,1.-smoothstep(.80,.90,e)); hRim=max(hRim,1.-smoothstep(.95,1.75,e)); }
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.30,.15)*(.6+.8*texture2D(uNoise,vec2(vOP.x*.09,vOP.y*1.1)).a),hRim*.82); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.005,.004),hCut);`);

const q0 = new T.Matrix4(), q1 = new T.Matrix4(), q2 = new T.Matrix4(), v0 = V(0, 0, 0), WHITE = new T.Color(1, 1, 1), tint = new T.Color();
/* 낱장 재질: 배 기준 좌표를 따로 받아 해진 구멍의 무늬가 천에 붙어 있게 한다 */
const CLOTHFX = { decl: 'attribute vec3 aRest;', pos: 'vOP=aRest;' };

export class Vessel {
  constructor(id, scene, mats, def, tier) {
    const d = this.d = DEF[id], q = [1, .5, .25][tier]; this.id = id; this.L = d.L; this.tier = tier; this.scene = scene; this.holes = { value: Array.from({ length: 8 }, () => new T.Vector4()) }; this.holeT = new Float32Array(8); this.hi = 0; this.smolder = [];
    const own = {}, mine = new Proxy(own, { get: (c, k) => typeof k === 'string' && /^(hull|paint|copper$)/.test(k) ? (c[k] ||= mats.variant(id + '_' + k, k, { uni: { uHole: this.holes }, frag: HOLE })) : mats[k] });
    const k = new ShipKit(q, mine, d); def.build(k); this.out = k.out || {}; const f = k.skin; this.face = f; this.extra(k);
    this.root = new T.Group(); this.root.matrixAutoUpdate = false; scene.add(this.root); const g = k.finish({ ao: def.ao }); this.root.add(g); this.tris = g.userData.tris;
    /* 활대 묶음 */
    this.braces = d.masts.map((x, i) => { const b = { x, a: 0, m: new T.Matrix4(), g: null }, y = k.yards.get(i); if (y) { const yk = new Kit(q, mine); yk.b = y; const yg = yk.finish({ ao: 0 }), w = new T.Group(); yg.position.x = -x; w.position.x = x; w.add(yg); this.root.add(w); b.g = w; this.tris += yg.userData.tris; } return b; });
    const parts = g.userData.parts; if (parts?.oar) { this.oar = new Inst(parts.oar, 170); this.row = new Inst(parts.rower, 62); }
    g.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
    this.sew(k.sails, mats, mine); this.fence(mine, mats);
    this.phys = null; this.hit = { side: 0, x: 0, y: 0, z: 0, u: 0 }; this.inv = new T.Matrix4(); this.n = 0;
  }
  /* 선체 곡면: 원본 함수 그대로. y 높이에서의 반폭 */
  top(u) { return this.face(clamp(u), 1)[1]; } bot(u) { return this.face(clamp(u), 0)[1]; }
  half(u, y) { u = clamp(u); const a = this.face(u, 0), b = this.face(u, 1); return this.face(u, y == null ? 1 : clamp((y - a[1]) / (b[1] - a[1])))[2]; }
  ux(u) { return -this.L / 2 + this.L * u; }

  /* 데모를 위해 더한 것: 깃대, 피쿼드호의 함포, 3단 노선의 노포 */
  extra(k) {
    const d = this.d; this.flagAt = d.flags.map(f => { const p = f.at || this.out['m' + f.m]; k.bar('woodDark', [p[0], p[1] - .5, p[2]], [p[0], p[1] + f.pole, p[2]], .07, .045, 7); k.at([p[0], p[1] + f.pole, p[2]], [0, 0, 0], 1, () => k.sphere('brass', .12, 8)); return [p[0], p[1] + f.pole - .12, p[2]]; });
    this.guns = d.guns.map(([u, y, s]) => { const Y = y(this); return { u, x: this.face(u, .5)[0], y: Y, z: this.half(u, Y), s }; });
    if (this.id === 'pequod') k.both(() => { for (const g of this.guns) { k.boxAt('dark', [g.x, g.y, g.z + .1], [.7, .6, .08]); k.push(M4([g.x, g.y - .02, g.z - .45], [Math.PI / 2, 0, 0], .92)); k.lathe('cannon', [[.19, 0], [.17, .6], [.14, 1.2], [.13, 1.5], [.18, 1.62], [.19, 1.72], [.08, 1.74], [.075, 1.3], [0, 1.28]], 14, { crease: 24 }); k.pop(); } });
    if (this.id === 'trireme') {
      const x = this.ux(.775), y = 3.16; this.eng = [x, y + 1.25, 0]; k.boxAt('woodDark', [x, y + .1, 0], [1.9, .16, 1.5]); for (const q of [-.7, .7]) for (const z of [-.55, .55]) k.bar('wood', [x + q, y + .15, z], [x, y + 1.05, z * .5], .06, .05, 6);
      k.boxAt('woodPale', [x, y + 1.1, -.1], [.3, .16, 2.9]); k.boxAt('wood', [x, y + 1.25, -1.1], [1.5, .5, .22]); for (const s of [-1, 1]) { k.at([x + s * .55, y + .98, -1.1], [0, 0, 0], 1, () => k.cyl('rope', .13, .13, .56, 10)); k.bar('wood', [x + s * .55, y + 1.26, -1.1], [x + s * 1.45, y + 1.26, -.45], .065, .04, 7); k.rope([x + s * 1.45, y + 1.26, -.45], [x, y + 1.26, .8], .02); } for (const s of [-1, 1]) k.at([x - .0, y + 1.1, .95], [0, s * .3, 0], 1, () => k.boxAt('bronze', [0, 0, 0], [.5, .1, .1]));
    }
  }

  /* ───── 돛과 깃발 ───── 같은 재질의 천은 정점 배열 하나를 나눠 쓴다(드로우콜 = 재질 수) */
  sew(sails, mats) {
    const d = this.d, hi = this.tier === 0, made = [], R = this.d.mastR; this.cloths = [];
    for (const s of sails) {
      const f = s.f, a = f(0, 0), b = f(1, 0), c = f(0, 1), e = f(1, 1), same = Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) < .05, sq = !same && Math.abs(a[1] - b[1]) < .4 && Math.abs(a[2] + b[2]) < 3.2 && Math.abs(a[2] - b[2]) > 3, w = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), nx = same ? (hi ? 10 : 7) : (hi ? 13 : 9), ny = same ? (hi ? 10 : 8) : (hi ? 10 : 7), o = f(.5, 0);
      let mi = -1; if (sq && d.yaw != null) { const mx = (a[0] + b[0]) / 2; d.masts.forEach((x, i) => { if (Math.abs(x - mx) < 3.5) mi = i; }); } const mx = mi >= 0 ? d.masts[mi] : sq && d.yaw == null ? d.masts[0] : null;
      const col = mx == null ? [] : [{ a: [mx - o[0], 1, 0], b: [mx - o[0], -Math.abs(c[1] - a[1]) - 2, 0], r: R, front: [1, 0, 0], deep: 9 }];
      const cl = new P.Cloth({ kind: 'sail', cols: nx, rows: ny, rest: (u, v) => { const p = f(u, v); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }, pin: (i, j, nx, ny) => j === 0 || (same ? j === ny - 1 : sq ? j === ny - 1 && (i === 0 || i === nx - 1) : j === ny - 1 || i === 0), colliders: col, slack: 1.015, iterations: 5, drag: 1.25, skin: .025, flutter: sq ? .17 : .22, wave: Math.max(3, w * .55), bend: .16, damp: 1.0, phase: made.length * 1.7 });
      made.push({ c: cl, o, mi, mat: s.mat, f, uv: s.uv, sail: true, same, r: Math.max(w, Math.abs(c[1] - a[1])) });
    }
    d.flags.forEach((fl, i) => { const c = P.Cloth.make('flag', { width: fl.w, height: fl.h, taper: fl.taper, cols: hi ? 15 : 11, rows: fl.taper ? 4 : hi ? 8 : 6, groundY: null, phase: i * 2.3, wave: fl.w * .6 }); made.push({ c, o: this.flagAt[i], mi: -1, mat: fl.mat, r: fl.w }); });
    const by = new Map(); for (const m of made) { if (!by.has(m.mat)) by.set(m.mat, []); by.get(m.mat).push(m); }
    this.sheets = []; for (const [name, list] of by) {
      let n = 0, ni = 0; for (const m of list) { n += m.c.n; ni += m.c.index.length; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rest = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Uint8Array(n * 4).fill(255), ix = new Uint16Array(ni); let at = 0, ai = 0;
      for (const m of list) {
        const c = m.c, N = c.n; pos.set(c.pos, at * 3); nor.set(c.nor, at * 3); c.pos = pos.subarray(at * 3, (at + N) * 3); c.nor = nor.subarray(at * 3, (at + N) * 3);
        for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) { const k = at + j * c.cols + i, u = i / (c.cols - 1), v = j / (c.rows - 1); for (let e = 0; e < 3; e++) rest[k * 3 + e] = c.rest[(j * c.cols + i) * 3 + e] + m.o[e]; if (!m.sail) { uv[k * 2] = u; uv[k * 2 + 1] = 1 - v; } else if (name === 'sailSkull') { uv[k * 2] = 1 - u; uv[k * 2 + 1] = 1 - v; } else { const r = m.uv(u, v, rest[k * 3], rest[k * 3 + 1], rest[k * 3 + 2]); uv[k * 2] = r[0]; uv[k * 2 + 1] = r[1]; } if (m.sail && (i === 0 || j === 0 || i === c.cols - 1 || j === c.rows - 1)) for (let e = 0; e < 3; e++) col[k * 4 + e] = 176; }
        for (let i = 0; i < c.index.length; i++) ix[ai++] = c.index[i] + at; at += N; this.cloths.push(m);
      }
      const g = new T.BufferGeometry(), A = (k, a, s, dyn, nrm) => { const b = new T.BufferAttribute(a, s, nrm); if (dyn) b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }; const sh = { p: A('position', pos, 3, 1), n: A('normal', nor, 3, 1) }; A('aRest', rest, 3); A('uv', uv, 2); A('color', col, 4, 0, true); g.setIndex(new T.BufferAttribute(ix, 1));
      const m = mats.variant(this.id + '_cloth_' + name, name, { ...CLOTHFX, sail: name === 'sailG' ? .5 : name === 'sailSkull' ? .36 : name[0] === 's' ? .4 : .3 }); m.side = T.DoubleSide; const me = new T.Mesh(g, m); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; this.scene.add(me); sh.mesh = me; this.sheets.push(sh);
    }
  }
  /* ───── 부서지는 난간널 ───── */
  fence(mine) {
    const d = this.d, a = d.armor, half = a.half || (u => this.half(u) + .06), sheer = a.sheer || (u => this.top(u));
    this.armor = new Armor({ L: d.L, u0: a.u0, u1: a.u1, lift: a.lift, step: a.step, board: a.board, x: u => this.ux(u), half, sheer, deck: u => d.deck(this, u) }, { max: this.tier ? 260 : 380, seed: 11 + d.L | 0 });
    const g = new T.BoxGeometry(1, 1, 1); g.setAttribute('color', new T.BufferAttribute(new Float32Array(72).fill(1), 3)); const m = this.boards = new T.InstancedMesh(g, mine[d.board], this.armor.d.max); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < this.armor.d.max; i++) { const t = this.armor.d.tint[i] || 1; m.setColorAt(i, tint.setRGB(t * .95, t * .9, t * .84)); } this.root.add(m); this.drawFence(true);
  }
  drawFence(force) { const d = this.armor.d; if (!force && !d.dirty && !this.growing) return; d.dirty = false; const m = this.boards, a = m.instanceMatrix.array, g = this.armor.grow; m.count = d.writeMatrices(1, a); this.growing = false; for (let i = 0; i < d.built; i++) if (g[i] < 1) { this.growing = true; const s = Math.max(.001, g[i]); for (let k = 0; k < 11; k++) a[i * 16 + k] *= s; } m.instanceMatrix.needsUpdate = true; }

  /* ───── 바다에 띄우기 ───── */
  launch(o) { this.phys = new NavalShip(this.id, o); return this.phys; }
  pose() { this.phys.writeMatrix(this.root.matrix.elements); this.root.matrix.multiply(RY); this.root.matrixWorldNeedsUpdate = true; this.inv.copy(this.root.matrix).invert(); }
  /* 배 기준 → 세상 */
  at(x, y, z, o = V(0, 0, 0)) { return o.set(x, y, z).applyMatrix4(this.root.matrix); }
  dir(x, y, z, o = V(0, 0, 0)) { return o.set(x, y, z).transformDirection(this.root.matrix); }
  /* 포탄이 선체 안에 들어왔는가 */
  inside(x, y, z) { const s = this.phys, dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > this.L * this.L * .3) return null; v0.set(x, y, z).applyMatrix4(this.inv); const u = v0.x / this.L + .5; if (u < .02 || u > .985 || v0.y < -.8) return null; const top = (this.id === 'galleon' && (u < .36 || u > .745) ? this.d.deck(this, u) : this.id === 'trireme' ? 3.1 : this.top(u)) + .75; if (v0.y > top) return null; const w = this.id === 'trireme' ? Math.max(this.half(u, v0.y), v0.y > 1.3 ? 1.9 : 0) : this.half(u, v0.y); if (Math.abs(v0.z) > w) return null; const h = this.hit; h.u = u; h.x = v0.x; h.y = v0.y; h.z = v0.z; h.w = w; h.side = v0.z < 0 ? -1 : 1; h.top = top; return h; }
  onDeck(x, y, z) { const s = this.phys, dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > this.L * this.L * .25) return null; v0.set(x, y, z).applyMatrix4(this.inv); const u = v0.x / this.L + .5; if (u < .05 || u > .95) return null; const Y = this.d.deck(this, u); if (v0.y > Y || v0.y < Y - 1.2 || Math.abs(v0.z) > this.armor.g.half(u) - .3) return null; return { id: this.idx, x: v0.x, y: Y, z: v0.z }; }
  puncture(h, r) { const i = this.hi; this.hi = (i + 1) % 8; this.holes.value[i].set(h.x, h.y, h.side * h.w, r); this.holeT[i] = r; this.smolder.unshift({ x: h.x, y: h.y, z: h.side * h.w, t: 9 }); if (this.smolder.length > 3) this.smolder.length = 3; }

  /* 활대 돌리기 · 천 · 노 · 난간널 */
  step(dt, wind, far, leave, t) {
    const s = this.phys, fx = Math.sin(s.heading), fz = Math.cos(s.heading), wx = wind.x * fx + wind.z * fz, wz = -wind.x * fz + wind.z * fx, want = clamp(Math.atan2(-wz, wx) * .55, -.62, .62);
    for (const b of this.braces) { b.a += (want - b.a) * Math.min(1, dt * .5); if (b.g) b.g.rotation.y = b.a - this.d.yaw; if (this.d.yaw != null) { q0.makeTranslation(b.x, 0, 0); q1.makeRotationY(b.a - this.d.yaw); b.m.multiplyMatrices(this.root.matrix, q0).multiply(q1).multiply(q0.makeTranslation(-b.x, 0, 0)); } }
    this.n++; for (let i = 0; i < this.cloths.length; i++) { const c = this.cloths[i]; q2.copy(c.mi >= 0 ? this.braces[c.mi].m : this.root.matrix).multiply(q0.makeTranslation(c.o[0], c.o[1], c.o[2])); c.c.setMatrix(q2.elements); if (far && ((i + this.n) & 1)) c.c.ride(); else { c.c.step(far ? dt * 2 : dt, wind, far); if (c.same) { const n = c.c.nor, w = c.c.cols * 3, e = n.length; n.copyWithin(e - w, e - 2 * w, e - w); } } }   /* 세모돛의 한 점으로 모이는 줄은 법선이 없으므로 바로 윗줄의 것을 쓴다 */
    for (const h of this.sheets) { h.p.needsUpdate = true; h.n.needsUpdate = true; }
    this.armor.step(dt, leave); this.drawFence();
    /* 수리가 시작되면 구멍도 널로 메운다 */
    if (this.armor.repairs !== this.rep) { if (this.rep != null) this.mend = 3; this.rep = this.armor.repairs; } if (this.mend > 0) { this.mend -= dt; for (let i = 0; i < 8; i++) this.holes.value[i].w = this.holeT[i] * Math.max(0, this.mend / 3); if (this.mend <= 0) this.holeT.fill(0); }
    if (this.oar) this.pull(t, s);
  }
  /* 노 170개: 원본 쇼케이스의 젓는 식 그대로 */
  pull(t, s) {
    const a = t * 2.1, c = Math.sin(a), l = Math.cos(a), HL = this.L, sweep = c * .38, lift = l * .10; let n = 0, m = 0;
    for (const [N, u0, u1, y, z, len, th] of [[31, .155, .845, 1.78, 2.62, 4.5, 1], [27, .19, .80, 1.2, 2.2, 4.3, 0], [27, .2, .79, .66, 1.93, 4.05, 0]]) for (let i = 0; i < N; i++) {
      const u = mix(u0, u1, i / (N - 1)), x = -HL / 2 + HL * u, e = th ? .22 * Math.pow((u - .5) * 2, 2) : 0, zz = th ? z : z * (.90 + .1 * Math.sin(Math.PI * clamp((u - .1) / .85))) - .22, Y = y + e, w = .05 * Math.sin(i * 1.7 + y * 9);
      for (const q of [1, -1]) { const sea = -.3 + q * Math.sin(s.roll) * 3.4, down = Math.asin(clamp((Y - sea) / (len * .93), -.9, .9)); E.set(q > 0 ? down - lift - w * .4 : Math.PI - down + lift + w * .4, q * (sweep + w), 0, 'YXZ'); this.oar.set(n++, MX.compose(v0.set(x, Y, q * zz), QT.setFromEuler(E), ONE)); if (th) { E.set(0, 0, c * .26 + w); this.row.set(m++, MX.compose(v0.set(x + .55, 1.62 + e * .8, q * 1.42), QT.setFromEuler(E), ONE)); } }
    }
    this.oar.done(); this.row.done(); this.stroke = l;
  }
}
const E = new T.Euler(), QT = new T.Quaternion(), MX = new T.Matrix4(), ONE = V(1, 1, 1);

/* 깃발 그림: 직접 그린 도안. 실제 나라 깃발이 아니다 */
function flags(mats) {
  const weave = (g, w, h) => { g.globalAlpha = .05; for (let i = 0; i < w; i += 2) { g.fillStyle = i % 4 ? '#000' : '#fff'; g.fillRect(i, 0, 1, h); } g.globalAlpha = 1; };
  const add = (n, t) => mats.add(n, enhance(new T.MeshStandardMaterial({ map: t, roughness: .9, side: T.DoubleSide }), { sail: .3 }));
  add('flagP', paint(512, 280, (g, w, h) => { g.fillStyle = '#1d3a5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6dcc4'; g.fillRect(0, h * .8, w, h * .09); g.translate(w * .5, h * .42); g.beginPath(); g.moveTo(0, 88); g.bezierCurveTo(-10, 40, -16, 20, -34, 4); g.bezierCurveTo(-74, 2, -106, -22, -122, -62); g.bezierCurveTo(-84, -58, -36, -58, 0, -26); g.bezierCurveTo(36, -58, 84, -58, 122, -62); g.bezierCurveTo(106, -22, 74, 2, 34, 4); g.bezierCurveTo(16, 20, 10, 40, 0, 88); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); weave(g, w, h); }, 4));
  add('flagT', paint(256, 128, (g, w, h) => { g.fillStyle = '#8c2a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8b25a'; g.fillRect(0, h * .1, w, h * .1); g.fillRect(0, h * .8, w, h * .1); weave(g, w, h); }, 4));
}
export async function buildFleet(scene, mats, tier, onP) {
  const defs = {}; let n = 0; for (const id of VESSELS) { defs[id] = await grab(DEF[id], mats, tier); await onP(.08 + .22 * ++n / 3); } flags(mats);
  const out = []; for (const id of VESSELS) { const v = new Vessel(id, scene, mats, defs[id], tier); v.idx = out.length; out.push(v); await onP(.3 + .6 * out.length / 3); } return out;
}
