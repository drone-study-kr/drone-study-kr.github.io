/* USANNOTE · monuments-gl v1.0.1 (2027-01-02)
   유적·유물 모형을 그리는 작은 WebGL2 렌더러. three.js 를 쓰지 않는다(추가 전송 0).
   건설 4단계는 진행률 p(0~1) 하나로만 정해진다. 같은 p 는 언제나 같은 모습이라, 슬라이더를 되감으면 그대로 역순으로 분해된다.
     0.00~0.25 기초 터 + 먼지   0.25~0.65 골조·성벽 상승 + 목재 비계   0.65~0.95 돔·지붕·머리 조립 + 비계 페이드아웃   1.00 완공 금빛 광택
   LOD 1(휴대폰·절약 화질·작은 크기)은 곡면 조각을 줄이고 눈에 안 보이는 잔조각을 뺀다. */
(function (root) {
'use strict';
var LM = root.USANNOTE_LANDMARKS, PI = Math.PI, TAU = PI * 2, PITCH = .40, PL = .04;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ── 모형 하나: 조각(도형 한 번 부르기) 단위로 지을 차례를 매긴다 ── */
var PRIM = ['frus', 'lathe', 'beam', 'gable', 'bay', 'eaves', 'gableTop', 'land', 'quad'], ROOF = { gable: 1, eaves: 1, gableTop: 1 };
function shape(id, lod) {
  var k = new LM.Kit(), depth = 0, piece = -1, P = [], pid = []; k.st = 0;
  PRIM.concat(['tri']).forEach(function (n) {
    var f = k[n]; k[n] = function () {
      if (depth === 0) { piece++; P.push({ st: k.st || 0, roof: !!ROOF[n] || (n === 'lathe' && arguments[0].length > 3 && arguments[0][arguments[0].length - 1][0] === 0 && false) }); }
      if (n === 'lathe' && lod && arguments[5] > 9 && !(arguments[6] && arguments[6].star)) arguments[5] = Math.max(8, Math.round(arguments[5] * .62));
      depth++; var t0 = k.pos.length; try { f.apply(k, arguments); } finally { depth--; }
      if (depth === 0) for (var i = (k.pos.length - t0) / 3; i--;) pid.push(piece);
      return k;
    };
  });
  var dome = k.dome; k.dome = function () { var s = k.st; if (!s) k.st = 3; dome.apply(k, arguments); k.st = s; return k; };
  LM.builders[id].call(null, k);
  var p = k.pos, n = p.length / 3, i, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, h = 0;
  for (i = 0; i < n; i++) { x0 = Math.min(x0, p[i * 3]); x1 = Math.max(x1, p[i * 3]); z0 = Math.min(z0, p[i * 3 + 2]); z1 = Math.max(z1, p[i * 3 + 2]); h = Math.max(h, p[i * 3 + 1]); }
  var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = 0; for (i = 0; i < n; i++) r = Math.max(r, Math.hypot(p[i * 3] - cx, p[i * 3 + 2] - cz));
  var s = Math.min(.56 / r, 1.0 / h), H = h * s, FR = r * s, RR = Math.max(FR + .06, .26);
  P.forEach(function (q) { q.b = 1e9; q.t = -1e9; q.x0 = q.z0 = 1e9; q.x1 = q.z1 = -1e9; });
  for (i = 0; i < n; i++) { var x = p[i * 3] = (p[i * 3] - cx) * s, y = p[i * 3 + 1] = p[i * 3 + 1] * s + PL, z = p[i * 3 + 2] = (p[i * 3 + 2] - cz) * s, q = P[pid[i]]; q.b = Math.min(q.b, y); q.t = Math.max(q.t, y); q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); q.z0 = Math.min(q.z0, z); q.z1 = Math.max(q.z1, z); }
  /* 단계 나누기 */
  P.forEach(function (q) { if (!q.st) q.st = q.t - PL < H * .085 ? 1 : q.roof || q.b - PL > H * .60 ? 3 : 2; q.big = Math.max(q.x1 - q.x0, q.t - q.b, q.z1 - q.z0); });
  if (!P.some(function (q) { return q.st === 3; })) { var top = P.slice().sort(function (a, b) { return b.b - a.b; }); top.slice(0, Math.ceil(P.length * .22)).forEach(function (q) { q.st = 3; }); }
  var lo = 1e9, hi = -1e9, ex = 0, ez = 0; P.forEach(function (q) { if (q.st === 2) { lo = Math.min(lo, q.b); hi = Math.max(hi, q.t); ex = Math.max(ex, Math.abs(q.x0), Math.abs(q.x1)); ez = Math.max(ez, Math.abs(q.z0), Math.abs(q.z1)); } });
  if (hi < lo) { lo = PL; hi = PL + H * .6; ex = ez = FR * .6; }
  function order(st, a, b, d) { var l = P.filter(function (q) { return q.st === st; }).sort(function (u, v) { return u.b - v.b || Math.atan2(u.x0 + u.x1, u.z0 + u.z1) - Math.atan2(v.x0 + v.x1, v.z0 + v.z1); }); l.forEach(function (q, i) { q.d = d + (st === 3 ? .12 * Math.min(1, q.big / .7) : 0); q.t0 = a + (b - a - q.d) * (l.length > 1 ? i / (l.length - 1) : 0); }); }
  order(1, .05, .25, .08); order(3, .65, .95, .08);
  P.forEach(function (q) { if (q.st !== 2) return; var w = hi - lo || 1; q.t0 = .25 + .36 * (q.b - lo) / w; q.d = Math.max(.04, .40 * (q.t - q.b) / w); if (q.t0 + q.d > .65) q.d = .65 - q.t0; });
  /* 꼭짓점 묶기: 위치3 법선3 색3 시간4 종류1 = 14 float */
  var V = [], tris = 0;
  function put(px, py, pz, nx, ny, nz, c, a, b, d, e, kind) { V.push(px, py, pz, nx, ny, nz, c[0], c[1], c[2], a, b, d, e, kind); }
  function body(last) { for (i = 0; i < n; i++) { q = P[pid[i]]; if ((q.st === 3) !== last || lod && q.big < .020) continue; y = p[i * 3 + 1]; var f = .72 + .28 * Math.sqrt(clamp((y - PL) / Math.min(H, .5), 0, 1)); if (k.nor[i * 3 + 1] < -.3) f *= .6; put(p[i * 3], y, p[i * 3 + 2], k.nor[i * 3], k.nor[i * 3 + 1], k.nor[i * 3 + 2], [k.col[i * 3] * f, k.col[i * 3 + 1] * f, k.col[i * 3 + 2] * f], q.t0, q.d, q.b, q.t, q.st === 3 ? 1 : 0); } }
  body(false);
  /* 받침 · 기초 터 · 비계 */
  function extra(kind, fn) { var e = new LM.Kit(), C = LM.palette; fn(e, C); for (var j = 0; j < e.pos.length / 3; j++) { var yy = e.pos[j * 3 + 1], t = kind === 4 ? [.235, .36, PL, Math.max(hi + .04, PL + .15)] : [0, .05, 0, 1]; put(e.pos[j * 3], yy, e.pos[j * 3 + 2], e.nor[j * 3], e.nor[j * 3 + 1], e.nor[j * 3 + 2], [e.col[j * 3], e.col[j * 3 + 1], e.col[j * 3 + 2]], t[0], t[1], t[2], t[3], kind); } }
  extra(2, function (e, C) { e.lathe([[RR, 0], [RR, .012], [RR - .014, .020], [RR - .014, .028], [RR - .026, PL - .003], [0, PL - .003]], 0, 0, 0, C.bronze, lod ? 26 : 40, { cols: [C.bronze, C.gold, C.deep, C.gold, LM.mix(C.bronze, C.dark, .35)] }); });
  extra(3, function (e, C) { var soil = [.42, .31, .20], g = Math.min(FR * 1.0, RR - .05); e.lathe([[g, 0], [g - .012, .006], [0, .006]], 0, PL - .004, 0, soil, lod ? 18 : 28);
    var fx = Math.max(ex, .08), fz = Math.max(ez, .08), m = lod ? 5 : 8, j; for (j = 0; j < m; j++) { var u = -1 + (2 * j + 1) / m, w = 2 / m * .86; [1, -1].forEach(function (s) { e.box(fx * w, .020, .026, u * fx, PL, s * fz, j % 2 ? C.shade : C.ivory); e.box(.026, .020, fz * w, s * fx, PL, u * fz, j % 2 ? C.ivory : C.shade); }); }
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { e.beam([c[0] * (fx + .03), PL + .001, c[1] * (fz + .03)], [c[0] * (fx + .03), PL + .085, c[1] * (fz + .03)], .013, [.62, .43, .25]); }); });
  var solid = V.length / 14; body(true); var roof = V.length / 14 - solid;
  extra(4, function (e) { var wd = [.58, .39, .21], w2 = [.70, .50, .29], fx = Math.min(ex + .035, RR - .03), fz = Math.min(ez + .035, RR - .03), k2 = Math.hypot(fx, fz); if (k2 > RR - .015) { fx *= (RR - .015) / k2; fz *= (RR - .015) / k2; } var T = Math.max(hi + .03, PL + .14), lv = Math.max(2, Math.min(lod ? 4 : 6, Math.round((T - PL) / .11))), nx = Math.max(2, Math.round(fx * 2 / (lod ? .24 : .17))), nz = Math.max(2, Math.round(fz * 2 / (lod ? .24 : .17))), j, l, th = .0125;
    function pole(x, z) { for (l = 0; l < lv; l++) e.beam([x, PL + (T - PL) * l / lv, z], [x, PL + (T - PL) * (l + 1) / lv, z], th, wd); }
    for (j = 0; j <= nx; j++) { var x = -fx + 2 * fx * j / nx; pole(x, fz); pole(x, -fz); } for (j = 1; j < nz; j++) { var z = -fz + 2 * fz * j / nz; pole(fx, z); pole(-fx, z); }
    for (l = 1; l <= lv; l++) { var yy = PL + (T - PL) * l / lv - .01; [1, -1].forEach(function (s) { for (j = 0; j < nx; j++) e.beam([-fx + 2 * fx * j / nx, yy, s * fz], [-fx + 2 * fx * (j + 1) / nx, yy, s * fz], th * .9, w2); for (j = 0; j < nz; j++) e.beam([s * fx, yy, -fz + 2 * fz * j / nz], [s * fx, yy, -fz + 2 * fz * (j + 1) / nz], th * .9, w2); if (l < lv && l % 2) e.box(fx * 1.5, .006, .035, 0, yy + .006, s * (fz + .004), w2); }); }
    for (l = 0; l < lv; l++) { var a = PL + (T - PL) * l / lv, b = PL + (T - PL) * (l + 1) / lv, u = (l % nx), v = u + 1; [1, -1].forEach(function (s) { e.beam([-fx + 2 * fx * u / nx, a, s * fz], [-fx + 2 * fx * v / nx, b, s * fz], th * .8, wd); var c = l % nz; e.beam([s * fx, a, -fz + 2 * fz * c / nz], [s * fx, b, -fz + 2 * fz * (c + 1) / nz], th * .8, wd); }); } });
  var tl = 0, tb = 0, cp = Math.cos(PITCH), sp = Math.sin(PITCH); for (i = 0; i < V.length; i += 14) { q = Math.hypot(V[i], V[i + 2]) * sp; tl = Math.max(tl, V[i + 1] * cp + q); tb = Math.min(tb, V[i + 1] * cp - q); }
  return { v: new Float32Array(V), n: solid, rf: roof, sc: V.length / 14 - solid - roof, top: tl, bot: tb, tris: V.length / 42, H: H + PL, R: RR, F: FR };
}

