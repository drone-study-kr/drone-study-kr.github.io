/* 노르망디 해변 — 1944년 6월 6일 새벽, 상륙 직전의 빈 해변. 병사와 전투는 그리지 않는다. 땅 z<0, 바다 z>0, 1 단위 = 1 m
   지형 식과 모형은 2차 세계대전 3D 명장면(assets/war-engine)의 노르망디를 따른다 */
import * as THREE from 'three';
import { ROOT, picture, sky, SKY_GLSL, tile, rg, mat4, instanced, model, rng, fbm, ss, clamp } from '../kit.js';

/* 모래톱 → 자갈 → 절벽. d = 물가에서 뭍으로 들어간 거리 */
export function H(x, z) {
  const d = -z, cl = 62 + 9 * Math.sin(x * .021 + 1) + 15 * (fbm(x * .02, 3) - .5) + 11 * (fbm(x * .075 + 5, 1) - .5), w = ss(cl, cl + 19, d), n = fbm(x * .05 + 40, z * .05 + 40);
  if (d < 0) return d * .034 - .05;
  return d * .028 - .05 + .30 * (fbm(x * .11 + 40, z * .11 + 40) - .45) * ss(4, 18, d) + 2.6 * ss(cl - 20, cl, d) * n + w * (27 + 9 * fbm(x * .016, 7) + 3.5 * (n - .5)) + 7.5 * w * (1 - w) * 4 * (fbm(x * .09 + 2, d * .03) - .5) + 3.2 * w * (1 - w) * 4 * (fbm(x * .31, d * .12 + 9) - .5) + 7 * ss(cl, cl + 120, d) * n;
}

