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
  '<div class="ux-zoom" id="uxZoom" role="group" aria-label="지도 확대·축소">' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomOutN" aria-label="지도 축소 (−)"><span aria-hidden="true">−</span></button>' +
    '<span class="ux-zval" id="uxZoomVal">100%</span>' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomInN" aria-label="지도 확대 (＋)"><span aria-hidden="true">＋</span></button>' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomResetN" aria-label="확대 원래대로 (↺)"><span aria-hidden="true">↺</span></button>' +
  '</div>' +
  '<div class="ux-btns">' +
    '<button type="button" class="ux-btn" id="uxFs" aria-label="전체 화면으로 크게 보기"><span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b></button>' +
    '<button type="button" class="ux-btn" id="uxRot" aria-pressed="false" aria-label="지도를 90도 돌려 가로로 크게 보기"><span class="ux-ic" aria-hidden="true">↻</span><b>가로로</b></button>' +
    '<button type="button" class="ux-btn" id="uxTl" aria-pressed="true" aria-label="연표·캡션 표시 켜짐 — 누르면 숨기기"><span class="ux-ic" aria-hidden="true">🕰️</span><b>연표 ON</b></button>' +
    '<button type="button" class="ux-btn" id="uxOpBtn" aria-haspopup="true" aria-expanded="false" aria-controls="uxPop" aria-label="연표·캡션 불투명도 조절"><span class="ux-ic" aria-hidden="true">◐</span><b>100%</b></button>' +
  '</div>';
var dockEl = doc.getElementById('dock');
function attachBarToDock(animate){
  if (!dockEl) { if (bar.parentNode !== doc.body) doc.body.appendChild(bar); return; }
  var rst = dockEl.querySelector('#dockRestoreBtn');
  if (rst && rst.parentNode === dockEl) dockEl.insertBefore(bar, rst);
  else dockEl.appendChild(bar);
}
attachBarToDock();
/* dock 높이가 바뀌었으니 지도 스크립트가 크기를 다시 맞추게 함 */
setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 60);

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
  '<button type="button" class="ux-btn" id="uxZoomReset" aria-label="확대 원래대로 (↺)"><span aria-hidden="true">↺</span></button>' +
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
  if (!st.base) return;
  var active = st.fs || st.zoom > 1.0001;
  if (!active){
    /* 일반(인라인) 보기 + 1x: 지도 스크립트가 정한 원래 시야 유지 */
    if (st.baseStr && svg.getAttribute('viewBox') !== st.baseStr){ st.applied = st.baseStr; svg.setAttribute('viewBox', st.baseStr); }
    return;
  }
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
  fit(); updateZoomUI();
}
/* 지도 스크립트가 장면마다 viewBox 를 바꾸면(카메라 애니메이션 포함) 기준 시야로 받아 다시 꽉 차게 맞춤 */
var mo = new MutationObserver(function(){
  var cur = svg.getAttribute('viewBox');
  if (!cur || cur === st.applied) return;
  var nb = parseVB(cur);
  if (!nb) return;
  st.baseStr = cur; st.base = nb;
  if (st.fs){ st.zoom = 1; st.cx = nb.x + nb.w / 2; st.cy = nb.y + nb.h / 2; fit(); updateChip(); updateZoomUI(); }
  else if (st.zoom > 1.0001){ st.cx = nb.x + nb.w / 2; st.cy = nb.y + nb.h / 2; fit(); }
});
mo.observe(svg, { attributes: true, attributeFilter: ['viewBox'] });


function physLand(){
  try { if (window.matchMedia) return !window.matchMedia('(orientation: portrait)').matches; } catch (e) {}
  return window.innerWidth > window.innerHeight;
}
function effLand(){ return st.land ? !physLand() : physLand(); }
function syncLabels(){
  elFs.hidden = !!st.fs;
  elFs.innerHTML = '<span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b>';
  elFs.setAttribute('aria-label', '전체 화면으로 크게 보기');
  elRot.setAttribute('aria-pressed', st.land ? 'true' : 'false');
  elRot.innerHTML = '<span class="ux-ic" aria-hidden="true">↻</span><b>' + (effLand() ? '세로로' : '가로로') + '</b>';
  elRot.setAttribute('aria-label', effLand() ? '화면 방향을 세로로 전환' : '화면 방향을 가로로 전환');
}

