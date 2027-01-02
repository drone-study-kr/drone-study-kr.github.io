/* A. 조명: 날짜와 자리로 정하는 해, 그림자, 땅의 되비침, 자동 노출 */
import { DirectionalLight, HemisphereLight, PointLight, PCFShadowMap, RenderTarget, HalfFloatType, FloatType, LinearFilter, QuadMesh, MeshBasicNodeMaterial, Vector3, DataUtils } from './three.js';
import { Fn, Loop, texture, vec2, vec3, vec4, float, uv, log, dot, max, positionWorld } from './tsl.js';
import { sunlight } from './sky.js';
import { clamp, ss } from './util.js';
const R = Math.PI / 180;
/* 율리우스일. cal: 'julian' 이면 율리우스력(1582년 이전의 기본값) */
export function julianDay(y, m, d, h = 0, cal) { if (y < 0) y += 1; /* 기원전 1년 = 0 */ cal = cal || (y * 372 + m * 31 + d < 588829 ? 'julian' : 'gregorian'); if (m < 3) { y--; m += 12; } const B = cal === 'julian' ? 0 : 2 - Math.floor(y / 100) + Math.floor(Math.floor(y / 100) / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + h / 24; }
/* 해의 높이와 방위. when: {y, m, d, h, utc(시차, 시간) 또는 solar:true(그 자리의 태양시)}. 방위는 북 0° · 동 90° */
export function solar(lat, lon, w) {
  const off = w.solar ? lon / 15 : w.utc || 0, jd = julianDay(w.y, w.m, w.d, w.h - off, w.cal), n = jd - 2451545, T = n / 36525, L = (280.46646 + 36000.76983 * T) % 360, g = (357.52911 + 35999.05029 * T) * R, e = (23.439291 - .0130042 * T) * R, l = (L + (1.914602 - .004817 * T) * Math.sin(g) + .019993 * Math.sin(2 * g)) * R, dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), gst = (280.46061837 + 360.98564736629 * n) * R, ha = gst + lon * R - ra, p = lat * R, el = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha)), az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(p) - Math.cos(dec) * Math.sin(p) * Math.cos(ha));
  return { el: el / R, az: (az / R + 360) % 360, jd };
}
/* 장면 좌표: +x 동, +y 위, -z 북. heading: 장면의 -z 가 가리키는 실제 방위(도) */
export const sunDir = (s, heading = 0) => { const a = (s.az - heading) * R, e = s.el * R; return [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; };
/* 자리를 고정한 다섯 표본: 물막 같은 매끈한 면의 그림자 끝에 점무늬가 남지 않는다(노르망디 v2) */
const soft = Fn(({ depthTexture, shadowCoord, shadow }) => { const px = 1.05 / shadow.mapSize.x, tap = (x, y) => texture(depthTexture, shadowCoord.xy.add(vec2(x * px, y * px))).compare(shadowCoord.z); return tap(0, 0).mul(.28).add(tap(-1, -.6).add(tap(.6, -1)).add(tap(1, .6)).add(tap(-.6, 1)).mul(.18)); });
export function makeLights(C, L) {
  const { U, scene, tier, SHIP } = C; C.renderer.shadowMap.enabled = tier.shadow > 0; C.renderer.shadowMap.type = PCFShadowMap;
  const sun = new DirectionalLight(0xffffff, 1), sb = L.shadow || 30; sun.castShadow = tier.shadow > 0; if (tier.shadow) { sun.shadow.mapSize.setScalar(tier.shadow); sun.shadow.bias = -5e-4; sun.shadow.normalBias = L.normalBias || .03; sun.shadow.filterNode = soft; Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: sb * 8 }); }
  /* 구름 그림자는 햇빛의 색에 곱한다: 모든 재질이 함께 받는다 */
  sun.colorNode = C.sky.shade ? U.keyC.mul(Math.PI).mul(C.sky.shade(positionWorld)) : U.keyC.mul(Math.PI);
  const fill = new HemisphereLight(0xffffff, 0xffffff, 1), fire = new PointLight(0xff7a30, 0, 0, 1.7), fl = new PointLight(0xffa050, 0, 0, 1.7); [sun, fill, fire, fl].forEach(l => l.layers.enable(SHIP)); scene.add(sun, sun.target, fill, fire, fl);
  const d = new Vector3(), a = new Vector3(), b = new Vector3(), up = new Vector3(0, 1, 0);
  return { sun, fill, fire, fl, size: sb,
    /* dir 해 쪽, power 세기. 색은 대기를 지나며 정해진다(sunlight). tint 로만 더 물들인다 */
    set(dir, o) { const l = Math.hypot(...dir); dir = dir.map(v => v / l); const c = o.vacuum ? [1, 1, 1] : sunlight(dir, o.turbidity), m = Math.max(...c, 1e-4), q = o.power == null ? 1 : o.power; /* 낮은 해도 그림자가 읽히도록 밝기의 절반만 대기를 따른다 */ const k = q * Math.pow(m, .5) / m; U.key.value.set(...dir); U.keyC.value.set(c[0] * k, c[1] * k, c[2] * k); if (o.tint) U.keyC.value.multiply(a.set(...o.tint)); sun.intensity = 1; },
    /* 그림자 지도를 보는 곳에 맞추고, 화소 단위로 붙여 움직여도 떨리지 않게 한다 */
    follow(at, z = 1) { const q = sb * z, s = sun.shadow.camera; if (tier.shadow && s.right !== q) { s.left = s.bottom = -q; s.right = s.top = q; s.updateProjectionMatrix(); } d.copy(U.key.value); if (d.y < .02) d.y = .02, d.normalize(); a.crossVectors(up, d).normalize(); b.crossVectors(d, a); const t = 2 * q / (tier.shadow || 1024), p = new Vector3(...at), u = Math.round(p.dot(a) / t) * t, v = Math.round(p.dot(b) / t) * t, w = p.dot(d); p.set(0, 0, 0).addScaledVector(a, u).addScaledVector(b, v).addScaledVector(d, w); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(d, sb * 4); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); },
    dispose() { sun.shadow.dispose && sun.shadow.dispose(); } };
}
/* 자동 노출: 화면을 32×18 로 줄여 로그 평균 밝기를 재고, 눈이 익는 빠르기로 따라간다. 읽어 오는 동안 그리기를 멈추지 않는다.
   E = {key, min, max, speed, weight}. 촬영에서는 settle() 로 몇 번 되풀이해 값을 굳힌다 */