export async function build({ low }) {
  const g = new THREE.Group(), r = rng(606), LOW = [.155, .175, .205];
  const [pano, rip, soil, soilN, foam] = await Promise.all([picture(ROOT + 'assets/war-engine/tex/sky-dawn.webp'), tile('n5', 1, false), tile('c6', .16), tile('n6', .16, false), tile('c5', 1, false)]);
  /* 파노라마의 해는 방위각 39° 에 있다. 바다를 보고 섰을 때 오른쪽 앞(북동쪽)으로 돌린다 */
  const rot = (38.8 - 118) / 360, skyOpt = { rot, gain: 1.15, tint: [1, 1, 1.03], low: LOW };
  g.add(sky(pano, skyOpt));
  const sunD = new THREE.Vector3(-.47, .26, .88).normalize(), sun = new THREE.DirectionalLight(new THREE.Color(1, .72, .50), 2.3); sun.position.copy(sunD).multiplyScalar(160); sun.target.position.set(0, 0, -14); sun.castShadow = true;
  { const c = sun.shadow.camera; c.left = -75; c.right = 75; c.bottom = -45; c.top = 45; c.near = 20; c.far = 320; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .06; }
  g.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(.50, .60, .76), new THREE.Color(.19, .17, .15), 1.9));

  /* 땅 */
  { const nx = low ? 130 : 210, nz = low ? 90 : 140, X = 420, P = [], U = [], C = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz, x = Math.sign(u) * Math.pow(Math.abs(u), 1.5) * X, z = 46 - 300 * Math.pow(v, 1.15), y = H(x, z); P.push(x, y, z); U.push(x, z); C.push(0, 0, 0); if (i < nx && j < nz) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); } }
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); t.setIndex(I); t.computeVertexNormals();
    const nr = t.attributes.normal; for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], s = nr.getY(i), m = fbm(x * .13 + 60, z * .13 + 60, 3), wet = 1 - ss(.15, 1.5, y + (m - .5) * 1.1), steep = 1 - ss(.66, .86, s + (m - .5) * .2), grass = ss(9, 20, y) * (1 - steep), shingle = ss(1.5, 2.3, y) * (1 - ss(3.4, 5.2, y)) * .8; let c = [.60, .49, .345]; const mix = (k, q) => { c = c.map((v, n) => v + (q[n] - v) * k); }; mix(shingle, [.46, .44, .42]); mix(grass, [.20, .225, .105]); mix(steep * .85, [.40, .325, .225]); const k = (.82 + .36 * m) * (1 - .55 * wet) * 1.7; C[i * 3] = c[0] * k; C[i * 3 + 1] = c[1] * k; C[i * 3 + 2] = c[2] * k; }
    t.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = rg(new THREE.MeshStandardMaterial({ map: soil, normalMap: soilN, normalScale: new THREE.Vector2(.7, .7), vertexColors: true, roughness: .93 })), o = new THREE.Mesh(t, m); o.receiveShadow = true; o.castShadow = false; g.add(o); }

  /* 바다: 잔잔한 너울. 물가로 올수록 낮아지고 거품이 생긴다 */
  const U = { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), t: { value: 0 }, rip: { value: rip }, foamT: { value: foam }, sunD: { value: sunD }, skyMap: { value: pano }, skyRot: { value: rot }, skyGain: { value: skyOpt.gain }, skyTint: { value: new THREE.Color(...skyOpt.tint) }, skyLow: { value: new THREE.Color(...LOW) } };
  const WAVE = `
    uniform float t;
    float shoal(float z){ return smoothstep(-4., 95., z); }
    vec3 wave(vec2 p, out vec2 gr){ float y = 0.; gr = vec2(0.); vec4 W[4]; W[0] = vec4(-.10, -.995, 46., .34); W[1] = vec4(.34, -.94, 27., .20); W[2] = vec4(-.42, -.91, 15., .11); W[3] = vec4(.15, -.99, 8.2, .05);
      for (int i = 0; i < 4; i++) { float k = 6.2832 / W[i].z, a = k * dot(W[i].xy, p) - sqrt(9.8 * k) * t * .8, s = sin(a); y += W[i].w * (s + .22 * s * s); gr += W[i].xy * k * W[i].w * cos(a) * (1. + .44 * s); }
      float q = .10 + .90 * shoal(p.y); gr *= q; return vec3(0., y * q, 0.); }`;
  const seaM = new THREE.ShaderMaterial({ uniforms: U, fog: true, transparent: true, depthWrite: true,
    vertexShader: WAVE + `varying vec3 wp; varying vec2 gr;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.xyz += wave(w.xz, gr); w.y += .05 + .09 * sin(t * .55 + w.x * .013) * (1. - smoothstep(0., 26., w.z)); wp = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: SKY_GLSL + `uniform float t; uniform sampler2D rip, foamT; uniform vec3 sunD; varying vec3 wp; varying vec2 gr;
      #include <fog_pars_fragment>
      void main(){
        vec3 V = cameraPosition - wp; float D = length(V); V /= D; float fade = 1. / (1. + D * .012);
        vec2 a = texture2D(rip, wp.xz * .060 + vec2(.011, -.017) * t).xy - .5, b = texture2D(rip, wp.xz * .021 + vec2(-.006, -.009) * t).xy - .5;
        vec3 n = normalize(vec3(-gr.x, 1., -gr.y) + vec3(a.x + b.x, 0., a.y + b.y) * (.16 + .55 * fade));
        float F = .02 + .98 * pow(1. - clamp(dot(n, V), 0., 1.), 5.); vec3 R = reflect(-V, n); R.y = abs(R.y) + .01; R = normalize(R);
        float depth = max(0., .05 + wp.z * .034); vec3 body = mix(vec3(.060, .066, .058), vec3(.010, .020, .027), smoothstep(0., 3.2, depth));
        vec3 c = mix(body, skyAt(R), F * (.62 + .2 * fade)); c += vec3(1., .62, .36) * pow(max(dot(R, sunD), 0.), 190.) * .55 * smoothstep(0., .1, F + .06);
        float e = texture2D(foamT, wp.xz * .045 + vec2(0., -.012) * t).r, e2 = texture2D(foamT, wp.xz * .21 + vec2(.01, .02) * t).r;
        float edge = 1. - smoothstep(.0, .16, depth + (e - .5) * .11), brk = smoothstep(.35, 1., sin(wp.z * .42 + t * .55 + e * 5.) * .5 + .5) * (1. - smoothstep(4., 30., wp.z)) * smoothstep(.0, .2, depth);
        float fo = clamp(edge * .95 + brk * .62, 0., 1.) * smoothstep(.34, .62, e2 * .62 + e * .42); c = mix(c, vec3(.50, .52, .55), fo);
        gl_FragColor = vec4(c, max(smoothstep(-.005, .22, depth) * .97, fo));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  { const nx = low ? 90 : 150, nz = low ? 90 : 150, P = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz; P.push(Math.sign(u) * (Math.abs(u) * 130 + Math.pow(Math.abs(u), 4) * 3700), 0, -5 + 190 * v + 3700 * Math.pow(v, 6)); if (i < nx && j < nz) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); } } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setIndex(I); const o = new THREE.Mesh(s, seaM); o.frustumCulled = false; o.renderOrder = 1; g.add(o); }

  /* 모형 */
  const [ob, bunk, boat, ship] = await Promise.all(['obstacles', 'bunker', 'lcvp', 'destroyer'].map(model));
  const steel = async (c, k, rough, metal = .2, rep = 1) => new THREE.MeshStandardMaterial({ map: await tile(c, rep), color: new THREE.Color(...[].concat(k).length > 1 ? k : [k, k, k]), vertexColors: true, roughness: rough, metalness: metal });
  const inst = (geo, m, L) => { const o = instanced(geo, m, L); g.add(o); return o; };
  { const L = [], S = [], G = []; for (let i = 0; i < (low ? 26 : 40); i++) { const row = i % 3, x = -84 + i / (low ? 26 : 40) * 170 + (r() - .5) * 3.4, z = 6 - row * 9.5 + (r() - .5) * 3; if (Math.hypot(x, z + 14) < 5) continue; L.push(mat4(x, H(x, z) - .12, z, r() * 6, 1 + r() * .15, undefined, undefined, (r() - .5) * .2, (r() - .5) * .2)); } L.push(mat4(-6.4, H(-6.4, -9) - .12, -9, .7, 1.1), mat4(7.5, H(7.5, -8) - .12, -8, 2.3, 1.1));
    for (let i = 0; i < 20; i++) { const x = -82 + i * 8.6 + (r() - .5) * 3, z = 15 + (r() - .5) * 5; S.push(mat4(x, H(x, z) - .1, z, -Math.PI / 2 + (r() - .5) * .3)); } for (const x of [-36, -22, 26, 41]) G.push(mat4(x, H(x, 9) - .1, 9, -Math.PI / 2 + (r() - .5) * .2));
    const rust = await steel('c1', [2.5, 2.1, 1.75], .78, .35); inst(ob.hedgehog, rust, L); inst(ob.stake, await steel('c2', 2.3, .9, 0), S); inst(ob.gate, rust, G); }
  const bk = [[-34, 1.5, -1.25], [44, 1.5, -1.9]].map(([x, s, a]) => { let z = -50; while (H(x, z) < 19 && z > -130) z -= 1; return { x, y: H(x, z) - 2.2, z: z + 4.5, a, s }; });
  inst(bunk.body, await steel('c3', [2.9, 2.8, 2.6], .95, 0), bk.map(b => mat4(b.x, b.y, b.z, b.a, b.s)));
  const gray = await steel('c0', [2.5, 2.6, 2.7], .62, .25), boats = [];
  const craft = (x, z, a, ramp) => { const o = new THREE.Group(), b = new THREE.Mesh(boat.body, gray), q = new THREE.Mesh(boat.ramp, gray); q.position.fromArray(boat.ramp.userData.pv); q.rotation.z = ramp; b.castShadow = q.castShadow = b.receiveShadow = true; o.add(b, q); o.position.set(x, 0, z); o.rotation.y = a; g.add(o); return o; };
  /* 물가에 램프를 내린 빈 상륙정 한 척(크기를 가늠하는 기준) */
  { const o = craft(13.5, 5.6, Math.PI / 2 - .12, -1.5); o.position.y = .36; o.rotation.z = .035; }
  [[-30, 96, .04], [6, 128, -.03], [40, 108, .05], [-66, 150, 0], [74, 158, -.04], [-8, 205, .02]].forEach(([x, z, a]) => boats.push(craft(x, z, Math.PI / 2 + a, 0)));
  const ships = [[-330, 620, 2.75], [250, 860, .35], [-90, 1250, 3.05]].slice(0, low ? 2 : 3).map(([x, z, a]) => { const o = new THREE.Mesh(ship.body, gray); o.position.set(x, 0, z); o.rotation.y = a; g.add(o); return o; });
  { /* 수평선의 함대 윤곽 */ const s = new THREE.Shape([[-50, 0], [-46, 7], [-20, 6], [-18, 11], [-9, 11], [-8, 21], [-6, 21], [-5, 12], [4, 12], [6, 19], [11, 19], [13, 30], [14, 30], [15, 15], [22, 9], [47, 9], [54, 11], [48, 0]].map(q => new THREE.Vector2(...q))), L = []; for (let i = 0; i < 22; i++) { const x = -1500 + i * 142 + (r() - .5) * 90, z = 1750 + r() * 900; L.push(mat4(x, 0, z, (r() - .5) * .7 + (r() < .5 ? Math.PI : 0), 1 + r() * .7)); } const o = instanced(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: new THREE.Color(.032, .038, .048), side: THREE.DoubleSide }), L); o.castShadow = o.receiveShadow = false; g.add(o); }

  const fog = new THREE.FogExp2(new THREE.Color(...LOW), .00062);
  /* 너울에 맞춰 천천히 오르내린다. 보는 사람이 선 땅은 움직이지 않는다 */
  const wy = (x, z, t) => { let y = 0; for (const [a, b, l, h] of [[-.10, -.995, 46, .34], [.34, -.94, 27, .20], [-.42, -.91, 15, .11]]) { const k = 6.2832 / l, s = Math.sin(k * (a * x + b * z) - Math.sqrt(9.8 * k) * t * .8); y += h * s; } return y * (.1 + .9 * ss(-4, 95, z)); };
  const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z)), b0 = bk[0], top = { x: -14, z: -96 }; top.y = H(top.x, top.z);
  return {
    group: g, fog, exposure: 1.25, still: true, shadow: sun,
    areas: [{ h: (x, z) => z < 5 && z > -50 && Math.abs(x) < 110 ? H(x, z) : z <= -88 && z > -128 && Math.abs(x) < 90 && !bk.some(b => Math.hypot(x - b.x, z - b.z) < 15) ? H(x, z) : null }],
    pads: [
      { id: 'sand', p: [0, H(0, -15), -15], yaw: face(0, -15, 3, 40), pitch: -.02 },
      { id: 'craft', p: [12.4, H(12.4, -6), -6], yaw: face(12.4, -6, 13.4, 5), pitch: -.02 },
      { id: 'foot', p: [-22, H(-22, -38), -38], yaw: face(-22, -38, b0.x, b0.z), pitch: .32 },
      { id: 'bluff', p: [top.x, top.y, top.z], yaw: face(top.x, top.z, 12, 30), pitch: -.2 }
    ],
    update(t) { U.t.value = t; boats.forEach((o, i) => { const { x, z } = o.position; o.position.y = wy(x, z, t) * .9 + .05; o.rotation.z = (wy(x, z - 4, t) - wy(x, z + 4, t)) * .09; o.rotation.x = .025 * Math.sin(t * .7 + i * 2); }); ships.forEach((o, i) => { o.rotation.x = .008 * Math.sin(t * .4 + i); }); }
  };
}