function requestNative(){
  try {
    var r = root;
    var fn = r.requestFullscreen || r.webkitRequestFullscreen;
    if (!fn || doc.fullscreenElement) return;
    var p = fn.call(r);
    if (p && p.catch) p.catch(function(){});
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

var landLockPending = false;
function setLand(on, keepLock){
  if (st.land === on) return;
  st.land = on;
  root.classList.toggle('ux-land', on);
  /* 세로 화면에서 '가로로' 누른 경우: 기기를 실제로 가로로 돌리면(resize w>h) 자동으로 회전 해제 */
  st.autoUnrotate = !!on && !physLand();
  /* #5 Android Chrome: 전체화면 안에서 screen.orientation.lock('landscape') 우선 시도
     → OS 가 실제로 가로 회전하면 상태 바가 위쪽으로 온다. 미지원(데스크톱·구형)이면 CSS #landWrap 회전 fallback. */
  if (!keepLock){
    if (on){
      if (doc.fullscreenElement) lockLandscape(); else landLockPending = true;
    } else {
      landLockPending = false;
      unlockOrientation();
    }
  }
  syncLabels();
  layoutFs();
  poke();
}

function enterFs(){
  if (st.fs) return;
  st.fs = true; st.land = false; st.autoUnrotate = false; landLockPending = false;
  if (bar.parentNode !== doc.body) doc.body.appendChild(bar);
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
  st.fs = false; st.land = false; st.autoUnrotate = false; landLockPending = false;
  st.zoom = 1;
  root.classList.remove('ux-fs', 'ux-land');
  attachBarToDock();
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
  syncLabels(); updateZoomUI();
  poke();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 30);
}

elFs.addEventListener('click', function(){ if (st.fs) exitFs(); else enterFs(); });
doc.getElementById('uxClose').addEventListener('click', exitFs);
elRot.addEventListener('click', function(){
  if (!st.fs){ enterFs(); setLand(true); return; }
  setLand(!st.land);
});
function updateZoomUI(){
  var v = doc.getElementById('uxZoomVal'); if (v) v.textContent = Math.round(st.zoom * 100) + '%';
  mapbox.classList.toggle('ux-zoomed', st.zoom > 1.0001);
}
function screenToVb(clientX, clientY){
  var r = mapbox.getBoundingClientRect();
  var vb = svg.viewBox && svg.viewBox.baseVal;
  if (!vb || !vb.width || !r.width || !r.height) return null;
  var fx, fy;
  var ccwL = root.classList.contains('land-ccw');
  if (st.land && ccwL){ fx = (r.bottom - clientY) / r.height; fy = (clientX - r.left) / r.width; }
  else if (st.land){ fx = (clientY - r.top) / r.height; fy = 1 - (clientX - r.left) / r.width; }
  else { fx = (clientX - r.left) / r.width; fy = (clientY - r.top) / r.height; }
  fx = clamp(fx, 0, 1); fy = clamp(fy, 0, 1);
  return { x: vb.x + fx * vb.width, y: vb.y + fy * vb.height };
}
function zoomAt(nz, clientX, clientY){
  nz = clamp(nz, 1, 4); /* 1x ~ 4x */
  if (!st.base) return;
  if (Math.abs(nz - st.zoom) < 0.001) return;
  var old = st.zoom;
  var p = (typeof clientX === 'number') ? screenToVb(clientX, clientY) : null;
  var ocx = st.cx, ocy = st.cy;
  st.zoom = nz;
  if (nz <= 1.0001){
    st.zoom = 1; st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2;
  } else if (p){
    st.cx = p.x + (ocx - p.x) * (old / nz);
    st.cy = p.y + (ocy - p.y) * (old / nz);
  }
  fit(); updateZoomUI(); poke();
}
function zoomStep(dir){ zoomAt(st.zoom * (dir > 0 ? 1.5 : 1 / 1.5)); }
function zoomReset(){ if (!st.base) return; st.zoom = 1; st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2; fit(); updateZoomUI(); poke(); }
['uxZoomIn', 'uxZoomInN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomStep(1); }); });
['uxZoomOut', 'uxZoomOutN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomStep(-1); }); });
['uxZoomReset', 'uxZoomResetN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomReset(); }); });
doc.getElementById('uxPrev').addEventListener('click', function(){ goStep(-1); });
doc.getElementById('uxNext').addEventListener('click', function(){ goStep(1); });

window.addEventListener('resize', function(){ if (st.fs) layoutFs(); else if (st.zoom > 1.0001) fit(); syncLabels(); updateDockh(); });
try {
  var mqOrient = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
  if (mqOrient && mqOrient.addEventListener) mqOrient.addEventListener('change', function(){ syncLabels(); if (st.fs) layoutFs(); });
} catch (e) {}
window.addEventListener('orientationchange', function(){ setTimeout(function(){ if (st.fs) layoutFs(); syncLabels(); updateDockh(); }, 140); });
doc.addEventListener('fullscreenchange', function(){
  if (doc.fullscreenElement && st.fs && st.land && landLockPending){ landLockPending = false; lockLandscape(); }
  if (!doc.fullscreenElement && st.fs) exitFs();
});
doc.addEventListener('keydown', function(ev){
  if (!st.fs) return;
  if (ev.key === 'Escape'){ exitFs(); return; }
  if (ev.key === '+' || ev.key === '='){ ev.preventDefault(); zoomStep(1); return; }
  if (ev.key === '-' || ev.key === '_'){ ev.preventDefault(); zoomStep(-1); return; }
});

/* ── 전체화면 드래그 이동 · 핀치 확대 · 휠 확대 ── */
var ptrs = {}, pinch0 = null, pan0 = null, moved = false, lastTapT = 0, lastTapX = 0, lastTapY = 0;
function vpw(){ var vb = svg.viewBox && svg.viewBox.baseVal; return (vb && vb.width) || (st.base ? st.base.w : 1000); }
function camActive(){ return st.fs || st.zoom > 1.0001; }
function onDown(ev){
  if (!camActive()) return;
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
  if (!camActive() || !ptrs[ev.pointerId]) return;
  ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(ptrs);
  if (ids.length === 1 && pan0){
    var dx = ev.clientX - pan0.x, dy = ev.clientY - pan0.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    var upp = vpw() / Math.max(1, mapbox.clientWidth);
    if (st.land && root.classList.contains('land-ccw')){ st.cx = pan0.cx + dy * (vpw() / Math.max(1, mapbox.clientWidth)); st.cy = pan0.cy - dx * (vpw() / Math.max(1, mapbox.clientWidth)); }
    else if (st.land){ st.cx = pan0.cx - dy * (vpw() / Math.max(1, mapbox.clientWidth)); st.cy = pan0.cy + dx * (vpw() / Math.max(1, mapbox.clientWidth)); }
    else { st.cx = pan0.cx - dx * upp; st.cy = pan0.cy - dy * upp; }
    fit();
  } else if (ids.length === 2 && pinch0){
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0.d > 0){
      var nz = clamp(pinch0.zoom * (d / pinch0.d), 1, 4);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var pp = screenToVb(mx, my);
      if (pp){
        st.zoom = nz;
        st.cx = pp.x + (pinch0.cx - pp.x) * (pinch0.zoom / nz);
        st.cy = pp.y + (pinch0.cy - pp.y) * (pinch0.zoom / nz);
        moved = true;
        fit(); updateZoomUI();
      }
    }
  }
}
function onUp(ev){
  if (!ptrs[ev.pointerId]) return;
  delete ptrs[ev.pointerId];
  try { mapbox.releasePointerCapture(ev.pointerId); } catch (e) {}
  var ids = Object.keys(ptrs);
  if (ids.length === 0){
    pan0 = null; pinch0 = null; mapbox.classList.remove('dragging');
    /* 더블탭: 탭한 지점 중심으로 1.8배 확대 (이미 3.5배 이상이면 원래대로) */
    if (!moved && st.fs){
      var now = Date.now();
      var tx = ev.clientX, ty = ev.clientY;
      if (now - lastTapT < 330 && Math.hypot(tx - lastTapX, ty - lastTapY) < 34){
        lastTapT = 0;
        if (st.zoom >= 3.4) zoomReset();
        else zoomAt(clamp(st.zoom * 1.8, 1, 4), tx, ty);
      } else { lastTapT = now; lastTapX = tx; lastTapY = ty; }
    }
  }
  else if (ids.length === 1){ var p = ptrs[ids[0]]; pan0 = { id: ids[0], x: p.x, y: p.y, cx: st.cx, cy: st.cy }; pinch0 = null; }
  poke();
}
mapbox.addEventListener('pointerdown', onDown);
mapbox.addEventListener('pointermove', onMove);
mapbox.addEventListener('pointerup', onUp);
mapbox.addEventListener('pointercancel', onUp);
mapbox.addEventListener('wheel', function(ev){
  if (!st.fs) return; /* 일반 보기에서는 페이지 스크롤을 막지 않는다 */
  ev.preventDefault();
  zoomAt(st.zoom * (ev.deltaY < 0 ? 1.2 : 1 / 1.2), ev.clientX, ev.clientY);
}, { passive: false });

/* 지도 빈 곳 탭 = 공통 전체화면 (기존 지도 자체 전체화면 트리거는 숨겨 두었고, 클릭을 여기서 가로챈다) */
doc.addEventListener('click', function(ev){
  var t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest('.ux-bar, .ux-fsctl, .ux-pop, .ux-toast, .ux-chip, .ux-footline')) return;
  if (!t.closest('#mapbox')) return;
  if (t.closest('.pin, .hit, .relic, .vz-card, button, a, input, [role="button"]')) return;
  if (moved){ moved = false; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); return; }
  if (st.fs || st.zoom > 1.0001){
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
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
  var h = d ? (d.offsetHeight || 0) : 0;
  root.style.setProperty('--ux-dockh', Math.max(0, Math.round(h)) + 'px');
}
if (window.ResizeObserver){
  var dockEl = doc.getElementById('dock');
  if (dockEl){ try { new ResizeObserver(updateDockh).observe(dockEl); } catch (e) {} }
  try { new ResizeObserver(updateDockh).observe(doc.body); } catch (e) {}
}
new MutationObserver(updateDockh).observe(doc.body, { attributes: true, attributeFilter: ['class'] });

/* ───────────────────────────── 시작 ───────────────────────────── */
if (!st.base){ st.base = readVB(); st.baseStr = svg.getAttribute('viewBox') || ''; st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2; }
applyTimeline();
syncLabels(); updateZoomUI();
updateChip();
updateDockh();
window.addEventListener('load', function(){ updateDockh(); updateChip(); syncLabels(); try { window.dispatchEvent(new Event('resize')); } catch (e) {} });
setTimeout(function(){ updateDockh(); updateChip(); syncLabels(); }, 250);
setTimeout(function(){ updateDockh(); updateChip(); syncLabels(); }, 900);
})();
