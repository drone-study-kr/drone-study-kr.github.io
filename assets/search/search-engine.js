/* 우산노트 통합 검색 엔진 v1.0 (2027-01-01) — 화면과 떨어진 찾기 전용 코드. 서버도 외부 API 도 부르지 않는다
   자료는 scripts/build_search.py 가 만든 search-index.json(5개국어 이름 · 연도)과 search-<언어>.json(설명)이고, 처음 찾을 때 한 번만 받는다

   USAN_SEARCH.searchQuery(글, {lang, limit}) → Promise<{query, lang, total, tokens, groups:[{kind, total, items:[…]}]}>
     kind  work 작품 · scene 사건/장면 · quote 명언 · word 단어 (늘 이 차례)
     item  {score, kind, title, year, text, work, cat, color, path, scene, item, url}   url 은 사이트 맨 위에서 본 주소(?scene= · ?item= · ?lang=)
   USAN_SEARCH.load(lang)      자료를 미리 받는다
   USAN_SEARCH.provider = f    2단계(문장으로 묻는 검색)를 붙이는 자리. f(글, 옵션, 기본찾기) 가 같은 모양을 돌려주면 화면은 고치지 않아도 된다. 실패하거나 null 을 주면 기본 찾기로 돌아온다

   어느 언어로 쳐도 이름을 찾고, 설명은 보는 언어에서 찾는다. 'BC 332' · '기원전 332년' · '紀元前332' · '-332' · '1492' 는 해로 읽어 그해를 품은 장면을 짧은 기간부터 보여 준다 */
(function (w, factory) { var x = factory(w); if (typeof module === 'object' && module.exports) module.exports = x; else w.USAN_SEARCH = x; })(typeof window === 'object' ? window : this, function (w) {
'use strict';
var REV = '1c7cb1df88';
var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], KINDS = ['work', 'scene', 'quote', 'word'], KOF = { w: 'work', s: 'scene', e: 'scene', q: 'quote', d: 'word' };
/* 종류 이름만 치면 그 종류를 모두, 다른 말과 함께 치면 그 종류에서만 찾는다 */
var WORDS = {
  quote: ['명언', '명언집', 'quote', 'quotes', '名言', '格言'],
  work: ['작품', 'works', '作品'],
  word: ['단어', '단어장', '용어', 'glossary', 'words', '単語', '用語', '單字', '單詞', '词汇', '單字本', '单词'],
  scene: ['사건', '장면', 'events', 'scenes', '出来事', '場面', '事件', '場景', '场景']
};
var BASE = '', core = null, text = {}, wait = {};
try { BASE = new URL('./', w.document.currentScript.src).href; } catch (e) {}

function langOf(v) { v = String(v || '').toLowerCase().replace('_', '-'); if (/^zh/.test(v)) return /tw|hk|mo|hant/.test(v) ? 'zh-TW' : 'zh-CN'; v = v.slice(0, 2); return LANGS.indexOf(v) >= 0 ? v : v ? 'en' : 'ko'; }
/* 비교용 글: 전각과 반각, 대소문자, 라틴 글자의 부호를 맞추고 문장 부호는 빈칸으로. 큰 수의 쉼표는 지운다 */
function plain(s) {
  return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, function (c) { return c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); })
    .replace(/(\d),(?=\d{3})/g, '$1').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
}
/* a = 낱말 사이를 띄운 글(라틴 글자와 숫자는 낱말 첫머리만 맞춘다), b = 모두 붙인 글(한중일은 띄어쓰기가 달라도 찾는다) */
function hay(s) { var p = plain(s); return { a: ' ' + p, b: p.replace(/ /g, '') }; }
var CJK = /[\u1100-\u11ff\u3040-\u30ff\u3130-\u318f\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/;
/* 한글은 치는 도중의 글자로도 찾는다: '희마' → 희망봉, '포톳' → 포토시 */
var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
function jamo(s) { return s.replace(/[\uac00-\ud7a3]/g, function (c) { var n = c.charCodeAt(0) - 0xac00; return CHO[Math.floor(n / 588)] + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28]; }); }

/* 0 = 없음, 3 = 똑같음, 2 = 첫머리, 1 = 안에 있음 */
function hit(h, t) {
  if (!h.b) return 0;
  if (t.cjk) { var i = h.b.indexOf(t.b); if (i < 0) return 0; return i ? 1 : h.b.length === t.b.length ? 3 : 2; }
  var k = h.a.indexOf(' ' + t.a); if (k < 0) return 0;
  return k ? 1 : h.a.length === t.a.length + 1 ? 3 : 2;
}
function hitJamo(h, t) { if (h.j == null) h.j = jamo(h.b); var i = h.j.indexOf(t.j); return i < 0 ? 0 : i ? 1 : 2; }

