/* 우산노트 · USAN FPV ENGINE v1.0 · One Earth / My Earth 좌표 (2027-01-02) — 지구의 경위도와 장면의 미터를 잇는다
   · 장면의 축: +x 동쪽 · +y 위 · -z 북쪽(heading 0). 방위각은 북쪽 0도에서 시계 방향
   · 받아들이는 사건 모양 두 가지: One Earth 의 원본(event_schema_v1: id · l · hist_year · x 경도 · y 위도 · np) 과 My Earth 가 고쳐 쓴 것(eventId · workId · startYear · lng · lat · noPin)
   · My Earth 의 저장소(usannote_mytl_v1)는 읽지도 쓰지도 않는다. 목록은 부르는 쪽이 넘긴다
   쓰기  var A = USAN_FPV.earth.anchor({ lat, lng, alt, heading });  A.toLocal({ lat, lng, alt }) → [x, y, z]   A.toGeo([x, y, z]) → { lat, lng, alt } */
(function (root) {
'use strict';
var RAD = Math.PI / 180, A = 6378137, E2 = 6.69437999014e-3;   /* WGS84 */
function ok(g) { return !!g && Number.isFinite(g.lat) && Math.abs(g.lat) <= 90 && Number.isFinite(g.lng) && Math.abs(g.lng) <= 180; }
function anchor(g) {
  if (!ok(g)) throw new Error('USAN_FPV: 위도는 ±90, 경도는 ±180 안이어야 합니다'); var s = Math.sin(g.lat * RAD), w = Math.sqrt(1 - E2 * s * s), N = A / w, M = A * (1 - E2) / (w * w * w), h0 = g.alt || 0, hd = (g.heading || 0) * RAD, c = Math.cos(hd), q = Math.sin(hd), k = Math.max(.01, Math.cos(g.lat * RAD));
  /* 기준점 둘레 몇십 km 까지 쓰는 평면. 10km 밖에서 1m 안팎 어긋난다 */
  return { lat: g.lat, lng: g.lng, alt: h0, heading: g.heading || 0,
    toLocal: function (p) { var d = p.lng - g.lng; d -= Math.round(d / 360) * 360; var e = d * RAD * (N + h0) * k, n = (p.lat - g.lat) * RAD * (M + h0); return [e * c - n * q, (p.alt || 0) - h0, -(e * q + n * c)]; },
    toGeo: function (p) { var x = p[0], n0 = -p[2], e = x * c + n0 * q, n = -x * q + n0 * c, lng = g.lng + e / ((N + h0) * k) / RAD; lng -= Math.round(lng / 360) * 360; return { lat: g.lat + n / (M + h0) / RAD, lng: lng, alt: h0 + p[1] }; },
    /* 카메라의 도는 각(라디안) ↔ 방위각(도) */ bearing: function (yaw) { var b = (-yaw / RAD + (g.heading || 0)) % 360; return b < 0 ? b + 360 : b; }, yaw: function (bearing) { return -(bearing - (g.heading || 0)) * RAD; } };
}
/* 사건 하나를 같은 모양으로. 핀이 없거나 좌표가 잘못된 사건은 playable:false */
function event(e) {
  var r = e.eventId != null ? { id: e.eventId, work: e.workId, year: e.startYear, endYear: e.endYear == null ? null : e.endYear, lat: e.lat, lng: e.lng, noPin: !!e.noPin, name: e.i18n || null } : { id: e.id, work: e.l, year: e.hist_year, endYear: e.endYear == null ? null : e.endYear, lat: e.y, lng: e.x, noPin: !!e.np, name: e.t || null };
  r.playable = !r.noPin && ok(r) && Number.isInteger(r.year) && r.year !== 0; return r;
}
/* 사건 목록 → 장면의 핀. within(m) 밖은 뺀다. 아직 오지 않은 해는 엔진의 pins() 가 거른다 */
function pins(list, a, o) { o = o || {}; return list.map(event).filter(function (e) { return e.playable; }).map(function (e) { var p = a.toLocal(e); return { id: e.id, work: e.work, year: e.year, name: e.name, lat: e.lat, lng: e.lng, r: o.r || .6, at: [p[0], (o.height ? o.height(p[0], p[2]) : 0) + (o.lift || 2), p[2]] }; }).filter(function (p) { return !o.within || Math.hypot(p.at[0], p.at[2]) <= o.within; }); }
/* 지금 보고 있는 곳을 지구본이 읽는 모양으로 */
function view(engine, a) { var P = engine.pose, g = a.toGeo(P.p), c = engine.context.get(); return { lat: g.lat, lng: g.lng, alt: g.alt, heading: a.bearing(P.yaw), pitch: P.pitch / RAD, mode: engine.mode(), work: c.work, scene: c.scene, year: c.year }; }
/* 지구본의 한 곳에서 시작한다. 아직 다다르지 않은 해이면 그 해까지만 간다 */
function visit(engine, a, to, mode) { if (!ok(to)) throw new Error('USAN_FPV: 좌표가 없는 사건입니다'); if (to.year != null) engine.context.year(to.year); var p = a.toLocal({ lat: to.lat, lng: to.lng, alt: to.alt == null ? a.alt : to.alt }); return engine.mode(mode || engine.mode() || 'FLIGHT', { at: p, yaw: to.heading == null ? 0 : a.yaw(to.heading), reset: true }); }
var api = { anchor: anchor, event: event, pins: pins, view: view, visit: visit, valid: ok };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.USAN_FPV_PARTS = root.USAN_FPV_PARTS || {}).earth = api;
})(typeof window !== 'undefined' ? window : globalThis);
