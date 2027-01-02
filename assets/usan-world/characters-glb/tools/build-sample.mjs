/* CC0 표본 GLB 두 개와 빈 자리 파일을 만든다. 표본의 출처와 라이선스는 assets/models/manifest.json 에 적혀 있다
   쓰기(저장소 밖에서): npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
     node <이 파일> <npm 폴더> <mesh2motion 원본 폴더: model.glb · horse.glb · clips/ · hclips/> */
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
const [npm, src] = process.argv.slice(2).map((p) => path.resolve(p)), R = createRequire(npm + '/x.js'), get = (n) => import(pathToFileURL(R.resolve(n)).href), out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/models/');
const { NodeIO } = await get('@gltf-transform/core'), { ALL_EXTENSIONS } = await get('@gltf-transform/extensions'), F = await get('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await get('meshoptimizer'); await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
/* 다른 파일의 동작을 뼈 이름으로 옮겨 담는다. part(뼈 이름) 이 거짓이면 뺀다 */
async function clip(doc, file, name, o) {
  o = o || {}; const from = await io.read(file), A = from.getRoot().listAnimations()[0], nodes = new Map(doc.getRoot().listNodes().map((n) => [n.getName(), n])), buf = doc.getRoot().listBuffers()[0], anim = o.into || doc.createAnimation(name); let end = 0; A.listSamplers().forEach((s) => end = Math.max(end, s.getInput().getMax([])[0]));
  for (const c of A.listChannels()) { const n = c.getTargetNode(), p = c.getTargetPath(), t = n && nodes.get(n.getName()); if (!t || p === 'scale' || p === 'translation' && !/^(root|pelvis|hips)$/.test(n.getName()) || o.part && !o.part(n.getName())) continue; const s = c.getSampler(); let T = Array.from(s.getInput().getArray()), V = []; const q = s.getOutput(), e = []; for (let i = 0; i < q.getCount(); i++) V.push(...q.getElement(i, e)); const k = q.getElementSize();
    if (o.to) { /* 길이를 맞춘다: fit 은 늘이기, loop 는 되풀이 */ const t0 = T, v0 = V, L = t0.length; if (o.loop) { T = []; V = []; const times = Math.round(o.to / end); for (let r = 0; r < times; r++) for (let i = r ? 1 : 0; i < L; i++) { T.push((r + t0[i] / end) * o.to / times); V.push(...v0.slice(i * k, i * k + k)); } } else T = t0.map((x) => x / end * o.to); }
    const inp = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(T)).setBuffer(buf), ou = doc.createAccessor().setType(q.getType()).setArray(new Float32Array(V)).setBuffer(buf), S = doc.createAnimationSampler().setInput(inp).setOutput(ou).setInterpolation(s.getInterpolation() === 'CUBICSPLINE' ? 'LINEAR' : s.getInterpolation()); anim.addSampler(S).addChannel(doc.createAnimationChannel().setTargetNode(t).setTargetPath(p).setSampler(S)); }
  return anim;
}
async function save(doc, name) { doc.getRoot().getAsset().copyright = 'CC0 1.0 - Mesh2Motion'; await doc.transform(F.resample(), F.dedup(), F.prune(), F.meshopt({ encoder: MeshoptEncoder, level: 'high' })); const b = await io.writeBinary(doc); writeFileSync(out + name, b); console.log(name, b.byteLength); }
{
  const d = await io.read(src + '/model.glb'); d.getRoot().listAnimations().forEach((a) => a.dispose()); const c = (f) => src + '/clips/' + f + '.glb', upper = (n) => /spine_0[23]|clavicle|arm|hand|index|middle|ring|pinky|thumb|neck|head/.test(n);
  await clip(d, c('idle-a'), 'idle'); await clip(d, c('walk'), 'walk'); await clip(d, c('jog'), 'run'); await clip(d, c('jump-land'), 'disembark'); await clip(d, c('spear-thrust'), 'spear_thrust'); await clip(d, c('sword-attack'), 'sword_slash'); await clip(d, c('hit-chest'), 'hit_recoil', { to: .8 });
  const a = await clip(d, c('mount-idle'), 'cavalry_gallop_slash', { to: 2, part: (n) => !upper(n) }); await clip(d, c('one-hand-slash-combo'), '', { into: a, to: 2, part: upper }); await save(d, 'sample-person.glb');
}
{ const d = await io.read(src + '/horse.glb'); d.getRoot().listAnimations().forEach((a) => a.dispose()); for (const [f, n] of [['idle', 'idle'], ['walk', 'walk'], ['run', 'gallop']]) await clip(d, src + '/hclips/' + f + '.glb', n); await save(d, 'sample-horse.glb'); }
/* 빈 자리 파일: 유효한 glTF 이지만 모형이 없다. 읽는 쪽은 usanPlaceholder 를 보고 절차적 모델로 간다 */
const m = JSON.parse(readFileSync(out + 'manifest.json', 'utf8')); for (const e of Object.values({ ...m.characters, ...m.mounts })) { if (!e.file || existsSync(out + e.file)) continue; let j = JSON.stringify({ asset: { version: '2.0', generator: 'characters-glb placeholder', extras: { usanPlaceholder: true } }, scene: 0, scenes: [{ nodes: [] }] }); while (j.length % 4) j += ' '; const b = Buffer.alloc(20 + j.length); b.writeUInt32LE(0x46546c67, 0); b.writeUInt32LE(2, 4); b.writeUInt32LE(b.length, 8); b.writeUInt32LE(j.length, 12); b.writeUInt32LE(0x4e4f534a, 16); b.write(j, 20, 'latin1'); writeFileSync(out + e.file, b); console.log('빈 자리', e.file); }
