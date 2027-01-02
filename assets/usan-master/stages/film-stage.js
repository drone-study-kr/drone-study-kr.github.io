/* 우산노트 · film-stage.js v1.0 (2027-01-02) — 3D 영상 명장면의 공용 무대. war-film.js 가 아는 엔진의 꼴(prepare · render · size · canvas · lost · dispose)을 그대로 돌려준다
   materials  작품의 무대(war-engine/src)를 공용 three r188 위에서 세우고, 모래톱과 모형에 공용 PBR 재질을 입힌다. 병사는 그 작품의 전용 재질을 지킨다
              입히는 법은 assets/usan-materials/tools/compare/bridges.js 의 노르망디와 같다
   engine     노르망디만 시네마틱 엔진(usan-engine-gpt)과 GLB 인물(usan-human)의 상륙 장면으로 바꾼다. 다른 명장면은 원래 무대가 맡는다
   실패하면 오류를 던진다. 부른 쪽(adapters/film.js)이 원래 무대로 되돌아간다 */
const ASSETS = new URL('../../', import.meta.url).href, VER = (import.meta.url.match(/\?.*$/) || [''])[0];

async function dress(C, T, createGPU, tier) {
  const X = T.TSL, um = await createGPU(T, { tier }).load(['sand', 'soil', 'stone', 'metal', 'wood', 'cloth']), { attribute, mod, step, varying, smoothstep, mix, vec3, clamp, positionWorld } = X, done = new Map(), sea = C.sea && C.sea.mesh; um.climate('coast', { water: .1, splash: 2.4, sand: .55, moss: 0, damp: .3, ground: -.4, sandH: 1.1, wind: [.25, 1] });
  const code = attribute('surf', 'vec4').x.mul(255).add(.5).floor(), pick = varying(mod(code, 8)).add(.5).floor(), glow = varying(step(63.5, mod(code, 128))), tint = attribute('tint', 'vec4'), sf = attribute('surf', 'vec4');
  const LIST = [{ kind: 'metal', rust: .55 }, { kind: 'metal', rust: 1 }, { kind: 'wood' }, { kind: 'stone', tile: 2.2, color: [.34, .33, .30] }, { kind: 'stone', color: [.34, .17, .11] }, { kind: 'cloth', tile: .34 }, { kind: 'soil' }, { kind: 'stone' }].map(l => ({ ...l, color: [1, 1, 1] }));
  /* 병사(men · gi)는 젖은 바지와 역광까지 셈하는 그 작품 전용 재질이 더 나아 그대로 둔다 */
  const keep = [C.mats.men, C.mats.gi], uber = old => { const base = tint.rgb.mul(tint.rgb);
    return um.multi(LIST, { pick, space: 'object', macro: .9, weather: { damp: 0, rain: .6, sand: .14, salt: 0, moss: 0 }, dust: [.225, .184, .130], wear: { from: 'war', base: 0, dust: 0, streak: .5, moss: 0 }, bump: 1.2, side: old.side, position: old.positionNode || undefined,
      hook: (s, k) => { const isM = pick.lessThan(1.5), chip = s.m.oneMinus().mul(sf.w).mul(isM.select(1, 0)).toVar(); s.c.assign(mix(s.c.mul(base), vec3(.155, .075, .040).mul(s.h.add(.5)), chip.mul(.75))); s.ao.mulAssign(tint.w); s.m.assign(clamp(sf.z.mul(s.m), 0, 1)); s.r.assign(clamp(mix(s.r, sf.y.add(s.r.sub(.5).mul(.5)), isM.select(.8, .45)), .12, 1));
        const wet = C.U.wet.mul(smoothstep(1.6, -.1, positionWorld.y.add(k.n1.r.sub(.5).mul(.9)))).toVar(); s.c.mulAssign(mix(1, .50, wet)); s.r.assign(mix(s.r, s.r.mul(.45), wet)); s.c.mulAssign(mix(.50, 1, tint.w)); },
      glow: () => tint.rgb.mul(tint.rgb).mul(glow).mul(3) }); };
  C.scene.traverse(x => { if (!x.isMesh || x === sea) return; const g = x.geometry.attributes, old = x.material;
    if (keep.includes(old)) return; if (g.tint && g.surf) { if (!done.has(old)) done.set(old, uber(old)); x.material = done.get(old); }
    else if (old.isMeshStandardNodeMaterial && !g.uv && x.geometry.index && x.geometry.index.count > 100000) { const near = !!old.emissiveNode;   /* 가까운 모래톱: 물러간 파도의 물막과 고인 물(자리와 거울상)은 작품의 연출이라 같은 식으로 지킨다 */
      const pools = (s, k) => { const p = k.P, d = X.float(-96).sub(p.z), a = q => X.texture(C.T.ripple, q).b.sub(.5), a1 = a(p.xz.mul(.021).add(.13)).toVar(), a2 = a(p.xz.mul(.083).add(.57)).toVar(), run = X.sin(C.U.t.mul(.62).add(a1.mul(5)).add(p.x.mul(.09))), front = run.mul(1.5).add(3.2).add(a1.mul(5)).add(a2.mul(2.2)), film = smoothstep(1.6, -1.2, d.sub(front)), pool = smoothstep(.06, .17, a1.add(a2.mul(.55)).add(X.float(.05).sub(d.mul(.0035)))).mul(smoothstep(26, 15, d)), w = clamp(X.max(film, pool), 0, 1).toVar(); s.c.mulAssign(mix(1, .60, w)); s.r.assign(mix(s.r, .045, w)); s.g.mulAssign(w.mul(.93).oneMinus()); s.ao.assign(mix(s.ao, 1, w)); };
      x.material = um.terrain([{ kind: 'sand', color: [.225, .184, .130], tile: near ? 1.7 : 1.35 }, { kind: 'soil', color: [.150, .122, .084], tile: 1.9, noise: near ? .22 : .36 }, { kind: 'stone', color: [.175, .155, .120], tile: 5, slope: [.18, .40] }], { bump: near ? 1 : 1.35, macro: .9, sharp: 1.2, weather: false, hook: near ? pools : undefined, glow: near ? () => old.emissiveNode : undefined,
        wet: (s, k) => smoothstep(2.1, .25, k.W.y.add(k.n1.r.sub(.5).mul(1.6))).mul(smoothstep(.7, .95, k.Nw.y)).mul(k.n1.g.mul(.9).add(.30)) }); }
    if (x.material !== old && old.outputNode) x.material.outputNode = old.outputNode; });
  return um;
}

