/* 노르망디 무대의 소스를 three 를 빼고 묶는다(읽기만 한다). npm i three@0.188.0 three-mesh-bvh esbuild 를 한 폴더에서
   node war.mjs <저장소> <나갈 파일> */
import { createRequire } from 'node:module'; import path from 'node:path';
const need = createRequire(process.cwd() + '/'), { build } = need('esbuild'), TSL = await import(need.resolve('three/tsl')), [ROOT, OUT] = process.argv.slice(2).map(p => path.resolve(p));
const V='/repo/assets/usan-world/vendor/three-r188/three-webgpu.js';
await build({entryPoints:[ROOT + '/assets/war-engine/src/engine.js'],bundle:true,format:'esm',outfile:OUT,nodePaths:[process.cwd() + '/node_modules'],logLevel:'warning',plugins:[{name:'t',setup(b){
 b.onResolve({filter:/^\/repo\//},a=>({path:a.path,external:true}));
 b.onResolve({filter:/^three\/webgpu$/},()=>({path:V,external:true}));
 b.onResolve({filter:/^three\/tsl$/},()=>({path:'tsl',namespace:'x'}));b.onResolve({filter:/BloomNode/},()=>({path:'bloom',namespace:'x'}));
 b.onLoad({filter:/^tsl$/,namespace:'x'},()=>{const m=TSL;return{contents:`import {TSL} from '${V}';`+Object.keys(m).filter(k=>k!=='default').map(k=>`export const ${k}=TSL.${k};`).join('')}});
 b.onLoad({filter:/^bloom$/,namespace:'x'},()=>({contents:`export {bloom} from '${V}';`}));
}}]});
