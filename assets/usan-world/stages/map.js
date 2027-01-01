/* 우산노트 · USAN_WORLD 지도 무대 v1.0 (2027-01-01) — 지도 위에 팩을 얹는다 (예전 assets/ocean/ocean-map.js v1.1.1, 움직임은 그대로)
   · 부르는 법  <script src="assets/usan-world/core.js?v=…" defer></script><script src="assets/usan-world/stages/map.js?v=…" data-work="<작품 이름>" defer></script>
   · 언제 무엇을 보여 줄지는 fx_bindings.json 의 그 작품 칸에만 적는다
       at { scene 1부터, pct [시작 %, 끝 %] } · dur 보여 주는 시간(초) · replaces 이 구간이 대신하는 원래 연출의 시작 %
       voice { 언어: { t [시작 초, 끝 초], len 녹음 길이, u 카메라가 지나는 진행률 } } 녹음이 그 장면을 말하는 시각. 녹음을 바꾸면 길이가 달라져 스스로 쉰다. 그때는 다시 잰다
   · '울트라 · 풀 연출'에서만 나온다. 표준·절약은 원래 연출(fx-modules) 그대로이고, 이때는 팩을 내려받지도 않는다
   · 순차 공개(USAN_DGATE)의 진행률을 그대로 따라간다. 자막·본문·핀·소리·일정은 건드리지 않고, 구간이 짧으면 그동안 시계만 늦춘다(원래 연출과 같은 방식)
   · WebGPU → WebGL2 → 원래 연출. 첫 장면을 그리고 픽셀을 읽어 본 뒤에만 지도 위로 서서히 올라오므로 검은 화면이 끼지 않는다. 도중에 그래픽이 끊기면 바로 내려가 지도가 보인다
   · 해설 음성이 나오는 동안에는 공개 일정이 쉬므로 음성의 시각을 따라간다. 음성의 재생·속도·자막은 건드리지 않는다. 음성을 멈추면 0.5초에 걸쳐 지도로 돌아간다
   · 탐험 모드, 60초 미리보기, 촬영 화면(?clean=1), '동작 줄이기'에서는 끼어들지 않는다
   · 시험용 주소: ?ocean=webgl · ?ocean=webgpu · ?ocean=off */
