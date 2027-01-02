/* GLTFLoader · DRACOLoader · MeshoptDecoder · SkeletonUtils 를 파일 하나로 묶는다.
   three 를 안에 넣지 않고 부르는 쪽이 넘긴 것을 쓰므로, 어느 작품의 three 와도 두 벌이 되지 않는다.
   쓰기(저장소 밖의 빈 폴더에서):  npm i three@0.188.0 meshoptimizer esbuild && node <이 파일> . */
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const from = path.resolve(process.argv[2] || '.'), out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../vendor');
const esbuild = createRequire(path.join(from, 'x.js'))('esbuild'), nm = path.join(from, 'node_modules'), jsm = nm + '/three/examples/jsm';
const rev = JSON.parse(readFileSync(nm + '/three/package.json', 'utf8')).version;
const host = { name: 'host-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'host' })); b.onLoad({ filter: /.*/, namespace: 'host' }, () => ({ contents: 'module.exports = __THREE__;', loader: 'js' })); } };
const r = await esbuild.build({ stdin: { contents: `export { GLTFLoader } from '${jsm}/loaders/GLTFLoader.js'; export { DRACOLoader } from '${jsm}/loaders/DRACOLoader.js'; export { MeshoptDecoder } from '${jsm}/libs/meshopt_decoder.module.js'; export { clone } from '${jsm}/utils/SkeletonUtils.js';`, resolveDir: from }, bundle: true, minify: true, format: 'iife', globalName: 'A', write: false, plugins: [host], legalComments: 'none', target: 'es2020', define: { 'import.meta.url': '__URL__' } });
mkdirSync(out + '/draco', { recursive: true });
writeFileSync(out + '/gltf-addons.js', `/* three.js r${rev.split('.')[1]} 부가 모듈(MIT): GLTFLoader, DRACOLoader, SkeletonUtils.clone · meshoptimizer 해제기(MIT). tools/build-vendor.mjs 로 만든 파일이라 손으로 고치지 않는다 */\nexport default function (__THREE__, __URL__) {\n${r.outputFiles[0].text}return A;\n}\n`);
copyFileSync(nm + '/meshoptimizer/meshopt_simplifier.js', out + '/meshopt_simplifier.js');
for (const f of ['draco_wasm_wrapper.js', 'draco_decoder.wasm']) copyFileSync(jsm + '/libs/draco/gltf/' + f, out + '/draco/' + f);
console.log('vendor OK · three', rev);
