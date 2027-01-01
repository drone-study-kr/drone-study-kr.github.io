// 호로관 전장: 땅, 산줄기, 관문, 두 군대, 깃발, 흙먼지, 늦은 오후의 하늘
import { T } from './index.js';
import { uber } from './materials.js';
import { gh, ss, mix } from './battle.js';
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647, GATE_Z = -128;
export const SUN = new T.Vector3(-.162, .286, -.965).normalize();
const SKYF = `uniform vec3 sun; float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += ns(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
vec3 sky(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(vec3(1.12,.55,.25), vec3(.165,.245,.36), smoothstep(0., .42, y)); c = mix(c, vec3(.105,.17,.32), smoothstep(.35, 1., y)); float s = max(dot(d, sun), 0.); c += vec3(1.,.34,.079) * (pow(s, 6.) * .54 + pow(s, 95.) * 3.6 + 11. * smoothstep(.99964,.99981,s)); vec2 q = d.xz / (y + .16); float k = fb(q * .85 + vec2(3., 1.)) * smoothstep(.02, .18, d.y); float m = smoothstep(.46, .78, k); c = mix(c, mix(vec3(.62,.56,.52), vec3(1.,.92,.80), fb(q * 1.9 + 4.)), m * .52); return c; }`;
export const FOG = new T.Color(.58, .36, .205);
export function makeSky() { return new T.Mesh(new T.SphereGeometry(420, 40, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 v; ${SKYF} void main(){ gl_FragColor = vec4(sky(normalize(v)), 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); }
export function skyEnv(r) { const s = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 v; ${SKYF} void main(){ vec3 d = normalize(v); vec3 c = d.y > 0. ? sky(d) : mix(vec3(.55,.375,.21), vec3(.14,.11,.10), smoothstep(0., .6, -d.y)); gl_FragColor = vec4(c, 1.); }` })); s.add(m); const k = new T.Mesh(new T.SphereGeometry(1.03, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(23, 12, 4.8) })); k.position.copy(SUN).multiplyScalar(14); s.add(k);
  // 해 반대쪽의 밝은 구름 띠가 금속에 길게 비친다.
  const bank = new T.Mesh(new T.PlaneGeometry(18, 3.6),
    new T.MeshBasicMaterial({ color: new T.Color(2.35, 2.46, 2.65) }));
  bank.position.set(4, 4, 12); bank.lookAt(0, 0, 0); s.add(bank);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); return t; }
function groundTex(seed, S = 512) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rnd(seed); g.fillStyle = '#8f7a5c'; g.fillRect(0, 0, S, S); const dot = (x, y, r, col) => { for (const dx of [0, S, -S]) for (const dy of [0, S, -S]) { if (x + dx < -r || x + dx > S + r || y + dy < -r || y + dy > S + r) continue; g.fillStyle = col; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .7, 0, 0, 7); g.fill(); } }; for (let i = 0; i < 260; i++) dot(R() * S, R() * S, 12 + R() * 46, `rgba(${R() > .5 ? '164,142,108' : '92,74,54'},.06)`); for (let i = 0; i < 5200; i++) { const v = R(); dot(R() * S, R() * S, .5 + R() * 1.7, v > .6 ? 'rgba(190,168,132,.38)' : 'rgba(62,48,34,.34)'); } for (let i = 0; i < 90; i++) dot(R() * S, R() * S, 2 + R() * 3.4, 'rgba(120,108,92,.55)'); for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, a = R() * 6.28, l = 3 + R() * 8; g.strokeStyle = R() > .5 ? 'rgba(150,132,80,.34)' : 'rgba(74,62,38,.34)'; g.lineWidth = .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
function terrain(low) {
  const n = low ? 110 : 170, L = 420, g = new T.PlaneGeometry(1, 1, n, n), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const w = q => Math.sign(q) * (Math.abs(q) ** 1.9) * L / 2, x = w(p.getX(i) * 2), z = w(p.getY(i) * 2) + 8; p.setXYZ(i, x, gh(x, z), z); uv.setXY(i, x / 5.2, z / 5.2); const m = ss(62, 120, Math.abs(x)), road = Math.exp(-(((x + 2 * Math.sin(z * .03)) / 7) ** 2)), v = .5 + .5 * Math.sin(x * .07 + Math.sin(z * .05) * 2) * Math.cos(z * .06 + 1); const k = mix(1.0 + .12 * road, .70 + .16 * Math.sin(x * .33 + z * .21) * Math.sin(z * .41), m), gr = .20 * v * (1 - road) + m * .25; col.set([k * (1 - gr * .55), k * (1 - gr * .10), k * (1 - gr * .55)], i * 3); } g.setAttribute('color', new T.BufferAttribute(col, 3)); { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } g.computeVertexNormals();
  const map = groundTex(5), m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3.1, vertexColors: true, roughness: .96, metalness: 0, envMapIntensity: .46 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 g1 = texture2D(map, vMapUv), g2 = texture2D(map, vMapUv * .137 + .31); diffuseColor.rgb *= g1.rgb * mix(.72, 1.34, g2.r * 1.1);'); }; const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}
// 부피 안개의 태양 방향 산란을 먼 산 표면에 근사한다. 추가 화면 버퍼는 없다.
function ridgeMaterial(color) {
  const m = new T.MeshBasicMaterial({ color, fog: false });
  m.onBeforeCompile = s => {
    s.uniforms.sun = { value: SUN };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 ridgeRay;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nridgeRay = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 ridgeRay; uniform vec3 sun;')
      .replace('#include <opaque_fragment>', `
        float s = max(dot(normalize(ridgeRay), sun),0.);
        outgoingLight += vec3(1.,.425,.135) * (.22 * pow(s, 12.) + 1.62 * pow(s, 128.));
        #include <opaque_fragment>`);
  };
  return m;
}
function ridges() { const g = new T.Group(); for (const [z0, h, c, sd] of [[-215, 62, .30, 3], [-300, 96, .55, 8]]) { const n = 130, pos = [], ix = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 760, e = h * (.42 + .30 * Math.sin(x * .013 + sd) + .18 * Math.sin(x * .031 + sd * 2) + .10 * Math.sin(x * .083 + sd) + .05 * Math.sin(x * .21)); pos.push(x, -6, z0 + 30, x, Math.max(4, e), z0); if (i < n) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(ix); q.computeVertexNormals(); g.add(new T.Mesh(q, ridgeMaterial(new T.Color(.155, .18, .215).lerp(FOG, c * .8)))); } return g; }
// 군중: 두 단계 모형을 인스턴스로. 숨쉬기와 창의 흔들림은 정점 셰이더가 맡는다
function crowd(geo, mat, list, time) {
  const m = mat.clone(); m.onBeforeCompile = s => { mat.onBeforeCompile(s); s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 iP;').replace('vMat = _mat;', 'vMat = _mat; { float w = smoothstep(.7, 1.5, transformed.y), a = uT * (1.1 + iP.y * .5) + iP.x; transformed.x += sin(a) * .022 * w; transformed.y += sin(a * 1.7) * .010 * w; float sp = smoothstep(1.55, 2.6, transformed.y); transformed.x += sin(a * 1.3 + 1.) * .10 * sp; transformed.z += cos(a * 1.1) * .07 * sp; }'); }; m.customProgramCacheKey = () => 'tkh-crowd';
  const o = new T.InstancedMesh(geo.clone(), m, list.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c = new T.Color(), iP = new Float32Array(list.length * 2); list.forEach((e, i) => { M.compose(new T.Vector3(e.x, gh(e.x, e.z), e.z), q.setFromAxisAngle(up, e.h), new T.Vector3(e.s, e.s, e.s)); o.setMatrixAt(i, M); o.setColorAt(i, c.copy(e.c)); iP[i * 2] = e.p; iP[i * 2 + 1] = e.q; }); o.geometry.setAttribute('iP', new T.InstancedBufferAttribute(iP, 2)); o.frustumCulled = false; o.receiveShadow = false; return o;
}
function flag(chars, col, ink) { const c = document.createElement('canvas'); c.width = 128 * chars.length; c.height = 256; const g = c.getContext('2d'); chars.forEach((ch, i) => { g.fillStyle = col; g.fillRect(i * 128, 0, 128, 256); g.fillStyle = ink; g.fillRect(i * 128, 0, 128, 12); g.fillRect(i * 128, 244, 128, 12); g.fillRect(i * 128 + 116, 0, 12, 256); g.font = '900 92px "Noto Serif KR","Songti SC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, i * 128 + 58, 128); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function banners(list, tex, n, time) { const g = new T.PlaneGeometry(1.25, 2.5, 10, 6); g.translate(.625, 3.55, 0); const m = new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: .85, envMapIntensity: .6 }); m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 iP;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + iP.x) / ${n}.;`).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = position.x / 1.25, a = k * 5.5 - uT * 5.2 + iP.y; transformed.z += sin(a) * .17 * k + sin(a * 2.3 + position.y * 1.5) * .05 * k; transformed.y -= k * k * .22; }'); }; const o = new T.InstancedMesh(g, m, list.length), pole = new T.InstancedMesh(new T.CylinderGeometry(.028, .036, 5.1, 6).translate(0, 2.55, 0), new T.MeshStandardMaterial({ color: 0x3b2517, roughness: .8 }), list.length), M = new T.Matrix4(), q = new T.Quaternion(), iP = new Float32Array(list.length * 2); list.forEach((e, i) => { M.compose(new T.Vector3(e.x, gh(e.x, e.z), e.z), q.setFromAxisAngle(new T.Vector3(0, 1, 0), e.h), new T.Vector3(1, 1, 1).multiplyScalar(e.s || 1)); o.setMatrixAt(i, M); pole.setMatrixAt(i, M); iP[i * 2] = e.k; iP[i * 2 + 1] = i * 1.7; }); g.setAttribute('iP', new T.InstancedBufferAttribute(iP, 2)); const G = new T.Group(); G.add(o, pole); o.frustumCulled = pole.frustumCulled = false; o.castShadow = pole.castShadow = true; return G; }
export async function makeField({ pack, detail, low }) {
  const scene = new T.Group(), time = { value: 0 }, loadG = n => pack.loader.loadAsync(pack.resolve(`models/${n}.glb`)), [sol, gate] = await Promise.all([loadG('soldier'), loadG('hulao')]), mat = uber(detail); scene.add(makeSky(), terrain(low), ridges());
  const gm = gate.scene.getObjectByName('hulao_lod0'); gm.removeFromParent(); gm.material = mat; gm.position.add(new T.Vector3(0, -.3, GATE_Z)); gm.receiveShadow = true; scene.add(gm);
  const R = rnd(77), near = [], far = [], C = { a: ['#7c3b2c', '#8a4a34', '#6e3a2e'], b: ['#39424f', '#2f3a48', '#454a55'] }, cA = C.a.map(c => new T.Color(c)), cB = C.b.map(c => new T.Color(c)); const army = (x0, x1, z0, z1, dx, dz, h, cs, gap, nr) => { for (let z = z0; z <= z1; z += dz) for (let x = x0; x <= x1; x += dx) { if (gap(x, z)) continue; const e = { x: x + (R() - .5) * .35, z: z + (R() - .5) * .35, h: h + (R() - .5) * .22, s: .96 + R() * .09, c: cs[Math.floor(R() * 3)], p: R() * 6.28, q: R() }; (nr(x, z) ? near : far).push(e); } };
  const k = low ? 1.5 : 1; army(-44, 44, 61, 77, 1.55 * k, 2.3, Math.PI, cA, (x, z) => Math.abs(x - 9) < 1.9 && z < 64, (x, z) => z < 62 && Math.abs(x) < 26); army(-46, 46, -98, -84, 1.7 * k, 2.3, 0, cB, x => Math.abs(x + 3.5) < 4.6, () => false);
  const g0 = sol.scene.getObjectByName('soldier_lod0').geometry, g1 = sol.scene.getObjectByName('soldier_lod1').geometry; const cn = crowd(g0, mat, near, time), cf = crowd(g1, mat, far, time); const fix = (o, src) => { src.updateMatrix(); o.geometry.applyMatrix4 && o.geometry; o.userData.src = src; }; fix(cn, sol.scene.getObjectByName('soldier_lod0')); fix(cf, sol.scene.getObjectByName('soldier_lod1')); for (const o of [cn, cf]) { const s = o.userData.src, m = new T.Matrix4(), base = new T.Matrix4().compose(s.position, s.quaternion, s.scale); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); o.setMatrixAt(i, m.multiply(base)); } } cn.castShadow = false; scene.add(cn, cf);
  const fl = []; for (let x = -42; x <= 42; x += 7) fl.push({ x: x + (Math.abs(x - 7) < 1 ? 5 : 0), z: 59.4 + (x % 2), h: Math.PI + .25, k: Math.abs(Math.round(x / 7)) % 3, s: 1.1 }); scene.add(banners(fl, flag(['袁', '曹', '孫'], '#8c2f24', '#e4c98a'), 3, time)); const fb = []; for (let x = -44; x <= 44; x += 8) if (Math.abs(x + 3) > 4) fb.push({ x, z: -82, h: .25, k: 0, s: 1.15 }); for (const x of [-9, 9, -22, 22, -38, 38]) fb.push({ x, z: GATE_Z + 5.2, h: .2, k: 0, s: 1.6 }); const db = banners(fb, flag(['董'], '#23262d', '#cfa65a'), 1, time); scene.add(db); { const M = new T.Matrix4(); for (const o of db.children) { const n = o.count; for (let i = n - 6; i < n; i++) { o.getMatrixAt(i, M); M.elements[13] = 13.2; o.setMatrixAt(i, M); } } }
  const fg = banners([{ x: -7.6, z: 12.4, h: Math.PI * .5 + 1.0, k: 2, s: .92 }, { x: -13.5, z: 7.5, h: Math.PI * .5 + 1.2, k: 1, s: .88 }], flag(['袁', '曹', '孫'], '#8c2f24', '#e4c98a'), 3, time); scene.add(fg);
  // 마른 풀
  const ng = low ? 700 : 2000, tg = new T.BufferGeometry(), tp = [], tn = []; for (let b = 0; b < 5; b++) { const a = b * 1.257, r = .05, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .012; tp.push(x - z * .25 - w, 0, z, x + w, 0, z, x * 3.2, .20 + b % 2 * .09, z * 3.2); tn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } tg.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); tg.setAttribute('normal', new T.Float32BufferAttribute(tn, 3)); const tuft = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: 0xa08c56, roughness: 1, side: T.DoubleSide }), ng), M = new T.Matrix4(), q = new T.Quaternion(); for (let i = 0; i < ng; i++) { const a = R() * 6.28, d = 5 + 46 * Math.sqrt(R()), x = Math.cos(a) * d, z = Math.sin(a) * d * 1.15 + 6, s = .7 + R() * 1.3; M.compose(new T.Vector3(x, gh(x, z) - .01, z), q.setFromAxisAngle(new T.Vector3(0, 1, 0), R() * 6.28), new T.Vector3(s, s, s)); tuft.setMatrixAt(i, M); } tuft.frustumCulled = false; scene.add(tuft);
  return { group: scene, time, mat, soldiers: near.length + far.length };
}
// 발 디딤과 차고 나갈 때를 구분한다. 입자는 시각으로 직접 복원하며 한 버퍼를 재사용한다.
export function makeDust(hits, low) {
  const cap = low ? 260 : 760, burst = low ? 7 : 18, life = 2.5;
  const g = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(cap * 3), 3);
  const data = new T.BufferAttribute(new Float32Array(cap * 4), 4);
  const lift = new T.BufferAttribute(new Float32Array(cap), 1);
  g.setAttribute('position', pos);
  g.setAttribute('d', data);
  g.setAttribute('lift', lift);
  const R = rnd(31);
  for (const step of hits) {
    step.seeds = Array.from({length: burst}, () => [R(), R(), R(), R()]);
    step.y = gh(step.x, step.z);
  }
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { sun: { value: SUN }, px: { value: 1 } },
    vertexShader: `attribute vec4 d; attribute float lift; uniform vec3 sun; uniform float px; varying vec4 a; varying vec2 base;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(d.x * px / max(-p.z,.1), 1., px * .5);
        float phase = max(0., dot(normalize(position - cameraPosition), sun));
        a = vec4(d.y * smoothstep(.45,2.4,-p.z), d.z, d.w, pow(phase,3.));
        base = vec2(lift, gl_PointSize * max(-p.z,.1) / px);
      }`,
    fragmentShader: `varying vec4 a; varying vec2 base;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1))) * 43758.5453); }
      float n(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 q = gl_PointCoord - .5;
        // 땅과 만나는 선이 칼로 자른 듯 보이지 않게 땅 가까이에서 옅어진다.
        float above = base.x - q.y * base.y;
        if (a.z > .5) {
          // 튀어 오른 흙덩이: 모난 조각, 해를 등진 쪽은 어둡다.
          float w = a.y * 6.283 + 1., c = cos(w), s = sin(w); vec2 e = mat2(c,-s,s,c) * q;
          if (abs(e.x) * 1.25 + abs(e.y) * .9 > .42 || above < 0.) discard;
          gl_FragColor = vec4(mix(vec3(.105,.056,.027), vec3(.62,.34,.145), smoothstep(.05,-.35,q.y) * (.35 + .65 * a.w)), a.x);
        } else {
          float k = n(q * 4.2 + a.y * 40.) * .55 + n(q * 9.5 + a.y * 17.) * .30 + n(q * 21. + a.y * 71.) * .15;
          float r = length(q * vec2(1., 1.16)) * 2.;
          float v = (1. - smoothstep(.02,.98,r + (k-.5)*.95)) * (1. - smoothstep(.72,1.,r)) * smoothstep(-.03,.16,above) * a.x;
          if (v < .004) discard;
          // 덩어리의 해 쪽 가장자리는 얇아서 빛이 비쳐 들고, 속은 제 그늘에 잠긴다.
          float thin = smoothstep(.25,1.,r + (k-.5)*.6), top = smoothstep(.40,-.45,q.y);
          vec3 shade = mix(vec3(.30,.175,.092), vec3(.56,.345,.18), top);
          vec3 glow = mix(vec3(.92,.53,.215), vec3(1.70,.98,.40), thin);
          gl_FragColor = vec4(mix(shade, glow, a.w * (.34 + .66 * top) * (.55 + .45 * thin)), v);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 4;
  o.userData.tick = (t, px) => {
    m.uniforms.px.value = px;
    let count = 0;
    for (let j = hits.length - 1; j >= 0 && count < cap; j--) {
      const hit = hits[j];
      if (hit.start > t) continue;
      if (t - hit.start > life + .7) break;
      const power = ss(1.0, 7.5, hit.v) * .66 + .34;
      const c = Math.cos(hit.h), s = Math.sin(hit.h);
      for (let i = 0; i < burst && count < cap; ++i) {
        const [a,b,d,e] = hit.seeds[i], grit = i >= burst * .55;
        // 디딜 때는 낮게 사방으로, 차고 나갈 때는 뒤로 길게.
        const kick = i % 3 > 0, age = t - (kick ? hit.end : hit.start);
        const u = age / ((grit ? .9 : life) * (.50 + .50 * a));
        if (age < 0 || u >= 1) continue;
        const spread = (b - .5) * (.16 + (1 - Math.exp(-age * 5)) * (kick ? .55 : .95) + age * .42);
        const back = power * ((kick ? .10 : -.12) + d * (kick ? 1 : .35)) * (grit ? 3.1 * age : 1.25 * (1 - Math.exp(-age * 3.2)));
        const x = hit.x + c * spread - s * back - (grit ? 0 : age * .46);
        const z = hit.z - s * spread - c * back + (grit ? 0 : age * .24);
        const height = grit ? .02 + (.9 + 2.5 * e) * age * power - 4.9 * age * age
          : .05 + (1 - Math.exp(-age * 1.7)) * (.10 + e * e * 1.05) * power;
        if (height < 0) continue;
        const size = grit ? .016 + d * d * .046 : (.34 + (1 - (1 - u) ** 2) * 1.95) * (.66 + .62 * e) * (.62 + .46 * power);
        const alpha = grit ? .96 : .80 * power * ss(0,.05,age) * (1 - u) ** 1.55;
        pos.setXYZ(count, x, hit.y + height, z);
        lift.setX(count, height);
        data.setXYZW(count++, size, alpha, d, grit ? 1 : 0);
      }
    }
    g.setDrawRange(0, count);
    pos.needsUpdate = data.needsUpdate = lift.needsUpdate = true;
  };
  return o;
}
// 쇠붙이가 부딪칠 때 튀는 작은 불똥(0.25초). 빛나는 검기는 쓰지 않는다
export function makeSparks(B) { const K = 14, pos = new Float32Array(K * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.LineBasicMaterial({ color: new T.Color(3.2, 2.1, 1.0), transparent: true, opacity: 0, depthWrite: false }), o = new T.LineSegments(g, m); o.frustumCulled = false; const R = rnd(5), sd = Array.from({ length: K }, () => [R() - .5, R() * .9 - .1, R() - .5]); o.userData.tick = t => { const e = B.ev.find(e => e.k !== 'feint' && t >= e.t && t < e.t + .22); o.visible = !!e; if (!e) return; const u = t - e.t; m.opacity = (1 - u / .22) * .9; sd.forEach((s, i) => { for (const [j, v] of [[0, u], [3, u + .018]]) { pos[i * 6 + j] = e.p.x + s[0] * 4.6 * v; pos[i * 6 + j + 1] = e.p.y + s[1] * 3.8 * v - 4.9 * v * v; pos[i * 6 + j + 2] = e.p.z + s[2] * 4.6 * v; } }); g.attributes.position.needsUpdate = true; }; return o; }
