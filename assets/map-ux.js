/* ☂️ 우산노트 — 공통 지도 UX (assets/map-ux.css 와 한 쌍 · 2026-12-27)
   모든 공개 인터랙티브 지도 HTML 이 이 파일 하나만 불러오면 아래 5종이 같은 규격으로 동작한다.
     ① 전체화면(지금 들고 있는 방향 그대로) + 가로/세로 전환 토글
     ② 연표·캡션 ON/OFF + 불투명도 슬라이더 (localStorage: usannote_map_timeline_on / usannote_map_timeline_opacity)
     ③ 3초 무조작 시 지도 위 플로팅 컨트롤 자동 숨김 · 탭/클릭/이동/키 입력 시 즉시 복귀
     ④ 축소/펼치기 부드러운 전환 (CSS 0.28s cubic-bezier · reduced-motion 존중)
     ⑤ 조용한 1:1 '오류 제보' — 전용 창구 준비 중. 나중에 아래 USANNOTE_REPORT_URL 한 줄만 채우면 즉시 연결된다.
   기존 지도의 고유 기능(음성·wasPlaying 연속 재생·영토/핀/경로 애니메이션·Natural Earth·4개 언어)은 건드리지 않는다. */
(function(){
'use strict';

/* ★ 나중에 전용 제보 이메일/구글 폼 URL 한 줄만 넣으면 모든 지도·메인의 오류 제보가 그곳으로 연결된다. 예: 'mailto:report@usannote.com' or 'https://forms.gle/...' */
window.USANNOTE_REPORT_URL = (typeof window.USANNOTE_REPORT_URL === 'string') ? window.USANNOTE_REPORT_URL : '';

var doc = document, root = doc.documentElement;
var mapbox = doc.getElementById('mapbox');
if (!mapbox) return;
var svg = mapbox.querySelector('svg');
if (!svg) return;

var IDLE_MS = 3000;
var LS_ON = 'usannote_map_timeline_on';
var LS_OP = 'usannote_map_timeline_opacity';
var REPORT_TXT = '전용 제보 창구 준비 중입니다';
var REPORT_URL = function(){ return (typeof window.USANNOTE_REPORT_URL === 'string' && window.USANNOTE_REPORT_URL) ? window.USANNOTE_REPORT_URL : ''; };

var st = {
  fs: false, land: false, autoUnrotate: false,
  zoom: 1, cx: 0, cy: 0,
  base: null, baseStr: '', applied: '',
  tlOn: true, tlOp: 100
};

function $(sel, el){ return (el || doc).querySelector(sel); }
function $$(sel, el){ return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); }
function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }

/* ───────────────────────────── ① 공통 UI 생성 ───────────────────────────── */
var bar = doc.createElement('div');
bar.className = 'ux-bar';
bar.id = 'uxBar';
bar.setAttribute('role', 'group');
bar.setAttribute('aria-label', '지도 도구');
bar.innerHTML =
  '<div class="ux-pop" id="uxPop" role="dialog" aria-label="연표 불투명도" hidden>' +
    '<label class="ux-pop-lbl" for="uxOp"><span>연표·캡션 불투명도</span><output id="uxOpVal">100%</output></label>' +
    '<input type="range" id="uxOp" min="25" max="100" step="5" value="100" aria-label="연표·캡션 불투명도 25%에서 100%">' +
    '<div class="ux-pop-mini"><button type="button" class="ux-mini-btn" id="uxOpMin" aria-label="불투명도 25%로 낮추기">25%</button><button type="button" class="ux-mini-btn" id="uxOpMax" aria-label="불투명도 100%로 되돌리기">100%</button></div>' +
    '<button type="button" class="ux-report" id="uxReportPop"><span aria-hidden="true">⚠️</span> 오류 제보</button>' +
  '</div>' +
  '<div class="ux-btns">' +
    '<button type="button" class="ux-btn" id="uxFs" aria-label="전체 화면으로 크게 보기"><span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b></button>' +
    '<button type="button" class="ux-btn" id="uxRot" aria-pressed="false" aria-label="지도를 90도 돌려 가로로 크게 보기"><span class="ux-ic" aria-hidden="true">↻</span><b>가로</b></button>' +
    '<button type="button" class="ux-btn" id="uxTl" aria-pressed="true" aria-label="연표·캡션 표시 켜짐 — 누르면 숨기기"><span class="ux-ic" aria-hidden="true">🕰️</span><b>연표 ON</b></button>' +
    '<button type="button" class="ux-btn" id="uxOpBtn" aria-haspopup="true" aria-expanded="false" aria-controls="uxPop" aria-label="연표·캡션 불투명도 조절"><span class="ux-ic" aria-hidden="true">◐</span><b>100%</b></button>' +
  '</div>';
