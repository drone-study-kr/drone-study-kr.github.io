/* 우산노트 바다 엔진(Ocean Engine) v1.1 · 대항해시대 지도 연결부 (2027-01-01)
   · '울트라 · 풀 연출'에서만 나온다. 표준·절약은 원래 바다 연출(fx-modules) 그대로이고, 이때는 엔진을 내려받지도 않는다
   · 순차 공개(USAN_DGATE)의 진행률을 그대로 따라간다. 자막·본문·핀·소리·일정은 건드리지 않고, 구간이 짧으면 그동안 시계만 늦춘다(원래 연출과 같은 방식)
   · 2장면 디아스의 희망봉 길 = 폭풍 / 3장면 콜럼버스 = 자막이 '겨울 폭풍을 뚫고'를 말하는 동안(81~90%)만 폭풍. 그 앞은 산타 마리아호 좌초 자막이라 폭풍을 겹치면 틀린 이야기가 된다 / 5장면 다 가마의 대서양 = 노을, 잔잔한 파도, 흰 항적
   · v1.1 연출(뱃머리 물보라 · 긴 윤슬 · 등불 반사 · 항적)은 엔진에 fx:true 를 넘겨 켠다. 이 연결부가 울트라에서만 엔진을 부르므로 표준·절약에서는 내려받지도 않는다
     세 구간이 모두 먼바다라 갈매기는 켜지 않는다. 항구·해안 장면을 더할 때 PLAN 에 mood:'harbor' 또는 gulls:6~15 를 적는다. sky 는 'dawn'|'noon'|'sunset'|'night'
   · WebGPU → WebGL2 → 원래 연출. 첫 장면을 그리고 픽셀을 읽어 본 뒤에만 지도 위로 서서히 올라오므로 검은 화면이 끼지 않는다. 도중에 그래픽이 끊기면 바로 내려가 지도가 보인다
   · 탐험 모드, 음성 해설 중, 60초 미리보기, 촬영 화면(?clean=1), '동작 줄이기'에서는 끼어들지 않는다
   · 이 파일을 부르는 주소의 ?v= 값이 엔진·셰이더·배 자료에도 그대로 붙는다. assets/ocean/ 의 어느 파일을 고쳐도 exploration-map.html 의 ?v= 하나만 올린다
   · 시험용 주소: ?ocean=webgl · ?ocean=webgpu · ?ocean=off */
