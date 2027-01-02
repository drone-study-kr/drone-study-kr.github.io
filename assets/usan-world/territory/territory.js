/* 우산노트 · USAN_TERRITORY v1.0 (2027-01-02) — 지도가 함께 쓰는 영토 전환: 패전국 색은 재가 되어 날아가고, 승전국 색은 잉크처럼 번진다
   쓰는 법은 README.md, 자료 규격은 SCHEMA.md
   · 화면은 진행률 k(0~1) 하나로만 정해진다. 지난 장을 기억하지 않으므로 1×~4× 배속, 되감기, 건너뛰기, 프레임 빠짐에서 같은 k 는 언제나 같은 그림이다
   · 번지는 차례는 시작할 때 한 번만 셈한다(bake). 진격로와 승전국 국경에서 출발해 땅결을 따라 퍼지는 시각을 격자에 적고, 셰이더는 그 그림 한 장만 읽는다
   · 단계: high(컴퓨터) · mid(휴대폰) 는 재와 잉크, low(저사양 · 절전 · 동작 줄이기) 는 같은 차례로 지나가는 부드러운 그라데이션. 알갱이는 그리지 않는다
   · 그래픽 라이브러리를 품지 않는다. GLSL 조각과 숫자만 내주고 그리는 일은 부르는 쪽(core-v3.js, adapters/one-earth.js)이 한다 */
(function (root) {
'use strict';
var VERSION = '1.0.0', RAD = Math.PI / 180;
/* 시간표. 모두 k 기준이며 T(0~1)는 그 자리에 잉크가 닿는 차례다. 셰이더와 JS 가 이 수를 함께 쓴다
   veil 은 증발한 자리에 얇게 내려앉는 재의 짙기(잉크가 덮으면 사라진다)
   lose 증발: 시작 at + T*by, 걸리는 시간 dur, 얼룩으로 흩는 폭 jit   win 번짐: 같은 뜻, lead 는 앞서 스미는 옅은 물기 */
var TIME = { lose: { at: .09, by: .40, dur: .26, jit: .16 }, win: { at: .205, by: .51, dur: .20, jit: .12, lead: .12 }, low: { lose: [.02, .40, .44], win: [.12, .40, .48] }, veil: .52 };
/* 전환의 종류: 재의 짙기와 알갱이의 몫. annex(통째로 병합)는 싸움 없이 넘어가므로 재가 적다 */
var KINDS = { defeat: { ash: 1, motes: 1 }, fall: { ash: 1, motes: 1 }, annex: { ash: .5, motes: .45 } };
var TIERS = { low: { mode: 1, motes: 0 }, mid: { mode: 2, motes: 1100 }, high: { mode: 3, motes: 2600 } };
var GRID = 128, ADV = 2.6, SEA = 1.5;   /* 격자의 긴 변 · 진격로를 따라 번지는 빠르기(땅의 몇 배) · 바다를 건너는 빠르기 */

function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function ss(a, b, x) { x = cl((x - a) / ((b - a) || 1e-9), 0, 1); return x * x * (3 - 2 * x); }
function mix(a, b, k) { return a + (b - a) * k; }
function rnd(s) { s = (s | 0) % 2147483647; if (s <= 0) s += 2147483646; return function () { return (s = s * 16807 % 2147483647) / 2147483647; }; }
function seedOf(t) { var h = 2166136261, i; t = String(t); for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 1) + 1; }

/* ───── 자료 ───── 규격 usannote.territory/1 의 한 줄을 읽는다. 틀리면 까닭을 적은 목록을 돌려준다 */
function check(f, regions) {
  var e = []; function need(k, ok) { if (!ok) e.push((f && f.id || '?') + '.' + k); }
  need('id', f && /^[a-z0-9-]+$/.test(f.id)); if (!f) return e; need('kind', KINDS[f.kind]); need('from', typeof f.from === 'string' && f.from); need('to', typeof f.to === 'string' && f.to && f.to !== f.from);
  need('s', isFinite(f.s)); need('e', isFinite(f.e) && f.e > f.s); need('regions', Array.isArray(f.regions) && f.regions.length > 0 && (!regions || f.regions.every(function (n) { return regions[n]; })));
  if (f.path) need('path', Array.isArray(f.path) && f.path.length > 1 && f.path.every(function (p) { return Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90; }));
  return e;
}
/* 재생 위치 p(0~100) → 이 전환의 진행률. 이것이 시간과 닿는 유일한 곳이다 */
function prog(f, p) { return cl((p - f.s) / (f.e - f.s), 0, 1); }

/* ───── 단계 ───── living 의 lod.js 와 같은 기준으로 휴대폰과 저사양을 가른다. gfx 는 작품의 그래픽 등급(eco · normal · high · ultra) */
function pick(gfx, d) {
  var w = typeof window !== 'undefined' ? window : {}, n = w.navigator || {}, q = w.location && /[?&]td=(low|mid|high)\b/.exec(w.location.search || ''); if (q && !d) return q[1];
  d = d || { mobile: /Android|iPhone|iPad|Mobile/i.test(n.userAgent || '') || (/Mac/.test(n.platform || '') && n.maxTouchPoints > 1), cores: n.hardwareConcurrency || 0, memory: n.deviceMemory || 0, saveData: !!(n.connection && n.connection.saveData), calm: !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) };
  if (d.calm || d.saveData || gfx === 'eco' || (d.memory && d.memory <= 3) || (d.mobile && d.cores && d.cores <= 4)) return 'low';
  return gfx === 'normal' || d.mobile ? 'mid' : 'high';
}
function off() { return typeof window !== 'undefined' && window.location && /[?&]td=off\b/.test(window.location.search || ''); }

