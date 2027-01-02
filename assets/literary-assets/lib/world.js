/* 하늘 · 바다 · 심해 · 조명 프리셋. 모든 재질과 입자가 여기의 공용 유니폼(U)을 함께 쓴다 */
import * as T from '../vendor/three-r188/three.js';
import { V, mix, clamp } from './geo.js';
import { fields } from './textures.js';

const v3 = (...a) => ({ value: new T.Vector3(...a) }), C = (r, g, b) => new T.Vector3(r, g, b);
export const U = { uT: { value: 0 }, uSun: v3(0, 1, 0), uSunC: v3(1, 1, 1), uZen: v3(), uHor: v3(), uGlow: v3(), uWater: v3(), uSss: v3(), uAmb: v3(1, 1, 1), uNight: { value: 0 }, uCloud: { value: .5 }, uFog: { value: .0001 }, uWet: { value: 1 }, uNoise: { value: null }, uPx: { value: 800 }, uDeep: { value: 0 }, uLamp: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)) }, uLampC: { value: [0, 1, 2, 3].map(() => new T.Vector3(1, .6, .25)) }, uHull: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 1, 0)) }, uHullS: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 0)) }, uAmp: { value: 1 }, uOp: { value: 1 } };

/* ───── 프리셋 ───── el: 해(달)의 높이(도) */
export const PRESETS = {
  golden: { el: 10, zen: C(.050, .145, .34), hor: C(.84, .42, .19), glow: C(1.15, .46, .13), sun: C(1, .66, .36), I: 5.0, hemi: [0x9fb4d6, 0x5a4634, .55], env: .62, water: C(.006, .030, .044), sss: C(.03, .13, .12), amb: C(1.0, .80, .62), cloud: .56, fog: .0024, night: 0, exp: .86, win: .9 },
  night: { el: 27, zen: C(.006, .013, .036), hor: C(.040, .078, .14), glow: C(.10, .15, .24), sun: C(.60, .76, 1), I: 1.9, hemi: [0x3f5d94, 0x10141c, .55], env: .85, water: C(.002, .010, .020), sss: C(.006, .035, .045), amb: C(.13, .18, .27), cloud: .44, fog: .0028, night: 1, exp: 1.25, win: 1.35 },
  mist: { el: 14, zen: C(.10, .15, .20), hor: C(.33, .385, .40), glow: C(.62, .40, .18), sun: C(1, .84, .64), I: 1.9, hemi: [0xb4c6cf, 0x3c4444, .95], env: .7, water: C(.018, .050, .055), sss: C(.05, .13, .12), amb: C(.40, .46, .48), cloud: .70, fog: .0118, night: .35, exp: .95, win: 1.4 },
  deep: { el: 68, zen: C(.030, .20, .25), hor: C(.006, .060, .088), glow: C(.03, .14, .15), sun: C(.42, .86, .92), I: 2.6, hemi: [0x4fa0ae, 0x0c2630, 1.5], env: .8, water: C(0, 0, 0), sss: C(0, 0, 0), amb: C(.10, .30, .35), cloud: 0, fog: .0125, night: .8, exp: 1.25, win: 2.4, deep: 1 },
};

export const SKY = /* glsl */`
uniform vec3 uSun,uSunC,uZen,uHor,uGlow; uniform float uNight,uDeep;
vec3 skyBase(vec3 d){ float h=max(d.y,0.); vec3 hr=mix(uHor*vec3(.66,.92,1.55),uHor,smoothstep(-.75,.75,dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5)))); if(uDeep>.5) hr=uHor; vec3 c=mix(hr,uZen,pow(smoothstep(0.,.75,h),.55)); float s=max(dot(d,uSun),0.);
  if(uDeep>.5){ c=mix(uHor*.12,uHor,smoothstep(-.7,.05,d.y)); c=mix(c,uZen*1.5,pow(max(d.y,0.),1.3)); return c+uGlow*pow(s,5.)*1.2; }
  float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5)),0.);
  c+=uGlow*(pow(s,5.)*.34+pow(s,42.)*.7)+uGlow*.30*pow(az,3.)*exp(-h*7.)*(1.-uNight*.6); return c; }
`;
const NOISE_V = `uniform sampler2D uNoise;`;