doc.body.appendChild(bar);

var fsCtl = doc.createElement('div');
fsCtl.className = 'ux-fsctl';
fsCtl.id = 'uxFsCtl';
fsCtl.setAttribute('role', 'group');
fsCtl.setAttribute('aria-label', '전체 화면 조작');
fsCtl.hidden = true;
fsCtl.innerHTML =
  '<button type="button" class="ux-btn" id="uxPrev" aria-label="이전 장면"><span aria-hidden="true">‹</span></button>' +
  '<button type="button" class="ux-btn" id="uxZoomOut" aria-label="지도 축소"><span aria-hidden="true">−</span></button>' +
  '<button type="button" class="ux-btn" id="uxZoomIn" aria-label="지도 확대"><span aria-hidden="true">＋</span></button>' +
  '<button type="button" class="ux-btn" id="uxNext" aria-label="다음 장면"><span aria-hidden="true">›</span></button>' +
  '<button type="button" class="ux-btn" id="uxClose" aria-label="전체 화면 닫기"><span aria-hidden="true">✕</span><b>닫기</b></button>';
doc.body.appendChild(fsCtl);

var chip = doc.createElement('div');
chip.className = 'ux-chip';
chip.id = 'uxChip';
chip.hidden = true;
chip.innerHTML = '<b id="uxChipT"></b><span id="uxChipS"></span>';
doc.body.appendChild(chip);

var toast = doc.createElement('div');
toast.className = 'ux-toast';
toast.id = 'uxToast';
toast.setAttribute('role', 'status');
toast.setAttribute('aria-live', 'polite');
doc.body.appendChild(toast);

var elFs = doc.getElementById('uxFs'), elRot = doc.getElementById('uxRot'),
    elTl = doc.getElementById('uxTl'), elOpBtn = doc.getElementById('uxOpBtn'),
    elPop = doc.getElementById('uxPop'), elOp = doc.getElementById('uxOp'),
    elOpVal = doc.getElementById('uxOpVal'), elChipT = doc.getElementById('uxChipT'), elChipS = doc.getElementById('uxChipS');

/* ───────────────────────────── 상태 저장값 읽기 ───────────────────────────── */
try {
  var sOn = localStorage.getItem(LS_ON);
  if (sOn === '0' || sOn === 'off' || sOn === 'false') st.tlOn = false;
  var sOp = parseInt(localStorage.getItem(LS_OP), 10);
  if (!isNaN(sOp) && sOp >= 25 && sOp <= 100) st.tlOp = sOp;
} catch (e) {}

/* 연표·캡션 대상: 장면 연표 칩 바 + 현재 장면 요약(캡션) + 챕터 탭 */
var TL_SEL = '#steps, .steps, .steps-wrap, .chips, .summary, #chapters';
(function initTimelineTargets(){
  var seen = [];
  TL_SEL.split(',').forEach(function(sel){
    $$(sel.trim()).forEach(function(el){
      if (seen.indexOf(el) >= 0) return; seen.push(el);
      el.classList.add('ux-tl');
    });
  });
})();