/* ───── 번지는 차례 굽기 ───── */
function raster(polys, G, out, v) {   /* 겹친 고리는 홀짝으로 파낸다 */
  polys.forEach(function (rings) { for (var y = 0; y < G.h; y++) { var lat = G.y0 + (y + .5) * G.dy, X = []; rings.forEach(function (r) { for (var i = 0, n = r.length, j = n - 1; i < n; j = i++) { var a = r[j], b = r[i]; if ((a[1] > lat) !== (b[1] > lat)) X.push(a[0] + (lat - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } }); X.sort(function (a, b) { return a - b; });
    for (var k = 0; k + 1 < X.length; k += 2) for (var x = Math.max(0, Math.ceil((X[k] - G.x0) / G.dx - .5)), e = Math.min(G.w - 1, Math.floor((X[k + 1] - G.x0) / G.dx - .5)); x <= e; x++) out[y * G.w + x] = v; } });
}
function lattice(seed, P) { var R = rnd(seed), a = new Float32Array(P * P), i; for (i = 0; i < a.length; i++) a[i] = R(); return function (u, v) { var x = Math.floor(u), y = Math.floor(v), f = u - x, g = v - y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); function at(i, j) { return a[((j % P + P) % P) * P + (i % P + P) % P]; } return mix(mix(at(x, y), at(x + 1, y), f), mix(at(x, y + 1), at(x + 1, y + 1), f), g); }; }
/* o: { id, polys 넘어가는 땅 [[고리…]…], win 승전국 땅(국경에서 스미게 할 때), path 진격로 [[경도, 위도]…] }. 좌표는 경도 · 위도 */
function bake(o) {
  var b = [1e9, 1e9, -1e9, -1e9]; o.polys.forEach(function (p) { p[0].forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); });
  var path = o.path && o.path.length > 1 ? o.path : null, pad = Math.max(.6, Math.max(b[2] - b[0], b[3] - b[1]) * .05); if (path) path.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); b = [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad];
  var cs = Math.cos((b[1] + b[3]) / 2 * RAD), L = Math.max((b[2] - b[0]) * cs, b[3] - b[1]), h = L / GRID, w = Math.max(8, Math.ceil((b[2] - b[0]) * cs / h)), H = Math.max(8, Math.ceil((b[3] - b[1]) / h)), G = { x0: b[0], y0: b[1], w: w, h: H, dx: (b[2] - b[0]) / w, dy: (b[3] - b[1]) / H };
  var N = w * H, M = new Uint8Array(N), V = new Uint8Array(N), T = new Float32Array(N).fill(1e9), C = new Float32Array(N), i, x, y, k, sd = seedOf(o.id);
  raster(o.polys, G, M, 1); if (o.win) raster(o.win, G, V, 1);
  /* 땅결: 곳마다 번지는 빠르기가 달라 잉크 가장자리가 손가락처럼 갈라진다 */
  var n1 = lattice(sd, 32), n2 = lattice(sd + 77, 64), n3 = lattice(sd + 191, 64); for (y = 0; y < H; y++) for (x = 0; x < w; x++) { var u = x * h, v = y * h, s = n1(u / 2.4, v / 2.4) * .5 + n2(u / 1.1, v / 1.1) * .3 + n3(u / .5, v / .5) * .2; i = y * w + x; C[i] = h / ((M[i] ? 1 : SEA) * Math.exp((s - .5) * 2.1)); }
  function put(lon, lat, t) { var X = Math.floor((lon - G.x0) / G.dx), Y = Math.floor((lat - G.y0) / G.dy); if (X >= 0 && Y >= 0 && X < w && Y < H) { var j = Y * w + X; if (t < T[j]) T[j] = t; } }
  var dir = null, got = 0; if (path) { var t = 0; for (i = 1; i < path.length; i++) { var p = path[i - 1], q = path[i], d = Math.hypot((q[0] - p[0]) * cs, q[1] - p[1]), m = Math.max(2, Math.ceil(d / h * 2)); for (k = 0; k <= m; k++) put(mix(p[0], q[0], k / m), mix(p[1], q[1], k / m), t + d * k / m / ADV); t += d / ADV; } got = 1; var z = path[path.length - 1]; dir = [(z[0] - path[0][0]) * cs, z[1] - path[0][1]]; }
  /* 승전국과 맞닿은 국경. 진격로가 있으면 조금 늦게 스민다 */
  var late = path ? L * .10 : 0, bx = 0, by = 0, bn = 0; if (o.win) for (y = 1; y < H - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (M[i] && (V[i - 1] && !M[i - 1] || V[i + 1] && !M[i + 1] || V[i - w] && !M[i - w] || V[i + w] && !M[i + w])) { T[i] = Math.min(T[i], late); bx += x; by += y; bn++; got = 1; } }
  var mx = 0, my = 0, mn = 0; for (i = 0; i < N; i++) if (M[i]) { mx += i % w; my += Math.floor(i / w); mn++; } if (!mn) throw new Error('territory: 빈 땅 ' + o.id);
  if (!got) { var best = -1, bd = 1e9; for (i = 0; i < N; i++) if (M[i]) { var dd = Math.hypot(i % w - mx / mn, Math.floor(i / w) - my / mn); if (dd < bd) { bd = dd; best = i; } } T[best] = 0; }
  if (!dir) dir = bn ? [mx / mn - bx / bn, my / mn - by / bn] : [1, .3]; var dl = Math.hypot(dir[0], dir[1]) || 1; dir = [dir[0] / dl, dir[1] / dl];
  /* 아이코날 방정식을 네 방향으로 쓸며 푼다: 가장 먼저 닿는 시각 */
  function sweep(ax, bx2, sx, ay, by2, sy) { var ch = 0; for (var yy = ay; yy !== by2; yy += sy) for (var xx = ax; xx !== bx2; xx += sx) { var j = yy * w + xx, a = Math.min(xx ? T[j - 1] : 1e9, xx < w - 1 ? T[j + 1] : 1e9), c = Math.min(yy ? T[j - w] : 1e9, yy < H - 1 ? T[j + w] : 1e9), f = C[j], r = Math.abs(a - c) >= f ? Math.min(a, c) + f : (a + c + Math.sqrt(2 * f * f - (a - c) * (a - c))) / 2; if (r < T[j] - 1e-6) { ch = Math.max(ch, T[j] - r); T[j] = r; } } return ch; }
  for (k = 0; k < 12; k++) { var c0 = sweep(0, w, 1, 0, H, 1), c1 = sweep(w - 1, -1, -1, 0, H, 1), c2 = sweep(w - 1, -1, -1, H - 1, -1, -1), c3 = sweep(0, w, 1, H - 1, -1, -1); if (Math.max(c0, c1, c2, c3) < 1e-4) break; }
  /* 0~1 로 펴기: 먼 섬 하나 때문에 본토가 한꺼번에 지나가지 않게, 넓이 차례와 반씩 섞는다 */
  var hi = 0; for (i = 0; i < N; i++) if (M[i] && T[i] > hi) hi = T[i]; var B = 256, cdf = new Float32Array(B + 1); for (i = 0; i < N; i++) if (M[i]) cdf[Math.min(B, 1 + Math.floor(T[i] / hi * B * .99999))]++; for (i = 1; i <= B; i++) cdf[i] += cdf[i - 1];
  for (i = 0; i < N; i++) { var r0 = Math.min(1, T[i] / hi), q0 = r0 * B, q1 = Math.min(B - 1, Math.floor(q0)); T[i] = mix(r0, mix(cdf[q1], cdf[q1 + 1], q0 - q1) / mn, .5); }
  return { id: o.id, w: w, h: H, data: T, mask: M, box: [b[0], b[1], b[2] - b[0], b[3] - b[1]], uBox: [b[0], b[1], 1 / (b[2] - b[0]), 1 / (b[3] - b[1])], dir: dir, reach: L, seed: sd, cos: cs };
}
/* 격자에서 한 자리의 차례. 셰이더의 선형 보간과 같다 */
function when(F, lon, lat) { var x = cl((lon - F.box[0]) / F.box[2] * F.w - .5, 0, F.w - 1), y = cl((lat - F.box[1]) / F.box[3] * F.h - .5, 0, F.h - 1), i = Math.min(F.w - 2, Math.floor(x)), j = Math.min(F.h - 2, Math.floor(y)), a = j * F.w + i, D = F.data; return mix(mix(D[a], D[a + 1], x - i), mix(D[a + F.w], D[a + F.w + 1], x - i), y - j); }
/* 재 알갱이: 한 알에 여덟 수 [경도, 위도, T, 어긋남 | 크기, 수명, 좌우, 늦음]. 앞에서부터 몇 개만 그려도 고르게 남는다 */
function grains(F, n) {
  var R = rnd(F.seed + 5), a = new Float32Array(n * 8), c = [], i; for (i = 0; i < F.mask.length; i++) if (F.mask[i]) c.push(i);
  for (i = 0; i < n; i++) { var j = c[Math.floor(R() * c.length) % c.length], lon = F.box[0] + (j % F.w + R()) / F.w * F.box[2], lat = F.box[1] + (Math.floor(j / F.w) + R()) / F.h * F.box[3]; a.set([lon, lat, when(F, lon, lat), R(), R(), R(), R(), R()], i * 8); }
  return a;
}

