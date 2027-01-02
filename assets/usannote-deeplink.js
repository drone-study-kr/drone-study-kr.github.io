/*! usannote-deeplink.js v1.1 (2027-01-02) — 지도 11편 공용 주소 옵션
   붙이는 법: 지도 html 의 <head> 맨 앞(언어를 읽는 첫 스크립트보다 먼저), defer 없이
     <script src="assets/usannote-deeplink.js?v=1.1"></script>   (usn-back.js 뒤)

   ?year=117      그해가 들어 있는 장면. 기원전은 -44 또는 BC44. 딱 맞는 장면이 없으면 가장 가까운 장면
   ?scene=5       장면 번호(1부터). year 와 함께 오면 scene 이 먼저다
   ?lang=en       ko · en · ja · zh-TW · zh-CN (대소문자 무관, zh-Hant · zh-Hans · jp · kr 도 읽는다)
   잘못된 값은 조용히 무시하고 원래 화면을 연다.

   · 연도표를 따로 두지 않는다. 각 지도의 장면 자료(year · tagYear · endYear)를 그 자리에서 읽는다
   · 링크의 언어는 이 화면에만 적용하고 방문자가 저장해 둔 언어는 바꾸지 않는다.
     저장된 언어가 없는 첫 방문이면 저장해서 다음 지도도 같은 언어로 열리게 한다
   · 장면을 바꾸면 주소창이 늘 ?scene=번호&lang=언어 로 따라 바뀐다(v1.1). 새로고침해도, 주소를 복사해 보내도 보던 장면이다
     처음 연 깨끗한 주소는 장면을 한 번 바꿀 때까지 그대로 둔다. year 로 들어온 주소는 그때 scene 으로 바뀐다. 다른 옵션(zen · q3d …)은 건드리지 않는다
     방문 기록은 늘리지 않는다(replaceState). 촬영 화면(?clean=1) · 60초 미리보기 · 다른 쪽에 끼운 화면에서는 바꾸지 않는다

   API  USN_LINK.start(SCENES) → 시작 장면 번호(0부터) 또는 null · current() → {scene, year, lang} · params() → 공유 주소에 붙일 값 */
(function (w, d) {
'use strict';
if (w.USN_LINK) return;
var KEY = 'usan_lang', LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], root = d.documentElement;
var q; try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }

function normLang(v) {
  v = String(v || '').trim().toLowerCase().replace(/_/g, '-');
  if (/^(zh-?(tw|hk|mo|hant)|tw)\b/.test(v)) return 'zh-TW';
  if (/^(zh|cn)\b/.test(v)) return 'zh-CN';
  v = { kr: 'ko', jp: 'ja' }[v] || v.split('-')[0];
  return LANGS.indexOf(v) >= 0 ? v : null;
}
function normYear(v) {
  var m = /^\s*(bce?|기원전|ad|ce|서기)?\s*([+-]?\d{1,5})\s*(bce?|ad|ce)?\s*년?\s*$/i.exec(v == null ? '' : v);
  if (!m) return null;
  var n = parseInt(m[2], 10), bc = /^(bc|기원전)/i.test(m[1] || '') || /^bc/i.test(m[3] || '');
  return n ? (bc ? -Math.abs(n) : n) : null;   /* 0년은 없다 */
}
function normScene(v) { return /^\s*\d{1,3}\s*$/.test(v == null ? '' : v) && +v > 0 ? +v : null; }

/* ───── 장면의 해 읽기 ─────
   "BC 509~264" "기원전 27~서기 14년" "1545~17C" "기원전 12~10세기" "1914.06~08" "1914년 6~8월" "427–475" */
function years(t) {
  var s = String(t == null ? '' : t), out = [], era = 1, m, i;
  s = s.replace(/[$₩€£¥]\s*[\d,.]+/g, ' ');   /* 금액은 해가 아니다 */
  s = s.replace(/(\d{4})\s*\.\s*\d{1,2}(?:\s*[~–-]\s*\d{1,2}(?!\d))?/g, '$1 ').replace(/\d{1,2}(?:\s*[~–·-]\s*\d{1,2})?\s*[월月]/g, ' ');
  var re = /(BC|기원전)?\s*(AD|서기)?\s*(\d{1,5})(?!\d)\s*(세기|C\b)?/g;
  while ((m = re.exec(s))) {
    if (m[1]) era = -1; else if (m[2] || era < 0 && out.length && +m[3] > out[out.length - 1].n) era = 1;   /* 기원전은 숫자가 줄어든다: "BC 600 → 1024" 의 1024 는 서기 */
    out.push({ n: +m[3], cen: !!m[4], era: era, at: re.lastIndex, from: m.index });
  }
  /* "12~10세기" 의 앞 숫자도 세기다 */
  for (i = out.length - 2; i >= 0; i--) if (out[i + 1].cen && !out[i].cen && out[i].n <= 21 && /^\s*[~–-]\s*$/.test(s.slice(out[i].at, out[i + 1].from))) out[i].cen = true;
  return out.map(function (o, k) {
    if (o.cen) return o.era > 0 ? [(o.n - 1) * 100 + 1, o.n * 100] : [-o.n * 100, -(o.n - 1) * 100 - 1];
    var n = o.n, p = out[k - 1]; if (p && !p.cen && p.era === o.era && n < 100 && p.n >= 1000) n += Math.floor(p.n / 100) * 100;   /* 1950~53 */
    return [o.era * n, o.era * n];
  });
}
function span(t) { var y = years(t); return y.length ? [Math.min.apply(null, y.map(function (v) { return v[0]; })), Math.max.apply(null, y.map(function (v) { return v[1]; }))] : null; }
function spans(S) {
  var a = span(S.year), b = span(S.tagYear), r = [];
  if (a) r.push(a); if (b) r.push(b);
  if (typeof S.endYear === 'number' && r.length) r.push([r[0][0], Math.max(r[0][0], S.endYear)]);
  return r;
}
/* 그해를 품은 장면 가운데 기간이 가장 짧은 것. 없으면 가장 가까운 장면. 같으면 앞 장면 */
function find(y, list) {
  var best = null, k = [Infinity, Infinity];
  list.forEach(function (rs, i) { rs.forEach(function (r) {
    var gap = y < r[0] ? r[0] - y : y > r[1] ? y - r[1] : 0, len = r[1] - r[0];
    if (gap < k[0] || gap === k[0] && len < k[1]) { best = i; k = [gap, len]; }
  }); });
  return best;
}

