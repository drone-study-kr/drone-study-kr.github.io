/* 우산노트 · USAN_MOTION v1.0 (2027-01-01) — 전편이 함께 쓰는 사람·말 움직임. three.js 에 기대지 않는다
   · 걸음의 위상은 시간이 아니라 '걸어간 거리'로 정한다: phase = 거리 ÷ gait.stride + phaseOffset. 디딘 발은 땅의 한 점에 박혀 있고, 그 점에 맞춰
     무릎·고관절·발목을 거꾸로 푼다(역운동학). 그래서 속도를 바꾸거나 되감아도 발이 미끄러지지 않는다
   · 단위 m, 앞 = +z, 위 = +y, +x = 왼쪽. 선 자세의 모형과 관절 자리(rig)를 주면 뼈마다 3×4 행렬을 돌려준다
   · duty 와 off 는 1/64 의 배수로 둔다. 구워 둔 64장의 이음매가 발을 떼고 디디는 순간과 겹쳐 캐시로 그려도 미끄러지지 않는다
   · 무리: gait.bake() 로 한 걸음을 64장 미리 계산해 텍스처 한 장에 담고(three.js 는 아래 three 묶음), 개체마다 위상과 비탈만 다르게 준다
   · 주인공: gait.pose(phase, { plant }) 로 발마다 실제 땅 높이를 준다. 길을 따라 걷는 사람은 walker() 가 대신 셈한다

   프리셋  humanWalk 걷기 · humanMarch 행군(무기를 든 팔은 몸통에 붙는다) · humanClimb 오르막(짧은 보폭, 높은 무릎, 지팡이를 땅에 짚는다) · horseGallop 질주(기수 포함)
   쓰기    var g = USAN_MOTION.make('humanMarch', { stride: 1.1 }, 관절 자리);
           g.pose(phase) → Float32Array(뼈 수×12) · g.bake(64) · g.foot(phase, 발) → { down, age, k } · g.landings(앞 위상, 지금 위상, 부를 함수) 착지 먼지·눈가루
           USAN_MOTION.offset(번호, 씨앗) 0~1 개체별 위상 · USAN_MOTION.clock() 실시간으로 도는 화면의 시계(한 장에 0.05초까지만 나아간다)
   뼈 차례  사람 14: 골반 몸통 머리 · 왼다리(허벅지 종아리 발) 오른다리 · 왼팔(위 아래) 오른팔 · 지팡이
            말  22: 몸 목 머리 꼬리1 꼬리2 · 왼앞(위 아래 발굽) 오른앞 · 왼뒤(넓적다리 정강이 발목뼈 발굽) 오른뒤 · 기수 망토1 망토2 */
