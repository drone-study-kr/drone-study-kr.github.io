// WebGL2 로 그리는 법. 이미 있는 재질의 onBeforeCompile 뒤에 이어 붙이고, 떼면 처음 그대로 돌아간다.
// living 모듈이 먼저 붙어 있어도 된다: 같은 값(livWind·livT·livNoise)을 두 번 선언하지 않고 나눠 쓴다
import { WIND_GLSL } from '../living/wind.js';
const at = (s, k, x, before) => { const c = `#include <${k}>`; if (!s.includes(c)) throw new Error('weather: 셰이더에 ' + k + ' 이 없습니다'); return s.replace(c, () => before ? x + '\n' + c : c + '\n' + x); };
const WORLD = `{vec4 ww=vec4(transformed,1.);
#ifdef USE_INSTANCING
ww=instanceMatrix*ww;
#endif
wxP=(modelMatrix*ww).xyz;}`;
const need = (s, list) => list.filter(([re]) => !re.test(s)).map(([, d]) => d).join('');
const U_WIND = [/uniform vec4 livWind/, 'uniform vec4 livWind;'], U_T = [/uniform float livT/, 'uniform float livT;'], U_NOISE = [/uniform sampler2D livNoise/, 'uniform sampler2D livNoise;'];

export function painter({ T, U }) {
  const patched = new Map(); let programs = 0;
  function weave(s, parts) {
    Object.assign(s.uniforms, U); const L = [...parts.values()], sway = L.find(p => p.sway), lift = L.find(p => p.after), cover = L.find(p => p.run); let v = s.vertexShader, f = s.fragmentShader;
    if (sway) { v = at(v, 'common', (/float livGust\(/.test(v) ? '' : WIND_GLSL) + sway.pars); if (v.includes('#include <beginnormal_vertex>') && !v.includes('vHighPrecisionZW')) { v = at(v, 'beginnormal_vertex', 'vec3 wxQ=position;wxSway(wxQ,objectNormal);'); v = at(v, 'begin_vertex', 'transformed=wxQ;'); } else v = at(v, 'begin_vertex', '{vec3 wn=vec3(0.,1.,0.);wxSway(transformed,wn);}'); }
    if (lift) { v = at(v, 'common', sway ? '' : lift.pars); v = at(v, 'begin_vertex', lift.after); }
    if (cover) { v = at(v, 'common', 'varying vec3 wxP;'); v = at(v, 'project_vertex', WORLD); f = at(f, 'common', 'varying vec3 wxP;' + need(f, [U_WIND, U_T, U_NOISE]) + cover.pars); f = at(f, 'emissivemap_fragment', cover.run, true); }
    s.vertexShader = v; s.fragmentShader = f;
  }
  function patch(m, part) {
    let p = patched.get(m);
    if (!p) { const own = k => Object.prototype.hasOwnProperty.call(m, k); p = { parts: new Map(), host: m.onBeforeCompile, key: m.customProgramCacheKey, a: own('onBeforeCompile'), b: own('customProgramCacheKey') }; patched.set(m, p); const host = p.host, key = p.key, parts = p.parts;
      m.onBeforeCompile = (s, r) => { host.call(m, s, r); programs++; weave(s, parts); }; m.customProgramCacheKey = () => key.call(m) + '|wx:' + [...parts.keys()].sort().join(); }
    const slot = part.run ? 'cover' : part.sway ? 'sway' : 'lift', old = [...p.parts].find(([, x]) => (x.run ? 'cover' : x.sway ? 'sway' : 'lift') === slot); if (old) p.parts.delete(old[0]);      // 같은 자리에는 하나만
    p.parts.set(part.key, part); m.needsUpdate = true;
  }
  const lit = m => m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial);
  return { patched, patch, lit, get programs() { return programs; },
    depth(part, side) { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side }); patch(d, part); return d; },
    undo() { for (const [m, p] of patched) { if (p.a) m.onBeforeCompile = p.host; else delete m.onBeforeCompile; if (p.b) m.customProgramCacheKey = p.key; else delete m.customProgramCacheKey; m.needsUpdate = true; } patched.clear(); } };
}
