/* 우산노트 · USAN_WORLD 이야기 무대 v1.0 (2027-01-02) — 이야기 작품에 Story FPV 와 밤의 서재를 얹는 연결부. 작품 이름과 장면 번호는 적지 않는다
   · 기본은 늘 원래 카메라다. 켜기 전에는 view() 가 null 을 돌려주어 그림이 1픽셀도 달라지지 않는다
   · Story FPV   재생을 시작하면 [FPV ON / OFF] 단추가 4초 보였다가 사라진다. 화면을 누르거나 ⚙ 를 펼치면 다시 나온다. ⚙ 패널에도 같은 스위치가 있다. 고른 값은 저장하지 않는다
   · 밤의 서재   ⚙ 패널에서 15·30·45·60분을 고르면 시작한다. 원래 이야기는 멈춰 두고(시각 그대로) 한 자리를 아주 느리게 돈다. 시간이 다 되면 그림과 소리가 함께 잦아들고 검은 화면으로 남는다.
                  추천 카드, 퀴즈, 안내를 띄우지 않는다. 화면을 벗어나면 끝난다(돌아와도 스스로 다시 재생하지 않는다)
   · 15초 루프   주소에 ?story=loop. 세로 9:16 한 칸에 처음과 끝이 이어지는 길을 되풀이한다. &clean=1 이면 서명 없는 편집용 원본. loopAt(초) 로 한 장씩 뽑는다
   작품이 할 일  ① 엔진이 한 장 그릴 때마다 USAN_STORY.view(초) 를 부르고 돌려받은 구도를 쓴다  ② USAN_STORY.work({…}) 한 번
     work({ preset, path 길 자료 주소, engine() → { time, playing, pause(), play(), redraw(), camera(초), subject(초), flow(초), aspect, sounding(), sound() },
            fit(화면 비) → 거리 배수, after(초, 원래 구도, 엔진) → 길이 끝난 뒤의 구도, scene(구도) 작품이 더한 물건을 켜고 끔 }) */
