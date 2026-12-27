/* 우산노트 서비스 워커 (2026-12-27, manifest-bv4 와 함께)
   목적: Android Chrome/Samsung Internet 이 beforeinstallprompt(원탭 설치 팝업)를 띄우기 위한
   설치 가능 조건 — "fetch 핸들러가 있는 서비스 워커"를 충족하기 위함.
   캐시 없음: 모든 요청을 그대로 네트워크로 통과(브라우저 HTTP 캐시 규칙 그대로). 오프라인 저장 안 함. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url;
  try { url = new URL(event.request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request));
});