(function () {
'use strict';
var doc = document, root = doc.documentElement, w = window, CORE = w.USAN_WORLD, WORK = doc.currentScript.getAttribute('data-work'); if (!CORE || !WORK) return;
var OPT = (location.search.match(/[?&]ocean=(webgl|webgpu|off)(?:&|$)/) || [])[1] || '';
if (OPT === 'off' || /[?&](?:preview=60|clean=1)(?:&|$)/.test(location.search)) return; try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
/* 장면(0부터) → 구간 목록, 언어 → 장면 → 음성 구간. fx_bindings.json 에서 읽는다 */
var PLAN = {}, VOICE = {}, FADE = .55, clockA = CORE.audioClock();
function read(list) {
  list.forEach(function (b) {
    var i = b.at.scene - 1, L = PLAN[i] = PLAN[i] || []; L.push({ a: b.at.pct[0], b: b.at.pct[1], sec: b.dur, old: b.replaces, bind: b });
    if (L.length === 1) Object.keys(b.voice || {}).forEach(function (l) { var v = b.voice[l]; (VOICE[l] = VOICE[l] || {})[i] = { a: v.t[0], b: v.t[1], len: v.len, u: v.u }; });
  });
  Object.keys(PLAN).forEach(function (i) { PLAN[i].sort(function (x, y) { return x.a - y.a; }); });
}
/* 공용 전쟁 무대(assets/cine)와 같은 글 */
var NOTE = { ko: '장면을 이해하기 위한 모식 재현', en: 'Schematic reconstruction', ja: '場面を理解するための模式再現', 'zh-TW': '為理解場面所做的示意重現', 'zh-CN': '为理解场面所做的示意重现' };
var LSQ = 'usannote_siege_quality_v1', S = { i: -1, k: -1, u: -1, on: false, cov: false, up: 0, tok: 0, busy: false, bad: {}, fail: 0, held: null, o: 0 }, lay = null, cvb = null, note = null, st = null, job = null, box = null, last = 0;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function ultra() { var s = w.SIEGE1453; if (s && s.state) return s.state().q === 'full'; try { return localStorage.getItem(LSQ) === 'full'; } catch (e) { return false; } }
function dfx() { return w.USAN_DFX && w.USAN_DFX.plan ? w.USAN_DFX : null; }

/* ═ 원래 연출과 자리 바꾸기 ═ 바다가 맡은 구간의 원래 연출은 일정에서 빼 두고, 바다가 물러나면 그대로 되돌린다.
   원래 연출이 준비하는 중(busy)이거나 나와 있을 때(on) 빼면 그 연출이 고장으로 여겨지므로 그때는 기다린다 */
var GONE = [-1, -1, null, null, null];
function broken(i) { return Object.keys(S.bad).some(function (x) { return x.split('/')[0] === String(i); }); }
function hold() {
  var D = dfx(), s = D && D.state(); if (S.held || S.swp || !D || s.busy || s.on) return; var L = [];
  Object.keys(PLAN).forEach(function (i) { var P = D.plan[i]; if (!P || broken(i)) return; PLAN[i].forEach(function (q) { if (q.old !== undefined) P.forEach(function (x, k) { if (x[0] === q.old && !x[4]) { L.push([P, k, x]); P[k] = GONE; } }); }); });
  S.held = L;
}
function release() { var L = S.held; S.held = null; if (L) L.forEach(function (x) { x[0][x[1]] = x[2]; }); }
/* 이미 떠 있던 원래 연출은 바다가 다 덮은 뒤 두 프레임 동안 일정을 비워 스스로 치우게 하고, 곧바로 자리를 비운다 */
function sweep(i) { var D = dfx(), P = D && D.plan[i]; if (!P || S.swp) return; S.swp = true; D.plan[i] = undefined; requestAnimationFrame(function () { requestAnimationFrame(function () { D.plan[i] = P; S.swp = false; if (ultra()) hold(); }); }); }

/* ═ 세우기 · 치우기 ═ */
function cover(b) { if (S.cov === b) return; S.cov = b; var g = w.EXPLORATION_GLOBE; if (w.USAN_STAGE) USAN_STAGE.cover = b; if (g && g.sg) g.sg.loop(!b); }
function hide() { if (S.cov) cover(false); if (lay) { lay.style.opacity = '0'; lay.style.visibility = 'hidden'; } S.o = 0; S.up = 0; if (S.on) { S.on = false; root.classList.remove('dfx-on'); } }
function clear() { S.tok++; S.busy = false; S.k = -1; S.u = -1; hide(); if (job) { job.cancel(); job = null; } if (st) { st.dispose(); st = null; } if (lay) { lay.remove(); lay = null; } }
function drop(i, k, why) { if (w.console) console.info('[world]', why); S.bad[i + '/' + k] = 1; S.fail++; clear(); release(); }
function size() { if (!st || !lay) return; var W = lay.clientWidth, H = lay.clientHeight; if (W > 1 && H > 1) return st.size(W, H, Math.min(w.devicePixelRatio || 1, 1.5)); }
function prepare(i, k) {
  if (S.busy || st && S.k === k || S.bad[i + '/' + k] || S.fail > 1) return; clear(); box = doc.getElementById('mapbox'); if (!box) return;
  var me = S.tok, q = PLAN[i][k]; S.busy = true; S.k = k;
  /* 팩의 코드를 다 받은 다음에 덮개를 만들고 크기를 잰다. 지도 상자의 높이가 아직 잡히지 않았으면(첫 화면이 열리는 중) 덮개를 치우고 다음 그림에서 다시 한다 */
  CORE.pack(q.bind.pack).then(function (k) { return k.ready && k.ready(CORE); }).then(function () {
    if (me !== S.tok) return; lay = doc.createElement('div'); lay.className = 'dfx-lay oc-lay'; lay.setAttribute('aria-hidden', 'true'); cvb = doc.createElement('div'); note = doc.createElement('span'); lay.appendChild(cvb); lay.appendChild(note); words(); box.appendChild(lay);
    if (lay.clientWidth < 2 || lay.clientHeight < 2) { clear(); return; }
    job = CORE.open(q.bind, { view: 'map', force: S.gl ? 'webgl' : OPT, w: lay.clientWidth, h: lay.clientHeight, dpr: Math.min(w.devicePixelRatio || 1, 1.5), fresh: function () { cvb.textContent = ''; var c = doc.createElement('canvas'); cvb.appendChild(c); return c; } });
    return job.then(function (x) {
      if (me !== S.tok) { x.dispose(); return; } job = null; st = x; S.busy = false; S.u = -1;
      /* 그래픽이 끊기면 그 순간 덮개를 내려 지도를 보이고, 다음부터는 WebGL2 로 연다 */
      x.onlost = function (n) { if (st !== x) return; if (n === 'WebGPU' && !S.gl) { S.gl = true; clear(); } else drop(i, k, 'lost ' + n); };
    });
  }).catch(function (e) { if (me !== S.tok) return; drop(i, k, e && e.message || e); });
}
function words() { if (note) note.textContent = NOTE[root.getAttribute('lang')] || NOTE.ko; }

/* ═ 해설 음성 ═ 지금 장면의 녹음이 나오고 있으면 {t 음성 시각, q 구간, left 남은 시간} */
function voice(i, ms) {
  var a = doc.getElementById('docentAudio'); if (!a || a.paused || a.ended || i < 0) { clockA.stop(); return null; }
  var m = (a.currentSrc || a.src || '').match(/\/(?:(en|ja|zh-tw|zh-cn)\/)?scene-0*(\d+)\.mp3/); if (!m || +m[2] !== i + 1) { clockA.stop(); return null; }
  var q = (VOICE[m[1] || 'ko'] || {})[i], n = a.duration, t = clockA.read(a, ms);
  return { t: t, q: q && n && Math.abs(n - q.len) < .4 ? q : null, left: n ? n - t : 99 };
}
/* 다음 장면이 시작하자마자 바다가 나오는 곳(5장면)이 있어, 해설이 이어지는 동안 앞 장면 끝에서 파일만 미리 받아 둔다 */
function ahead(i, v) { var P = PLAN[i + 1]; if (S.ah === i || v.left > 14 || !P || !P[0]) return; S.ah = i; CORE.pack(P[0].bind.pack).then(function (k) { return k.ahead && k.ahead(CORE, P[0].bind); }).catch(function () {}); }

/* ═ 진행률 따라가기 ═ */
function follow(now) {
  var ms = last ? now - last : 16; last = now; var g = w.USAN_DGATE, d = g && g.state(), i = d ? d.scene : -1, W = PLAN[i], ex = root.classList.contains('mv-explore'), v = ex ? null : voice(i, ms), live = W && (v ? v.q : d.on) && !ex, want = live && ultra() && S.fail < 2;
  if (v && ultra() && S.fail < 2) ahead(i, v);
  if (S.i !== i) { clear(); S.i = i; }
  /* 울트라면 장면에 들어서기 전에 미리 자리를 비워 둔다 */
  if (ultra() && S.fail < 2) { if (!S.held) hold(); } else if (S.held && !S.bye) release();
  if (!want) { /* 화질을 낮추면 원래 연출을 먼저 되돌려 놓고 0.5초에 걸쳐 물러난다. 장면을 벗어나면 바로 치운다 */
    if (!live && !(S.say && st && S.on)) { S.bye = 0; S.say = false; if (st || S.busy) clear(); return; }
    if (!st) { if (S.busy) clear(); return; } if (!S.bye) { S.bye = now; if (live) release(); cover(false); }
    var z = 1 - (now - S.bye) / 500; if (z <= 0 || !S.on) { S.bye = 0; S.say = false; clear(); return; } lay.style.opacity = (S.o * z).toFixed(3); return; }
  S.bye = 0; S.say = !!v; if (v) { speak(i, v, ms); return; }
  var p = d.pct, k = -1; for (var j = 0; j < W.length; j++) if (p < W[j].b) { k = j; break; }
  if (k < 0) { if (st || S.busy) clear(); return; }
  if (S.bad[i + '/' + k]) return; var q = W[k], D = dfx(), ds = D && D.state();
  if ((S.k !== k || !st && !S.busy) && (k === 0 || p > q.a - 12)) prepare(i, k);
  if (!st || !lay || S.k !== k) return;
  var on = p >= q.a && p < q.b; if (!on) { if (S.on) hide(); return; }
  var u = (p - q.a) / (q.b - q.a), e = .09, re = size(), was = S.u, dt = 0;
  if (was < 0) st.warm(u, .4); else if (u > was) { dt = (u - was) * q.sec; if (dt > Math.max(.6, ms / 400)) { st.warm(u, 1); dt = 0; } }
  if (u !== was || re || was < 0) { st.update({ u: u, dt: dt }); S.u = u; if (dt && !st.pace(ms)) { drop(i, k, 'slow'); return; } }
  S.up = Math.min(1, S.up + ms / 700); var o = clamp(Math.min(u / e, (1 - u) / e, S.up), 0, 1); o = o * o * (3 - 2 * o); S.o = o;
  lay.style.opacity = o.toFixed(3); lay.style.visibility = 'visible'; if (!S.on || !root.classList.contains('dfx-on')) { S.on = true; root.classList.add('dfx-on'); }
  raise(o, i, ds);
}
function raise(o, i, ds) { if (o >= .999) { if (ds && ds.on) sweep(i); if (S.cov && w.USAN_STAGE && !USAN_STAGE.cover) S.cov = false; cover(true); } else cover(false); }
/* 음성을 따라갈 때: 파도와 배는 실제 시간으로, 카메라는 구간 안에서 고르게 움직인다 */
function speak(i, v, ms) {
  var q = v.q, t = v.t; if (t >= q.b || S.bad[i + '/0']) { if (st || S.busy) clear(); return; }
  if (S.k !== 0 || !st && !S.busy) { if (q.b - t < 1.8) return; prepare(i, 0); }
  if (!st || !lay || S.k !== 0) return;
  if (t < q.a || !S.on && q.b - t < 1.8) { if (S.on) hide(); return; }   /* 늦게 준비되면 잠깐 번쩍이지 않게 이번에는 지나간다 */
  var u = q.u[0] + (q.u[1] - q.u[0]) * (t - q.a) / (q.b - q.a), re = size(), dt = S.u < 0 || u === S.u ? 0 : ms / 1000;
  if (S.u < 0 || dt > .6) { st.warm(u, .4); dt = 0; }
  if (u !== S.u || re) { st.update({ u: u, dt: dt }); S.u = u; if (dt && !st.pace(ms)) { drop(i, 0, 'slow'); return; } }
  S.up = Math.min(1, S.up + ms / 700); var o = clamp(Math.min((t - q.a) / FADE, (q.b - t) / FADE, S.up), 0, 1); o = o * o * (3 - 2 * o); S.o = o;
  lay.style.opacity = o.toFixed(3); lay.style.visibility = 'visible'; if (!S.on || !root.classList.contains('dfx-on')) { S.on = true; root.classList.add('dfx-on'); }
  raise(o, i, null);
}
function loop(t) { requestAnimationFrame(loop); if (doc.hidden || !w.USAN_DGATE) { last = 0; return; } try { follow(t); } catch (e) { drop(S.i, S.k, e && e.message || e); } }

/* 짧은 구간에서는 공개 일정의 시계를 늦춘다. 바다가 준비되지 않았으면 원래 값 그대로 */
function clock() { var D = dfx(); if (!D || !D.slow || D.slow.ocean) return; var was = D.slow; D.slow = function (i, p, dur) { var q = st && S.i === i && !S.bye && (PLAN[i] || [])[S.k]; return q && p >= q.a && p < q.b ? clamp((q.b - q.a) / 100 * dur / q.sec, .05, 1) : was(i, p, dur); }; D.slow.ocean = 1; }
var css = doc.createElement('style'); css.textContent = '.oc-lay{background:none!important}.oc-lay>div{position:absolute;inset:0}.oc-lay canvas{display:block;width:100%;height:100%}.oc-lay::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(6,12,20,.34),rgba(6,12,20,0) 26%,rgba(6,12,20,0) 58%,rgba(6,12,20,.66))}.oc-lay>span{position:absolute;z-index:1;right:12px;top:78px;font-size:11px;letter-spacing:.02em;color:rgba(246,238,220,.92);text-shadow:0 0 2px rgba(6,12,20,.95),0 1px 5px rgba(6,12,20,.9)}@media (max-width:600px){.oc-lay>span{top:160px}}@media print{.oc-lay{display:none}}'; doc.head.appendChild(css);
new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ['lang'] });
w.USAN_WORLD.mapStage = { version: '1.0', plan: PLAN, voice: VOICE, state: function () { return { scene: S.i, win: S.k, on: S.on, say: !!S.say, busy: S.busy, o: S.o, ultra: ultra(), fail: S.fail, bad: Object.keys(S.bad), stage: st ? st.state() : null }; } };
CORE.bindings(WORK).then(function (list) { if (!list.length) return; read(list); var n = 0; (function wait() { if (w.USAN_DGATE && dfx()) { clock(); requestAnimationFrame(loop); return; } if (n++ < 900) setTimeout(wait, 50); })(); }).catch(function (e) { if (w.console) console.info('[world]', e && e.message || e); });
})();