(function (w, d) {
'use strict';
var C = w.USAN_CAMERA, q = new URLSearchParams(location.search), root = d.documentElement, CALM = matchMedia('(prefers-reduced-motion: reduce)'), LOOP = q.get('story') === 'loop', CLEAN = q.get('clean') === '1';
if (!C || w.USAN_STORY) return;
var SHOW = 4000;   /* 단추가 보이는 시간(ms) */
var LG = ['ko', 'en', 'ja', 'zh-tw', 'zh-cn'], TX = {
  fpv: ['스토리 FPV', 'Story FPV', 'ストーリーFPV', '故事 FPV', '故事 FPV'], fpvA: ['스토리 FPV 카메라', 'Story FPV camera', 'ストーリーFPVカメラ', '故事 FPV 鏡頭', '故事 FPV 镜头'],
  night: ['밤의 서재', 'Night Library', '夜の書斎', '夜間書房', '夜间书房'], nightN: ['어둡고 느린 화면. 시간이 되면 조용히 꺼집니다', 'Dim and slow. Fades out when the time is up', '暗くゆっくり。時間になると静かに消えます', '昏暗而緩慢，時間一到便靜靜淡出', '昏暗而缓慢，时间一到便静静淡出'],
  min: ['{n}분', '{n} min', '{n}分', '{n}分鐘', '{n}分钟'], left: ['{n}분 남음', '{n} min left', '残り{n}分', '剩餘{n}分鐘', '剩余{n}分钟'], light: ['밝기', 'Brightness', '明るさ', '亮度', '亮度'], dn: ['어둡게', 'Dimmer', '暗く', '調暗', '调暗'], up: ['밝게', 'Brighter', '明るく', '調亮', '调亮'],
  snd: ['현장음', 'Ambience', '環境音', '環境音', '环境音'], end: ['끝내기', 'End', '終了', '結束', '结束'] };
function li() { var l = (root.lang || 'ko').toLowerCase(), i = LG.indexOf(l); return i >= 0 ? i : /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 3 : 4) : Math.max(0, LG.indexOf(l.slice(0, 2))); }
function T(k, n) { return TX[k][li()].replace('{n}', n); }
function el(t, c, h) { var e = d.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; if (t === 'button') e.type = 'button'; return e; }
function now() { return performance.now(); }

var K = null, E = null, cam = {}, pre = null, ready = false, on = false, mixk = 0, from = 0, t0 = 0, raf = 0, warm = null, night = null, loop = LOOP ? { t: 0, hold: false, s: 0 } : null;

/* ═ 1. 한 장의 구도 ═ */
var flow = { dt: .5, key: 0, A: null };
function fit() { return K.fit ? K.fit(E.aspect) : 1; }
function fpvAt(t) {
  var P = cam.fpv, F = fit(), o = { fit: F, calm: CALM.matches, subAt: E.subject }, a, b, k;
  if (t <= P.t1 - 12 || !K.after) return P.at(t, o); b = K.after(t, E.camera(t), E); if (!CALM.matches) C.float(b, t, P.limits); if (t >= P.t1) return b;
  k = C.ss(P.t1 - 12, P.t1, t); a = P.at(t, o); return C.blend(a, b, k);
}
/* 물속 알갱이는 카메라가 아니라 바다에 머물러야 한다. 원래 길과 같은 셈으로 지나온 만큼을 더해 둔다. 필요한 곳까지만 이어 셈한다 */
function flowAt(t) {
  var F = flow, k = E.aspect; if (!F.A || F.key !== k) { F.key = k; F.A = [[0, 0, 0]]; F.q = fpvAt(0); } var n = t / F.dt, i = Math.floor(n), x;
  while (F.A.length < i + 2) { var z = fpvAt(F.A.length * F.dt), m = (F.q.D + z.D) / 2, p = F.A[F.A.length - 1]; F.A.push([p[0] + (z.x - F.q.x) / m / 3.6, p[1] + (z.y - F.q.y) / m / 1.9, p[2] + (z.z - F.q.z) / m / 3]); F.q = z; }
  x = n - i; return [0, 1, 2].map(function (j) { return C.mix(F.A[i][j], F.A[i + 1][j], x); });
}
function pack(z, more) { var o = Object.assign({ cam: z, roll: z.roll || 0, lens: z.lens || 1 }, more); if (K.scene) K.scene(z, o); return o; }
function still() { if (K && K.scene) K.scene(null, {}); return null; }
function view(t) {
  if (!ready) return null;
  if (loop) { var P = cam.loop, u = loop.t, z = P.at(u, { fit: 1, calm: CALM.matches, subAt: function () { return E.subject(loop.world + u); } }); return pack(z, { t: loop.world + u, veil: z.veil || 0, full: z.m, flow: null }); }
  if (night) { var nz = cam.night.at(night.run), ns = E.subject(night.t); nz.x += ns.x; nz.y += ns.y; nz.z += ns.z; return pack(nz, { t: night.t, drift: night.run * .7 }); }
  if (mixk <= 0) return still();
  var a = E.camera(t), b = fpvAt(t), k = C.ss(0, 1, mixk), f = E.flow(t), g = flowAt(t), c = C.blend(a, b, k); c.on = k;
  return pack(c, { flow: f.map(function (v, j) { var s = g[j] - v; return v + (k >= 1 ? s : (s - Math.round(s)) * k); }) });
}
/* 현장음: null 이면 작품이 하던 대로. 밤에는 갑자기 나는 소리(거품, 불똥)를 빼고 천천히 커지고 작아진다 */
function sound(t) { if (loop) return [t, false, 0, true]; return night ? [night.t, !night.over, night.gain, true] : null; }

/* ═ 2. Story FPV 켜고 끄기 ═ */
function tick() { raf = 0; var n = now(), dt = n - t0, more = false; t0 = n;
  if (mixk !== (on ? 1 : 0)) { mixk = CALM.matches ? (on ? 1 : 0) : C.cl(mixk + (on ? 1 : -1) * Math.min(dt, 120) / 1e3 / ((pre.cameras.fpv.blend || 2.5)), 0, 1); E.redraw(); more = true; }
  if (loop && !loop.hold && !d.hidden) { loop.t = (loop.t + Math.min(dt, 120) / 1e3) % cam.loop.t1; E.redraw(); more = true; }
  if (night) { step(dt / 1e3); more = true; }
  if (more) kick(); }
function kick() { if (!raf) { raf = requestAnimationFrame(tick); } }
function go() { if (!raf) t0 = now(); kick(); }
function fpv(v) { if (!ready || loop || night) return on; if (v === undefined) return on; on = !!v; paint(); go(); return on; }

/* ═ 3. 단추 ═ */
var css = el('style'); css.id = 'usan-story-css'; css.textContent =
'#usnFpv{position:fixed;z-index:4;left:max(12px,env(safe-area-inset-left));top:calc(56px + env(safe-area-inset-top));height:44px;padding:0;border:0;background:none;color:#EADFC8;font:600 13px/1 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .6s,visibility 0s .6s;touch-action:manipulation}' +
'#usnFpv.on{opacity:1;visibility:visible;transition:opacity .25s}#usnFpv>span{display:flex;align-items:center;gap:8px;height:34px;padding:0 5px 0 12px;border:1px solid var(--st-c,#46858C);border-radius:999px;background:rgba(6,18,30,.82)}' +
'#usnFpv i{font-style:normal;padding:6px 9px;border-radius:999px;opacity:.55}#usnFpv[aria-checked=true] .y,#usnFpv[aria-checked=false] .n{background:var(--st-c,#46858C);color:#fff;opacity:1}#usnFpv:active{opacity:.78}#usnFpv:focus-visible{outline:2px solid #F1D9A0;outline-offset:0;border-radius:999px}' +
'html.st-night body>header,html.st-night body>footer,html.st-night #uwb,html.st-loop body>header,html.st-loop body>footer,html.st-loop #uwb,html.st-night :is(#card,#cover,#labels,.usn-capbar),html.st-loop :is(#card,#cover,#labels,.usn-capbar){visibility:hidden!important;pointer-events:none!important}' +
'html:is(.st-night,.st-loop) body :is(#card,#cover,#labels,#toast) *{visibility:hidden!important}' +
'html.st-loop{--st-w:min(100vw,calc(100vh*9/16));--st-h:min(100vh,calc(100vw*16/9))}@supports(height:100dvh){html.st-loop{--st-w:min(100vw,calc(100dvh*9/16));--st-h:min(100dvh,calc(100vw*16/9))}}html.st-loop #stage{inset:auto;left:calc((100vw - var(--st-w))/2);top:calc((100% - var(--st-h))/2);width:var(--st-w);height:var(--st-h)}html.st-loop:not(#_)>body{height:100%!important}html.st-loop:not(#_) #stage #gl{height:100%!important}' +
/* 공용 셸은 서명 자리만큼 body 를 줄인다. 덮개는 그 아래까지 내려야 화면 끝까지 어두워진다 */
'#usnNight{position:fixed;inset:0 0 -60px;z-index:20;background:#000;cursor:default;touch-action:manipulation}#usnNight[hidden]{display:none}#usnNight .nb{position:absolute;left:50%;bottom:calc(124px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 6px;box-sizing:border-box;width:max-content;max-width:calc(100% - 24px);padding:6px 10px;border:1px solid rgba(217,181,110,.22);border-radius:12px;background:#05090f;color:#8F8468;font:500 14px/1.3 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;opacity:0;visibility:hidden;transition:opacity 1s,visibility 0s 1s}' +
'#usnNight .nb.on{opacity:1;visibility:visible;transition:opacity .5s}#usnNight .nb>span{padding:0 6px;white-space:nowrap;font-variant-numeric:tabular-nums}#usnNight button{min-width:44px;min-height:44px;padding:0 10px;border:0;border-radius:8px;background:none;color:#A89A78;font:inherit;white-space:nowrap;cursor:pointer}#usnNight button:active{opacity:.78}#usnNight button:disabled{opacity:.4}#usnNight button[aria-pressed=true]{color:#CDB98A}#usnNight .nl{display:flex;align-items:center}#usnNight .nl b{min-width:38px;font-weight:500;text-align:center}#usnNight button:focus-visible{outline:1px solid #8F8468}' +
'@media(prefers-reduced-motion:reduce){#usnFpv,#usnFpv.on,#usnNight .nb,#usnNight .nb.on{transition:none}}';
var chip = null, hide = 0, born = 0, row = null, nrow = null, paints = [];
function paint() { paints.forEach(function (f) { f(); }); }
function gearOpen() { return !!d.querySelector('#uwb .uwb-box.is-open'); }
/* 좁은 화면에서는 펼친 ⚙ 상자가 단추 자리까지 내려온다. 상자 안에 같은 스위치가 있으므로 단추는 물러났다가 상자를 접으면 다시 나온다 */
function under() { var b = d.querySelector('#uwb .uwb-box.is-open'); if (!b) return false; var p = b.getBoundingClientRect(), r = chip.getBoundingClientRect(); return p.left < r.right + 4 && p.right > r.left && p.top < r.bottom && p.bottom > r.top; }
function show() { if (!chip || night || loop || root.classList.contains('usn-lock') || under()) return; if (!chip.classList.contains('on')) born = now(); chip.classList.add('on'); clearTimeout(hide); hide = setTimeout(function () { if (chip.matches(':focus-visible') || root.classList.contains('usl')) { show(); return; } chip.classList.remove('on'); }, SHOW); }
function build() {
  chip = el('button', '', '<span>FPV<span><i class="y">ON</i><i class="n">OFF</i></span></span>'); chip.id = 'usnFpv'; chip.setAttribute('role', 'switch'); chip.addEventListener('click', function (e) { e.stopPropagation(); if (e.detail && now() - born < 400) return; fpv(!on); show(); });   /* 숨은 단추 자리를 누른 손가락은 불러내기만 한다 */
  paints.push(function () { chip.setAttribute('aria-checked', on ? 'true' : 'false'); chip.setAttribute('aria-label', T('fpvA')); }); d.body.appendChild(chip);
  d.addEventListener('pointerdown', function () { show(); }, { capture: true, passive: true });
  /* 재생을 시작한 순간과 ⚙ 를 펼친 순간 */
  var was = false, gear = false; setInterval(function () { var p = !!E.playing && !root.classList.contains('usl'), g = gearOpen(); if (p && !was || g !== gear) show(); if (g && chip.classList.contains('on') && under()) chip.classList.remove('on'); was = p; gear = g; }, 200);
  rows(0);
}
/* ⚙ 패널의 줄. 공용 셸이 만든 상자(.usn-opts)에 같은 모양으로 두 줄을 더한다 */
function rows(n) {
  var box = d.querySelector('#uwb .usn-opts') || d.querySelector('.usn-opts'); if (!box || !box.querySelector('[data-o="gfx"]')) { if (n < 100) setTimeout(rows, 200, n + 1); return; }
  var next = box.querySelector('[data-o="cap"]') || box.querySelector('.usn-ends'), s = el('button', 'usn-sw', '<i></i>'), g = el('div', 'usn-seg');
  row = el('div', 'usn-row usn-r2', '<b></b>'); row.setAttribute('data-o', 'fpv'); s.setAttribute('role', 'switch'); s.addEventListener('click', function (e) { e.stopPropagation(); fpv(!on); show(); }); row.appendChild(s);
  paints.push(function () { row.firstChild.textContent = T('fpv'); s.setAttribute('aria-checked', on ? 'true' : 'false'); s.setAttribute('aria-label', T('fpvA')); });
  nrow = el('div', 'usn-row', '<b></b>'); nrow.setAttribute('data-o', 'night'); g.setAttribute('role', 'group');
  pre.cameras['night-library'].timers.forEach(function (m) { var b = el('button'); b.setAttribute('data-min', m); b.addEventListener('click', function (e) { e.stopPropagation(); start(m); }); g.appendChild(b); paints.push(function () { b.textContent = T('min', m); b.setAttribute('aria-label', T('night') + ' ' + T('min', m)); }); });
  var note = el('small'); nrow.appendChild(g); nrow.appendChild(note); paints.push(function () { nrow.firstChild.textContent = T('night'); note.textContent = T('nightN'); g.setAttribute('aria-label', T('night')); });
  box.insertBefore(row, next); box.insertBefore(nrow, next); paint();
}

/* ═ 4. 밤의 서재 ═ */
var V = null, bar = null, barT = 0, parts = {};
function wake(v) { try { if (v) { if (navigator.wakeLock && !warm) warm = navigator.wakeLock.request('screen').catch(function () { warm = null; return null; }); } else if (warm) { var x = warm; warm = null; x.then(function (l) { if (l) l.release(); }); } } catch (e) {} }
function screen() {
  V = el('div'); V.id = 'usnNight'; V.hidden = true; V.setAttribute('role', 'dialog'); V.setAttribute('data-usn-modal', 'night'); bar = el('div', 'nb'); V.appendChild(bar);
  function b(k, fn) { var x = el('button'); x.addEventListener('click', function (e) { e.stopPropagation(); fn(); peek(); paint(); }); parts[k] = x; return x; }
  var L = el('div', 'nl'), val = el('b'); L.appendChild(b('dn', function () { light(-.03); })); L.appendChild(val); L.appendChild(b('up', function () { light(.03); })); parts.dn.textContent = '−'; parts.up.textContent = '+';
  var left = el('span'); bar.appendChild(left); bar.appendChild(L); bar.appendChild(b('snd', function () { if (!E.sounding()) night.gain = 0; E.sound(); })); var x = b('end', function () { stop(); }); x.setAttribute('data-usn-close', ''); bar.appendChild(x);
  paints.push(function () { if (!night) return; var R = cam.night.limits.light; V.setAttribute('aria-label', T('night')); left.textContent = T('left', Math.max(0, Math.ceil((night.len - night.run) / 60))); val.textContent = Math.round(night.light * 100) + '%'; val.setAttribute('aria-label', T('light')); parts.dn.setAttribute('aria-label', T('dn')); parts.up.setAttribute('aria-label', T('up')); parts.dn.disabled = night.light <= R[0] + .001; parts.up.disabled = night.light >= R[1] - .001; parts.snd.textContent = T('snd'); parts.snd.setAttribute('aria-pressed', E.sounding() ? 'true' : 'false'); x.textContent = T('end'); });
  V.addEventListener('click', function () { if (night && night.over) stop(); else peek(); }); d.body.appendChild(V);
  d.addEventListener('visibilitychange', function () { if (d.hidden && night) stop(); });
}
function light(k) { var R = cam.night.limits.light; night.light = C.cl(Math.round((night.light + k) * 100) / 100, R[0], R[1]); }
function peek() { if (!night || night.over) return; paint(); bar.classList.add('on'); clearTimeout(barT); barT = setTimeout(function () { bar.classList.remove('on'); }, SHOW); }
function start(min) {
  if (!ready || loop) return; var N = pre.cameras['night-library'], M = cam.night.limits.minutes; if (!V) screen(); E.pause();
  night = { t: K.night.t, run: 0, len: C.cl(+min || M[0], M[0], M[1]) * 60, light: N.light, now: night ? night.now : 0, gain: 0, over: false, fin: N.fade.in, fout: N.fade.out };
  chip.classList.remove('on'); root.classList.add('st-night'); V.style.opacity = 1; V.hidden = false; wake(true); peek(); go();
}
/* 밝기와 소리는 시각만으로 정한다. 그래서 어느 순간에도 튀지 않는다 */
function step(dt) {
  if (night.over) return; night.run += Math.min(dt, 5); var left = night.len - night.run, k = C.ss(0, night.fin, night.run) * C.ss(0, night.fout, left);
  night.soft = (night.soft == null ? night.light : night.soft) + (night.light - (night.soft == null ? night.light : night.soft)) * (1 - Math.exp(-Math.min(dt, .2) / .6));
  night.now = night.soft * k; night.gain = Math.min(k, night.gain + Math.min(dt, .2) / 12); V.style.backgroundColor = 'rgba(0,0,0,' + (1 - night.now).toFixed(4) + ')';
  if (left <= 0) { night.over = true; night.now = 0; night.gain = 0; V.style.backgroundColor = '#000'; bar.classList.remove('on'); wake(false); } else if (Math.floor(night.run) !== night.sec) { night.sec = Math.floor(night.run); if (bar.classList.contains('on')) paint(); }
  E.redraw();
}
function stop() { if (!night) return; night = null; V.hidden = true; bar.classList.remove('on'); root.classList.remove('st-night'); wake(false); paint(); E.redraw(); }

/* ═ 5. 붙이기 ═ */
function work(k) {
  K = k; var box = d.body && d.body.classList;
  if (loop) { root.classList.add('st-loop'); (d.head || root).appendChild(css); }
  return Promise.all([C.preset(k.preset), fetch(k.path).then(function (r) { if (!r.ok) throw new Error('path'); return r.json(); })]).then(function (r) {
    pre = r[0]; var P = r[1]; cam.fpv = C.make('fpv', { keys: P.story, limits: pre.cameras.fpv.limits }); cam.loop = C.make('fpv', { keys: P.loop.keys, limits: Object.assign({}, pre.cameras.fpv.limits, P.loop.limits) }); cam.night = C.make('night-library', Object.assign({ speed: pre.cameras['night-library'].speed, limits: pre.cameras['night-library'].limits }, P.night)); k.night = P.night;
    if (loop) loop.world = P.loop.world;
    return new Promise(function (ok) { (function wait() { E = k.engine(); if (E && E.ready) ok(); else setTimeout(wait, 60); })(); });
  }).then(function () {
    ready = true; if (loop) { E.pause(); w.dispatchEvent(new Event('resize')); go(); return; }
    if (CLEAN || /[?&]preview=60/.test(location.search)) return; d.head.appendChild(css); build(); paint(); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }).catch(function (e) { ready = false; console.warn('USAN_STORY', e.message); });
}
w.USAN_STORY = { version: '1.0', work: work, view: view, sound: sound, fpv: fpv, night: { start: start, stop: stop }, flow: flow,
  box: LOOP ? function () { var r = d.getElementById('stage').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; } : null,
  loopAt: function (t) { if (!loop || !ready) return; loop.hold = true; loop.t = t; E.redraw(true); },
  /* 검사용 */
  qa: function () { return { ready: ready, fpv: on, mix: mixk, chip: !!chip && chip.classList.contains('on'), loop: loop && { t: loop.t, len: cam.loop && cam.loop.t1 }, night: night && { run: night.run, len: night.len, light: night.light, now: night.now, gain: night.gain, over: night.over, speed: cam.night.speed(night.run) }, cams: cam, at: ready ? fpvAt : null }; } };
})(window, document);
