/* 영토 전환 · One Earth 지구본(one-earth/globe.js, three.js) 연결부 v1.0
     var A = OE_TERRITORY(G, THREE, { data, tier, mobile });      // G = OE_GLOBE(...), data = 규격 usannote.territory/1 묶음
     A.show('carthage-146');  A.clock.play(2);                     // 2 배속. 음수면 되감기
     그리는 고리에서  A.step(ms); G.frame(dt);   곧바로 옮기기  A.seek(.4)
   지구본의 그림, 핀, 카메라는 건드리지 않고 땅 바로 위(지구 0 과 경계선 1 사이)에 겹만 얹는다. A.hide() 는 처음 그대로 돌려놓는다 */
(function (w) {
'use strict';
var TD = w.USAN_TERRITORY, RAD = Math.PI / 180;
/* 지구본의 축: x = cosφcosλ, y = sinφ, z = -cosφsinλ */
var HEAD = 'precision highp float;precision highp int;uniform mat4 projectionMatrix,modelViewMatrix;uniform vec3 uCam;\nvec3 tdSph(vec2 l){vec2 r=radians(l);float c=cos(r.y);return vec3(c*cos(r.x),sin(r.y),-c*sin(r.x));}\nfloat tdUp(vec3 P){return smoothstep(.02,.22,dot(P,normalize(uCam-P)));}\n';
var VS = HEAD + 'in vec2 aL;out vec2 vL;out vec3 vP;out float vU;void main(){vL=aL;vP=tdSph(aL);vU=tdUp(vP);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}';
var FS = 'precision highp float;precision highp int;' + TD.GLSL + 'uniform vec4 uA,uZ;in vec2 vL;in vec3 vP;in float vU;out vec4 o;void main(){if(vU<.01)discard;vec4 q=uTdK.y>.5?tdMix(normalize(vP),vL,uA,uZ):uZ;float a=q.a*vU;o=vec4(q.rgb*a,a);}';
var PVS = HEAD + TD.MOTE + 'in vec4 a;in vec4 b;uniform float uPx;out float vA,vT;flat out float vS;void main(){vec3 O=tdSph(a.xy);vec4 q=tdMote(O,a,b);gl_PointSize=1.;gl_Position=vec4(2.,2.,0.,1.);vA=vT=0.;vS=a.w*6.283;if(q.w<0.)return;vec3 P=tdSph(q.xy);vT=q.w;vA=tdFade(q.w)*tdUp(P);gl_Position=projectionMatrix*modelViewMatrix*vec4(P*(1.+q.z),1.);gl_PointSize=uPx*tdGrain(b)*(1.-.35*q.w);}';
var PFS = 'precision highp float;uniform vec4 uA,uTdK;in float vA,vT;flat in float vS;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(vS),s=sin(vS);p=vec2(c*p.x-s*p.y,(s*p.x+c*p.y)*1.7);float r=dot(p,p);if(r>1.)discard;float a=vA*(1.-r)*(.5+.5*uTdK.z),l=dot(uA.rgb,vec3(.30,.55,.15));vec3 k=mix(uA.rgb*1.15+vec3(.14,.08,.05),vec3(l)*vec3(1.15,1.10,1.04)+.16,smoothstep(0.,.45,vT));o=vec4(k*a,a);}';

w.OE_TERRITORY = function (G, T, o) {
  var D = o.data, tier = o.tier || TD.pick(o.gfx || (o.mobile ? 'normal' : 'high')), Q = TD.TIERS[tier], cam = { value: new T.Vector3() }, now = null, made = {}, clock = TD.clock({ seconds: 4 });
  function css(h, a) { var n = parseInt(h.slice(1), 16); return new T.Vector4((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a); }
  /* 삼각형으로 나누고, 공 모양을 따라가게 긴 변을 반씩 쪼갠다 */
  function fill(polys) {
    var P = []; function cut(a, b, c, n) { var ab = Math.hypot((a[0] - b[0]) * Math.cos(a[1] * RAD), a[1] - b[1]), bc = Math.hypot((b[0] - c[0]) * Math.cos(b[1] * RAD), b[1] - c[1]), ca = Math.hypot((c[0] - a[0]) * Math.cos(c[1] * RAD), c[1] - a[1]), m = Math.max(ab, bc, ca), h; function mid(p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } if (m < 1.3 || n > 9) { P.push(a[0], a[1], b[0], b[1], c[0], c[1]); return; } if (m === ab) { h = mid(a, b); cut(a, h, c, n + 1); cut(h, b, c, n + 1); } else if (m === bc) { h = mid(b, c); cut(a, b, h, n + 1); cut(a, h, c, n + 1); } else { h = mid(c, a); cut(a, b, h, n + 1); cut(h, b, c, n + 1); } }
    polys.forEach(function (R) { var V = R.map(function (r) { return r.map(function (p) { return new T.Vector2(p[0], p[1]); }); }), all = [].concat.apply([], R); T.ShapeUtils.triangulateShape(V[0], V.slice(1)).forEach(function (t) { cut(all[t[0]], all[t[1]], all[t[2]], 0); }); }); return P;
  }
  function edge(polys) { var P = []; polys.forEach(function (R) { R.forEach(function (r) { for (var i = 0; i < r.length; i++) { var a = r[i], b = r[(i + 1) % r.length]; P.push(a[0], a[1], b[0], b[1]); } }); }); return P; }
  function geo(P) { var g = new T.BufferGeometry(); g.setAttribute('aL', new T.Float32BufferAttribute(P, 2)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P.length / 2 * 3), 3)); return g; }
  function mat(u, v, f) { return new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: v || VS, fragmentShader: f || FS, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); }
  function add(S, x, order) { x.frustumCulled = false; x.renderOrder = order; S.group.add(x); S.own.push(x.geometry, x.material); return x; }
  function polysOf(L) { return [].concat.apply([], L.map(function (n) { return D.regions[n]; })); }
  function build(F) {
    var bad = TD.check(F, D.regions); if (bad.length) throw new Error('territory: ' + bad.join(', ')); var S = { F: F, group: new T.Group(), own: [], K: { value: new T.Vector4(0, 0, 0, 0) } }, by = {}, win = Object.keys(F.owners).filter(function (n) { return F.owners[n] === F.to && F.regions.indexOf(n) < 0; });
    var B = S.field = TD.bake({ id: F.id, polys: polysOf(F.regions), path: F.path, win: polysOf(win) }), half = new Uint16Array(B.data.length); for (var i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(B.data[i]);
    var tx = new T.DataTexture(half, B.w, B.h, T.RedFormat, T.HalfFloatType); tx.minFilter = tx.magFilter = T.LinearFilter; tx.unpackAlignment = 2; tx.needsUpdate = true; S.own.push(tx);
    var still = { value: new T.Vector4(0, 0, 0, 0) }, box = { value: new T.Vector4().fromArray(B.uBox) }, A = css(D.factions[F.from].color, 1), Z = css(D.factions[F.to].color, 1); function u(k, a, z) { return { uCam: cam, uTdF: { value: tx }, uTdB: box, uTdK: k, uA: { value: a }, uZ: { value: z } }; } function at(c, a) { var q = c.clone(); q.w = a; return q; } function pale(c, a) { return new T.Vector4(c.x * .5 + .46, c.y * .5 + .44, c.z * .5 + .38, a); }
    Object.keys(F.owners).forEach(function (n) { if (F.regions.indexOf(n) < 0) (by[F.owners[n]] = by[F.owners[n]] || []).push(n); });
    for (var k in by) { var c = css(D.factions[k].color, 1), P = polysOf(by[k]); add(S, new T.Mesh(geo(fill(P)), mat(u(still, c, at(c, .52)))), .3); add(S, new T.LineSegments(geo(edge(P)), mat(u(still, c, pale(c, .42)))), .5); }
    var M = polysOf(F.regions); add(S, new T.Mesh(geo(fill(M)), mat(u(S.K, at(A, .62), at(Z, .62)))), .4); add(S, new T.LineSegments(geo(edge(M)), mat(u(S.K, pale(A, .5), pale(Z, .5)))), .6);
    var n = Math.round(Q.motes * TD.KINDS[F.kind].motes); if (n) { var g = new T.BufferGeometry(), ib = new T.InterleavedBuffer(TD.grains(B, n), 8); g.setAttribute('a', new T.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('b', new T.InterleavedBufferAttribute(ib, 4, 4)); g.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0)); S.W = { value: new T.Vector4(B.dir[0], B.dir[1], 1, 0) }; S.px = { value: 3 }; S.motes = add(S, new T.Points(g, mat({ uCam: cam, uTdK: S.K, uTdW: S.W, uA: { value: A }, uPx: S.px }, PVS, PFS)), 2.5); }
    return S;
  }
  function paint() { if (!now) return; var k = clock.k, far = Math.min(now.field.reach * .20, G.pose.d / RAD * .13); now.K.value.set(k <= 0 ? 0 : k >= 1 ? 1 : k, Q.mode, TD.KINDS[now.F.kind].ash, 0); cam.value.copy(G.cam.position); if (now.motes) { now.motes.visible = k > 0 && k < 1; now.W.value.z = far; now.W.value.w = far * RAD * .45; now.px.value = (tier === 'high' ? 3.1 : 3.4) * G.renderer.getPixelRatio(); } G.touch(); }
  var A = { clock: clock, tier: tier, list: function () { return D.transitions; },
    show: function (id) { var F = D.transitions.filter(function (q) { return q.id === id; })[0]; if (!F) throw new Error('territory: 없는 전환 ' + id); A.hide(); now = made[id] || (made[id] = build(F)); G.scene.add(now.group); clock.pause().seek(0); clock.seconds = F.seconds; paint(); return F; },
    hide: function () { if (now) G.scene.remove(now.group); now = null; clock.pause(); G.touch(); }, seek: function (k) { clock.seek(k); paint(); }, step: function (ms) { var go = clock.step(ms); if (now) paint(); return go; },
    fly: function (ms, done) { var b = now.field.box; G.fly({ lon: b[0] + b[2] / 2, lat: b[1] + b[3] / 2 - 1, d: Math.max(.16, now.field.reach * RAD * (G.size()[0] < G.size()[1] ? 2.9 : 1.9)), pitch: 22 }, ms, done); },
    dispose: function () { A.hide(); for (var k in made) made[k].own.forEach(function (x) { x.dispose(); }); made = {}; }, field: function () { return now && now.field; } };
  return A;
};
})(window);
