/* 포연 · 물기둥 · 화염 · 물보라 그림. 모두 미리 만들어 둔 점을 돌려 쓰고, 드로우콜은 둘이다. 사람과 피는 다루지 않는다 */
import * as T from '../literary-assets/vendor/three-r188/three.js';
import { U } from '../literary-assets/lib/world.js';
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0];
/* kind: 0 포연 · 1 물안개(물기둥) · 2 나무 먼지 · 3 화염 · 4 그을린 연기 */
export class Puffs {
  constructor(scene, cap) {
    this.cap = cap; const f = k => new Float32Array(cap * k); this.pos = f(3).fill(-999); this.vel = f(3); this.look = f(4); this.age = f(1); this.life = f(1); this.s0 = f(1); this.s1 = f(1); this.a = f(1); this.i = 0; this.alive = 0; this.seed = 9;
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(QUAD, 3)); this.A = new T.InstancedBufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage); this.B = new T.InstancedBufferAttribute(this.look, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('iPos', this.A); g.setAttribute('iLook', this.B); g.instanceCount = cap;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'attribute vec3 iPos; attribute vec4 iLook; varying vec2 vU; varying vec4 vL; varying vec3 vS; varying float vD; uniform vec3 uSun; void main(){ vU=position.xy; vL=iLook; vS=(viewMatrix*vec4(uSun,0.)).xyz; vec4 p=viewMatrix*vec4(iPos,1.); float k=iLook.y>.002?iLook.x:0.; p.xy+=position.xy*k*(iLook.z>.5&&iLook.z<1.5?vec2(.72,1.3):vec2(1.)); p.z+=k*.45; vD=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader: `uniform sampler2D uNoise; uniform vec3 uAmb,uSunC,uHor; uniform float uNight,uFog; varying vec2 vU; varying vec4 vL; varying vec3 vS; varying float vD; void main(){ float r=length(vU); if(r>1.||vL.y<=.002) discard; float q=vL.w*6.283,cs=cos(q),sn=sin(q); vec2 w=mat2(cs,-sn,sn,cs)*vU; float n=texture2D(uNoise,w*.11+vL.w*7.).b, m=texture2D(uNoise,w*.31+vL.w*3.).a; float a,ad=0.; vec3 c; float k=vL.z;
        float d=r+(n-.5)*1.05+(m-.5)*.32; vec3 N=normalize(vec3(vU*.9+(vec2(n,m)-.5)*.9,sqrt(max(0.,1.05-r*r)))); float l=dot(N,vS)*.5+.5; vec3 lit=uAmb*.62+uSunC*(l*l*.95+.08);
        if(k<.5){ a=smoothstep(1.,.12,d)*vL.y; c=vec3(.80,.78,.75)*lit*(.55+.6*n); }
        else if(k<1.5){ float v=texture2D(uNoise,vec2(vU.x*.30,vU.y*.07)+vL.w*5.).b; a=smoothstep(1.,.2,r+(v-.5)*1.1+(m-.5)*.5)*vL.y; c=vec3(.92,.97,1.)*(uAmb*.74+uSunC*(.22+l*.62))*(.7+.45*v); }
        else if(k<2.5){ a=smoothstep(1.,.1,d)*vL.y; c=vec3(.50,.38,.25)*lit*(.6+.6*n); }
        else if(k<3.5){ float e=pow(max(0.,1.-r),1.6); a=e*vL.y; c=mix(vec3(3.2,.75,.12),vec3(7.,4.6,2.2),e+n*.3-.15)*e*1.6; ad=1.; }
        else { a=smoothstep(1.,.15,d)*vL.y; c=vec3(.13,.12,.115)*lit*(.6+.7*n); }
        if(ad<.5){ float fg=1.-exp(-vD*vD*uFog*uFog); c=mix(c,uHor*.9,fg); } a=clamp(a,0.,1.); gl_FragColor=vec4(c,1.);${TAIL} gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-ad)); }` });
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  add(k, x, y, z, vx, vy, vz, s0, s1, life, a) { const i = this.i, q = i * 3; this.i = (i + 1) % this.cap; this.pos[q] = x; this.pos[q + 1] = y; this.pos[q + 2] = z; this.vel[q] = vx; this.vel[q + 1] = vy; this.vel[q + 2] = vz; this.s0[i] = s0; this.s1[i] = s1; this.life[i] = life; this.a[i] = a; this.age[i] = 0; this.look[i * 4 + 2] = k; this.look[i * 4 + 3] = this.rnd(); this.look[i * 4] = s0; this.look[i * 4 + 1] = 0; }
  step(dt, wind) {
    const { pos: p, vel: v, look: l, age, life } = this, wx = wind.x * wind.speed, wz = wind.z * wind.speed; let n = 0;
    for (let i = 0, q = 0; i < this.cap; i++, q += 3) {
      if (life[i] <= 0) continue; const t = age[i] += dt, u = t / life[i], k = l[i * 4 + 2]; if (u >= 1) { life[i] = 0; l[i * 4 + 1] = 0; p[q + 1] = -999; continue; } n++;
      const wet = k === 1, dr = Math.exp(-(wet ? .5 : k === 3 ? 6 : 2.3) * dt), b = wet ? .12 : .5; v[q] = wx * b + (v[q] - wx * b) * dr; v[q + 2] = wz * b + (v[q + 2] - wz * b) * dr; v[q + 1] = wet ? v[q + 1] - 9 * dt : .5 + (v[q + 1] - .5) * dr; p[q] += v[q] * dt; p[q + 1] += v[q + 1] * dt; p[q + 2] += v[q + 2] * dt;
      l[i * 4] = this.s0[i] + (this.s1[i] - this.s0[i]) * (wet ? u : Math.sqrt(u)); l[i * 4 + 1] = this.a[i] * (k === 3 ? 1 - u : Math.min(1, t * 14) * Math.pow(1 - u, wet ? .8 : 1.4));
    }
    this.alive = n; this.A.needsUpdate = this.B.needsUpdate = true;
  }
}
/* 물보라 방울: physics-lite Spray 의 배열을 그대로 그린다 */
export function sprayMesh(scene, spray) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(QUAD, 3)); const a = new T.InstancedBufferAttribute(spray.pos, 3).setUsage(T.DynamicDrawUsage), b = new T.InstancedBufferAttribute(spray.look, 2).setUsage(T.DynamicDrawUsage); g.setAttribute('iPos', a); g.setAttribute('iLook', b); g.instanceCount = spray.cap;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec3 iPos; attribute vec2 iLook; varying vec2 vU; varying vec2 vL; varying float vS; varying vec3 vN; uniform vec3 uSun; void main(){ vU=position.xy; vL=iLook; vS=fract(float(gl_InstanceID)*.618); vN=(viewMatrix*vec4(uSun,0.)).xyz; vec4 p=viewMatrix*vec4(iPos,1.); p.xy+=position.xy*(iLook.y>0.?iLook.x:0.); p.z+=iLook.x*.5; gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform sampler2D uNoise; uniform vec3 uAmb,uSunC; varying vec2 vU,vL; varying float vS; varying vec3 vN; void main(){ float r=length(vU); if(r>1.||vL.y<=0.) discard; float n=texture2D(uNoise,vU*.24+vS*7.).a, m=texture2D(uNoise,vU*.6+vS*3.).b; float a=vL.y*smoothstep(1.,.2,r+(n-.5)*1.1)*(.45+.55*smoothstep(.3,.7,m))*.56; float l=dot(normalize(vec3(vU,.8)),vN)*.5+.5; vec3 c=vec3(.90,.95,1.)*(uAmb*.62+uSunC*(.12+.56*l))*(.72+.42*n); gl_FragColor=vec4(c,a);${TAIL}}` }));
  m.frustumCulled = false; m.renderOrder = 7; scene.add(m); return () => { a.needsUpdate = b.needsUpdate = true; };
}
/* 부러진 널과 나뭇조각: 끝이 삐죽한 상자 */
export function chipMesh(scene, chips, mat) {
  const g = new T.BoxGeometry(1, 1, 1, 1, 5, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), h = Math.sin(y * 57.3 + (x > 0 ? 3.1 : 8.7)) * 43758.5, r = h - Math.floor(h); p.setX(i, x * (.55 + .45 * r)); } g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  const m = new T.InstancedMesh(g, mat, chips.cap), c = new T.Color(), M = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < chips.cap; i++) m.setColorAt(i, c.setRGB(1, 1, 1)); m.instanceColor.setUsage(T.DynamicDrawUsage); scene.add(m);
  return hosts => { let n = 0; for (let i = 0; i < chips.cap; i++) { if (!chips.st[i]) continue; const a = i * 3, b = i * 4; M.compose(v.fromArray(chips.p, a), q.fromArray(chips.q, b), s.set(chips.e[a] * 2, chips.e[a + 1] * 2, chips.e[a + 2] * 2)); if (chips.st[i] === 3) M.premultiply(hosts[chips.host[i]]); m.setMatrixAt(n, M); const t = chips.tint[i]; m.setColorAt(n++, c.setRGB(t, t * .94, t * .86)); } m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; };
}
