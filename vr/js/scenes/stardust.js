/* 별의 먼지 성간 우주 — 앞선 별이 남긴 먼지 구름, 갓 태어난 별무리, 회전하며 납작해지는 원반. 크기와 거리는 보기 쉽게 줄인 것이다
   우주에서는 기준이 될 바닥이 없어 어지럽기 쉽다. 발밑의 발판과 난간은 어느 지점에서든 늘 보인다 */
import * as THREE from 'three';
import { HERE, picture, sky, deck, rng, fbm } from '../kit.js';

function puffs() {      /* 가장자리가 흩어진 먼지 덩이 4장을 한 장에 */
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d'), d = x.createImageData(S * 2, S * 2);
  for (let q = 0; q < 4; q++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S * 2 - 1, v = j / S * 2 - 1, w = fbm(u * 1.6 + q * 9 + 5, v * 1.6 + 5, 3) - .5, n = fbm(u * 2.6 + w * 2.2 + q * 31 + 20, v * 2.6 + w * 1.6 + 20, 6), k = Math.max(0, Math.min(1, (1 - Math.hypot(u, v) * 1.02) * 1.5)), a = Math.pow(Math.max(0, Math.min(1, (n - .36) * 2.7)), 1.15) * k * k * (3 - 2 * k), o = ((j + (q >> 1) * S) * S * 2 + i + (q & 1) * S) * 4, l = 150 + 200 * (n - .5); d.data[o] = d.data[o + 1] = d.data[o + 2] = Math.max(40, Math.min(255, l)); d.data[o + 3] = a * 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function build({ low }) {
  const g = new THREE.Group(), r = rng(138), T = { value: 0 }, px = { value: 1 };
  g.add(sky(await picture(HERE + 'assets/nebula.webp'), { full: true, gain: .62 }));
  const C = new THREE.Vector3(-.10, .17, -.98).normalize();      /* 별무리의 방향(배경 그림의 밝은 곳) */
  const key = new THREE.DirectionalLight(new THREE.Color(1, .86, .68), 1.7); key.position.copy(C).multiplyScalar(100); g.add(key, new THREE.HemisphereLight(new THREE.Color(.42, .40, .46), new THREE.Color(.30, .18, .14), .9));

  /* 별: 멀리 있는 점. 크기는 화소, 반짝이지 않는다(대기가 없다) */
  const pts = (n, f, frag, o = {}) => { const P = new Float32Array(n * 3), K = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { const q = f(i); P.set(q.p, i * 3); K.set(q.c, i * 3); S[i] = q.s; } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('col', new THREE.BufferAttribute(K, 3)); b.setAttribute('size', new THREE.BufferAttribute(S, 1)); const m = new THREE.ShaderMaterial({ uniforms: { t: T, px }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 col; attribute float size; uniform float t, px; varying vec3 c; void main(){ c = col; vec3 p = position; ${o.move || ''} vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = ${o.size || 'size * px'}; ${o.end || ''} }`, fragmentShader: `varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; ${frag}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), s = new THREE.Points(b, m); s.frustumCulled = false; g.add(s); return s; };
  const hue = k => k < .16 ? [1, .70, .46] : k < .45 ? [1, .90, .76] : k < .82 ? [.94, .96, 1] : [.70, .82, 1];
  pts(low ? 3200 : 6000, () => { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z), m = Math.pow(r(), 7), k = .07 + m * 1.5, c = hue(r()); return { p: [q * Math.cos(a) * 3000, z * 3000, q * Math.sin(a) * 3000], c: c.map(v => v * k), s: 1.5 + m * 3.4 }; }, 'gl_FragColor = vec4(c * smoothstep(1., .15, d), 1.);');
  /* 별무리: 가까이 모인 젊고 푸른 별 */
  { const base = C.clone().multiplyScalar(900); pts(150, i => { const q = Math.pow(r(), 1.7) * 190, z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z), m = i < 9 ? 1 : Math.pow(r(), 3) * .7, c = i % 11 === 3 ? [1, .66, .42] : [.80, .89, 1]; return { p: [base.x + q * s * Math.cos(a), base.y + q * z * .8, base.z + q * s * Math.sin(a)], c: c.map(v => v * (.25 + m * 1.3)), s: 3 + m * 26 }; }, 'float k = exp(-d * d * 150.) * 1.7 + pow(max(0., 1. - d), 4.) * .13; gl_FragColor = vec4(c * k, 1.);'); }
  /* 가까이 떠 있는 먼지 알갱이: 두 눈의 시차로 깊이가 느껴진다. 아주 느리게 흐른다 */
  pts(low ? 900 : 2000, () => { const a = r() * 6.2832, q = 7 + Math.pow(r(), .7) * 60, k = .10 + r() * .28; return { p: [Math.cos(a) * q, (r() - .42) * 40, Math.sin(a) * q], c: [k, k * .76, k * .54], s: .018 + r() * .035 }; }, 'gl_FragColor = vec4(c * smoothstep(1., .2, d) * vF, 1.);', { move: 'p += vec3(sin(t * .03 + position.y), cos(t * .025 + position.x) * .6, sin(t * .02 + position.z)) * .7;', size: 'clamp(size * 900. * px / -mv.z, 1.2, 7. * px)', end: 'vF = smoothstep(2., 7., -mv.z) * smoothstep(75., 30., -mv.z);' });
  g.children[g.children.length - 1].material.vertexShader = 'varying float vF;' + g.children[g.children.length - 1].material.vertexShader; g.children[g.children.length - 1].material.fragmentShader = 'varying float vF;' + g.children[g.children.length - 1].material.fragmentShader;

  /* 먼지 구름: 겹겹의 덩이. 별무리를 등지면 어둡고 마주 보면 가장자리가 달아오른다 */
  { const n = low ? 44 : 84, P = [], Q = [], K = [], I = []; const put = (x, y, z, s, q, c, a) => { const b = P.length / 3, rt = r() * 6.28; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); const cu = Math.cos(rt), su = Math.sin(rt); Q.push((u * cu - v * su) * s, (u * su + v * cu) * s, ((q & 1) + (u + 1) / 2) / 2, ((q >> 1) + (v + 1) / 2) / 2); K.push(...c, a); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const L = []; const col = [[-95, -175, 1.0], [-48, -215, .72], [118, -190, .85]]; for (let i = 0; i < n; i++) { const [cx, cz, k] = col[i % 3], h = Math.pow(r(), .8), w = (1 - h * .72) * 30 * k; L.push([cx + (r() - .5) * 2 * w + 16 * Math.sin(h * 3), -95 + h * 150 * k, cz + (r() - .5) * 2 * w, (30 - h * 15) * (.8 + r() * .5) * k, h]); } L.sort((a, b) => a[2] - b[2]);
    for (const [x, y, z, s, h] of L) { const rim = Math.pow(h, 1.5); const v = .25 + .75 * r(); put(x, y, z, s, Math.floor(r() * 4), [.016 + .115 * rim * v, .010 + .052 * rim * v, .0075 + .027 * rim * v], .78); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); b.setAttribute('k', new THREE.Float32BufferAttribute(K, 4)); b.setIndex(I);
    const m = new THREE.ShaderMaterial({ uniforms: { map: { value: puffs() }, key: { value: C } }, transparent: true, depthWrite: false,
      /* 덩이는 눈이 아니라 지점을 마주 본다: 고개를 돌려도 구름이 따라 돌지 않는다 */
      vertexShader: 'attribute vec4 q, k; varying vec2 u; varying vec4 c; varying vec2 o; void main(){ vec3 f = normalize(cameraPosition - position), r = normalize(cross(vec3(0., 1., 0.), f)), up = cross(f, r); u = q.zw; c = k; o = q.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position + r * q.x + up * q.y, 1.); }',
      fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec4 c; varying vec2 o; void main(){ vec4 t = texture2D(map, u); float e = smoothstep(.5, .05, t.a) * smoothstep(0., .12, t.a); vec3 k = c.rgb * (.5 + t.r * 1.6) + vec3(.30, .145, .075) * e * c.r * 2.6; gl_FragColor = vec4(k, t.a * c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); const o = new THREE.Mesh(b, m); o.frustumCulled = false; o.renderOrder = 2; g.add(o); }

  /* 원반: 구름이 돌면서 납작해진 것. 얇은 층 여러 장이라 두 눈에 두께가 보인다 */
  const disk = new THREE.Group(); disk.position.set(64, -30, -66); disk.rotation.set(.20, 0, -.16); g.add(disk);
  { const n = low ? 3 : 6, ring = new THREE.RingGeometry(1.6, 42, 128, 12); ring.rotateX(-Math.PI / 2);
    for (let i = 0; i < n; i++) { const h = n > 1 ? i / (n - 1) * 2 - 1 : 0, m = new THREE.ShaderMaterial({ uniforms: { t: T, h: { value: h }, n: { value: 6 / n } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float h; varying vec2 p; void main(){ p = position.xz; float r = length(p); vec3 q = position; q.y += h * (.10 + r * .052); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }',
      fragmentShader: `uniform float t, h, n; varying vec2 p;
        float hs(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float r = length(p), a = atan(p.y, p.x), w = t * .5 / pow(r * .25 + 1., 1.2), b = a + w + log(r + .5) * 2.1; vec2 q = vec2(cos(b), sin(b));
          float s = ns(q * r * .32 + 7. + h) * .55 + ns(q * r * .9 + 31.) * .30 + ns(q * r * 2.4 + 3.) * .15, gap = 1. - .72 * exp(-pow((r - 17.) / 1.3, 2.)) - .55 * exp(-pow((r - 28.5) / 1.1, 2.)), rg = .78 + .22 * sin(r * 2.3 + s * 3.);
          float d = smoothstep(1.6, 4., r) * smoothstep(42., 20., r) * gap * rg * smoothstep(.16, .74, s) * (1. - abs(h) * .55), k = 1. / (1. + r * r * .016);
          vec3 c = mix(vec3(.060, .038, .028), vec3(1.15, .56, .25), k) * (.35 + s * 1.2) + vec3(1.3, .92, .6) * pow(k, 3.) * .8; gl_FragColor = vec4(c, clamp(d * .42 * n, 0., .9));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }), o = new THREE.Mesh(ring, m); o.renderOrder = 3; disk.add(o); }
    const glow = (s, e, k) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 u; void main(){ u = uv * 2. - 1.; vec4 c = modelMatrix * vec4(0., 0., 0., 1.); vec3 f = normalize(cameraPosition - c.xyz), r = normalize(cross(vec3(0., 1., 0.), f)), up = cross(f, r); gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + (r * u.x + up * u.y) * ${s.toFixed(1)}, 1.); }`, fragmentShader: `varying vec2 u; void main(){ float d = length(u); gl_FragColor = vec4(${k} * ${e}, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); o.frustumCulled = false; o.renderOrder = 4; disk.add(o); }; glow(26, 'pow(max(0., 1. - d), 4.) * .55', 'vec3(1., .58, .28)'); glow(4, '(smoothstep(.34, .22, d) * 2.4 + pow(max(0., 1. - d), 3.) * 1.2)', 'vec3(1., .86, .66)'); }

  const D = [[0, 0, 0, 5], [34, -7, -30, 4.2], [-44, 16, -52, 4.2]];
  for (const [x, y, z, R] of D) { const d = await deck(R, { wood: [.16, .165, .175], rail: [.13, .135, .145], lit: .55 }); d.position.set(x, y, z); g.add(d); }
  const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
  return {
    group: g, fog: null, exposure: 1.0, px,
    areas: D.map(([x, y, z, R]) => ({ x, y, z, r: R - .55 })),
    pads: [
      { id: 'cloud', p: [0, 0, -3.6], yaw: face(0, 0, -14, -100), pitch: -.02 },
      { id: 'disk', p: [36, -7, -32.3], yaw: face(34, -30, 64, -66), pitch: -.45 },
      { id: 'pillar', p: [-44.8, 16, -54.9], yaw: face(-44, -52, -80, -190), pitch: -.12 }
    ],
    update(t) { T.value = t; }
  };
}
