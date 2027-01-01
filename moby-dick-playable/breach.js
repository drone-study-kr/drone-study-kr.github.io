/* 대표 장면: 백경이 바다 한가운데서 수면 위로 솟구쳐 옆으로 떨어진다
   · 움직임은 시각 하나로 정해지는 식이다(pose). 솟구침과 낙하는 실제 포물선을 0.62배속으로 늦춘 것이고, 물방울에도 같은 배속의 중력을 쓴다
   · 물보라는 네 겹: 물 덩어리의 벽(Crown), 물방울과 물안개(Spray), 수면 포말(Foam), 몸에서 흘러내리는 물(stream)
   · 에셋 파일(assets/literary-assets)은 고치지 않는다. 모형의 자리만 여기서 정한다 */
import * as T from '../assets/literary-assets/vendor/three-r188/three.js';
import { U, wave } from '../assets/literary-assets/lib/world.js';
import { rng, sm, clamp, mix } from '../assets/literary-assets/lib/geo.js';

const SLOW = .62, G = 9.81 * SLOW * SLOW;                        /* 늦춘 시간에서의 중력 */
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const LIT = 'uniform vec3 uAmb,uSunC,uZen; uniform float uNight;';
/* 사건의 시각(초). 수면을 뚫는 때가 0 */
export const TIME = { start: -3.4, burst: 0, peak: 3.0, slam: 5.05, end: 15 };
const Y0 = -10.2, V0 = G * TIME.peak, YP = Y0 + V0 * TIME.peak / 2;

/* ───── 물방울·물안개: 쏘는 순간의 자리와 속도만 넣으면 나머지는 GPU 가 시각으로 셈한다 ───── */
class Spray {
  constructor(n, kind) {
    this.n = n; this.i = 0; this.drop = kind === 'drop'; const g = new T.BufferGeometry(), mk = (k, s) => { const a = new T.BufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.p = mk('position', 3); this.v = mk('aV', 3); this.k = mk('aK', 4); this.s = mk('aS', 2); this.k.array.fill(-99);
    this.u = { uNow: { value: 0 }, uG: { value: G }, uPx: U.uPx, uNoise: U.uNoise, uAmb: U.uAmb, uSunC: U.uSunC, uZen: U.uZen, uNight: U.uNight, uSun: U.uSun, uA: { value: 1 } };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      /* aK: 태어난 때, 수명, 처음 크기, 끝 크기 · aS: 공기 저항, 무작위 */
      vertexShader: `attribute vec3 aV; attribute vec4 aK; attribute vec2 aS; uniform float uNow,uG,uPx; uniform sampler2D uNoise; varying float vA,vR,vN,vE,vL; varying vec2 vD; varying float vS;
        vec3 at(float t){ float k=aS.x, e=(1.-exp(-k*t))/k; return position+aV*e+vec3(0.,-uG*(t-e)/k,0.); }
        void main(){ float t=uNow-aK.x, a=t/aK.y; if(t<0.||a>=1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
          vec3 p=at(t); vec4 e=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; float s=mix(aK.z,aK.w,${this.drop ? 'a' : 'sqrt(a)'}); vN=aS.y; vE=p.y; vL=smoothstep(.30,.68,texture2D(uNoise,vec2(p.x+p.z*.6,p.y*.55)*.052+.13).r*.6+texture2D(uNoise,vec2(p.x-p.z*.4,p.y*.7)*.13).b*.4);
          ${this.drop ? `vec4 q=projectionMatrix*modelViewMatrix*vec4(at(t+.05),1.); vec2 d=(q.xy/q.w-gl_Position.xy/gl_Position.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.); float L=length(d)*uPx/projectionMatrix[1][1]; vD=L>.01?normalize(d):vec2(0.,1.); float px=s*uPx/-e.z; vS=clamp(1.+L/max(px,1.),1.,3.2); gl_PointSize=clamp(px*vS,1.2,70.); vA=smoothstep(0.,.03,a)*smoothstep(1.,.6,a);` : `gl_PointSize=clamp(s*uPx/-e.z,1.,620.); vA=smoothstep(0.,.07,a)*pow(1.-a,1.5); vD=vec2(0.,1.); vS=1.;`}
          if(p.y<-.6) vA=0.; vR=aS.y*6.28+a*(aS.y-.5)*2.; }`,
      fragmentShader: `uniform sampler2D uNoise; ${LIT} uniform float uA; varying float vA,vR,vN,vE,vS,vL; varying vec2 vD; void main(){ vec2 c=(gl_PointCoord-.5)*vec2(2.,-2.); float a; vec3 k;
          ${this.drop ? `vec2 r=vec2(dot(c,vD),dot(c,vec2(-vD.y,vD.x))*vS); float d=length(r); if(d>1.) discard; a=smoothstep(1.,.25,d)*.95; k=mix(vec3(.40,.58,.68),vec3(1.08,1.1,1.12),clamp(vL*.75+(vN-.5)*.8+.18,0.,1.));` : `float d=length(c); if(d>1.) discard; float s=sin(vR),o=cos(vR); vec2 q=mat2(o,-s,s,o)*c; float n=texture2D(uNoise,q*.11+vN*7.).b*.6+texture2D(uNoise,q*.29+vN*3.).a*.4; a=smoothstep(1.,.1,d+(n-.5)*1.5)*(.18+n*.72); k=mix(vec3(.62,.76,.84),vec3(1.06),clamp(.15+.55*(c.y*.5+.5)+(n-.5)*1.2+(vL-.5)*.7+vE*.03,0.,1.));`}
          k*=uAmb*.62+uSunC*.30*(1.-uNight*.5)+uZen*.35; gl_FragColor=vec4(k,a*vA*uA);${TAIL}}` });
    this.o = new T.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = this.drop ? 9 : 8; this.from = n; this.to = -1;
  }
  add(x, y, z, vx, vy, vz, t, life, s0, s1, drag, r) { const i = this.i, a = i * 3, b = i * 4, c = i * 2, P = this.p.array, W = this.v.array, K = this.k.array, S = this.s.array; P[a] = x; P[a + 1] = y; P[a + 2] = z; W[a] = vx; W[a + 1] = vy; W[a + 2] = vz; K[b] = t; K[b + 1] = life; K[b + 2] = s0; K[b + 3] = s1; S[c] = drag; S[c + 1] = r; this.i = (i + 1) % this.n; this.hot = true; }
  flush(now) { this.u.uNow.value = now; if (this.hot) { this.p.needsUpdate = this.v.needsUpdate = this.k.needsUpdate = this.s.needsUpdate = true; this.hot = false; } }
  clear() { this.k.array.fill(-99); this.k.needsUpdate = true; }
}

