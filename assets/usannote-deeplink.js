/*! usannote-deeplink.js v1.1 (2027-01-02) — 지도 9편 공용 주소 옵션
   붙이는 법: 지도 html 의 <head> 맨 앞(언어를 읽는 첫 스크립트보다 먼저), defer 없이
     <script src="assets/usannote-deeplink.js?v=1.1"></script>

   ?year=117      그해가 들어 있는 장면. 기원전은 -44 또는 BC44. 딱 맞는 장면이 없으면 가장 가까운 장면
   ?scene=5       장면 번호(1부터). year 와 함께 오면 scene 이 먼저다
   ?lang=en       ko · en · ja · zh-TW · zh-CN (대소문자 무관, zh-Hant · zh-Hans · jp · kr 도 읽는다)
   잘못된 값은 조용히 무시하고 원래 화면을 연다.

   · 연도표를 따로 두지 않는다. 각 지도의 장면 자료(year · tagYear · endYear)를 그 자리에서 읽는다
   · 링크의 언어는 이 화면에만 적용하고 방문자가 저장해 둔 언어는 바꾸지 않는다.
     저장된 언어가 없는 첫 방문이면 저장해서 다음 지도도 같은 언어로 열리게 한다
   · 옵션이 붙은 주소로 들어왔을 때만, 장면·언어를 바꾸면 주소창도 따라 바뀐다(새로고침해도 보던 자리)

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
   "BC 509~264" "기원전 27~서기 14년" "1545~17C" "기원전 12~10세기" "1914.06~08" "1914년 6~8월" "427–475"
   v1.1: 화면의 글도 읽는다. "紀元前264〜146年" "西元前27~西元14年" "紀元前27~紀元後14年" "336–334 BC" "12th–10th century BC"
   예전에는 紀元前·西元前·公元前 을 몰라 기원전 264년이 서기 264년이 되었다. 다섯 언어의 글을 먼저 한 가지 표기로 바꾼 뒤 같은 규칙으로 읽는다 */
var MON = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?';
var PLAIN = [[/[〜～]/g, '~'], [/紀元前|西元前|公元前/g, '기원전 '], [/(^|[\s~–→·(（、，])前(?=\s*\d)/g, '$1기원전 '], [/紀元後|紀元|西暦|西元|公元/g, '서기 '], [/世[紀纪]/g, '세기'],
  [new RegExp(MON + '\\s+\\d{1,2}(?!\\d)(?:\\s*[~–-]\\s*(?:' + MON + '\\s+)?\\d{1,2}(?!\\d))?,?', 'g'), ' '], [new RegExp('(^|\\D)\\d{1,2}(?:\\s*[~–-]\\s*\\d{1,2})?\\s+' + MON + '(?![a-z])', 'g'), '$1 '],
  [/(\d+)(?:st|nd|rd|th)?(\s*[~–-]\s*)(\d+)(?:st|nd|rd|th)[\s-]+centur(?:y|ies)/gi, '$1$2$3세기'], [/(\d+)(?:st|nd|rd|th)[\s-]+centur(?:y|ies)/gi, '$1세기'],
  [/(\d+(?:세기)?(?:\s*[~–-]\s*\d+(?:세기)?)?)\s*(?:BCE?|B\.C\.)(?![A-Za-z])(?!\s*\d)/g, '기원전 $1']];
function years(t) {
  var s = String(t == null ? '' : t), out = [], era = 1, m, i;
  PLAIN.forEach(function (r) { s = s.replace(r[0], r[1]); });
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
var had = { year: link.year != null, scene: link.scene != null, lang: !!link.lang };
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
  if (!(had.year || had.scene || had.lang) || !list.length) return;
  try {
    var u = new URL(location.href), c = current(), p = params(), s = u.searchParams;
    if ((had.year || had.scene) && c.scene >= 0) {
      if (had.scene) { s.set('scene', c.scene + 1); if (had.year) { if (p.year) s.set('year', p.year); else s.delete('year'); } }
      else { if (p.year) s.set('year', p.year); else s.delete('year'); if (p.scene) s.set('scene', p.scene); else s.delete('scene'); }
    }
    if (had.lang && !forced) s.set('lang', c.lang);
    if (u.href !== location.href) history.replaceState(history.state, '', u.href);
  } catch (e) {}
}
d.addEventListener('exp:scene', function (e) { var i = e.detail && e.detail.i; if (typeof i !== 'number' || i === cur) return; var was = cur; cur = i; if (was >= 0) sync(); });
if (had.lang) new MutationObserver(function () { setTimeout(sync, 0); }).observe(root, { attributes: true, attributeFilter: ['lang'] });

w.USN_LINK = { version: '1.1', link: link, start: start, current: current, params: params, years: years, find: function (y) { return find(y, list); } };
})(window, document);
