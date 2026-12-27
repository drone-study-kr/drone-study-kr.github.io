/* 우산노트 서비스 워커 (2026-12-27 bv6, manifest-bv6 와 함께)
   목적: Android Chrome/Samsung Internet 이 beforeinstallprompt(원탭 설치 팝업)를 띄우기 위한
   설치 가능 조건 — "fetch 핸들러가 있는 서비스 워커"를 충족하기 위함.
   캐시 없음: 모든 요청을 그대로 네트워크로 통과(브라우저 HTTP 캐시 규칙 그대로). 오프라인 저장 안 함.
   버전: bv6-2026-12-27 — 파일 내용 변경으로 브라우저가 새 SW를 설치·활성화(캐시 분리). */
var USAN_SW_VERSION = 'bv6-2026-12-27';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    (self.caches ? self.caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return self.caches.delete(k); }));
    }).catch(function () {}) : Promise.resolve()).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url;
  try { url = new URL(event.request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request));
});
