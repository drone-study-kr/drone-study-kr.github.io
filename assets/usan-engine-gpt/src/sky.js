/* A·D. 하늘과 공기: 대기 산란(레일리 + 미 + 오존)을 CPU 로 한 번 풀어 반구 그림 한 장을 만들고 배경 · 반사 · 안개 · 환경광이 함께 쓴다.
   해의 높이가 바뀌면 그 그림과 햇빛의 색이 함께 바뀐다. 구름은 3D 잡음을 걸어가며 그리고, 같은 식으로 땅에 그림자를 준다.
   새로 만든 것: 산란 적분, 입체 구름, 구름 그림자, 높이 안개. 이어받은 것: radiance · horizon · dist · env 의 짜임(war-engine 의 sky.js) */
import { DataTexture, Data3DTexture, HalfFloatType, UnsignedByteType, RGBAFormat, DataUtils, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, Mesh, SphereGeometry, MeshBasicNodeMaterial, BackSide, Scene, PMREMGenerator, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ZeroFactor } from './three.js';
import { Fn, Loop, If, vec2, vec3, vec4, float, atan, asin, clamp, mix, pow, max, min, dot, smoothstep, exp, normalize, positionWorld, cameraPosition, length, texture, texture3D, fog, abs, fract, sin, floor, screenCoordinate, step, sqrt } from './tsl.js';
import { clamp as cl } from './util.js';

const RG = 6360, RT = 6430, BR = [5.802e-3, 13.558e-3, 33.1e-3], BM = 3.996e-3, BA = 4.4e-3, BO = [.650e-3, 1.881e-3, .085e-3], HR = 8, HM = 1.2, W = 96, H = 48;
const hit = (r, mu, R) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + Math.sqrt(d); };
/* 높이 r, 천정각 cos mu 로 대기 끝까지의 두께 */
function depth(r, mu, turb) { const b = r * r * (mu * mu - 1) + RG * RG; if (mu < 0 && b > 0) return null; const L = hit(r, mu, RT), n = 10, o = [0, 0, 0]; for (let i = 0; i < n; i++) { const a = ((i + .5) / n) ** 2 * L, ds = L * ((i + 1) ** 2 - i * i) / (n * n), h = Math.max(0, Math.sqrt(r * r + a * a + 2 * r * mu * a) - RG), R = Math.exp(-h / HR), M = Math.exp(-h / HM) * turb, O = Math.max(0, 1 - Math.abs(h - 25) / 15); for (let k = 0; k < 3; k++) o[k] += ds * (BR[k] * R + (BM + BA) * M + BO[k] * O); } return o; }
/* 땅에서 본 햇빛의 색(대기를 지나며 남은 몫) */
export function sunlight(sun, turb = 1) { const mu = Math.max(sun[1], -.012), o = depth(RG + .02, Math.max(mu, .002), turb) || [9, 9, 9], k = cl((sun[1] + .012) / .03); return o.map(v => Math.exp(-v) * k); }
/* 한 방향의 하늘빛. 햇빛의 세기 1 에 대한 몫 */
export function scatter(d, sun, turb = 1, g = .8) {
  const r0 = RG + .05, L = hit(r0, Math.max(d[1], .0005), RT), n = 16, nu = d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2], pr = 3 / (16 * Math.PI) * (1 + nu * nu), pm = 3 / (8 * Math.PI) * (1 - g * g) * (1 + nu * nu) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * nu, 1.5)), o = [0, 0, 0], T = [0, 0, 0];
  for (let i = 0; i < n; i++) { const a = ((i + .5) / n) ** 2 * L, ds = L * ((i + 1) ** 2 - i * i) / (n * n), x = d[0] * a, y = r0 + d[1] * a, z = d[2] * a, r = Math.hypot(x, y, z), h = Math.max(0, r - RG), R = Math.exp(-h / HR), M = Math.exp(-h / HM) * turb, O = Math.max(0, 1 - Math.abs(h - 25) / 15), mu = (x * sun[0] + y * sun[1] + z * sun[2]) / r, q = depth(r, mu, turb);
    for (let k = 0; k < 3; k++) { const e = ds * (BR[k] * R + (BM + BA) * M + BO[k] * O), t = Math.exp(-T[k] - e * .5); T[k] += e; const s = q ? Math.exp(-q[k]) : 0, ms = .055 * Math.max(0, Math.min(1, sun[1] * 4 + .25)); o[k] += ds * t * ((BR[k] * R * pr + BM * M * pm) * s + (BR[k] * R + BM * M) * ms); } }
  return o;
}
const half = (a, w, h) => { const t = new DataTexture(a, w, h, RGBAFormat, HalfFloatType); t.wrapS = RepeatWrapping; t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
/* 이어 붙는 3D 잡음: r 덩어리(값 잡음 + 세포), g 가는 결(세포) */
export function noise3d(N) {
  const H3 = (x, y, z, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 1103515245) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, md = (a, b) => ((a % b) + b) % b, sm = t => t * t * (3 - 2 * t);
  const val = (x, y, z, P, s) => { x *= P; y *= P; z *= P; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = sm(x - X), b = sm(y - Y), c = sm(z - Z), h = (i, j, k) => H3(md(X + i, P), md(Y + j, P), md(Z + k, P), s), l = (p, q, t) => p + (q - p) * t; return l(l(l(h(0, 0, 0), h(1, 0, 0), a), l(h(0, 1, 0), h(1, 1, 0), a), b), l(l(h(0, 0, 1), h(1, 0, 1), a), l(h(0, 1, 1), h(1, 1, 1), a), b), c); };
  const cell = (x, y, z, P, s) => { x *= P; y *= P; z *= P; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = md(X + i, P), b = md(Y + j, P), c = md(Z + k, P), dx = X + i + H3(a, b, c, s) - x, dy = Y + j + H3(a, b, c, s + 1) - y, dz = Z + k + H3(a, b, c, s + 2) - z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } return 1 - Math.min(1, Math.sqrt(m)); };
  const d = new Uint8Array(N * N * N * 4); let i = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / N, b = y / N, c = z / N, v = val(a, b, c, 4, 1) * .55 + val(a, b, c, 8, 2) * .30 + val(a, b, c, 16, 3) * .15, w = cell(a, b, c, 4, 5); d[i++] = 255 * cl((v * .62 + w * .5) * 1.15 - .18); d[i++] = 255 * cell(a, b, c, 9, 9); d[i++] = 0; d[i++] = 255; }
  const t = new Data3DTexture(d, N, N, N); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t;
}