/* ───── 물 덩어리의 벽: 수면이 찢기며 둘레로 일어서는 물의 막 ───── */
class Crown {
  constructor(seg) {
    const g = new T.CylinderGeometry(1, 1, 1, seg, 14, true); g.translate(0, .5, 0);
    this.u = { uK: { value: 0 }, uR: { value: new T.Vector3(3, 3, 6) }, uFl: { value: .6 }, uSeed: { value: 0 }, uA: { value: 0 }, uNoise: U.uNoise, uAmb: U.uAmb, uSunC: U.uSunC, uZen: U.uZen, uNight: U.uNight, uSun: U.uSun };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u,
      vertexShader: `uniform sampler2D uNoise; uniform vec3 uR; uniform float uFl,uSeed,uK; varying vec2 vU; varying float vN; varying vec3 vW; void main(){ float v=position.y, a=uv.x; vec2 d=position.xz; float n=texture2D(uNoise,vec2(a*2.,uSeed)).r, n2=texture2D(uNoise,vec2(a*6.,uSeed+.37)).b; float h=uR.z*(.45+.75*n+.45*n2);
          float fl=1.+uFl*pow(v,1.6)*(1.+n2*.6); vec3 p=vec3(d.x*uR.x*fl,v*h,d.y*uR.y*fl); p.xz+=d*(n2-.5)*1.4*v; vU=vec2(a,v); vN=n; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D uNoise; ${LIT} uniform vec3 uSun; uniform float uSeed,uK,uA; varying vec2 vU; varying float vN; varying vec3 vW; void main(){ float up=uK*.35; float a=texture2D(uNoise,vec2(vU.x*9.,vU.y*.55-up+uSeed)).b, b=texture2D(uNoise,vec2(vU.x*23.,vU.y*1.3-up*1.7)).a, c=texture2D(uNoise,vec2(vU.x*4.,vU.y*.3-up*.6+.5)).g; float n=a*.45+b*.3+c*.35;
          float th=mix(.30,.74,smoothstep(.0,1.,vU.y))+uK*.20; float o=smoothstep(th,th+.20,n)*smoothstep(0.,.05,vU.y+.02)*smoothstep(1.,.82,vU.y);
          vec3 V=normalize(cameraPosition-vW); float back=pow(max(dot(-V,uSun),0.),3.); vec3 k=mix(vec3(.46,.66,.75),vec3(1.05),smoothstep(.36,.74,n+vU.y*.12))*(uAmb*.66+uSunC*(.28+back*.5)*(1.-uNight*.5)+uZen*.35); gl_FragColor=vec4(k,o*uA);${TAIL}}` });
    this.o = new T.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 7; this.o.visible = false;
  }
  /* k 0→1 일어섰다 무너진다 */
  set(k, x, z, yaw, rx, rz, h, fl, seed) { const on = k > 0 && k < 1; this.o.visible = on; if (!on) return; const e = 1 - Math.pow(1 - k, 2.2); this.o.position.set(x, -.3, z); this.o.rotation.y = yaw; this.u.uK.value = k; this.u.uR.value.set(rx * (.55 + .95 * e), rz * (.55 + .95 * e), h * Math.sin(Math.PI * Math.pow(k, .62)) + .01); this.u.uFl.value = fl; this.u.uSeed.value = seed; this.u.uA.value = .96 * sm(0, .05, k) * sm(1, .55, k); }
}

