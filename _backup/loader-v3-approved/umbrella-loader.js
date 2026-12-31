/* 우산노트 로딩 화면
   var L = UmbrellaLoader.show(박스, {theme:'world'});    // 로딩 시작할 때. 0.3초 안에 끝나면 아무것도 안 뜬다
   L.setProgress(0.4);                                    // 실제 진행률이 있으면 (없어도 됨)
   L.finish().then(다음);                                  // 로딩 끝: 기다리지 않고 바로 다음 장면으로 넘어감
   좌표는 원본 영상(390×844)을 그대로 쓴다. 시간표의 숫자는 원본 영상의 프레임 번호(30fps)다. */
(function (root) {
'use strict';
var GOLD = '#F2C95E', GOLD_DEEP = '#C79C3C', GOLD_TIP = '#FFE9B4';
// bg: 가운데에서 바깥으로, STOPS 위치의 색
var STOPS = [0, 13, 18.5, 26, 35, 42, 54, 62, 68, 82];
var THEMES = {
  world:    {fill: '#56779B', rain: '#6FAAE2', bg: ['#253F5B','#233B55','#213952','#1F354C','#1B2F42','#182A3E','#152434','#132030','#121E2C','#101A27']},
  war:      {fill: '#A3625A', rain: '#EC7468', bg: ['#612E28','#5B2B25','#562923','#4F2620','#47221D','#411F1A','#371A17','#331815','#2F1612','#281210']},
  religion: {fill: '#84709A', rain: '#B492DC', bg: ['#47385A','#433554','#40314F','#3B2C49','#332941','#30243B','#271F32','#241D2F','#211A2A','#1D1725']},
  economy:  {fill: '#5C8468', rain: '#6FBE8C', bg: ['#2A4932','#27442F','#25402D','#213C29','#1E3524','#1B2F23','#18291D','#15251A','#132319','#111F16']},
  science:  {fill: '#46858C', rain: '#4FBAC6', bg: ['#194B4F','#18464A','#174346','#153D41','#13363A','#113134','#0E2A2D','#0D2529','#0B2325','#0A1F21']},
  art:      {fill: '#9A7B45', rain: '#F3B242', bg: ['#563F16','#523B14','#4A3511','#3E2F0F','#38280C','#31240C','#2A1E0A','#271C0B','#251A09','#1F1608']}
};
// 0과 1의 모양. 기기 글꼴에 따라 달라지지 않게 외곽선으로 그린다
var GLYPH = [
 'M-.061 .001Q-.061 -.025 -.043 -.042Q-.026 -.06 0 -.06Q.026 -.06 .043 -.042Q.061 -.025 .061 .001Q.061 .027 .043 .044Q.026 .062 0 .062Q-.026 .062 -.043 .044Q-.061 .027 -.061 .001ZM0 -.255Q-.05 -.255 -.073 -.194Q-.096 -.133 -.096 .001Q-.096 .135 -.073 .196Q-.05 .257 0 .257Q.05 .257 .073 .196Q.096 .135 .096 .001Q.096 -.133 .073 -.194Q.05 -.255 0 -.255ZM-.241 .001Q-.241 -.188 -.181 -.283Q-.121 -.377 0 -.377Q.121 -.377 .181 -.283Q.241 -.189 .241 .001Q.241 .191 .181 .285Q.121 .379 0 .379Q-.121 .379 -.181 .285Q-.241 .19 -.241 .001Z',
 'M-.209 .238H-.048V-.235L-.198 -.198V-.328L-.047 -.364H.092V.238H.253V.365H-.209Z'
];
// 시간표 [프레임, 값]
var K = {
  dy:    [[1,30],[2,26],[4,15],[5,8],[6,4],[7,1],[8,0],[10,0],[11,2],[12,5],[13,9],[14.5,3],[16,-5],[17,-10],[18,-12],[19,-12],[20.5,-11],[22,-8],[23,-4],[24,0]],
  alpha: [[1,0],[2,.7],[4,.9],[5,1]],
  half:  [[1,9],[10,9],[11,8.2],[12,7.2],[13,11.3],[14,22],[15,31],[16,42.3],[17,56.3],[18,59.3],[19,58.3],[20.5,56],[22,54.2],[23,53.7]],
  tilt:  [[19,0],[20,3.5],[22,5.3],[23,2.7],[24,-1.1],[25,-2.1],[26.5,-2.2],[28,0],[29.5,1.1],[31,0],[33,-.5],[35,0]],
  hand:  [[17,0],[18,.1],[19,.35],[20.5,.5],[22,.78],[24,1]],
  ringR: [[16.4,64],[17,72],[18,83],[19,94],[20,99],[22,104],[24,107]],
  ringA: [[16.4,.6],[17,.58],[18,.52],[19,.42],[20,.32],[22,.17],[24,0]],
  bar:   [[0,.03],[1,.045],[11,.129],[21,.212],[31,.295],[41,.364],[51,.417],[61,.477],[71,.523],[81,.561],[91,.598],[101,.629],[121,.682],[141,.727],[161,.758],[181,.788],[201,.818],[221,.841],[241,.85],[600,.93],[1800,.97]]
};
// 우산이 펴지는 순간 흩어지는 숫자: 숫자, 크기, 처음 x·y, 0.233초 뒤 x·y (원본 영상에서 잰 위치)
var BURST = [[1,15,186,305,179,256],[0,12,164,327,147,288],[0,12,171,325,154,290],[0,12,187,325,179,298],[1,12,214,327,228,296],[0,9,231,327,254,273],[1,11,237,338,258,311],
  [0,12,252,342,300,303],[1,10,259,350,315,319],[0,12,268,369,326,357],[0,10,274,381,334,376],[1,14,269,390,308,406],[0,9,266,394,303,414],[1,10,267,397,307,421],
  [1,11,149,336,114,297],[0,12,142,342,115,315],[1,10,135,352,101,325],[0,12,109,356,68,333],[0,12,123,361,69,354],[0,11,120,372,63,354],[1,11,118,376,58,372],[0,12,120,387,83,389]];
var NOTES = {
  ko: ['작품을 준비하고 있어요', '평소보다 조금 오래 걸리고 있어요'],
  en: ['Preparing your exhibit', 'This is taking a little longer than usual']
};
var OPEN = 15.8 / 30, G = 200, TICK0 = 1, TICK = .5, SKIP = 300, FADE = 250;

function key(k, x) {
  if (x <= k[0][0]) return k[0][1];
  for (var i = 1; i < k.length; i++) if (x < k[i][0]) { var a = k[i-1], b = k[i]; return a[1] + (b[1]-a[1]) * (x-a[0]) / (b[0]-a[0]); }
  return k[k.length-1][1];
}
function mount(el, opt) {
  opt = opt || {};
  var th = THEMES[opt.theme] || THEMES.world, seed = opt.seed || (Math.random() * 1e9 | 0) + 1;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function R(a, b) { return a + (b - a) * rnd(); }
  var box = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d');
  box.setAttribute('role', 'progressbar'); box.setAttribute('aria-label', '불러오는 중');
  box.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 80% at 50% 43.2%,' +
    th.bg.map(function (v, i) { return v + ' ' + STOPS[i] + '%'; }).join(',') + ')';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  box.appendChild(cv); el.appendChild(box);
  var note = null, said = 0, waited = opt.waited || 0, say = opt.notes === false ? null : opt.notes || NOTES[(opt.lang || document.documentElement.lang || 'ko').slice(0,2)] || NOTES.en;
  if (say) {
    note = document.createElement('div'); note.setAttribute('role', 'status');
    note.style.cssText = 'position:absolute;left:24px;right:24px;text-align:center;color:#fff;opacity:0;transition:opacity .4s;font:500 14px/1.5 Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all';
    box.appendChild(note);
  }
  function guide() {                                                               // 3초부터 진행 안내, 5초부터 지연 안내
    if (!note || doneAt !== null) return;
    var n = t + waited >= 5 ? 2 : t + waited >= 3 ? 1 : 0; note.style.top = (oy + 503*s) + 'px';
    if (n !== said) { said = n; note.textContent = say[n-1]; note.style.opacity = '.78'; }
  }

  var glyph = GLYPH.map(function (d) { return new Path2D(d); });
  var W = 0, H = 0, s = 1, ox = 0, oy = 0, x0, x1, y0, y1;       // 화면 크기와 원본 좌표 사이의 변환
  var t, drops, rings, bits, burst, burstDone, real = null, doneAt = null, raf = 0, last = 0, dead = false, paused = false;

  function size() {
    var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false;
    var d = Math.min(root.devicePixelRatio || 1, 3);
    if (cv.width !== Math.round(w*d) || cv.height !== Math.round(h*d)) { cv.width = Math.round(w*d); cv.height = Math.round(h*d); }
    W = w; H = h; s = Math.min(w/390, h/800); ox = w/2 - 195*s; oy = h*.4633 - 391*s;
    x0 = -ox/s; x1 = (w-ox)/s; y0 = -oy/s; y1 = (h-oy)/s; cv._d = d; return true;
  }
  function newDrop(first) {
    var z = Math.pow(rnd(), 1.7), hh = y1 - y0, land = y0 + hh * R(.05, .97);
    return {g: rnd() < .5 ? 0 : 1, z: z, x: R(x0+4, x1-4), y: first ? R(y0-20, land) : y0 - R(10, 150), land: land,
      f: 11 + 6.5*z, v: 105 + 100*z, tail: 18 + 24*z, a: .4 + .58*z};
  }
  function reset() {
    t = 0; rings = []; bits = []; burst = []; burstDone = false; doneAt = null; drops = [];
    var n = Math.round(56 * Math.min(4, (x1-x0)*(y1-y0) / (390*844))); while (n--) drops.push(newDrop(true));
  }
  // 우산 윗면의 높이. 우산 밖이면 null
  function roof(x) {
    var fr = t*30+1, hw = key(K.half, fr), b = 398.5 - .42*(hw-53.7), u = (x-195)/(hw+5); if (Math.abs(u) >= 1) return null;
    return key(K.dy, fr) + b - (b-340.6) * Math.sqrt(1-u*u);
  }
  function spray(x, y, a, n) { while (n--) bits.push({x: x+R(-3,3), y: y, vx: R(-32,32), vy: R(-62,-22), r: R(.6,1.1), a: a, t: 0, life: R(.22,.42)}); }
  function step(dt) {
    t += dt;
    if (!burstDone && t >= OPEN) {
      burstDone = true;
      BURST.forEach(function (q) { burst.push({g: q[0], f: q[1]+1.6, front: true, x: q[2], y: q[3], vx: (q[4]-q[2])/.233, vy: (q[5]-q[3])/.233 - .5*G*.233, r: 0, w: (q[4]<q[2]?-1:1)*R(1.6,4.2), a: .95, t: 0, life: R(.85,1.2)}); });
      for (var i = 0; i < 14; i++) { var an = R(Math.PI, 2*Math.PI), sp = R(70,170); bits.push({x: 195+62*Math.cos(an), y: 390+60*Math.sin(an), vx: sp*Math.cos(an), vy: sp*Math.sin(an), r: R(.7,1.3), a: .8, t: 0, life: R(.35,.7)}); }
      for (var k = 0; k < drops.length; k++) if (drops[k].y > 385 && drops[k].y < 520 && Math.abs(drops[k].x-195) < 50) drops[k].land = Math.min(drops[k].land, drops[k].y + R(0,25));   // 우산 밑의 비는 그친다
    }
    for (var k = 0; k < drops.length; k++) {
      var d = drops[k], was = d.y; d.y += d.v*dt;
      var top = t > OPEN - .1 ? roof(d.x) : null;
      if (top !== null && was + d.f*.36 <= top + 6 && d.y + d.f*.36 >= top) {      // 우산에 맞고 튕김
        var side = d.x < 195 ? -1 : 1, off = Math.abs(d.x-195)/58;
        burst.push({g: d.g, f: d.f, x: d.x, y: top - d.f*.36, vx: side*(16+R(18,34)*off+R(0,14)), vy: -R(38,72), r: 0, w: side*R(1.6,4.5), a: d.a, t: 0, life: R(.5,.75)});
        spray(d.x, top-1, d.a, 3); drops[k] = newDrop();
      } else if (d.y >= d.land) {                                                  // 바닥에 닿아 물결이 됨
        rings.push({x: d.x, y: d.land + d.f*.3, m: 9+9*d.z, a: .5+.45*d.z, t: 0, life: .6+.2*d.z});
        spray(d.x, d.land, d.a*.9, 2); drops[k] = newDrop();
      }
    }
    function age(o) { o.t += dt; return o.t < o.life; }
    function fly(o) { o.vy += G*dt; o.x += o.vx*dt; o.y += o.vy*dt; if (o.w) o.r += o.w*dt; return age(o); }
    rings = rings.filter(age); bits = bits.filter(fly); burst = burst.filter(fly);
  }
  function digit(g, x, y, f, r, a) {
    c.save(); c.globalAlpha = a; c.translate(x, y); if (r) c.rotate(r); c.scale(f, f); c.fill(glyph[g]); c.restore();
  }
  function handAngle() {
    var n = Math.floor((t-TICK0)/TICK) + 1, base, u;
    if (n < 1) base = 0; else { u = Math.min(1, ((t-TICK0) % TICK)/.09) - 1; base = 30 * (n - 1 + (1 + 2.7*u*u*u + 1.7*u*u)); }   // 딱, 하고 살짝 넘었다 멈춤
    if (doneAt !== null) { u = Math.min(1, (t-doneAt)/.1); var from = 30*Math.max(0, Math.floor((doneAt-TICK0)/TICK)+1), to = Math.ceil(from/360)*360; base = from + (to-from)*(1-Math.pow(1-u,3)); }
    return base * Math.PI/180;
  }
  function progress() {
    var p = real === null ? key(K.bar, t*30+1) : real;
    if (doneAt !== null) p += (1-p) * Math.min(1, (t-doneAt)/.1);
    return Math.max(0, Math.min(1, p));
  }
  function draw() {
    var d = cv._d, fr = t*30+1, i, o, g;
    c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height); c.setTransform(d*s,0,0,d*s,d*ox,d*oy);
    var fade = Math.min(1, t/.08); c.fillStyle = c.strokeStyle = th.rain; c.lineCap = 'round'; c.lineJoin = 'round';
    for (i = 0; i < rings.length; i++) {
      o = rings[i]; var u = o.t/o.life, rx = 2.5 + (o.m-2.5)*(1-Math.pow(1-u,1.7));
      c.globalAlpha = o.a*(1-u)*fade; c.lineWidth = 1.3; c.beginPath(); c.ellipse(o.x,o.y,rx,rx*.33,0,0,7); c.stroke();
      if (u < .5) { c.globalAlpha *= .6; c.beginPath(); c.ellipse(o.x,o.y,rx*.55,rx*.18,0,0,7); c.stroke(); }
    }
    for (i = 0; i < drops.length; i++) {                                           // 꼬리를 끌며 떨어지는 숫자
      o = drops[i]; if (o.y < y0-14) continue;
      var bot = o.y - o.f*.4; g = c.createLinearGradient(0, bot-o.tail, 0, bot); g.addColorStop(0, th.rain+'00'); g.addColorStop(.55, th.rain+'66'); g.addColorStop(1, th.rain+'d8');
      c.globalAlpha = o.a*fade; c.fillStyle = g; var w = 1.1+.7*o.z; c.fillRect(o.x-w/2, bot-o.tail, w, o.tail);
      c.fillStyle = th.rain; digit(o.g, o.x, o.y, o.f, 0, o.a*fade);
    }
    if (fr > 16.4 && fr < 24) { c.globalAlpha = key(K.ringA, fr); c.lineWidth = 1.6; c.beginPath(); c.arc(195,390,key(K.ringR, fr),Math.PI,2*Math.PI); c.stroke(); }
    for (i = 0; i < bits.length; i++) { o = bits[i]; c.globalAlpha = o.a*(1-o.t/o.life); c.beginPath(); c.arc(o.x,o.y,o.r,0,7); c.fill(); }
    numbers(false); umbrella(fr);                                                  // 튕긴 숫자는 우산 뒤, 펴질 때 흩어지는 숫자는 앞
    c.fillStyle = th.rain;
    numbers(true);
    // 진행 막대
    var p = progress(); g = c.createLinearGradient(129,0,261,0); g.addColorStop(0, GOLD+'48'); g.addColorStop(.9, GOLD+'40'); g.addColorStop(1, GOLD+'00');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(129,486,132,1.9);
    g = c.createLinearGradient(129,0,129+132*p,0); g.addColorStop(0, GOLD_DEEP); g.addColorStop(.7, GOLD); g.addColorStop(1, GOLD_TIP);
    c.fillStyle = g; c.fillRect(129,486,132*p,1.9);
    box.setAttribute('aria-valuenow', Math.round(p*100));
  }
  function numbers(front) { burst.forEach(function (o) { if (!!o.front === front) digit(o.g, o.x, o.y, o.f, o.r, o.a*Math.min(1, 1.25*(1-o.t/o.life))); }); }
  function umbrella(fr) {
    var hw = key(K.half, fr), b = 398.5 - .42*(hw-53.7), top = 345.4, h = b-top, e = .5523, i, w = hw/2;
    c.save(); c.globalAlpha = key(K.alpha, fr);
    c.translate(195, 420 + key(K.dy, fr)); c.rotate(key(K.tilt, fr)*Math.PI/180); c.translate(0,-420);
    function canopy() {
      c.beginPath(); c.moveTo(-hw,b); c.bezierCurveTo(-hw,b-h*e,-hw*e,top,0,top); c.bezierCurveTo(hw*e,top,hw,b-h*e,hw,b);
      for (i = 0; i < 4; i++) { var a = hw-w*i; c.bezierCurveTo(a-w*.32,b-7.8,a-w*.68,b-7.8,a-w,b); }
      c.closePath();
    }
    canopy(); c.fillStyle = th.fill; c.fill();
    var ha = key(K.hand, fr);                                                      // 시계: 긴 침만 딱딱 움직인다
    if (ha > 0) {
      var al = c.globalAlpha; c.globalAlpha = al*ha; c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = 8.2;
      var an = handAngle(), L = 16.8; c.beginPath(); c.moveTo(13.9,380.6); c.lineTo(0,373.4); c.lineTo(L*Math.sin(an), 373.4-L*Math.cos(an)); c.stroke();
      c.beginPath(); c.arc(0,373.4,5.4,0,7); c.fill();
      if (doneAt !== null) {                                                       // 로딩 완료: 금색 시계가 은은하게 한 번 빛남
        var gl = Math.sin(Math.PI*Math.min(1, (t-doneAt)/(FADE/1000+.03))), gr = c.createRadialGradient(0,373.4,3,0,373.4,42);
        gr.addColorStop(0, GOLD_TIP+'d0'); gr.addColorStop(.45, GOLD+'70'); gr.addColorStop(1, GOLD+'00');
        c.save(); canopy(); c.clip(); c.globalAlpha = al*ha*gl; c.fillStyle = gr; c.fillRect(-50,325,100,90); c.restore();
        c.globalAlpha = al*ha*gl; c.strokeStyle = c.fillStyle = '#FFF6DC'; c.lineWidth = 6.4; c.beginPath(); c.moveTo(13.9,380.6); c.lineTo(0,373.4); c.lineTo(L*Math.sin(an), 373.4-L*Math.cos(an)); c.stroke();
      }
      c.globalAlpha = al;
    }
    c.strokeStyle = '#fff'; c.lineWidth = 9.6; canopy(); c.stroke();
    c.beginPath(); c.moveTo(0,337.2); c.lineTo(0,346); c.moveTo(0,b-1); c.lineTo(0,431.2); c.arc(-13.35,431.2,13.35,0,Math.PI); c.stroke();
    c.restore();
  }
  function frame(now) {
    if (dead || paused) return; raf = requestAnimationFrame(frame);
    var dt = last ? Math.min(.05, (now-last)/1000) : 0; last = now;
    var ow = W, oh = H; if (!size()) return; if (!drops || Math.abs(ow-W) > 60*s || (oh && Math.abs(oh-H) > 200*s && !t)) reset();
    step(dt); draw(); guide();
  }
  if (size()) reset();
  if (opt.still) { if (drops) { while (t < opt.still) step(1/60); draw(); } paused = true; } else raf = requestAnimationFrame(frame);

  return {
    el: box,
    setProgress: function (p) { real = Math.max(real || 0, Math.min(1, p)); },
    // 막대 완성, 긴 침 12시, 시계 빛남이 모두 사라지는 0.25초 안에 겹쳐서, 로딩을 더 붙잡지 않는다
    finish: function () {
      if (doneAt === null && !dead) { doneAt = t || 0; if (note) note.style.opacity = '0'; box.style.transition = 'opacity '+FADE+'ms cubic-bezier(.6,0,.9,.45)'; box.style.opacity = '0'; box.style.pointerEvents = 'none'; }
      var me = this; return new Promise(function (ok) { setTimeout(function () { me.destroy(); ok(); }, FADE); });
    },
    pause: function () { paused = true; cancelAnimationFrame(raf); },
    resume: function () { if (paused && !dead) { paused = false; last = 0; raf = requestAnimationFrame(frame); } },
    seek: function (to) { this.pause(); if (size()) { if (!drops || to < t) reset(); while (t < to - 1e-6) step(Math.min(1/60, to-t)); draw(); } },
    time: function () { return t || 0; },
    destroy: function () { dead = true; cancelAnimationFrame(raf); if (box.parentNode) box.parentNode.removeChild(box); }
  };
}
// 0.3초 안에 끝나는 로딩에는 화면을 아예 띄우지 않는다
function show(el, opt) {
  opt = opt || {}; var l = null, p = null, over = false;
  var id = setTimeout(function () { var o = {}; for (var k in opt) o[k] = opt[k]; o.waited = SKIP/1000; l = mount(el, o); if (p !== null) l.setProgress(p); if (opt.onShow) opt.onShow(); }, SKIP);
  return {
    setProgress: function (v) { p = v; if (l) l.setProgress(v); },
    finish: function () { if (over) return Promise.resolve(); over = true; clearTimeout(id); return l ? l.finish() : Promise.resolve(); },
    destroy: function () { over = true; clearTimeout(id); if (l) l.destroy(); }
  };
}
root.UmbrellaLoader = {show: show, mount: mount, themes: THEMES, gold: GOLD};
})(window);