/* 재질 확장: 젖은 흘수선, 돛 역광, 갯바위 포말, 변형 */
export function enhance(m, f = {}) {
  const key = JSON.stringify(f); m.customProgramCacheKey = () => 'usn' + key;
  m.onBeforeCompile = sh => {
    for (const k of ['uT', 'uSun', 'uSunC', 'uWet', 'uNoise', 'uDeep', 'uNight']) sh.uniforms[k] = U[k];
    if (f.uni) for (const k in f.uni) sh.uniforms[k] = f.uni[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vOP; uniform float uT;\n' + (f.decl || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (f.normal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;\n' + (f.pos || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp=instanceMatrix*wp;\n#endif\n vWP=(modelMatrix*wp).xyz; }`);
    let fr = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vOP; uniform float uT,uWet,uDeep,uNight; uniform vec3 uSun,uSunC;\n' + NOISE_V);
    if (f.wet) fr = fr.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if(uDeep<.5){ float wn=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.09).g; float wl=1.-smoothstep(uWet*.25,uWet*1.5,vWP.y+(wn-.5)*uWet*1.4);
      diffuseColor.rgb*=mix(1.,.42,wl); roughnessFactor=mix(max(roughnessFactor,.3),.24,wl*.9);
      ${f.surf ? `float sf=texture2D(uNoise,vWP.xz*.05+vec2(uT*.02,0.)).b; float sw=sin(uT*.7+sf*9.)*.35; float fo=smoothstep(.55,.0,abs(vWP.y-.25-sw)*.55)*smoothstep(.38,.62,sf+.12); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.88,.9),fo*.85); roughnessFactor=mix(roughnessFactor,.7,fo);` : ''} }`);
    if (f.torn) fr = fr.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q=vOP.zy*.043+vOP.x*.031; float h=texture2D(uNoise,q).r*.62+texture2D(uNoise,q*4.3).b*.28+texture2D(uNoise,q*9.).a*.10; if(h>.715) discard; diffuseColor.rgb*=1.-.62*smoothstep(.655,.712,h); }`);
    if (f.sail) fr = fr.replace('#include <opaque_fragment>', `{ vec3 Nw=inverseTransformDirection(normal,viewMatrix); float bl=max(dot(-Nw,uSun),0.); outgoingLight+=diffuseColor.rgb*uSunC*bl*${f.sail.toFixed(2)}; }\n#include <opaque_fragment>`);
    if (f.caustic) fr = fr.replace('#include <opaque_fragment>', `if(uDeep>.5){ vec2 q=vWP.xz*.055; float a=texture2D(uNoise,q+uT*.012).b,b=texture2D(uNoise,q*1.13-uT*.014+.3).b; float ca=pow(1.-abs(a-b)*2.,14.); vec3 Nw=inverseTransformDirection(normal,viewMatrix); outgoingLight+=diffuseColor.rgb*vec3(.25,.75,.8)*ca*max(Nw.y,0.)*1.1; }\n#include <opaque_fragment>`);
    if (f.frag) fr = f.frag(fr);
    sh.fragmentShader = fr;
  };
  return m;
}

/* 파도: [방향x, 방향z, 파장, 높이, 속도] GPU 와 CPU 가 같은 값을 쓴다 */
const WV = [[.92, .39, 46, .62, 1], [.60, -.80, 27, .34, 1.05], [-.25, .97, 17, .20, 1.1], [.99, -.12, 9.5, .11, 1.2], [.35, .94, 5.6, .06, 1.25]].map(w => { const k = Math.PI * 2 / w[2]; return [w[0], w[1], k, w[3], Math.sqrt(9.81 * k) * w[4] * .8]; });
export function wave(x, z, t) { let h = 0, nx = 0, nz = 0; const A = U.uAmp.value; for (const w of WV) { const p = (w[0] * x + w[1] * z) * w[2] - w[4] * t, s = Math.sin(p), c = Math.cos(p); h += s * w[3] * A; nx -= w[0] * w[2] * w[3] * c * A; nz -= w[1] * w[2] * w[3] * c * A; } return [h, nx, nz]; }
const WGL = WV.map(w => `w(${w.map(v => v.toFixed(5)).join(',')});`).join('');

