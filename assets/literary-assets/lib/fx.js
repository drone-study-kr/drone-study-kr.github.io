/* 빛망울 · 입자(물기둥, 거품, 연기, 물보라, 발광 생물, 안개) · 깃발 · 빛줄기. 입자 위치는 모두 GPU 에서 시각으로만 계산한다 */
import * as T from '../vendor/three-r188/three.js';
import { rng } from './geo.js';
import { U } from './world.js';

const TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
/* 등불·창문의 빛망울. list: [[x,y,z, 크기(m), r,g,b, 깜박임]] */
export function glows(list, gain = 1) {
  const g = new T.BufferGeometry(), P = [], C = [], S = []; list.forEach((a, i) => { P.push(a[0], a[1], a[2]); C.push(a[4] ?? 1, a[5] ?? .6, a[6] ?? .25); S.push(a[3], a[7] ?? 0, i * 1.7); });
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uPx: U.uPx, uG: { value: gain } }, vertexShader: `attribute vec3 aC,aS; uniform float uT,uPx; varying vec3 vC; void main(){ vC=aC*(1.-aS.y*(.5+.5*sin(uT*11.+aS.z*5.)*sin(uT*7.3+aS.z))); vec4 p=modelViewMatrix*vec4(position,1.); p.z+=aS.x*.12; gl_Position=projectionMatrix*p; gl_PointSize=clamp(aS.x*uPx/-p.z,1.,900.); }`, fragmentShader: `uniform float uG; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float a=pow(1.-d,3.2)*.7+exp(-d*d*60.)*1.1; gl_FragColor=vec4(vC*a*uG,1.);${TAIL}}` });
  const p = new T.Points(g, m); p.renderOrder = 9; p.userData.glow = m.uniforms.uG; return p;
}
/* 입자. o: {n, org, spread, vel, vspread, grav, life, s0, s1, c0, c1, a, turb, kind('smoke'|'drop'|'bubble'|'spark'), add, lit, box} */
export function particles(o) {
  const r = rng(o.seed || 5), g = new T.BufferGeometry(), P = new Float32Array(o.n * 3), A = new Float32Array(o.n * 4); for (let i = 0; i < o.n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = r(); for (let k = 0; k < 4; k++) A[i * 4 + k] = r(); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(A, 4)); const v = (a, d) => ({ value: new T.Vector3(...(a || d)) }), K = { smoke: 0, drop: 1, bubble: 2, spark: 3 }[o.kind || 'smoke'];
  const uni = { uT: U.uT, uPx: U.uPx, uNoise: U.uNoise, uAmb: U.uAmb, uSunC: U.uSunC, uNight: U.uNight, uO: v(o.org, [0, 0, 0]), uSp: v(o.spread, [0, 0, 0]), uV: v(o.vel, [0, 1, 0]), uVs: v(o.vspread, [0, 0, 0]), uG: v(o.grav, [0, 0, 0]), uL: { value: o.life || 3 }, uS: { value: new T.Vector2(o.s0 ?? .2, o.s1 ?? 1) }, uC0: v(o.c0, [1, 1, 1]), uC1: v(o.c1 || o.c0, [1, 1, 1]), uA: { value: o.a ?? 1 }, uTb: { value: o.turb || 0 }, uOn: { value: 1 }, uFx: v(o.pulse, [0, 0, 0]) };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, uniforms: uni, vertexShader: `attribute vec4 aS; uniform float uT,uPx,uL,uTb; uniform vec3 uO,uSp,uV,uVs,uG,uC0,uC1,uFx; uniform vec2 uS; varying vec3 vC; varying float vA,vR; 
    void main(){ float q=uT/uL+aS.w, a=fract(q), t=a*uL; ${o.box ? `vec3 p=uO+(fract(position+(uV+(aS.xyz-.5)*uVs)*uT/uSp)-.5)*uSp; p+=uTb*vec3(sin(uT*.5+aS.x*40.),sin(uT*.37+aS.y*40.),cos(uT*.43+aS.z*40.)); a=.35+.3*sin(uT*(.6+aS.x)+aS.y*40.);` : `vec3 p=uO+(position-.5)*uSp+(uV+(aS.xyz-.5)*uVs)*t+.5*uG*t*t; p+=uTb*a*vec3(sin(a*7.+aS.x*40.),.3*sin(a*9.+aS.y*40.),cos(a*6.+aS.z*40.));`}
      vC=mix(uC0,uC1,a); vA=${o.box ? '1.' : 'smoothstep(0.,.08,a)*smoothstep(1.,.45,a)'}; ${o.pulse ? `{ float b=uT-t, c=mod(b,uFx.x); vA*=step(c,uFx.y); }` : ''} vR=aS.x*6.28+a*(aS.y-.5)*3.; vec4 e=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; float s=mix(uS.x,uS.y,a)*(.6+.8*aS.z); gl_PointSize=clamp(s*uPx/-e.z,${K === 1 || K === 3 ? '1.5' : '1.'},700.); }`,
    fragmentShader: `uniform sampler2D uNoise; uniform vec3 uAmb,uSunC; uniform float uA,uNight,uOn; varying vec3 vC; varying float vA,vR; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; if(d>1.) discard; vec3 k=vC; float a;
      ${K === 0 ? `float s=sin(vR),o=cos(vR); vec2 q=mat2(o,-s,s,o)*c; float n=texture2D(uNoise,q*.16+vR*.13).b; a=smoothstep(1.,.15,d+(n-.5)*.9)*(.55+n*.6); k*=.72+.4*(-c.y+.5);` : K === 1 ? `a=smoothstep(1.,.3,d);` : K === 2 ? `a=smoothstep(.72,.92,d)*smoothstep(1.,.94,d)*.9+smoothstep(.35,.0,length(c-vec2(-.16,-.18))*3.4)*.9+.10;` : `a=pow(1.-d,2.)+exp(-d*d*30.);`}
      ${o.add || o.raw ? '' : 'k*=uAmb*1.05+uSunC*.16*(1.-uNight*.5);'} gl_FragColor=vec4(${o.add ? 'k*a*uA*vA*uOn' : 'k'},${o.add ? '1.' : 'a*uA*vA*uOn'});${TAIL}}` });
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = o.order ?? 8; p.userData.u = uni; return p;
}
/* 펄럭이는 깃발. mat: 재질, w×h, 깃대 쪽이 x=0, 바람은 +x */
export class Flag {
  constructor(mat, w, h, o = {}) { this.w = w; this.h = h; this.o = o; const nx = o.nx || 14, ny = o.ny || 6; this.g = new T.PlaneGeometry(w, h, nx, ny); this.g.translate(w / 2, 0, 0); this.b = this.g.attributes.position.array.slice(); this.g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.b.length).fill(1), 3)); this.mesh = new T.Mesh(this.g, mat); this.mesh.castShadow = true; }
  update(t) { const p = this.g.attributes.position.array, b = this.b, w = this.w, o = this.o, A = (o.amp ?? .1) * w; for (let i = 0; i < p.length; i += 3) { const u = b[i] / w, v = b[i + 1]; const tp = o.taper ? 1 - u * o.taper : 1; p[i] = b[i] * (1 - .05 * u); p[i + 1] = v * tp - u * u * w * (o.droop ?? .12); p[i + 2] = Math.sin(u * 7.5 - t * (o.sp || 6) + v * .9) * A * u + Math.sin(u * 3.1 - t * 3.7) * A * .6 * u; } this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); }
}
/* 등대·탐조등 빛줄기: 원뿔, 끝으로 갈수록 옅다. 축 +x */
export function beam(len, r0, r1, col, a = .35) {
  const g = new T.CylinderGeometry(r1, r0, len, 40, 1, true); g.translate(0, len / 2, 0); g.rotateZ(-Math.PI / 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uNoise: U.uNoise, uT: U.uT, uC: { value: new T.Vector3(...col) }, uA: { value: a }, uL: { value: len } }, vertexShader: `uniform float uL; varying float vX,vF; varying vec3 vP; void main(){ vX=position.x/uL; vec4 e=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vF=abs(dot(n,normalize(-e.xyz))); vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*e; }`, fragmentShader: `uniform sampler2D uNoise; uniform vec3 uC; uniform float uA,uT; varying float vX,vF; varying vec3 vP; void main(){ float n=texture2D(uNoise,vP.xz*.02+vP.y*.03+uT*.01).r; gl_FragColor=vec4(uC*uA*pow(1.-vX,1.5)*pow(vF,2.2)*(.6+.8*n)*smoothstep(0.,.02,vX),1.);${TAIL}}` });
  const b = new T.Mesh(g, m); b.renderOrder = 7; b.frustumCulled = false; b.userData.a = m.uniforms.uA; return b;
}
/* 같은 부품 여러 개를 드로우콜 하나로(바퀴, 노, 노잡이). set(i, 행렬) 뒤에 done() */
export class Inst { constructor(g, n) { this.ms = [...g.children].map(c => { const m = new T.InstancedMesh(c.geometry, c.material, n); m.castShadow = c.castShadow; m.receiveShadow = true; m.frustumCulled = false; g.remove(c); g.add(m); return m; }); g.position.set(0, 0, 0); } set(i, m) { for (const q of this.ms) q.setMatrixAt(i, m); } done() { for (const q of this.ms) q.instanceMatrix.needsUpdate = true; } }
