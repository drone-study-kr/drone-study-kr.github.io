/* 우산노트 서비스 워커 v8.0 (2027-01-02) — pwa/sw.js 가 원본이다. main 에서는 사이트 맨 위의 /sw.js 로 복사해야 전체 쪽에 적용된다(pwa/INTEGRATION.md)
   ① HTML                    Network-First: 늘 새 화면을 먼저 받고, 끊겼을 때만 저장본을 보여 준다
   ② JS·CSS·그림·글꼴·GeoJSON, ?v= 가 붙은 자료
                             Cache-First: 저장본이 있으면 바로 쓴다. 저장한 지 오래된 것만(?v= 있음 1일, 없음 10분) 뒤에서 확인해 바꿔 둔다
   ③ ?v= 가 없는 JSON·SRT     Network-First: 본문과 짝이 맞아야 하므로 저장본은 끊겼을 때만 쓴다
   ④ 소리·영상·PDF           손대지 않는다. 저장하지 않고 브라우저가 직접 받는다(구간 요청 포함)
   ⑤ 다른 저장소(/usanspec/)의 파일은 저장하지 않는다
   ⑥ 자주 본 지도·글          이 기기에서 두 번 이상 연 지도와 블로그 글을 셋씩 골라 지우지 않고, 홈에 올 때 새 판을 미리 받아 둔다
                             횟수는 이 브라우저의 캐시 저장소에만 있고 밖으로 보내지 않는다
   고치는 법
     VERSION  올리면 열려 있는 홈에 '새 버전 적용' 알림이 뜬다. 저장본은 그대로 이어 쓴다
     STORE    저장 형식을 바꿀 때만 올린다. 이름이 다른 옛 저장소를 모두 지우므로 오프라인 저장본이 사라진다 */
'use strict';
var VERSION = '8.0';
var STORE = 's8';
var PAGES = 'usan-pages-' + STORE, ASSETS = 'usan-assets-' + STORE, DATA = 'usan-data-' + STORE, META = 'usan-meta-' + STORE;
var LIMIT = {}; LIMIT[PAGES] = 24; LIMIT[ASSETS] = 360; LIMIT[DATA] = 120; LIMIT[META] = 1;   // 넘치면 오래된 것부터 지운다(⑥은 빼고)
var MAX_BYTES = 8 * 1024 * 1024;                     // 이보다 큰 응답은 저장하지 않는다
var OFFLINE = '/offline.html';
var PRECACHE = ['/', OFFLINE, '/manifest.json', '/icons/icon-192-bv6.png'];

var MEDIA = /\.(mp3|mp4|m4a|m4v|ogg|wav|webm|mov|pdf|zip)$/i;
var STATIC = /\.(js|mjs|css|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|geojson)$/i;
var FRESH_V = 24 * 3600e3, FRESH = 10 * 60e3;         // ② 를 뒤에서 다시 확인하기까지
var PIN_MIN = 2, PIN_EACH = 3, HALF = 30 * 864e5;     // ⑥ 두 번부터, 종류마다 셋, 30일마다 횟수의 무게가 절반
var WARM_GAP = 6 * 3600e3, MAX_URLS = 160, MAX_WORKS = 40;
var BOOK = '/__usan_visits.json';                     // META 안에만 있는 이름. 서버에는 없다

/* ───── 설치와 켜짐 ───── */
self.addEventListener('install', function (event) {
  /* 첫 화면과 오프라인 안내를 받지 못하면 설치를 그만두고 다음에 다시 한다. 여기서 skipWaiting 을 부르지 않는다: 새 판은 사람이 [새 버전 적용] 을 누르거나 창을 모두 닫으면 켜진다 */
  event.waitUntil(Promise.all(PRECACHE.map(function (u) {
    return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
      if (!storable(r)) throw new Error(u + ' ' + r.status);
      var home = u === '/' ? r.clone().text() : null;
      return caches.open(PAGES).then(function (c) { return c.put(u, r); }).then(function () { return home; });
    }).catch(function (e) { if (u === '/' || u === OFFLINE) throw e; });
  })).then(function (a) { return fill(refs(a[0] || '', '/')).catch(function () {}); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k.indexOf('usan-') === 0 && !(k in LIMIT)) return caches.delete(k);
    }));
  }).catch(function () {}).then(function () { return self.clients.claim(); }));
});

