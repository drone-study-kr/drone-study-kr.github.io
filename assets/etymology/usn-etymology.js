/* 우산노트 · usn-etymology.js v1.2 (2027-01-02) — 어원·상식 팝업 글을 작품에 맞게 골라 준다. 화면에는 아무것도 그리지 않는다

   쓰는 법   <script src="/assets/etymology/usn-etymology.js?v=1.2"></script>
     const hints = await getEtymologyHints('roman-empire-map', 'ko');              // 90초에 하나꼴, 첫 글은 60초
     const hints = await getEtymologyHints('ww2-map', 'zh-tw', { duration:600 });  // 10분 안에 들어가는 만큼만
     매 프레임   const h = etymologyHintAt(hints, audio.currentTime);              // 지금 띄울 글 하나 또는 null. setTimeout 으로 예약하지 않는다(규격 A04)
   옵션      duration 작품 길이(초) · every 간격(초, 60~120 으로 맞춘다, 기본 90) · first 첫 글(초, 기본 60) · hold 머무는 시간(초, 기본 10) · limit 최대 개수
             year     지금 장면의 해(기원전은 음수). 이 해보다 뒤의 일을 말하는 글은 빠진다(스포 방지, 규격 T03)
             tags     등록하지 않은 작품에서 쓸 태그 목록. 예: ['navigation','literature']
   돌려주는 것 [{ id, no, at, until, lead, hook, body, source, certainty, badge, text, tags, since }]
             badge 는 추정·전승 항목에만 있고(그 밖에는 null) text 는 badge 를 앞에 붙인 한 줄이다. 추정·전승 글을 badge 없이 띄우지 않는다
             같은 글은 한 번만 나온다. 글이 모자라면 적게 준다. 되풀이해 채우지 않는다
   작품 이름  지도·명작관의 파일 이름(theme-map.json 과 같다), 문학 지도의 책 이름, 그리고 JSON 의 alias. 모르는 작품은 빈 목록 */
(function (w) {
  'use strict';
  if (w.UsanEtymology) return;
  var D = w.document, V = '3', URL_ = new URL('../data/etymology-100.json?v=' + V, (D && D.currentScript && D.currentScript.src) || 'https://usannote.com/assets/etymology/').href, job = null;

  function lang(l) {
    l = String(l || 'ko').toLowerCase().replace('_', '-');
    if (/^(zh|tw|cn)/.test(l)) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN';
    l = l.slice(0, 2); return l === 'ko' || l === 'ja' ? l : 'en';
  }
  function load() {
    return job || (job = fetch(URL_).then(function (r) { if (!r.ok) throw new Error('etymology ' + r.status); return r.json(); }).catch(function (e) { job = null; throw e; }));
  }
  function workOf(d, id) { id = String(id || '').split(/[?#]/)[0].split('/').pop().replace(/\.html$/, ''); return d.alias[id] || id; }
  function view(d, it, l) {
    l = lang(l); var b = it.certainty === 'tradition' ? d.badge.label[l] : null;
    return { id: it.id, no: it.no, field: it.field, lead: it.lead[l], hook: it.hook[l], body: it.body[l], source: typeof it.source === 'string' ? it.source : it.source[l], certainty: it.certainty, badge: b, text: (b ? '[' + b + '] ' : '') + it.lead[l], tags: it.tags.slice(), since: it.since };
  }
  function pick(d, id, l, o) {
    o = o || {};
    var w = workOf(d, id), W = d.works[w], tags = W ? W.tags : {}, end = W ? W.end : Infinity;
    if (!W && o.tags) { tags = {}; o.tags.forEach(function (t) { tags[t] = 1; }); }
    if (o.year != null) end = Math.min(end, +o.year);
    var every = Math.min(120, Math.max(60, +o.every || 90)), first = o.first == null ? 60 : Math.max(0, +o.first), hold = Math.min(every, +o.hold || 10);
    var n = Math.min(o.limit == null ? Infinity : +o.limit, o.duration == null ? Infinity : Math.max(0, Math.floor((+o.duration - hold - first) / every) + 1));
    return d.items.map(function (it) {
      var s = 0; it.tags.forEach(function (t) { s += tags[t] || 0; });
      if (it.since != null && it.since > end) s = 0;
      if (d.region.some(function (r) { return it.tags.indexOf(r) >= 0 && !tags[r]; })) s = 0;
      if (it['for'] && it['for'].indexOf(w) >= 0) s = 100;                    /* 그 작품을 다루는 글은 맨 앞 */
      if (o.year != null && it.since != null && it.since > +o.year) s = 0;
      if (it.not && it.not.indexOf(w) >= 0) s = 0;                            /* 결말을 미리 알리는 글은 그 작품에서 뺀다 */
      return { it: it, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || a.it.no - b.it.no; }).slice(0, n).map(function (x, i) {
      var h = view(d, x.it, l); h.at = first + i * every; h.until = h.at + hold; return h;
    });
  }
  function at(hints, t) { for (var i = 0; i < hints.length; i++) if (t >= hints[i].at && t < hints[i].until) return hints[i]; return null; }

  w.UsanEtymology = { version: '1.2', load: load, pick: pick, lang: lang,
    all: function (l) { return load().then(function (d) { return d.items.map(function (it) { return view(d, it, l); }); }); } };
  w.getEtymologyHints = function (workId, l, o) { return load().then(function (d) { return pick(d, workId, l, o); }); };
  w.etymologyHintAt = at;
})(window);