function applyTimeline(){
  root.classList.toggle('ux-tl-on', !!st.tlOn);
  root.classList.toggle('ux-tl-off', !st.tlOn);
  root.style.setProperty('--ux-tl-op', (st.tlOp / 100).toFixed(2));
  elOp.value = String(st.tlOp);
  elOpVal.textContent = st.tlOp + '%';
  var opb = elOpBtn.querySelector('b'); if (opb) opb.textContent = st.tlOp + '%';
  elTl.setAttribute('aria-pressed', st.tlOn ? 'true' : 'false');
  elTl.innerHTML = '<span class="ux-ic" aria-hidden="true">🕰️</span><b>연표 ' + (st.tlOn ? 'ON' : 'OFF') + '</b>';
  elTl.setAttribute('aria-label', st.tlOn ? '연표·캡션 표시 켜짐 — 누르면 숨기기' : '연표·캡션 표시 꺼짐 — 누르면 보이기');
}
elTl.addEventListener('click', function(){
  st.tlOn = !st.tlOn;
  try { localStorage.setItem(LS_ON, st.tlOn ? '1' : '0'); } catch (e) {}
  applyTimeline();
  poke();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 300);
  showToast(st.tlOn ? '연표·캡션 표시 ON' : '연표·캡션 표시 OFF');
});

function setPopOpen(open){
  elPop.hidden = !open;
  elOpBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) poke();
}
elOpBtn.addEventListener('click', function(ev){ ev.stopPropagation(); setPopOpen(elPop.hidden); });
elOp.addEventListener('input', function(){
  st.tlOp = clamp(parseInt(elOp.value, 10) || 100, 25, 100);
  applyTimeline();
  try { localStorage.setItem(LS_OP, String(st.tlOp)); } catch (e) {}
  poke();
});
document.getElementById('uxOpMin').addEventListener('click', function(){
  st.tlOp = 25; applyTimeline(); try { localStorage.setItem(LS_OP, '25'); } catch (e) {}
});
document.getElementById('uxOpMax').addEventListener('click', function(){
  st.tlOp = 100; applyTimeline(); try { localStorage.setItem(LS_OP, '100'); } catch (e) {}
});
doc.addEventListener('click', function(ev){
  if (elPop.hidden) return;
  if (ev.target && ev.target.closest && (ev.target.closest('#uxPop') || ev.target.closest('#uxOpBtn'))) return;
  setPopOpen(false);
});

/* ── 오류 제보: 전용 창구 준비 중 (URL 넣으면 즉시 연결) ── */
function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('on');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(function(){ toast.classList.remove('on'); }, 2400);
}
function reportClick(ev){
  var url = REPORT_URL();
  if (url){
    if (ev) ev.preventDefault();
    try { window.open(url, '_blank', 'noopener'); } catch (e) { location.href = url; }
    return;
  }
  if (ev) ev.preventDefault();
  showToast(REPORT_TXT);
  poke();
}
doc.getElementById('uxReportPop').addEventListener('click', reportClick);

function mountFooterReport(){
  var link = doc.createElement('div');
  link.className = 'ux-footline';
  var b = doc.createElement('button');
  b.type = 'button';
  b.className = 'ux-report-inline';
  b.innerHTML = '<span aria-hidden="true">⚠️</span> 오류 제보';
  b.setAttribute('aria-label', '지도 오류 제보');
  b.addEventListener('click', reportClick);
  link.appendChild(b);
  var foot = doc.querySelector('.app footer.foot, footer.foot, aside.side .brandfoot, .brandfoot');
  if (foot && foot.parentNode){
    if (foot.tagName === 'P' && foot.classList.contains('brandfoot')) foot.parentNode.insertBefore(link, foot);
    else foot.appendChild(link);
    return;
  }
  var side = doc.querySelector('aside.side') || doc.querySelector('.app') || doc.body;
  side.appendChild(link);
}
mountFooterReport();

/* ───────────────────────────── ③ 자동 숨김 (3초) ───────────────────────────── */
var idleT = 0, downCount = 0, lastMovePoke = 0;
function popOpen(){ return elPop && !elPop.hidden; }
function poke(){
  clearTimeout(idleT);
  if (root.classList.contains('ux-idle')) root.classList.remove('ux-idle');
  if (downCount > 0) return;
  idleT = setTimeout(function(){
    if (downCount > 0 || popOpen()) return;
    root.classList.add('ux-idle');
  }, IDLE_MS);
}
function onAct(){ poke(); }
['pointerdown','pointerup','mousedown','touchstart','touchend','click','keydown','wheel','scroll'].forEach(function(t){
  doc.addEventListener(t, onAct, { capture: true, passive: true });
});
doc.addEventListener('pointermove', function(ev){
  if (ev.pointerType === 'mouse'){
    var now = Date.now();
    if (now - lastMovePoke < 250) return;
    lastMovePoke = now;
  }
  poke();
}, { capture: true, passive: true });
doc.addEventListener('pointerdown', function(ev){
  downCount++;
  clearTimeout(idleT);
  root.classList.remove('ux-idle');
}, true);
['pointerup','pointercancel'].forEach(function(t){
  doc.addEventListener(t, function(){
    if (downCount > 0) downCount--;
    poke();
  }, true);
});
poke();

