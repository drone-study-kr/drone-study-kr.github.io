/* src/ → usan-human.js 한 파일. three.js 는 공용 r188 한 벌. node assets/usan-human/tools/build.mjs */
import { build } from 'esbuild'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), V = '../usan-world/vendor/three-r188/three-webgpu.js', ext = () => ({ path: V, external: true });
await build({ entryPoints: [path.join(root, 'src/index.js')], outfile: path.join(root, 'usan-human.js'), bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', logOverride: { 'duplicate-object-key': 'silent' }, banner: { js: '/*! usan-human 1.0.0 — 소스는 src/, 묶는 법은 tools/build.mjs */' }, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /vendor\/three-r188|^three$/ }, ext); } }] });
