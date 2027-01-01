/* 우산노트 PWA v1.0 (2027-01-02) — 홈과 모든 작품이 이 파일 하나를 쓴다. 다른 파일이 없어도 스스로 움직인다
   ① 등록      /sw.js 를 켠다. 작품으로 바로 들어온 사람도 오프라인 저장이 시작된다
   ② 저장 부탁  이 쪽이 실제로 부른 파일 목록을 워커에 넘긴다(워커보다 먼저 지나간 첫 방문까지 채운다). 절약 모드(Save-Data)에서는 미리 받지 않는다
   ③ 새 버전    홈에서만 [나중에] [새 버전 적용] 을 띄운다. 누르기 전에는 저절로 새로 읽지 않는다
   ④ 설치 카드  홈의 푸터 바로 위에 끼워 넣는 카드 한 장. 본문을 덮지 않는다
   작품 화면에는 아무것도 그리지 않는다(규격 S08 · S15).

   설치 카드 규칙(다크패턴 금지)
     · 추가할 수 있을 때만 나온다: 안드로이드는 브라우저가 설치 신호를 보냈을 때, iOS 는 공유 메뉴가 있는 브라우저일 때. 앱으로 연 화면 · 앱 안 브라우저 · PC 에는 나오지 않는다
     · [닫기] 와 [홈 화면에 추가] 는 같은 크기, 같은 줄이다. 닫기를 숨기거나 늦게 보여 주지 않는다
     · 닫거나 설치 창에서 거절하면 30일 동안 나오지 않는다(usannote_install_off_v1 = 다시 나올 시각). 남은 시간 · 경고 배지 · 거듭 묻기가 없다 */