/* ───────────────────────────── ① 전체화면 + 가로/세로 토글 ───────────────────────────── */
function parseVB(str){
  if (!str) return null;
  var a = str.trim().split(/[\s,]+/).map(Number);
  if (a.length < 4 || a.some(function(v){ return !isFinite(v); }) || !a[2] || !a[3]) return null;
  return { x: a[0], y: a[1], w: a[2], h: a[3] };
}
function readVB(){
  try {
    var vb = svg.viewBox && svg.viewBox.baseVal;
    if (vb && vb.width && vb.height) return { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
  } catch (e) {}
  return parseVB(svg.getAttribute('viewBox')) || { x: 0, y: 0, w: 1000, h: 600 };
}
function applyVB(str){
  st.applied = str;
  if (svg.getAttribute('viewBox') === str) return;
  svg.setAttribute('viewBox', str);
}
function fit(){
  if (!st.fs || !st.base) return;
  var cw = mapbox.clientWidth, ch = mapbox.clientHeight;
  if (!cw || !ch) return;
  var b = st.base, ar = cw / ch, br = b.w / b.h, vw, vh;
  if (ar >= br){ vh = b.h; vw = vh * ar; } else { vw = b.w; vh = vw / ar; }
  vw /= st.zoom; vh /= st.zoom;
  var minCx = b.x + vw / 2, maxCx = b.x + b.w - vw / 2;
  var minCy = b.y + vh / 2, maxCy = b.y + b.h - vh / 2;
  st.cx = (minCx > maxCx) ? b.x + b.w / 2 : clamp(st.cx, minCx, maxCx);
  st.cy = (minCy > maxCy) ? b.y + b.h / 2 : clamp(st.cy, minCy, maxCy);
  applyVB((st.cx - vw / 2).toFixed(1) + ' ' + (st.cy - vh / 2).toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
}
function initCam(){
  st.base = readVB();
  st.baseStr = svg.getAttribute('viewBox') || '';
  st.zoom = 1;
  st.cx = st.base.x + st.base.w / 2;
  st.cy = st.base.y + st.base.h / 2;
  fit();
}
/* 지도 스크립트가 장면마다 viewBox 를 바꾸면(카메라 애니메이션 포함) 기준 시야로 받아 다시 꽉 차게 맞춤 */
var mo = new MutationObserver(function(){
  var cur = svg.getAttribute('viewBox');
  if (!cur || cur === st.applied) return;
  var nb = parseVB(cur);
  if (!nb) return;
  st.baseStr = cur; st.base = nb;
  if (st.fs){ st.zoom = 1; st.cx = nb.x + nb.w / 2; st.cy = nb.y + nb.h / 2; fit(); updateChip(); }
});
mo.observe(svg, { attributes: true, attributeFilter: ['viewBox'] });


function physLand(){ return window.innerWidth > window.innerHeight; }
function effLand(){ return st.land ? !physLand() : physLand(); }
function syncLabels(){
  elFs.hidden = !!st.fs;
  elFs.innerHTML = '<span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b>';
  elFs.setAttribute('aria-label', '전체 화면으로 크게 보기');
  elRot.setAttribute('aria-pressed', st.land ? 'true' : 'false');
  elRot.innerHTML = '<span class="ux-ic" aria-hidden="true">↻</span><b>' + (effLand() ? '세로' : '가로') + '</b>';
  elRot.setAttribute('aria-label', effLand() ? '화면 방향을 세로로 전환' : '화면 방향을 가로로 전환');
}

function requestNative(){
  try {
    var r = root;
    var fn = r.requestFullscreen || r.webkitRequestFullscreen;
    if (!fn || doc.fullscreenElement) return;
    var p = fn.call(r);
    if (p && p.then){
      p.then(function(){
        if (st.land && st.fs){
          try {
            var o = screen.orientation || screen.mozOrientation || screen.msOrientation;
            if (o && typeof o.lock === 'function'){ var lp = o.lock('landscape'); if (lp && lp.catch) lp.catch(function(){}); }
          } catch (e) {}
        }
      }).catch(function(){});
    }
  } catch (e) {}
}
function exitNative(){
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (e) {}
  try {
    if (doc.fullscreenElement){
      var fn = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (fn){ var p = fn.call(doc); if (p && p.catch) p.catch(function(){}); }
    }
  } catch (e) {}
}
function lockLandscape(){
  try {
    if (!doc.fullscreenElement) return;
    var o = screen.orientation || screen.mozOrientation || screen.msOrientation;
    if (o && typeof o.lock === 'function'){ var p = o.lock('landscape'); if (p && p.catch) p.catch(function(){}); }
  } catch (e) {}
}
function unlockOrientation(){
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (e) {}
}

function layoutFs(){
  if (!st.fs) return;
  var w = window.innerWidth, h = window.innerHeight;
  if (st.land && st.autoUnrotate && w > h){ st.autoUnrotate = false; setLand(false, true); return; }
  /* 크기·회전은 CSS(map-ux.css)가 !important 로 고정 — 지도 스크립트의 inline width/height 를 무시한다 */
  root.style.setProperty('--ux-vw', w + 'px');
  root.style.setProperty('--ux-vh', h + 'px');
  /* 지도 스크립트가 inline 으로 남긴 크기·변형은 정리 */
  var s = mapbox.style;
  ['width','height','transform','transform-origin'].forEach(function(k){ s.removeProperty(k); });
  fit();
}

function setLand(on, keepLock){
  if (st.land === on) return;
  st.land = on;
  root.classList.toggle('ux-land', on);
  st.autoUnrotate = !!on && (window.innerHeight > window.innerWidth);
  syncLabels();
  layoutFs();
  if (on){ if (!keepLock) lockLandscape(); }
  else if (!keepLock){ unlockOrientation(); }
  poke();
}

function enterFs(){
  if (st.fs) return;
  st.fs = true; st.land = false; st.autoUnrotate = false;
  root.classList.add('ux-fs'); root.classList.remove('ux-land');
  fsCtl.hidden = false; chip.hidden = false;
  setPopOpen(false);
  syncLabels(); updateChip();
  layoutFs(); initCam();
  requestNative();
  poke();
}
function exitFs(){
  if (!st.fs) return;
  st.fs = false; st.land = false; st.autoUnrotate = false;
  root.classList.remove('ux-fs', 'ux-land');
  root.style.removeProperty('--ux-vw'); root.style.removeProperty('--ux-vh');
  fsCtl.hidden = true; chip.hidden = true;
  var s = mapbox.style;
  ['width','height','transform','transform-origin'].forEach(function(k){ s.removeProperty(k); });
  mapbox.classList.remove('dragging');
  /* 지도 원래 시야로 복원 */
  if (st.baseStr){ st.applied = st.baseStr; svg.setAttribute('viewBox', st.baseStr); }
  exitNative();
  /* B계열 지도(ww2·crusades·roman·exploration)는 fullscreenchange 에서 body.big 를 켜므로 함께 정리 */
  doc.body.classList.remove('big');
  var bb = doc.getElementById('bigBtn'); if (bb){ bb.setAttribute('aria-pressed', 'false'); bb.textContent = '⛶ 크게'; }
  syncLabels();
  poke();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 30);
}

elFs.addEventListener('click', function(){ if (st.fs) exitFs(); else enterFs(); });
doc.getElementById('uxClose').addEventListener('click', exitFs);
elRot.addEventListener('click', function(){
  if (!st.fs){ enterFs(); setLand(true); return; }
  setLand(!st.land);
});
doc.getElementById('uxZoomIn').addEventListener('click', function(){ if (!st.fs) return; st.zoom = clamp(st.zoom * 1.4, 1, 6); fit(); poke(); });
doc.getElementById('uxZoomOut').addEventListener('click', function(){ if (!st.fs) return; st.zoom = clamp(st.zoom / 1.4, 1, 6); fit(); poke(); });
doc.getElementById('uxPrev').addEventListener('click', function(){ goStep(-1); });
doc.getElementById('uxNext').addEventListener('click', function(){ goStep(1); });

window.addEventListener('resize', function(){ if (st.fs) layoutFs(); syncLabels(); updateDockh(); });
window.addEventListener('orientationchange', function(){ setTimeout(function(){ if (st.fs) layoutFs(); syncLabels(); updateDockh(); }, 140); });
doc.addEventListener('fullscreenchange', function(){
  if (!doc.fullscreenElement && st.fs) exitFs();
});
doc.addEventListener('keydown', function(ev){
  if (!st.fs) return;
  if (ev.key === 'Escape'){ exitFs(); return; }
  if (ev.key === '+' || ev.key === '='){ ev.preventDefault(); st.zoom = clamp(st.zoom * 1.4, 1, 6); fit(); poke(); return; }
  if (ev.key === '-' || ev.key === '_'){ ev.preventDefault(); st.zoom = clamp(st.zoom / 1.4, 1, 6); fit(); poke(); return; }
});

/* ── 전체화면 드래그 이동 · 핀치 확대 · 휠 확대 ── */
var ptrs = {}, pinch0 = null, pan0 = null, moved = false;
function vpw(){ var vb = svg.viewBox && svg.viewBox.baseVal; return (vb && vb.width) || (st.base ? st.base.w : 1000); }
function onDown(ev){
  if (!st.fs) return;
  var t = ev.target;
  if (t && t.closest && t.closest('.pin, .hit, .relic, button, a, input, .legend, .ux-bar, .ux-fsctl')) return;
  ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(ptrs);
  moved = false;
  try { mapbox.setPointerCapture(ev.pointerId); } catch (e) {}
  if (ids.length === 1){
    pan0 = { id: ids[0], x: ev.clientX, y: ev.clientY, cx: st.cx, cy: st.cy };
    pinch0 = null;
    mapbox.classList.add('dragging');
  } else if (ids.length === 2){
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: st.zoom, cx: st.cx, cy: st.cy, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    pan0 = null;
  }
}
function onMove(ev){
  if (!st.fs || !ptrs[ev.pointerId]) return;
  ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(ptrs);
  if (ids.length === 1 && pan0){
    var dx = ev.clientX - pan0.x, dy = ev.clientY - pan0.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    var upp = vpw() / Math.max(1, mapbox.clientWidth);
    if (st.land){ st.cx = pan0.cx - dy * (vpw() / Math.max(1, mapbox.clientWidth)); st.cy = pan0.cy + dx * (vpw() / Math.max(1, mapbox.clientWidth)); }
    else { st.cx = pan0.cx - dx * upp; st.cy = pan0.cy - dy * upp; }
    fit();
  } else if (ids.length === 2 && pinch0){
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0.d > 0){
      var nz = clamp(pinch0.zoom * (d / pinch0.d), 1, 6);
      var f = nz / st.zoom || 1;
      st.zoom = nz;
      /* 핀치 중심을 유지하도록 시야 중심 보정 */
      var r = mapbox.getBoundingClientRect();
      var mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      var vb = svg.viewBox.baseVal;
      var sx = (mx / Math.max(1, r.width) - 0.5) * vb.width;
      var sy = (my / Math.max(1, r.height) - 0.5) * vb.height;
      if (st.land){ st.cx = pinch0.cx + sy * 0.35; st.cy = pinch0.cy - sx * 0.35; }
      else { st.cx = pinch0.cx + sx * 0.35; st.cy = pinch0.cy + sy * 0.35; }
      moved = true;
      fit();
    }
  }
}
function onUp(ev){
  if (!ptrs[ev.pointerId]) return;
  delete ptrs[ev.pointerId];
  try { mapbox.releasePointerCapture(ev.pointerId); } catch (e) {}
  var ids = Object.keys(ptrs);
  if (ids.length === 0){ pan0 = null; pinch0 = null; mapbox.classList.remove('dragging'); }
  else if (ids.length === 1){ var p = ptrs[ids[0]]; pan0 = { id: ids[0], x: p.x, y: p.y, cx: st.cx, cy: st.cy }; pinch0 = null; }
  poke();
}
mapbox.addEventListener('pointerdown', onDown);
mapbox.addEventListener('pointermove', onMove);
mapbox.addEventListener('pointerup', onUp);
mapbox.addEventListener('pointercancel', onUp);
mapbox.addEventListener('wheel', function(ev){
  if (!st.fs) return;
  ev.preventDefault();
  st.zoom = clamp(st.zoom * (ev.deltaY < 0 ? 1.2 : 1 / 1.2), 1, 6);
  fit(); poke();
}, { passive: false });