/* ───── 셈 ───── 한 자리의 모습 { lose 남은 패전국 색, win 덮은 승전국 색 }. n 큰 얼룩, g 잔 알갱이(0~1). 셰이더의 tdMix 와 같은 식이며 시험이 이것을 쓴다 */
function look(T, k, tier, n, g) {
  if (k <= 0) return { lose: 1, win: 0 }; if (k >= 1) return { lose: 0, win: 1 }; n = n == null ? .5 : n; g = g == null ? .5 : g; var A = TIME.lose, W = TIME.win, Q = TIME.low;
  if (tier === 'low') return { lose: 1 - ss(0, 1, (k - Q.lose[0] - T * Q.lose[1]) / Q.lose[2]), win: ss(0, 1, (k - Q.win[0] - T * Q.win[1]) / Q.win[2]) };
  var x = (k - A.at - T * A.by - (n - .5) * A.jit) / A.dur, t = n * .45 + g * .55, y = (k - W.at - T * W.by - (n - .5) * W.jit) / W.dur; y += (g - .5) * .34 * (1 - ss(.5, 1, y));
  return { lose: 1 - ss(t - .10, t + .10, x * 1.24 - .12), win: ss(0, 1, y) };
}

/* ───── GLSL (ES 3.00) ───── */
function f(v) { var s = String(+(+v).toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; }
var A = TIME.lose, W = TIME.win, Q = TIME.low;
var NOISE = 'float tdH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' +
'float tdN(vec3 p){vec3 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(mix(tdH(i),tdH(i+vec3(1,0,0)),q.x),mix(tdH(i+vec3(0,1,0)),tdH(i+vec3(1,1,0)),q.x),q.y),mix(mix(tdH(i+vec3(0,0,1)),tdH(i+vec3(1,0,1)),q.x),mix(tdH(i+vec3(0,1,1)),tdH(i+vec3(1)),q.x),q.y),q.z);}\n' +
'float tdBlot(vec3 P){return tdN(P*64.)*.62+tdN(P*151.+7.)*.38;}\n';
/* uTdK = (k, 단계 1 low · 2 mid · 3 high, 재의 짙기, 0). 단계 0 이면 쓰지 않는다 */
var GLSL = 'uniform highp sampler2D uTdF;uniform vec4 uTdB,uTdK;\n' +
NOISE +
'float tdT(vec2 L){return texture(uTdF,(L-uTdB.xy)*uTdB.zw).r;}\n' +
/* 그 자리의 (남은 패전국 색, 덮은 승전국 색, 타는 가장자리, 젖은 가장자리) */
'vec4 tdAt(vec3 P,vec2 L,out float g){float k=uTdK.x,T=tdT(L);g=.5;' +
'if(uTdK.y<1.5)return vec4(1.-smoothstep(0.,1.,(k-' + f(Q.lose[0]) + '-T*' + f(Q.lose[1]) + ')/' + f(Q.lose[2]) + '),smoothstep(0.,1.,(k-' + f(Q.win[0]) + '-T*' + f(Q.win[1]) + ')/' + f(Q.win[2]) + '),0.,0.);' +
'float n=tdBlot(P),fw=length(fwidth(P));vec3 R=vec3(dot(P,vec3(.36,.48,-.8)),dot(P,vec3(-.8,.6,0.)),dot(P,vec3(.48,.64,.6)));g=mix(tdN(R*610.),.5,smoothstep(.0009,.0026,fw));g=g*.66+.34*mix(tdN(R*1500.+3.),.5,smoothstep(.0004,.0011,fw));' +
'float x=(k-' + f(A.at) + '-T*' + f(A.by) + '-(n-.5)*' + f(A.jit) + ')/' + f(A.dur) + ',t=n*.45+g*.55,z=x*1.24-.12,lose=1.-smoothstep(t-.10,t+.10,z);' +
'float y=(k-' + f(W.at) + '-T*' + f(W.by) + '-(n-.5)*' + f(W.jit) + ')/' + f(W.dur) + ',y1=y+(g-.5)*.34*(1.-smoothstep(.5,1.,y)),win=smoothstep(0.,1.,y1);' +
'win=max(win,.20*smoothstep(-' + f(W.lead / W.dur) + ',.1,y));' +
'return vec4(lose,win,4.*lose*(1.-lose)*step(.0001,x),exp(-pow((y1-.30)/.20,2.)));}\n' +
/* A 패전국 색과 불투명도, Z 승전국 것 → 섞은 색과 불투명도(곱하지 않은 값) */
'vec4 tdMix(vec3 P,vec2 L,vec4 A,vec4 Z){float g;vec4 q=tdAt(P,L,g);float lu=dot(A.rgb,vec3(.30,.55,.15)),ash=uTdK.z*(1.-q.x)*step(1.5,uTdK.y)+uTdK.z*.45*(1.-q.x)*(1.-step(1.5,uTdK.y));' +
'vec3 a=mix(A.rgb,vec3(lu)*vec3(1.16,1.08,.98),clamp(ash*1.25,0.,.92));a+=(A.rgb*.55+vec3(lu)*vec3(1.5,.62,.20))*q.z*uTdK.z*.26;' +
'vec3 v=vec3(lu)*vec3(1.02,.96,.88)*(.62+.76*g);float va=' + f(TIME.veil) + '*uTdK.z,ba=A.a*mix(va,1.,q.x);vec3 b=mix(v*va,a,q.x)/max(mix(va,1.,q.x),1e-4);' +
'vec3 z=Z.rgb*(1.-.24*q.w*step(1.5,uTdK.y));float al=ba*(1.-q.y)+Z.a*q.y;return vec4((b*ba*(1.-q.y)+z*Z.a*q.y)/max(al,1e-4),al);}\n';
/* 재 알갱이의 자리. tdMote 는 (경도, 위도, 땅에서의 높이, 나이 0~1)을 돌려준다. uTdW = (날리는 쪽 동, 북, 거리(도), 높이(지구 반지름)) */
/* P 는 그 알갱이가 떨어져 나온 땅의 자리. 땅의 색이 재가 되는 바로 그때 그 자리에서 떠오른다 */
var MOTE = 'uniform vec4 uTdK,uTdW;\n' + NOISE +
'vec4 tdMote(vec3 P,vec4 a,vec4 b){float born=' + f(A.at) + '+a.z*' + f(A.by) + '+(tdBlot(P)-.5)*' + f(A.jit) + '+' + f(A.dur) + '*(.22+.50*b.w),life=min(.13+.15*b.y,.985-born),t=(uTdK.x-born)/life;if(t<=0.||t>=1.)return vec4(a.xy,0.,-1.);' +
'float e=1.-(1.-t)*(1.-t),s=(b.z-.5)*2.;vec2 d=uTdW.xy*e*(.45+.75*b.x)+vec2(-uTdW.y,uTdW.x)*(s*.42*e+.13*sin(t*5.5+a.w*40.)*t);d*=uTdW.z*(.35+.65*b.w*b.w);return vec4(a.x+d.x/max(cos(radians(a.y)),.2),a.y+d.y,uTdW.w*(.25+.75*b.y)*(t*.55+.45*t*t),t);}\n' +
/* 알갱이의 크기 배수. 작은 재가 많고 큰 조각은 드물다 */
'float tdGrain(vec4 b){return .5+.85*b.x*b.x*b.x;}\n' +
'float tdFade(float t){return smoothstep(0.,.12,t)*pow(1.-t,1.25);}\n';

/* ───── 시계 ───── 자기 시간표가 없는 화면(One Earth)이 쓴다. rate 는 음수면 되감기다. 위치는 언제나 0~1, 그림은 위치로만 정해진다 */
function clock(o) {
  var c = { k: o.k || 0, rate: o.rate || 1, seconds: o.seconds || 4, playing: false,
    play: function (r) { if (r) c.rate = cl(r, -4, 4); if (c.rate > 0 && c.k >= 1) c.k = 0; if (c.rate < 0 && c.k <= 0) c.k = 1; c.playing = true; return c; }, pause: function () { c.playing = false; return c; }, seek: function (k) { c.k = cl(+k || 0, 0, 1); return c; },
    step: function (ms) { if (!c.playing) return false; c.k = cl(c.k + Math.min(120, ms) / 1000 / c.seconds * c.rate, 0, 1); if (c.rate > 0 ? c.k >= 1 : c.k <= 0) c.playing = false; return true; } };
  return c;
}

/* ───── WebGL2 에 올리기 ───── 전환 하나에 그림 한 장(R16F)과 알갱이 버퍼 하나. 한 번만 만들고 다시 올리지 않는다.
   unit 은 이 그림만 쓰는 자리. 올리는 동안 부르는 쪽이 묶어 둔 다른 그림을 밀어내면 그 장의 음영이 통째로 틀어진다 */
function upload(gl, F, n, unit) {
  var t = gl.createTexture(), b = null; gl.activeTexture(gl.TEXTURE0 + (unit || 0)); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, F.w, F.h, 0, gl.RED, gl.FLOAT, F.data);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
  if (n) { b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, grains(F, n), gl.STATIC_DRAW); }
  return { gl: gl, tex: t, buf: b, n: n || 0 };
}

var API = { version: VERSION, TIME: TIME, KINDS: KINDS, TIERS: TIERS, GLSL: GLSL, MOTE: MOTE, check: check, prog: prog, pick: pick, off: off, bake: bake, when: when, grains: grains, look: look, clock: clock, upload: upload };
root.USAN_TERRITORY = API;
/* 공통 엔진 이름으로도 부를 수 있다(living 과 같은 방식). 이미 있는 것은 지우지 않는다 */
var E = root.USAN_ENGINE = root.USAN_ENGINE || {}; if (!E.territory) E.territory = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