(function (root) {
'use strict';
var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function lerp(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
/* 회전(3×3, 가로줄 우선). rx(+) 는 위를 앞으로, 아래로 뻗은 다리를 뒤로 보낸다. ry(+) 는 앞을 왼쪽(+x)으로, rz(+) 는 왼쪽(+x)을 위로 */
var ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function rx(a) { var c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
function ry(a) { var c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
function rz(a) { var c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
function mm(A, B) { var o = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; }
function mv(A, v) { return [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]]; }
function between(a, b) { /* a 방향을 b 방향으로 옮기는 가장 작은 회전 */
  a = norm(a); b = norm(b); var v = cross(a, b), c = dot(a, b); if (c < -.9999) return rx(PI); var k = 1 / (1 + c);
  return [v[0] * v[0] * k + c, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1], v[0] * v[1] * k + v[2], v[1] * v[1] * k + c, v[1] * v[2] * k - v[0], v[0] * v[2] * k - v[1], v[1] * v[2] * k + v[0], v[2] * v[2] * k + c];
}
/* 뼈 하나 = 회전 R 과 '선 자세의 p 가 q 로 간다' */
function bone(R, p, q) { return { R: R, t: sub(q, mv(R, p)) }; }
function at(B, p) { return add(mv(B.R, p), B.t); }

/* ═ 다리 풀기 ═ P 선 자세의 관절(위 → 아래), g 관절마다 굽는 몫(+ 뒤로 접힘, - 앞으로 접힘). 길이는 그대로 두고 굽힘 q 하나로 두 끝의 거리를 맞춘 뒤 통째로 겨눈다 */
function Chain(P, g) {
  var S = [], i; for (i = 1; i < P.length; i++) S.push(sub(P[i], P[i - 1])); this.P = P; this.S = S; this.g = g; var best = -1, q, d;
  for (q = -1.2; q <= .6; q += .01) { d = len(this.end(q)); if (d > best) { best = d; this.q0 = q; } } this.max = best; this.q1 = this.q0; for (q = this.q0; q < 2.7; q += .02) { d = len(this.end(q)); if (d > best + 1e-9) break; best = d; this.q1 = q; } this.min = best;
}
Chain.prototype.end = function (q) { var a = 0, o = [0, 0, 0]; for (var i = 0; i < this.S.length; i++) { if (i) a += this.g[i - 1] * q; o = add(o, mv(rx(a), this.S[i])); } return o; };
Chain.prototype.solve = function (from, to) {
  var T = sub(to, from), D = len(T), d = clamp(D, this.min + 1e-6, this.max * .99995), a = this.q0, b = this.q1, i, m; for (i = 0; i < 34; i++) { m = (a + b) / 2; if (len(this.end(m)) > d) a = m; else b = m; }
  var e = this.end(a), r = rx(Math.atan2(e[1], e[2]) - Math.atan2(T[1], T[2])), A = mm(between(mv(r, e), T), r), out = [], p = from, w = 0;
  for (i = 0; i < this.S.length; i++) { if (i) w += this.g[i - 1] * a; var R = mm(A, rx(w)); out.push(bone(R, this.P[i], p)); p = add(p, mv(R, this.S[i])); }
  out.miss = len(sub(p, to)); return out;
};

/* ═ 발의 한 걸음 ═ Φ 의 정수 부분이 몇 번째 디딤인지, 소수 부분이 디딤(0~duty)과 내딛기(duty~1)를 정한다. 내딛는 동안은 '땅에서의 자리'를 잇기 때문에 뗄 때와 디딜 때의 속도가 저절로 0 이 된다 */
function foot(G, i, phase, plant, F) {
  var X = phase + G.off[i], k = Math.floor(X + 1e-9), u = Math.max(0, X - k), b = G.duty, o = { k: k, down: u < b, u: u };
  function roll(t, a) { /* 땅에 닿은 발: 뒤꿈치로 닿고, 앞꿈치로 뗀다 */ var pv = a < 0 ? F.heel : F.ball; return bone(rx(a), pv, add(pv, t)); }
  if (o.down) { var v = u / b; return Object.assign(o, { bone: roll(plant(i, k, u, 0), -F.strike * (1 - ss(0, .16, v)) + F.push * ss(F.break_, 1, v)) }); }
  var s = (u - b) / (1 - b), e = s * s * s * (s * (s * 6 - 15) + 10), A = roll(plant(i, k, u, 0), F.push), B = roll(plant(i, k + 1, u, 1), -F.strike), p = lerp(at(A, F.ankle), at(B, F.ankle), mix(e, s * s * (3 - 2 * s), .5)), c = Math.pow(sin(PI * Math.pow(s, .86)), 1.25);
  p[1] += F.lift * c; var an = mix(F.push + F.curl * sin(PI * Math.min(1, s * 1.5)), -F.strike, ss(.12, .92, s)), q = bone(rx(an), F.ankle, p), low = Math.min(at(q, F.heel)[1], at(q, F.ball)[1]), g0 = mix(at(A, F.ball)[1], at(B, F.heel)[1], s); if (low < g0) { p[1] += g0 - low; q = bone(rx(an), F.ankle, p); } return Object.assign(o, { bone: q, s: s });
}
/* 평지의 디딤 자리: 몸이 나아간 만큼 뒤로 물러난다. next 1 이면 다음에 디딜 자리 */
function flat(G) { return function (i, k, u, next) { return [0, 0, G.stride * (G.duty / 2 - u + next)]; }; }
function softmin(L) { var k = 70, m = Math.min.apply(null, L), s = 0; L.forEach(function (v) { s += Math.exp(-k * (v - m)); }); return m - Math.log(s) / k; }
function put(out, i, B) { var R = B.R, t = B.t, o = i * 12; out[o] = R[0]; out[o + 1] = R[1]; out[o + 2] = R[2]; out[o + 3] = t[0]; out[o + 4] = R[3]; out[o + 5] = R[4]; out[o + 6] = R[5]; out[o + 7] = t[1]; out[o + 8] = R[6]; out[o + 9] = R[7]; out[o + 10] = R[8]; out[o + 11] = t[2]; }
function side(p, s) { return [p[0] * s, p[1], p[2]]; }

/* ═ 사람 ═ */
var MAN = { hip: [.085, .88, 0], knee: [.095, .50, .03], ankle: [.095, .095, -.01], heel: -.055, ball: .115, sole: .0, pelvis: [0, .93, 0], waist: [0, 1.02, 0], neck: [0, 1.46, 0], shoulder: [.195, 1.335, 0], elbow: [.25, 1.08, 0], hand: [.25, .84, .04], staff: null };
/* stride 두 걸음(한 바퀴)의 길이 m · duty 땅에 닿아 있는 몫 · lift 발을 드는 높이 · lean 윗몸 숙임 · bob 골반 바운스 · sway 좌우 체중 이동 · twist 골반 비틀기 · arm 팔 흔들기 · push 발을 뗄 때 뒤꿈치 각도 */
var HUMAN = {
  humanWalk:  { stride: 1.30, duty: .609375, lift: .055, lean: .045, bob: .016, sway: .022, twist: .085, roll: .050, arm: .42, arms: 'swing', push: .62, strike: .30, curl: .18, sink: .012 },
  humanMarch: { stride: 1.16, duty: .625, lift: .070, lean: .060, bob: .015, sway: .020, twist: .060, roll: .045, arm: 0, arms: 'hold', push: .55, strike: .22, curl: .15, sink: .014 },
  /* 구보: 두 발이 잠깐 함께 뜬다. 지도 위에서 빠르게 움직이는 부대가 쓴다 */
  humanRun: { run: 1, stride: 2.50, duty: .359375, lift: .17, lean: .190, bob: .028, sway: .014, twist: .110, roll: .030, arm: .80, arms: 'swing', push: .80, strike: .08, curl: .80, sink: .055 },
  humanClimb: { stride: .92, duty: .6875, lift: .150, lean: .215, bob: .020, sway: .040, twist: .075, roll: .070, arm: .30, arms: 'staff', push: .48, strike: .06, curl: .22, sink: .030, ahead: .20, staffDuty: .66 }
};
function Human(name, o, rig) {
  var G = this, r = G.rig = Object.assign({}, MAN, rig); Object.assign(G, HUMAN[name], o); G.name = name; G.kind = 'human'; G.bones = 14; G.feet = 2; G.off = [0, .5];
  G.leg = [1, -1].map(function (s) { return new Chain([side(r.hip, s), side(r.knee, s), side(r.ankle, s)], [1]); });
  G.F = [1, -1].map(function (s) { return { ankle: side(r.ankle, s), heel: [r.ankle[0] * s, r.sole, r.ankle[2] + r.heel], ball: [r.ankle[0] * s, r.sole, r.ankle[2] + r.ball], lift: G.lift, push: G.push, strike: G.strike, curl: G.curl, break_: .60 }; });
  G.flat = flat(G);
}
Human.prototype.pose = function (phase, o) {
  o = o || {}; var G = this, r = G.rig, out = o.out || new Float32Array(G.bones * 12), plant = o.plant || G.flat, f = [0, 1].map(function (i) { return foot(G, i, phase, plant, G.F[i]); }), c1 = cos(TAU * phase), m = cos(TAU * (phase - G.duty / 2)), lean = G.lean + (o.lean || 0);
  /* 골반: 디딘 다리 쪽으로 체중을 옮기고, 앞으로 나간 다리 쪽을 앞으로 비튼다 */
  var Rp = mm(ry(-G.twist * c1), mm(rz(G.roll * m), rx(lean * .25))), C = [r.pelvis[0] + G.sway * m, r.pelvis[1] - G.sink - G.bob * (G.run ? cos(2 * TAU * (phase - .19)) : cos(2 * TAU * (phase - .06))), r.pelvis[2] + lean * .10], top = [C[1]];
  [1, -1].forEach(function (s, i) { /* 두 다리가 모두 닿는 높이까지만 선다 */ var h = add(C, mv(Rp, sub(side(r.hip, s), r.pelvis))), a = at(f[i].bone, G.F[i].ankle), x = a[0] - h[0], z = a[2] - h[2], R = G.leg[i].max * .996; top.push(a[1] + Math.sqrt(Math.max(.01, R * R - x * x - z * z)) - h[1] + C[1]); });
  C[1] = softmin(top); var P = bone(Rp, r.pelvis, C); put(out, 0, P); G.miss = 0;
  [1, -1].forEach(function (s, i) { var L = G.leg[i].solve(at(P, side(r.hip, s)), at(f[i].bone, G.F[i].ankle)); put(out, 3 + i * 3, L[0]); put(out, 4 + i * 3, L[1]); put(out, 5 + i * 3, f[i].bone); if (f[i].down) G.miss = Math.max(G.miss, L.miss); });
  var Rt = mm(ry(G.twist * 1.1 * c1), mm(rx(lean + .012 * cos(2 * TAU * phase)), rz(-G.roll * .55 * m))), B = bone(Rt, r.waist, at(P, r.waist)); put(out, 1, B);
  put(out, 2, bone(mm(ry(G.twist * .25 * c1), rx(lean * .30)), r.neck, at(B, r.neck)));
  var st = G.arms === 'staff' && r.staff, hs = st ? (r.staff.hand[0] > 0 ? 1 : -1) : 0;
  [1, -1].forEach(function (s, i) {
    var sh = side(r.shoulder, s), el = st && s === hs ? r.staff.elbow : side(r.elbow, s), ha = st && s === hs ? r.staff.hand : side(r.hand, s), q = at(B, sh), b0, b1;
    if (st && s === hs) {
      /* 지팡이: 반대쪽 발과 함께 짚는다. 짚은 끝은 땅에 박혀 있고 손은 그 길이를 지킨다 */
      var tip = r.staff.tip, top_ = r.staff.hand, W = { off: [G.off[1 - i] + .02], duty: G.staffDuty, stride: G.stride }, X = phase + W.off[0], k = Math.floor(X + 1e-9), u = X - k, pl = o.plantStaff || function (k2, u2) { return [0, 0, G.stride * (W.duty / 2 - u2) + G.ahead + (k2 - k) * G.stride]; }, t0 = add(tip, pl(k, u)), e;
      if (u >= W.duty) { e = (u - W.duty) / (1 - W.duty); var t1 = add(tip, pl(k + 1, u)); t0 = lerp(t0, t1, e * e * (3 - 2 * e)); t0[1] += .13 * Math.pow(sin(PI * e), 1.2); }
      var L = len(sub(top_, tip)), hz = q[2] + .27 + clamp((t0[2] - q[2] - .2) * .30, -.16, .16), hx = mix(top_[0], t0[0], .25) + C[0], d2 = (hx - t0[0]) * (hx - t0[0]) + (hz - t0[2]) * (hz - t0[2]), H = [hx, t0[1] + Math.sqrt(Math.max(.05, L * L - d2)), hz], rch = len(sub(el, sh)) + len(sub(ha, el)), v = sub(H, q), d = len(v);
      if (d > rch * .99) { H = add(q, mul(v, rch * .99 / d)); } var l1 = len(sub(el, sh)), l2 = len(sub(ha, el)), dd = clamp(len(sub(H, q)), Math.abs(l1 - l2) + .01, l1 + l2 - .002), n = norm(sub(H, q)), ca = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), pole = norm(sub([.35 * s, -.9, -.45], mul(n, dot([.35 * s, -.9, -.45], n)))), E = add(q, add(mul(n, l1 * ca), mul(pole, l1 * Math.sqrt(1 - ca * ca))));
      b0 = bone(between(sub(el, sh), sub(E, q)), sh, q); b1 = bone(between(sub(ha, el), sub(H, E)), el, E); put(out, 13, bone(between(sub(top_, tip), sub(H, t0)), tip, t0)); G.grip = len(sub(at(bone(between(sub(top_, tip), sub(H, t0)), tip, t0), top_), H)); G.tip = t0; G.tipDown = u < W.duty;
    } else if (G.arms === 'hold') { b0 = b1 = B; } else {
      var a = G.arm * (s > 0 ? 1 : -1) * cos(TAU * (phase - .03)); b0 = bone(mm(Rt, rx(a - lean * .6)), sh, q); b1 = bone(mm(b0.R, rx(-(.22 + .30 * Math.max(0, -a / (G.arm || 1)) * G.arm / .42))), el, at(b0, el));
    }
    put(out, 9 + i * 2, b0); put(out, 10 + i * 2, b1);
  });
  if (!st) put(out, 13, B); return out;
};

/* ═ 말 ═ 왼앞 오른앞 왼뒤 오른뒤. 뒷발 둘 → 앞발 둘 → 네 발이 모두 뜨는 때(4박자) */
var HORSE = { front: [[.135, 1.10, .46], [.135, .66, .46], [.135, .186, .4775]], hind: [[.150, 1.16, -.60], [.150, .7765, -.4287], [.150, .4754, -.626], [.150, .1226, -.5545]], toeF: [.135, .012, .655], heelF: [.135, .012, .56], toeH: [.150, -.050, -.385], heelH: [.150, -.050, -.48],
  body: [0, 1.20, -.05], neck: [0, 1.32, .52], head: [0, 1.88, 1.06], tail: [0, 1.33, -.84], tail2: [0, 1.20, -1.22], seat: [0, 1.50, -.12], cape: [0, 2.02, -.20], cape2: [0, 1.86, -.62] };
var GALLOP = { horseGallop: { stride: 3.6, duty: .203125, off: [-.4375, -.546875, 0, -.125], lift: [.34, .26], bounce: .055, pitch: .070, nod: .110, sink: .045, tail: .30,  cape: .12, push: [.75, .80] },
  /* 네 박자 걷기: 왼뒤 → 왼앞 → 오른뒤 → 오른앞. 언제나 두 발이나 세 발이 땅에 있다 */
  horseWalk: { walk: 1, stride: 1.50, duty: .640625, off: [-.25, -.75, 0, -.5], lift: [.115, .085], bounce: .012, pitch: .012, nod: .060, sway: .020, sink: .010, tail: .05, cape: .03, push: [.42, .50], curl: [.62, .34] },
  /* 속보: 대각선 두 다리가 함께 나간다 */
  horseTrot: { walk: 1, stride: 2.30, duty: .40625, off: [-.5, 0, 0, -.5], lift: [.20, .15], bounce: .030, pitch: .010, nod: .030, sway: .008, sink: .030, tail: .14, cape: .05, push: [.60, .65], curl: [.80, .46] },
  /* 낙타: 한쪽 앞뒤 다리가 거의 함께 나간다 */
  camelWalk: { walk: 1, stride: 1.95, duty: .625, off: [-.09375, -.59375, 0, -.5], lift: [.13, .10], bounce: .016, pitch: .014, nod: .085, sway: .042, sink: .012, tail: .04, cape: .03, push: [.34, .42], curl: [.50, .30] } };
/* 네발짐승의 뼈대: q = [어깨높이 h, 몸 반길이 L, 몸통 반지름 b, 목, 코, 다리 굵기] */
function beast(q, cam) {
  var h = q[0], L = q[1], b = q[2], cy = h - b * .98, x = b * .56, f = L * .70, a = -L * .78, r = q[5], z1 = f + .018 + r * .5, z2 = a + .010 + r * .5;
  return { front: [[x, cy - b * .02, f], [x, h * .44, f + .016], [x, h * .085, f + .012]], hind: [[x, cy + b * .05, a + .03], [x, h * .60, a + .050], [x, h * .42, a - .055], [x, h * .085, a + .004]], toeF: [x, 0, z1 + r * 1.2], heelF: [x, 0, z1 - r * 1.2], toeH: [x, 0, z2 + r * 1.2], heelH: [x, 0, z2 - r * 1.2], body: [0, cy, 0], neck: cam ? [0, cy + .10, L * .80] : [0, cy + b * .35, L * .60], head: [0, h + q[3] - .03, (cam ? L * .80 : L * .78) + q[4] - .05], tail: [0, h - b * .25, -L * 1.03], tail2: [0, h * .62, -L * 1.08 - .07] };
}
function Horse(name, o, rig) {
  var G = this, r = G.rig = Object.assign({}, HORSE, rig); Object.assign(G, GALLOP[name], o); G.name = name; G.kind = 'horse'; G.bones = 22; G.feet = 4;
  G.leg = [1, -1, 1, -1].map(function (s, i) { return i < 2 ? new Chain(r.front.map(function (p) { return side(p, s); }), [1]) : new Chain(r.hind.map(function (p) { return side(p, s); }), [1, -1.12]); });
  G.F = [1, -1, 1, -1].map(function (s, i) { var h = i > 1; return { ankle: side(h ? r.hind[3] : r.front[2], s), heel: side(h ? r.heelH : r.heelF, s), ball: side(h ? r.toeH : r.toeF, s), lift: G.lift[h ? 1 : 0], push: G.push[h ? 1 : 0], strike: 0, curl: G.curl ? G.curl[h ? 1 : 0] : h ? .55 : .95, break_: .66 }; });
  G.flat = flat(G);
}
Horse.prototype.pose = function (phase, o) {
  o = o || {}; var G = this, r = G.rig, out = o.out || new Float32Array(G.bones * 12), plant = o.plant || G.flat, f = [0, 1, 2, 3].map(function (i) { return foot(G, i, phase, plant, G.F[i]); }), w = function (a) { return cos(TAU * (G.walk ? 2 : 1) * (phase - a)); }, w1 = function (a) { return cos(TAU * (phase - a)); };
  /* 몸통: 네 발이 뜬 때 가장 높고, 뒷발이 받을 때 앞이 들리고 앞발이 받을 때 앞이 숙는다 */
  var pitch = G.pitch * w(.60) + (o.lean || 0), R = mm(rx(pitch), G.walk ? mm(ry(.025 * w1(.30)), rz(-1.3 * G.sway * w1(.06))) : rz(.018 * w(.3))), C = [r.body[0] + (G.walk ? G.sway * w1(.06) : .012 * w(.2)), r.body[1] - G.sink + G.bounce * w(.88), r.body[2]], top = [C[1]], roots = [1, -1, 1, -1].map(function (s, i) { return side(i < 2 ? r.front[0] : r.hind[0], s); });
  roots.forEach(function (h, i) { var q = add(C, mv(R, sub(h, r.body))), a = at(f[i].bone, G.F[i].ankle), x = a[0] - q[0], z = a[2] - q[2], L = G.leg[i].max * .996, free = f[i].down ? 0 : .6 * ss(0, .22, Math.min(f[i].u - G.duty, 1 - f[i].u)); top.push(a[1] + Math.sqrt(Math.max(.02, L * L - x * x - z * z)) - q[1] + C[1] + free); });
  C[1] = softmin(top); var B = bone(R, r.body, C); put(out, 0, B); G.miss = 0;
  var slot = [5, 8, 11, 15]; roots.forEach(function (h, i) { var q = at(B, h), L = G.leg[i].solve(q, at(f[i].bone, G.F[i].ankle)), n = L.length; L.forEach(function (b, j) { put(out, slot[i] + j, b); }); /* 뜬 발굽은 다리 끝을 따라간다 */ var e = f[i].bone; if (L.miss > 1e-4) { var P = G.leg[i].P, last = at(L[n - 1], P[n]); e = bone(e.R, G.F[i].ankle, last); } put(out, slot[i] + n, e); if (f[i].down) G.miss = Math.max(G.miss, L.miss); });
  var Rn = rx(pitch * .35 + G.nod * w(.66)), N = bone(Rn, r.neck, at(B, r.neck)); put(out, 1, N); put(out, 2, bone(rx(pitch * .15 + G.nod * .35 * w(.74)), r.head, at(N, r.head)));
  var t1 = bone(mm(R, mm(ry(.07 * sin(TAU * (phase - .1))), rx(G.tail + .14 * w(.12)))), r.tail, at(B, r.tail)); put(out, 3, t1); put(out, 4, bone(mm(R, mm(ry(.16 * sin(TAU * (phase - .28))), rx(G.tail * 1.25 + .26 * w(.32)))), r.tail2, at(t1, r.tail2)));
  /* 기수: 허리로 말의 흔들림을 받아 낸다. 망토는 한 박자씩 늦는다 */
  var s0 = at(B, r.seat); s0[1] += .016 + .022 * w(.97); var S = bone(rx(pitch * .25 - .045 * w(.52)), r.seat, s0); put(out, 19, S); var c1 = bone(mm(S.R, mm(rz(.05 * w(.4)), rx(G.cape * w(.16)))), r.cape, at(S, r.cape)); put(out, 20, c1); put(out, 21, bone(mm(S.R, mm(rz(.10 * w(.62)), rx(G.cape * 1.9 * w(.38)))), r.cape2, at(c1, r.cape2)));
  return out;
};

/* ═ 사람과 말이 함께 쓰는 것 ═ */
[Human, Horse].forEach(function (K) {
  /* 발 i 의 지금: 디딘 중인지, 마지막으로 닿은 지 몇 바퀴 지났는지, 그 자리가 몸에서 얼마나 앞(+z)인지 */
  K.prototype.foot = function (phase, i) { var X = phase + this.off[i], k = Math.floor(X + 1e-9), u = X - k; return { k: k, down: u < this.duty, age: u, ahead: this.stride * (this.duty / 2 - u), x: (this.kind === 'human' ? this.rig.ankle[0] : i < 2 ? this.rig.front[0][0] : this.rig.hind[0][0]) * (i % 2 ? -1 : 1), z: this.F[i].ball[2] }; };
  /* 두 위상 사이에 새로 디딘 발마다 부른다: fn(발, 몇 번째 디딤, 얼마나 지났는지(바퀴)) */
  K.prototype.landings = function (a, b, fn) { for (var i = 0; i < this.feet; i++) for (var k = Math.floor(a + this.off[i]) + 1; k <= Math.floor(b + this.off[i]); k++) fn(i, k, b + this.off[i] - k); };
  K.prototype.bake = function (n) { n = n || 64; var w = this.bones * 3, d = new Float32Array(w * n * 4), m = 0; for (var i = 0; i < n; i++) { d.set(this.pose(i / n), i * w * 4); m = Math.max(m, this.miss); } return { data: d, width: w, height: n, bones: this.bones, miss: m }; };
});

/* ═ 길을 따라 걷는 사람 ═ P(거리) → { x, y, z, yaw } 땅 위의 길, H(x, z) → 땅 높이, yaw 는 앞(+z 기준)이 도는 각. 발과 지팡이가 실제 땅의 한 점에 박힌다 */
function walker(G, P, H, o) {
  o = o || {}; var S = o.scale || 1, L = G.stride * S, off0 = o.offset || 0, sink = o.sink || 0;
  function spot(d, x, z) { var q = P(d), c = cos(q.yaw), s = sin(q.yaw), X = q.x + (x * c + z * s) * S, Z = q.z + (-x * s + z * c) * S; return [X, H(X, Z) - sink, Z]; }
  return function (d) {
    var phase = d / L + off0, b = P(d), y = mix(H(b.x, b.z), (spot(d - L * .2, 0, 0)[1] + spot(d + L * .2, 0, 0)[1]) / 2, .6) - sink, c = cos(b.yaw), s = sin(b.yaw), g = clamp((spot(d + .6 * S, 0, 0)[1] - spot(d - .6 * S, 0, 0)[1]) / (1.2 * S), -1, 1);
    function local(w, r) { var X = (w[0] - b.x) / S, Z = (w[2] - b.z) / S; return [X * c - Z * s - r[0], (w[1] - y) / S - r[1], X * s + Z * c - r[2]]; }
    function plant(i, k) { var F = G.F[i], r = [F.ball[0], F.ball[1], (F.ball[2] + F.heel[2]) / 2]; return local(spot((k - G.off[i] + G.duty / 2 - off0) * L, r[0], r[2]), r); }
    var st = G.rig.staff, opp = st && (st.hand[0] > 0 ? 1 : 0);
    var M = G.pose(phase, { lean: clamp(g, -.5, .8) * (o.lean === undefined ? .28 : o.lean), plant: plant, plantStaff: st && function (k) { return local(spot((k - G.off[opp] - .02 + G.staffDuty / 2 - off0) * L + G.ahead * S, o.staffX === undefined ? st.tip[0] : o.staffX, st.tip[2]), st.tip); } });
    return { x: b.x, y: y, z: b.z, yaw: b.yaw, s: S, phase: phase, bones: M, slope: g, landed: function (i) { var f = G.foot(phase, i), r = G.F[i].ball; return { age: f.age, k: f.k, p: spot((f.k - G.off[i] + G.duty / 2 - off0) * L, r[0], r[2]) }; } };
  };
}

/* ═ 시계 ═ 진행률이 따로 없는 화면에서만 쓴다. 화면이 멈칫해도 한 장에 0.05초까지만 나아가 순간 이동을 막는다 */
function clock(max) { var t = 0, last = null; return { get t() { return t; }, pause: function () { last = null; }, tick: function (now, rate) { var dt = last == null ? 0 : clamp((now - last) / 1000, 0, max || .05) * (rate == null ? 1 : rate); last = now; t += dt; return dt; } }; }
function offset(i, seed) { var x = sin((i + 1) * 12.9898 + (seed || 0) * 78.233) * 43758.5453; return x - Math.floor(x); }

/* ═ 무리가 딛는 땅 ═ 땅 높이 함수를 칸마다 한 번만 재어 두고 사이를 잇는다. 병사 수백 명이 한 장에 세 번씩 묻기 때문이다 → at(x, z), slope(x, z, yaw, 반 걸음) */
function ground(H, o) {
  o = o || {}; var S = o.cell || .4, N = o.n || 512, h = N / 2, A = new Float32Array(N * N).fill(NaN);
  function g(i, j) { var k = i * N + j, v = A[k]; if (v !== v) v = A[k] = H((i - h) * S, (j - h) * S); return v; }
  function q(x, z) { var a = x / S + h, b = z / S + h, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i > N - 2 || j > N - 2) return H(x, z); a -= i; b -= j; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }
  return { at: q, slope: function (x, z, yaw, e) { var a = sin(yaw) * e, b = cos(yaw) * e; return clamp((q(x + a, z + b) - q(x - a, z - b)) / (2 * e), -.3, .3); } };
}

/* ═ three.js 연결 ═ 한 장의 텍스처를 모든 개체가 나눠 쓴다. 메시 속성 aBn(뼈 A, 뼈 B, B 의 몫), 개체 속성 aMo(위상, 비탈) */
var GLSL = 'attribute vec3 aBn;attribute vec2 aMo;uniform sampler2D uMo;uniform vec4 uMoP;mat3 moR;vec3 moT;\n' +
  'void moBone(float b,float w,int i,int j,float k){int x=int(b+.5)*3;vec4 a=mix(texelFetch(uMo,ivec2(x,i),0),texelFetch(uMo,ivec2(x,j),0),k)*w,c=mix(texelFetch(uMo,ivec2(x+1,i),0),texelFetch(uMo,ivec2(x+1,j),0),k)*w,d=mix(texelFetch(uMo,ivec2(x+2,i),0),texelFetch(uMo,ivec2(x+2,j),0),k)*w;moR+=mat3(a.x,c.x,d.x,a.y,c.y,d.y,a.z,c.z,d.z);moT+=vec3(a.w,c.w,d.w);}\n' +
  'void moSet(){float f=fract(aMo.x)*uMoP.x;int i=int(f),n=int(uMoP.x+.5),j=(i+1)%n;i=i%n;float k=fract(f);moR=mat3(0.);moT=vec3(0.);moBone(aBn.x,1.-aBn.z,i,j,k);if(aBn.z>.002)moBone(aBn.y,aBn.z,i,j,k);}\n' +
  'vec3 moPos(vec3 p){vec3 q=moR*p+moT;q.y+=aMo.y*q.z*(1.-smoothstep(uMoP.y,uMoP.z,q.y));return q;}\n';
var three = {
  glsl: GLSL,
  /* 구운 걸음 → { uMo, uMoP }. 말은 온몸이, 사람은 허리 아래만 비탈을 따른다 */
  uniforms: function (T, G, n) { var b = G.bake(n), t = new T.DataTexture(b.data, b.width, b.height, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return { uMo: { value: t }, uMoP: { value: new T.Vector4(b.height, G.kind === 'horse' ? 50 : .55, G.kind === 'horse' ? 60 : 1.05, 0) } }; },
  /* 꼭짓점 셰이더에 끼워 넣기 */
  patch: function (s, U) { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <beginnormal_vertex>', 'moSet();\nvec3 objectNormal=normalize(moR*normal);').replace('#include <begin_vertex>', (s.vertexShader.indexOf('#include <beginnormal_vertex>') < 0 ? 'moSet();\n' : '') + 'vec3 transformed=moPos(position);'); return s; },
  /* 가까운 인물의 디테일(울트라에서만 부른다): 천의 올과 주름 · 짐승의 털 · 역광 테두리 빛.
     한 화소가 몸의 몇 cm 인지를 재어 화면에서 크게 보이는 인물에만 켜지고, 작게 보이면 계산도 건너뛴다.
     조각 셰이더에 몸 위의 자리 vO(쉬는 자세의 좌표, m)가 있어야 한다. fur 1 이면 털 */
  detail: function (s, fur) { var f = s.fragmentShader, F = fur ? 1 : 0;
    f = f.replace('void main() {', 'float dtH(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\nfloat dtN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dtH(i),dtH(i+vec3(1,0,0)),f.x),mix(dtH(i+vec3(0,1,0)),dtH(i+vec3(1,1,0)),f.x),f.y),mix(mix(dtH(i+vec3(0,0,1)),dtH(i+vec3(1,0,1)),f.x),mix(dtH(i+vec3(0,1,1)),dtH(i+vec3(1,1,1)),f.x),f.y),f.z);}\nfloat dtK=0.,dtR=0.;\nvoid main() {');
    f = f.replace('#include <lights_physical_fragment>', '{float px=length(fwidth(vO));dtK=1.-smoothstep(.014,.036,px);dtR=1.-smoothstep(.030,.066,px);if(dtK>.004){' +
      (F ? 'float a=dtN(vO*vec3(95.,70.,16.)),b=dtN(vO*vec3(34.,30.,7.)+7.);float h=a*.55+b*.45;diffuseColor.rgb*=mix(1.,.66+.66*h,dtK);roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor-.16+.22*a,.2,1.),dtK);h*=.0052;'
         : 'float cl=step(.16,vO.y)*(1.-smoothstep(1.46,1.50,vO.y)),fo=dtN(vec3(vO.x*19.+sin(vO.y*5.)*.9,vO.y*3.1,vO.z*19.)),wv=(sin(vO.y*560.)*.5+.5)*(sin((vO.x+vO.z)*560.)*.5+.5)*(1.-smoothstep(.0022,.0050,px)),sp=dtN(vO*64.);float h=fo*.0125*cl+sp*.0010+wv*.0006*cl;diffuseColor.rgb*=mix(1.,mix(.86+.26*sp,(.70+.52*fo)*(.90+.22*wv),cl),dtK);roughnessFactor=mix(roughnessFactor,clamp(mix(.58,.96,cl)-.18*wv,.2,1.),dtK*.7*step(.6,roughnessFactor));') +
      'vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1),sc=length(sx)/max(length(dFdx(vO)),1e-6);de*=float(gl_FrontFacing)*2.-1.;vec3 gr=sign(de)*(dFdx(h)*sc*r1+dFdy(h)*sc*r2);normal=normalize(abs(de)*normal-gr*dtK);}}\n#include <lights_physical_fragment>');
    f = f.replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS>0\nif(dtR>.004){vec3 dv=normalize(vViewPosition),dl=directionalLights[0].direction;float fr=pow(1.-clamp(dot(normal,dv),0.,1.),2.6),bk=.22+.78*clamp(-dot(dv,dl)*.5+.5,0.,1.),sd=smoothstep(-.35,.45,dot(normal,dl));outgoingLight+=min(directionalLights[0].color,vec3(3.))*(.10+.90*diffuseColor.rgb)*fr*bk*sd*dtR*' + (F ? '1.15' : '1.0') + ';}\n#endif\n#include <opaque_fragment>');
    s.fragmentShader = f; return s; },
  /* 그림자도 같은 자세로 */
  depth: function (T, U) { var m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'moSet();\nvec3 transformed=moPos(position);').replace('#include <common>', '#include <common>\n' + GLSL); Object.assign(s.uniforms, U); }; m.customProgramCacheKey = function () { return 'usan-motion-depth'; }; return m; },
  /* 무리 하나에 개체 속성을 단다 → set(번호, 위상, 비탈) */
  instances: function (T, geo, n) { var a = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); a.setUsage(T.DynamicDrawUsage); geo.setAttribute('aMo', a); return { set: function (i, ph, sl) { a.array[i * 2] = ph - Math.floor(ph); a.array[i * 2 + 1] = sl || 0; }, done: function () { a.needsUpdate = true; } }; }
};

var api = { version: '1.2', presets: Object.assign({}, HUMAN, GALLOP), rigs: { man: MAN, horse: HORSE, beast: beast }, gaits: { human: Object.keys(HUMAN), horse: Object.keys(GALLOP) }, make: function (name, o, rig) { if (HUMAN[name]) return new Human(name, o, rig); if (GALLOP[name]) return new Horse(name, o, rig); throw new Error('USAN_MOTION: ' + name); }, walker: walker, ground: ground, clock: clock, offset: offset, three: three, math: { bone: bone, at: at, ss: ss, mix: mix, clamp: clamp } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.USAN_MOTION = api;
})(typeof window !== 'undefined' ? window : this);
