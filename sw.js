/* 우산노트 서비스 워커 v7.1 (2027-01-01)
   ① HTML            Network-First: 늘 새 화면을 먼저 받고, 끊겼을 때만 저장해 둔 화면을 보여 준다
   ② JS·CSS·그림·글꼴  Stale-While-Revalidate: 저장본을 바로 쓰고 뒤에서 새로 받아 바꿔 둔다. ?v= 값이 다르면 새 파일이다
   ③ JSON·SRT 등 자료  Network-First: 본문과 짝이 맞아야 하므로 저장본은 끊겼을 때만 쓴다
   ④ 소리·영상        손대지 않는다: 저장하지 않고 브라우저가 직접 받는다(구간 요청 포함)
   ⑤ 다른 저장소(/usanspec/)의 파일은 저장하지 않는다
   고치는 법: 저장 방식을 바꾸면 VERSION 을 올린다. 새 워커가 켜질 때 이름이 다른 옛 저장소는 모두 지운다
   저장해 둔 화면도 없으면 offline.html(5개국어)을 보여 준다. 주소는 그대로라 다시 연결하면 가려던 곳이 열린다 */
'use strict';
var VERSION = '7.1';
var PAGES = 'usan-pages-' + VERSION, ASSETS = 'usan-assets-' + VERSION, DATA = 'usan-data-' + VERSION;
var LIMIT = {}; LIMIT[PAGES] = 16; LIMIT[ASSETS] = 320; LIMIT[DATA] = 120;   // 넘치면 오래된 것부터 지운다
var MAX_BYTES = 8 * 1024 * 1024;                                              // 이보다 큰 응답은 저장하지 않는다
var OFFLINE = '/offline.html';
var PRECACHE = ['/', OFFLINE, '/manifest.json', '/icons/icon-192-bv6.png'];

var MEDIA = /\.(mp3|mp4|m4a|m4v|ogg|wav|webm|mov|pdf|zip)$/i;
var STATIC = /\.(js|mjs|css|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf)$/i;

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(PAGES).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
    }));
  }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k.indexOf('usan-') === 0 && !(k in LIMIT)) return caches.delete(k);
    }));
  }).catch(function () {}).then(function () { return self.clients.claim(); }));
});

function storable(res) {
  return !!res && res.status === 200 && res.type === 'basic' && !(+res.headers.get('content-length') > MAX_BYTES);
}
/* 같은 파일의 옛 ?v= 를 지우고, 저장 개수를 넘으면 오래된 것부터 지운다. 저장 공간이 모자라도 화면은 그대로 열린다 */
function save(name, req, res) {
  if (!storable(res)) return Promise.resolve();
  return caches.open(name).then(function (c) {
    return c.keys(req, { ignoreSearch: true }).then(function (old) {
      return Promise.all(old.map(function (k) { return c.delete(k); }));
    }).then(function () { return c.put(req, res); }).then(function () { return c.keys(); }).then(function (ks) {
      return Promise.all(ks.slice(0, Math.max(0, ks.length - LIMIT[name])).map(function (k) {
        return PRECACHE.indexOf(new URL(k.url).pathname) < 0 ? c.delete(k) : null;
      }));
    });
  }).catch(function () {});
}
function stored(req) {
  return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
}

function networkFirst(event, name) {
  return fetch(event.request).then(function (res) {
    event.waitUntil(save(name, event.request, res.clone()));
    return res;
  }, function (err) {
    return stored(event.request).then(function (r) { if (r) return r; throw err; });
  });
}
function staleWhileRevalidate(event) {
  var req = event.request;
  return caches.match(req).then(function (hit) {
    var fresh = fetch(req).then(function (res) {
      var put = save(ASSETS, req, res.clone());
      return { res: res, put: put };
    });
    if (hit) { event.waitUntil(fresh.then(function (f) { return f.put; }).catch(function () {})); return hit; }
    event.waitUntil(fresh.then(function (f) { return f.put; }).catch(function () {}));
    return fresh.then(function (f) { return f.res; }, function (err) {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { if (r) return r; throw err; });
    });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request, url;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin || url.pathname === '/sw.js' || MEDIA.test(url.pathname)) return;
  var other = url.pathname.indexOf('/usanspec/') === 0;
  if (req.mode === 'navigate') {
    event.respondWith((other ? fetch(req) : networkFirst(event, PAGES)).catch(function (err) {
      return caches.match(OFFLINE).then(function (r) { if (r) return r; throw err; });
    }));
    return;
  }
  if (other) return;
  if (STATIC.test(url.pathname)) { event.respondWith(staleWhileRevalidate(event)); return; }
  event.respondWith(networkFirst(event, DATA));
});
