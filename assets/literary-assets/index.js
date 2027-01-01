/* 퍼블릭 도메인 명작 6선 3D 에셋 묶음. 쓰는 법은 README.md */
import * as T from './vendor/three-r188/three.js';
import { Kit, V } from './lib/geo.js';
import { materials } from './lib/materials.js';
import { World, U, float, PRESETS } from './lib/world.js';
import { glows } from './lib/fx.js';
import { freeFields } from './lib/textures.js';

export const WORKS = ['moby-dick', 'nautilus', 'eighty-days', 'monte-cristo', 'odyssey', 'treasure-island'];
const Q = [1, .5, .25];
const nap = () => new Promise(r => setTimeout(r, 0));

/* LOD 에셋: 단계별 모형을 필요할 때 만든다 */
export class Asset extends T.Object3D {
  constructor(ctx, id, o) { super(); this.ctx = ctx; this.key = id; this.o = o; this.lv = [null, null, null]; this.cur = null; this.level = -1; this.R = o.R; }
  make(i) { if (!this.lv[i]) { const k = new Kit(Q[i], this.ctx.mats); this.o.build(k); const g = k.finish({ ao: this.o.ao }); g.visible = false; if (this.o.after) this.o.after(g, i); this.lv[i] = g; this.add(g); } return this.lv[i]; }
  set(i) { if (i === this.level) return; const g = this.make(i); if (this.cur) this.cur.visible = false; g.visible = true; this.cur = g; this.level = i; this.ctx.dirty = true; }
  pick(cam, bias) { const d = cam.position.distanceTo(this.getWorldPosition(V(0, 0, 0))) / this.R / (cam.zoom || 1), L = this.level; const a = d < (L === 0 ? 7.2 : 6.4) ? 0 : d < (L === 2 ? 15 : 17) ? 1 : 2; return Math.min(2, a + bias); }
  get parts() { return this.cur?.userData.parts || {}; } get out() { return this.cur?.userData.out || {}; }
  get tris() { return this.cur?.userData.tris || 0; }
}

export class Literary {
  /* tier: 0 데스크톱 · 1 휴대폰 · 2 저사양 */
  constructor({ renderer, scene, camera, tier = 0 }) { this.r = renderer; this.s = scene; this.cam = camera; this.tier = tier; this.tex = tier === 0 ? 1024 : 512; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = tier < 2; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false; this.world = new World(renderer, scene, { tier, tex: this.tex }); this.bias = tier; this.n = 0; }
  async open(id, onP = () => {}) {
    const mod = (await import(`./models/${id}.js`)).default; this.close(); this.id = id; this.def = mod;
    this.mats = materials({ size: this.tex, aniso: this.tier === 0 ? 8 : 4 }); this.root = new T.Group(); this.s.add(this.root); this.assets = []; const q = [];
    const ctx = this.ctx = { mats: this.mats, root: this.root, tier: this.tier, world: this.world, dirty: true, T, V, U, float, glowList: [],
      asset: (aid, o) => { const a = new Asset(ctx, aid, o); if (o.p) a.position.set(...o.p); a.userData.yaw = o.yaw || 0; a.rotation.y = o.yaw || 0; (o.parent || this.root).add(a); this.assets.push(a); q.push(a); return a; },
      glows: (l, g, parent) => { const p = glows(l, g); p.userData.g0 = g ?? 1; (parent || this.root).add(p); ctx.glowList.push(p); return p; }, n: f => Math.round(f * [1, .6, .35][this.tier]) };
    onP(.04); await nap(); this.inst = mod.build(ctx);
    for (let i = 0; i < q.length; i++) { onP(.08 + .84 * i / q.length); await nap(); const a = q[i], s = mod.cams.front; this.cam.position.set(...s.p); a.set(a.pick(this.cam, this.bias)); }
    this.root.traverse(o => { if (o.isPoints || o.userData.shared) return; }); onP(.95); await nap(); this.preset(mod.def); return this;
  }
  preset(name) { if (!this.def.presets.includes(name)) name = this.def.def; this.pre = name; const w = { ...this.def.world, ...(this.def.world[name] || {}) }; this.world.clear(); this.world.apply(name, w); this.mats.setWin(PRESETS[name].win); for (const g of this.ctx.glowList) g.userData.glow.value = g.userData.g0 * (PRESETS[name].night > .5 ? 1 : PRESETS[name].night > .1 ? .7 : .32); if (w.focus) this.world.focus(V(...w.focus), w.R || 60); this.inst.preset?.(name, PRESETS[name]); this.ctx.dirty = true; }
  level(force) { for (const a of this.assets) a.set(force ?? a.pick(this.cam, this.bias)); }
  update(t, h) { if (!this.inst) return; this.n++; this.world.update(t, this.cam, h); if (this.forced != null) this.level(this.forced); else if (this.n % 20 === 0) this.level(); this.inst.update(t); const every = this.tier === 0 ? 2 : 4; if (this.r.shadowMap.enabled && (this.ctx.dirty || this.n % every === 0)) { this.world.sun.shadow.needsUpdate = true; this.ctx.dirty = false; } }
  /* 에셋별 단계별 삼각형 수 */
  report() { return this.assets.map(a => ({ id: a.key, level: a.level, tris: [0, 1, 2].map(i => a.make(i).userData.tris), draws: a.lv[0].children.length })); }
  close() { if (!this.root) return; this.inst.dispose?.(); this.root.traverse(o => { o.geometry?.dispose(); if (o.isPoints || o.material?.isShaderMaterial) o.material.dispose(); }); this.s.remove(this.root); this.mats.dispose(); this.root = this.inst = null; }
}
export { T, U, PRESETS, freeFields };