/* 지도 빈 곳 탭 = 공통 전체화면 (기존 지도 자체 전체화면 트리거는 숨겨 두었고, 클릭을 여기서 가로챈다) */
doc.addEventListener('click', function(ev){
  var t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest('.ux-bar, .ux-fsctl, .ux-pop, .ux-toast, .ux-chip, .ux-footline')) return;
  if (!t.closest('#mapbox')) return;
  if (t.closest('.pin, .hit, .relic, .vz-card, button, a, input, [role="button"]')) return;
  if (st.fs){
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    if (moved){ moved = false; return; }
    poke();
    return;
  }
  ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
  enterFs();
}, true);

/* ───────────────────────────── 장면 이동 · 상단 표찰 ───────────────────────────── */
function stepList(){ return $$('.step'); }
function activeIdx(list){
  for (var i = 0; i < list.length; i++){
    if (list[i].getAttribute('aria-current') === 'true' || list[i].classList.contains('on') || list[i].classList.contains('active')) return i;
  }
  return 0;
}
function goStep(d){
  var list = stepList(); if (!list.length) return;
  var i = activeIdx(list) + d;
  if (i < 0 || i >= list.length) return;
  try { list[i].click(); } catch (e) {}
  poke();
}
function mapTitle(){
  var h = doc.querySelector('.top h1, header h1');
  return h ? h.textContent.replace(/\s+/g, ' ').trim() : (doc.title || '').split('—')[0].trim();
}
function updateChip(){
  var list = stepList();
  var i = activeIdx(list);
  elChipT.textContent = mapTitle();
  if (list.length){
    var t = '';
    if (list[i].children && list[i].children.length){
      t = Array.prototype.map.call(list[i].children, function(c){ return c.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' ');
    } else { t = list[i].textContent.replace(/\s+/g, ' ').trim(); }
    elChipS.textContent = '장면 ' + (i + 1) + ' / ' + list.length + ' · ' + t;
  } else {
    var et = doc.getElementById('tagNo'), em = doc.getElementById('tagNm');
    elChipS.textContent = ((et ? et.textContent : '') + ' ' + (em ? em.textContent : '')).trim();
  }
}
(function observeSteps(){
  var box = doc.querySelector('#steps, .steps, .steps-wrap') || doc.body;
  new MutationObserver(function(){ updateChip(); }).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'class'] });
})();

/* ───────────────────────────── dock 높이 추적 ───────────────────────────── */
function updateDockh(){
  var d = doc.getElementById('dock');
  var h = 0;
  if (d){
    var hidden = doc.body.classList.contains('dock-hidden') || doc.body.classList.contains('collapsed');
    h = hidden ? 40 : (d.offsetHeight || 0);
  }
  root.style.setProperty('--ux-dockh', Math.max(0, Math.round(h)) + 'px');
}
if (window.ResizeObserver){
  var dockEl = doc.getElementById('dock');
  if (dockEl){ try { new ResizeObserver(updateDockh).observe(dockEl); } catch (e) {} }
  try { new ResizeObserver(updateDockh).observe(doc.body); } catch (e) {}
}
new MutationObserver(updateDockh).observe(doc.body, { attributes: true, attributeFilter: ['class'] });

/* ───────────────────────────── 시작 ───────────────────────────── */
applyTimeline();
syncLabels();
updateChip();
updateDockh();
window.addEventListener('load', function(){ updateDockh(); updateChip(); });
setTimeout(function(){ updateDockh(); updateChip(); }, 250);
})();
