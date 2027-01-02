// WebGL2 로 그리는 법. 재질을 새로 만들지 않고 이미 있는 재질의 onBeforeCompile 뒤에 이어 붙인다
import { WIND_GLSL } from './wind.js';
import { terrainPatch } from './terrain.js';
import { airPatch, AIR_GLSL, RIDGE_FRAG } from './air.js';
import { MOTE_VERT, MOTE_FRAG } from './motes.js';
const after = (s, at, x) => { const k = `#include <${at}>`; if (!s.includes(k)) throw new Error('living: 셰이더에 ' + at + ' 이 없습니다'); return s.replace(k, k + '\n' + x); }, before = (s, at, x) => { const k = `#include <${at}>`; if (!s.includes(k)) throw new Error('living: 셰이더에 ' + at + ' 이 없습니다'); return s.replace(k, x + '\n' + k); };
const WORLD = `{vec4 lw=vec4(transformed,1.);
#ifdef USE_INSTANCING
lw=instanceMatrix*lw;
#endif
livW=(modelMatrix*lw).xyz;}`;
const COMMON = 'uniform sampler2D livNoise;uniform vec3 livSun;';

export function painter({ T, U, tier, patched }) {
  const A = airPatch(tier.air, tier.drift), G = terrainPatch(tier.detail);
  /* 한 재질에 조각을 여럿 붙여도 한 번만 감싼다 */
  function patch(m, part, data = {}) {
    let p = patched.get(m);
    if (!p) { const host = m.onBeforeCompile, key = m.customProgramCacheKey; p = { parts: {}, n: 0, host, key, own: Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), ownKey: Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), fog: m.fog }; patched.set(m, p); const base = key.call(m);
      m.onBeforeCompile = (s, r) => { host.call(m, s, r); weave(s, p.parts); }; m.customProgramCacheKey = () => base + '|liv:' + Object.values(p.parts).map(x => x.key).sort().join(); }
    if (!p.parts[part.key]) { p.parts[part.key] = { ...part, ...data }; m.needsUpdate = true; } p.n++;
    return () => { if (--p.n || !patched.has(m)) return; patched.delete(m); if (p.own) m.onBeforeCompile = p.host; else delete m.onBeforeCompile; if (p.ownKey) m.customProgramCacheKey = p.key; else delete m.customProgramCacheKey; m.needsUpdate = true; };
  }
  function weave(s, parts) {
    Object.assign(s.uniforms, U); const L = Object.values(parts), ground = L.find(x => x.color), air = L.find(x => x.light), sway = L.find(x => x.move);
    let v = s.vertexShader, f = s.fragmentShader;
    if (sway) { v = after(v, 'common', WIND_GLSL); v = before(v, 'project_vertex', sway.move); }
    if (ground || air) { v = after(v, 'common', 'varying vec3 livW;'); v = after(v, 'project_vertex', WORLD); f = after(f, 'common', 'varying vec3 livW;' + COMMON + (ground ? WIND_GLSL + ground.pars : '') + (air ? air.pars : '')); }
    if (ground) { f = after(f, 'color_fragment', ground.color); f = before(f, 'emissivemap_fragment', ground.surface); }
    if (air) { f = after(f, 'opaque_fragment', air.light); f = f.replace('#include <fog_fragment>', ''); }
    s.vertexShader = v; s.fragmentShader = f;
  }
  const std = m => m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial;
  return {
    ground(mesh) { return patch(mesh.material, G); },
    air(root) { const back = []; root.traverse(o => { if (!o.isMesh || o.name === 'living_motes') return; for (const m of [].concat(o.material)) if (m && m.fog !== false && std(m) && !(patched.get(m) || { parts: {} }).parts[A.key]) back.push(patch(m, A)); }); return () => back.forEach(f => f()); },
    rock() { const a = U.livCa.value, b = U.livCb.value, m = new T.MeshStandardMaterial({ color: new T.Color((a.x + b.x) * .5, (a.y + b.y) * .5, (a.z + b.z) * .5), roughness: .95, flatShading: false, envMapIntensity: .6 }); patch(m, G); return m; },
    ridge(mesh, color, crest, relief = 1) {
      const g = mesh.geometry; if (!g.attributes.livEdge) { const P = g.attributes.position, a = new Float32Array(P.count); g.computeBoundingBox(); const lo = g.boundingBox.min.y; for (let i = 0; i < P.count; i++) a[i] = P.getY(i) > lo + .01 ? 1 : 0; g.setAttribute('livEdge', new T.BufferAttribute(a, 1)); }
      return new T.ShaderMaterial({ uniforms: { ...U, livRock: { value: new T.Vector3(...color) }, livCut: { value: crest }, livRel: { value: relief } }, side: T.DoubleSide, vertexShader: 'attribute float livEdge;varying float vE;varying vec3 livW;void main(){vE=livEdge;vec4 w=modelMatrix*vec4(position,1.);livW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `${COMMON}varying float vE;varying vec3 livW;uniform vec3 livRock;uniform float livCut,livRel;${AIR_GLSL(tier.air, 0)}${RIDGE_FRAG}
void main(){if(livCut>0.&&vE>mix(1.,livCrest(livW),livCut))discard;gl_FragColor=vec4(livAir(mix(livRock,livRidge(livW,livRock),livRel),livW),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    },
    // 바람이 미는 쪽은 세계 좌표이므로 인스턴스의 회전을 되돌려 모형 좌표에서 민다
    sway(mesh, { axis, from, to, bend }) {
      const n = v => { const s = String(+v.toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; };
      return patch(mesh.material, { key: 'sway' + [axis, from, to, bend].join(), move: `{mat4 lm=modelMatrix;
#ifdef USE_INSTANCING
lm=modelMatrix*instanceMatrix;
#endif
float lk=clamp((position.${axis}-${n(from)})/${n(to - from)},0.,1.);lk*=lk;vec2 o=vec2(lm[3].x,lm[3].z);float lg=livGust(dot(o,livWind.xy),livT)/8.;float lf=livT*(3.+lg*3.)+o.x*1.7+o.y*2.3;vec3 lp=(vec3(livWind.x,0.,livWind.y)*(lg*.9+sin(lf)*.16*lg+.05)+vec3(-livWind.y,0.,livWind.x)*sin(lf*1.37)*.16*lg)*${n(bend)}*lk;
transformed+=transpose(mat3(lm))*lp/max(dot(lm[1].xyz,lm[1].xyz),1e-6);}` });
    },
    motes(g) { const m = new T.ShaderMaterial({ uniforms: U, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); return m; },
  };
}
