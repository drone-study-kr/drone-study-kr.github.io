// 원본 GLB 를 양자화하고 meshopt 로 압축한다.  node pack.mjs <원본 폴더> <내보낼 폴더>   (필요: @gltf-transform/core extensions functions, meshoptimizer)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { quantize, reorder, dedup } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import fs from 'node:fs'; import path from 'node:path';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); const [src, out, only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); let sum = 0;
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.glb') && (!only || only.split(',').includes(f.slice(0, -4))))) {
  const d = await io.read(path.join(src, f)); d.getRoot().listAccessors().forEach(a => { if (a.getType() === 'VEC4' && a.getArray() instanceof Uint16Array && a.getNormalized()) { /* 정점 색은 16비트 유지 */ } });
  // 질감 좌표는 1 을 넘으므로 정수 타일을 빼지 않고 1/256 단위로만 반올림해 압축이 잘 되게 한다
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const u = p.getAttribute('TEXCOORD_0'); if (u && m.getName().startsWith('body')) { const a = u.getArray(); for (let i = 0; i < a.length; i++) a[i] = Math.round(a[i] * 512) / 512; u.setArray(a); } }
  await d.transform(dedup(), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(POSITION|NORMAL)(_\d+)?$/, patternTargets: /^POSITION$/, quantizePosition: 14, quantizeNormal: 10 }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, f), b); sum += b.length; console.log(f, (fs.statSync(path.join(src, f)).size / 1e6).toFixed(1) + 'MB →', (b.length / 1e6).toFixed(2) + 'MB');
}
console.log('합계', (sum / 1e6).toFixed(1) + 'MB');
