/* 우산노트 · usan-master.js v1.0 (2027-01-02) — 전 작품이 함께 부르는 단 하나의 입구

   하는 일   ① hub.json(설정)과 works.json(작품 목록)을 읽는다 ② 이 편에 필요한 공용 모듈만, 기기 등급에 맞을 때만 부른다 ③ 계열별 연결부(adapters/)를 켠다
   고치는 곳  모듈과 값은 hub.json 한 곳. 이 파일은 거의 바꾸지 않는다: 작품이 부르는 ?v= 가 그대로여도 hub.json 은 늘 서버에 새로 묻는다
   붙이는 법  <script src="assets/usan-master/usan-master.js?v=1" data-work="roman-empire-map" data-family="map" defer></script>
   안전       무엇을 받지 못해도 작품은 원래대로 돈다. 화면이 다 열린 뒤(load)에 시작하므로 로딩 화면(H08 · H11)과 첫 그림에 끼어들지 않는다. 촬영 화면(?clean=1 등)에는 아무것도 붙지 않는다
   끄고 보기  ?master=0 전부 끔 · ?master=stage:materials 이 화면에서만 무대를 바꿈 · ?tier=LOW|MEDIUM|HIGH 이 화면에서만 등급을 바꿈
   쓰는 법    USAN_MASTER.use('people').then(모듈) · tier() · limits() · hub · works · report() */
