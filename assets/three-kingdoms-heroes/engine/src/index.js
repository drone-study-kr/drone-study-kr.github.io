// 공통 엔진의 입구. 모형을 불러오고(Pack), 인물(Hero)과 말(Horse)을 돌려준다
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { loadDetail } from './materials.js';
import { Hero } from './hero.js';
import { Horse, GAITS, strideHz, foot, HOOF } from './horse.js';
export class Pack {
  constructor({ base = './', detailSize = 512, version = '', low = false } = {}) { Object.assign(this, { base, detailSize, low, v: version ? '?v=' + version : '' }); this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); this.cache = new Map(); }
  detail() { return this._d || (this._d = loadDetail(this.resolve('textures/detail.webp'), this.detailSize)); }
  resolve(p) { return (this.files && this.files[p]) || this.base + p + this.v; }
  load(id) { if (!this.cache.has(id)) this.cache.set(id, Promise.all([this.loader.loadAsync(this.resolve(`models/${id}.glb`)), this.detail()]).then(async ([g, d]) => { const h = g.scene.children[0].userData.horse ? new Horse(g, d, { low: this.low }) : new Hero(g, d, { low: this.low }); await h.ready; return h; })); return this.cache.get(id); }
}
// 사진관 조명: 그림 파일 없이 빛나는 판으로 환경광을 만든다
export function studio(renderer) {
  const s = new T.Scene(), pm = new T.PMREMGenerator(renderer), box = (x, y, z, w, h, d, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), new T.ShaderMaterial({ side: T.BackSide, fragmentShader: 'varying vec3 v; void main(){ float h = normalize(v).y; vec3 c = mix(vec3(.085,.060,.045), vec3(.16,.17,.20), smoothstep(-.25,.35,h)); c = mix(c, vec3(.30,.34,.42), smoothstep(.35,1.,h)); gl_FragColor = vec4(c,1.); }', vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }' })));
  box(-9, 8, 9, 8, 6, .2, 0xffe2bd, 6.5); box(11, 5, 5, 4, 9, .2, 0xbfd4ff, 3.2); box(-3, 4, -12, 9, 5, .2, 0xffb877, 4.2); box(10, 3, -9, 2, 10, .2, 0x8fb6ff, 5.5); box(0, 13, 2, 9, 9, .2, 0xffffff, 1.7); box(0, 1, 14, 3, 1, .2, 0xffffff, 1.2);
  const t = pm.fromScene(s, .035).texture; pm.dispose(); return t;
}
export * from './wind.js'; export * from './util.js'; export { registerMoves } from './moves.js'; export { torchFire } from './fire.js';
export { T, Hero, Horse, GAITS, strideHz, foot, HOOF, OrbitControls };