var VS = '#version 300 es\nprecision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in vec4 t;layout(location=4) in float k;' +
'uniform float uP,uY;uniform vec4 uV;out vec3 vC,vN,vL;out float vA,vK,vE,vClip;' +
'void main(){vec3 q=p;float a=clamp((uP-t.x)/max(t.y,1e-4),0.,1.);vK=k;vA=a;vE=0.;vClip=9.;vL=p;' +
'if(k<.5){vClip=mix(t.z,t.w,a)+(a>=1.?1.:0.);}else if(k>3.5){vClip=mix(t.z,t.w,a)+(a>=1.?1.:0.);}else if(k<1.5){float e=1.-pow(1.-a,3.);q.y+=(1.-e)*.18;vE=1.-a;}' +
'else if(k<2.5){q*=mix(.55,1.,smoothstep(0.,.035,uP));}else if(k<3.5){float s=smoothstep(.01,.10,uP);if(p.y>.0395)q.y=.034+(p.y-.034)*smoothstep(.04,.18,uP)*(1.-smoothstep(.56,.82,uP));q.xz*=mix(.4,1.,s);}' +
'float cy=cos(uY),sy=sin(uY);q=vec3(cy*q.x+sy*q.z,q.y,-sy*q.x+cy*q.z);vN=vec3(cy*n.x+sy*n.z,n.y,-sy*n.x+cy*n.z);vC=c;' +
'float cp=cos(' + PITCH.toFixed(3) + '),sp=sin(' + PITCH.toFixed(3) + ');gl_Position=vec4(q.x*uV.x,(q.y*cp-q.z*sp)*uV.y+uV.z,-(q.y*sp+q.z*cp)*.32,1.);if(a<=0.||uP<=0.)gl_Position=vec4(2.,2.,2.,1.);}';
var FS = '#version 300 es\nprecision highp float;in vec3 vC,vN,vL;in float vA,vK,vE,vClip;uniform float uP,uT,uHi,uH;out vec4 o;' +
'void main(){if((vK<.5||vK>3.5)&&vL.y>vClip+.0004)discard;' +
'if(vK>2.5&&vK<3.5&&vL.y>.0405&&uP>.82)discard;' +
'vec3 N=normalize(vN),K=normalize(vec3(-.50,.72,.62)),F=normalize(vec3(.78,.22,.40)),V=vec3(0.,' + Math.sin(PITCH).toFixed(4) + ',' + Math.cos(PITCH).toFixed(4) + ');' +
'float dn=smoothstep(.95,1.,uP),body=vK<1.5?1.:0.;vec3 c=vC;if(body>.5)c=mix(mix(vec3(dot(c,vec3(.33))),c,.72)*.90,c,smoothstep(.60,.97,uP));' +
'vec3 col=c*(vec3(.33,.34,.40)+vec3(1.03,.96,.83)*max(dot(N,K),0.)+vec3(.20,.24,.33)*max(dot(N,F),0.));' +
'vec3 R=reflect(-V,N);float g=smoothstep(.16,.38,vC.r-vC.b)*smoothstep(.30,.55,vC.r);col+=mix(vec3(.07),vec3(.50,.36,.14),g)*pow(max(dot(R,K),0.),10.);' +
'float rim=pow(1.-max(dot(N,V),0.),3.);col+=vec3(.50,.36,.15)*rim*(.16+.5*uHi);' +
'if(vK<.5&&vA<1.)col+=vec3(1.,.64,.24)*exp(-max(vClip-vL.y,0.)*42.)*.85;if(vK>.5&&vK<1.5)col+=vec3(1.,.70,.30)*vE*.45;' +
/* 완공: 금빛 광택이 한 번 덮이고, 빛줄기가 천천히 훑는다 */
'if(vK<2.5&&dn>0.){float s=dot(vec3(vN.x*.05+vL.x*.75,vL.y,vL.z*.2),vec3(.62,.78,.2));float w=exp(-pow((s-mix(-.7,1.9,fract(uT*.16+.42)))*5.2,2.));' +
'col=mix(col,col*vec3(1.16,1.02,.78)+vec3(.070,.046,.008),dn*body*.85);col+=vec3(1.,.76,.32)*(w*.62+pow(max(dot(R,K),0.),5.)*.30+rim*.38)*dn;}' +
'col*=1.+.16*uHi;col-=max(col-.82,0.)*.45;float al=vK>3.5?1.-smoothstep(.66,.94,uP):vK>.5&&vK<1.5?smoothstep(0.,.42,vA):1.;o=vec4(clamp(col,0.,1.)*al,al);}';
var DV = '#version 300 es\nprecision highp float;layout(location=0) in vec4 s;uniform float uP,uT,uA,uR,uS;uniform vec4 uV;out float vA;' +
'void main(){float l=fract(s.x+uT*.21+uP*1.7),a=s.y*6.2832+uT*.06,r=uR*mix(.30,1.02,s.z)+l*.10;vec3 q=vec3(r*sin(a),.05+l*l*.24*(.4+s.w)+.012,r*cos(a));float cp=cos(' + PITCH.toFixed(3) + '),sp=sin(' + PITCH.toFixed(3) + ');' +
'gl_Position=vec4(q.x*uV.x,(q.y*cp-q.z*sp)*uV.y+uV.z,-(q.y*sp+q.z*cp)*.32,1.);gl_PointSize=uS*mix(.55,1.35,s.w)*(.5+l);vA=uA*sin(3.1416*l)*mix(.35,.8,s.z);if(uA<=.002)gl_Position=vec4(2.,2.,2.,1.);}';
var DF = '#version 300 es\nprecision mediump float;in float vA;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vA*smoothstep(1.,.15,d);o=vec4(vec3(.80,.68,.50)*a,a);}';

