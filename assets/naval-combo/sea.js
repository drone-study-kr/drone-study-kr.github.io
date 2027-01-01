/* 거친 바다: physics-lite 의 Gerstner 파도(Waves.GLSL)를 literary-assets 의 하늘 · 조명 유니폼으로 그린다.
   포말 지도: Spray 의 물거품 자국(선수 · 옆구리 · 고물 · 포탄이 떨어진 자리)을 위에서 내려다본 그림 한 장에 모아, 물결 위에 레이스처럼 얹는다 */
import * as T from '../literary-assets/vendor/three-r188/three.js';
import { U, SKY } from '../literary-assets/lib/world.js';
const P = window.UsanPhysics;
export class Sea {
  constructor(scene, waves, spray, tier) {
    this.waves = waves; this.spray = spray; this.span = 300; const res = tier ? 768 : 1280, vec = () => Array.from({ length: 6 }, () => new T.Vector4());
    /* 포말 지도 */
    this.rt = new T.WebGLRenderTarget(res, res, { depthBuffer: false, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); const g = new T.BufferGeometry(); this.fa = new T.BufferAttribute(spray.foam, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.fa); g.setAttribute('aF', this.fa);
    this.fu = { uC: { value: new T.Vector2() }, uS: { value: 2 / this.span }, uR: { value: res / this.span } };
    const fm = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendEquation: T.AddEquation, uniforms: this.fu, vertexShader: 'attribute vec4 aF; uniform vec2 uC; uniform float uS,uR; varying float vA; void main(){ vA=aF.w; gl_Position=aF.w>.002?vec4((aF.xy-uC)*uS,0.,1.):vec4(9.,9.,9.,1.); gl_PointSize=clamp(aF.z*2.*uR,1.,160.); }', fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*vA*.62; gl_FragColor=vec4(a,a,a,1.); }' });
    this.fs = new T.Scene(); const pts = new T.Points(g, fm); pts.frustumCulled = false; this.fs.add(pts); this.fc = new T.Camera();
    /* 바다 그물: 가운데는 고르게, 멀수록 성기게 */
    const n = tier === 2 ? 110 : tier ? 150 : 236, G = new T.PlaneGeometry(1, 1, n, n), p = G.attributes.position; this.cell = 300 / n; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) * 2, w = a => Math.sign(a) * (Math.abs(a) * 150 + Math.pow(Math.abs(a), 7) * 3200); p.setXYZ(i, w(u), 0, -w(v)); }
    this.uni = { ...U, uWave: { value: vec() }, uWaveB: { value: vec() }, uShore: { value: new T.Vector4(0, 0, 0, -1) }, uOff: { value: new T.Vector2() }, uWake: { value: this.rt.texture }, uWC: this.fu.uC, uWS: { value: 1 / this.span }, uLevel: { value: .7 }, uWindD: { value: new T.Vector2(0, 1) }, uHu: { value: [0, 1, 2].map(() => new T.Vector4()) }, uHs: { value: [0, 1, 2].map(() => new T.Vector2()) }, uHb: { value: [0, 1, 2].map(() => new T.Vector2()) }, uBang: { value: new T.Vector4(0, 0, 0, 0) } };
    const m = new T.ShaderMaterial({ uniforms: this.uni, vertexShader: P.Waves.GLSL + `
      uniform vec2 uOff; uniform vec4 uHu[3]; uniform vec2 uHs[3],uHb[3]; varying vec3 vP,vN; varying float vB; varying vec2 vQ; varying float vF; void main(){ vec2 p0=position.xz+uOff; vec3 n; float f; vec3 q=usanWave(p0,n,f); float k=exp(-max(length(position.xz)-230.,0.)*.0045); q=mix(vec3(p0.x,0.,p0.y),q,k); vB=0.;
        /* 이물이 밀어 올리는 물과 고물 뒤의 골 */
        for(int i=0;i<3;i++){ vec2 d=q.xz-uHu[i].xy; float a=dot(d,uHu[i].zw)/uHs[i].x, l=abs(d.x*uHu[i].w-d.y*uHu[i].z), b=uHs[i].y; if(abs(a)>1.9||l>b*5.) continue; float w=b*(a>.0?1.-pow(min(a,1.),3.)*.85:1.)+max(0.,.9-a)*b*.55; float c=(l-w)/(b*.55); float up=exp(-c*c)*smoothstep(1.12,.86,a)*smoothstep(-.9,.75,a)*uHb[i].x; float tr=exp(-pow((a+1.12)/.16,2.)-pow(l/(b*.8),2.))*uHb[i].y; q.y+=up-tr; vB+=up; }
        vP=q; vN=mix(vec3(0.,1.,0.),n,k); vF=f*k; vQ=p0; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: SKY + `uniform sampler2D uNoise,uWake; uniform float uT,uFog,uLevel,uWS; uniform vec3 uWater,uSss,uAmb; uniform vec2 uWC,uWindD; uniform vec4 uHu[3],uBang; uniform vec2 uHs[3]; varying vec3 vP,vN; varying vec2 vQ; varying float vF,vB;
      vec2 gr(vec2 p,float e){ float a=texture2D(uNoise,p).b, b=texture2D(uNoise,p+vec2(e,0.)).b, c=texture2D(uNoise,p+vec2(0.,e)).b; return vec2(b-a,c-a); }
      float lace(vec2 q,float dens){ float a=texture2D(uNoise,q*.038+uT*.0016).b, b=texture2D(uNoise,q*.083+.37-uT*.002).b, c=texture2D(uNoise,q*.23).b, d=texture2D(uNoise,q*.57+a*.1).a; float r=1.-abs(a+b-1.)*2.5; float p=max(r,0.)*.46+c*.30+d*.24; return smoothstep(1.02-dens,1.36-dens,p); }
      void main(){
        float sh=0.; for(int i=0;i<3;i++){ vec2 q=vP.xz-uHu[i].xy; vec2 e=vec2(abs(dot(q,uHu[i].zw)),abs(q.x*uHu[i].w-q.y*uHu[i].z))/uHs[i]; float w=1.-pow(min(e.x,1.),3.4); if(e.x<.94&&e.y<w*.74) discard; float d=max(e.x-1.,0.)*uHs[i].x+max(e.y-w,0.)*uHs[i].y; sh=max(sh,exp(-d*.5)*.6); }
        vec3 vd=cameraPosition-vP; float D=length(vd); vd/=D; float far=exp(-D*.0042), chop=.6+uLevel*.75;
        vec2 wq=vQ-uWindD*uT*.35; vec2 r=gr(wq*.029+uT*vec2(.008,.005),.004)*1.4+gr(vQ*.087-uWindD*uT*.014,.004)*1.2+gr(vQ*.23-uWindD*uT*.03,.004)*.85*far;
        vec3 n0=normalize(vN); vec3 N=normalize(vec3(n0.x/n0.y*mix(.55,1.,far)-r.x*chop*mix(.4,1.,far),1.,n0.z/n0.y*mix(.55,1.,far)-r.y*chop*mix(.4,1.,far)));
        float ndv=max(dot(N,vd),.02), F=.02+.98*pow(1.-ndv,5.); F*=mix(.62,.92,far); vec3 R=reflect(-vd,N); R.y=abs(R.y)*.96+.02; vec3 refl=skyBase(normalize(R));
        float h=vP.y/max(.5,uLevel*2.2); vec2 wu=(vP.xz-uWC)*uWS+.5; float edge=smoothstep(0.,.04,min(min(wu.x,1.-wu.x),min(wu.y,1.-wu.y))); wu.y=wu.y; float wk=texture2D(uWake,wu).r*edge;
        float back=pow(max(dot(-vd,uSun)*.5+.5,0.),3.); vec3 body=uWater*(1.1+.5*h)+uSss*(smoothstep(-.5,1.3,h)*.75+back*1.1*smoothstep(-.1,1.,h)+smoothstep(.15,.9,vF)*.9); body+=(uSss*1.7+uAmb*vec3(.02,.06,.06))*smoothstep(.05,.7,wk)*.62;
        vec3 c=mix(body,refl,F*(1.-wk*.55)); vec3 hv=normalize(vd+uSun); float nh=max(dot(N,hv),0.); c+=uSunC*(pow(nh,420.)*5.+pow(nh,60.)*.22)*(1.-wk*.7);
        /* 흰 물결: 물마루가 접힌 곳, 바람을 따라 늘어진 거품 줄 */
        float cn=texture2D(uNoise,vQ*.02+.1).r, cap=smoothstep(.16,.62,vF*(.9+uLevel*.6)+h*.24+(cn-.5)*.62)*smoothstep(.18,.5,uLevel); vec2 wa=vec2(dot(vQ,uWindD),dot(vQ,vec2(-uWindD.y,uWindD.x))); float streak=texture2D(uNoise,vec2(wa.y*.055,wa.x*.0065)+uT*.0007).r; streak=smoothstep(.55,.74,streak)*smoothstep(.45,1.,uLevel)*.5;
        float fine=texture2D(uNoise,vQ*.41+uT*.004).a; float foam=lace(vQ,cap*.9)*min(1.,cap*2.2)*(.45+.75*fine); foam=max(foam,lace(vQ+3.,streak)*.55*far); float w1=lace(vP.xz*1.25,clamp(wk*1.25,0.,1.05))*min(1.,wk*3.2); foam=max(foam,max(w1,smoothstep(.62,1.,wk)*.9)); foam=max(foam,smoothstep(.25,1.1,vB+(fine-.5)*.5)*.9);
        c*=1.-sh*(1.-F*.4); float fn=texture2D(uNoise,vQ*.17-uT*.006).a, fl=.55+.45*max(dot(N,uSun),0.)+.25*back; vec3 fc=(uAmb*.60+uSunC*.50*fl)*(.66+.42*fn); c=mix(c,fc,clamp(foam,0.,1.)*mix(.55,.93,far));
        float bd=length(vP-uBang.xyz); c+=vec3(1.,.55,.2)*uBang.w*(.15+foam)*12./(12.+bd*bd);
        float fg=1.-exp(-D*D*uFog*uFog); vec3 hz=skyBase(normalize(vec3(-vd.x,.012,-vd.z))); c=mix(c,hz,clamp(max(fg,smoothstep(1500.,2600.,D)),0.,1.)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new T.Mesh(G, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh);
  }
  update(R, cx, cz, vessels, wind) {
    const w = this.waves, u = this.uni, c = this.cell; for (let i = 0; i < 6; i++) { u.uWave.value[i].fromArray(w.uA, i * 4); u.uWaveB.value[i].fromArray(w.uB, i * 4); } u.uLevel.value = w.level; u.uWindD.value.set(wind.x, wind.z); u.uOff.value.set(Math.round(cx / c) * c, Math.round(cz / c) * c);
    vessels.forEach((v, i) => { const s = v.phys; u.uHu.value[i].set(s.x, s.z, Math.sin(s.heading), Math.cos(s.heading)); u.uHs.value[i].set(v.L * .5, s.spec.B * (v.id === 'trireme' ? .36 : .46)); const sp = Math.min(1.5, s.speed * s.speed * .034) * s.spec.bow, sl = Math.min(3, s.bow.slam); u.uHb.value[i].x += (sp + sl * .32 - u.uHb.value[i].x) * .12; u.uHb.value[i].y = sp * .45; });
    const t = this.span / this.rt.width; this.fu.uC.value.set(Math.round(cx / t) * t, Math.round(cz / t) * t); this.fa.needsUpdate = true; const o = R.getRenderTarget(), ac = R.autoClear; R.getClearColor(this.cc ||= new T.Color()); const ca = R.getClearAlpha(); R.setRenderTarget(this.rt); R.setClearColor(0, 1); R.autoClear = true; R.render(this.fs, this.fc); R.autoClear = ac; R.setRenderTarget(o); R.setClearColor(this.cc, ca);
  }
}
