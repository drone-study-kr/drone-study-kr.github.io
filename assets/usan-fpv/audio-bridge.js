/* 우산노트 · USAN FPV ENGINE v1.0 · 오디오 잇기 (2027-01-02) — 이벤트 훅을 USAN AUDIO ENGINE(feat/usan-audio-v1)의 play(ID) · stop(ID) 로 옮겨 적는 표
   소리를 만들지도 내려받지도 않는다. 어느 훅에 어느 ID 를 쓸지는 TABLE 한 곳에서만 바꾼다. 그 모듈에 없는 ID 나 아직 파일이 없는 칸은 그쪽이 조용히 건너뛴다
   쓰기  var off = USAN_FPV_AUDIO.link(E, USAN_AUDIO);      표를 바꾸려면 link(E, USAN_AUDIO, { onFootstep: 'walk_stone' })
   발소리는 2027-01-02 의 목록에 맞는 ID 가 없어 비워 두었다 */
(function (root) {
'use strict';
/* 값: ID 글자 · null · 함수(이벤트) → ID 글자 또는 null */
var TABLE = {
  onFootstep: null,
  onHoofstep: function (e) { return e.gait === 'horseGallop' ? 'war_horse_gallop' : null; },
  onVehicleLoop: function (e) { return e.vehicle === 'ship' ? 'sea_wooden_hull' : null; },
  onSailCreak: 'sea_sail_rope', onSceneChange: 'ui_scene_transition', onPinClick: 'ui_map_pin',
  onEnvironmentChange: function (e) { return e.to === 'underwater' || e.to === 'space' ? 'science_deep_resonance' : e.to === 'outdoor' && e.mode === 'VOYAGE' ? 'sea_ocean_swell' : null; }
};
function link(E, A, more) {
  if (!A || typeof A.play !== 'function' || typeof A.stop !== 'function') throw new Error('USAN_FPV_AUDIO: play(ID) 와 stop(ID) 가 있는 모듈이 필요합니다');
  var T = Object.assign({}, TABLE, more), hold = {}, hoof = 0, off = [];
  function id(n, e) { var v = T[n]; return typeof v === 'function' ? v(e) : v; }
  function opt(e, db) { return { pan: Math.max(-1, Math.min(1, e.pan || 0)) * .7, gainDb: db || 0 }; }
  /* 이어지는 소리는 자리(slot)마다 하나만 */ function set(slot, next, o) { if (hold[slot] === next) return; if (hold[slot]) A.stop(hold[slot], .6); hold[slot] = next; if (next) A.play(next, o); }
  function once(n) { off.push(E.on(n, function (e) { var k = id(n, e); if (k) A.play(k, opt(e, e.strength ? 12 * (e.strength - 1) : 0)); })); }
  ['onFootstep', 'onSailCreak', 'onSceneChange', 'onPinClick'].forEach(once);
  off.push(E.on('onHoofstep', function (e) { var k = id('onHoofstep', e); clearTimeout(hoof); set('hoof', k, opt(e)); if (k) hoof = setTimeout(function () { set('hoof', null); }, 450); }));
  off.push(E.on('onVehicleLoop', function (e) { set('vehicle', e.state === 'stop' ? null : id('onVehicleLoop', e), opt(e)); }));
  off.push(E.on('onEnvironmentChange', function (e) { set('air', id('onEnvironmentChange', e), {}); }));
  off.push(E.on('onFpvToggle', function (e) { if (!e.on) { clearTimeout(hoof); Object.keys(hold).forEach(function (s) { set(s, null); }); } }));
  return function () { clearTimeout(hoof); off.forEach(function (f) { f(); }); Object.keys(hold).forEach(function (s) { set(s, null); }); };
}
var api = { link: link, TABLE: TABLE };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.USAN_FPV_AUDIO = api;
})(typeof window !== 'undefined' ? window : globalThis);
