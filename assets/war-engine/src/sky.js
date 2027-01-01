/* 하늘: 파노라마 한 장을 배경 · 반사 · 안개 · 환경광이 함께 쓴다(대항해시대 Ocean Engine 과 같은 식) */
import { Mesh, SphereGeometry, MeshBasicNodeMaterial, BackSide, Scene, PMREMGenerator } from 'three/webgpu';
import { Fn, vec2, vec3, vec4, float, atan, asin, clamp, mix, pow, max, dot, smoothstep, exp, normalize, positionWorld, cameraPosition, length, texture, fog, abs } from 'three/tsl';
export function makeSky(U, T) {
  const tex = texture(T.sky);
  const pano = Fn(([d, lv]) => { const u = atan(d.z, d.x).div(2 * Math.PI).add(.5).add(U.drift), v = pow(asin(clamp(d.y, .0015, 1)).div(Math.PI / 2), .625), z = tex.sample(vec2(u, v)).level(lv).rgb; return z.mul(z).mul(U.skyK).mul(U.skyT); });
  /* 섬광이 구름을 밝힌다 */
  const flash = Fn(([d]) => { const c = max(dot(d, normalize(U.fd)), 0); return U.fdC.mul(U.fl).mul(pow(c, 8).mul(.5).add(pow(c, 2).mul(.12)).add(.02)); });
  const radiance = Fn(([d, lv]) => pano(d, lv).add(flash(d)));
  const horizon = Fn(([d]) => radiance(normalize(vec3(d.x, .014, d.z)), float(6)).mul(U.hazeT));
  const sun = Fn(([d]) => { const c = max(dot(d, U.key), 0); return U.sunC.mul(smoothstep(.99988, .99996, c).mul(30).add(pow(c, 900).mul(2.4)).add(pow(c, 60).mul(.22)).add(pow(c, 8).mul(.05))); });
  const mat = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  mat.colorNode = Fn(() => { const d = normalize(positionWorld.sub(cameraPosition)).toVar(), w = d.xz.div(max(d.y, .05)).mul(.16), n1 = texture(T.ripple, w.add(vec2(U.t.mul(.0022), U.t.mul(.0011)))).b, n2 = texture(T.ripple, w.mul(2.7).add(vec2(U.t.mul(.004), 0))).b, k = smoothstep(.07, .3, d.y), j = vec3(n1.sub(.5), n2.sub(.5).mul(.6), n1.sub(n2)).mul(.022).mul(k); const c = radiance(normalize(d.add(j)), 0).toVar(); c.mulAssign(mix(float(1), n1.mul(.6).add(n2.mul(.5)).add(.45), k.mul(U.cloudV))); c.addAssign(sun(d)); return mix(c, horizon(d), smoothstep(U.hazeH, -.002, d.y)); })();
  const mesh = new Mesh(new SphereGeometry(2e4, 48, 32), mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  const dist = Fn(([x]) => float(1).sub(exp(pow(x.mul(U.fogD), 1.25).negate())));
  const fogNode = fog(horizon(normalize(positionWorld.sub(cameraPosition))), dist(length(positionWorld.sub(cameraPosition))));
  function env(renderer) { const s = new Scene(), m = new Mesh(new SphereGeometry(10, 48, 32), new MeshBasicNodeMaterial({ side: BackSide, fog: false })); m.material.colorNode = Fn(() => { const d = normalize(positionWorld), up = pano(normalize(vec3(d.x, abs(d.y), d.z)), 2), dn = U.ground.add(pano(normalize(vec3(d.x, .25, d.z)), 5).mul(U.groundK)); return mix(dn, up, smoothstep(-.06, .02, d.y)); })(); s.add(m); const g = new PMREMGenerator(renderer), r = g.fromScene(s, 0, .1, 100); m.geometry.dispose(); m.material.dispose(); return { texture: r.texture, dispose() { r.dispose(); g.dispose(); } }; }
  return { tex, pano, radiance, horizon, dist, fogNode, mesh, env };
}