async function materials(canvas, opt, M) {
  window.__WAR_BASE = ASSETS + 'war-engine/'; const keep = window.USN_WAR;
  const [T, , um] = await Promise.all([import('../../usan-world/vendor/three-r188/three-webgpu.js'), import('./war-shared.js' + VER), M.use('materials-gpu')]), W = window.USN_WAR; window.USN_WAR = keep;
  if (!um || W === keep) throw new Error('materials'); const L = await M.limits(), E = await W.create(canvas, opt), done = new WeakSet(); let U = null, was = '';
  return { shared: 'materials', get name() { return E.name; }, get canvas() { return E.canvas; }, get renderer() { return E.renderer; }, get lost() { return E.lost; }, get stage() { return E.stage; }, get kind() { return E.kind; }, stats: () => U && U.stats(),
    size: (w, h) => E.size(w, h), render: (k, t, u) => E.render(k, t, u), dispose() { E.dispose(); U && U.dispose && U.dispose(); U = null; },
    async prepare(k) { await E.prepare(k); if (k !== 'normandy' || done.has(E.stage)) return; done.add(E.stage); U = await dress(E.stage.C, T, um.createGPU, L.materials); E.render(k, .5, .1); } };
}

async function engine(canvas, opt, M) {
  const [G, L] = await Promise.all([M.use('engine'), M.limits(), M.use('humans')]); if (!G) throw new Error('engine');
  let W = opt.w, H = opt.h, kind = '', E = null, O = null, dead = false, clip = 13.5;
  const mine = async () => { if (E) return; const { scene } = await import('../../usan-human/demo/landing.js' + VER), D = scene(); clip = D.dur;
    E = await G.create(canvas, { base: ASSETS, ver: '', tier: L.engine, webgl: opt.webgl, w: W, h: H, worker: ASSETS + 'usan-engine-gpt/deps/characters-aaa/src/worker.js', onlost: () => { dead = true; opt.onlost && opt.onlost(); } }); await E.open(D); };
  const plain = async () => O || (O = await (await M.origin()).create(document.createElement('canvas'), Object.assign({}, opt, { w: W, h: H })));
  return { shared: 'engine', get name() { return E ? E.name : O ? O.name : ''; }, get canvas() { return kind === 'normandy' ? canvas : O.canvas; }, get lost() { return dead || !!(O && O.lost); }, get stage() { return kind === 'normandy' ? E && E.stage : O && O.stage; }, get kind() { return kind; },
    size(w, h) { W = w; H = h; E && E.size(w, h); O && O.size(w, h); },
    async prepare(k) { if (k === 'normandy') await mine(); else await (await plain()).prepare(k); kind = k; },
    /* 영상이 이 장면에 준 길이(약 11초) 안에서 상륙 장면 13.5초를 같은 비율로 흘린다 */
    render(k, t, u) { if (dead || k !== kind) return false; return k === 'normandy' ? E.render(Math.min(clip - .05, u * clip), 1 / 30) : O.render(k, t, u); },
    dispose() { dead = true; E && E.dispose(); O && O.dispose(); E = O = null; } };
}

export const create = (mode, canvas, opt, M) => mode === 'materials' ? materials(canvas, opt, M) : mode === 'engine' ? engine(canvas, opt, M) : Promise.reject(new Error('모르는 무대 ' + mode));
