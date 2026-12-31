/*! usannote-analytics.js v1.0 (2026-12-31) — 지도 9편 방문 행동 이벤트 9개
   붙이는 법: <script defer src="assets/usannote-analytics.js?v=1.0"></script>
   지도 코드는 고치지 않는다. 지도가 이미 내보내는 신호(exp:scene · usanquiz · siege:end · USAN_DGATE · #docentAudio)를 듣기만 한다.

   GA_ID 가 비어 있으면(지금) 바깥으로 아무것도 보내지 않는다.
     localStorage 'usannote_events_v1' 에 최근 200건 + console.debug('[usannote]', …)
   GA_ID 를 넣으면 그때부터 생기는 이벤트만 GA4 로 보낸다. 쌓아 둔 옛 기록은 보내지 않는다.
     ※ 넣기 전에 privacy.html 1·2항("방문 통계 도구도 쓰지 않습니다")을 먼저 고칠 것

   landing_view       지도를 열었다                 ref · from(들어온 사이트 이름만) · link_year · link_scene · link_lang
   scene_ready        첫 장면이 화면에 나왔다        ms
   first_interaction  처음 누르거나 굴렸다           how · ms
   timeline_change    장면이 바뀌었다               from_scene · by(user | auto)
   scene_complete     장면을 끝까지 봤다            by(story | voice)   끌어서 끝으로 보낸 것은 제외, 장면마다 1회
   quiz_complete      퀴즈 3문제를 마쳤다            score · total
   share_click        공유 버튼을 눌렀다             channel
   return_7d          지난 방문 뒤 7일 안에 다시 왔다  days   (30분 넘게 비웠다가 온 것만)
   purchase           USANAnalytics.purchase({ transaction_id, value, currency, items })   지금 사이트에는 결제가 없어 부르는 곳도 없다
   모든 이벤트에 map · lang · scene(1부터)이 함께 붙는다. 이름·이메일·전체 주소처럼 사람을 알아볼 값은 담지 않는다. */
