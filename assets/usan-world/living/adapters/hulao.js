// 호로관(삼영전여포 60초)에 얹는 연결부. 작품 파일은 고치지 않는다: 작품이 내놓은 window.hulao 를 밖에서 받는다
//   <script type="module">import { attach } from '…/usan-world/living/adapters/hulao.js'; await attach(window.hulao)</script>
import { createLiving } from '../index.js';
const PICK = { mobile: 'mobile', high: 'high', ultra: 'ultra' };
export async function attach(H, { tier = '', level = null, ...rest } = {}) {
  const gpu = !!H.tier.gpu, T = await import(gpu ? '../../vendor/three-r188/three-webgpu.js' : '../../vendor/three-r188/three.js'), scene = H.field.group.parent, B = await import('./hulao-data.js');
  // 작품이 고른 화질 단계를 따른다. 휴대폰이면 기기를 한 번 더 보아 보급형은 lite 로 낮춘다
  const L = await createLiving({ T, renderer: H.renderer, scene, camera: H.cam, sun: H.golden.dir, ground: { height: B.ground, half: 62, z: 6 }, wind: B.WIND, tier: tier || (H.tier.name === 'mobile' ? 'auto' : PICK[H.tier.name]), level, ...rest });
  const ridges = H.field.group.children.find(o => o.isGroup && o.children.length === 2 && o.children[0].material.fog === false), tuft = H.field.group.children.find(o => o.isInstancedMesh && o.geometry.attributes.position.count === 15), flags = []; H.field.group.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'PlaneGeometry') flags.push(o); });
  L.terrain(H.field.land, B.LAND); if (ridges) ridges.children.forEach((m, i) => L.backdrop(m, B.RIDGE[i])); L.air(B.AIR); if (tuft) L.sway(tuft, { from: 0, to: .3, bend: .16 }); flags.forEach(f => L.sway(f, { axis: 'x', from: 0, to: 1.25, bend: .30 })); L.motes(B.MOTES);
  // 작품이 그리기 바로 앞에서 부른다. 작품의 시계(S.t) 하나만 쓴다
  const old = scene.onBeforeRender; let last = 0; scene.onBeforeRender = function (...a) { old.apply(this, a); const n = performance.now(); L.tick(H.S.t, H.S.play && last ? n - last : 0); last = n; };
  return { ...L, L, detach() { scene.onBeforeRender = old; L.dispose(); } };
}
