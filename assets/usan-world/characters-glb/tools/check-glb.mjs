/* 커밋하기 전에: node assets/usan-world/characters-glb/tools/check-glb.mjs
   manifest.json 과 .glb 를 읽어 라이선스 칸 · 크기 · 뼈대 · 동작 8칸을 살핀다. 🔴 이 하나라도 있으면 1 로 끝난다. 설치할 것은 없다 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { peek, pickClip, checkLicense } from '../src/loader.js';
import { readName } from '../src/rig.js';
import { SLOTS } from '../src/motions.js';
const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/models')), M = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), NEED = ['hips', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
let bad = 0, warn = 0, filled = 0; const red = (s) => { bad++; console.log('   🔴 ' + s); }, yel = (s) => { warn++; console.log('   🟡 ' + s); }, used = new Set(['manifest.json']);
for (const [kind, list] of [['person', M.characters || {}], ['mount', M.mounts || {}]]) for (const [id, e] of Object.entries(list)) {
  if (!e.file) { console.log(`⚪ ${id}: 파일 칸이 비어 있음 → 절차적 모델`); continue; } used.add(e.file); for (const f of Object.values(e.clipFiles || {})) used.add(f); const p = path.join(dir, e.file); if (!existsSync(p)) { console.log(`⚪ ${id}`); yel(`${e.file} 가 없음 → 절차적 모델로 나오지만 브라우저에 404 가 남는다`); continue; }
  const b = readFileSync(p), j = peek(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); if (!j) { console.log(`⚫ ${id}`); red(`${e.file} 는 GLB 가 아님(.gltf · .fbx 이거나 Git LFS 주소 파일)`); continue; }
  if (j.asset.extras && j.asset.extras.usanPlaceholder) { console.log(`⚪ ${id}: 빈 자리 → 절차적 모델`); continue; } filled++;
  const acc = j.accessors || [], prim = (j.meshes || []).flatMap((m) => m.primitives), tri = Math.round(prim.reduce((s, q) => s + (q.indices !== undefined ? acc[q.indices].count : acc[q.attributes.POSITION].count) / 3, 0)), mb = b.length / 1048576, ext = new Set(j.extensionsUsed || []), names = (j.nodes || []).map((n) => n.name || ''), clips = (j.animations || []).map((a) => ({ name: a.name || '' }));
  console.log(`🟢 ${id}: ${e.file} · ${mb.toFixed(2)} MB · 삼각형 ${tri.toLocaleString()} · 그리기 ${prim.length}회 · 동작 ${clips.length}개 · ${e.license || '라이선스 없음'}`);
  const L = checkLicense(e); if (L.code === 'license-missing') red(`라이선스 칸이 비어 있음: ${L.miss.join(', ')}`); else if (!L.ok) red('redistributable 이 true 가 아님. 공개 저장소에 올리는 것이 곧 원본 배포이므로 이 파일을 커밋하지 않는다'); if (names.some((n) => /^mixamorig/i.test(n))) yel('Mixamo 뼈대 이름이 있음. Mixamo 에서 받은 인물이나 동작이면 커밋하지 않는다(원본 파일 배포 금지). 이름만 같은 다른 자료면 source 에 출처를 적는다'); if (e.license && !/^CC0/i.test(e.license) && !e.author) yel('CC0 가 아니면 author(만든이)도 적는다');
  if (mb > 3) yel(`목표 1~3 MB 를 넘음(${mb.toFixed(1)} MB). README_GLB.md 3장의 압축 명령을 돌린다`); if (!ext.has('EXT_meshopt_compression') && !ext.has('KHR_meshopt_compression') && !ext.has('KHR_draco_mesh_compression')) yel('Meshopt · Draco 압축이 없음'); if (ext.has('KHR_texture_basisu')) red('KTX2(Basis) 그림은 읽지 못함. WebP 로 바꾼다'); if (tri > 40000) yel(`삼각형 ${tri.toLocaleString()}. 근경 여러 명을 세우려면 1만~4만이 알맞다`); if (prim.length > 6) yel(`재질 조각이 ${prim.length}개. 한 명에 그리기 ${prim.length}회가 든다`); if (!(j.skins || []).length) red('뼈대(skin)가 없음 → 절차적 모델로 나온다');
  const got = new Set(); let trunk = 0; for (const n of names) { const r = readName(n); if (!r) continue; r[0] === 'trunk' ? trunk++ : got.add(r[0] + r[1]); } const over = e.bones || {}, miss = NEED.filter((k) => !got.has(k) && !over[k]); if (kind === 'person' && miss.length) yel(`이름을 알아보지 못한 관절: ${miss.join(', ')}. bones 칸에 적으면 빠진 동작을 채울 수 있다`);
  const want = kind === 'mount' ? ['idle', 'walk', 'gallop'] : SLOTS, line = want.map((s) => { if ((e.clipFiles || {})[s]) return `${s} ← 파일 ${e.clipFiles[s]}`; const c = pickClip(clips, s, (e.clips || {})[s]); if ((e.clips || {})[s] && !c) red(`clips.${s} 에 적은 "${e.clips[s]}" 동작이 파일에 없음`); return `${s} ← ${c ? c.name : kind === 'person' && !miss.length ? '(절차적 동작)' : '(비슷한 동작)'}`; }); console.log('   ' + line.join(' · '));
  for (const f of Object.values(e.clipFiles || {})) if (!existsSync(path.join(dir, f))) red(`동작 파일 ${f} 가 없음`);
}
for (const f of readdirSync(dir)) if (!used.has(f) && /\.(glb|gltf|fbx|bvh|bin)$/i.test(f)) red(`${f} 가 매니페스트에 없음. 라이선스를 적지 않은 파일은 두지 않는다`);
console.log(`\n채운 자리 ${filled} · 🔴 ${bad} · 🟡 ${warn}`); process.exit(bad ? 1 : 0);
