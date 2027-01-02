/* characters-glb · 읽기. manifest.json 한 줄 → 바로 쓸 수 있는 인물 하나(asset)
   순서: 파일 받기 → 자리 표시 파일인지 · 라이선스가 적혔는지 → 압축 풀기 → 키 · 방향 · 발바닥 맞추기 → 동작 8칸 채우기 → 보폭 재기
   어느 단계에서든 안 되면 절차적 모델이 같은 모양으로 그 자리에 선다. 부르는 쪽은 오류를 처리할 필요가 없다 */
import addonsOf from '../vendor/gltf-addons.js';
import { mapBones, readRest, retarget, basisQuat } from './rig.js';
import { makeMotions, SLOTS, LOOPS, GRIP } from './motions.js';
import { makePerson, makeHorse, makeWeapon, weaponFor, armOf } from './mannequin.js';

const HERE = new URL('..', import.meta.url).href, VER = new URL(import.meta.url).search;
/* 파일 안의 동작 이름을 알아보는 말. 매니페스트의 clips 에 정확한 이름을 적으면 그것이 먼저다 */
const ALIAS = {
  idle: [/idle/i, /stand|breath|wait/i], walk: [/walk/i, /march|stroll/i], run: [/run/i, /sprint|jog|charge/i], disembark: [/disembark|ramp/i, /land|jump|hop|drop|climb/i],
  spear_thrust: [/spear|thrust|lance|pike|bayonet/i, /stab|poke|polearm/i], sword_slash: [/sword|slash|slice/i, /swing|melee|attack|strike/i], hit_recoil: [/hit|recoil|react/i, /impact|hurt|damage|knock|stagger/i], cavalry_gallop_slash: [/caval|mounted/i, /gallop|horse|ride|riding/i],
  gallop: [/gallop/i, /run|sprint|canter/i]
};
const POSE = /\bt[-_ ]?pose|\ba[-_ ]?pose|bind|rest[-_ ]?pose|reference/i, NOT = /back|left|right|strafe|death|die|dead|_rm\b|\brm\b|start|crouch|injured|zombie|female|swim/i;
/* 그 칸이 비고 뼈대도 못 알아볼 때 대신 쓸 칸 */
const NEXT = { walk: ['run', 'idle'], run: ['walk', 'idle'], disembark: ['run', 'walk', 'idle'], spear_thrust: ['sword_slash', 'idle'], sword_slash: ['spear_thrust', 'idle'], hit_recoil: ['idle'], cavalry_gallop_slash: ['sword_slash', 'idle'], gallop: ['walk', 'idle'], idle: ['walk', 'run'] };
const LOCAL = typeof location === 'undefined' || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:' || location.protocol === 'blob:';

export function pickClip(list, slot, want) {
  if (!want) list = list.filter((c) => !POSE.test(c.name)); /* 바인드 자세는 동작이 아니다 */
  if (want) { const n = String(want).toLowerCase(); return list.find((c) => c.name === want) || list.find((c) => c.name.toLowerCase() === n) || null; }
  const plain = (c) => c.name.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), same = list.find((c) => plain(c) === slot); if (same) return same;
  for (const re of ALIAS[slot] || []) { const hit = list.filter((c) => re.test(c.name.replace(/^armature\|/i, '').replace(/\|[^|]*layer[^|]*$/i, ''))); if (hit.length) return hit.sort((a, b) => (NOT.test(a.name) - NOT.test(b.name)) || a.name.length - b.name.length)[0]; } return null;
}
/* 라이선스 칸. ok 가 아니면 공개 주소에서는 그 파일을 쓰지 않는다 */
export function checkLicense(e) {
  const miss = ['license', 'source', 'redistributable'].filter((k) => e[k] === undefined || e[k] === null || e[k] === '');
  if (miss.length) return { ok: false, code: 'license-missing', miss }; if (e.redistributable !== true) return { ok: false, code: 'not-redistributable', miss }; return { ok: true, code: 'ok', miss };
}

