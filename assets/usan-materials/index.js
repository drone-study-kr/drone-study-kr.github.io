/* 우산노트 공용 PBR 재질 엔진 v2.0.0 (2027-01-02) · WebGL2 판. WebGPU 판은 tsl.js, 표는 table.js, 쓰는 법은 README.md
     import { create } from '…/assets/usan-materials/index.js'
     const um = await create(THREE).load(['stone', 'sand']);       // 쓸 재질만 내려받는다
     벽.material = um.material('stone', { pattern: 'ashlar', wear: 'old' });
     땅.material = um.terrain([{ kind: 'sand' }, { kind: 'stone', slope: [.55, .8] }]);
   three.js 를 품지 않는다. 부르는 쪽의 THREE 를 쓴다(r170·r188 에서 확인). 작품 이름·장면 번호는 이 폴더의 엔진 파일에 적지 않는다 */
import { TABLE, TIERS, PATTERNS, KINDS, pickTier, reads, weatherReads } from './table.js';
import { Shelf } from './textures.js';
export { honoursAniso } from './textures.js';
import { PARS, VERT, NORMAL, num, vec } from './glsl.js';
import { WEAR } from './building-presets.js';
import { CLIMATES, REACT, WEATHER_PARS, DRIPS, climateOf, packClimate, react, weatherGLSL } from './weather.js';
import { roomGLSL } from './room.js';
export { TABLE, TIERS, PATTERNS, KINDS, pickTier, reads, weatherReads, WEAR, CLIMATES, REACT };
export { slots, splitSlots, archUV, arcade, meterUV, uvMeters } from './mesh.js';
export const VERSION = '2.0.0';

const inject = (s, at, x, where = 'after') => { const k = `#include <${at}>`; if (!s.includes(k)) throw new Error('usan-materials: three 셰이더에 ' + at + ' 이 없습니다'); return s.replace(k, where === 'after' ? k + '\n' + x : where === 'before' ? x + '\n' + k : x); };
const col = (T, c) => c == null ? null : Array.isArray(c) ? new T.Color().setRGB(c[0], c[1], c[2], T.LinearSRGBColorSpace) : new T.Color(c);
const wearOf = w => { if (!w) return null; const b = typeof w === 'string' ? WEAR[w] : { ...WEAR[w.from || 'none'], ...w }; if (!b) throw new Error('usan-materials: 없는 마모 프리셋 ' + w); return b; };

