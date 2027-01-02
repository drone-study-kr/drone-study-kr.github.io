/* 재질 견본 무대: 견본 쪽(lab.html), 성능 재기, 견본 사진이 함께 쓴다. 작품에서는 부르지 않는다 */
import { KINDS } from './table.js';
import { facade, bevelBox, BUILDINGS } from './building.js';
export const VIEWS = ['kinds', 'normandy', 'sail', 'roman', 'egypt', 'hulao', 'land', 'bench'];
export function makeStage(THREE, renderer, um) {
  const T = THREE, S = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .05, 600), sunDir = new T.Vector3(-.56, .46, .69).normalize();
  const sky = new T.Mesh(new T.SphereGeometry(300, 40, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sun: { value: sunDir }, k: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 sun;uniform float k;void main(){vec3 n=normalize(d);float g=max(0.,dot(n,sun));vec3 c=mix(vec3(.66,.66,.64),vec3(.15,.27,.50),smoothstep(0.,.55,n.y));c=mix(c,vec3(.20,.165,.125),smoothstep(.01,-.08,n.y));c+=vec3(1.,.74,.44)*(pow(g,7.)*.28+pow(g,420.)*14.*k);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  S.add(sky); const pm = new T.PMREMGenerator(renderer), es = new T.Scene(), tm = renderer.toneMapping; es.add(sky.clone()); renderer.toneMapping = T.NoToneMapping; const env = pm.fromScene(es, .02, .1, 900); renderer.toneMapping = tm; S.environment = env.texture; pm.dispose();
  const sun = new T.DirectionalLight(0xffe2bd, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .035; Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); sun.position.copy(sunDir).multiplyScalar(34); S.add(sun, sun.target);
  let root = null, house = null, view = '';
  const put = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; root.add(o); return o; }, ground = (m, s = 160) => { const o = put(new T.PlaneGeometry(s, s, 1, 1).rotateX(-Math.PI / 2), m); o.castShadow = false; return o; };
  const LAND = { normandy: [{ kind: 'soil', color: [.17, .135, .09] }, { kind: 'stone', color: [.30, .27, .21], noise: .5, tile: 2 }], sail: [{ kind: 'sand', color: [.42, .34, .23] }, { kind: 'stone', color: [.36, .31, .23], noise: .7 }], roman: [{ kind: 'soil', color: [.27, .19, .115] }, { kind: 'sand', color: [.40, .30, .19], noise: .6 }], egypt: [{ kind: 'sand' }, { kind: 'soil', color: [.36, .25, .14], noise: .35 }], hulao: [{ kind: 'soil', color: [.31, .21, .12] }, { kind: 'sand', color: [.38, .275, .165], noise: .5 }] };
  const DIM = { normandy: [10, 6.4, 4, 2], sail: [10, 8.6, 4, 2], roman: [10.5, 8, 4, 2], egypt: [11, 8.5, 3, 1], hulao: [12, 8, 3, 2] };
  function clear() { if (!root) return; S.remove(root); root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); root = null; house = null; }
  function build(name, o = {}) {
    const [w, h, cols, rows] = DIM[name]; house = facade(T, um, name, { w, h, cols, rows, ...o }); root.add(house.group); return house;
  }
  function show(v, o = {}) {
    clear(); view = v; root = new T.Group(); S.add(root); cam.fov = 36;
    if (v === 'kinds') {
      KINDS.forEach((k, i) => { const x = (i % 4 - 1.5) * 2.35, y = i < 4 ? 3.55 : 1.15, m = k === 'water' ? um.water({ foam: .5 }) : um.material(k, k === 'metal' ? { rust: .8 } : {}); put(new T.SphereGeometry(.98, 96, 64), m, x, y, 0); });
      ground(um.terrain([{ kind: 'soil', color: [.20, .16, .12] }, { kind: 'sand', color: [.34, .28, .20], noise: .5 }])); cam.position.set(0, 2.9, 9.6); cam.lookAt(0, 2.2, 0);
    } else if (BUILDINGS[v]) { build(v, o); ground(um.terrain(LAND[v])); const c = o.cam || [-5.6, 2.3, 10.8, .2, 3.3, 0]; cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
    else if (v === 'land') {
      const g = new T.PlaneGeometry(220, 220, 220, 220).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z + 46); p.setY(i, 15 * Math.exp(-(((r - 34) / 15) ** 2)) * (.55 + .45 * Math.sin(x * .11 + z * .05)) + .35 * Math.sin(x * .33) * Math.cos(z * .27) + .9 * Math.sin(z * .08 + 1) - 1.1); } g.computeVertexNormals();
      const q = put(g, um.terrain([{ kind: 'sand', color: [.46, .36, .23] }, { kind: 'soil', color: [.23, .165, .10], noise: .5, height: [-.3, 1.2] }, { kind: 'stone', color: [.34, .295, .225], tile: 5, slope: [.10, .26] }], { wet: -1.15, bump: 1.3 })); q.castShadow = true; put(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), um.water({ foam: .25, tile: 7 }), 0, -1.55, 0); cam.fov = 40; cam.position.set(6, 2.6, 30); cam.lookAt(-4, 2.2, -10);
    } else if (v === 'bench') { build('roman'); root.children[0].position.set(0, 0, -3); ground(um.terrain([{ kind: 'sand' }, { kind: 'soil', noise: .5 }, { kind: 'stone', slope: [.1, .3], noise: .6 }])); KINDS.forEach((k, i) => put(new T.SphereGeometry(.55, 48, 32), k === 'water' ? um.water() : um.material(k, { space: 'object' }), (i - 3.5) * 1.3, .55, 1.2)); cam.position.set(-3.6, 2.2, 10.2); cam.lookAt(0, 2.6, 0); }
    cam.updateProjectionMatrix(); return house;
  }
  return { scene: S, cam, sun, show, clear, get house() { return house; }, get view() { return view; }, bevelBox, size(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); }, dispose() { clear(); env.dispose(); sun.dispose(); sky.geometry.dispose(); sky.material.dispose(); } };
}