(function () {
'use strict';
var doc = document, root = doc.documentElement, w = window, ME = doc.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
var OPT = (location.search.match(/[?&]ocean=(webgl|webgpu|off)(?:&|$)/) || [])[1] || '';
if (OPT === 'off' || /[?&](?:preview=60|clean=1)(?:&|$)/.test(location.search)) return; try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
/* 장면(0부터) → 구간. a·b 진행률, sec 보여 주는 시간(초), ships 배의 수(디아스 3 · 귀항한 니냐호 1 · 다 가마 4), old 이 구간이 대신하는 원래 연출의 시작 % */
var PLAN = {
  1: [{ a: 62, b: 86, sec: 13, mood: 'storm', ships: 3, seed: 3, old: 62 }],
  2: [{ a: 81.2, b: 89.6, sec: 12, mood: 'storm', ships: 1, seed: 23 }],
  4: [{ a: 16, b: 34.6, sec: 13, mood: 'sunset', ships: 4, seed: 5, old: 16 }]
};
/* 공용 전쟁 무대(assets/cine)와 같은 글 */
var NOTE = { ko: '장면을 이해하기 위한 모식 재현', en: 'Schematic reconstruction', ja: '場面を理解するための模式再現', 'zh-TW': '為理解場面所做的示意重現', 'zh-CN': '为理解场面所做的示意重现' };
var LSQ = 'usannote_siege_quality_v1', S = { i: -1, k: -1, u: -1, on: false, cov: false, up: 0, tok: 0, busy: false, bad: {}, fail: 0, held: null, o: 0 }, lay = null, cvb = null, note = null, st = null, job = null, box = null, last = 0;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function ultra() { var s = w.SIEGE1453; if (s && s.state) return s.state().q === 'full'; try { return localStorage.getItem(LSQ) === 'full'; } catch (e) { return false; } }
function dfx() { return w.USAN_DFX && w.USAN_DFX.plan ? w.USAN_DFX : null; }

/* ═ 내려받기 ═ 울트라에서 이 장면들에 들어섰을 때 처음 한 번 */
var libs = null;
function load(u) { return new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = BASE + u + VER; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(u)); }; doc.head.appendChild(s); }); }
function lib() { return libs || (libs = load('ocean-shaders.js').then(function () { return load('ocean-engine.js'); }).catch(function (e) { libs = null; throw e; })); }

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
function drop(i, k, why) { if (w.console) console.info('[ocean]', why); S.bad[i + '/' + k] = 1; S.fail++; clear(); release(); }
function size() { if (!st || !lay) return; var W = lay.clientWidth, H = lay.clientHeight; if (W > 1 && H > 1) return st.size(W, H, Math.min(w.devicePixelRatio || 1, 1.5)); }
function prepare(i, k) {
  if (S.busy || st && S.k === k || S.bad[i + '/' + k] || S.fail > 1) return; clear(); box = doc.getElementById('mapbox'); if (!box) return;
  var me = S.tok, q = PLAN[i][k]; S.busy = true; S.k = k;
  lib().then(function () {
    if (me !== S.tok) return; lay = doc.createElement('div'); lay.className = 'dfx-lay oc-lay'; lay.setAttribute('aria-hidden', 'true'); cvb = doc.createElement('div'); note = doc.createElement('span'); lay.appendChild(cvb); lay.appendChild(note); words(); box.appendChild(lay);
    job = USN_OCEAN.open({ mood: q.mood, sky: q.sky, gulls: q.gulls || 0, fx: true, ships: q.ships, seed: q.seed, force: S.gl ? 'webgl' : OPT, w: lay.clientWidth, h: lay.clientHeight, dpr: Math.min(w.devicePixelRatio || 1, 1.5), fresh: function () { cvb.textContent = ''; var c = doc.createElement('canvas'); cvb.appendChild(c); return c; } });
    return job.then(function (x) {
      if (me !== S.tok) { x.dispose(); return; } job = null; st = x; S.busy = false; S.u = -1;
      /* 그래픽이 끊기면 그 순간 덮개를 내려 지도를 보이고, 다음부터는 WebGL2 로 연다 */
      x.onlost = function (n) { if (st !== x) return; if (n === 'WebGPU' && !S.gl) { S.gl = true; clear(); } else drop(i, k, 'lost ' + n); };
    });
  }).catch(function (e) { if (me !== S.tok) return; drop(i, k, e && e.message || e); });
}
function words() { if (note) note.textContent = NOTE[root.getAttribute('lang')] || NOTE.ko; }