export function create(THREE, o = {}) {
  const T = THREE, name = pickTier(o.tier), tier = { ...TIERS[name], ...o.set, manual: o.aniso === 'manual' }, shelf = new Shelf(T, tier, o), time = { value: 0 }, made = new Set();
  let clim = o.climate ? climateOf(o.climate) : null; const CU = packClimate(clim || climateOf('none')).map(v => ({ value: new T.Vector4(...v) }));

  /* 모든 재질의 뼈대. body 는 um(색·높이·거칠기·AO·금속·기울기)을 채우는 GLSL */
  function build(key, body, q) {
    const m = new T.MeshStandardMaterial({ metalness: 1, roughness: 1, side: q.side ?? T.FrontSide, envMapIntensity: q.env ?? 1, vertexColors: !!q.vertexColors, transparent: !!q.transparent, opacity: q.opacity ?? 1 });
    const U = { umA: shelf.a, umB: shelf.b, umN: shelf.noise, umUnit: { value: q.unit ?? 1 }, umBump: { value: q.bump ?? 1 }, umMacro: { value: q.macro ?? 1 }, umT: time, umDust: { value: col(T, q.dust ?? [.46, .35, .22]) }, umWx: { value: 1 }, umSkinC: { value: new T.Color(.20, .060, .032) }, ...q.uniforms };
    const h = q.hook || {}, w = wearOf(q.wear), edge = !!q.edge, arch = !!q.arch, we = react(q.weather, q.react || q.kinds[0], !!clim && !q.noClimate), dr = we && q.drips && q.drips.length && tier.taps === 3 ? Math.min(DRIPS, q.drips.length) : 0, spec = { space: q.space || 'world', scatter: q.scatter };
    const wear = w ? `{float up=vUmD.y,N=umN1.b,big=umN2.r;${q.space === 'object' ? 'up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;' : ''}
      ${w.dirt ? `{float cav=(1.-um.ao)*.9+(1.-um.h)*.35;um.c*=mix(vec3(1.),vec3(.44,.38,.32),clamp(cav*${num(w.dirt)}*(.6+big*.8),0.,.9));}` : ''}
      ${w.streak ? `{float s=smoothstep(.52,.80,texture2D(umN,vec2(dot(vUmG.xz,vec2(.83,.57))*.55,vUmG.y*.035)).b+(big-.5)*.5)*(1.-abs(up));um.c*=1.-${num(w.streak)}*s*vec3(.72,.78,.84);um.r=min(1.,um.r+.06*s);}` : ''}
      ${w.edge ? `{float e=${edge ? 'vUmE' : '0.'};e=smoothstep(.30,.85,e*(.55+um.h*.55)+(umN2.g-.5)*.55)*${num(w.edge)};um.c=mix(um.c,um.m>.5?um.c*1.5+.05:um.c*1.28+vec3(.035,.03,.022),e);um.r=mix(um.r,um.m>.5?um.r*.7:min(1.,um.r+.05),e);um.ao=mix(um.ao,1.,e*.6);}` : ''}
      ${w.base ? `{float b=smoothstep(${num(w.baseH)},0.,(vUmG.y-${num(q.ground ?? 0)})+(umN2.g-.5)*${num(w.baseH * 1.3)})*(1.-max(0.,up)*.6);um.c=mix(um.c,umDust*(.55+.5*um.h),b*${num(w.base)});um.m*=1.-b*${num(w.base)};um.r=mix(um.r,.95,b*${num(w.base)});}` : ''}
      ${w.dust ? `{float d=smoothstep(.35,.95,up+(um.h-.5)*-.5+(umN2.g-.5)*.5)*${num(w.dust)};um.c=mix(um.c,umDust*(.72+.45*um.h),d);um.m*=1.-d;um.r=mix(um.r,.96,d);um.g*=1.-.45*d;}` : ''}
      ${w.moss ? `{float d=smoothstep(.50,.78,big*.55+umN2.g*.45+(.5-um.h)*.25+max(0.,up)*.16)*${num(w.moss)};um.c=mix(um.c,vec3(.085,.105,.035)*(.6+um.h),d);um.r=mix(um.r,.98,d);}` : ''}
      }` : '';
    if (we) { ['umCa', 'umCb', 'umCc', 'umCd'].forEach((k, i) => { U[k] = CU[i]; }); if (dr) U.umDr = { value: Array.from({ length: dr }, (_, i) => new T.Vector4(...q.drips[i])) }; }
    const si = shelf.kinds.indexOf('sand'), sand = si < 0 ? null : (a, b, c) => `umTap(t,1.,${a},${b},${c},${num(si, 1)},${num(TABLE.sand.tile)},${num(TABLE.sand.range)},${num(TABLE.sand.turn)},${tier.taps === 3},false);`;
    const weather = we ? weatherGLSL(we, { tier, sand, drips: dr, terrain: q.terrain, object: q.space === 'object', localY: we.local }) : '';
    const wet = q.wet != null ? `{float k=${typeof q.wet === 'string' ? q.wet : `smoothstep(${num(q.wet + .35)},${num(q.wet - .05)},vUmG.y+(umN2.g-.5)*.5)`}*umWx;k=clamp(k,0.,1.);float pool=smoothstep(.30,.72,k-um.h*.95);um.c*=mix(1.,.46,k);um.r=mix(um.r,mix(.34,.07,pool),k);um.g*=1.-.80*pool*k;}` : '';
    m.color.copy(q.color); m.userData.um = { kinds: q.kinds, uniforms: U, tier: name };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = inject(s.vertexShader, 'common', `varying vec3 vUmP,vUmG,vUmD;uniform float umUnit;${edge ? 'attribute vec2 umEdge;varying float vUmE,vUmO;' : ''}${arch ? 'attribute vec4 umArch;varying vec4 vUmA;' : ''}${dr ? 'varying vec3 vUmL;' : ''}${q.blend ? 'attribute vec4 umBlend;varying vec4 vUmBl;' : ''}${h.vertexPars || ''}`);
      s.vertexShader = inject(s.vertexShader, 'begin_vertex', VERT(spec) + (edge ? 'vUmE=umEdge.x;vUmO=umEdge.y;' : '') + (arch ? 'vUmA=umArch;' : '') + (dr ? 'vUmL=position;' : '') + (q.blend ? 'vUmBl=umBlend;' : '') + (h.vertex || ''));
      let f = s.fragmentShader;
      f = inject(f, 'common', PARS({ ...tier, arch }) + (we ? WEATHER_PARS : '') + `uniform vec3 umDust,umSkinC;uniform float umT,umWx;vec3 umN1,umN2;${edge ? 'varying float vUmE,vUmO;' : ''}${arch ? 'varying vec4 vUmA;' : ''}${dr ? `varying vec3 vUmL;uniform vec4 umDr[${dr}];` : ''}${q.blend ? 'varying vec4 vUmBl;' : ''}${h.pars || ''}`);
      f = inject(f, 'map_fragment', `
{vec3 P=vUmP,Px=dFdx(P),Py=dFdy(P),Nn=normalize(vUmD)*(${q.side === T.DoubleSide ? '1.' : '1.'});
 {vec2 u=vUmG.xz+vUmG.y*vec2(.41,.73);vec3 v=texture2D(umN,mat2(.819,.574,-.574,.819)*u*.01370+.31).rgb;umN1=texture2D(umN,mat2(.956,-.292,.292,.956)*u*.047+(v.rg-.5)*1.5).rgb;umN1=clamp((umN1-.5)*.80+(v-.5)*.55+.5,0.,1.);}   /* 큰 얼룩도 줄지어 되풀이되지 않게, 더 큰 얼룩으로 자리를 비틀어 읽는다 */
 umN2=texture2D(umN,(vUmG.zx+vUmG.y*vec2(.67,-.52))*.33).rgb;
 um.c=vec3(0.);um.h=um.r=um.ao=um.m=0.;um.g=vec2(0.);
 ${body}
 {float a=(umN1.r-.5)*umMacro,b=(umN2.r-.5)*umMacro;um.c*=max(.2,1.+a*.62+b*.30)*mix(vec3(1.),vec3(1.06,1.,.90),clamp(umN1.g*2.-1.,-1.,1.)*umMacro*.9);um.r=clamp(um.r+a*.10,0.,1.);}
 ${edge ? 'um.ao*=vUmO;' : ''}${h.before || ''}${wear}${wet}${h.surface || ''}${weather}
 diffuseColor.rgb=max(um.c,0.);}`, 'replace');
      f = inject(f, 'roughnessmap_fragment', 'float roughnessFactor=clamp(um.r,.03,1.);', 'replace');
      f = inject(f, 'metalnessmap_fragment', 'float metalnessFactor=clamp(um.m,0.,1.);', 'replace');
      f = inject(f, 'normal_fragment_maps', NORMAL + (tier.glint ? `{vec3 a=dFdx(normal),b=dFdy(normal);roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(.18,.25*(dot(a,a)+dot(b,b)))));}` : '') + (h.normal || ''), 'replace');
      f = inject(f, 'aomap_fragment', `{float a=clamp(um.ao,0.,1.);reflectedLight.indirectDiffuse*=a;reflectedLight.directDiffuse*=mix(1.,a,.42);reflectedLight.directSpecular*=mix(1.,a,.5);
 float nv=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectSpecular*=saturate(pow(nv+a,exp2(-16.*roughnessFactor-1.))-1.+a);}`, 'replace');
      f = inject(f, 'opaque_fragment', `${q.fuzz ? `{float k=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*k*${num(q.fuzz)};}` : ''}
${q.scatterSkin ? `{
#if NUM_DIR_LIGHTS>0
 for(int i=0;i<NUM_DIR_LIGHTS;i++){float n=dot(normal,directionalLights[i].direction);outgoingLight+=diffuseColor.rgb*directionalLights[i].color*(clamp((n+.45)/1.45,0.,1.)-clamp(n,0.,1.))*umSkinC*um.ao*${num(q.scatterSkin)};}
#endif
}` : ''}${h.light || ''}`, 'before');
      s.fragmentShader = f;
    };
    const id = ['um', VERSION, JSON.stringify(tier), key, JSON.stringify([w, edge, spec, q.wet, q.ground, q.fuzz, q.scatterSkin, !!q.blend, h, q.arch, we, we && si, dr, !!q.terrain])].join('|'); m.customProgramCacheKey = () => id; made.add(m); m.addEventListener('dispose', () => made.delete(m)); return m;
  }

  /* 재질 한 겹을 um 에 더하는 GLSL. amt 는 섞는 양 */
  const taps = (kind, tile, amt = '1.', flip = false) => { const t = TABLE[kind], L = shelf.layer(kind); return `umSurf(um,${amt},P,Px,Py,umW(Nn,(umN2.g-.5)*.9),${num(L, 1)},${num(tile || t.tile)},${num(t.range)},${num(t.turn)},${!!t.hex},${kind === 'metal'},${!!flip});`; };
  const tone = (kind, q, diffuse = 'diffuse') => kind === 'metal' ? `{float rs=(1.-um.m)*${num(q.rust ?? 1)};vec3 st=mix(um.c,${vec(TABLE.metal.steel)}*(.86+.28*um.h),1.-um.m)/${vec(TABLE.metal.steel)}*${diffuse};um.c=mix(st,um.c,rs);um.r=mix(um.r*mix(1.,.55,1.-um.m),um.r,clamp(rs+um.m,0.,1.));um.m=1.-rs;}` : `um.c*=${diffuse}/${vec(TABLE[kind].mean)};`;
  const mean = (kind, c) => col(T, c) || col(T, kind === 'metal' ? TABLE.metal.steel : TABLE[kind].mean);
  const polish = q => `${q.rough != null ? `um.r=clamp(um.r*${num(q.rough)},0.,1.);` : ''}`;

  const api = {
    version: VERSION, tier: name, spec: tier, time, shelf, THREE,
    async load(kinds = KINDS) { await shelf.load(kinds); return api; },
    update(t) { time.value = t; },
    /* 장면의 기후. name = CLIMATES 이름이나 값, o = 바꿀 값 { water, wind: [x, z], sun: [x, z], ground, … }. 부를 때마다 모든 재질에 곧바로 적용된다 */
    climate(name = 'none', o) { clim = climateOf(name, o); packClimate(clim).forEach((v, i) => CU[i].value.set(...v)); return { ...clim }; },

    /* 재질 하나. q: color 색 · tile 크기(m) · space 'world'|'object' · unit 장면 1칸이 몇 m · bump 요철 배수 · rough 거칠기 배수 · macro 큰 얼룩(0~1.5)
       pattern 벽돌·마름돌·널(PATTERNS 이름이나 값) · coords 'wall'|'uv' · uvScale uv 1 이 몇 m · wear 마모(WEAR 이름이나 값) · edge 모형에 umEdge 가 있음 · wet 젖는 높이
       arch 아치 { ring 홍예 폭, n 홍예석 수, deep 안벽 돌의 깊이 }(모형에 archUV 로 만든 umArch 가 있어야 한다)
       weather 환경 풍화 true·false·{ damp, rain, moss, sand, salt, local, water, ground }(weather.js) · drips 창턱 [[x, y, 반폭, 길이]…] (모형 자리)
       rust 녹(0~1, 쇠) · fuzz 보풀(천) · turn 결을 세움 · hook 작품이 끼워 넣는 GLSL { vertexPars, vertex, pars, surface, normal, light } */
    material(kind, q = {}) {
      if (kind === 'water') return api.water(q); if (!TABLE[kind]) throw new Error('usan-materials: 없는 재질 ' + kind);
      const uv = q.coords === 'uv' ? { vertexPars: 'varying vec2 vUmU;' + (q.hook?.vertexPars || ''), vertex: 'vUmU=uv;' + (q.hook?.vertex || ''), pars: 'varying vec2 vUmU;' + (q.hook?.pars || '') } : {};
      return build([kind, q.tile, q.coords, String(q.uvScale), q.turn, q.rust, q.rough, JSON.stringify(q.pattern), shelf.kinds.join()].join(), api.layer(kind, q), { macro: kind === 'skin' ? .25 : kind === 'metal' ? .5 : 1, fuzz: kind === 'cloth' ? .55 : 0, scatterSkin: kind === 'skin' ? 1 : 0, ...q, hook: { ...q.hook, ...uv }, color: mean(kind, q.color), kinds: [kind] });
    },
    /* 재질 한 겹의 GLSL. 색은 diffuse 로 받는다(material 과 multi 가 함께 쓴다) */
    layer(kind, q, diffuse = 'diffuse') {
      const t = TABLE[kind], tile = q.tile || t.tile, L = shelf.layer(kind), pt = q.pattern && (typeof q.pattern === 'string' ? PATTERNS[q.pattern] : { ...PATTERNS[q.pattern.from || 'ashlar'], ...q.pattern }); if (q.pattern && !pt) throw new Error('usan-materials: 없는 쌓기 ' + q.pattern);
      let body;
      if (pt || q.coords === 'uv' || q.arch) {
        const us = [].concat(q.uvScale || 1), wall = q.coords === 'uv' ? `vec2 q=vUmU*${vec([us[0], -(us[1] ?? us[0])])},qx=dFdx(q),qy=dFdy(q);` : `vec3 an=abs(Nn);bool up=an.y>.72;vec2 tg=normalize(floor(vec2(Nn.z,-Nn.x)*64.+.5)+vec2(1e-3,0.));vec2 q=up?P.xz:vec2(dot(P.xz,tg),-P.y),qx=up?Px.xz:vec2(dot(Px.xz,tg),-Px.y),qy=up?Py.xz:vec2(dot(Py.xz,tg),-Py.y);`;
        const A = q.arch && { ring: .6, n: 15, deep: 1.1, ...q.arch }, arc = A ? `vec4 la=${vec([pt ? pt.h : 1, pt ? pt.w : 1, pt ? pt.gap : .01, pt ? pt.deep : 0])},lb=${vec(pt ? [pt.round, pt.jit, pt.vary, pt.shift] : [.02, 0, 0, 0])};vec2 cq,cx,cy,cell;vec3 sk;bool onA=umArc(vUmA,dFdx(vUmA.xyz),dFdy(vUmA.xyz),${vec([A.ring, A.n, A.deep])},cq,cx,cy,cell,sk);if(onA){q=cq;qx=cx;qy=cy;la=vec4(cell,${num(A.gap ?? (pt ? pt.gap : .012))},${num(A.cut ?? (pt ? pt.deep : .01))});lb=vec4(${num(A.round ?? (pt ? pt.round : .02))},0.,${num(pt ? pt.vary : .2)},0.);}` : '';
        body = wall + (q.turn && !A ? 'q=q.yx;qx=qx.yx;qy=qy.yx;' : '') + arc + (pt ? `vec2 jg=vec2(0.);vec3 id=${A ? 'onA&&vUmA.w<0.?vec3(umH1(floor(cq/cell.y)+3.7),umH1(floor(cq/cell.y)+91.3),0.):umLay(q,qx,qy,la,lb,jg)' : `umLay(q,qx,qy,${vec([pt.h, pt.w, pt.gap, pt.deep])},${vec([pt.round, pt.jit, pt.vary, pt.shift])},jg)`};
 ${A ? 'if(onA){q.y+=sk.x*.9;qx.y+=sk.y*.9;qy.y+=sk.z*.9;}' : ''}umTap(um,1.,q+id.xy*vec2(7.3,3.1),qx,qy,${num(L, 1)},${num(tile)},${num(t.range)},${num(t.turn)},false,${kind === 'metal'});
 ${tone(kind, q, diffuse)}um.c*=1.+(id.x-.5)*2.*${num(pt.vary)}*vec3(1.,.96,.90);um.r=clamp(um.r+(id.y-.5)*.10,0.,1.);um.g=um.g*(1.-id.z*.6)+jg;um.c=mix(um.c,${vec(pt.mortar)}*(.6+.5*um.h),id.z*.86);um.ao*=1.-.55*id.z;um.h*=1.-.6*id.z;um.m*=1.-id.z;`
          : `${A ? `if(onA){float j=${A.plain ? '0.' : 'umH1(floor(cq/cell.y)+3.7)'};q+=vec2(0.,sk.x*.9)+j*vec2(5.1,2.3);qx.y+=sk.y*.9;qy.y+=sk.z*.9;}` : ''}umTap(um,1.,q,qx,qy,${num(L, 1)},${num(tile)},${num(t.range)},${num(t.turn)},${!!t.hex},${kind === 'metal'});${tone(kind, q, diffuse)}`);
      } else body = taps(kind, tile, '1.', q.turn) + tone(kind, q, diffuse);
      return body + polish(q);
    },

    /* 모형 하나에 여러 재질이 섞여 있을 때. list = [{ kind, color, tile, pattern, rust, rough, turn }], pick 은 몇 번째를 쓸지 고르는 GLSL 정수 식(hook 으로 넘긴 속성을 읽는다) */
    multi(list, q = {}) {
      const s = `int pk=${q.pick || '0'};` + list.map((l, i) => `${i ? 'else ' : ''}if(pk==${i}){${api.layer(l.kind, l, vec(mean(l.kind, l.color).toArray()))}}`).join('') + 'um.c*=diffuse;';
      return build('multi' + JSON.stringify([list, q.pick, shelf.kinds]), s + polish(q), { macro: .7, ...q, color: col(T, q.color) || new T.Color(1, 1, 1), kinds: list.map(l => l.kind) });
    },

    /* 땅: 재질을 넷까지 높이로 물려 섞는다. 층마다 { kind, color, tile, slope:[시작, 끝](0 평지~1 절벽), height:[낮음, 높음](m), noise 얼룩으로 나타나는 정도(0~1), amount }
       첫 층이 바탕이다. blend: true 면 꼭짓점 속성 umBlend(층마다 0~1)를 곱한다. sharp 가 클수록 경계가 또렷하다 */
    terrain(layers, q = {}) {
      if (!layers.length || layers.length > 4) throw new Error('usan-materials: 땅은 재질 1~4겹'); const n = layers.length, sharp = q.sharp ?? .8;
      let s = `float sl=1.-clamp(Nn.y,0.,1.),W[${n}];float mx=umN1.r*.6+umN2.r*.4;`;
      layers.forEach((l, i) => { const nz = l.noise ?? 0, a = [`${num(l.amount ?? 1)}`]; if (l.slope) a.push(`smoothstep(${num(l.slope[0])},${num(l.slope[1])},sl+(umN2.g-.5)*.22)`); if (l.height) a.push(`smoothstep(${num(l.height[0])},${num(l.height[1])},vUmG.y+(umN2.r-.5)*${num(Math.abs(l.height[1] - l.height[0]))})`); if (nz) a.push(`smoothstep(${num(.5 + .22 * (1 - nz) - .24)},${num(.5 + .22 * (1 - nz) + .24)},${i % 2 ? 'mx' : 'umN1.g*.6+umN2.b*.4'})`); if (q.blend) a.push(`vUmBl[${i}]`); s += `W[${i}]=clamp(${a.join('*')},0.,1.);`; });
      for (let i = n - 2; i >= 0; i--) s += `W[${i}]*=${Array.from({ length: n - 1 - i }, (_, k) => `(1.-W[${i + 1 + k}])`).join('*')};`;
      s += 'Um S[' + n + '];float top=0.;'; layers.forEach((l, i) => { const c = l.color ? `*${vec(mean(l.kind, l.color).toArray())}/${vec(TABLE[l.kind].mean)}` : ''; s += `if(W[${i}]>.004){um.c=vec3(0.);um.h=um.r=um.ao=um.m=0.;um.g=vec2(0.);${taps(l.kind, l.tile)}um.c=um.c${c};S[${i}]=um;S[${i}].h=um.h*.9+W[${i}]*2.;top=max(top,S[${i}].h);}`; });
      s += `um.c=vec3(0.);um.h=um.r=um.ao=um.m=0.;um.g=vec2(0.);float V=0.;for(int i=0;i<${n};i++){if(W[i]<=.004)continue;float k=max(0.,S[i].h-top+${num(sharp)});V+=k;um.c+=S[i].c*k;um.h+=(S[i].h-W[i]*2.)/.9*k;um.r+=S[i].r*k;um.ao+=S[i].ao*k;um.m+=S[i].m*k;um.g+=S[i].g*k;}V=max(V,1e-4);um.c=um.c/V*diffuse;um.h/=V;um.r/=V;um.ao/=V;um.m/=V;um.g/=V;`;
      return build('terrain' + JSON.stringify([layers, sharp, q.rough, shelf.kinds]), s + polish(q), { ...q, terrain: true, color: col(T, q.color) || new T.Color(1, 1, 1), kinds: layers.map(l => l.kind) });
    },

    /* 물: 두 크기의 물결이 엇갈려 흐른다. deep·shallow 색, foam 거품(0~1), wind [x, z] 방향과 빠르기(m/초), choppy 물결 세기. update(초) 를 부르면 흐른다 */
    water(q = {}) {
      const t = TABLE.water, L = num(shelf.layer('water'), 1), d = col(T, q.deep ?? [.010, .030, .036]), s = col(T, q.shallow ?? [.045, .115, .110]), w = q.wind || [.5, .22], tl = q.tile || t.tile, fo = q.foam ?? .35;
      const tap = (k, sp, a, off) => `umTap(um,${a},P.xz+${vec([w[0] * sp, w[1] * sp])}*umT+${num(off)},Px.xz,Py.xz,${L},${num(tl * k)},${num(t.range)},${num(t.turn)},true,false);`;
      return build('water' + JSON.stringify([q.deep, q.shallow, w, tl, fo, q.choppy, shelf.kinds]), `${tap(1, -1, '.5', 0)}${tap(.31, 1.7, '.5', 3.7)}
 {float fm=smoothstep(.42,.85,um.h)*${num(fo)};um.g*=${num(q.choppy ?? 1)};um.c=mix(mix(${vec(d.toArray())},${vec(s.toArray())},clamp(umN2.r*.7+um.h*.5,0.,1.)),vec3(.74,.78,.77),fm)*diffuse;um.r=mix(.055,.7,fm);um.ao=1.;um.h=.5;um.m=0.;}`, { macro: .35, env: 1.15, ...q, wear: null, weather: false, color: new T.Color(1, 1, 1), kinds: ['water'] });
    },

    /* 창 안쪽의 방. 모형은 창 하나에 네모 한 장이고, 벽·바닥·천장·햇빛 자리는 셈으로 그린다(그림을 읽지 않는다). building.js 의 facade 가 쓴다
       wall·floor·ceil 색 · bars [가로, 세로] 창살 칸 · glass 0~1 유리 · lamp 0~1 안쪽 등불. 꼭짓점 속성 umRoom = (창 가운데에서 가로, 창 아래에서 세로, 창 반폭, 창 높이), umRoom2 = (방 반폭, 바닥, 천장, 깊이) */
    room(q = {}) { const m = roomGLSL(T, q, { noise: shelf.noise, time, inject, col }); m.userData.um = { kinds: [], tier: name }; made.add(m); m.addEventListener('dispose', () => made.delete(m)); return m; },

    /* 이미 있는 모형에 입힌다. map: { 모형이나 재질의 이름(정규식 글): 재질 또는 (mesh) => 재질 }. 돌려주는 함수를 부르면 원래대로 돌아간다 */
    apply(root, map) { const back = [], R = Object.entries(map).map(([k, v]) => [new RegExp(k), v]); root.traverse(x => { if (!x.isMesh) return; const old = x.material, hit = R.find(([r]) => r.test(x.name) || [].concat(old).some(m => m && r.test(m.name || ''))); if (!hit) return; x.material = typeof hit[1] === 'function' ? hit[1](x) : hit[1]; back.push([x, old]); }); return () => back.forEach(([x, m]) => { x.material = m; }); },

    /* three 의 보통 재질에 바로 꽂는 그림 5종(셰이더를 쓰지 않는 곳에) */
    async maps(kind) { const l = new T.TextureLoader(), g = async (k, srgb) => { const t = await l.loadAsync(shelf.url(kind, k)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = tier.aniso; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t; }, [map, normalMap, orm] = await Promise.all([g('c', true), g('n'), g('orm')]); return { map, normalMap, roughnessMap: orm, aoMap: orm, metalnessMap: orm, metalness: 1, roughness: 1 }; },
    stats() { return { tier: name, kinds: [...shelf.kinds], textureMB: +(shelf.bytes / 1048576).toFixed(1), materials: made.size }; },
    dispose() { [...made].forEach(m => m.dispose()); made.clear(); shelf.dispose(); },
  };
  return api;
}