/* ───── 수면 포말: 파도를 따라 오르내리는 원판. 퍼지는 고리와 부글거리는 안쪽 ───── */
class Foam {
  constructor(nr, na) {
    this.P = []; const P = [], I = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * Math.PI * 2, r = Math.pow(j / nr, 1.25); this.P.push([Math.cos(a) * r, Math.sin(a) * r]); P.push(0, 0, 0); }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + 1, c = a + na + 1, d = c + 1; I.push(a, b, d, a, d, c); }
    const g = new T.BufferGeometry(); this.a = new T.Float32BufferAttribute(P, 3); this.a.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.a); g.setAttribute('aQ', new T.Float32BufferAttribute(this.P.flat(), 2)); g.setIndex(I);
    this.u = { uK: { value: new T.Vector4(0, 0, 0, 0) }, uT: U.uT, uNoise: U.uNoise, uAmb: U.uAmb, uSunC: U.uSunC, uZen: U.uZen, uNight: U.uNight };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, uniforms: this.u, vertexShader: 'attribute vec2 aQ; varying vec2 vQ; varying vec3 vW; void main(){ vQ=aQ; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      /* uK: 고리 반지름(0~1), 고리 세기, 안쪽 세기, 무작위 */
      fragmentShader: `uniform sampler2D uNoise; ${LIT} uniform vec4 uK; uniform float uT; varying vec2 vQ; varying vec3 vW; void main(){ float d=length(vQ), w=texture2D(uNoise,vQ*.3+uK.w).r-.5; d+=w*.24; float a=texture2D(uNoise,vW.xz*.045+uT*.006).b,b=texture2D(uNoise,vW.xz*.12-uT*.01).b,c=texture2D(uNoise,vW.xz*.33).a;
          float lace=max(1.-abs(a+b-1.)*2.7,0.)*.62+c*.40; float dens=uK.y*smoothstep(.24,.0,abs(d-uK.x))+uK.z*smoothstep(uK.x+.02,uK.x*.1,d); dens=clamp(dens,0.,1.1)*smoothstep(1.,.86,length(vQ));
          float o=smoothstep(1.02-dens,1.36-dens,lace)*min(1.,dens*2.5); vec3 k=(uAmb*.66+uSunC*.40*(1.-uNight*.5)+uZen*.3)*(.8+.35*c); gl_FragColor=vec4(k,o*.95);${TAIL}}` });
    this.o = new T.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false;
  }
  set(t, x, z, rx, rz, yaw, ring, rs, inn, lift = 0, seed = 0) { const on = rs > .01 || inn > .01; this.o.visible = on; if (!on) return; const A = this.a.array, c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < this.P.length; i++) { const q = this.P[i], px = q[0] * rx, pz = q[1] * rz, X = x + px * c + pz * s, Z = z - px * s + pz * c, r2 = q[0] * q[0] + q[1] * q[1]; A[i * 3] = X; A[i * 3 + 1] = wave(X, Z, t)[0] + .22 + lift * Math.exp(-r2 * 9); A[i * 3 + 2] = Z; } this.a.needsUpdate = true; this.u.uK.value.set(ring, rs, inn, seed); }
}