/* ── 해 ── */
var ERA = { bc: '(?:b\\.?\\s?c\\.?(?:\\s?e\\.?)?|기원전|紀元前|公元前|西元前|前)', ad: '(?:a\\.?d\\.?|c\\.?e\\.?|기원후|서기|紀元後|西暦|公元|西元)' };
var YEAR = new RegExp('(?:^|\\s)(?:(' + ERA.bc + ')|(' + ERA.ad + ')|(-))?\\s*(\\d{1,5})\\s*(?:年|년)?\\s*(?:(b\\.?c\\.?(?:e\\.?)?)|(a\\.?d\\.?|c\\.?e\\.?))?(?:년|年)?(?=\\s|$)', 'i');
function yearOf(s) {
  var m = YEAR.exec(s); if (!m) return null; var n = +m[4], era = m[1] || m[2] || m[3] || m[5] || m[6];
  if (!n || n > 9999 || !era && !/년|年/.test(m[0]) && m[4].length < 3) return null;
  return { y: m[1] || m[3] || m[5] ? -n : n, rest: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).trim(), num: m[4], era: !!era };
}
function yearScore(r, y) {
  if (!r) return 0; var len = r[1] - r[0]; if (y < r[0] || y > r[1]) return 0;
  return (len === 0 ? 90 : y === r[0] || y === r[1] ? 70 : 50) - Math.min(40, Math.log(1 + len) * 6);
}

/* ── 자료 ── */
function get(f) { return wait[f] = wait[f] || fetch(BASE + f + '?v=' + REV).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }).catch(function (e) { delete wait[f]; throw e; }); }
function feed(a) { core = a; a.H = a.rows.map(function (r) { return r[4].map(hay); }); }
function feedText(l, t) { text[l] = t.rows.map(function (r) { return { y: r[0], s: r[1], w: r[2] || '', H: null }; }); }
function load(lang) {
  var l = langOf(lang); if (core && text[l]) return Promise.resolve();
  return Promise.all([get('search-index.json'), get('search-' + l.toLowerCase() + '.json')]).then(function (a) {
    if (a[0].rev !== a[1].rev) { wait = {}; throw new Error('검색 자료의 짝이 맞지 않음'); }   /* 배포 도중에 섞여 받은 경우. 다음에 다시 받는다 */
    if (!core) feed(a[0]); if (!text[l]) feedText(l, a[1]);
  });
}

