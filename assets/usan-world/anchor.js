/* 우산노트 · USAN_ANCHOR v1.0 (2027-01-02) — 이름표·모형·이동체의 좌표 안정성. 전편이 이 파일 하나를 쓴다(규격 L01~L05)
   · 앵커(땅 위의 실제 좌표와 그 위에 선 모형)와 글자(이름표)를 나눈다. 겹침을 피해 움직이는 것은 글자뿐이고, 앵커와 모형은 1px 도 비키지 않는다
   · 한 프레임은 frame() 으로 연다. 카메라를 옮긴 바로 다음, 그리기 전에 한 번 부른다. 같은 프레임의 모형·핀·이름표는 모두 같은 번호(id)를 쓴다
     on(fn) 에 건 일은 frame() 안에서, after(fn) 에 건 일은 핀과 이름표를 다 놓은 뒤 done() 에서 돈다. 모형을 따로 도는 rAF 로 그리면 이름표보다 한 장 늦거나 빠르다
   · 이름표는 앵커에서 잰 자리(offset)만 기억한다. 자리가 바뀌면 글자만 미끄러진다(한 장에 STEP px 이하)
   · 좌우는 장면마다 한 번 정하면 그 장면이 끝날 때까지 바꾸지 않는다. 막히면 같은 쪽의 위아래, 그다음 바로 위·아래(가운데)로 가고, 그래도 없으면 숨는다
   · 더 나은 자리가 생겨도 HYS(20px) 넘게 좋아질 때만 옮기고, 숨었던 이름은 잠깐(BACK 초) 지나 여유가 있을 때 돌아온다
   · 화면에 쓸 때는 css(x, y) 를 쓴다: translate3d, 소수 그대로. 정수로 반올림하거나 transform 에 transition 을 걸지 않는다 */