function create(o) {
  o = o || {}; var cv = document.createElement('canvas'); cv.width = cv.height = 8;
  var gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, preserveDrawingBuffer: false, powerPreference: 'low-power' }); if (!gl) return null;
  function prog(a, b) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('monuments-gl: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); var u = {}; ['uP', 'uY', 'uV', 'uT', 'uHi', 'uH', 'uA', 'uR', 'uS'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u }; }
  var A, B, dust, DN = 46, M = {}, lost = false;
  function setup() { A = prog(VS, FS); B = prog(DV, DF); dust = gl.createVertexArray(); gl.bindVertexArray(dust); var d = new Float32Array(DN * 4); for (var i = 0; i < d.length; i++) d[i] = LM.rnd(i * 1.37 + 5); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
  setup();
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', function () { M = {}; setup(); lost = false; });
  function model(id, lod) {
    var key = id + (lod ? '/1' : '/0'), m = M[key]; if (m) return m; if (!LM.builders[id]) return null; m = shape(id, lod); m.vao = gl.createVertexArray(); m.buf = gl.createBuffer(); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); m.v = null;
    [[3, 0], [3, 12], [3, 24], [4, 36], [1, 52]].forEach(function (q, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q[0], gl.FLOAT, false, 56, q[1]); }); gl.bindVertexArray(null);
    m.y0 = m.bot - .012; m.y1 = m.top + .015; m.w = m.R * 2 + .03; m.h = m.y1 - m.y0; return M[key] = m;
  }
  return {
    get lost() { return lost || gl.isContextLost(); },
    /* 화면 크기(모형 단위): 너비·높이. 놓을 자리를 잡을 때 쓴다 */
    size: function (id, lod) { var m = model(id, lod); return m ? { w: m.w, h: m.h, tris: Math.round(m.tris) } : null; },
    draw: function (id, lod, p, yaw, time, hi, ctx) {
      var m = model(id, lod); if (!m || lost) return false; var W = ctx.canvas.width, H = ctx.canvas.height; if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, cv.height - H, W, H); gl.scissor(0, cv.height - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      var vx = 2 / m.w, vy = 2 / m.h, vz = -1 - m.y0 * vy; gl.useProgram(A.p); gl.uniform1f(A.u.uP, p); gl.uniform1f(A.u.uY, yaw); gl.uniform4f(A.u.uV, vx, vy, vz, 0); gl.uniform1f(A.u.uT, time); gl.uniform1f(A.u.uHi, hi || 0); gl.uniform1f(A.u.uH, m.H); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); if (p > .235) { if (p < .95) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.drawArrays(gl.TRIANGLES, m.n, m.rf); if (p < .94) gl.drawArrays(gl.TRIANGLES, m.n + m.rf, m.sc); gl.disable(gl.BLEND); }
      var a = Math.min(1, p / .05) * (1 - clamp((p - .20) / .10, 0, 1)) + .26 * clamp((p - .22) / .06, 0, 1) * (1 - clamp((p - .58) / .10, 0, 1)); if (a > .004) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(B.p); gl.uniform1f(B.u.uP, p); gl.uniform1f(B.u.uT, time); gl.uniform1f(B.u.uA, a * .62); gl.uniform1f(B.u.uR, m.F); gl.uniform1f(B.u.uS, W * .115 * (1.2 / m.w)); gl.uniform4f(B.u.uV, vx, vy, vz, 0); gl.bindVertexArray(dust); gl.drawArrays(gl.POINTS, 0, lod ? 26 : DN); gl.depthMask(true); }
      gl.bindVertexArray(null); ctx.clearRect(0, 0, W, H); ctx.drawImage(cv, 0, 0, W, H, 0, 0, W, H); return true;
    },
    drop: function (keep) { Object.keys(M).forEach(function (k) { if (keep.indexOf(k.split('/')[0]) < 0) { gl.deleteVertexArray(M[k].vao); gl.deleteBuffer(M[k].buf); delete M[k]; } }); }
  };
}
root.USANNOTE_MONUMENT_GL = { version: '1.0.0', create: create, shape: shape };
})(window);
