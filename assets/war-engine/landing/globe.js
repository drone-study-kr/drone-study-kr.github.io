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
  positionGeometry,
  uniform,
  abs,
  asin,
  mx_fractal_noise_float,
  mx_noise_vec3,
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
  /* 땅빛은 위도와 마른 띠로 나눈다: 숲 → 초원 → 사막(북아프리카·아라비아·중앙아시아) → 툰드라와 얼음.
     실제 1944년의 위성 사진은 없으므로 식생을 어림한 모식이다 */
  const s0 = positionGeometry.normalize(),
    lat = asin(clamp(s0.y, -1, 1)).mul(180 / Math.PI),
    lon = q.x.mul(360).sub(180),
    grain = mx_fractal_noise_float(s0.mul(9), 4).toVar(),
    fineN = mx_fractal_noise_float(s0.mul(46), 3).toVar();
  const la = lat.add(grain.mul(7)),
    lo = lon.add(grain.mul(9));
  const band = (a, b, c, d, v) => smoothstep(a, b, v).mul(smoothstep(d, c, v));
  const dry = clamp(
    band(13, 19, 30, 36, la)
      .mul(band(-20, -15, 62, 74, lo))
      .add(band(34, 39, 45, 51, la).mul(band(48, 56, 100, 112, lo)).mul(0.8))
      .add(band(-31, -26, -19, -14, la).mul(band(11, 15, 22, 27, lo)).mul(0.8))
      .add(band(24, 29, 38, 43, la).mul(band(-120, -114, -104, -98, lo)).mul(0.75)),
    0,
    1,
  );
  const cold = smoothstep(56, 69, la),
    icy = clamp(
      smoothstep(60, 66, la.add(hill.mul(3))).mul(band(-60, -52, -22, -16, lon)).add(smoothstep(77, 82, la)),
      0,
      1,
    ),
    tropic = smoothstep(14, 5, abs(la));
  let soil = mix(vec3(0.085, 0.118, 0.05), vec3(0.15, 0.158, 0.075), clamp(grain.add(0.5), 0, 1));
  soil = mix(soil, vec3(0.036, 0.085, 0.032), tropic);
  soil = mix(soil, vec3(0.44, 0.325, 0.185), dry);
  soil = mix(soil, vec3(0.12, 0.122, 0.095), cold.mul(0.75));
  soil = mix(soil, vec3(0.2, 0.17, 0.125), smoothstep(0.62, 0.95, hill).mul(0.55));
  soil = mix(soil, vec3(0.72, 0.78, 0.84), icy);
  const terrain = soil.mul(hill.mul(1.25).add(0.45)).mul(fineN.mul(0.24).add(1));
  const sea = mix(vec3(0.026, 0.105, 0.15), vec3(0.004, 0.014, 0.046), ocean);
  const incidence = clamp(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0, 1);
  const sunDir = normalize(vec3(0.84, 0.56, 0.62));
  const light = smoothstep(-0.18, 0.85, dot(normalWorld, sunDir));
  /* 구름: 결을 비틀어 소용돌이와 전선처럼 늘인다. 가까이 내려가면 걷혀 해안이 드러난다 */
  const mark = uniform(0),
    veil = uniform(1),
    tick = uniform(0);
  const cs = s0.add(vec3(0, 0, tick.mul(0.0012))),
    swirl = mx_noise_vec3(cs.mul(2.6)).mul(0.24),
    cn = mx_fractal_noise_float(cs.mul(vec3(3.1, 5.2, 3.1)).add(swirl.mul(4)), 5).toVar(),
    storm = smoothstep(0.02, 0.5, cn.add(smoothstep(28, 52, abs(lat)).mul(0.2)).sub(0.05)),
    cloud = storm.mul(veil).mul(0.86).toVar(),
    shade = smoothstep(0.02, 0.5, mx_fractal_noise_float(cs.add(sunDir.mul(0.012)).mul(vec3(3.1, 5.2, 3.1)).add(swirl.mul(4)), 3))
      .mul(veil)
      .mul(0.3);
  const lineGlow = vec3(1.5, 1.02, 0.36);
  const halfway = normalize(sunDir.add(normalize(cameraPosition.sub(positionWorld)))),
    glint = pow(clamp(dot(normalWorld, halfway), 0, 1), 26).mul(0.05).mul(veil);
  const rim = pow(incidence.oneMinus(), 3);
  /* 해안선 한 줄: 지도 컷에서 프랑스 해안이 또렷하게 읽힌다 */
  const edge = smoothstep(0.5, 0, abs(landMask.sub(0.5)).sub(0.02)).mul(veil.oneMinus()).mul(0.16);
  /* 1944년 6월 6일의 다섯 상륙 해안이 놓인 바닷가(유타~소드)만 금빛 띠로 짚는다 */
  const soft = texture(coast, xy).level(3.2).r,
    shoreBand = smoothstep(0.35, 0.8, abs(soft.mul(2).sub(1)).oneMinus())
      .mul(band(-1.34, -1.25, -0.22, -0.13, lon))
      .mul(band(49.18, 49.23, 49.52, 49.58, lat))
      .mul(mark);
  const surface = mix(sea.add(vec3(1, 0.9, 0.72).mul(glint)), terrain, landMask)
    .add(vec3(0.5, 0.46, 0.34).mul(edge))
    .mul(shade.oneMinus());
  m.colorNode = mix(surface.mul(1.5), vec3(0.8, 0.84, 0.88).mul(cn.mul(0.3).add(0.85)), cloud)
    .mul(light.mul(0.95).add(0.03))
    .add(lineGlow.mul(shoreBand))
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
    mark.value = close ? ss(9.5, 10.5, t) * (0.72 + 0.14 * Math.sin(t * 3.4)) : 0;
    veil.value = close ? 0 : lerp(1, 0.34, v);
    tick.value = t;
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