export function makeExposure(C, src, E) {
  const rt = new RenderTarget(32, 18, { type: FloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }), m = new MeshBasicNodeMaterial({ fog: false, toneMapped: false }); m.colorNode = Fn(() => { const s = vec3(0).toVar(); for (const [x, y] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) s.addAssign(src.sample(uv().add(vec2(x / 32, y / 18))).rgb.min(16)); /* 재질은 음수를 0 으로 자르므로 16 을 더해 적고 읽을 때 뺀다 */ return vec3(log(max(dot(s.div(4), vec3(.2126, .7152, .0722)), 1e-4)).add(16)); })(); m.depthTest = false;
  const quad = new QuadMesh(m); let busy = false, goal = 1, now = 1, n = 0, last = null; const auto = E && E.auto !== false;
  const read = () => { const R_ = C.renderer, old = R_.getRenderTarget(), tm = R_.toneMapping; R_.toneMapping = 0; R_.setRenderTarget(rt); quad.render(R_); R_.setRenderTarget(old); R_.toneMapping = tm; return R_.readRenderTargetPixelsAsync(rt, 0, 0, 32, 18).then(px => { let s = 0, w = 0; const A = []; for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) { const v = px[(y * 32 + x) * 4] - 16, k = Math.exp(-(((x - 15.5) / 15) ** 2 + ((y - 8.5) / 9) ** 2) * (E.center == null ? 1.1 : E.center)); if (isFinite(v)) A.push([v, k]); } A.sort((p, q) => p[0] - q[0]); /* 가장 어두운 1/10 과 밝은 1/10 은 뺀다: 해나 검은 하늘에 끌려가지 않는다 */ for (let i = Math.floor(A.length * .1); i < A.length * .9; i++) { s += A[i][0] * A[i][1]; w += A[i][1]; } last = Math.exp(s / (w || 1)); goal = clamp(E.key / Math.max(last, 1e-4), E.min, E.max); return last; }); };
  return { get value() { return now; }, get luminance() { return last; }, get goal() { return goal; },
    step(dt) { if (!auto) { now = E ? E.fixed || 1 : 1; return now; } if (!busy && n++ % 10 === 0) { busy = true; read().catch(() => {}).finally(() => { busy = false; }); } now += (goal - now) * (1 - Math.exp(-dt * (goal < now ? E.speed * 1.8 : E.speed))); return now; },
    async settle() { if (!auto) return now; await read(); now = goal; return now; }, dispose() { rt.dispose(); m.dispose(); } };
}
