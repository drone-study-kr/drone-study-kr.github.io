/* 소스(src/) → usan-engine-gpt.js 한 파일. three.js 는 밖에 둔다(공용 r188 한 벌)
   npm i --no-save esbuild@0.28.2 && node assets/usan-engine-gpt/tools/build.mjs */
import { build } from 'esbuild'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
await build({ entryPoints: [path.join(root, 'src/index.js')], outfile: path.join(root, 'usan-engine-gpt.js'), bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', banner: { js: '/*! USAN ENGINE GPT판 1.0.0 — 소스는 src/, 묶는 법은 tools/build.mjs */' }, plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /vendor\/three-r188/ }, () => ({ path: '../usan-world/vendor/three-r188/three-webgpu.js', external: true })); } }] });
