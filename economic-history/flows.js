/* 세계 경제사 지도 · 흐름선. one-earth/globe.js 가 그린 지구 위에 점으로 이은 길과 화살촉을 얹는다
   길은 story.json 의 장면이 고른 것만 보인다: 지금 장면 1 · 같은 시대의 앞 장면 .5 · 견주는 옛길 .34 · 나머지 0(그리지 않는다)
   화살촉은 오가는 방향이 있는 길에만 둔다: 철도(놓인 구간)와 다음 길로 이어지는 oil:gulf 에는 없다(bare)
   sea · land 는 땅에 붙고, arc(관계선)는 두 도시 사이를 떠서 건넌다. 그리는 횟수 2(점, 화살촉) */
(function () {
  'use strict';
  var w = window;
  /* 색 다섯. 한 장면에 함께 나오는 짝(상품 · 은, 상품 · 철도, 은 · 석유, 상품 · 석유)은 어두운 바탕(#0b1222)에서 색각 이상 구분과 대비 검사를 통과했다 */
  w.ECO_KIND = { goods: '#5B9BD5', money: '#C98F1E', rail: '#D9773F', crisis: '#E4796C', oil: '#D55181' };
  var VIS = 'uniform vec3 uCam;float see(vec3 p){vec3 d=normalize(uCam-p);float b=dot(p,d),h=b*b-(dot(p,p)-1.);return max(smoothstep(.01,.16,b),smoothstep(0.,.03,-h));}';
  w.ECO_FLOWS = function (G, list) {
    var T = w.THREE, P = [], A = [], C = [], n = 0, a = new T.Vector3(), b = new T.Vector3(), c = new T.Color(), span = {}, hp = [], hd = [], hs = [], hc = [];
    list.forEach(function (L, at) {
      var V = []; if (L.mode === 'arc') { G.xyz(L.p[0][0], L.p[0][1], 1, a); G.xyz(L.p[1][0], L.p[1][1], 1, b); var g = a.angleTo(b), s = Math.sin(g); for (var i = 0; i <= 72; i++) { var k = i / 72; V.push(a.clone().multiplyScalar(Math.sin((1 - k) * g) / s).addScaledVector(b, Math.sin(k * g) / s).multiplyScalar(1 + Math.sin(Math.PI * k) * g * .17)); } }
      else L.p.forEach(function (q, i) { var v = G.xyz(q[0], q[1]); if (!i) { V.push(v); return; } var u = V[V.length - 1].clone(), m = Math.max(1, Math.ceil(u.distanceTo(v) / .05)); for (var j = 1; j <= m; j++) V.push(u.clone().lerp(v, j / m).normalize()); });
      var from = n, d = 0, next = 0, all = V.reduce(function (s, v, i) { return s + (i ? v.distanceTo(V[i - 1]) : 0); }, 0); L.gap = Math.min(L.gap, all / 7); for (i = 1; i < V.length; i++) { var len = V[i - 1].distanceTo(V[i]); while (next <= d + len) { a.copy(V[i - 1]).lerp(V[i], len ? (next - d) / len : 0); P.push(a.x, a.y, a.z); A.push(0, next / L.gap); n++; next += L.gap; } d += len; }
      span[L.id] = [from, n, at]; L.V = V; var e = V[V.length - 1], q0 = e.clone(), t = V.length - 1, back = .013; while (t > 0 && back > 0) { var hop = V[t].distanceTo(V[t - 1]); q0.copy(V[t]).lerp(V[t - 1], Math.min(1, back / hop)); back -= hop; t--; } /* 끝에서 약 80km 앞의 점에서 끝을 보는 쪽 */ var dir = e.clone().sub(q0).normalize(), side = new T.Vector3().crossVectors(e, dir).normalize(); L.dir = dir;
      [[-7, 0], [-19, 6.5], [-19, -6.5]].forEach(function (k) { hp.push(e.x, e.y, e.z); hd.push(dir.x, dir.y, dir.z, k[0]); hs.push(side.x, side.y, side.z, k[1]); hc.push(0, 0, 0, 0); });
    });
    for (var i = 0; i < n; i++) C.push(1, 1, 1);
    var U = { uCam: { value: new T.Vector3() }, uT: { value: 0 }, uS: { value: 4 }, uPx: { value: .001 } }, f32 = function (x, k) { return new T.Float32BufferAttribute(x, k); };
    var g1 = new T.BufferGeometry(); g1.setAttribute('position', f32(P, 3)); g1.setAttribute('aA', f32(A, 2)); g1.setAttribute('aC', f32(C, 3));
    var dots = new T.Points(g1, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: U, vertexShader: VIS + 'uniform float uT,uS;attribute vec2 aA;attribute vec3 aC;varying vec4 c;void main(){float on=aA.x,k=on<.01?0.:see(position);float f=fract(aA.y/13.-uT);float wave=step(.0001,uT)*step(.9,on);c=vec4(mix(aC,vec3(1.),wave*.75*smoothstep(.72,1.,f)),k*on*mix(1.,.62+.38*smoothstep(.45,1.,f),wave));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uS*mix(.72,1.12,on);if(k<.01)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord*2.-1.),a=smoothstep(1.,.6,r);if(a<.01)discard;gl_FragColor=vec4(c.rgb,a*c.a);}' }));
    var g2 = new T.BufferGeometry(); g2.setAttribute('position', f32(hp, 3)); g2.setAttribute('aD', f32(hd, 4)); g2.setAttribute('aS', f32(hs, 4)); g2.setAttribute('aC', f32(hc, 4));
    var heads = new T.Mesh(g2, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: VIS + 'uniform float uPx;attribute vec4 aD,aS,aC;varying vec4 c;void main(){float s=uPx*distance(uCam,position);vec3 p=position+(aD.xyz*aD.w+aS.xyz*aS.w)*s;c=vec4(aC.rgb,aC.a*see(position));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec4 c;void main(){if(c.a<.01)discard;gl_FragColor=c;}' }));
    dots.frustumCulled = heads.frustumCulled = false; heads.renderOrder = 1; G.models.add(dots, heads);
    return {
      list: list, span: span,
      /* m: { 선: [밝기, 색 종류] } */
      show: function (m) { var A = g1.attributes.aA, K = g1.attributes.aC, H = g2.attributes.aC; list.forEach(function (L) { var s = span[L.id], q = m[L.id], on = q ? q[0] : 0; c.set(w.ECO_KIND[q && q[1] || L.k]).convertLinearToSRGB(); for (var i = s[0]; i < s[1]; i++) { A.setX(i, on); K.setXYZ(i, c.r, c.g, c.b); } for (i = 0; i < 3; i++) H.setXYZW(s[2] * 3 + i, c.r, c.g, c.b, L.bare ? 0 : on); }); A.needsUpdate = K.needsUpdate = H.needsUpdate = true; G.touch(); },
      frame: function (now, run) { var d = G.pose.d; U.uCam.value.copy(G.cam.position); U.uT.value = run ? now / 1000 * .42 % 1 + .001 : 0; U.uS.value = (d < .5 ? 5.4 : d < 1.2 ? 5 : 4.6) * G.renderer.getPixelRatio(); U.uPx.value = 2 * Math.tan(G.FOV * Math.PI / 360) / G.size()[1]; }
    };
  };
})();