export class Library {
  constructor(T, renderer, o) {
    o = o || {}; this.T = T; this.renderer = renderer; this.o = o; this.base = new URL('.', new URL(o.manifest || 'assets/models/manifest.json', HERE)).href; this.url = new URL(o.manifest || 'assets/models/manifest.json', HERE).href; this.assets = new Map(); this.policy = o.license || (LOCAL ? 'warn' : 'strict');
    this.motions = makeMotions(T); const A = this.addons = addonsOf(T, import.meta.url), d = new A.DRACOLoader(); d.setDecoderPath({ js: HERE + 'vendor/draco/draco_wasm_wrapper.js', wasm: HERE + 'vendor/draco/draco_decoder.wasm' }); d.setWorkerLimit && d.setWorkerLimit(2); this.draco = d;
    this.gltf = new A.GLTFLoader(); this.gltf.setDRACOLoader(d); this.gltf.setMeshoptDecoder(A.MeshoptDecoder);
  }
  async manifest() { return this.table || (this.table = (async () => { if (this.o.table) return this.o.table; const r = await fetch(this.url + VER); if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); })()); }
  async entry(id) { const t = await this.manifest(), e = (t.characters || {})[id] || (t.mounts || {})[id]; if (!e) throw new Error('characters-glb: 매니페스트에 없는 이름 ' + id); return Object.assign({ id, kind: (t.mounts || {})[id] ? 'mount' : 'person' }, e); }
  /* 한 번 읽은 인물은 다시 읽지 않는다 */
  load(id) { if (!this.assets.has(id)) this.assets.set(id, this.entry(id).then((e) => this.make(e))); return this.assets.get(id); }
  /* 고른 파일을 저장하지 않고 바로 시험한다 */
  async loadBuffer(buf, e) { e = Object.assign({ id: 'local-' + Math.random().toString(36).slice(2, 8), kind: 'person', title: '', trial: true }, e); const p = this.make(e, buf); this.assets.set(e.id, p); return p; }

  async make(e, buf) {
    let why = null, got = null, bytes = 0; const lic = checkLicense(e);
    try {
      if (!buf) { if (!e.file) throw new Error('empty'); const r = await fetch(new URL(e.file, this.base).href + (e.v ? '?v=' + e.v : VER)); if (!r.ok) throw new Error('missing'); buf = await r.arrayBuffer(); }
      bytes = buf.byteLength; const head = peek(buf); if (!head) throw new Error('not-glb'); if (head.asset && head.asset.extras && head.asset.extras.usanPlaceholder) throw new Error('empty');
      if (!e.trial && !lic.ok && this.policy === 'strict') throw new Error(lic.code);
      got = await this.gltf.parseAsync(buf, this.base); got.animations = got.animations.slice();
      for (const slot in e.clipFiles || {}) try { const r = await fetch(new URL(e.clipFiles[slot], this.base).href + VER), g = r.ok && await this.gltf.parseAsync(await r.arrayBuffer(), this.base); if (g && g.animations[0]) { const c = g.animations[0].clone(); c.name = slot; got.animations.unshift(c); } } catch (x) { console.warn('characters-glb: 동작 파일을 읽지 못했습니다', e.clipFiles[slot]); }
      let skin = false; got.scene.traverse((o) => { if (o.isSkinnedMesh) skin = true; }); if (!skin) throw new Error('no-skeleton');
      if (!e.trial && !lic.ok) console.warn('characters-glb: ' + e.id + ' 의 ' + (lic.miss.join(', ') || 'redistributable') + ' 칸을 확인하세요. 공개 주소에서는 절차적 모델로 바뀝니다');
      return this.prepare(got, e, { source: 'glb', reason: lic.code, bytes, license: lic }); /* 쓸 동작이 하나도 없고 뼈대도 모르면 T-pose 로 설 수밖에 없으므로 쓰지 않는다 */
    } catch (x) { why = x && x.message || 'error'; if (!/^(empty|missing|not-glb|no-skeleton|no-animation|license-missing|not-redistributable)$/.test(why)) { console.warn('characters-glb: ' + e.id + ' 를 읽지 못해 절차적 모델을 씁니다 -', why); why = 'broken'; } if (e.trial) throw new Error(why); }
    return this.prepare(await this.fallback(e), e, { source: 'procedural', reason: why, bytes: 0, license: lic });
  }
  async fallback(e) {
    const f = this.o.fallback || (e.fallback && e.fallback.module ? (async () => (await import(new URL(e.fallback.module, HERE).href)).default) : null);
    if (f && e.kind !== 'mount') try { const fn = this.o.fallback || await f(), g = await fn(this.T, e, this.renderer); if (g) return Object.assign({ animations: [], procedural: true }, g); } catch (x) { console.warn('characters-glb: 바깥 절차적 모델을 쓰지 못해 기본 모델을 씁니다 -', x.message); }
    return e.kind === 'mount' ? makeHorse(this.T) : makePerson(this.T, typeof e.fallback === 'string' ? e.fallback : e.fallback && e.fallback.look);
  }

  /* ── 다듬기 ── */
  prepare(g, e, status) {
    const T = this.T, root = new T.Group(), fit = new T.Group(); root.name = 'character-' + e.id; fit.add(g.scene); root.add(fit); const mount = e.kind === 'mount', over = Object.assign({}, g.bones, status.source === 'glb' ? e.bones : null); let { map, humanoid } = mount ? { map: {}, humanoid: false } : mapBones(g.scene, over);
    const meshes = []; g.scene.traverse((o) => { if (o.isMesh) { meshes.push(o); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; for (const m of [].concat(o.material)) { if (m.transparent && m.alphaTest === 0 && !(m.opacity < 1)) { m.transparent = false; m.alphaTest = .5; } } } });
    /* 앞 방향: 왼쪽 · 오른쪽 관절로 안다 */
    root.updateMatrixWorld(true); const wp = (o) => new T.Vector3().setFromMatrixPosition(o.matrixWorld); let yaw = status.source === 'glb' && e.yaw ? e.yaw * Math.PI / 180 : 0; const a = map.thighL || map.uarmL, b = map.thighR || map.uarmR; if (a && b && !(status.source === 'glb' && e.yaw !== undefined)) { const d = wp(a).sub(wp(b)); yaw = -Math.atan2(-d.z, d.x); } fit.rotation.y = yaw;
    root.updateMatrixWorld(true); let box = bounds(T, meshes, root), H = Math.max(.01, box.max.y - box.min.y); const height = e.height || (mount ? 2.0 : 1.75), k = status.source === 'glb' && e.scale || (g.procedural ? 1 : height / H); fit.scale.setScalar(k); root.updateMatrixWorld(true); box = bounds(T, meshes, root); const c = map.hips ? wp(map.hips) : box.getCenter(new T.Vector3()); fit.position.set(-c.x, -box.min.y, mount ? 0 : -c.z); root.updateMatrixWorld(true);
    const A = { id: e.id, entry: e, kind: e.kind, status, scene: root, map, humanoid, meshes, height: box.max.y - box.min.y, clips: {}, arm: 'none', clone: this.addons.clone }; A.tris = Math.round(meshes.reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0)); A.info = readRest(T, root, map); A.soles = soles(T, meshes, root, A.height);
    /* 동작 칸 */
    const names = new Set(); root.traverse((o) => names.add(o.name)); const wants = mount ? ['idle', 'walk', 'gallop'] : SLOTS, own = status.source === 'glb' ? e.clips || {} : {};
    for (const s of wants) { let c0 = pickClip(g.animations, s, own[s]); if (c0 && !mount && this.still(A, c0, names)) { console.warn('characters-glb: ' + e.id + ' 의 "' + c0.name + '" 는 바인드 자세라 쓰지 않습니다'); c0 = null; } if (own[s] && !c0) console.warn('characters-glb: ' + e.id + ' 에 "' + own[s] + '" 동작이 없습니다'); if (c0) A.clips[s] = this.fitClip(A, c0, s, names); }
    for (const s of wants) if (!A.clips[s] && humanoid) { const m = this.motions[s], c = retarget(T, root, map, A.info, m, s); A.clips[s] = { clip: c, source: 'procedural', loop: !!LOOPS[s], speed: (m.speed || 0) * (A.info.rest.get(map.thighL).p.y - A.info.rest.get(map.footL).p.y) / .835, travel: m.travel || 0, window: m.air || [0, 1] }; this.ground(A, A.clips[s], s, true); }
    if (status.source === 'glb' && !wants.some((s) => A.clips[s])) throw new Error('no-animation');
    for (const s of wants) if (!A.clips[s]) { const n = (NEXT[s] || []).find((q) => A.clips[q]); if (n) A.clips[s] = Object.assign({}, A.clips[n], { source: 'alias:' + n, loop: s === 'gallop' || !!LOOPS[s] }); }
    if (!A.clips.idle) { const c = new T.AnimationClip('idle', 1, []); for (const s of wants) if (!A.clips[s]) A.clips[s] = { clip: c, source: 'none', loop: true, speed: 0, travel: 0, window: [0, 1], phase: 0 }; }
    this.complete(A); if (mount) this.seat(A); else { this.saddle(A, names); A.arm = e.arm || armOf(typeof e.fallback === 'string' ? e.fallback : ''); if (map.handR && map.farmR && humanoid && A.arm !== 'none') this.arms(A); const q = A.clips.cavalry_gallop_slash, v = this.sample(A, q.clip, 0, () => new T.Vector3().setFromMatrixPosition((map.hips || root).matrixWorld)); A.hipAt = v; }
    return A;
  }
  /* 제자리 동작으로 바꾼다: 앞으로 나아간 만큼은 빼서 빠르기로 적어 둔다 */
  fitClip(A, src, slot, names) {
    const T = this.T, loop = slot === 'gallop' || !!LOOPS[slot], clip = src.clone(); clip.tracks = clip.tracks.filter((t) => names.has(t.name.slice(0, t.name.lastIndexOf('.'))) && !/\.scale$/.test(t.name)).map((t) => t.clone()); let speed = 0, travel = 0; const hips = A.map.hips, line = []; for (let o = hips; o && o !== A.scene; o = o.parent) line.push(o.name);
    if (!hips) for (const o of A.scene.children[0].children[0].children) line.push(o.name);
    for (const t of clip.tracks) { if (!/\.position$/.test(t.name)) continue; const n = t.name.slice(0, -9); if (!line.includes(n)) continue; const o = A.scene.getObjectByName(n), M = o.parent.matrixWorld, inv = M.clone().invert(), v = new T.Vector3(), val = t.values, L = val.length / 3, first = new T.Vector3().fromArray(val, 0).applyMatrix4(M), net = new T.Vector3().fromArray(val, (L - 1) * 3).applyMatrix4(M).sub(first); net.y = 0; if (net.length() < (loop ? .25 : .35) * A.height) continue; if (loop) speed += net.z / clip.duration; else travel += net.z; for (let i = 0; i < L; i++) { v.fromArray(val, i * 3).applyMatrix4(M).addScaledVector(net, -t.times[i] / clip.duration).applyMatrix4(inv).toArray(val, i * 3); } }
    const r = { clip, name: src.name, source: 'glb', loop, speed, travel, window: [0, 1], phase: 0, rooted: !!speed }; this.ground(A, r, slot, false); const over = (A.entry.speeds || {})[slot]; if (over) r.speed = over; return r;
  }
  /* 팔을 벌린 바인드 자세 그대로 멈춰 있는 동작인가 */
  still(A, clip, names) {
    const m = A.map, T = this.T; if (!A.humanoid) return false; const c = clip.clone(); c.tracks = c.tracks.filter((t) => names.has(t.name.slice(0, t.name.lastIndexOf('.')))); const look = () => posture(T, (k) => m[k], (k) => m[k] && A.info.rest.get(m[k]).lq); return [0, .5, .9].every((u) => this.sample(A, c, u * c.duration, look));
  }
  /* 어느 동작에서든 같은 뼈를 모두 적는다. 한쪽에만 있는 뼈는 전환하는 동안 바인드 자세로 끌려가기 때문이다 */
  complete(A) {
    const T = this.T, all = new Map(); for (const s in A.clips) for (const t of A.clips[s].clip.tracks) if (!all.has(t.name)) all.set(t.name, t); const idle = A.clips.idle && A.clips.idle.clip;
    for (const s in A.clips) { const c = A.clips[s].clip, has = new Set(c.tracks.map((t) => t.name)); for (const [name, t] of all) { if (has.has(name)) continue; const from = idle && idle.tracks.find((q) => q.name === name) || t, n = from.getValueSize(), o = A.scene.getObjectByName(name.slice(0, name.lastIndexOf('.'))), r = A.info.rest.get(o), v = from === t && r ? (n === 4 ? r.lq.toArray() : r.lp.toArray()) : Array.from(from.values.slice(0, n)); c.tracks.push(new t.constructor(name, [0, c.duration || 1], v.concat(v))); } }
  }
  /* 말-기수 계층: 기수의 동작 = 안장 층(골반 · 다리, 기마 동작에서) + 동작 층(허리 위, 원하는 동작에서). 말은 HorseClock 이 따로 돌린다
     골반의 자리는 고정한다 → 안장에서 뜨거나 미끄러질 수 없다 */
  saddle(A, names) {
    const T = this.T, cav = A.clips.cavalry_gallop_slash, h = A.map.hips, top = A.map.spine || A.map.chest; if (!A.humanoid || !top) { for (const s of ['ride', 'ride:spear_thrust', 'ride:sword_slash', 'ride:hit_recoil']) A.clips[s] = Object.assign({}, cav); return; }
    const upper = new Set(); top.traverse((o) => upper.add(o.name)); const of = (t) => t.name.slice(0, t.name.lastIndexOf('.')), sit = retarget(T, A.scene, A.map, A.info, this.motions.ride, 'ride'); A.clips.ride = { clip: sit, source: 'procedural', loop: true, speed: 0, travel: 0, window: [0, 1], phase: 0 }; this.complete(A);
    const lower = cav.clip.tracks.filter((t) => !upper.has(of(t))).map((t) => { const q = t.clone(); if (t.name === h.name + '.position') { const m = [0, 0, 0], n = q.values.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m[j] += q.values[i * 3 + j] / n; for (let i = 0; i < n; i++) q.values.set(m, i * 3); } return q; }), L = cav.clip.duration;
    const mix = (from, name) => { const d = from.clip.duration, n = Math.max(2, Math.ceil(d * 12)), time = Array.from({ length: n + 1 }, (_, i) => i / n * d), low = lower.map((t) => { if (Math.abs(d - L) < 1e-6) return t.clone(); const f = t.createInterpolant(), v = []; for (const x of time) v.push(...f.evaluate(x % L)); return new t.constructor(t.name, time, v); }); return Object.assign({}, from, { clip: new T.AnimationClip(name, d, low.concat(from.clip.tracks.filter((t) => upper.has(of(t))).map((t) => t.clone()))), travel: 0, speed: 0, layered: true }); };
    A.clips.ride = mix(A.clips.ride, 'ride'); for (const s of ['spear_thrust', 'sword_slash', 'hit_recoil']) A.clips['ride:' + s] = mix(A.clips[s], 'ride:' + s); A.clips.cavalry_gallop_slash = Object.assign(mix(cav, 'cavalry_gallop_slash'), { speed: cav.speed });
  }
  /* 자세 하나를 잠깐 입혀 재고 되돌린다 */
  sample(A, clip, t, read) { const T = this.T, m = new T.AnimationMixer(A.scene), a = m.clipAction(clip); a.play(); m.setTime(t); A.scene.updateMatrixWorld(true); const r = read(); m.stopAllAction(); m.uncacheRoot(A.scene); for (const [o, q] of A.info.rest) { o.quaternion.copy(q.lq); o.position.copy(q.lp); } A.scene.updateMatrixWorld(true); return r; }
  /* 발바닥 점을 따라가 빠르기 · 걸음 시작 · 땅 높이를 잰다 */
  ground(A, r, slot, own) {
    const T = this.T, N = 48, d = r.clip.duration, S = A.soles, mix = new T.AnimationMixer(A.scene), act = mix.clipAction(r.clip), fr = [], v = new T.Vector3(); act.play();
    for (let i = 0; i <= N; i++) { act.time = Math.min(d * i / N, d - 1e-5); mix.update(0); A.scene.updateMatrixWorld(true); fr.push(S.map((s) => { s.mesh.getVertexPosition(s.i, v); return v.applyMatrix4(s.mesh.matrixWorld).toArray(); })); }
    mix.stopAllAction(); mix.uncacheRoot(A.scene); for (const [o, q] of A.info.rest) { o.quaternion.copy(q.lq); o.position.copy(q.lp); } A.scene.updateMatrixWorld(true); if (!S.length) return;
    const low = fr.map((f) => Math.min(...f.map((p) => p[1]))), ground = Math.min(...low), vs = []; r.ground = ground;
    if (r.loop && slot !== 'idle' && slot !== 'cavalry_gallop_slash' && !r.rooted && !own) {
      /* 장마다 디딘 점이 뒤로 가는 빠르기. 몸을 이 빠르기로 옮기면 디딘 발이 땅에 붙어 있다. 떠 있는 동안은 앞뒤 값으로 잇는다 */
      const lim = ground + .012 * A.height, raw = []; for (let i = 0; i < N; i++) { const q = []; for (let j = 0; j < S.length; j++) { const a = fr[i][j], b = fr[i + 1][j]; if (a[1] < lim && b[1] < lim) q.push([a[1] + b[1], (a[2] - b[2]) / (d / N)]); } q.sort((a, b) => a[0] - b[0]); const t = q.slice(0, 3).map((e) => e[1]).sort((a, b) => a - b); raw.push(t.length ? t[t.length >> 1] : null); vs.push(...q.map((e) => e[1])); }
      vs.sort((a, b) => a - b); const mid = vs.length ? vs[vs.length >> 1] : 0;
      if (mid > .2) { const p = raw.map((x) => x === null ? null : Math.min(mid * 1.4, Math.max(mid * .6, x))), at = (i) => { for (let k = 0; k < N; k++) { const a = p[(i - k + N) % N], b = p[(i + k) % N]; if (a !== null && b !== null) return (a + b) / 2; if (a !== null) return a; if (b !== null) return b; } return mid; }, f = p.map((x, i) => x === null ? at(i) : x), g = f.map((x, i) => (f[(i + N - 1) % N] + 2 * x + f[(i + 1) % N]) / 4), mean = g.reduce((a, x) => a + x, 0) / N; r.speed = mean; if (slot !== 'gallop') r.pace = Float32Array.from(g.concat(g[0]), (x) => x / mean); } else r.speed = { walk: 1.3, run: 3.8, gallop: 9 }[slot] || 0;
    }
    /* 왼발이 가장 앞에 온 때를 0 으로 삼아 걷기와 달리기의 발을 맞춘다 */
    let best = -1e9; for (let i = 0; i < N; i++) { const L = S.map((s, j) => [s, fr[i][j]]).filter((q) => q[0].side > 0), R = S.map((s, j) => [s, fr[i][j]]).filter((q) => q[0].side < 0), av = (l) => l.reduce((a, q) => a + q[1][2], 0) / (l.length || 1), z = av(L) - av(R); if (z > best) { best = z; r.phase = i / N; } }
    if (slot === 'disembark' && !own && !r.travel) { let a = -1, b = -1; low.forEach((y, i) => { if (y > ground + .035 * A.height) { if (a < 0) a = i; b = i; } }); if (b > a + 2) { r.window = [a / N, b / N]; r.travel = 1.3 * A.height / 1.75; } }
    if (Math.abs(ground) > .004 && slot !== 'cavalry_gallop_slash' && A.map.hips) { const h = A.map.hips, M = h.parent.matrixWorld, inv = M.clone().invert(), t = r.clip.tracks.find((q) => q.name === h.name + '.position'); if (t) for (let i = 0; i < t.values.length; i += 3) { v.fromArray(t.values, i).applyMatrix4(M); v.y -= ground; v.applyMatrix4(inv).toArray(t.values, i); } }
  }
  /* 안장 자리. 적지 않으면 등 가운데의 가장 높은 곳 */
  seat(A) {
    const T = this.T, e = A.entry, v = new T.Vector3(); let best = null, at = A.status.source === 'glb' && e.seat ? new T.Vector3(...e.seat) : null, near = 1e9; const box = bounds(T, A.meshes, A.scene), z0 = A.status.source === 'glb' ? 0 : -.14;
    for (const m of A.meshes) { const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 6000)); for (let i = 0; i < P.count; i += st) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (at) { const d = v.distanceTo(at); if (d < near) { near = d; best = [m, i, at.clone()]; } } else if (Math.abs(v.x) < .07 && Math.abs(v.z - z0) < .10 && (!best || v.y > best[2].y)) best = [m, i, v.clone()]; } }
    if (!best) { A.seatBone = A.scene; A.seatAt = new T.Vector3(0, box.max.y * .7, 0); return; }
    let bone = A.scene; if (best[0].isSkinnedMesh) { const g = best[0].geometry, w = g.attributes.skinWeight, s = g.attributes.skinIndex; let mw = -1; for (let j = 0; j < 4; j++) { const q = w.getComponent(best[1], j); if (q > mw) { mw = q; bone = best[0].skeleton.bones[s.getComponent(best[1], j)]; } } }
    A.seatBone = bone; A.seatRest = best[2]; A.seatAt = best[2].clone().applyMatrix4(bone.matrixWorld.clone().invert());
  }
  /* 오른손에 창 · 칼 · 소총을 쥐여 준다. 동작에 따라 하나만 보인다 */
  arms(A) {
    const T = this.T, h = A.map.handR, r = A.info.rest, p = r.get(h).p, d = p.clone().sub(r.get(A.map.farmR).p).normalize(), z = new T.Vector3(0, 0, 1), k = A.height / 1.75, g = (A.status.source === 'glb' && A.entry.grip) || {}, f = z.clone().multiplyScalar(Math.cos(GRIP)).addScaledVector(d, Math.sin(GRIP)), q = basisQuat(T, z, new T.Vector3(0, 1, 0), f, d.clone().cross(f).normalize()); if (g.rot) q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...g.rot.map((v) => v * Math.PI / 180))));
    const at = p.clone().addScaledVector(d, .085 * k); if (g.pos) at.add(new T.Vector3(...g.pos)); const M = h.matrixWorld.clone().invert().multiply(new T.Matrix4().compose(at, q, new T.Vector3(k, k, k))); A.weapons = {};
    for (const n of new Set(SLOTS.map((s) => weaponFor(s, A.arm)))) { const o = makeWeapon(T, n); if (!o) continue; M.decompose(o.position, o.quaternion, o.scale); o.castShadow = true; o.frustumCulled = false; o.userData.weapon = n; o.userData.steady = g.steady !== false; if (o.userData.steady) o.userData.home = o.quaternion.clone(); h.add(o); A.weapons[n] = o; } A.scene.updateMatrixWorld(true);
  }
  /* 인물 하나를 메모리에서 내린다 */
  drop(id) { const p = this.assets.get(id); if (!p) return; this.assets.delete(id); p.then((a) => a.scene.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); [].concat(m.material).forEach((q) => { for (const k in q) if (q[k] && q[k].isTexture) { q[k].dispose(); if (q[k].image && q[k].image.close) q[k].image.close(); } q.dispose(); }); }), () => {}); }
  dispose() { for (const id of [...this.assets.keys()]) this.drop(id); this.draco.dispose(); }
}
/* 지금 자세가 팔을 벌린 바인드 자세인가. 위팔이 몸에서 35도 넘게 벌어져 있고, 팔다리 여덟 마디의 뼈가 모두 처음 회전에서 3도 안이면 그렇다 */
const LIMBS = ['uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR'];
/* bone(관절) → 뼈, rest(관절) → 처음 회전 */
export function posture(T, bone, rest) {
  const a = new T.Vector3(), b = new T.Vector3(); for (const S of ['L', 'R']) { const u = bone('uarm' + S), f = bone('farm' + S); if (!u || !f) return false; a.setFromMatrixPosition(u.matrixWorld); b.setFromMatrixPosition(f.matrixWorld).sub(a).normalize(); if (-b.y > .82) return false; }
  return LIMBS.every((k) => { const o = bone(k), q = rest(k); return o && q && o.quaternion.angleTo(q) < .052; });
}
/* GLB 머리의 JSON 만 읽는다 */
export function peek(buf) { try { const d = new DataView(buf); if (d.getUint32(0, true) !== 0x46546c67) return null; return JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, d.getUint32(12, true)))); } catch (x) { return null; } }
function bounds(T, meshes, root) { const b = new T.Box3(), v = new T.Vector3(); for (const m of meshes) { const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 5000)); for (let i = 0; i < n; i += st) { m.getVertexPosition(i, v); b.expandByPoint(v.applyMatrix4(m.matrixWorld)); } } return b; }
/* 땅에 닿는 점 몇 개: 왼쪽 · 오른쪽, 앞 · 뒤에서 고루 고른다 */
function soles(T, meshes, root, H) {
  const all = [], v = new T.Vector3(); for (const m of meshes) { if (!m.isSkinnedMesh) continue; const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 20000)); for (let i = 0; i < n; i += st) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y < .014 * H) all.push({ mesh: m, i, x: v.x, z: v.z, side: v.x > 0 ? 1 : -1 }); } }
  const out = []; for (const s of [1, -1]) { const q = all.filter((p) => p.side === s).sort((a, b) => a.z - b.z); for (const f of [0, .12, .3, .5, .7, .88, 1]) { const p = q[Math.round(f * (q.length - 1))]; if (p && !out.includes(p)) out.push(p); } } return out;
}
