import {
  Scene,
  SphereGeometry,
  Mesh,
  MeshBasicNodeMaterial,
  PerspectiveCamera,
  CanvasTexture,
  TextureLoader,
  Vector3,
  Points,
  PointsMaterial,
  Float32BufferAttribute,
  BufferGeometry,
  BackSide,
  AdditiveBlending,
} from 'three/webgpu';
import {
  texture,
  uv,
  vec3,
  vec2,
  dot,
  mix,
  clamp,
  smoothstep,
  pow,
  normalWorld,
  normalize,
  cameraPosition,
  positionWorld,
} from 'three/tsl';
import { land, channel } from './land.js';
import { lerp, ss, rng } from '../src/util.js';

const rad = Math.PI / 180;
const globePoint = (lon, lat) =>
  new Vector3(
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.sin(lat * rad),
    -Math.cos(lat * rad) * Math.sin(lon * rad),
  );
function mask(path, w, h, dx, dy, scale) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'black';
  g.fillRect(0, 0, w, h);
  g.scale(scale, scale);
  g.translate(-dx, -dy);
  g.fillStyle = 'white';
  g.fill(new Path2D(path), 'evenodd');
  const map = new CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}
export async function globe(renderer) {
  const scene = new Scene(),
    camera = new PerspectiveCamera(38, 1, 0.0003, 90);
  const loader = new TextureLoader();
  const [relief, depth] = await Promise.all([
    loader.loadAsync('../discovery-3d-embed/relief-8k.webp'),
    loader.loadAsync(window.__EARTH['4k'].depth),
  ]);
  const world = mask(land, 4096, 2048, 0, 0, 1);
  const coast = mask(channel, 3840, 2160, 1940, 395, 16);
  const m = new MeshBasicNodeMaterial();
  const q = uv(),
    xy = q.mul(vec2(4096, 2048)).sub(vec2(1940, 1518)).div(vec2(240, 135));
  const inset = smoothstep(0, 0.07, xy).mul(smoothstep(1, 0.93, xy));
  const landMask = mix(texture(world, q).r, texture(coast, xy).r, inset.x.mul(inset.y));
  const mountains = texture(relief, q).r.sub(0.5),
    ocean = texture(depth, q).r;
  const hill = clamp(mountains.mul(4.9).add(0.44), 0, 1);
  const terrain = mix(vec3(0.087, 0.143, 0.125), vec3(0.61, 0.53, 0.33), hill);
  const sea = mix(vec3(0.032, 0.132, 0.185), vec3(0.004, 0.013, 0.045), ocean);
  const incidence = clamp(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0, 1);
  const light = smoothstep(-0.18, 0.85, dot(normalWorld, normalize(vec3(0.84, 0.56, 0.62))));
  const rim = pow(incidence.oneMinus(), 3);
  m.colorNode = mix(sea, terrain, landMask)
    .mul(light.mul(0.88).add(0.12))
    .add(vec3(0.12, 0.38, 0.65).mul(rim).mul(light.add(0.17)));
  scene.add(new Mesh(new SphereGeometry(1, 384, 192), m));
  const glow = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: BackSide,
    blending: AdditiveBlending,
  });
  glow.colorNode = vec3(0.13, 0.41, 0.87);
  glow.opacityNode = pow(smoothstep(0.01, 0.26, incidence), 3).mul(0.4);
  scene.add(new Mesh(new SphereGeometry(1.032, 192, 96), glow));
  const stars = [],
    r = rng(606);
  for (let i = 0; i < 6400; i++) {
    stars.push(
      ...globePoint(360 * r(), Math.asin(2 * r() - 1) / rad)
        .multiplyScalar(24)
        .toArray(),
    );
  }
  const sky = new BufferGeometry();
  sky.setAttribute('position', new Float32BufferAttribute(stars, 3));
  scene.add(new Points(sky, new PointsMaterial({ size: 1.1, sizeAttenuation: false, color: 0x7c8fae })));
  const marker = globePoint(-0.88, 49.37);
  return (t, orbit, w, h) => {
    const close = t >= 9,
      u = ss(0, 3, t),
      v = ss(3, 6, t),
      z = ss(9, 12, t);
    const lon = close ? lerp(-2, -0.94, z) : lerp(-38, 2, u) + 3 * v;
    const lat = close ? lerp(50.7, 49.74, z) : lerp(19, 41, u) + 8 * v;
    const range = close
      ? lerp(0.27, 0.084, z)
      : Math.exp(lerp(Math.log(2.95), Math.log(1.74), u) + v * Math.log(0.82 / 1.74));
    camera.aspect = w / h;
    camera.position
      .copy(globePoint(lon + orbit.x, Math.max(-89, Math.min(89, lat + orbit.y))))
      .multiplyScalar(1 + range * orbit.zoom * Math.max(1, 0.92 / camera.aspect));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setClearColor(0x030710, 1);
    renderer.render(scene, camera);
    if (!close || camera.position.dot(marker) < 1) return;
    const pt = marker.clone().project(camera);
    return [(pt.x + 1) * w * 0.5, (1 - pt.y) * h * 0.5];
  };
}