/* ───── 고래의 자세 ───── */
const qY = new T.Quaternion(), qZ = new T.Quaternion(), qX = new T.Quaternion(), AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1);
export function pose(t, out = {}) {
  let y, pitch, roll, run;
  if (t < 0) { const k = (t - TIME.start) / -TIME.start; y = Y0 + V0 * t * (1 - .30 * sm(0, -3.4, t)); pitch = mix(78, 70, k); roll = mix(-24, -8, k); run = t * .9; }
  else if (t < TIME.slam) { y = Y0 + V0 * t - G * t * t / 2; const k = t / TIME.slam; pitch = 70 - 12 * sm(0, 2.6, t) - 50 * Math.pow(sm(1.9, TIME.slam + .25, t), 1.15); roll = -8 + 30 * sm(.3, 3, t) + 46 * sm(2.2, TIME.slam, t); run = t * 1.05 + .8 * k * k; }
  else { const e = t - TIME.slam, yS = Y0 + V0 * TIME.slam - G * TIME.slam * TIME.slam / 2, vS = V0 - G * TIME.slam; y = yS + vS * (1 - Math.exp(-e * 2.1)) / 2.1 - .42 * e * e * sm(.4, 3, e); pitch = 8 - 26 * sm(.3, 4, e); roll = 68 - 40 * sm(.3, 4.5, e); run = TIME.slam * 1.05 + .8 + (1 - Math.exp(-e * 1.3)) * 3; }
  out.y = y; out.pitch = pitch * Math.PI / 180; out.roll = roll * Math.PI / 180; out.run = run; return out;
}