export function makeSky(U, T, tier) {
  const A = new Uint16Array(W * H * 4); T.sky = half(A, W, H); if (tier.cloudSteps && !T.cloud) T.cloud = noise3d(tier.cloudNoise || 32); const tex = texture(T.sky);
  const uvOf = d => vec2(atan(d.z, d.x).div(2 * Math.PI).add(.5), sqrt(asin(clamp(d.y, .0004, 1)).div(Math.PI / 2)));
  const pano = Fn(([d, lv]) => tex.sample(uvOf(d)).level(lv).rgb.mul(U.skyK).mul(U.skyT));
  const flash = Fn(([d]) => { const c = max(dot(d, normalize(U.fd)), 0); return U.fdC.mul(U.fl).mul(pow(c, 8).mul(.5).add(pow(c, 2).mul(.12)).add(.02)); });
  const radiance = Fn(([d, lv]) => pano(d, lv).add(flash(d)));
  const horizon = Fn(([d]) => radiance(normalize(vec3(d.x, .05, d.z)), float(3)).mul(U.hazeT));
  /* 해 둘레의 산란: 안개와 먼지가 해 쪽에서 밝다 */
  const halo = Fn(([d]) => { const c = max(dot(d, U.key), 0); return U.keyC.mul(pow(c, 6).mul(.12).add(pow(c, 40).mul(.22))); });
  const ign = () => fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(.06711056, .00583715)))));
  /* ── 구름 ── */
  let dens = null, shade = null, clouds = null;
  if (T.cloud) {
    const c3 = texture3D(T.cloud), D = U.cld /* x 덮임 y 밑 z 꼭대기 w 짙기 */, q0 = p => vec3(p.x.mul(1 / 9200).add(U.cw.x), p.y.mul(1 / 5200), p.z.mul(1 / 9200).add(U.cw.y));
    dens = Fn(([p, fine]) => { const h = clamp(p.y.sub(D.y).div(D.z.sub(D.y)), 0, 1), q = q0(p).toVar(), n = c3.sample(q).level(0).r, g = smoothstep(0, .14, h).mul(smoothstep(1, .45, h)), b = clamp(n.sub(float(1).sub(D.x)).div(max(D.x.mul(.55), .05)), 0, 1).mul(g).toVar(), e = c3.sample(q.mul(5.3).add(vec3(U.cw.x.mul(2), 0, 0))).level(0).g; return clamp(b.sub(e.mul(.42).mul(fine).mul(float(1).sub(b))), 0, 1); });
    shade = Fn(([p]) => { const ky = max(U.key.y, .08), at = h => p.add(U.key.mul(mix(D.y, D.z, h).sub(p.y).div(ky))), s = dens(at(float(.3)), float(0)).add(dens(at(float(.55)), float(0))); return mix(1, exp(s.mul(D.w).mul(-2.6)), U.cldS); });
    const N = tier.cloudSteps, mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthWrite: false, fog: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor });
    const R = Fn(() => {
      const rd = normalize(positionWorld.sub(cameraPosition)).toVar(), ry = abs(rd.y).max(.012).mul(step(0, rd.y).mul(2).sub(1)), ta = D.y.sub(cameraPosition.y).div(ry), tb = D.z.sub(cameraPosition.y).div(ry), t0 = max(min(ta, tb), 0).toVar(), t1 = max(max(ta, tb), 0).toVar(), far = float(46000), col = vec3(0).toVar(), tr = float(1).toVar();
      t1.assign(min(t1, t0.add(D.z.sub(D.y).mul(4.5))));
      If(t1.greaterThan(t0).and(t0.lessThan(far)), () => {
        const ds = t1.sub(t0).div(N).toVar(), c = dot(rd, U.key), hg = (g) => float((1 - g * g) * .0796).div(pow(float(1 + g * g).sub(c.mul(2 * g)), 1.5)), ph = hg(.72).mul(.55).add(hg(-.2).mul(.45)).mul(Math.PI).toVar(), amb = pano(vec3(0, 1, 0), 5).mul(.72).add(horizon(rd).mul(.42)).toVar(), t = t0.add(ds.mul(ign().mul(N > 20 ? .7 : .42).add(N > 20 ? .15 : .29))).toVar(), ls = D.z.sub(D.y).mul(.16);
        Loop(N, () => { const p = cameraPosition.add(rd.mul(t)).toVar(), d = dens(p, float(1)).toVar(); If(d.greaterThan(.01), () => { const o = float(0).toVar(); Loop(3, ({ i }) => { o.addAssign(dens(p.add(U.key.mul(ls.mul(float(i).add(.6)))), float(0))); }); const s = d.mul(D.w).mul(ds).mul(.0062).toVar(), lit = U.keyC.mul(Math.PI).mul(ph).mul(exp(o.mul(D.w).mul(-1.25)).add(exp(o.mul(D.w).mul(-.28)).mul(.24))).mul(float(1).sub(exp(d.mul(-7)).mul(.45))), h = clamp(p.y.sub(D.y).div(D.z.sub(D.y)), 0, 1), e = lit.add(amb.mul(h.mul(.6).add(.55))).add(U.fdC.mul(U.fl).mul(.05)), a = float(1).sub(exp(s.negate())); col.addAssign(e.mul(a).mul(tr)); tr.mulAssign(a.oneMinus()); }); t.addAssign(ds); });
        const k = smoothstep(far.mul(.25), far, t0).toVar(); const al = tr.oneMinus(); col.assign(mix(col, horizon(rd).mul(al), k)); const v = smoothstep(.012, .07, abs(rd.y)).mul(smoothstep(far, far.mul(.7), t0)); col.mulAssign(v); tr.assign(mix(float(1), tr, v)); });
      return vec4(col, tr.oneMinus()); })().toVar();
    mat.colorNode = R.rgb; mat.opacityNode = R.a; clouds = new Mesh(new SphereGeometry(1.98e4, 32, 20), mat); clouds.frustumCulled = false; clouds.renderOrder = .85;
  }
  /* ── 별: 대기가 없거나 밤일 때만 ── */
  const stars = Fn(([d]) => { const s = float(0).toVar(); for (const [k, m] of [[210, .9965], [96, .9982]]) { const q = d.mul(k), c = floor(q), f = fract(q).sub(.5), h = fract(sin(dot(c, vec3(127.1, 311.7, 74.7))).mul(43758.5453)), b = smoothstep(m, 1, h); s.addAssign(b.mul(b).mul(smoothstep(.34, .04, length(f))).mul(2.6)); } return vec3(.9, .95, 1).mul(s); });
  const disc = Fn(([d]) => { const c = dot(d, U.key); return U.keyC.mul(smoothstep(.999955, .999975, c).mul(60).mul(U.disc).add(pow(max(c, 0), 1400).mul(U.sunG))); });
  const mat = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  mat.colorNode = Fn(() => { const d = normalize(positionWorld.sub(cameraPosition)).toVar(), c = radiance(d, 0).toVar(); c.addAssign(stars(d).mul(U.star).mul(smoothstep(-.02, .1, d.y).max(U.vac))); c.addAssign(disc(d).mul(smoothstep(-.004, .004, d.y).max(U.vac))); c.assign(mix(c, horizon(d).add(halo(d)), smoothstep(U.hazeH, -.002, d.y).mul(U.vac.oneMinus()))); return c; })();
  mat.transparent = true; const mesh = new Mesh(new SphereGeometry(2e4, 48, 32), mat); mesh.frustumCulled = false; mesh.renderOrder = .8;
  /* 안개: 낮을수록 짙다. 눈과 물체 사이의 두께를 그대로 적분한다 */
  const od = Fn(([v]) => { const L = length(v), y = v.y.div(U.fogH), k = abs(y).lessThan(.002).select(float(1), float(1).sub(exp(y.negate())).div(y)); return L.mul(U.fogD).mul(exp(max(cameraPosition.y, 0).div(U.fogH).negate())).mul(k); });
  const dist = Fn(([x]) => float(1).sub(exp(x.mul(U.fogD).negate())));
  const view = positionWorld.sub(cameraPosition), air = Fn(() => { const d = normalize(view).toVar(); return horizon(d).add(halo(d)); });
  const fogNode = fog(air(), float(1).sub(exp(od(view).negate())));
  function env(renderer) {
    const s = new Scene(), m = new Mesh(new SphereGeometry(10, 48, 32), new MeshBasicNodeMaterial({ side: BackSide, fog: false }));
    /* 간접광 근사: 위는 하늘, 아래는 햇빛을 받은 땅이 되비추는 빛 */
    m.material.colorNode = Fn(() => { const d = normalize(positionWorld), up = pano(normalize(vec3(d.x, abs(d.y).add(.01), d.z)), 1).add(halo(d).mul(.5)), lit = U.keyC.mul(max(U.key.y, 0)).add(pano(vec3(0, 1, 0), 5).mul(.8)), dn = U.ground.mul(lit).mul(U.groundK); return mix(dn, up, smoothstep(-.08, .03, d.y)); })();
    s.add(m); const g = new PMREMGenerator(renderer), r = g.fromScene(s, 0, .1, 100); m.geometry.dispose(); m.material.dispose(); return { texture: r.texture, dispose() { r.dispose(); g.dispose(); } };
  }
  return { tex, pano, radiance, horizon, halo, dist, od, fogNode, mesh, clouds, shade, dens, env,
    /* 해의 자리와 공기 탁도로 반구 그림을 다시 푼다(약 20~60ms). 가운데 줄만 재어 환경 밝기도 돌려준다 */
    bake(sun, turb, gain = 1) { let m = 0; for (let j = 0, i = 0; j < H; j++) { const e = (j / (H - 1)) ** 2 * Math.PI / 2, y = Math.sin(e), c = Math.cos(e); for (let x = 0; x < W; x++) { const a = ((x + .5) / W - .5) * 2 * Math.PI, v = gain > 0 ? scatter([c * Math.cos(a), y, c * Math.sin(a)], sun, turb) : [0, 0, 0]; for (let k = 0; k < 3; k++) A[i++] = DataUtils.toHalfFloat(Math.min(60, v[k] * gain)); A[i++] = 15360; m += v[1] * gain * c; } } T.sky.needsUpdate = true; return m / (W * H); },
    dispose() { T.sky.dispose(); if (T.cloud) { T.cloud.dispose(); T.cloud = null; } mesh.geometry.dispose(); mat.dispose(); if (clouds) { clouds.geometry.dispose(); clouds.material.dispose(); } } };
}
