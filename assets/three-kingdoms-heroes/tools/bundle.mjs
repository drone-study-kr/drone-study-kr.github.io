// 화면 코드를 dist/ 로 묶는다. three.js 는 넣지 않고 저장소에 한 벌뿐인 ../usan-world/vendor/three-r188/ 을 부른다(WebGPU 판은 쓸 때만 내려받는다)
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const { build } = createRequire(process.env.WORK + '/')('esbuild'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), V = '../../usan-world/vendor/three-r188/';
const three = { name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: V + 'three.js', external: true })); b.onResolve({ filter: /^three\/webgpu$/ }, () => ({ path: V + 'three-webgpu.js', external: true })); } };
fs.rmSync(root + '/dist', { recursive: true, force: true });
await build({ entryPoints: ['gallery', 'hulao', 'index'].map(n => `${root}/src/${n}.js`), bundle: true, splitting: true, format: 'esm', minify: true, legalComments: 'none', chunkNames: 'core-[hash]', outdir: root + '/dist', logLevel: 'warning', nodePaths: [process.env.WORK + '/node_modules'], plugins: [three] });
fs.copyFileSync(process.env.WORK + '/node_modules/three/LICENSE', root + '/dist/LICENSE-three.txt');