(function (w, d) {
'use strict';
if (w.USANAnalytics) return;
var GA_ID = '';                       /* 예: 'G-XXXXXXXXXX' */

var LOG = 'usannote_events_v1', VISIT = 'usannote_visit_v1', MAX = 200, GAP = 30 * 60e3, WEEK = 7 * 864e5;
var EVENTS = ['landing_view', 'scene_ready', 'first_interaction', 'timeline_change', 'scene_complete', 'quiz_complete', 'share_click', 'return_7d', 'purchase'];
var root = d.documentElement, ga = /^G-[A-Z0-9]{4,}$/.test(GA_ID), mem = [];
var slug = (location.pathname.split('/').pop() || '').replace(/\.html?$/, '');
/* 홈의 미리보기 · 촬영 화면 · 다른 쪽에 끼워 넣은 화면은 방문이 아니다 */
var framed = true; try { framed = w.top !== w.self; } catch (e) {}
var off = framed || /[?&](preview=60|clean=1)(&|$)/.test(location.search);

function safe(f) { return function () { try { return f.apply(this, arguments); } catch (e) {} }; }
function read(k) { try { return JSON.parse(w.localStorage.getItem(k)); } catch (e) { return null; } }
function write(k, v) { try { w.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function log() { var a = read(LOG); return Array.isArray(a) ? a : mem.slice(); }
function scene() { try { return w.ROME.cur(); } catch (e) { return -1; } }

if (ga && !off) safe(function () {
  w.dataLayer = w.dataLayer || []; w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
  w.gtag('js', new Date()); w.gtag('config', GA_ID);
  var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; d.head.appendChild(s);
})();

function track(name, more) {
  if (off || EVENTS.indexOf(name) < 0) return false;
  try {
    var p = { map: slug, lang: root.getAttribute('lang') || 'ko' }, i = scene(), k;
    if (i >= 0) p.scene = i + 1;
    for (k in more || {}) if (more[k] != null && more[k] !== '') p[k] = more[k];
    if (ga) w.gtag('event', name, p);
    else {
      var a = log(); a.push({ t: Date.now(), e: name, p: p }); a = a.slice(-MAX);
      if (!write(LOG, a)) mem = a;      /* 저장이 막힌 브라우저에서는 이 화면에서만 기억한다 */
      if (w.console && console.debug) console.debug('[usannote]', name, p);
    }
    return true;
  } catch (e) { return false; }
}
var bought = {};
function purchase(o) {
  o = o || {}; var id = o.transaction_id == null ? '' : String(o.transaction_id);
  if (!id || bought[id]) return false;   /* 같은 주문은 한 번만 */
  bought[id] = 1; return track('purchase', o);
}
w.USANAnalytics = { version: '1.0', ga: ga, events: EVENTS.slice(), track: track, purchase: purchase, log: log, clear: function () { mem = []; try { w.localStorage.removeItem(LOG); } catch (e) {} } };
if (off) return;

/* ───── 들어옴 · 다시 옴 ───── */
safe(function () {
  var q = new URLSearchParams(location.search), L = (w.USN_LINK && w.USN_LINK.link) || {}, from = '';
  try { if (d.referrer) from = new URL(d.referrer).hostname; } catch (e) {}
  track('landing_view', { ref: (q.get('ref') || '').replace(/[^\w-]/g, '').slice(0, 40), from: from, link_year: L.year, link_scene: L.scene, link_lang: L.lang, lang: L.lang || read0('usan_lang') || 'ko' });
  var now = Date.now(), v = read(VISIT) || {}, ago = now - (+v.last || 0);
  if (v.last && ago > GAP && ago <= WEEK) track('return_7d', { days: Math.floor(ago / 864e5) });
  write(VISIT, { first: v.first || now, last: now });
  d.addEventListener('visibilitychange', safe(function () { if (d.hidden) { var x = read(VISIT) || {}; write(VISIT, { first: x.first || now, last: Date.now() }); } }));
})();
function read0(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }

/* ───── 첫 장면 준비 ───── */
var ready = false, prev = -1;
var boot = new MutationObserver(check), wait = setInterval(check, 500);
function check() {
  if (ready || root.classList.contains('us-boot') || scene() < 0) return;
  ready = true; boot.disconnect(); clearInterval(wait); prev = scene();
  track('scene_ready', { ms: Math.round(performance.now()) });
}
boot.observe(root, { attributes: true, attributeFilter: ['class'] });

/* ───── 첫 조작 ───── */
var touched = 0, begun = false;
['pointerdown', 'keydown', 'wheel'].forEach(function (n) {
  w.addEventListener(n, function (e) {
    if (!e.isTrusted) return;
    touched = Date.now(); if (begun) return; begun = true;
    track('first_interaction', { how: n === 'pointerdown' ? (e.pointerType || 'pointer') : n === 'wheel' ? 'wheel' : 'key', ms: Math.round(performance.now()) });
  }, { capture: true, passive: true });
});

/* ───── 장면 이동: 막대를 끄는 동안 지나친 장면은 세지 않고 멈춘 곳만 ───── */
var timer = 0, by = '';
d.addEventListener('exp:scene', function () {
  if (!ready) return;
  if (!timer) by = ''; if (Date.now() - touched < 1200) by = 'user';
  clearTimeout(timer); timer = setTimeout(function () {
    timer = 0; var i = scene(); if (i < 0 || i === prev) return;
    var was = prev; prev = i; track('timeline_change', { from_scene: was + 1, by: by || 'auto' });
  }, 350);
});

/* ───── 장면 끝까지 ───── */
var done = {}, last = null;
function complete(i, how) { if (i < 0 || done[i]) return; done[i] = 1; track('scene_complete', { scene: i + 1, by: how }); }
setInterval(safe(function () {
  var g = w.USAN_DGATE && w.USAN_DGATE.state ? w.USAN_DGATE.state() : null, p = last;
  last = g ? { scene: g.scene, pct: g.pct, playing: g.playing } : null;
  if (g && p && p.playing && !g.playing && g.scene === p.scene && p.pct >= 70 && g.pct >= 99.5) complete(g.scene, 'story');
}), 200);
d.addEventListener('siege:end', function () { complete(scene(), 'story'); });
d.addEventListener('ended', function (e) { if (e.target && e.target.id === 'docentAudio') complete(scene(), 'voice'); }, true);

/* ───── 퀴즈 · 공유 ───── */
d.addEventListener('usanquiz', function (e) {
  var o = e.detail || {};
  if (o.type === 'finish') track('quiz_complete', { score: o.score, total: o.total });
  else if (o.type === 'share_tap') track('share_click', { channel: o.channel });
});
check();
})(window, document);
