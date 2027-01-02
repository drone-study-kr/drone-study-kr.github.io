/* 공용 인물 생성기(assets/characters-aaa)를 절차적 fallback 으로 쓰는 다리
   매니페스트: "fallback": { "module": "adapters/characters-aaa.js", "look": "steppe", "role": "mongol-cavalry", "rank": "trooper", "seed": "a1" }
   · look 은 characters-aaa 가 없거나 깨졌을 때 서는 기본 모델이다
   · 그 생성기의 얼굴 · 복식 · 재질을 그대로 쓰고, 움직임은 이 모듈의 8종을 그 뼈대에 옮긴다 */
const AT = '../../../characters-aaa/', VER = '?v=3';
let kit = null;
export default async function (T, entry, renderer) {
  const f = entry.fallback, { CharacterKit } = await import(new URL(AT + 'characters.js' + VER, import.meta.url).href), { build, palette } = await import(new URL(AT + 'src/build.js', import.meta.url).href), { B, BONES } = await import(new URL(AT + 'src/rig.js', import.meta.url).href);
  kit = kit || new CharacterKit(T, renderer, { tier: 'mobile', worker: false });
  const d = kit.dna(f.seed || entry.id, { role: f.role || 'explorer', ...(f.rank ? { rank: f.rank } : {}), prop: 'none' }), m = kit.model(d), a = build(d, f.quality || 'mid', {}).a; kit.got({ id: m.k, q: 'mid', a, pal: palette(a, d), far: null });
  const g = m.geo.mid, rest = m.actor.S.rest, up = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', capeA: 'chest', capeB: 'hips' }; for (const s of ['L', 'R']) Object.assign(up, { ['uarm' + s]: 'chest', ['farm' + s]: 'uarm' + s, ['hand' + s]: 'farm' + s, ['hand' + s + '2']: 'hand' + s, ['wrist' + s]: 'hand' + s, ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s });
  const names = Object.keys(B).sort((p, q) => B[p] - B[q]), world = names.map((n) => { const r = rest[B[n]]; return new T.Matrix4().makeBasis(new T.Vector3(...r.x), new T.Vector3(...r.y), new T.Vector3(...r.z)).setPosition(...r.p); }), bones = names.map((n) => { const b = new T.Bone(); b.name = 'aaa_' + n; return b; });
  const scene = new T.Group(); names.forEach((n, i) => { const p = up[n], b = bones[i]; (p ? bones[B[p]] : scene).add(b); const M = p ? world[B[p]].clone().invert().multiply(world[i]) : world[i].clone(); M.decompose(b.position, b.quaternion, b.scale); if (/^(prop|load|shield|hand[LR]2)$/.test(n)) b.scale.setScalar(1e-4); });
  const mesh = new T.SkinnedMesh(g, m.slot.p.mat); scene.add(mesh); scene.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones, world.map((w) => w.clone().invert())), new T.Matrix4());
  return { scene, animations: [], procedural: true, bones: Object.fromEntries(names.filter((n) => !/2$|cape|prop|load|shield|wrist/.test(n)).map((n) => [n, 'aaa_' + n])) };
}