(function (w, d) {
'use strict';
if (w.USAN_MASTER) return;
var me = d.currentScript, BASE = new URL('.', me && me.src || location.origin + '/assets/usan-master/').href, qs = new URLSearchParams(location.search), want = qs.get('master');
if (want === '0' || /[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var WORK = me && me.getAttribute('data-work') || (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), FAMILY = me && me.getAttribute('data-family') || '', made = {}, log = [], T = null, ears = {};
function json(f) { return fetch(BASE + f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); }
var hub = json('hub.json'), list = null;
function works() { return list || (list = json('works.json')); }
function note(id, s) { log.push({ id: id, state: s, ms: Math.round(performance.now()) }); emit('module', { id: id, state: s }); }
function on(k, f) { (ears[k] = ears[k] || []).push(f); return function () { ears[k] = ears[k].filter(function (x) { return x !== f; }); }; }
function emit(k, v) { (ears[k] || []).forEach(function (f) { try { f(v); } catch (e) { console.warn('[master]', e); } }); }

/* ═ 등급 ═ 주소 → 사람이 ⚙에서 고른 그래픽 → 기기. 사람이 고른 값도 기기 종류의 상한은 넘지 않는다 */
function pick(h) {
  var t = h.tiers, O = t.order, q = (qs.get('tier') || '').toUpperCase(), n = navigator, phone = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(n.userAgent), k = phone ? t.phone : t.pc, mem = n.deviceMemory || (phone ? 4 : 8), cpu = n.hardwareConcurrency || 4, s = null, r;
  if (O.indexOf(q) >= 0) return q;
  r = phone ? (mem <= k.low.memGB || cpu < k.low.cores ? 'LOW' : 'MEDIUM') : (mem >= k.high.memGB && cpu >= k.high.cores ? 'HIGH' : 'MEDIUM');
  try { s = t.saved[localStorage.getItem('usannote_gfx_v1')]; } catch (e) {}
  if (s) r = phone && O.indexOf(s) > O.indexOf(r) ? r : O[Math.min(O.indexOf(s), O.indexOf(k.max))];
  return r;
}
function able(h, m) { var O = h.tiers.order; return O.indexOf(T) >= O.indexOf(m.min || 'LOW'); }

/* ═ 모듈 ═ 같은 것은 한 번만 받는다 */
function url(p, v) { return new URL(p, BASE).href + (v ? '?v=' + v : ''); }
function script(u) { return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = u; s.async = false; s.onload = ok; s.onerror = function () { no(new Error(u)); }; d.head.appendChild(s); }); }
function use(id) {
  return made[id] || (made[id] = hub.then(function (h) {
    var m = h.modules[id]; if (!m) throw new Error('없는 모듈 ' + id); if (!T) T = pick(h);
    if (!able(h, m)) { note(id, 'skip:' + T); return null; }
    if (m.global && w[m.global]) { note(id, 'page'); return w[m.global]; }
    return Promise.all((m.needs || []).map(use)).then(function () {
      if (m.kind === 'module') return import(url(m.src[0], m.v));
      return m.src.reduce(function (p, f) { return p.then(function () { return script(url(f, m.v)); }); }, Promise.resolve()).then(function () { return w[m.global]; });
    }).then(function (x) { note(id, x ? 'on' : 'empty'); return x; });
  }).catch(function (e) { note(id, 'fail'); delete made[id]; console.info('[master] ' + id + ' 을 쓰지 않고 원래 화면을 그대로 둡니다: ' + (e && e.message || e)); return null; }));
}

var M = w.USAN_MASTER = { version: '1.0.0', base: BASE, work: WORK, family: FAMILY, want: want, hub: hub, use: use, url: url, on: on, emit: emit, adapters: {}, li: lang, sound: sound, sfxOn: sfxOn,
  get works() { return works(); }, tier: function () { return T; }, limits: function () { return hub.then(function (h) { if (!T) T = pick(h); return h.tiers.limits[T]; }); },
  report: function () { return { work: WORK, family: FAMILY, tier: T, modules: log.slice() }; } };

/* ═ 효과음 ═ 처음에는 꺼져 있다. 사람이 켠 기기에서만 파일을 받고, 해설이 나오는 동안은 usan-audio 가 스스로 낮춘다
   row(이름, 값, 누름) 은 연결부가 자기 ⚙ 에 놓는 한 줄, cue() 는 지금 틀 소리의 ID(들) 나 null */
var SX = { k: ['효과음', 'Sound effects', '効果音', '音效', '音效'], on: ['켜짐', 'On', 'オン', '開啟', '开启'], off: ['꺼짐', 'Off', 'オフ', '關閉', '关闭'] };
function lang() { var l = (d.documentElement.lang || 'ko').toLowerCase(); return /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 3 : 4) : Math.max(0, ['ko', 'en', 'ja'].indexOf(l.slice(0, 2))); }
function sfxOn() { try { return (JSON.parse(localStorage.getItem('usannote_sfx_v3')) || {}).on === true; } catch (e) { return false; } }
function sound(row, cue) {
  var now = [];
  function quiet() { if (w.USAN_AUDIO) now.forEach(function (x) { w.USAN_AUDIO.stop(x, .6); }); now = []; }
  function tick() { var A = w.USAN_AUDIO, c = A && sfxOn() && !d.hidden ? cue() : null, L = c ? [].concat(c) : []; if (L.join() === now.join()) return; quiet(); now = L; L.forEach(function (x) { A.play(x); }); }
  function arm() { return use('audio').then(function (A) { if (!A) return; var v = d.querySelector('audio'); if (v) A.narration(v); if (cue) setInterval(tick, 500); arm = function () { return Promise.resolve(); }; }); }
  row(function (i) { return SX.k[i]; }, function (i) { return SX[sfxOn() ? 'on' : 'off'][i]; }, function () { var o = !sfxOn(); try { var s = JSON.parse(localStorage.getItem('usannote_sfx_v3')) || {}; s.on = o; localStorage.setItem('usannote_sfx_v3', JSON.stringify(s)); } catch (e) {} if (w.USAN_AUDIO) w.USAN_AUDIO.enabled(o); if (o) arm(); else quiet(); });
  if (sfxOn()) arm();
}

/* ═ 시작 ═ */
function idle(f) { (w.requestIdleCallback || function (g) { setTimeout(g, 200); })(f, { timeout: 2000 }); }
function start() {
  hub.then(function (h) {
    if (!T) T = pick(h); M.conf = h; var F = h.families[FAMILY]; if (!F) return;
    d.documentElement.setAttribute('data-usan-tier', T);
    F.use.forEach(function (id) { use(id); });
    if (F.adapter) script(url(F.adapter, h.adapters && h.adapters[FAMILY])).then(function () { var a = M.adapters[FAMILY]; if (a) { a(M, h, (h.works || {})[WORK] || {}); note('adapter', 'on'); } }).catch(function (e) { note('adapter', 'fail'); console.info('[master]', e && e.message || e); });
  }).catch(function (e) { console.info('[master] 설정을 받지 못해 원래 화면을 그대로 둡니다:', e && e.message || e); });
}
if (d.readyState === 'complete') idle(start); else w.addEventListener('load', function () { idle(start); });
})(window, document);
