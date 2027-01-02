// 모듈만으로 돌아가는지 본다. 삼국지 코드는 부르지 않고, 말 모형 한 개와 아무 길이나 쓴다.
//   WORK 에 three@0.188 과 esbuild 가 있어야 한다. 실행은 README.md 7절
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as C from '../index.js'; import * as shade from '../shade-gl.js'; import { LENS, lensFov, makeRig } from '../camera.js'; import * as T from 'three';
const here = process.argv[2] || '.', glb = process.argv[3]; globalThis.self = globalThis; globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
// 1. 모듈은 바깥 작품을 부르지 않고, 작품 이름도 모른다
for (const f of fs.readdirSync(here).filter(f => f.endsWith('.js'))) { const s = fs.readFileSync(path.join(here, f), 'utf8'); for (const [, m] of s.matchAll(/(?:from|import\()\s*'([^']+)'/g)) assert(/^\.\/[a-z-]+\.js$|^three(\/webgpu)?$/.test(m), f + ' → ' + m); assert(!/hulao|lvbu|guanyu|zhangfei|liubei|호로관|여포|관우|장비|유비/i.test(s), f + ': 작품 이름'); assert(!/Math\.random\(/.test(s), f + ': Math.random'); }
// 2. 다른 편의 기병: 둥글게 도는 말 한 필
const buf = fs.readFileSync(glb), load = async o => new C.Horse(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ''), o);
const ground = (x, z) => .05 * Math.sin(x * .3) * Math.cos(z * .2), R = 30, v = 9, at = (t, o = {}) => { const a = v * t / R; return Object.assign(o, { x: Math.sin(a) * R, z: Math.cos(a) * R, h: a + Math.PI / 2, v, ph: t * C.strideHz(v), turn: v / R, y: ground(Math.sin(a) * R, Math.cos(a) * R) }); };
const ride = async o => { const r = { hs: await load(o), s: {}, at }, tr = C.hoofTracks({ riders: [r], ground, duration: 6, shade }), log = []; for (let i = 0; i < 360; i++) { const t = i / 60, s = at(t, r.s), c = Math.cos(s.h), q = Math.sin(s.h); s.time = t; r.hs.group.position.set(s.x, s.y, s.z); r.hs.group.rotation.y = s.h; r.hs.update(1 / 60, { v: s.v, ph: s.ph % 1, turn: s.turn, t, plant: r.plant, gh: (x, z) => ground(s.x + x * c + z * q, s.z - x * q + z * c) - s.y }); r.hs.group.updateMatrixWorld(true); tr.tick(); for (const b of Object.values(r.hs.bones)) log.push(...b.quaternion.toArray(), ...b.position.toArray()); } return { log, tr, r }; };
const A = await ride(); assert(A.log.every(Number.isFinite)); assert(A.tr.hits.length > 30, '디딤 ' + A.tr.hits.length);
// 3. 2단계 자리: 비었을 때와 아무 일도 하지 않는 함수를 넣었을 때가 같고, 모르는 이름은 막는다
const seen = { anatomy: 0, hoof: 0, hair: 0 }, { stepSprings } = C; const B = await ride({ slots: { anatomy: () => { seen.anatomy++; }, hoof: (h, n, g, roll) => { seen.hoof++; return roll; }, hair: (h, dt, t) => { seen.hair++; stepSprings(h, dt, t); } } });
assert.deepEqual(B.log, A.log); assert.deepEqual(seen, { anatomy: 360, hoof: 1440, hair: 360 }); await assert.rejects(load({ slots: { wings() {} } }));
// 4. 먼지와 불꽃은 되감아도 같다
const sun = C.goldenHour({ elevation: 14 }).dir, d = C.makeDust({ hits: A.tr.hits, sun, ground, cap: 300, burst: 10, shade }), snap = t => { d.userData.tick(t, 700); const g = d.geometry, n = g.drawRange.count; return [n, ...g.attributes.position.array.slice(0, n * 3)]; }; const k = snap(2.2); assert(k[0] > 0); snap(5); assert.deepEqual(snap(2.2), k);
const ev = [{ t: 1, p: new T.Vector3(0, 2, 0) }], len = a => { const o = C.makeSparks({ events: ev, amount: a, shade }); o.userData.tick(1.08); assert(o.visible); const p = o.geometry.attributes.position.array, n = o.geometry.drawRange.count; let L = 0; for (let i = 0; i < Math.min(n, p.length / 3); i += 2) L += Math.hypot(p[i * 3] - p[i * 3 + 3], p[i * 3 + 1] - p[i * 3 + 4], p[i * 3 + 2] - p[i * 3 + 5]); o.userData.tick(3); assert(!o.visible); return L * o.userData.glow; };
const full = len(1), cut = [.6, .5, .4].map(a => +(len(a) / full).toFixed(3)); cut.forEach((x, i) => assert(Math.abs(x - [.6, .5, .4][i]) < .04, '불꽃 ' + cut));
// 5. 해의 고도와 렌즈
for (const e of [12, 14, 16, 18, 20]) assert(Math.abs(Math.asin(C.goldenHour({ elevation: e }).dir.y) * 180 / Math.PI - e) < 1e-6);
assert.deepEqual(Object.keys(LENS), ['24', '35', '50', '85']); assert(Math.abs(lensFov(50, 1.5) - 26.99) < .02); assert(Math.abs(lensFov(24, .5) - 73.74) < .02);
console.log({ 모듈: 'ok', 디딤: A.tr.hits.length, 불꽃_남는_빛: cut });
