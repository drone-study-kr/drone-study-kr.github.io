/* 전쟁 무대(assets/war-engine/src)를 three.js 를 빼고 묶는다: 공용 r188 한 벌과 공용 재질이 같은 three 를 쓰게 하려는 것이다. 원본 소스는 읽기만 한다
   npm i three@0.188.0 three-mesh-bvh esbuild 를 한 폴더에서 · node <저장소>/assets/usan-master/tools/build-stage.mjs <저장소>
   war-engine/src 를 고치면 war-engine/build.sh 와 함께 이것도 다시 돌린다 */
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs';
const need = createRequire(process.cwd() + '/'), { build } = need('esbuild'), ROOT = path.resolve(process.argv[2]), SRC = ROOT + '/assets/war-engine/src', V = '../../usan-world/vendor/three-r188/three-webgpu.js';
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(d + '/' + f.name) : f.name.endsWith('.js') ? [d + '/' + f.name] : []);
const names = new Set(); for (const f of files(SRC)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'three\/tsl'/g)) m[1].split(',').forEach(x => { x = x.trim().split(/\s+as\s+/)[0]; if (x) names.add(x); });
await build({ entryPoints: [SRC + '/engine.js'], bundle: true, minify: true, format: 'esm', legalComments: 'none', outfile: ROOT + '/assets/usan-master/stages/war-shared.js', nodePaths: [process.cwd() + '/node_modules'], logLevel: 'warning',
  banner: { js: '/* assets/usan-master/tools/build-stage.mjs 가 assets/war-engine/src 에서 만든다. 손으로 고치지 않는다 */' },
  plugins: [{ name: 'one-three', setup(b) {
    b.onResolve({ filter: /three-r188\/three-webgpu\.js$/ }, () => ({ path: V, external: true })); b.onResolve({ filter: /^three\/webgpu$/ }, () => ({ path: V, external: true }));
    b.onResolve({ filter: /^three\/tsl$/ }, () => ({ path: 'tsl', namespace: 'x' })); b.onResolve({ filter: /BloomNode/ }, () => ({ path: 'bloom', namespace: 'x' }));
    b.onLoad({ filter: /^tsl$/, namespace: 'x' }, () => ({ contents: `import { TSL } from '${V}'; export const { ${[...names].join(', ')} } = TSL;` })); b.onLoad({ filter: /^bloom$/, namespace: 'x' }, () => ({ contents: `export { bloom } from '${V}';` }));
  } }] });
console.log('war-shared.js', fs.statSync(ROOT + '/assets/usan-master/stages/war-shared.js').size, 'B · TSL', names.size);