/* ── 찾기 ── */
var W = { title: [0, 50, 70, 100], other: [0, 38, 58, 90], word: [0, 28, 32, 40], year: [0, 24, 26, 30], text: [0, 18, 20, 22] };
function rank(li, T, toks, how) {
  var rows = core.rows, out = [], i, k, n, best, total, s, where;
  for (i = 0; i < rows.length; i++) {
    total = 0; where = '';
    for (k = 0; k < toks.length; k++) {
      var t = toks[k], h = core.H[i], m = h.length > 1 ? li : 0; best = W.title[how(h[m], t)]; s = best ? 'title' : '';
      if (best < 100) for (n = 0; n < h.length; n++) if (n !== m) { var v = W.other[how(h[n], t)]; if (v > best) { best = v; s = 'other'; } }
      if (!best) { var x = T[i]; if (!x.H) x.H = { w: hay(x.w), y: hay(x.y), s: hay(x.s) };
        if ((best = W.word[how(x.H.w, t)])) s = 'word'; else if ((best = W.year[how(x.H.y, t)])) s = 'year'; else if ((best = W.text[how(x.H.s, t)])) s = 'text'; }
      if (!best) { total = 0; break; } total += best; if (s === 'word') where = s;
    }
    if (total) out.push({ i: i, v: total / toks.length - Math.min(8, core.H[i][core.H[i].length > 1 ? li : 0].b.length * .2), word: where === 'word' });
  }
  return out;
}
function around(s, toks) {   /* 찾은 낱말이 설명에 없을 때, 그 낱말이 든 자리를 보여 준다 */
  var i = -1; toks.forEach(function (t) { if (i < 0) i = s.toLowerCase().indexOf(t.raw.toLowerCase()); }); if (i < 0 || s.length < 90) return s;
  var a = Math.max(0, i - 24); if (a) a = Math.max(a, s.lastIndexOf(' ', i - 1) + 1 > i - 40 ? s.indexOf(' ', a) + 1 : a); return (a ? '…' : '') + s.slice(a, a + 90).trim() + '…';
}
function tok(s) { var p = plain(s), b = p.replace(/ /g, ''); return { raw: s, a: p, b: b, j: jamo(b), cjk: CJK.test(p) }; }
function make(i, lang, li, note, v) {
  var r = core.rows[i], T = text[lang][i], wk = core.works[r[1]], W0 = core.rows[core.first[r[1]]][4], n = r[4], q = [], k = KOF[r[0]];
  if (k !== 'work') q.push((typeof r[2] === 'number' ? 'scene=' : 'item=') + encodeURIComponent(r[2])); q.push('lang=' + lang);
  return { score: Math.round(v * 10) / 10, kind: k, title: n[n.length > 1 ? li : 0], year: T.y, text: note || T.s, work: k === 'work' ? '' : W0[W0.length > 1 ? li : 0], cat: wk[1], color: wk[2], path: wk[0], scene: typeof r[2] === 'number' ? r[2] || null : null, item: typeof r[2] === 'string' ? r[2] : null, url: wk[0] + '?' + q.join('&') };
}
function local(query, o) {
  o = o || {}; var lang = langOf(o.lang), limit = o.limit || 20;
  return load(lang).then(function () {
    if (!core.first) { core.first = {}; core.rows.forEach(function (r, i) { if (r[0] === 'w') core.first[r[1]] = i; }); }
    return pick(String(query || ''), lang, limit);
  });
}
function pick(query, lang, limit) {
  var li = LANGS.indexOf(lang), T = text[lang], raw = query.normalize('NFKC').replace(/(\d),(?=\d{3})/g, '$1').trim(), only = null, seen = {}, list = [], toks;
  raw = raw.replace(/([가-힣])[ㄱ-ㅎㅏ-ㅣ]+$/, '$1');   /* 치는 중인 낱자 */
  var parts = raw.split(/\s+/).filter(function (x) { return plain(x); }), kinds = [];
  parts = parts.filter(function (x) { var q = x.toLowerCase(), k = KINDS.filter(function (n) { return WORDS[n].indexOf(q) >= 0; })[0]; if (k && !only) { only = k; kinds.push(x); return false; } return true; });
  function push(a, add) { a.forEach(function (x) { if (only && KOF[core.rows[x.i][0]] !== only) return; x.v += add || 0; var p = seen[x.i]; if (p) { if (x.v > p.v) { p.v = x.v; p.word = x.word; } } else { seen[x.i] = x; list.push(x); } }); }
  function words(a) { toks = a.map(tok); if (!toks.length) return []; var r = rank(li, T, toks, hit); if (toks.length > 1 && CJK.test(raw)) { var one = [tok(a.join(''))], z = rank(li, T, one, hit); r = r.concat(z.map(function (x) { x.v += 5; return x; })); }
    if (!r.length && toks.some(function (t) { return /[가-힣]/.test(t.b); })) r = rank(li, T, toks, function (h, t) { return /[가-힣]/.test(t.b) ? hitJamo(h, t) : hit(h, t); }); return r; }
  if (only && !parts.length) { toks = []; core.rows.forEach(function (r, i) { if (KOF[r[0]] === only) list.push({ i: i, v: 1 }); }); }
  else {
    var s = parts.join(' '), y = yearOf(s);
    if (y) {
      var rest = y.rest ? words(y.rest.split(/\s+/)) : null, ok = {}; if (rest) rest.forEach(function (x) { ok[x.i] = x.v; });
      var ya = []; core.rows.forEach(function (r, i) { var v = yearScore(r[3], y.y); if (!v || rest && ok[i] == null) return; ya.push({ i: i, v: v + (rest ? ok[i] / 2 : 0) - (r[0] === 'e' && typeof r[2] === 'string' ? 3 : 0) }); }); push(ya);
      if (!y.era) push(words(parts), -20); else toks = toks || [];
      if (!y.rest) toks = [tok(y.num)];
    } else if (parts.length) push(words(parts));
    if (!list.length && only) { only = null; push(words(raw.split(/\s+/))); }   /* '사건의 지평선'처럼 종류 이름이 정말 찾는 말일 때 */
  }
  toks = toks || [];
  list.sort(function (a, b) { return b.v - a.v || a.i - b.i; });
  var groups = KINDS.map(function (k) { var a = list.filter(function (x) { return KOF[core.rows[x.i][0]] === k; }); return { kind: k, total: a.length, items: a.slice(0, limit).map(function (x) { return make(x.i, lang, li, x.word && KOF[core.rows[x.i][0]] !== 'quote' ? around(T[x.i].w, toks) : '', x.v); }) }; }).filter(function (g) { return g.total; });
  return { query: query, lang: lang, total: list.length, tokens: toks.map(function (t) { return t.raw; }), groups: groups };
}
var api = { version: '1.0', langs: LANGS, kinds: KINDS, provider: null, load: load, langOf: langOf, local: local,
  searchQuery: function (q, o) {
    if (typeof api.provider !== 'function') return local(q, o);
    return Promise.resolve().then(function () { return api.provider(q, o, local); }).then(function (r) { return r && Array.isArray(r.groups) ? r : local(q, o); }, function () { return local(q, o); });
  },
  _feed: function (a, l, t) { feed(a); feedText(l, t); }, _year: yearOf };
return api;
});
