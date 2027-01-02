/* USANNOTE · 유적 팩 ↔ 공용 PBR 재질(assets/usan-materials/) 연결부 v0.1 (시범: 기자 대피라미드 1편)
     const pbr = await import('./aaa/usn-aaa-pbr.js');
     if (pbr.has('giza')) { const h = await pbr.open(THREE, renderer, 'giza'); h.dress(model, pack); }   // 첫 장을 그리기 전에
   · 모형·카메라·해·하늘은 그대로 두고 재질만 바꾼다. 유적 팩이 구운 구석 그늘과 횃불 빛(3D 격자), 돌마다 다른 색은 그대로 읽는다
   · 첫 장을 그리기 전에 바꾸므로 원래 그림은 그래픽 메모리에 올라가지 않는다
   · 공용 재질 엔진과 유적 팩의 파일은 고치지 않는다 */
import { create, honoursAniso, TIERS } from '../../usan-materials/index.js';
export const VERSION = '0.1.0';

/* ── 등급 나누기 ── 휴대폰·태블릿 LOW, 컴퓨터 MEDIUM.
   CINEMATIC(2048 그림)은 휴대폰에서 어떤 길로도 열리지 않는다: 주소로 ?um=cinematic 을 적어도 LOW 로 연다 */
export const MOBILE = 'LOW', DESKTOP = 'MEDIUM', DESKTOP_ONLY = ['CINEMATIC'];
export function isMobile(nav = navigator, mm = typeof matchMedia === 'undefined' ? null : matchMedia) {
  return /Android|iPhone|iPad|iPod|Mobi/i.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1) || !!(mm && mm('(pointer:coarse)').matches);
}
export function tierFor(mobile, ask) {
  const q = String(ask || '').toUpperCase(), ok = Object.keys(TIERS).includes(q) && !(mobile && DESKTOP_ONLY.includes(q));
  return ok ? q : mobile ? MOBILE : DESKTOP;
}

/* ── 유적 팩의 빛 ── 접지 AO 격자(tVol), 횃불 격자(tTor), 꼭짓점 색(aTint)을 공용 재질에 잇는다 */
const v3 = c => `vec3(${c.map(x => x.toFixed(4)).join(',')})`;
/* 넓은 유적용 얼룩과 먼 곳 고르기. 공용 재질의 얼룩과 조각은 3~16m 마다 되풀이되어 230m 짜리 면을 멀리서 보면 띠와 점 격자가 보인다.
   · 한 화소가 덮는 거리가 길어지면 결을 평균색(base)과 평평한 면으로 모은다   · 76m 와 213m 크기의 얼룩을 면을 따라 읽어 얹는다(그림 2번) */
const wide = (base, big) => `{float px=max(length(dFdx(vUmG)),length(dFdy(vUmG))),far=smoothstep(.16,.80,px);um.c=mix(um.c,${v3(base)}*(dot(um.c,vec3(.3,.6,.1))/${(base[0] * .3 + base[1] * .6 + base[2] * .1).toFixed(4)}*.35+.65),far*.7);um.g*=1.-far*.55;
vec2 q=abs(normalize(umNL).y)>.7?vUmG.xz:vec2(vUmG.x+vUmG.z,vUmG.y*1.25);float b=texture2D(umN,q*.0047+.13).r*.55+texture2D(umN,q.yx*.0131+.37).r*.45;b=clamp(.5+(b-.5)*${(big * 2).toFixed(3)},0.,1.);um.c*=mix(vec3(.84,.76,.65),vec3(1.14,1.12,1.06),b);}`;
const lit = (base, big) => ({ ...LIT, surface: wide(base, big) + LIT.surface });
const LIT = {
  vertexPars: 'attribute vec4 aTint;varying vec4 umTi;varying vec3 umL,umNL;', vertex: 'umTi=aTint;umL=position;umNL=normal;',
  pars: `precision highp sampler3D;varying vec4 umTi;varying vec3 umL,umNL;uniform sampler3D tVol,tTor;uniform vec3 uMin,uInv,uTInv,uTorCol;uniform float uCell,uTorch;uniform mat3 normalMatrix;
float umOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}float umAo;`,
  surface: '{vec3 n=normalize(umNL),p=umL;float c=uCell,o=umOcc(p+n*c*1.5,0.)*.26+umOcc(p+n*c*3.2,1.)*.30+umOcc(p+n*c*6.5,2.)*.30+umOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34;umAo=clamp(1.-o*1.05,0.,1.)*umTi.a;um.c*=umTi.rgb*1.992*mix(vec3(.62,.56,.48),vec3(1.),smoothstep(.05,.8,umAo));um.ao*=umAo;}',
  light: 'if(uTorch>.001){vec4 t=texture(tTor,(umL+normalize(umNL)*uCell*1.4-uMin)*uTInv);vec3 L=normalize(normalMatrix*(t.rgb*2.-1.)+1e-4);float I=t.a*t.a*2.*uTorch,nl=max(0.,dot(normal,L)*.8+.2);vec3 H=normalize(L+normalize(vViewPosition));float sp=pow(max(0.,dot(normal,H)),mix(60.,6.,roughnessFactor))*(1.-roughnessFactor)*.8;outgoingLight+=uTorCol*I*(nl*diffuseColor.rgb+sp)*mix(.6,1.,umAo)*umTi.a;}',
};
const LIT_U = ['tVol', 'tTor', 'uMin', 'uInv', 'uTInv', 'uCell', 'uTorch', 'uTorCol'];

