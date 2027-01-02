/* 우산노트 · 날씨 셰이더(USAN_ENGINE weather) v1.0.0 (2027-01-02) — 쓰는 법은 README.md
   바람 흔들림 · 눈 쌓임과 녹음 · 비 젖음과 잔물결 · 모래 덮임을 이미 있는 three.js 장면에 얹는다. 천을 CPU 로 풀지 않는다.
     import { createWeather } from '…/usan-world/weather/index.js';
     const W = await createWeather({ T, renderer, scene, camera, living });      // living 은 없어도 된다
     W.cover(성, { base: 0 }); W.sway(깃발, 'flag', { len: 2.4 }); W.shelter(성, { half: 40 }); W.fall(); W.sky({ sun, hemi });
     W.set({ hour: 15, season: 3, kind: 'snow', amount: .8 });      그리기 전마다  W.tick(t, 지난 ms);
   three.js 를 품지 않는다. 작품 이름과 장면 번호는 적지 않는다. W.dispose() 는 장면을 처음 그대로 돌려놓는다 */
import { Wind } from '../living/wind.js';
import { readDevice, pickTier, gpuName, TIERS, Governor } from '../living/lod.js';
import { noiseTexture } from '../living/noise.js';
import { SPEC, LEVELS, nameOf, tierOf } from './lod.js';
import { KINDS, climate, begin, forward, light, leaf, Schedule, bare } from './state.js';
import { coverPatch, liftPatch } from './cover.js';
import { swayPatch, SMOKE_VERT, SMOKE_FRAG } from './sway.js';
import { drops, FALL_VERT, FALL_FRAG } from './fall.js';
import { painter } from './paint.js';
import { WIND_GLSL } from '../living/wind.js';
export { SPEC, KINDS, climate, light, Schedule, bare };
export const VERSION = '1.0.0';