/* ───── 상태 ───── */
var link = { year: normYear(q.get('year')), scene: normScene(q.get('scene')), lang: normLang(q.get('lang')) };
/* 통계 도구가 history 를 덧씌우기 전의 것을 잡아 둔다. 장면을 넘길 때마다 새 페이지를 본 것으로 세지 않게 하려는 것이다 */
var write = w.history && history.replaceState ? history.replaceState.bind(history) : null;
var still = /[?&](clean=(1|true|yes)|preview=60)(&|$)/i.test(location.search); try { still = still || w.top !== w.self; } catch (e) { still = true; }
var list = [], cur = -1, first = -1, forced = link.lang;

/* 이 화면의 모든 스크립트가 localStorage 의 usan_lang 을 직접 읽는다. 방문자가 언어를 고를 때까지만 링크의 언어를 돌려준다 */
if (forced) (function () {
  var ls; try { ls = w.localStorage; } catch (e) { return; }
  if (!ls) return;
  var P = w.Storage.prototype, get = P.getItem, set = P.setItem;
  try { if (get.call(ls, KEY) == null) set.call(ls, KEY, forced); } catch (e) {}
  P.getItem = function (k) { return forced && k === KEY && this === ls ? forced : get.apply(this, arguments); };
  P.setItem = function (k) { if (k === KEY && this === ls) forced = null; return set.apply(this, arguments); };
})();

function start(SCENES) {
  list = [].map.call(SCENES || [], spans);
  var i = null;
  if (link.scene != null && link.scene <= list.length) i = link.scene - 1;
  else if (link.year != null) i = find(link.year, list);
  first = i == null ? -1 : i;
  return i;
}
/* 장면을 대표하는 해. 링크로 들어온 장면이면 링크의 해를 그대로 둔다 */
function yearOf(i) {
  if (i === first && link.year != null && find(link.year, list) === i) return link.year;
  var rs = list[i] || [], c = [], k; rs.forEach(function (r) { c.push(r[0], r[1]); });
  for (k = 0; k < c.length; k++) if (find(c[k], list) === i) return c[k];
  return c.length ? c[0] : null;
}
function current() {
  var i = cur; try { if (w.ROME && w.ROME.cur) i = w.ROME.cur(); } catch (e) {}
  return { scene: i, year: i < 0 ? null : yearOf(i), lang: normLang(root.getAttribute('lang')) || 'ko' };
}
/* 공유 주소에 붙일 값. 같은 해로 시작하는 장면이 여럿이라 해만으로 못 찾는 장면은 번호도 붙인다 */
function params() {
  var c = current(), o = {};
  if (c.year != null) o.year = String(c.year);
  if (c.scene >= 0 && (c.year == null || find(c.year, list) !== c.scene)) o.scene = String(c.scene + 1);
  o.lang = c.lang; return o;
}
function sync() {
  if (still || !write || !list.length) return;
  try {
    var u = new URL(location.href), c = current(), s = u.searchParams;
    if (c.scene < 0) return;
    s.delete('year'); s.set('scene', c.scene + 1); if (!forced) s.set('lang', c.lang);
    if (u.href !== location.href) write(history.state, '', u.href);
  } catch (e) {}
}
d.addEventListener('exp:scene', function (e) { var i = e.detail && e.detail.i; if (typeof i !== 'number' || i === cur) return; var was = cur; cur = i; if (was >= 0) sync(); });
/* 언어만 바꿨을 때: 이미 장면·언어가 적힌 주소만 고친다(여는 동안 언어가 정해지는 것은 바꾼 것이 아니다) */
new MutationObserver(function () { setTimeout(function () { if (/[?&](scene|lang|year)=/.test(location.search)) sync(); }, 0); }).observe(root, { attributes: true, attributeFilter: ['lang'] });

w.USN_LINK = { version: '1.1', link: link, start: start, current: current, params: params, years: years, find: function (y) { return find(y, list); } };
})(window, document);
