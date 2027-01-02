/* 막대·선 위에 올리거나 누르면 숫자를 보여 준다. data-tip="제목|줄|줄" */
(function () {
  var t = document.getElementById('tip');
  function show(e) {
    var el = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!el) { t.hidden = true; return; }
    var p = el.getAttribute('data-tip').split('|');
    t.textContent = '';
    p.forEach(function (s, i) { var n = document.createElement(i ? 'div' : 'b'); n.textContent = s; t.appendChild(n); });
    t.hidden = false;
    var w = t.offsetWidth, h = t.offsetHeight;
    t.style.transform = 'translate(' + Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + 'px,' + (e.clientY - h - 14 < 8 ? e.clientY + 18 : e.clientY - h - 14) + 'px)';
  }
  addEventListener('pointermove', show);
  addEventListener('pointerdown', show);
  addEventListener('scroll', function () { t.hidden = true; }, { passive: true });
})();
