/* One Earth 연결부 — 카드의 위인 초상(app.js 의 faces)은 USAN_MASTER.use('people') 로 이 허브에서 받는다. 여기서는 효과음만 잇는다 */
(function (w, d) {
'use strict';
var M = w.USAN_MASTER;
M.adapters['one-earth'] = function (M, h) {
  var was = '', c = d.getElementById('card'), id = h.sfx['one-earth'].open;
  M.sound(function (k, val, go) {
    (function put(n) { var host = d.querySelector('.oe-pan'); if (!host) { if (n) setTimeout(function () { put(n - 1); }, 500); return; }
      var b = d.createElement('button'), B = host.querySelector('button'); b.type = 'button'; b.className = 'oe-sfx'; b.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;margin-top:8px;padding:0 12px;border:1px solid var(--usn-hair,rgba(201,164,84,.28));border-radius:8px;background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer';
      function paint() { b.innerHTML = '<span></span><b></b>'; var i = M.li(); b.firstChild.textContent = k(i); b.lastChild.textContent = val(i); } paint(); b.addEventListener('click', function (e) { e.stopPropagation(); go(); paint(); }); new MutationObserver(paint).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] });
      host.appendChild(b); })(40);
  });
  /* 카드가 바뀔 때 핀 소리 한 번. 누른 그 손짓 뒤이므로 브라우저가 막지 않는다 */
  d.addEventListener('click', function () { setTimeout(function () { var t = d.getElementById('cT').textContent, on = !c.hidden; if (on && t !== was && M.sfxOn() && w.USAN_AUDIO) w.USAN_AUDIO.play(id); was = on ? t : ''; }, 60); }, true);
};
})(window, document);