/* ───── 저장 ───── */
function storable(res) {
  return !!res && res.status === 200 && res.type === 'basic' && !res.redirected && !(+res.headers.get('content-length') > MAX_BYTES);
}
function path(u) { return new URL(u, self.location.origin).pathname; }
/* 같은 파일의 옛 ?v= 를 지우고, 개수를 넘으면 오래된 것부터 지운다. 저장 공간이 모자라도 화면은 그대로 열린다 */
function save(name, req, res) {
  if (!storable(res)) return Promise.resolve();
  return caches.open(name).then(function (c) {
    return c.keys(req, { ignoreSearch: true }).then(function (old) {
      return Promise.all(old.map(function (k) { return c.delete(k); }));
    }).then(function () { return c.put(req, res); }).then(function () { return c.keys(); }).then(function (ks) {
      var over = ks.length - LIMIT[name];
      if (over <= 0) return;
      return book().then(function (b) {
        var keep = kept(b);
        return Promise.all(ks.filter(function (k) { return !keep[path(k.url)]; }).slice(0, over).map(function (k) { return c.delete(k); }));
      });
    });
  }).catch(function () {});
}
/* 어느 저장소에 어떻게 둘지. null 이면 손대지 않는다 */
function plan(url) {
  if (url.origin !== self.location.origin || url.pathname === '/sw.js' || url.pathname === BOOK || url.pathname.indexOf('/usanspec/') === 0 || MEDIA.test(url.pathname)) return null;
  if (STATIC.test(url.pathname)) return { name: ASSETS, first: true };
  return { name: DATA, first: url.searchParams.has('v') };
}
function stored(req) {
  return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
}
/* 끊겼을 때 여는 화면: 그대로 → 물음표 뒤를 뺀 주소 → .html 을 붙이거나 index.html 을 뗀 주소 */
function storedPage(req) {
  return stored(req).then(function (r) {
    if (r) return r;
    var p = path(req.url), q = /\/index\.html$/.test(p) ? p.slice(0, -10) : /\/$|\.\w+$/.test(p) ? '' : p + '.html';
    return q ? caches.match(q, { ignoreSearch: true }) : undefined;
  });
}

/* ───── 요청 ───── */
/* GitHub Pages 의 HTML 은 브라우저가 10분 동안 묻지 않고 다시 쓴다. 화면만은 서버에 바뀌었는지 묻는다(그대로면 304). 뒤로 가기는 브라우저가 정한 대로 둔다 */
function ask(req) {
  if (req.mode === 'navigate' && req.cache === 'default') try { return fetch(req, { cache: 'no-cache' }); } catch (e) {}
  return fetch(req);
}
function networkFirst(event, name, find) {
  return ask(event.request).then(function (res) {
    event.waitUntil(save(name, event.request, res.clone()));
    return res;
  }, function (err) {
    return find(event.request).then(function (r) { if (r) return r; throw err; });
  });
}
function aged(res, url) {
  var t = Date.parse(res.headers.get('date') || '');
  return !(Date.now() - t < (url.searchParams.has('v') ? FRESH_V : FRESH));
}
function cacheFirst(event, name, url) {
  var req = event.request;
  return caches.match(req).then(function (hit) {
    if (hit) {
      if (aged(hit, url)) event.waitUntil(fetch(new Request(req, { cache: 'no-cache' })).then(function (r) { return save(name, req, r); }).catch(function () {}));
      return hit;
    }
    return networkFirst(event, name, stored);
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request, url;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    if (MEDIA.test(url.pathname)) return;
    var other = url.pathname.indexOf('/usanspec/') === 0;
    event.respondWith((other ? fetch(req) : networkFirst(event, PAGES, storedPage)).catch(function (err) {
      return caches.match(OFFLINE).then(function (r) { if (r) return r; throw err; });
    }));
    return;
  }
  var p = plan(url);
  if (!p) return;
  var want = /^(no-store|no-cache|reload)$/.test(req.cache);   // 쪽이 일부러 새 것을 달라고 한 요청
  event.respondWith(p.first && !want ? cacheFirst(event, p.name, url) : networkFirst(event, p.name, stored));
});