(function (w, d) {
'use strict';
if (w.USAN_PWA) return;
var framed = true; try { framed = w.top !== w.self; } catch (e) {}
if (framed || /[?&](clean=1|preview=60)(&|$)/.test(location.search)) return;

var root = d.documentElement, nav = w.navigator, sw = nav.serviceWorker;
var home = /^\/(index\.html)?$/.test(location.pathname);
var KEY = 'usannote_install_off_v1', DAYS = 30, HOUR = 3600e3;
var T = {
  ko: { t: '홈 화면에서 바로 열기', p: '한 번 눌러 열고, 열어 본 지도와 글은 연결이 끊겨도 다시 볼 수 있습니다. 음성과 영상은 연결이 필요합니다.', l: '5개국어', add: '홈 화면에 추가', x: '닫기', n: '닫으면 30일 동안 나오지 않습니다. 필요할 때 ⚙ 설정에서 추가할 수 있습니다.',
    ios: ['공유 버튼{s}을 누릅니다. 보이지 않으면 ⋯ 를 먼저 누릅니다.', '‘홈 화면에 추가’를 고릅니다.', '오른쪽 위 ‘추가’를 누릅니다.'], and: ['브라우저 메뉴(⋮ 또는 ≡)를 엽니다.', '‘홈 화면에 추가’ 또는 ‘앱 설치’를 고릅니다.'],
    u: '새 버전이 준비되었습니다', go: '새 버전 적용', no: '나중에' },
  en: { t: 'Open from your Home Screen', p: 'Open with one tap. Maps and articles you have opened stay available offline. Audio and video need a connection.', l: '5 languages', add: 'Add to Home Screen', x: 'Close', n: 'Closing hides this for 30 days. You can add it any time from ⚙ Settings.',
    ios: ['Tap the Share button{s}. If you don’t see it, tap ⋯ first.', 'Choose “Add to Home Screen”.', 'Tap “Add” at the top right.'], and: ['Open the browser menu (⋮ or ≡).', 'Choose “Add to Home screen” or “Install app”.'],
    u: 'A new version is ready', go: 'Apply new version', no: 'Later' },
  ja: { t: 'ホーム画面からすぐに開く', p: 'ワンタップで開けて、一度見た地図と記事はオフラインでも見られます。音声と動画には接続が必要です。', l: '5言語', add: 'ホーム画面に追加', x: '閉じる', n: '閉じると30日間は表示されません。必要なときは ⚙ 設定から追加できます。',
    ios: ['共有ボタン{s}をタップします。見当たらない場合は、先に ⋯ をタップします。', '「ホーム画面に追加」を選びます。', '右上の「追加」をタップします。'], and: ['ブラウザのメニュー（⋮ または ≡）を開きます。', '「ホーム画面に追加」または「アプリをインストール」を選びます。'],
    u: '新しいバージョンがあります', go: '新しいバージョンを適用', no: 'あとで' },
  'zh-TW': { t: '從主畫面直接開啟', p: '輕點一下就能開啟，看過的地圖和文章離線時也能再看。語音和影片需要連線。', l: '5 種語言', add: '加入主畫面', x: '關閉', n: '關閉後 30 天內不再顯示。需要時可從 ⚙ 設定加入。',
    ios: ['輕點分享按鈕{s}。如果沒有看到，請先輕點 ⋯。', '選擇「加入主畫面」。', '輕點右上角的「加入」。'], and: ['開啟瀏覽器選單（⋮ 或 ≡）。', '選擇「加到主畫面」或「安裝應用程式」。'],
    u: '新版本已準備好', go: '套用新版本', no: '稍後' },
  'zh-CN': { t: '从主屏幕直接打开', p: '轻点一下即可打开，看过的地图和文章离线时也能再看。语音和视频需要联网。', l: '5 种语言', add: '添加到主屏幕', x: '关闭', n: '关闭后 30 天内不再显示。需要时可在 ⚙ 设置中添加。',
    ios: ['轻点分享按钮{s}。如果没有看到，请先轻点 ⋯。', '选择“添加到主屏幕”。', '轻点右上角的“添加”。'], and: ['打开浏览器菜单（⋮ 或 ≡）。', '选择“添加到主屏幕”或“安装应用”。'],
    u: '新版本已准备好', go: '应用新版本', no: '稍后' }
};
function t() { return T[root.getAttribute('data-lang')] || T.ko; }
function make(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
function button(cls, fn) { var b = make('button', cls); b.type = 'button'; b.addEventListener('click', fn); return b; }
function saver() { return !!(nav.connection && nav.connection.saveData); }

/* ───── ① 등록 ② 저장 부탁 ───── */
function tell(m) { if (sw) sw.ready.then(function (r) { if (r.active) r.active.postMessage(m); }).catch(function () {}); }
var seen = {}, told = 0;
function collect() { w.performance.getEntriesByType('resource').forEach(function (e) { if (e.name.indexOf(location.origin + '/') === 0) seen[e.name] = 1; }); }
function report(visit) {
  try { collect(); } catch (e) { return; }
  var u = Object.keys(seen); if (!visit && u.length === told) return;
  told = u.length; tell({ type: 'USAN_KEEP', urls: u, visit: visit, saver: saver() });
}
function start() {
  sw.register('/sw.js', { scope: '/' }).then(watch).catch(function () {});
  /* 지도는 첫 장면을 그리며 큰 그림을 더 부른다. 그것까지 실린 뒤에 한 번, 화면을 떠날 때 늘어난 것이 있으면 한 번 더 */
  setTimeout(function () {
    report(true);
    if (home && !saver()) tell({ type: 'USAN_WARM' });
  }, 8000);
  d.addEventListener('visibilitychange', function () { if (d.hidden && told) report(false); });
}

/* ───── ③ 새 버전 ───── */
var toast = null, later = false, moving = false;
function watch(reg) {
  function ready() { if (home && reg.waiting && sw.controller && !later) offer(reg); }
  ready();
  reg.addEventListener('updatefound', function () {
    var n = reg.installing; if (n) n.addEventListener('statechange', function () { if (n.state === 'installed') ready(); });
  });
  /* 앱으로 켜 둔 채 며칠 만에 돌아온 사람: 쪽을 옮기지 않아도 한 시간에 한 번은 새 판을 확인한다 */
  var last = Date.now();
  d.addEventListener('visibilitychange', function () { if (!d.hidden && Date.now() - last > HOUR) { last = Date.now(); reg.update().catch(function () {}); } });
}
function offer(reg) {
  if (toast) return; css();
  var box = toast = make('div', 'upw-toast'), msg = make('p', 'upw-msg'), row = make('div', 'upw-row');
  box.setAttribute('role', 'status');
  var no = button('upw-b', function () { later = true; box.remove(); toast = null; }), go = button('upw-b upw-go', function () {
    if (moving) return; moving = true; go.disabled = no.disabled = true;
    function reload() { if (moving === 2) return; moving = 2; location.reload(); }
    sw.addEventListener('controllerchange', reload); setTimeout(reload, 4000);
    if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' }); else reload();
  });
  row.append(no, go); box.append(umbrella(), msg, row);
  say(function () { msg.textContent = t().u; no.textContent = t().no; go.textContent = t().go; });
  d.body.appendChild(box);
}

/* ───── ④ 설치 카드 ───── */
function get() { try { return +w.localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }
function snooze() { try { w.localStorage.setItem(KEY, String(Date.now() + DAYS * 864e5)); } catch (e) {} }
var ua = nav.userAgent || '', ask = null, card = null, gone = false;
var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1), android = /Android/.test(ua);
var app = nav.standalone === true || w.matchMedia('(display-mode: standalone)').matches;
var inapp = /KAKAOTALK|NAVER\(|DaumApps|Instagram|FBAN|FBAV|FB_IAB|Line\/|Threads|Barcelona|TikTok|musical_ly|; wv\)/i.test(ua) || (ios && !/Safari\//.test(ua));
function can() { return home && !gone && !app && !inapp && (ios || android) && Date.now() >= get(); }
function close() { gone = true; snooze(); if (card) { card.remove(); card = null; } }
function show() {
  if (card || !can()) return;
  var foot = d.getElementById('astraFooter') || d.querySelector('footer'); if (!foot) return; css();
  card = make('section', 'upw-card'); card.id = 'usanInstall';
  var h = make('h2', 'upw-t'), p = make('p', 'upw-p'), lang = make('p', 'upw-l'), chip = make('b'), names = make('span'), ol = make('ol', 'upw-steps'), row = make('div', 'upw-row'), note = make('p', 'upw-n');
  h.id = 'usanInstallT'; card.setAttribute('aria-labelledby', h.id); ol.hidden = true; ol.tabIndex = -1;
  [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh-Hant', '繁體中文'], ['zh-Hans', '简体中文']].forEach(function (x, i) { var s = make('span', '', x[1]); s.lang = x[0]; if (i) names.append(' · '); names.append(s); });
  lang.append(chip, names);
  function steps() { ol.hidden = false; add.remove(); ol.focus({ preventScroll: true }); ol.scrollIntoView({ block: 'nearest' }); }
  var no = button('upw-b', close), add = button('upw-b upw-go', function () {
    var e = ask; ask = null; if (!e) return steps();
    try { Promise.resolve(e.prompt()).then(function () { return e.userChoice; }).then(close, steps); } catch (x) { steps(); }   /* ⚙ 설정에서 이미 쓴 신호면 글 안내로 */
  });
  row.append(no, add); card.append(umbrella(), h, p, lang, ol, row, note);
  say(function () {
    if (!card) return; var x = t(); h.textContent = x.t; p.textContent = x.p; chip.textContent = x.l; no.textContent = x.x; add.textContent = x.add; note.textContent = x.n;
    ol.textContent = ''; (ios ? x.ios : x.and).forEach(function (s) { var li = make('li'), a = s.split('{s}'); li.append(a[0]); if (a[1]) { li.insertAdjacentHTML('beforeend', SHARE); li.append(a[1]); } ol.append(li); });
  });
  foot.parentNode.insertBefore(card, foot);
}
if (home) {
  w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; if (d.readyState === 'complete') show(); });
  w.addEventListener('appinstalled', close);
}

/* ───── 함께 쓰는 것 ───── */
var SHARE = '<svg class="upw-s" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 15V3.5M8 7l4-3.8L16 7M8 10.5H5.5v10h13v-10H16"/></svg>';
/* 우산은 공용 한 줄 우산(assets/usannote-logo-live.js, H04). 그 파일이 없으면 같은 도형의 정지 그림 */
function umbrella() {
  var s = make('span', 'upw-um'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg viewBox="0 2 64 56" focusable="false" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18zM32 20v-2.8"/><path d="M32 38v11a4.5 4.5 0 0 1-9 0"/><circle cx="32" cy="29.5" r="1.9" fill="#F4C95D" stroke="none"/><path class="uh" d="M32 29.5v-6" stroke="#F4C95D" stroke-width="2.7"/><path class="uh" d="M32 29.5l4.8 2.6" stroke="#F4C95D" stroke-width="2.7"/></svg>';
  setTimeout(function () { if (w.UsanLogoLive && s.isConnected) w.UsanLogoLive.mount(s, { bare: true, once: 'pwa' }); }, 0);
  return s;
}
var says = [];
function say(fn) { fn(); says.push(fn); }
new MutationObserver(function () { says.forEach(function (f) { f(); }); }).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
function css() {
  if (d.getElementById('usan-pwa-css')) return;
  var s = make('style'); s.id = 'usan-pwa-css';
  s.textContent = '.upw-card,.upw-toast,.upw-card *,.upw-toast *{box-sizing:border-box}' +
    '.upw-card{display:grid;grid-template-columns:64px minmax(0,1fr);column-gap:14px;align-items:center;width:calc(100% - 32px);max-width:560px;margin:28px auto;padding:20px 18px 16px;border:1px solid var(--line,#E6DFD0);border-radius:12px;background:var(--card,#fff);color:var(--ink,#16212F)}' +
    '.upw-card>:not(.upw-um,.upw-t){grid-column:1/-1}' +
    '.upw-um{display:block;width:64px;color:var(--ink,#16212F);--usan-line:var(--ink,#16212F)}.upw-um>svg{display:block;width:100%;height:auto}' +
    '.upw-t{margin:0;font-size:18px;font-weight:800;line-height:1.35;letter-spacing:-.01em}' +
    '.upw-p{margin:10px 0 0;font-size:14.5px;line-height:1.6}.upw-card :is(.upw-t,.upw-p,.upw-n,li){word-break:keep-all;overflow-wrap:anywhere;text-wrap:pretty}html:is([data-lang=ja],[data-lang^=zh]) .upw-card :is(.upw-t,.upw-p,.upw-n,li){word-break:normal}' +
    '.upw-l{display:flex;flex-wrap:wrap;align-items:center;gap:6px 9px;margin:12px 0 0;font-size:12.5px;line-height:1.5;color:var(--ink2,#6F6A5F)}.upw-l b{padding:2px 10px;border:1px solid var(--line,#E6DFD0);border-radius:999px;font-weight:800;color:var(--ink,#16212F)}' +
    '.upw-steps{margin:14px 0 0;padding:12px 14px 12px 32px;border:1px solid var(--line,#E6DFD0);border-radius:8px;font-size:14px;line-height:1.6;outline:0}.upw-steps[hidden]{display:none}.upw-steps li+li{margin-top:6px}.upw-s{display:inline-block;margin:0 2px;width:17px;height:17px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.upw-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;margin:16px 0 0}' +
    '.upw-b{min-height:48px;margin:0;padding:6px 10px;border:1.5px solid var(--ink,#16212F);border-radius:8px;background:transparent;color:var(--ink,#16212F);font:inherit;font-size:14.5px;font-weight:800;line-height:1.3;cursor:pointer}.upw-b:active{opacity:.78}.upw-b:disabled{opacity:.6;cursor:default}.upw-b:focus-visible{outline:2px solid #B9860B;outline-offset:2px}' +
    '.upw-go{background:var(--ink,#16212F);color:var(--card,#fff)}' +
    '.upw-n{margin:10px 0 0;font-size:12.5px;line-height:1.55;color:var(--ink2,#6F6A5F)}' +
    '.upw-toast{--ink:#FBF7EE;--card:#0E1B2B;position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:300;display:grid;grid-template-columns:44px minmax(0,1fr);column-gap:10px;align-items:center;width:min(380px,calc(100vw - 24px));padding:12px 14px 14px;border:1px solid rgba(242,201,94,.6);border-radius:12px;background:#0E1B2B;color:#FBF7EE;box-shadow:0 12px 30px rgba(6,14,28,.4)}' +
    '.upw-toast .upw-um{width:44px}.upw-toast .upw-row{grid-column:1/-1;margin-top:10px}.upw-toast .upw-b{min-height:44px}.upw-msg{margin:0;font-size:15px;font-weight:700;line-height:1.4}';
  d.head.appendChild(s);
}

w.USAN_PWA = { version: '1.0', info: function () { return new Promise(function (ok) { if (!sw) return ok(null); var c = new MessageChannel(); c.port1.onmessage = function (e) { ok(e.data); }; sw.ready.then(function (r) { r.active.postMessage({ type: 'USAN_INFO' }, [c.port2]); }); }); } };
function begin() { if (sw) start(); if (ios || ask || (android && !('onbeforeinstallprompt' in w))) show(); }
if (d.readyState === 'complete') begin(); else w.addEventListener('load', begin);
})(window, document);