/* ═ 진행률 따라가기 ═ */
function follow(now) {
  var ms = last ? now - last : 16; last = now; var g = w.USAN_DGATE, d = g && g.state(), i = d ? d.scene : -1, W = PLAN[i], live = W && d.on && !root.classList.contains('mv-explore'), want = live && ultra() && S.fail < 2;
  if (S.i !== i) { clear(); S.i = i; }
  /* 울트라면 장면에 들어서기 전에 미리 자리를 비워 둔다 */
  if (ultra() && S.fail < 2) { if (!S.held) hold(); } else if (S.held && !S.bye) release();
  if (!want) { /* 화질을 낮추면 원래 연출을 먼저 되돌려 놓고 0.5초에 걸쳐 물러난다. 장면을 벗어나면 바로 치운다 */
    if (!live) { S.bye = 0; if (st || S.busy) clear(); return; }
    if (!st) { if (S.busy) clear(); return; } if (!S.bye) { S.bye = now; release(); cover(false); }
    var z = 1 - (now - S.bye) / 500; if (z <= 0 || !S.on) { S.bye = 0; clear(); return; } lay.style.opacity = (S.o * z).toFixed(3); return; }
  S.bye = 0;
  var p = d.pct, k = -1; for (var j = 0; j < W.length; j++) if (p < W[j].b) { k = j; break; }
  if (k < 0) { if (st || S.busy) clear(); return; }
  if (S.bad[i + '/' + k]) return; var q = W[k], D = dfx(), ds = D && D.state();
  if ((S.k !== k || !st && !S.busy) && (k === 0 || p > q.a - 12)) prepare(i, k);
  if (!st || !lay || S.k !== k) return;
  var on = p >= q.a && p < q.b; if (!on) { if (S.on) hide(); return; }
  var u = (p - q.a) / (q.b - q.a), e = .09, re = size(), was = S.u, dt = 0;
  if (was < 0) st.warm(u, .4); else if (u > was) { dt = (u - was) * q.sec; if (dt > Math.max(.6, ms / 400)) { st.warm(u, 1); dt = 0; } }
  if (u !== was || re || was < 0) { st.render(u, dt); S.u = u; if (dt && !st.pace(ms)) { drop(i, k, 'slow'); return; } }
  S.up = Math.min(1, S.up + ms / 700); var o = clamp(Math.min(u / e, (1 - u) / e, S.up), 0, 1); o = o * o * (3 - 2 * o); S.o = o;
  lay.style.opacity = o.toFixed(3); lay.style.visibility = 'visible'; if (!S.on || !root.classList.contains('dfx-on')) { S.on = true; root.classList.add('dfx-on'); }
  if (o >= .999) { if (ds && ds.on) sweep(i); if (S.cov && w.USAN_STAGE && !USAN_STAGE.cover) S.cov = false; cover(true); } else cover(false);
}
function loop(t) { requestAnimationFrame(loop); if (doc.hidden || !w.USAN_DGATE) { last = 0; return; } try { follow(t); } catch (e) { drop(S.i, S.k, e && e.message || e); } }

/* 짧은 구간에서는 공개 일정의 시계를 늦춘다. 바다가 준비되지 않았으면 원래 값 그대로 */
function clock() { var D = dfx(); if (!D || !D.slow || D.slow.ocean) return; var was = D.slow; D.slow = function (i, p, dur) { var q = st && S.i === i && !S.bye && (PLAN[i] || [])[S.k]; return q && p >= q.a && p < q.b ? clamp((q.b - q.a) / 100 * dur / q.sec, .05, 1) : was(i, p, dur); }; D.slow.ocean = 1; }
var css = doc.createElement('style'); css.textContent = '.oc-lay{background:none!important}.oc-lay>div{position:absolute;inset:0}.oc-lay canvas{display:block;width:100%;height:100%}.oc-lay::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(6,12,20,.34),rgba(6,12,20,0) 26%,rgba(6,12,20,0) 58%,rgba(6,12,20,.66))}.oc-lay>span{position:absolute;z-index:1;right:12px;top:78px;font-size:11px;letter-spacing:.02em;color:rgba(246,238,220,.92);text-shadow:0 0 2px rgba(6,12,20,.95),0 1px 5px rgba(6,12,20,.9)}@media (max-width:600px){.oc-lay>span{top:160px}}@media print{.oc-lay{display:none}}'; doc.head.appendChild(css);
new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ['lang'] });
w.USAN_OCEAN = { version: '1.1', plan: PLAN, state: function () { return { scene: S.i, win: S.k, on: S.on, busy: S.busy, o: S.o, ultra: ultra(), fail: S.fail, bad: Object.keys(S.bad), stage: st ? st.state() : null }; } };
var n = 0; (function wait() { if (w.USAN_DGATE && dfx()) { clock(); requestAnimationFrame(loop); return; } if (n++ < 900) setTimeout(wait, 50); })();
})();