export class World {
  constructor(renderer, scene, o) {
    this.r = renderer; this.s = scene; this.tier = o.tier; const big = o.tier === 0;
    const Fd = fields(o.tex), S = Fd.S, N = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { N[i * 4] = Fd.low[i] * 255; N[i * 4 + 1] = Fd.low2[i] * 255; N[i * 4 + 2] = Fd.mid[i] * 255; N[i * 4 + 3] = Fd.fine[i] * 255; }
    const nt = new T.DataTexture(N, S, S); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.magFilter = T.LinearFilter; nt.minFilter = T.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 4; nt.needsUpdate = true; U.uNoise.value = nt;
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024); sh.bias = -.0006; sh.normalBias = .06; sh.autoUpdate = false; sh.needsUpdate = true;
    this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new T.FogExp2(0x888888, .002);
    /* 하늘 */
    const sm = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: SKY + NOISE_V + `uniform float uT,uCloud; varying vec3 vD;
      float den(vec2 p){ vec4 a=texture2D(uNoise,p+uT*.0006), b=texture2D(uNoise,p*2.7+.31-uT*.0004); return a.r*.60+b.b*.27+texture2D(uNoise,p*5.3).a*.13; }
      float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
        if(uDeep<.5){
          float s=max(dot(d,uSun),0.);
          if(uNight>.1){ vec3 q=d*90.; vec3 a=abs(d); vec2 g=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x:d.xy/a.z; g*=70.; vec2 i=floor(g); float r=h2(i); vec2 o=vec2(h2(i+3.1),h2(i+7.7))*.7+.15; float st=smoothstep(.09,.0,length(fract(g)-o))*step(.80,r); c+=vec3(.8,.9,1.)*st*(r-.78)*6.*(.7+.3*sin(uT*2.+r*90.))*smoothstep(.0,.25,d.y)*step(.9,uNight);
            float mw=texture2D(uNoise,g*.006).r*texture2D(uNoise,g*.013+.2).g; c+=vec3(.05,.06,.10)*mw*smoothstep(.45,.0,abs(d.x*.5+d.y*.6-d.z*.5))*smoothstep(.0,.3,d.y)*step(.9,uNight); }
          float disc=uNight>.9?smoothstep(.99925,.99945,s):smoothstep(.9996,.99985,s); vec3 dc=uNight>.9?vec3(.92,.95,1.)*(1.1+.9*texture2D(uNoise,d.xy*9.).r-.45):uSunC*9.;
          c=mix(c,dc,disc*(uNight>.1&&uNight<.9?.25:1.));
          if(d.y>.004){ vec2 p=d.xz/(d.y+.16)*.11; float n=den(p), cv=smoothstep(1.-uCloud-.04,1.-uCloud+.26,n); float n2=den(p+uSun.xz*.022); float lit=clamp(.5+(n-n2)*3.6,0.,1.);
            vec3 dark=mix(uZen*1.0+uHor*.14,uHor*.45,.35), br=mix(uHor,uSunC*1.25,.6)+uGlow*pow(s,4.)*.9; if(uNight>.9){ dark=uZen*.8; br=uHor*1.3+vec3(.10,.13,.2)*pow(s,6.); }
            c=mix(c,mix(dark,br,lit*(.35+.65*(1.-cv*.55))),cv*.86*smoothstep(.0,.13,d.y)); } }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), sm); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    this.envScene = new T.Scene(); const em = sm.clone(); em.uniforms = U; em.fragmentShader = sm.fragmentShader.replace('c=mix(c,dc,disc', 'c=mix(c,min(dc,vec3(2.)),disc'); this.envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), em)); this.pm = new T.PMREMGenerator(renderer);
    /* 바다: 중심에서 멀수록 성긴 원형 격자 */
    const nr = big ? 120 : 76, na = big ? 168 : 104, P = [], I = []; for (let j = 0; j <= nr; j++) { const r = j ? 1.2 * Math.pow(2600 / 1.2, (j - 1) / (nr - 1)) + (j - 1) * .35 : 0; for (let i = 0; i < na; i++) { const a = i / na * 6.28318 + (j % 2) * 3.14159 / na; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na, c = a + na, d = b + na; if (j) I.push(a, b, d); I.push(a, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); this.oceanTris = I.length / 3;
    const om = new T.ShaderMaterial({ uniforms: U, transparent: true, side: T.DoubleSide, vertexShader: `uniform float uT,uAmp; varying vec3 vP; varying vec2 vQ; varying float vH; float H; vec2 X; void w(float a,float b,float k,float h,float s){ H+=sin((a*X.x+b*X.y)*k-s*uT)*h*uAmp; }
      void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; X=p.xz; H=0.; ${WGL} float f=exp(-max(length(position.xz)-140.,0.)*.006); p.y+=H*f; vH=H*f; vP=p; vQ=X; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: SKY + NOISE_V + `uniform float uT,uAmp,uFog,uOp; uniform vec3 uWater,uSss,uAmb; uniform vec4 uLamp[4],uHull[4],uHullS[4]; uniform vec3 uLampC[4]; varying vec3 vP; varying vec2 vQ; varying float vH; vec2 G; vec2 X; void w(float a,float b,float k,float h,float s){ float c=cos((a*X.x+b*X.y)*k-s*uT)*h*k*uAmp; G+=vec2(a,b)*c; }
      vec2 gr(vec2 p,float e){ float a=texture2D(uNoise,p).b, b=texture2D(uNoise,p+vec2(e,0.)).b, c=texture2D(uNoise,p+vec2(0.,e)).b; return vec2(b-a,c-a); }
      float lace(float dens){ vec2 q=vQ+vec2(uT*.12,uT*.07); float a=texture2D(uNoise,q*.034).b, b=texture2D(uNoise,q*.071+.37).b, c=texture2D(uNoise,vQ*.19-uT*.008).b; float r=1.-abs(a+b-1.)*2.6; float p=max(r,0.)*.62+c*.38; return smoothstep(1.0-dens,1.34-dens,p)*min(1.,dens*3.); }
      void main(){ X=vQ; G=vec2(0.); ${WGL} vec3 vd=cameraPosition-vP; float D=length(vd); vd/=D; float far=exp(-D*.0045);
        G*=mix(.35,1.,far); vec2 r=gr(vQ*.031+uT*vec2(.011,.006),.004)*1.5+gr(vQ*.083-uT*vec2(.013,.017),.004)*1.15+gr(vQ*.21+uT*vec2(.03,-.02),.004)*.7*far; G+=r*mix(.35,1.,far)*1.25;
        vec3 N=normalize(vec3(-G.x,1.,-G.y)); float ndv=max(dot(N,vd),.02); float F=.02+.98*pow(1.-ndv,5.); F*=mix(.72,1.,far);
        vec3 R=reflect(-vd,N); R.y=abs(R.y)*.96+.02; vec3 refl=skyBase(normalize(R));
        float fn=texture2D(uNoise,vQ*.045+uT*.006).b, fn2=texture2D(uNoise,vQ*.17-uT*.01).a, fn3=texture2D(uNoise,vQ*.012).r;
        vec3 body=uWater+uSss*(smoothstep(-.6,1.5,vH/max(uAmp,.2))*.55+pow(max(dot(-vd,uSun),0.),3.)*.9*smoothstep(-.2,1.,vH/max(uAmp,.2)));
        vec3 c=mix(body,refl,F); vec3 hv=normalize(vd+uSun); float nh=max(dot(N,hv),0.); c+=uSunC*(pow(nh,520.)*mix(9.,3.2,uNight)+pow(nh,70.)*mix(.30,.20,uNight));
        for(int i=0;i<4;i++){ vec4 L=uLamp[i]; if(L.w>0.){ vec3 l=L.xyz-vP; float dl=length(l); l/=dl; float h=max(dot(N,normalize(vd+l)),0.); c+=uLampC[i]*L.w*(pow(h,140.)*2.6+pow(h,14.)*.10)*(40./(40.+dl)); } }
        float foam=lace(smoothstep(.55,1.5,vH/max(uAmp,.25)+fn*.5)*.62)*.8*far; float sh=0.;
        for(int i=0;i<4;i++){ vec4 h=uHull[i], s=uHullS[i]; if(s.x<=0.) continue; vec2 q=vQ-h.xy; q=vec2(q.x*h.z+q.y*h.w,-q.x*h.w+q.y*h.z); vec2 e=q/s.xy; float k=length(e), d=(k-1.)*min(s.x,s.y)*mix(1.,.5,smoothstep(.5,1.,abs(e.x)));
          foam=max(foam,lace(clamp(1.12-d/(1.3+s.z*2.4),0.,1.)*step(-.9,d))*.95); sh=max(sh,exp(-max(d,0.)*.32)*.55);
          if(s.z>0.&&q.x<s.x*.96){ float b=s.x*.96-q.x, wd=s.y*.85+b*.17, fade=exp(-b/(s.x*(1.+s.z*2.6))); float edge=smoothstep(wd*.28+.5,.0,abs(abs(q.y)-wd)), in_=smoothstep(wd,wd*.2,abs(q.y))*step(s.x*.8,-q.x)*.9; foam=max(foam,lace((edge*.80+in_*.55)*fade*min(1.,s.z*1.7))*.95); } }
        c*=1.-sh*(1.-F*.5); vec3 fc=(uAmb*.62+uSunC*.42*mix(1.,.5,uNight))*(.75+.35*fn2); c=mix(c,fc,clamp(foam,0.,1.)*.88);
        float fg=1.-exp(-D*D*uFog*uFog*1.); vec3 hz=skyBase(normalize(vec3(-vd.x,.012,-vd.z))); c=mix(c,hz,clamp(max(fg,smoothstep(1500.,2500.,D)),0.,1.));
        gl_FragColor=vec4(c,clamp(mix(uOp,1.,F*1.6+foam+fg),0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.ocean = new T.Mesh(g, om); this.ocean.frustumCulled = false; this.ocean.renderOrder = 5; scene.add(this.ocean);
  }
  /* name: 프리셋, o: {az 해 방위(도), R 그림자 반경, amp 파고, wet 젖은 높이, op 물 불투명도} */
  apply(name, o = {}) {
    const p = PRESETS[name], a = (o.az ?? 40) * Math.PI / 180, e = (o.el?.[name] ?? p.el) * Math.PI / 180; this.name = name; this.p = p; U.uSun.value.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
    U.uSunC.value.copy(p.sun); U.uZen.value.copy(p.zen); U.uHor.value.copy(p.hor); U.uGlow.value.copy(p.glow); U.uWater.value.copy(p.water); U.uSss.value.copy(p.sss); U.uAmb.value.copy(p.amb); U.uNight.value = p.night; U.uCloud.value = p.cloud; U.uFog.value = p.fog * (o.fog ?? 1) * 1.1; U.uDeep.value = p.deep || 0; U.uAmp.value = o.amp ?? .6; U.uWet.value = o.wet ?? 1; U.uOp.value = o.op ?? 1;
    this.sun.color.setRGB(p.sun.x, p.sun.y, p.sun.z); this.sun.intensity = p.I; this.hemi.color.set(p.hemi[0]); this.hemi.groundColor.set(p.hemi[1]); this.hemi.intensity = p.hemi[2];
    const f = this.s.fog; f.density = p.fog * (o.fog ?? 1); const d = V(0, 0, 0); f.color.setRGB(p.hor.x * .92 + d.x, p.hor.y * .92, p.hor.z * .92); if (p.deep) f.color.setRGB(p.hor.x * .8, p.hor.y * .8, p.hor.z * .8);
    this.ocean.visible = !p.deep; this.r.toneMappingExposure = p.exp;
    this.rt?.dispose(); this.rt = this.pm.fromScene(this.envScene, .02); this.s.environment = this.rt.texture; this.s.environmentIntensity = p.env;
    this.focus(this._c || V(0, 0, 0), o.R || 60);
  }
  focus(c, R) { this._c = c; this._R = R; const s = this.sun, q = s.shadow.camera; s.target.position.copy(c); s.position.copy(c).addScaledVector(U.uSun.value, R * 3); q.left = q.bottom = -R; q.right = q.top = R; q.near = R * .5; q.far = R * 6; s.shadow.normalBias = R * .0016; q.updateProjectionMatrix(); s.target.updateMatrixWorld(); s.shadow.needsUpdate = true; }
  lamp(i, p, I, c) { U.uLamp.value[i].set(p.x, p.y, p.z, I); if (c) U.uLampC.value[i].set(c[0], c[1], c[2]); }
  hull(i, x, z, yaw, hl, hb, wake = 0) { U.uHull.value[i].set(x, z, Math.cos(yaw), -Math.sin(yaw)); U.uHullS.value[i].set(hl, hb, wake, 0); }
  clear() { for (let i = 0; i < 4; i++) { U.uLamp.value[i].w = 0; U.uHullS.value[i].set(0, 0, 0, 0); } }
  update(t, cam, h) { U.uT.value = t; U.uPx.value = h * cam.projectionMatrix.elements[5] * .5; }
}
/* 물체를 파도에 띄운다. L: 길이, k: 기울기 정도 */
export function float(o, t, L, y = 0, k = .55) { const p = o.userData.home || (o.userData.home = o.position.clone()), a = wave(p.x, p.z, t), f = wave(p.x + L * .3, p.z, t), b = wave(p.x - L * .3, p.z, t); const h = (a[0] + f[0] + b[0]) / 3, c = Math.cos(o.userData.yaw || 0), s = Math.sin(o.userData.yaw || 0); o.position.y = p.y + y + h * .6; const gx = -(a[1] + f[1] + b[1]) / 3, gz = -(a[2] + f[2] + b[2]) / 3; const along = gx * c - gz * s, side = gx * s + gz * c; o.rotation.set(-side * k * Math.min(1, 9 / L + .25), o.userData.yaw || 0, along * k * Math.min(1, 14 / L), 'YXZ'); return h; }