(function (root) {
'use strict';
if (root.USAN_ANCHOR) return;
var HYS = 20, VMAX = 540, STEP = 18, TAU = .09, BACK = .25, EDGE = 3;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function now() { return root.performance && performance.now ? performance.now() : Date.now(); }

/* ═ 프레임 ═ */
var F = { id: 0, cam: '', t: 0, dt: .016, busy: false }, SUB = [], END = [], PRE = [];
function run(L) { for (var i = 0; i < L.length; i++) try { L[i](F.id, F.dt); } catch (e) { if (root.console) console.warn('[anchor]', e); } }
/* cam: 이 프레임을 그리는 카메라를 적은 글자(경도·위도·거리·화면 크기). 기록에 함께 남아 모두 같은 카메라로 그렸는지 검사한다 */
function frame(cam) {
  if (F.busy) return F.id; F.cam = cam || ''; var t = now(); F.dt = F.t ? cl((t - F.t) / 1000, 0, .1) : .016;   /* 같은 순간에 다시 그리면 0: 글자가 더 미끄러지지 않는다 */ F.t = t; F.id++; F.busy = true;
  if (root.__ANCHORLOG) root.__ANCHORLOG.length = 0;
  run(SUB); F.busy = false; return F.id;
}
function done() { if (!F.busy) run(END); }
/* 카메라를 직접 움직이는 연출은 before(fn) 에 건다. 지구본이 프레임을 열기 직전에 돌아, 연출과 지구본이 같은 카메라로 그려진다 */
function lead() { run(PRE); }
/* 검사용 기록(평소에는 아무것도 하지 않는다). kind: pin 핀 · model 모형 · label 이름표 · ship 배. x,y 는 그린 자리, ax,ay 는 앵커의 화면 자리 */
var quiet = false;
function note(kind, key, o) { var L = root.__ANCHORLOG; if (!L || quiet) return; o.f = o.f || F.id; o.c = F.cam; o.k = kind; o.key = key; L.push(o); }

/* ═ 이름표 자리 ═
   layer().begin(장면 열쇠, 폭, 높이, 움직이는 중인가) 로 프레임을 열고 이름마다 put() 을 부른다.
   seats: [[rx, ry, side], …] 앵커에서 글자의 가까운 모서리까지(rx)와 글자 가운데 높이까지(ry). side 1 오른쪽 · -1 왼쪽 · 0 위아래(가운데)
   bad(r, pad): 네모 r 을 pad 만큼 넓혀도 비어 있는지. cost(r, n): 자리의 나쁨(px). 없으면 적은 차례가 곧 좋은 차례다
   돌려주는 값: 보일 네모 {x, y, w, h, side, tx, ty} 또는 null(숨김). tx,ty 는 미끄러지기를 마친 자리 */
function Layer() { this.m = {}; this.sig = null; this.W = this.H = 0; this.moving = false; this.busy = false; this.wait = false; this.f = 0; }
Layer.prototype = {
  begin: function (sig, W, H, moving) { if (sig !== this.sig) { this.sig = sig; this.m = {}; this.wait = false; } this.W = W; this.H = H; this.moving = !!moving; if (!moving) this.wait = false; this.busy = false; if (this.f !== F.id) { this.f = F.id; this.dt = F.dt; } else this.dt = 0; return this; },
  /* 장면이 막 바뀌어 아직 아무 이름도 앉히지 않았는가 */ fresh: function (sig) { return sig !== this.sig; },
  /* 도착할 카메라로 한 번 앉혀 본 뒤 부른다: 고른 자리와 좌우는 기억하고, 글자는 지금 화면에서 새로 나타나게 한다 */
  seat: function () { for (var k in this.m) { var q = this.m[k]; if (q.vis !== undefined) { q.vis = false; q.hid = -1e9; q.lock = 0; } } this.wait = true; },   /* 좌우는 실제로 화면에 나온 때부터 잠근다 */
  lock: function (key) { var q = this.m[key]; return q ? q.lock : 0; },
  drop: function (key) { var q = this.m[key]; if (q && q.vis) { q.vis = false; q.hid = F.t; } },
  put: function (key, P, w, h, seats, bad, cost, again, free) {
    var S = this, q = S.m[key] || (S.m[key] = { lock: 0, n: -1, al: 0, x: 0, y: 0, vis: false, hid: -1e9 }), W = S.W, H = S.H, n, r, best = -1, bc = 1e9, br = null, cur = null, cc = 0;
    function at(k) { var s = seats[k], x = P.x + s[0] - (s[2] > 0 ? 0 : s[2] < 0 ? w : w / 2), y = P.y + s[1] - h / 2;
      /* 가운데 자리는 화면 끝에서 안쪽으로 밀어 잘리지 않게 한다. 앵커에서 떨어져 나가지는 않는다 */
      if (!s[2]) { var m = Math.max(0, w / 2 - 8); x += cl(cl(x, EDGE + 1, Math.max(EDGE + 1, W - w - EDGE - 1)) - x, -m, m); } return { x: x, y: y, w: w, h: h }; }
    if (S.wait && !q.vis && !free) return null;                                 /* 새 장면으로 날아가는 동안에는 지금 이야기하는 이름만 보인다. 나머지는 도착한 화면에서 자리를 정해 나온다 */
    function can(k) { var a = seats[k] && seats[k][2]; return seats[k] && (!a || !q.lock || a === q.lock); }
    if (q.vis && can(q.n)) { r = at(q.n); if (!bad(r, 0)) { cur = r; cc = cost ? cost(r, q.n) : q.n; } }
    /* 멎은 화면에서 자리가 막히면 미끄러지지 않는다. 잠깐 숨었다가 빈 자리에서 나온다(멈춘 뒤의 떨림 0) */
    if (q.vis && !cur && !S.moving) { S.drop(key); if (free) q.hid = F.t - BACK * 700; return null; }
    if (!cur && !q.vis && can(q.n) && q.hid < 0) { r = at(q.n); if (!bad(r, 0)) { cur = r; cc = cost ? cost(r, q.n) : q.n; } }   /* 미리 앉혀 본 자리가 비었으면 그대로 */
    if (!cur || again && cost && S.moving) {                                   /* 멎은 화면에서는 막히지 않는 한 옮기지 않는다 */
      var back = !q.vis, pad = back && S.moving && !free ? 6 : 0;
      if (!(back && F.t - q.hid < BACK * 1000)) for (n = 0; n < seats.length; n++) {
        if (!can(n)) continue; r = at(n); if (bad(r, pad) || back && S.moving && !free && (r.x < HYS || r.x + w > W - HYS)) continue;
        var c = cost ? cost(r, n) : n; if (c < bc) { bc = c; best = n; br = r; if (!cost) break; } }
      if (cur && (best < 0 || best === q.n || cc - bc <= HYS)) best = -1;      /* 20px 넘게 나아질 때만 옮긴다 */
      if (best < 0) { if (!cur) { S.drop(key); if (q.hid < 0) q.hid = F.t - 1e6; return null; } br = cur; best = q.n; }
    } else { br = cur; best = q.n; }
    var al = seats[best][2], rx = br.x - P.x + (al > 0 ? 0 : al < 0 ? w : w / 2), ry = br.y - P.y + h / 2;
    if (!q.vis) { q.x = rx; q.y = ry; q.vis = true; }                           /* 새로 나타날 때는 제자리에서 */
    else {
      if (al !== q.al) q.x += (q.al - al) * w / 2;                              /* 재는 모서리가 바뀌어도 글자는 그 자리 */
      var dx = rx - q.x, dy = ry - q.y, d = Math.hypot(dx, dy), k = S.dt ? 1 - Math.exp(-S.dt / TAU) : 0, v = S.moving ? Math.min(Math.max(d * k, 120 * S.dt), VMAX * S.dt, STEP) : Math.min(STEP, STEP * 60 * S.dt);   /* 지도가 멎으면 남은 길을 서둘러 마친다. 멀리 남았으면 잠깐 숨었다가 새 자리에서 나온다 */
      if (!S.moving && S.dt && d > STEP * 4) { S.drop(key); if (free) q.hid = F.t - BACK * 700; return null; }
      if (d < .05) { q.x = rx; q.y = ry; } else { if (v > d || d - v < .05) v = d; q.x += dx * v / d; q.y += dy * v / d; S.busy = true; }
    }
    q.al = al; q.n = best; if (al) q.lock = al;
    return { x: P.x + q.x - (al > 0 ? 0 : al < 0 ? w : w / 2), y: P.y + q.y - h / 2, w: w, h: h, side: al, n: best, tx: br.x, ty: br.y };
  }
};
/* 핀 둘레의 자리: 가까운 순서로 겹마다 열두 방향. c = [cos, sin, 거리] 묶음을 put() 이 쓰는 꼴로 바꾼다 */
function ring(C, h) { return C.map(function (c) { return [c[0] * c[2], c[1] * c[2] + (c[1] > .8 ? h / 2 : c[1] < -.8 ? -h / 2 : c[1] * h * .35), c[0] > .3 ? 1 : c[0] < -.3 ? -1 : 0]; }); }

/* ═ 이어지는 값 ═ 배의 크기처럼 목표가 계단으로 바뀌어도 한 장에 rate(초당 비율)보다 빨리 변하지 않는다 */
function Glide() { this.m = {}; }
Glide.prototype = {
  /* down 을 주면 줄어들 때는 그 빠르기로 곧장 따라간다(뭍에 걸치기 전에 줄어야 하는 배). 한 장에 11% 를 넘지 않는다 */
  get: function (key, to, rate, dt, snap, down) { var q = this.m[key]; if (q == null || snap) return this.m[key] = to; if (down && to < q) return this.m[key] = Math.max(to, q * (1 - Math.min(.11, down * dt))); var k = 1 - Math.exp(-dt / .18), m = rate * dt * Math.max(Math.abs(q), 1e-6), d = cl((to - q) * k, -m, m); return this.m[key] = Math.abs(to - q) < Math.abs(to) * 5e-4 ? to : q + d; },
  /* 두 값(자리)을 함께. vmax 는 초당 px */
  move: function (key, x, y, vmax, dt, snap) { var q = this.m[key]; if (!q || snap) return this.m[key] = [x, y]; var dx = x - q[0], dy = y - q[1], d = Math.hypot(dx, dy), v = Math.min(d * (1 - Math.exp(-dt / .16)), vmax * dt); if (d < .05) return this.m[key] = [x, y]; return this.m[key] = [q[0] + dx * v / d, q[1] + dy * v / d]; },
  drop: function (key) { delete this.m[key]; }
};
function css(x, y) { return 'translate3d(' + x.toFixed(3) + 'px,' + y.toFixed(3) + 'px,0)'; }

root.USAN_ANCHOR = { version: '1.0', HYS: HYS, STEP: STEP, frame: frame, on: function (f) { SUB.push(f); }, after: function (f) { END.push(f); }, done: done, before: function (f) { PRE.push(f); }, lead: lead, note: note, mute: function (v) { quiet = !!v; }, layer: function () { return new Layer(); }, glide: function () { return new Glide(); }, ring: ring, css: css,
  get id() { return F.id; }, get cam() { return F.cam; }, get dt() { return F.dt; }, get at() { return F.t; }, get subs() { return SUB.length; } };
})(window);
