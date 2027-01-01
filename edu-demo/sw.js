/* edu-demo 폴더만 맡는 오프라인 저장소. 사이트의 sw.js 와 범위가 겹치지 않는다. 파일을 고치면 V 를 올린다 */
var V = 'edu-demo-1.2', BASE = new URL('./', self.location).pathname;
var FILES = ['./', 'index.html', 'css/app.css', 'css/fonts.css', 'js/config.js', 'js/i18n.js', 'js/content.js', 'js/site-texts.js', 'js/land.js', 'js/x-extinction.js', 'js/x-cheomseongdae.js', 'js/x-migration.js', 'js/app.js', 'vendor/usn-back.js', 'vendor/qrcode.js', 'vendor/three-r170.iife.min.js', 'vendor/usannote-logo-live.js', 'img/icon.svg', 'img/extinction.webp', 'img/cheomseongdae.webp', 'img/migration.webp', /*FONTS*/ 'fonts/sans-cn-400.woff2', 'fonts/sans-cn-700.woff2', 'fonts/sans-ja-400.woff2', 'fonts/sans-ja-700.woff2', 'fonts/sans-ko.woff2', 'fonts/sans-tw-400.woff2', 'fonts/sans-tw-700.woff2', 'fonts/title-cn.woff2', 'fonts/title-ja.woff2', 'fonts/title-ko.woff2', 'fonts/title-tw.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return /^edu-demo-/.test(n) && n !== V; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
/* 인터넷이 되면 새 파일을, 끊기거나 4초 안에 오지 않으면 저장해 둔 파일을 준다 */
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf(BASE) !== 0) return;
  var key = e.request.mode === 'navigate' ? 'index.html' : u.origin + u.pathname;
  e.respondWith(caches.open(V).then(function (c) { return c.match(key, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok && hit) c.put(e.request.mode === 'navigate' ? new URL('index.html', self.location).href : key, r.clone()); return r; });
    if (!hit) return net; return Promise.race([net.catch(function () { return hit; }), new Promise(function (f) { setTimeout(function () { f(hit); }, 4000); })]);
  }); }));
});