/* ── 유적마다 쓸 재질 ── 이름은 유적 팩의 재질 이름. 여기에 없는 것(전시대 옆면, 받침)은 원래 재질 그대로다 */
const DUST = [.62, .46, .27], BIG = 1.5;
const SITES = {
  giza: { kinds: ['stone', 'sand', 'soil'], make: (um, h) => ({
    stone: () => um.material('stone', h({ color: [.62, .465, .275], bump: 2.3, tile: 4.4, macro: .45, wear: { from: 'desert', base: .5, baseH: 4, dust: .7 }, dust: DUST })),
    casing: () => um.material('stone', h({ color: [.64, .50, .32], bump: .8, macro: .6, big: .4, wear: 'desert', dust: DUST })),
    sphinx: () => um.material('stone', h({ color: [.58, .43, .25], bump: 2.0, tile: 5.2, macro: 1.0, big: .35, wear: { from: 'desert', base: .6, baseH: 2.2 }, ground: -4.2, dust: DUST })),
    head: () => um.material('stone', h({ color: [.58, .435, .26], bump: 1.3, tile: 3.8, big: .25, wear: { from: 'desert', base: 0, dust: .25 }, dust: DUST })),
    /* 흙이 드러난 자리는 되풀이되는 얼룩 대신 땅 모형의 꼭짓점 값(patch)으로 정한다 */
    ground: () => um.terrain([{ kind: 'sand', color: [.61, .455, .265], tile: 3.4 }, { kind: 'soil', color: [.47, .345, .20] }, { kind: 'stone', color: [.52, .39, .235], slope: [.30, .55] }], h({ base: [.58, .43, .25], big: .9, blend: true, bump: 2, macro: .35, wear: { from: 'none', dirt: .4 } })),
  }), patch: { ground: (x, y, z, n) => { const k = n(x * .021 + 3, 7, z * .021, 4) * 1.5 + n(x * .083, 1, z * .083 + 5, 3) * .7; return [1, Math.min(1, Math.max(0, (k - .10) * 2.6)), 1, 1]; } } },
};
export const has = id => Object.hasOwn(SITES, id);

/* 그림을 내려받아 연다. ask = 직접 고른 등급(주소의 ?um=), aniso = 'manual' 이면 비스듬한 면을 손으로 나눠 읽는다(촬영용) */
export async function open(THREE, renderer, id, { ask, aniso, mobile = isMobile() } = {}) {
  const tier = tierFor(mobile, ask), S = SITES[id], t0 = performance.now(), worn = [];
  /* 손으로 나눠 읽으면 그림을 네 배 읽으므로 휴대폰에서는 쓰지 않는다 */
  const um = await create(THREE, { tier, aniso: aniso || (!mobile && !honoursAniso(THREE, renderer) ? 'manual' : undefined) }).load(S.kinds), made = [];
  /* 그래픽 장치로 넘긴 뒤에는 자바스크립트 쪽 사본을 비운다(같은 크기의 사본이 둘 남는다). 끊긴 WebGL 은 쪽을 다시 열어 되살리므로 사본이 필요 없다 */
  um.shelf.trim(); [um.shelf.a.value, um.shelf.b.value].forEach(t => { t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; });
  return {
    um, tier, mobile, get mb() { return um.stats().textureMB; }, ms: Math.round(performance.now() - t0),
    dress(model) {
      const src = Object.values(model.mats).find(m => m.userData.uniforms && m.userData.uniforms.tVol).userData.uniforms, uniforms = Object.fromEntries(LIT_U.map(k => [k, src[k]])), lib = S.make(um, ({ base, big = BIG, ...q }) => ({ ...q, hook: lit(base || q.color, big), uniforms })), mk = {}, noise = window.USAN_AAA.util.fbm3;
      model.object.traverse(x => { if (!x.isMesh || !lib[x.name]) return; worn.push([x, x.material, x.material = mk[x.name] || (mk[x.name] = lib[x.name]())]); const f = S.patch[x.name]; if (!f) return;
        const p = x.geometry.attributes.position, a = new Uint8Array(p.count * 4); for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i), noise).forEach((v, k) => { a[i * 4 + k] = v * 255; }); x.geometry.setAttribute('umBlend', new THREE.BufferAttribute(a, 4, true)); }); made.push(...Object.values(mk)); return mk;
    },
    /* 전후 비교용: false 면 원래 재질, true 면 공용 재질 */
    swap(on) { worn.forEach(([x, was, now]) => { x.material = on ? now : was; }); },
    dispose() { made.forEach(m => m.dispose()); um.dispose(); },
  };
}