/* ───── ⑥ 자주 본 지도·글 ───── */
function kind(p) { return /-map(\.html)?$/.test(p) ? 'map' : /^\/blog\/.+\/[^/]+$/.test(p) ? 'text' : ''; }
function book() {
  return caches.open(META).then(function (c) { return c.match(BOOK); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; })
    .then(function (b) { return b && b.works ? b : { works: {}, warm: 0 }; });
}
var line = Promise.resolve();                         // 횟수표는 한 번에 하나씩만 고친다
function edit(fn) {
  line = line.then(book).then(function (b) {
    fn(b);
    var ks = Object.keys(b.works).sort(function (x, y) { return b.works[y].t - b.works[x].t; });
    ks.slice(MAX_WORKS).forEach(function (k) { delete b.works[k]; });
    return caches.open(META).then(function (c) { return c.put(BOOK, new Response(JSON.stringify(b), { headers: { 'content-type': 'application/json' } })); });
  }).catch(function () {});
  return line;
}
function pins(b) {
  var now = Date.now(), score = function (k) { return b.works[k].n * Math.pow(.5, (now - b.works[k].t) / HALF); }, out = [];
  ['map', 'text'].forEach(function (x) {
    out = out.concat(Object.keys(b.works).filter(function (k) { return kind(k) === x && b.works[k].n >= PIN_MIN; }).sort(function (m, n) { return score(n) - score(m); }).slice(0, PIN_EACH));
  });
  return out;
}
function kept(b) {
  var m = {};
  PRECACHE.forEach(function (u) { m[u] = 1; });
  pins(b).forEach(function (k) { m[k] = 1; b.works[k].urls.forEach(function (u) { m[path(u)] = 1; }); });
  return m;
}
/* 본문에 적힌 JS·CSS·자료 주소 */
function refs(html, base) {
  var out = [], m, re = /(?:src|href|data-episode)="([^"<>\s]+\.(?:js|css|json|geojson)(?:\?[^"<>\s]*)?)"/g;
  while ((m = re.exec(html)) && out.length < MAX_URLS) {
    try { var u = new URL(m[1], new URL(base, self.location.origin)); if (plan(u) && out.indexOf(u.href) < 0) out.push(u.href); } catch (e) {}
  }
  return out;
}
/* 아직 없는 것만 네 개씩 받아 둔다 */
function fill(urls) {
  var list = urls.slice();
  function next() {
    var u = list.shift(); if (!u) return Promise.resolve();
    var p = plan(new URL(u));
    return (p ? caches.match(u).then(function (r) { if (!r) return fetch(u).then(function (x) { return save(p.name, new Request(u), x); }); }) : Promise.resolve()).catch(function () {}).then(next);
  }
  return Promise.all([next(), next(), next(), next()]);
}
function clean(urls) {
  return (Array.isArray(urls) ? urls : []).slice(0, MAX_URLS).filter(function (u) { try { return !!plan(new URL(u)); } catch (e) { return false; } });
}
/* 방금 본 쪽이 실제로 부른 파일을 모두 갖춰 둔다. 워커가 켜지기 전에 지나간 첫 방문의 파일도 여기서 채운다 */
function keep(d, from) {
  var page = path(from), urls = clean(d.urls);
  var ready = d.saver ? Promise.resolve() : caches.match(page, { ignoreSearch: true }).then(function (r) {
    if (!r) return fetch(page).then(function (x) { return save(PAGES, new Request(page), x); });
  }).catch(function () {}).then(function () { return fill(urls); });
  if (!kind(page)) return ready;
  return Promise.all([ready, edit(function (b) {
    var w = b.works[page] || (b.works[page] = { n: 0, t: 0, urls: [] }), seen = {};
    if (d.visit) { w.n++; w.t = Date.now(); }
    w.urls = urls.concat(w.urls).filter(function (u) { var p = path(u); if (seen[p]) return false; return seen[p] = 1; }).slice(0, MAX_URLS);
  })]);
}
/* 자주 본 쪽의 새 판을 미리 받는다. 바뀐 것이 없으면 쪽마다 확인 한 번(304)으로 끝난다 */
function warm(force) {
  var go = [];
  return edit(function (b) { if (force || Date.now() - (b.warm || 0) > WARM_GAP) { b.warm = Date.now(); go = pins(b).map(function (k) { return [k, b.works[k].urls]; }); } }).then(function () {
    return go.reduce(function (q, w) {
      return q.then(function () { return fetch(new Request(w[0], { cache: 'no-cache' })); }).then(function (r) {
        if (!storable(r)) return;
        return r.clone().text().then(function (t) {
          var now = refs(t, w[0]), has = {}; now.forEach(function (u) { has[path(u)] = 1; });
          var all = now.concat(w[1].filter(function (u) { return !has[path(u)]; })).slice(0, MAX_URLS);
          return fill(all).then(function () { return save(PAGES, new Request(w[0]), r); })
            .then(function () { return edit(function (b) { if (b.works[w[0]]) b.works[w[0]].urls = all; }); });
        });
      }).catch(function () {});
    }, Promise.resolve());
  });
}

/* ───── 쪽(pwa/usan-pwa.js)이 보내는 말 ───── */
self.addEventListener('message', function (event) {
  var d = event.data || {}, from = event.source && event.source.url;
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  else if (d.type === 'USAN_KEEP' && from) event.waitUntil(keep(d, from));
  else if (d.type === 'USAN_WARM') event.waitUntil(warm(d.force).then(function () { if (event.ports[0]) event.ports[0].postMessage('ok'); }));
  else if (d.type === 'USAN_INFO' && event.ports[0]) event.waitUntil(book().then(function (b) { event.ports[0].postMessage({ version: VERSION, store: STORE, pins: pins(b), works: b.works }); }));
});