export async function createWeather({ T, renderer, scene, camera, living = null, tier = 'auto', level = null, calm = null, pace = 1, onLevel = null }) {
  if (renderer.isWebGPURenderer) throw new Error('weather: 아직 WebGL2 만 됩니다(WebGPU 판은 없음)');
  const dev = readDevice(), lt = tier === 'auto' ? (living ? living.tier : pickTier(dev, { gpuName: gpuName(renderer) })) : tierOf(tier), name = nameOf(lt), Q = SPEC[name]; if (!Q) throw new Error('weather: 없는 단계 ' + tier);
  const still = calm == null ? dev.calm : calm, F = value => ({ value }), V4 = (...a) => F(new T.Vector4(...a)), V3 = (...a) => F(new T.Vector3(...a)), own = [], undo = [];
  const wind = living ? living.wind : new Wind({ speed: 3, gust: .5 }), share = living ? living.uniforms : { livT: F(0), livWind: V4(1, 0, 3, .5), livNoise: F(noiseTexture(T, TIERS[lt].noise)) }; if (!living) own.push(share.livNoise.value);
  const empty = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); empty.needsUpdate = true; own.push(empty);
  /* 모든 셰이더가 함께 읽는 값 한 벌. 매 장 올리는 것은 이 숫자들뿐이다 */
  const U = { livT: share.livT, livWind: share.livWind, livNoise: share.livNoise, wxAmt: V4(0, 0, 0, 0), wxNow: V4(0, 0, 26, 0), wxBox: V4(0, 0, 1, 0), wxRoof: F(empty), wxRun: F(0), wxGo: F(new T.Vector2()), wxLeaf: V3(1, 1, 1), wxSnowC: V3(.80, .85, .92), wxSandC: V3(.50, .335, .175),
    wxTop: V3(), wxLow: V3(), wxFall: V4(0, 0, 0, 26), wxEye: V3(), wxPx: F(800), wxBig: F(Q.big), wxFallC: F([new T.Vector3(), new T.Vector3(), new T.Vector3()]) };
  const P = painter({ T, U }), smokes = []; let rain = null, sky = null, knobs = { hour: 12, season: 1, kind: 'clear', amount: .8 }, dir = .9, now = begin(climate(knobs), dir), plan = null, last = null, c = climate(knobs), view = { hour: 12, season: 1 }, on = 1;
  const gov = living ? null : new Governor(TIERS[lt].ms, { fixed: level, onChange: n => { trim(); if (onLevel) onLevel(n); } }), lv = () => LEVELS[living ? living.level : gov.level];
  const trim = () => { if (rain) rain.geometry.instanceCount = Math.max(1, Math.round(Q.fall * lv().fall * (still ? .4 : 1))); U.wxNow.value.z = 26 * lv().rings; };
  const each = (root, f) => { const seen = new Set(); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (!seen.has(m) && P.lit(m)) { seen.add(m); f(m, o); } }); return seen.size; };

  const api = {
    version: VERSION, tier: name, spec: Q, uniforms: U, wind, get level() { return living ? living.level : gov.level; }, get state() { return { climate: c, cover: { ...now.cover }, see: { ...now.see }, hour: view.hour, season: view.season }; },
    /* 덮개. root 아래의 표준·람베르트·퐁 재질에 모두 붙는다. 값은 cover.js 의 coverPatch 설명 */
    cover(root, o = {}) { const part = coverPatch(Q, o), k = each(root, m => P.patch(m, part)); if (!k) throw new Error('weather: 덮개를 붙일 재질이 없습니다'); return api; },
    lift(mesh, m = .1) { const part = liftPatch(m); each(mesh, x => P.patch(x, part)); return api; },
    /* 흔들림. kind 는 flag · cloak · sail · grass, 값은 sway.js */
    sway(mesh, kind, o = {}) {
      const part = swayPatch(kind, { soft: still ? .35 : 1, ...o }, Q.normals ? 2 : 1); each(mesh, m => P.patch(m, part)); mesh.traverse(x => { if (!x.isMesh) return; const fc = x.frustumCulled; x.frustumCulled = false; undo.push(() => { x.frustumCulled = fc; }); if (Q.shadowSway && x.castShadow) { const d = P.depth(part, [].concat(x.material)[0].side), old = x.customDepthMaterial; x.customDepthMaterial = d; own.push(d); undo.push(() => { x.customDepthMaterial = old; }); } }); return api;
    },
    /* 지붕 그림: 위에서 한 번 내려다본 높이. 처마 밑에는 눈이 쌓이지 않고 비도 들지 않는다. 움직이는 것은 hide 에 적는다 */
    shelter(root, { x = 0, z = 0, half = 40, top = 200, hide = [] } = {}) {
      if (!Q.shelter) return api; const rt = new T.WebGLRenderTarget(Q.shelter, Q.shelter, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }), cam = new T.OrthographicCamera(-half, half, half, -half, .1, top * 2); cam.position.set(x, top, z); cam.up.set(0, 0, 1); cam.lookAt(x, 0, z); cam.updateMatrixWorld();
      // 그림의 오른쪽 = +x, 위쪽 = +z 가 되게 좌우를 뒤집는다
      cam.projectionMatrix.elements[0] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const m = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `varying float y;void main(){vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
w=modelMatrix*w;y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}' });
      const was = hide.map(o => [o, o.visible]), ov = scene.overrideMaterial, bg = scene.background, fog = scene.fog, rt0 = renderer.getRenderTarget(), cc = new T.Color(), ca = renderer.getClearAlpha(), auto = renderer.shadowMap.autoUpdate, others = []; renderer.getClearColor(cc); scene.updateMatrixWorld(true);
      if (root !== scene) scene.children.forEach(o => { let p = root; while (p && p !== o) p = p.parent; if (!p && !o.isLight) { others.push([o, o.visible]); o.visible = false; } });
      hide.forEach(o => { o.visible = false; }); [rain, sky && sky.dome, ...smokes].forEach(o => { if (o) { others.push([o, o.visible]); o.visible = false; } }); scene.background = null; scene.fog = null; scene.overrideMaterial = m; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(rt0); renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = auto; scene.overrideMaterial = ov; scene.background = bg; scene.fog = fog; [...was, ...others].reverse().forEach(([o, v]) => { o.visible = v; }); m.dispose(); own.push(rt); U.wxRoof.value = rt.texture; U.wxBox.value.set(x, z, half, 1); return api;
    },
    // 내리는 비·눈·모래. box 카메라 둘레 상자의 한 변 m
    fall({ box = 26 } = {}) {
      const g = drops(T, Q.fall), m = new T.ShaderMaterial({ uniforms: U, vertexShader: 'uniform vec4 livWind;uniform float livT;' + FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, side: T.DoubleSide }); rain = new T.Mesh(g, m); rain.name = 'weather_fall'; rain.frustumCulled = false; rain.renderOrder = 8; rain.visible = false; U.wxFall.value.w = box; scene.add(rain); own.push(g, m); undo.push(() => scene.remove(rain)); trim(); return rain;
    },
    // 연기 한 줄기. at 자리, r 굵기, rise 오르는 빠르기 m/s, life 초, size 퍼지는 크기, alpha 짙기, color 선형 RGB
    smoke({ at, r = .25, rise = 1.6, life = 7, size = 1.5, alpha = .5, color = [.34, .34, .36] }) {
      const g = drops(T, Q.smoke, 71 + smokes.length * 17), base = new T.Vector3(...color), mine = { ...U, wxSmoke: V4(...at, r), wxPuff: V4(life, rise, size, alpha), wxSmokeC: F(base.clone()) }, m = new T.ShaderMaterial({ uniforms: mine, vertexShader: WIND_GLSL + SMOKE_VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false }), o = new T.Mesh(g, m); o.name = 'weather_smoke'; o.frustumCulled = false; o.renderOrder = 7; o.userData = { base }; scene.add(o); smokes.push(o); own.push(g, m); undo.push(() => scene.remove(o)); return o;
    },
    /* 하늘과 빛. sun·hemi 는 부르는 쪽의 조명. 재질에 비치는 하늘(environment)은 빛이 눈에 띄게 달라졌을 때만 다시 굽는다 */
    sky({ sun = null, hemi = null, center = [0, 0, 0], dist = 90, env = .65 } = {}) {
      env = Q.env ? env : 0; const u = { wxTop: U.wxTop, wxLow: U.wxLow, wxSun: V3(0, 1, 0), wxKey: V3(), wxSky: V4(0, 0, 0, 0), wxGo: U.wxGo, livNoise: U.livNoise }, vs = 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
      const fs = lite => `uniform vec3 wxTop,wxLow,wxSun,wxKey;uniform vec4 wxSky;uniform vec2 wxGo;uniform sampler2D livNoise;varying vec3 d;void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(wxLow,wxTop,1.-exp(-h*3.2));c=mix(c,wxLow*.20,smoothstep(.0,-.25,v.y)*${lite ? '1.' : '.0'});
 float s=max(dot(v,wxSun),0.);c+=wxKey*(pow(s,7.)*.10+${lite ? 'pow(s,90.)*2.2' : 'smoothstep(.9994,.9998,s)*9.'})*wxSky.x;
 ${lite ? '' : `if(v.y>.015){vec2 q=v.xz/(v.y+.16)*.075+wxGo*.00022;float n=texture2D(livNoise,q).r*.62+texture2D(livNoise,q*3.1+.3).g*.27+texture2D(livNoise,q*8.7).a*.11,k=smoothstep(.78-wxSky.y*.62,1.02-wxSky.y*.30,n+.12)*smoothstep(.015,.16,v.y);c=mix(c,mix(wxLow,wxKey*.55+wxTop*.6,.45)*(.72+.5*n),k*.80);}`}
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
      const g = new T.SphereGeometry(1, 24, 14), a = new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs(false), side: T.BackSide, depthWrite: false, fog: false }), b = new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: fs(true), side: T.BackSide }), dome = new T.Mesh(g, a), stage = new T.Scene(), ball = new T.Mesh(g, b); ball.scale.setScalar(20); stage.add(ball); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'weather_sky';
      const old = { bg: scene.background, fog: scene.fog, env: scene.environment, ei: scene.environmentIntensity, sun: sun && [sun.color.clone(), sun.intensity, sun.position.clone(), sun.target.position.clone()], hemi: hemi && [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], auto: renderer.shadowMap.autoUpdate }; scene.add(dome); scene.background = null; scene.fog = new T.Fog(0xffffff, 1, 100); renderer.shadowMap.autoUpdate = !!Q.shadowSway;
      sky = { u, dome, stage, sun, hemi, center: new T.Vector3(...center), dist, env, gen: env ? new T.PMREMGenerator(renderer) : null, rt: null, sig: null, seen: null, wait: 0, bakes: 0 }; own.push(g, a, b); undo.push(() => { scene.remove(dome); Object.assign(scene, { background: old.bg, fog: old.fog, environment: old.env, environmentIntensity: old.ei }); renderer.shadowMap.autoUpdate = old.auto; renderer.shadowMap.needsUpdate = true; if (sun) { sun.color.copy(old.sun[0]); sun.intensity = old.sun[1]; sun.position.copy(old.sun[2]); sun.target.position.copy(old.sun[3]); sun.target.updateMatrixWorld(); } if (hemi) { hemi.color.copy(old.hemi[0]); hemi.groundColor.copy(old.hemi[1]); hemi.intensity = old.hemi[2]; } if (sky.rt) sky.rt.dispose(); if (sky.gen) sky.gen.dispose(); });
      shine(true); return api;
    },
    /* 조작값. { hour, season, kind, amount, temp, wind(m/s), dir(라디안, 바람이 불어 가는 쪽) } 가운데 준 것만 바꾼다 */
    set(o = {}) { for (const k of ['hour', 'season', 'kind', 'amount', 'temp', 'wind']) if (k in o) knobs[k] = o[k]; if (o.dir != null) dir = o.dir; plan = null; c = climate(knobs); return api; },
    // 쌓인 양을 바로 정한다: W.put({ snow: .8 })
    put(o = {}) { now = { ...now, cover: { ...now.cover, ...o } }; return api; },
    // 기다리지 않고 지금 날씨로 dt 초를 흘려보낸다
    skip(dt) { now = forward(now, c, dt, { pace, dir }); return api; },
    // 작품의 일정표대로. 풀려면 set() 을 부른다
    play(keys, o) { plan = keys instanceof Schedule ? keys : new Schedule(keys, { pace, ...o }); return api; },
    // 1 켬 · 0 끔(전후 비교). 재질은 그대로 두고 덮개와 알갱이만 0 으로 한다
    on(v) { on = v ? 1 : 0; return api; },
    tick(t, ms = 0) {
      if (plan) { const s = plan.at(t); now = s; c = s.climate; view = { hour: s.hour, season: s.season }; } else { now = forward(now, c, last == null ? 0 : Math.max(0, Math.min(.25, t - last)), { pace, dir }); view = { hour: knobs.hour, season: knobs.season }; } last = t;
      const k = now.cover, s = now.see, L = Math.hypot(s.dx, s.dz) || 1; wind.set({ dir: [s.dx / L, s.dz / L], speed: s.speed, gust: s.gust }); U.livT.value = t; U.livWind.value.set(wind.x, wind.z, wind.speed, wind.gust); U.wxRun.value = now.run; U.wxGo.value.set(now.gx, now.gz);
      U.wxAmt.value.set(k.snow * on, k.wet * on, k.pool * on, k.sand * on); const N = U.wxNow.value; N.x = s.rain * on; N.y = k.melt * on; N.w = Math.min(1, s.snow * s.speed / 9) * on; U.wxNow.value.z = 26 * lv().rings; U.wxLeaf.value.set(...leaf(view.season));
      const f = U.wxFall.value; f.x = s.rain * on; f.y = s.snow * on; f.z = s.sand * .8 * on; if (rain) { rain.visible = f.x + f.y + f.z > .004; const e = camera.matrixWorld.elements, b = f.w * .30; U.wxEye.value.set(e[12] - e[8] * b, e[13] - e[9] * b, e[14] - e[10] * b); U.wxPx.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); }
      if (living) { const d = Math.max(s.sand, s.snow * .8), w = s.snow > s.sand; living.set({ motes: d * on }); living.uniforms.livDustC.value.set(...(w ? [.50, .55, .62] : [.50, .33, .17])); living.uniforms.livDustL.value.set(...(w ? [.92, .96, 1.05] : [1.05, .70, .36])); trim(); } else if (ms) gov.push(ms);
      shine(false, ms);
    },
    stats() { return { version: VERSION, tier: name, level: api.level, materials: P.patched.size, programs: P.programs, fall: rain ? rain.geometry.instanceCount : 0, smokes: smokes.length, envBakes: sky ? sky.bakes : 0 }; },
    dispose() { P.undo(); undo.reverse().forEach(f => f()); undo.length = 0; own.forEach(x => x.dispose && x.dispose()); own.length = 0; smokes.length = 0; rain = sky = null; },
  };
  function shine(force, ms = 16) {
    if (!sky) return; const s = now.see, l = light({ hour: view.hour, season: view.season, cloud: s.cloud, rain: s.rain * on, snow: s.snow * on, sand: s.sand * on }), u = sky.u; u.wxTop.value.set(...l.top); u.wxLow.value.set(...l.low); u.wxSun.value.set(...l.sun); u.wxKey.value.set(...l.key); u.wxSky.value.set(l.disc * (l.moon ? .5 : 1), s.cloud, 0, 0);
    scene.fog.color.setRGB(...l.fog); scene.fog.near = l.far * .05; scene.fog.far = l.far; if (sky.hemi) { sky.hemi.color.setRGB(...l.top.map((v, i) => v * .5 + l.low[i] * .6)); const g = now.cover.snow * .5 + .16; sky.hemi.groundColor.setRGB(...l.low.map(v => v * g)); sky.hemi.intensity = l.fill * (sky.env ? 1.05 : 1.9 + .9 * s.cloud); }
    if (sky.sun) { sky.sun.color.setRGB(...l.key); sky.sun.intensity = l.keyPower; sky.sun.position.set(...l.sun).multiplyScalar(sky.dist).add(sky.center); sky.sun.target.position.copy(sky.center); sky.sun.target.updateMatrixWorld(); }
    const lum = Math.max(.02, (l.top[0] + l.top[1] + l.top[2] + l.low[0] + l.low[1] + l.low[2]) / 6); const C = U.wxFallC.value, b = l.low.map((v, i) => v * .9 + l.key[i] * l.keyPower * .03); C[0].set(...b.map(v => v * 1.15 + .03)); C[1].set(...b.map((v, i) => v * 1.30 + l.night * [.26, .29, .36][i] + .03)); C[2].set(lum * 1.5, lum * .98, lum * .52); smokes.forEach(o => { o.material.uniforms.wxSmokeC.value.copy(o.userData.base).multiplyScalar(lum * 2.6 + l.night * .22); });
    /* 비치는 하늘과 멈춰 둔 그림자는 달라진 만큼이 쌓였을 때만 다시 만든다. 슬라이더를 끄는 동안에는 0.35초에 한 번까지 */
    const v = [...l.top, ...l.low, ...l.sun, l.disc * .3], far = a => !a || Math.max(...a.map((x, i) => Math.abs(x - v[i]))) > .035; sky.wait -= ms; if (!force && (sky.wait > 0 || !far(sky.seen))) return; sky.seen = v; sky.wait = Q.env > 64 ? 250 : 350; renderer.shadowMap.needsUpdate = true;
    if (sky.gen) { const rt = sky.gen.fromScene(sky.stage, .02, .1, 100, { size: Q.env }); scene.environment = rt.texture; scene.environmentIntensity = sky.env; if (sky.rt) sky.rt.dispose(); sky.rt = rt; sky.bakes++; }
  }
  trim(); return api;
}
/* 공통 엔진 이름으로도 부를 수 있다. 이미 있는 것은 지우지 않는다 */
const E = globalThis.USAN_ENGINE = globalThis.USAN_ENGINE || {}; if (!E.weather) E.weather = { version: VERSION, create: createWeather };