export class Breach {
  /* whale: 에셋 · root: 붙일 곳 · tier: 0 데스크톱 1 휴대폰 2 저사양 */
  constructor({ whale, root, tier = 0 }) {
    const f = [1, .6, .36][tier]; this.W = whale; this.f = f; this.at = new T.Vector3(3, 0, -11); this.yaw = -.12; this.t = null; this.on = () => {};
    this.drop = new Spray(Math.round(15000 * f), 'drop'); this.mist = new Spray(Math.round(1300 * f), 'mist'); this.c1 = new Crown(tier ? 72 : 128); this.c2 = new Crown(tier ? 72 : 128); this.fo = new Foam(tier ? 10 : 16, tier ? 40 : 64); this.fo2 = new Foam(tier ? 10 : 16, tier ? 40 : 64);
    this.g = new T.Group(); this.g.add(this.drop.o, this.mist.o, this.c1.o, this.c2.o, this.fo.o, this.fo2.o); root.add(this.g); this.g.visible = false; this.p = {}; this.p2 = {}; this.M = new T.Matrix4(); this.a = new T.Vector3(); this.b = new T.Vector3(); this.carry = 0;
  }
  get active() { return this.t !== null; }
  play() { this.r = rng(1851); this.t = TIME.start; this.done = {}; this.drop.clear(); this.mist.clear(); this.carry = 0; this.g.visible = true; }
  stop() { this.t = null; this.g.visible = false; this.c1.o.visible = this.c2.o.visible = this.fo.o.visible = this.fo2.o.visible = false; }
  /* 몸의 한 점(s 머리 0 → 꼬리 1, a 둘레각)이 시각 t 에 있는 자리 */
  place(t, o) { const p = pose(t, this.p); o.position.set(this.at.x + Math.cos(this.yaw) * p.run, p.y, this.at.z - Math.sin(this.yaw) * p.run); o.quaternion.copy(qY.setFromAxisAngle(AY, this.yaw)).multiply(qZ.setFromAxisAngle(AZ, p.pitch)).multiply(qX.setFromAxisAngle(AX, p.roll)); return p; }
  skin(s, a, t, v) { const w = (s < .3 ? mix(1.5, 2.1, s / .3) : s < .6 ? 2.15 : mix(2.0, .5, (s - .6) / .4)), o = this.tmp || (this.tmp = new T.Object3D()); this.place(t, o); return v.set(11 - 24 * s, Math.cos(a) * w, Math.sin(a) * w).applyQuaternion(o.quaternion).add(o.position); }
  burst(t, x, z, n, o) { const r = this.r, N = Math.round(n * this.f), J = Array.from({ length: o.jets || 24 }, () => [r() * Math.PI * 2, .42 + Math.pow(r(), 1.3) * .85, .05 + r() * .16, r() * o.d]); for (let i = 0; i < N; i++) { const q = J[Math.floor(r() * J.length)], a = q[0] + (r() + r() + r() - 1.5) * q[2] * 2, e = Math.pow(r(), o.in || .5), up = (o.up[0] + Math.pow(r(), .8) * (o.up[1] - o.up[0])) * q[1], out = o.out[0] + r() * (o.out[1] - o.out[0]), rx = Math.cos(a) * o.rx * e, rz = Math.sin(a) * o.rz * e, c = Math.cos(this.yaw), s = Math.sin(this.yaw), k = o.fan || 0; const dx = Math.cos(a) * out, dz = Math.sin(a) * out * (1 + k); o.to.add(x + rx * c + rz * s, .1 + r() * .5, z - rx * s + rz * c, dx * c + dz * s, up * (1 - .35 * e), -dx * s + dz * c, t + q[3] * .6 + r() * o.d * .4, o.life[0] + r() * (o.life[1] - o.life[0]), o.s0 * (.35 + 1.5 * Math.pow(r(), 3)), o.s1 * (.5 + r()), o.drag, r()); } }
  /* 한 장면 나아간다. now 는 바다의 시각(파도와 맞춘다) */
  step(dt, now) {
    if (this.t === null) return; const t0 = this.t; this.t += dt; const t = this.t, D = this.done, r = this.r; if (t >= TIME.end) { this.stop(); this.on('end'); return; }
    const p = this.place(t, this.W), X = this.W.position.x, Z = this.W.position.z, nose = p.y + 11 * Math.sin(p.pitch), tail = p.y - 13 * Math.sin(p.pitch); this.W.visible = t < TIME.slam + 5;
    /* 몸이 수면을 지나는 자리 */
    const cut = clamp(-p.y / Math.max(.2, Math.sin(p.pitch)), -13, 11), cx = X + Math.cos(this.yaw) * Math.cos(p.pitch) * cut, cz = Z - Math.sin(this.yaw) * Math.cos(p.pitch) * cut; this.cx = cx; this.cz = cz;
    const L = (k, f) => { if (!D[k] && t >= f) { D[k] = 1; return true; } return false; };
    if (L('rise', -2.9)) this.on('rise');
    if (L('burst', 0)) { this.bx = cx; this.bz = cz; this.on('burst');
      this.burst(t, cx, cz, 3600, { to: this.drop, rx: 2.6, rz: 2.6, up: [3, 15], out: [.5, 4.4], d: .8, life: [1.8, 4.6], s0: .17, s1: .06, drag: .16 });
      this.burst(t, cx, cz, 210, { to: this.mist, rx: 2.4, rz: 2.4, up: [1.5, 8.5], out: [.3, 3.0], d: 1.1, life: [2.6, 5.4], s0: 1.2, s1: 5.6, drag: .75 }); }
    if (L('slam', TIME.slam)) { this.sx = X; this.sz = Z; this.on('slam');
      this.burst(t, X, Z, 5600, { jets: 40, to: this.drop, rx: 10.5, rz: 2.4, up: [2.5, 17], out: [.5, 5], fan: .9, d: .7, life: [2, 4.8], s0: .17, s1: .06, drag: .14, in: .8 });
      this.burst(t, X, Z, 300, { jets: 26, to: this.mist, rx: 9.5, rz: 2.6, up: [1.2, 10], out: [.4, 3.6], fan: .8, d: .6, life: [3, 7], s0: 1.5, s1: 8, drag: .62, in: .8 }); }
    /* 몸에서 흘러내리는 물: 솟는 동안 많고 정점을 지나며 준다 */
    if (t > 0 && t < TIME.slam) {
      this.carry += dt * 1500 * this.f * sm(0, .25, t) * (1 - .72 * sm(1.2, 4.6, t)); const n = Math.floor(this.carry); this.carry -= n;
      for (let i = 0; i < n; i++) { const s = Math.pow(r(), .8) * .97, a = r() * Math.PI * 2, q = t0 + (t - t0) * r(), A = this.skin(s, a, q, this.a); if (A.y < .2) continue; const ax = A.x, ay = A.y, az = A.z, B = this.skin(s, a, q - .05, this.b), vx = (ax - B.x) * 20, vy = (ay - B.y) * 20, vz = (az - B.z) * 20, j = .9;
        this.drop.add(ax, ay, az, vx * .8 + (r() - .5) * j, vy * .72 + (r() - .5) * j, vz * .8 + (r() - .5) * j, t, .9 + r() * 1.9, .10 + r() * .17, .07, .2, r()); if (i % 11 === 0) this.mist.add(ax, ay, az, vx * .6, vy * .5, vz * .6, t, .9 + r() * 1.3, .6, 2.5, .8, r()); }
      /* 수면과 만나는 둘레에서 계속 튀는 물 */
      if (tail < 0) { const m = Math.round(dt * 420 * this.f + r()); for (let i = 0; i < m; i++) { const a = r() * 6.283, o = 1.1 + r() * 2.2; this.drop.add(cx + Math.cos(a) * 2.1, .1, cz + Math.sin(a) * 2.1, Math.cos(a) * o, 1 + r() * 4.2, Math.sin(a) * o, t, .8 + r() * 1.6, .11, .06, .2, r()); } }
    }
    if (t > TIME.slam + .4 && t < TIME.slam + 4.5 && r() < dt * 16 * this.f) { const u = (r() - .5) * 18, c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.mist.add(this.sx + u * c, .2, this.sz - u * s, (r() - .5) * 1.6, .6 + r() * 1.5, (r() - .5) * 1.6, t, 2.5 + r() * 3, 1.4, 6, .8, r()); }
    /* 물의 벽과 포말 */
    const bx = this.bx ?? cx, bz = this.bz ?? cz; this.c1.set((t - .02) / 2.5, bx, bz, .4, 2.9, 2.9, 8.2, .8, .11); this.c2.set((t - TIME.slam) / 2.9, this.sx ?? X, this.sz ?? Z, this.yaw, 10.4, 2.9, 7.6, .62, .63);
    const pre = sm(-2.0, 0, t), e1 = Math.max(0, t), e2 = Math.max(0, t - TIME.slam);
    this.fo.set(now, bx, bz, 24, 24, 0, Math.min(.8, .10 + .30 * pre * (t < 0 ? 1 : 0) + (t >= 0 ? .1 + .62 * (1 - Math.exp(-e1 * .30)) : 0)), (t < 0 ? .25 * pre : .95 * Math.exp(-e1 * .20)) * sm(TIME.end, TIME.end - 4, t), (t < 0 ? .42 * pre : 1.0 * Math.exp(-e1 * .17)) * sm(TIME.end, TIME.end - 4, t), t < 0 ? 1.7 * Math.pow(sm(-1.1, 0, t), 2) : 1.7 * Math.exp(-e1 * 3), .2);
    this.fo2.set(now, this.sx ?? X, this.sz ?? Z, 27, 17, this.yaw, .30 + .55 * (1 - Math.exp(-e2 * .42)), e2 > 0 ? .98 * Math.exp(-e2 * .15) * sm(TIME.end, TIME.end - 4, t) : 0, e2 > 0 ? 1.08 * Math.exp(-e2 * .13) * sm(TIME.end, TIME.end - 4, t) : 0, 0, .71);
    this.drop.flush(t); this.mist.flush(t); this.nose = nose; this.tail = tail;
  }
  /* 잰 값: 검사와 보고에 쓴다 */
  state() { return { t: this.t === null ? null : +this.t.toFixed(2), nose: this.nose && +this.nose.toFixed(1), tail: this.tail && +this.tail.toFixed(1), peak: +YP.toFixed(1) }; }
}
