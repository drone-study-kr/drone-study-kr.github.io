/* 우산노트 '멍 때리기 배경화면' v3.3 (2027-01-01) — 홈(index.html) 전용

   1. 비는 입자 하나하나가 실제로 떨어지다 '지금' 우산 지붕 곡선에 부딪힌다. 우산을 옮기거나 키우는 도중에도 같은 판정을 쓴다
   2. 비 색은 골드와 시그니처 5색(세계사·전쟁사·종교·문명·경제사·과학·우주)뿐이다(COL). 3D 명작관 색은 단추에도 순환에도 없다. 순환할 때도 중간색을 만들지 않고 방울마다 차례로 갈아탄다
   3. 저장(PNG·MP4)은 같은 Scene 을 새로 만들어 굽는다. 시계는 화면 전용 함수(paintHands)와 DOM 에만 있고 Scene 에는 없다 → 저장본에 시각이 들어갈 길이 없다
   4. DPR 1.5 이하 · 첫 1.5초가 느리면 DPR 1.0 + 방울 절반 · prefers-reduced-motion 이면 오프닝 없이 멈춘 한 장
   5. 조작은 오른쪽 위 네모 ⚙ 하나. 누르면 그 자리에서 2×3 큐브(안내·닫기 / 설정·다시 보기 / 시계·저장)로 커진다.
      움직임·시간·칸 크기는 모두 공용 컴포넌트 USN_GEAR(assets/shell/usn-shell.js)가 맡는다. 저장하는 동안에는 ⚙·시계·안내 글을 화면에서도 숨긴다
   6. 큐브는 3.5초(gearFoldMs) 손대지 않거나 빈 배경을 누르면 ⚙ 로 줄어든 뒤 사라진다. 접힌 ⚙ 도 3.5초(ambientHideMs) 뒤 사라진다(둘 다 assets/hud-config.json).
      다시 부르는 길은 둘이다: 빈 배경을 한 번 누르거나, 우산·시계를 끌었다가 놓는다.
      끄는 동안에는 ⚙·큐브·설정·저장 창이 모두 물러나고, 손을 떼면 ⚙ 만 옅게(amb-soft) 돌아온다. 창은 닫힌 채다. 키보드는 Tab
   7. 저장하는 값: localStorage usannote_ambient_rain_v1(설정) · usannote_ambient_clockpos_v1(시계 위치) · usannote_ambient_tour_v1(안내를 봤는지)
   8. 열 때 방문 기록을 한 칸 쌓는다. 뒤로 가기는 사이트를 나가지 않고 이 화면만 닫아 홈으로 돌아간다. ✕·ESC 로 닫으면 쌓은 칸을 되감는다.
      index.html#ambient 로 바로 들어와도 밑에는 홈이 깔린다 */
(function (w, d) {
  'use strict';
  if (w.UsanAmbient) return;
  var root = d.documentElement, TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function smooth(u) { return u * u * (3 - 2 * u); }
  function outCubic(u) { return 1 - Math.pow(1 - u, 3); }
  function outBack(u) { var c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
  function rgbOf(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function reduced() { try { return w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* ───── 색 ───── 카테고리 색은 assets/theme-map.json 한 곳에서 읽는다(아래 learn). 여기 적는 것은 특별 옵션 골드뿐이다 */
  var CATS = ['world', 'war', 'religion', 'economy', 'science'];
  var HEX = { gold: '#F4C95D', navy: '#0E1B2B' }, RAIN = ['gold'].concat(CATS), NC = RAIN.length, COL = [], CSSC = [];
  function learn(map) {
    var k, c = map && map.categories || {}; if (map && map.fallback) HEX.navy = map.fallback;
    for (k in c) HEX[c[k].topic === 'masterworks' ? 'museum' : c[k].topic] = c[k].color;
    COL = RAIN.map(function (n) { return rgbOf(HEX[n] || HEX.gold); }); CSSC = COL.map(function (x) { return 'rgb(' + x.join(',') + ')'; });   /* 파일을 못 읽으면 골드 비와 딥 네이비로만 연다 */
  }
  learn();
  var BASE = (d.currentScript && d.currentScript.src) || new URL('assets/ambient/', location.href).href, known = false, wantOpen = false;
  /* 배경: 로딩 화면과 같은 방법(채도를 조금 올린 뒤 어둡게)이라 흰 우산과 비가 어느 색에서도 보인다 */
  function shade(hex, k, sat) { var c = rgbOf(hex), l = c[0] * .299 + c[1] * .587 + c[2] * .114; return 'rgb(' + c.map(function (v) { return Math.round(clamp((l + (v - l) * sat) * k, 0, 255)); }).join(',') + ')'; }
  function bgStops(k) { var h = HEX[k]; if (!h) { k = 'navy'; h = HEX.navy; } return k === 'navy' ? [shade(h, 1.5, 1.1), h, shade(h, .5, 1.1)] : [shade(h, .47, 1.5), shade(h, .28, 1.5), shade(h, .13, 1.5)]; }

  /* ───── 문구 ───── 카테고리 이름은 홈 소탭과 같은 낱말 */
  var L5 = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var TX = {
    title: ['멍 때리기 배경화면', 'Daydream wallpaper', 'ぼんやり壁紙', '發呆桌布', '发呆壁纸'],
    btn: ['멍때리기', 'Daydream', 'ぼんやり', '發呆', '发呆'],
    close: ['닫기', 'Close', '閉じる', '關閉', '关闭'], replay: ['오프닝 다시 보기', 'Replay the opening', 'オープニングをもう一度', '重播開場', '重播开场'],
    ctl: ['배경화면 설정', 'Wallpaper settings', '壁紙の設定', '桌布設定', '壁纸设置'],
    hint: ['빈 곳을 누르면 ⚙\uFE0E 가 사라지고 다시 나타나요', 'Tap an empty spot to hide or show ⚙\uFE0E', '空いた所をタップすると ⚙\uFE0E が消えたり現れたりします', '點空白處可隱藏或顯示 ⚙\uFE0E', '点空白处可隐藏或显示 ⚙\uFE0E'],
    gear: ['메뉴 열기', 'Open the menu', 'メニューを開く', '開啟選單', '打开菜单'],
    help: ['사용 안내', 'How it works', '使い方', '使用說明', '使用说明'], skip: ['건너뛰기', 'Skip', 'スキップ', '略過', '跳过'], next: ['다음', 'Next', '次へ', '下一步', '下一步'], go: ['시작하기', 'Start', 'はじめる', '開始', '开始'],
    t1: ['우산을 마음대로 놓아 보세요', 'Put the umbrella anywhere', '傘を好きな場所へ', '把雨傘放在任何地方', '把雨伞放在任何地方'],
    b1: ['우산을 끌면 어디로든 옮겨져요. 가운데에 가까워지면 저절로 맞춰지고, 두 손가락이나 설정의 슬라이더로 크기를 바꿔요.', 'Drag the umbrella wherever you like. It snaps into place near the center. Pinch, or use the slider in settings, to change its size.', '傘はドラッグで自由に動かせます。中央に近づくとぴたりと合い、2本指か設定のスライダーで大きさを変えられます。', '拖曳雨傘即可移到任何位置，靠近中央時會自動對齊。用雙指或設定中的滑桿可調整大小。', '拖动雨伞即可移到任何位置，靠近中央时会自动对齐。用双指或设置中的滑块可调整大小。'],
    t2: ['배경과 비 색을 골라요', 'Pick the backdrop and rain color', '背景と雨の色を選ぶ', '挑選背景與雨的顏色', '挑选背景与雨的颜色'],
    b2: ['설정에서 배경과 비 색을 각각 여섯 가지 중에 골라요. ‘이동 시 시그니처 순환’을 고르면 우산을 옮길 때마다 비 색이 바뀌어요.', 'In settings, choose one of six backdrops and one of six rain colors. Pick “Change as it moves” and the rain changes color whenever you move the umbrella.', '設定で、背景と雨の色をそれぞれ6種類から選べます。「動かすと色が巡る」を選ぶと、傘を動かすたびに雨の色が変わります。', '在設定中，背景與雨的顏色各有六種可選。選「移動時輪換」，每次移動雨傘，雨的顏色就會改變。', '在设置中，背景与雨的颜色各有六种可选。选“移动时轮换”，每次移动雨伞，雨的颜色就会改变。'],
    t3: ['그대로 배경화면으로 저장해요', 'Save it as your wallpaper', 'そのまま壁紙に保存', '直接存成桌布', '直接存成壁纸'],
    b3: ['시계는 켜고 끌 수 있어요. 저장본에는 시계와 단추 없이 우산과 비만 담겨요. 가만히 두면 단추가 사라지고, 빈 곳을 한 번 누르면 다시 나타나요.', 'Turn the clock on or off. Saved files hold only the umbrella and the rain, with no clock or buttons. Leave the screen alone and the buttons fade; tap an empty spot once to bring them back.', '時計は表示と非表示を切り替えられます。保存した画像や映像には時計もボタンも入りません。しばらく触らないとボタンが消え、空いた所を1回タップすると戻ります。', '時鐘可以開關。存下的檔案只有雨傘和雨，沒有時鐘和按鈕。靜置片刻按鈕會消失，點一下空白處就會再出現。', '时钟可以开关。保存的文件只有雨伞和雨，没有时钟和按钮。静置片刻按钮会消失，点一下空白处就会再出现。'],
    grab: ['우산 옮기기: 방향키, 크기: + −', 'Move the umbrella: arrow keys, size: + −', '傘の移動: 矢印キー、大きさ: + −', '移動雨傘：方向鍵，大小：+ −', '移动雨伞：方向键，大小：+ −'],
    cOn: ['시계 숨기기', 'Hide clock', '時計を隠す', '隱藏時鐘', '隐藏时钟'], cOff: ['시계 보이기', 'Show clock', '時計を表示', '顯示時鐘', '显示时钟'],
    cDrag: ['시계를 끌어 옮기기 · 두 번 누르면 우산 아래로', 'Drag to move the clock · double-tap to put it back under the umbrella', '時計をドラッグで移動 · ダブルタップで傘の下へ', '拖曳移動時鐘 · 連點兩下回到傘下', '拖动移动时钟 · 双击回到伞下'],
    bg: ['배경', 'Backdrop', '背景', '背景', '背景'], rain: ['비 색', 'Rain color', '雨の色', '雨的顏色', '雨的颜色'],
    navy: ['딥 네이비', 'Deep Navy', 'ディープネイビー', '深海軍藍', '深海军蓝'], gold: ['골드 비', 'Gold rain', 'ゴールドの雨', '金色雨', '金色雨'],
    world: ['세계사', 'World', '世界史', '世界史', '世界史'], war: ['전쟁사', 'Wars', '戦争史', '戰爭史', '战争史'], religion: ['종교·문명', 'Religion', '宗教・文明', '宗教・文明', '宗教・文明'],
    economy: ['경제사', 'Economy', '経済史', '經濟史', '经济史'], science: ['과학·우주', 'Science & Space', '科学・宇宙', '科學與宇宙', '科学与宇宙'],
    cycle: ['이동 시 시그니처 순환', 'Change as it moves', '動かすと色が巡る', '移動時輪換', '移动时轮换'],
    usz: ['우산 크기', 'Umbrella', '傘の大きさ', '雨傘大小', '雨伞大小'], amt: ['비 양', 'Amount', '雨の量', '雨量', '雨量'], thick: ['굵기', 'Weight', '太さ', '粗細', '粗细'], spd: ['속도', 'Speed', '速さ', '速度', '速度'],
    clk: ['시계', 'Clock', '時計', '時鐘', '时钟'], csz: ['시계 크기', 'Clock size', '時計の大きさ', '時鐘大小', '时钟大小'],
    both: ['바늘+숫자', 'Both', '針+数字', '指針+數字', '指针+数字'], analog: ['바늘만', 'Hands', '針のみ', '僅指針', '仅指针'], digital: ['숫자만', 'Digits', '数字のみ', '僅數字', '仅数字'], none: ['숨김', 'Hidden', '非表示', '隱藏', '隐藏'],
    reset: ['기본값으로', 'Reset', '初期値に戻す', '恢復預設值', '恢复默认值'],
    save: ['배경화면 저장', 'Save wallpaper', '壁紙を保存', '儲存桌布', '保存壁纸'], tall: ['세로 · 휴대폰', 'Tall · phone', '縦 · スマホ', '直式 · 手機', '竖屏 · 手机'], wide: ['가로 · 컴퓨터', 'Wide · computer', '横 · パソコン', '橫式 · 電腦', '横屏 · 电脑'],
    png: ['정지 사진 (PNG)', 'Still image (PNG)', '静止画 (PNG)', '靜態圖片 (PNG)', '静态图片 (PNG)'], mp4: ['움직이는 영상 (MP4, 6초)', 'Moving video (MP4, 6 s)', '動く映像 (MP4、6秒)', '動態影片 (MP4，6秒)', '动态视频 (MP4，6秒)'],
    noclk: ['시계는 저장되지 않아요', 'The clock is never saved', '時計は保存されません', '時鐘不會存入檔案', '时钟不会保存到文件'],
    saved: ['저장했어요. 갤러리에서 배경화면으로 설정해 보세요.', 'Saved. Set it as your wallpaper from your gallery.', '保存しました。ギャラリーから壁紙に設定できます。', '已儲存。可從相簿設為桌布。', '已保存。可从相册设为壁纸。'],
    making: ['영상 만드는 중', 'Making the video', '映像を作成中', '正在製作影片', '正在制作视频'],
    basic: ['이 브라우저는 영상 만들기를 지원하지 않아 기본 배경 영상을 저장해요.', 'This browser cannot make videos, so the standard clip is saved instead.', 'このブラウザは映像の作成に対応していないため、標準の映像を保存します。', '此瀏覽器不支援製作影片，改存標準影片。', '此浏览器不支持制作视频，改为保存标准视频。'],
    fail: ['저장하지 못했어요. 다시 시도해 주세요.', 'Could not save. Please try again.', '保存できませんでした。もう一度お試しください。', '無法儲存，請再試一次。', '无法保存，请再试一次。']
  };
  var li = 0;
  function T(k) { return TX[k][li]; }

  /* ───── 설정 ───── */
  var LS = 'usannote_ambient_rain_v1', LSC = 'usannote_ambient_clockpos_v1', STY = ['both', 'analog', 'digital', 'none'];
  var DEF = { d: 50, k: 50, v: 50, u: 125, x: .5, y: .5, bg: 'navy', rc: 'cycle', ph: 0, cs: 100, st: 'both' };
  function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function load() {
    var c = copy(DEF), o = null;
    try { o = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { }
    if (!o || typeof o !== 'object') return c;
    function num(k, a, b) { if (typeof o[k] === 'number' && isFinite(o[k])) c[k] = clamp(o[k], a, b); }
    num('d', 0, 100); num('k', 0, 100); num('v', 0, 100); num('u', 40, 200); num('x', 0, 1); num('y', 0, 1); num('cs', 70, 140); num('ph', 0, NC - 1);
    if (CATS.indexOf(o.bg) >= 0) c.bg = o.bg;   /* 그 밖의 값(3D 명작관 포함)은 기본값 딥 네이비 */
    if (o.rc === 'cycle' || CATS.indexOf(o.rc) >= 0) c.rc = o.rc; else if (o.rc || o.c === 'gold') c.rc = 'gold';   /* 3D 명작관·모르는 값·예전 '골드' 설정은 골드 비 */
    if (STY.indexOf(o.st) >= 0) c.st = o.st;
    return c;
  }
  var cfg = load(), stLast = cfg.st === 'none' ? 'both' : cfg.st;
  function save() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) { } }

  /* ───── 우산 모양 ───── 브랜드 마크와 같은 64×64 좌표. 지붕 곡선은 윗면(선 두께 반폭 1.3 포함).
     좌우 지붕 선과 꼭지는 정점 (32, 20) 한 점에서 시작하고, 한 path 로 묶어 같은 굵기로 한 번만 긋는다
     → 꼭지 아래의 둥근 끝(반지름 = 선 두께 반폭)은 언제나 지붕 선 안에 있어 겹침 자국도 돌출도 생기지 않는다. 꼭지는 여기 TIP 하나로만 정한다 */
  var SW = 1.3, APEX = 20, TIP = 17.2, CANOPY = 'M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18z', KNOB = 'M32 ' + APEX + 'V' + TIP, HANDLE = 'M32 38.8V49a4.5 4.5 0 0 1-9 0';
  var P_CAN = new Path2D(CANOPY), P_TOP = new Path2D(CANOPY + KNOB), P_HAND = new Path2D(HANDLE), P_ALL = new Path2D(CANOPY + KNOB + HANDLE);
  var MIDY = (TIP - SW + 55) / 2, HALF_W = 19.3, HALF_H = (55 - TIP + SW) / 2;   /* 꼭지 끝부터 손잡이 바닥(55)까지의 가운데 */
  var ARC = (function () { var a = [], i, t, u; for (i = 0; i <= 160; i++) { t = i / 160; u = 1 - t; a.push([u * u * u * 14 + 3 * u * u * t * 14 + 3 * u * t * t * 22 + t * t * t * 32, u * u * u * 38 + 3 * u * u * t * 28 + 3 * u * t * t * 20 + t * t * t * 20]); } for (i = 159; i >= 0; i--) a.push([64 - a[i][0], a[i][1]]); return a; })();
  function roofTable(wx, hy, N) {
    var L = 32 - 18 * wx - SW, R = 64 - L, Y = new Float64Array(N + 1), i, j, x, y, dx, best;
    for (i = 0; i <= N; i++) {
      x = L + (R - L) * i / N; best = 1e9;
      for (j = 0; j < ARC.length; j++) { dx = x - (32 + (ARC[j][0] - 32) * wx); if (dx > SW || dx < -SW) continue; y = 20 + (ARC[j][1] - 20) * hy - Math.sqrt(SW * SW - dx * dx); if (y < best) best = y; }
      Y[i] = best;
    }
    for (i = 1; i <= N; i++) if (Y[i] > 1e8) Y[i] = Y[i - 1];
    for (i = N - 1; i >= 0; i--) if (Y[i] > 1e8) Y[i] = Y[i + 1];
    return { L: L, R: R, N: N, Y: Y };
  }
  var OPEN = roofTable(1, 1, 480);
  function roofVb(T, x, bare) {
    var u = clamp((x - T.L) / (T.R - T.L), 0, 1) * T.N, i = Math.min(T.N - 1, u | 0), y = T.Y[i] + (T.Y[i + 1] - T.Y[i]) * (u - i), k = x - 32;
    if (!bare && k > -SW && k < SW) y = Math.min(y, TIP - Math.sqrt(SW * SW - k * k));   /* 꼭지 */
    return y;
  }

  /* ───── 장면 ───── 화면(live)과 저장본이 같은 코드. 단위는 CSS px, 난수는 씨앗이 정해져 있어 같은 입력이면 같은 그림 */
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace';
  var LAY = [{ fs: [9, 12], tl: [14, 22], lw: 1, al: [.54, .70], sp: .60 }, { fs: [12, 16], tl: [20, 32], lw: 1.3, al: [.74, .90], sp: .84 }, { fs: [16, 22], tl: [28, 46], lw: 1.8, al: [.92, 1], sp: 1.08 }];
  var T_RISE = .35, T_LIFT = .47, T_POP = .70, T_DRY = 1.30;   /* 오프닝 시간표(초): 접힌 우산 → 들썩 → 활짝 → 비 0줄기 */
  function baseSize(W, H) { var m = Math.min(W, H); return H <= 520 ? clamp(m * .44, 150, 240) : clamp(m * .54, 200, 400); }

  function Scene(W, H, c, o) {
    this.W = W; this.H = H; this.c = c; this.den = o.den || 1; this.base = o.base || baseSize(W, H); this.half = !!o.half;
    this.s = o.seed || 20261231; this.sp = {}; this.hv = 0; this.en = 0; this.idle = 9;
    this.ca = this.cb = c.rc === 'cycle' ? Math.round(c.ph) % NC : RAIN.indexOf(c.rc); this.cf = 0; this.ph = this.pt = this.ca;
    this.target(true);
    this.t = o.opening ? -(o.pre || 0) : null;      /* null = 오프닝이 끝난 평상시 */
    this.pre = o.pre || 0;
    this.drops = []; this.frags = []; this.beads = []; this.drips = []; this.rips = []; this.flash = [];
    this.pose(); this.fill();
    if (!o.opening) for (var i = 0; i < 260; i++) this.step(1 / 30);
  }
  var S = Scene.prototype;
  S.rnd = function () { var t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* 목표 자리: 우산이 화면 밖으로 나가지 않게 막는다 */
  S.limit = function (x, y, u) { var s = this.base * u / 6400, hw = Math.min(HALF_W * s + 3, this.W / 2), hh = Math.min(HALF_H * s + 3, this.H / 2); return [clamp(x, hw, this.W - hw), clamp(y, hh, this.H - hh)]; };
  S.target = function (jump) {
    var p = this.limit(this.c.x * this.W, this.c.y * this.H, this.c.u); this.tx = p[0]; this.ty = p[1]; this.ts = this.base * this.c.u / 6400;
    if (jump) { this.px = this.tx; this.py = this.ty; this.sc = this.ts; }
  };
  /* 지금 우산의 모양과 자리 */
  S.pose = function () {
    var t = this.t, op = 1, lift = 0, ua = 1, sh = 1, solid = true, q;
    if (t !== null) {
      ua = t < 0 ? 0 : outCubic(seg(t, 0, .26)); op = 0; solid = t >= T_LIFT;
      lift = t < T_RISE ? 30 * (1 - outCubic(seg(t, 0, T_RISE))) : t < T_LIFT ? -11 * Math.sin(seg(t, T_RISE, T_LIFT) * Math.PI / 2) : -11 * (1 - outCubic(seg(t, T_LIFT, T_POP)));
      if (t >= T_RISE && t < T_LIFT) op = -.05 * Math.sin(seg(t, T_RISE, T_LIFT) * Math.PI / 2);
      if (t >= T_LIFT) { q = seg(t, T_LIFT, T_POP); op = -.05 + 1.05 * outBack(q); if (t > T_POP) op = 1 + .03 * Math.exp(-9 * (t - T_POP)) * Math.sin(24 * (t - T_POP)); if (t > 1.2) op = 1; }
      sh = smooth(seg(t, T_POP, T_DRY - .02));
    }
    this.op = op; this.ua = ua; this.sh = sh; this.solid = solid; this.wx = .17 + .83 * op; this.hy = 1.35 - .35 * op;
    this.R = op === 1 ? OPEN : roofTable(this.wx, this.hy, 120);
    this.left = this.px - 32 * this.sc; this.top = this.py - MIDY * this.sc + lift * this.sc / 4;
    this.cL = this.left + this.R.L * this.sc; this.cR = this.left + this.R.R * this.sc;
    this.dry = null;
  };
  S.roof = function (x, bare) { return this.top + roofVb(this.R, (x - this.left) / this.sc, bare) * this.sc; };
  S.inDry = function (x, y, m) { return this.solid && x > this.cL - m && x < this.cR + m && y > this.roof(clamp(x, this.cL, this.cR)) - m; };
  S.km = function () { var k = this.c.k; return k <= 50 ? .62 + k / 50 * .38 : 1 + (k - 50) / 50 * .85; };
  S.count = function () { var W = this.W, b = W >= 900 ? 210 : W >= 700 ? 160 : W >= 420 ? 128 : 116; return Math.round(b * (.5 + this.c.d / 100) * (this.half ? .5 : 1)); };
  /* 지금 새 방울이 가질 색: ca 에서 cb 로 cf 만큼 넘어가는 중. 방울마다 다른 문턱(r)이라 물결처럼 바뀐다 */
  S.pick = function (r) { return r < this.cf ? this.cb : this.ca; };
  S.spawn = function (p, i, n, any) {
    var li = [0, 1, 2, 0, 1, 0, 2, 1, 0, 2][(i * 7 + 3) % 10], L = LAY[li], r = this.rnd(), guide = i % 7 === 4;   /* 7개 중 1개는 우산 위로: 큰 화면에서도 똑·똑·똑이 끊기지 않게 */
    p.li = li; p.v = (62 + 62 * r) * L.sp; p.r = this.rnd(); p.ch = this.rnd() > .5 ? 1 : 0;
    p.fs = L.fs[0] + (L.fs[1] - L.fs[0]) * this.rnd(); p.al = L.al[0] + (L.al[1] - L.al[0]) * this.rnd(); p.tl = L.tl[0] + (L.tl[1] - L.tl[0]) * this.rnd();
    this.gr = ((this.gr || .5) + .618034) % 1; p.x = 8 + (this.W - 16) * this.gr; p.f = 1; if (guide && this.solid) p.x = this.cL + (this.cR - this.cL) * this.rnd();
    var g = Math.round(this.H * .975), lo = this.H * .78, b = [[.02, .42], [.16, .72], [.30, 1]][li]; p.gy = this.rnd() < .32 ? g : lo + (g - lo) * (b[0] + (b[1] - b[0]) * this.rnd());
    p.wait = any ? 0 : .05 + .9 * this.rnd(); p.y = any ? -20 + (p.gy + 20) * this.rnd() : -16; p.under = false; p.ci = p.cj = this.pick(p.r); p.ct = 1;
    return p;
  };
  /* 우산이 쓸고 지나간 방울은 다른 빈 하늘에서 옅게 다시 나타난다 → 크게 휘저어도 화면이 비지 않는다 */
  S.again = function (p, i, n) {
    this.spawn(p, i, n); p.wait = 0; p.f = 0; var top = this.roof((this.cL + this.cR) / 2), over = p.x > this.cL - 14 && p.x < this.cR + 14;
    p.y = -16 + ((over ? top - 10 : p.gy) + 16) * this.rnd(); if (over && top < 40) { p.y = -16; p.wait = .4 * this.rnd(); }
  };
  S.fill = function () { var n = this.count(), i; for (i = this.drops.length; i < n; i++) this.drops.push(this.spawn({}, i, n, true)); this.drops.length = n; };
  S.puff = function (x, y, nx, ny, n, pow, ci) {
    for (var i = 0; i < n && this.frags.length < 260; i++) {
      var a = Math.atan2(ny, nx) + (this.rnd() - .5) * 1.7, v = (46 + 92 * this.rnd()) * pow;
      this.frags.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 330, t: 0, life: .34 + .32 * this.rnd(), ch: i === 0 || this.rnd() < .34 ? (this.rnd() > .5 ? 1 : 0) : -1, sz: 1, ci: ci });
    }
  };
  /* 지붕에 '똑': 섬광 + 파편 + 곡면을 타고 미끄러지는 물방울 */
  S.hit = function (x, ci, li) {
    x = clamp(x, this.cL + .5, this.cR - .5); var y = this.roof(x), a = this.roof(clamp(x - 1.5, this.cL, this.cR), true), b = this.roof(clamp(x + 1.5, this.cL, this.cR), true), k = Math.hypot(3, b - a), nx = (b - a) / k, ny = -3 / k, z = clamp(Math.sqrt(this.sc / 4), .6, 1.3), vb = (x - this.left) / this.sc;
    this.puff(x + nx * 2, y + ny * 2, nx, ny, 3 + (this.rnd() * 3 | 0), z, ci);
    if (this.flash.length < 60) this.flash.push({ vb: vb, t: 0, ci: ci, z: z * (li === 2 ? 1.2 : 1) });
    if (this.rnd() < .8 && this.beads.length < 46) this.beads.push({ vb: vb, v: 1.5, dir: vb < 32 ? -1 : 1, t: 0, ci: ci, r: (1.1 + .9 * this.rnd()) * clamp(z, .8, 1.2) });
  };
  S.moved = function (dist) {   /* 우산을 옮긴 거리만큼 색을 넘긴다(약 150px 에 한 색) */
    this.en = Math.min(1, this.en + dist * .012); this.idle = 0;
    if (this.c.rc === 'cycle') this.pt += Math.min(dist, 80) / 150;
  };
  S.colors = function (dt) {
    this.idle += dt; this.en *= Math.exp(-dt * 1.5);
    if (this.c.rc === 'cycle') {
      if (this.fix) { this.fix = null; }
      if (this.idle > .5) this.pt += (Math.round(this.pt) - this.pt) * (1 - Math.exp(-dt * 2.2));   /* 손을 떼면 한 색으로 모인다 */
      this.ph += (this.pt - this.ph) * (1 - Math.exp(-dt * 5));
      if (Math.abs(this.ph - Math.round(this.ph)) < .004) this.ph = Math.round(this.ph);
      if (this.ph >= NC && this.pt >= NC) { this.ph -= NC; this.pt -= NC; }
      this.ca = Math.floor(this.ph) % NC; this.cb = (this.ca + 1) % NC; this.cf = this.ph - Math.floor(this.ph); this.c.ph = Math.round(this.ph) % NC;
    } else {
      var k = RAIN.indexOf(this.c.rc);
      if (k !== this.cb && k !== this.ca) { if (this.cf > .5) this.ca = this.cb; this.cb = k; this.cf = 0; }
      else if (k === this.ca && this.cf > 0) { this.cf = Math.max(0, this.cf - dt / .7); }
      else if (k === this.cb && k !== this.ca) { this.cf += dt / .7; if (this.cf >= 1) { this.ca = this.cb; this.cf = 0; } }
      this.ph = this.pt = k;
    }
  };
  S.step = function (dt) {
    var i, p, x, y, m, ry, dep, a, b, T = this.t, ox = this.px, oy = this.py, os = this.sc, e = 1 - Math.exp(-dt * 34), was = T;
    if (T !== null) { T = this.t = T + dt; if (T >= T_DRY + .02) T = this.t = null; }
    this.px += (this.tx - this.px) * e; this.py += (this.ty - this.py) * e; this.sc += (this.ts - this.sc) * e;
    if (Math.abs(this.tx - this.px) < .05) this.px = this.tx; if (Math.abs(this.ty - this.py) < .05) this.py = this.ty; if (Math.abs(this.ts - this.sc) < .0004) this.sc = this.ts;
    m = Math.hypot(this.px - ox, this.py - oy) + Math.abs(this.sc - os) * 30; if (m > .05) this.moved(m);
    this.colors(dt); this.pose();
    if (was !== null && was < .60 && (T === null || T >= .60)) this.burst();
    var km = this.km(), sp = (.45 + this.c.v / 100 * 1.1) * dt, n = this.drops.length, S0 = this.sc;
    var rush = T !== null ? 1 + 3.2 * (1 - smooth(seg(T, .05, 1.1))) : 1; sp *= rush;       /* 촥 쏟아지다 잔잔해진다 */
    for (i = 0; i < n; i++) {
      p = this.drops[i];
      a = this.pick(p.r); if (p.ct < 1) p.ct = Math.min(1, p.ct + dt / .3); else if (a !== p.ci) { p.cj = p.ci; p.ci = a; p.ct = 0; }
      if (p.wait > 0) { p.wait -= dt * rush * rush; continue; }
      p.y += p.v * sp; x = p.x; y = p.y; if (p.f < 1) p.f = Math.min(1, p.f + dt / .4);
      if (this.solid) {
        m = .31 * p.fs * km + 1.2;
        if (x > this.cL - m && x < this.cR + m) {
          ry = Math.min(this.roof(clamp(x - m, this.cL, this.cR)), this.roof(clamp(x, this.cL, this.cR)), this.roof(clamp(x + m, this.cL, this.cR))) - .8;
          if (y >= ry) {
            dep = y - ry;
            if (!p.under && dep < p.v * sp + 7 * S0) { this.hit(x, p.ci, p.li); if (this.idle < .15 && this.sh >= 1) this.again(p, i, n); else this.spawn(p, i, n); continue; }
            if (this.sh >= 1) { this.again(p, i, n); continue; }
            p.under = true;                                                /* 펼치기 전에 이미 아래에 있던 비: 그대로 떨어지며 서서히 사라진다 */
          } else if (y + p.v * sp < ry) p.under = false;
        } else p.under = false;
      }
      if (y >= p.gy) {
        if (this.solid && !p.under && x > this.cL - m && x < this.cR + m) continue;   /* 우산이 아주 낮으면 바닥 대신 지붕까지 간다 */
        if (this.rnd() < .86 && this.rips.length < 90) this.rips.push({ x: x, y: p.gy, t: 0, life: .52 + .26 * this.rnd(), k: [.8, 1, 1.16][p.li] * (.85 + .3 * this.rnd()), ci: p.ci, al: p.al, u: p.under });
        this.spawn(p, i, n);
      }
    }
    for (i = this.frags.length; i--;) { p = this.frags[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t >= p.life || p.t > .02 && this.inDry(p.x, p.y, 1)) this.frags.splice(i, 1); }
    for (i = this.flash.length; i--;) if ((this.flash[i].t += dt) > .2) this.flash.splice(i, 1);
    for (i = this.beads.length; i--;) {
      p = this.beads[i]; p.t += dt; a = roofVb(this.R, p.vb - .4, true); b = roofVb(this.R, p.vb + .4, true); m = (b - a) / .8 * p.dir; x = 1 / Math.sqrt(1 + m * m);
      p.v = Math.min(p.v + (2.5 + 26 * Math.max(0, m) * x) * dt, 26); p.vb += p.dir * p.v * x * dt;
      if (p.vb <= this.R.L + .5 || p.vb >= this.R.R - .5) {
        this.beads.splice(i, 1); x = p.dir < 0 ? this.cL - p.r - 1.5 : this.cR + p.r + 1.5;
        if (x > 0 && x < this.W && this.rnd() < .6) this.drips.push({ x: x, y: this.roof(p.dir < 0 ? this.cL : this.cR), vx: p.dir * (3 + 20 * this.rnd()), vy: 10 + 60 * this.rnd(), r: p.r, ci: p.ci, gy: this.H * (.84 + .12 * this.rnd()) });
      }
    }
    for (i = this.drips.length; i--;) {
      p = this.drips[i]; p.vy = Math.min(p.vy + 420 * dt, 420); p.x += p.vx * dt; p.y += p.vy * dt;
      if (this.inDry(p.x, p.y, p.r + 1) || p.y > this.H + 10) this.drips.splice(i, 1);
      else if (p.y >= p.gy) { this.drips.splice(i, 1); if (this.rips.length < 90) this.rips.push({ x: p.x, y: p.gy, t: 0, life: .5, k: .7, ci: p.ci, al: .8 }); }
    }
    for (i = this.rips.length; i--;) { p = this.rips[i]; if ((p.t += dt) > p.life || this.sh >= 1 && this.inDry(p.x, p.y, 0)) this.rips.splice(i, 1); }
    if (this.en > .12 && this.sh >= 1 && this.rnd() < this.en * 26 * dt) { x = this.cL + (this.cR - this.cL) * this.rnd(); this.puff(x, this.roof(x) - 2, 0, -1, 1, .8, this.pick(this.rnd())); }   /* 옮기는 동안 지붕에서 반짝 */
  };
  S.burst = function () { for (var i = 0; i < 15; i++) { var x = this.cL + (this.cR - this.cL) * (i + .5) / 15, k = (i - 7) / 7; this.puff(x, this.roof(x) - 2, k * .8, -1, 2, 1.7, this.pick(this.rnd())); } };

  /* ── 그리기 ── 글자와 꼬리는 색·층마다 한 번만 구워 두고 옮겨 찍는다 */
  S.sprite = function (li, ch, ci) {
    var k = li * 20 + ch * 10 + ci, s = this.sp[k]; if (s) return s;
    var L = LAY[li], km = this.km(), fs = L.fs[1] * km, tl = L.tl[1] * km, W = fs * .9 + 6, H = tl + fs * .78 + 4, q = this.den * 1.25, cv = d.createElement('canvas'), c, g, r = COL[ci].join(',');
    cv.width = Math.ceil(W * q); cv.height = Math.ceil(H * q); c = cv.getContext('2d'); c.scale(q, q);
    g = c.createLinearGradient(0, 2, 0, tl + fs * .3); g.addColorStop(0, 'rgba(' + r + ',0)'); g.addColorStop(1, 'rgba(' + r + ',.85)');
    c.strokeStyle = g; c.lineWidth = L.lw * km; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2, 3); c.lineTo(W / 2, tl); c.stroke();
    c.font = '700 ' + fs + 'px ' + MONO; c.textAlign = 'center'; c.fillStyle = CSSC[ci]; c.fillText('' + ch, W / 2, H - 2);
    return this.sp[k] = { cv: cv, w: W, h: H, fs: fs };
  };
  S.halo = function (ci) {
    var k = 'h' + ci, s = this.sp[k]; if (s) return s; var cv = d.createElement('canvas'), c, g, r = COL[ci].join(','); cv.width = cv.height = 64; c = cv.getContext('2d'); g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + r + ',1)'); g.addColorStop(.3, 'rgba(' + r + ',.42)'); g.addColorStop(1, 'rgba(' + r + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return this.sp[k] = cv;
  };
  S.aura = function (ci) {   /* 우산 윤곽을 따라 번지는 은은한 빛 */
    var k = 'a' + ci, s = this.sp[k]; if (s) return s; var cv = d.createElement('canvas'), c, q = 3; cv.width = cv.height = 96 * q; c = cv.getContext('2d'); c.scale(q, q); c.translate(16 - 1000, 16); c.shadowColor = CSSC[ci]; c.shadowBlur = 9 * q; c.shadowOffsetX = 1000 * q; c.lineCap = c.lineJoin = 'round';
    c.lineWidth = 3; c.stroke(P_ALL); return this.sp[k] = cv;
  };
  S.dryPath = function () {   /* 지붕 곡선(처마 끝은 가파르므로 촘촘히) + 꼭지 + 그 아래 기둥 전체 */
    if (this.dry) return this.dry; var P = new Path2D(), x, i, j, N = 120, s = this.sc, m = this.left + 32 * s, h = this.R.R * s + this.left - m, kn = false; P.rect(-9, -9, this.W + 18, this.H + 18);
    P.moveTo(this.cL - 1, this.H + 9);
    for (i = 0; i <= N; i++) {
      x = -h * Math.cos(Math.PI * i / N);
      if (Math.abs(x) < (SW + .2) * s) { if (!kn) { kn = true; P.lineTo(m - SW * s - 1, this.roof(m - (SW + .1) * s, true) - 1); for (j = -8; j <= 8; j++) P.lineTo(m + j / 8 * (SW * s + 1), this.top + (TIP - SW * Math.sqrt(1 - j * j / 64)) * s - 1); P.lineTo(m + SW * s + 1, this.roof(m + (SW + .1) * s, true) - 1); } continue; }
      P.lineTo(m + x + x / h, this.roof(m + x, true) - 1);
    }
    P.lineTo(this.cR + 1, this.H + 9); P.closePath(); return this.dry = P;
  };
  S.drop = function (c, p, a) {
    if (p.wait > 0) return; a *= p.al * p.f * clamp((p.y + 18) / 34, 0, 1); if (a < .01) return;
    var s = this.sprite(p.li, p.ch, p.ci), k = p.fs * this.km() / s.fs, y = p.y - (s.h - 2) * k;
    c.globalAlpha = p.ct < 1 ? a * p.ct : a; c.drawImage(s.cv, p.x - s.w * k / 2, y, s.w * k, s.h * k);
    if (p.ct < 1) { s = this.sprite(p.li, p.ch, p.cj); c.globalAlpha = a * (1 - p.ct); c.drawImage(s.cv, p.x - s.w * k / 2, y, s.w * k, s.h * k); }
  };
  S.ripple = function (c, p, a) {
    var q = p.t / p.life, i, r, z; c.strokeStyle = c.fillStyle = CSSC[p.ci];
    if (p.t < .13) { c.globalAlpha = a * .8 * (1 - p.t / .13); c.beginPath(); c.ellipse(p.x, p.y, 2.6 * p.k, 1.2 * p.k, 0, 0, TAU); c.fill(); }
    for (i = 0; i < 2; i++) { z = q - i * .2; if (z <= 0) continue; r = (1.8 + (9.5 + i * 2) * Math.pow(z, .72)) * p.k; c.globalAlpha = a * (i ? .42 : .78) * Math.pow(1 - z, 1.5) * p.al; c.lineWidth = 1; c.beginPath(); c.ellipse(p.x, p.y, r, r * .34, 0, 0, TAU); c.stroke(); }
  };
  S.rain = function (c) {
    var i, p, a, x, y, r, z, km = this.km(), un = 1 - this.sh;
    if (un > 0) {   /* 펼치는 동안 우산 아래에 남은 비 */
      for (i = 0; i < this.drops.length; i++) { p = this.drops[i]; if (p.under) this.drop(c, p, Math.pow(un, .7 + 1.5 * p.r)); }
      for (i = 0; i < this.rips.length; i++) if (this.rips[i].u) this.ripple(c, this.rips[i], un);
    }
    c.save(); if (this.solid) c.clip(this.dryPath(), 'evenodd');
    for (i = 0; i < this.drops.length; i++) if (!this.drops[i].under) this.drop(c, this.drops[i], 1);
    for (i = 0; i < this.rips.length; i++) if (!this.rips[i].u) this.ripple(c, this.rips[i], 1);
    for (i = 0; i < this.drips.length; i++) { p = this.drips[i]; c.fillStyle = CSSC[p.ci]; c.globalAlpha = .9; c.beginPath(); c.ellipse(p.x, p.y, p.r * .8, p.r * (1.1 + p.vy / 420), 0, 0, TAU); c.fill(); }
    for (i = 0; i < this.flash.length; i++) { p = this.flash[i]; a = 1 - p.t / .2; x = this.left + p.vb * this.sc; y = this.roof(x); r = (5 + 15 * (1 - a)) * p.z; c.globalAlpha = a * a; c.drawImage(this.halo(p.ci), x - r, y - r, r * 2, r * 2); }
    c.textAlign = 'center'; z = clamp(Math.sqrt(this.sc / 4), .7, 1.25);
    for (i = 0; i < this.frags.length; i++) {
      p = this.frags[i]; a = Math.pow(1 - p.t / p.life, .8); c.globalAlpha = a; c.fillStyle = CSSC[p.ci];
      if (p.ch >= 0) { r = this.sprite(1, p.ch, p.ci); y = 10.5 * z * (.8 + .2 * km); c.save(); c.translate(p.x, p.y); c.rotate(p.vx * p.t * .02); x = y / r.fs; c.beginPath(); c.rect(-y, -y, y * 2, y * 1.6); c.clip(); c.drawImage(r.cv, -r.w * x / 2, -(r.h - 2) * x + y * .36, r.w * x, r.h * x); c.restore(); }
      else { c.beginPath(); c.arc(p.x, p.y, (.7 + .7 * a) * z, 0, TAU); c.fill(); }
    }
    for (i = 0; i < this.beads.length; i++) {   /* 곡면을 타는 물방울: 머리 + 뒤로 옅어지는 빛줄기 */
      p = this.beads[i]; a = Math.min(1, p.t * 8);
      for (z = 4; z >= 0; z--) { r = p.vb - p.dir * z * (.35 + p.v * .05); if (r < this.R.L || r > this.R.R) continue; x = this.left + r * this.sc; y = this.roof(x, true) - p.r * .75; c.globalAlpha = a * (z ? .34 - z * .07 : 1); c.fillStyle = CSSC[p.ci]; c.beginPath(); c.arc(x, y, p.r * (z ? .8 : 1), 0, TAU); c.fill(); if (!z) { c.globalAlpha = a * .5; c.drawImage(this.halo(p.ci), x - 7, y - 7, 14, 14); } }
    }
    c.restore(); c.globalAlpha = 1;
  };
  S.umbrella = function (c) {
    if (this.ua <= 0) return; var s = this.sc, wx = this.wx, A, P = P_TOP, H = P_HAND, q, g = (.34 + .5 * this.en) * this.ua, f = this.cf;
    c.save(); c.translate(this.left, this.top); c.scale(s, s);
    A = Math.max(.4, wx); c.globalAlpha = g * (1 - f); c.drawImage(this.aura(this.ca), 32 - 48 * A, -16, 96 * A, 96); if (f > .01) { c.globalAlpha = g * f; c.drawImage(this.aura(this.cb), 32 - 48 * A, -16, 96 * A, 96); }
    if (this.op !== 1) { P = new Path2D(); P.addPath(P_CAN, new DOMMatrix([wx, 0, 0, this.hy, 32 - 32 * wx, APEX - APEX * this.hy])); P.addPath(new Path2D(KNOB)); H = new Path2D('M32 ' + (20.8 + 18 * this.hy) + 'V49a4.5 4.5 0 0 1-9 0'); }
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.globalAlpha = this.ua; c.fillStyle = bgStops(this.c.bg)[1]; c.fill(P);
    c.lineWidth = 3; c.stroke(H); c.lineWidth = SW * 2; c.stroke(P);
    if (this.t !== null && this.t > .58 && this.t < 1) {   /* '팡' 퍼지는 얇은 고리 */
      q = seg(this.t, .58, 1); c.globalAlpha = .55 * (1 - q) * (1 - q); c.strokeStyle = CSSC[this.ca]; c.lineWidth = .7 * (1 - q) + .1; c.beginPath(); c.arc(32, 38, 21 + 17 * outCubic(q), Math.PI * 1.03, Math.PI * 1.97); c.stroke();
    }
    c.restore();
  };
  S.draw = function (c) { this.rain(c); this.umbrella(c); };
  function paintBg(c, W, H, k) { var s = bgStops(k), g = c.createRadialGradient(W / 2, H * .44, 0, W / 2, H * .44, Math.hypot(W / 2, H * .56)); g.addColorStop(0, s[0]); g.addColorStop(.54, s[1]); g.addColorStop(1, s[2]); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  /* ───── MP4 묶기 ───── WebCodecs 가 만든 H.264 조각을 mp4 한 파일로(무음, 색인을 앞에) */
  function mp4(W, H, fps, avcC, sm) {
    function u32(v) { return [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]; } function u16(v) { return [v >> 8 & 255, v & 255]; } function str(s) { return s.split('').map(function (x) { return x.charCodeAt(0); }); }
    function box(t) { var b = [], i, j, a; for (i = 1; i < arguments.length; i++) { a = arguments[i]; for (j = 0; j < a.length; j++) b.push(a[j]); } return u32(b.length + 8).concat(str(t), b); }
    function rep(n, v) { var a = []; while (n--) a.push(v || 0); return a; }
    var TS = 15360, D = TS / fps, n = sm.length, dur = n * D, i, sizes = [], keys = [], cts = [], shift = 0, total = 0, mat = u32(65536).concat(rep(12), u32(65536), rep(12), u32(0x40000000));
    for (i = 0; i < n; i++) { sizes = sizes.concat(u32(sm[i].data.length)); total += sm[i].data.length; if (sm[i].key) keys.push(i + 1); shift = Math.max(shift, i - sm[i].f); }
    for (i = 0; i < n; i++) cts = cts.concat(u32(1), u32((sm[i].f - i + shift) * D));
    function moov(off) {
      var stbl = box('stbl', box('stsd', u32(0), u32(1), box('avc1', rep(6), u16(1), rep(16), u16(W), u16(H), u32(0x480000), u32(0x480000), u32(0), u16(1), rep(32), u16(24), [255, 255], box('avcC', avcC), box('colr', str('nclx'), u16(1), u16(1), u16(1), [0]))),
        box('stts', u32(0), u32(1), u32(n), u32(D)), box('stss', u32(0), u32(keys.length), [].concat.apply([], keys.map(u32))), shift ? box('ctts', u32(0), u32(n), cts) : [], box('stsc', u32(0), u32(1), u32(1), u32(n), u32(1)), box('stsz', u32(0), u32(0), u32(n), sizes), box('stco', u32(0), u32(1), u32(off)));
      return box('moov', box('mvhd', u32(0), u32(0), u32(0), u32(TS), u32(dur), u32(65536), u16(256), rep(10), mat, rep(24), u32(2)),
        box('trak', box('tkhd', u32(3), u32(0), u32(0), u32(1), u32(0), u32(dur), rep(8), u16(0), u16(0), u16(0), u16(0), mat, u32(W * 65536), u32(H * 65536)), box('edts', box('elst', u32(0), u32(1), u32(dur), u32(shift * D), u32(65536))),
          box('mdia', box('mdhd', u32(0), u32(0), u32(0), u32(TS), u32(dur), u16(0x55c4), u16(0)), box('hdlr', u32(0), u32(0), str('vide'), rep(12), str('Video'), [0]), box('minf', box('vmhd', u32(1), rep(8)), box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))), stbl))));
    }
    var ft = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), head = ft.length + moov(0).length + 8;
    return new Blob([new Uint8Array(ft.concat(moov(head), u32(total + 8), str('mdat')))].concat(sm.map(function (s) { return s.data; })), { type: 'video/mp4' });
  }

  /* ───── 저장본 ───── */
  var wideOut = null, busy = false, lastSave = null;
  function outSpec(kind) {
    var wide = wideOut === null ? innerWidth > innerHeight : wideOut, W = wide ? (kind === 'mp4' ? 1920 : 2560) : 1080, H = wide ? (kind === 'mp4' ? 1080 : 1440) : (kind === 'mp4' ? 1920 : 2340), k = wide ? H / 720 : W / 390, lw = W / k, lh = H / k;
    var same = live && (live.W > live.H) === wide;   /* 보던 화면과 방향이 같으면 우산 비율도 그대로 */
    return { W: W, H: H, k: k, w: lw, h: lh, base: same ? live.base / Math.min(live.W, live.H) * Math.min(lw, lh) : baseSize(lw, lh) };
  }
  function snapCfg() { var c = copy(cfg); if (live) c.ph = Math.round(live.ph) % NC; return c; }
  function give(blob, name) { var a = d.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  function canvas(W, H) { var c = d.createElement('canvas'); c.width = W; c.height = H; return c; }
  function savePng() {
    if (busy) return Promise.resolve(null); busy = true; hush(true);
    var o = outSpec('png'), c = snapCfg(), mk = function () { return new Scene(o.w, o.h, copy(c), { den: o.k, base: o.base, seed: 7117 }); }, s = mk(), i, best = 0, bi = 0, q, cv = canvas(o.W, o.H), x = cv.getContext('2d');
    for (i = 0; i < 180; i++) { s.step(1 / 60); q = s.frags.length * .4 + s.rips.length * .5 + s.flash.length * 2 + s.beads.length; if (q > best) { best = q; bi = i; } }   /* 물방울이 가장 많이 튀는 순간 */
    s = mk(); for (i = 0; i <= bi; i++) s.step(1 / 60);
    paintBg(x, o.W, o.H, c.bg); x.scale(o.k, o.k); s.draw(x);
    return new Promise(function (ok) { cv.toBlob(function (b) { busy = false; setTimeout(function () { hush(false); }, 350); if (b) { give(b, 'usannote-wallpaper.png'); toast(T('saved')); } else toast(T('fail')); ok(lastSave = { kind: 'png', w: o.W, h: o.H, blob: b, cfg: c }); }, 'image/png'); });
  }
  var FPS = 60, SEC = 6, PRE = 30;   /* 앞 1.3초 오프닝 → 비 → 끝 0.5초는 오프닝 직전의 비로 겹쳐 넘어가 이음매 없이 반복 */
  function encoderFor(o) {
    if (!w.VideoEncoder || !w.VideoFrame) return Promise.resolve(null);
    var list = ['avc1.64002A', 'avc1.4D402A', 'avc1.42002A', 'avc1.640033'], i = 0;
    function next() { if (i >= list.length) return null; var c = { codec: list[i++], width: o.W, height: o.H, bitrate: 12e6, framerate: FPS, avc: { format: 'avc' } }; return VideoEncoder.isConfigSupported(c).then(function (r) { return r.supported ? c : next(); }, next); }
    return Promise.resolve(next());
  }
  /* 영상 만들기를 지원하지 않는 브라우저: 지금 비 색의 3초 반복 영상(색별 1개, 이름은 RAIN 과 같다) */
  function basicVideo() { var a = d.createElement('a'), n = RAIN[live ? live.ca : 0]; a.href = './assets/ambient/usannote-rain-3s-' + n + '-1080x1920-60fps.mp4'; a.download = 'usannote-rain-3s-' + n + '.mp4'; d.body.appendChild(a); a.click(); a.remove(); toast(T('basic')); return lastSave = { kind: 'basic', color: n }; }
  function saveMp4() {
    if (busy) return Promise.resolve(null); busy = true; hush(true);
    var o = outSpec('mp4'), c = snapCfg(), t0 = performance.now(); toast(T('making') + ' 0%', true);
    return encoderFor(o).then(function (ec) {
      if (!ec) return basicVideo();
      var cv = canvas(o.W, o.H), x = cv.getContext('2d', { alpha: false }), bg = canvas(o.W, o.H), c2 = canvas(o.W, o.H), x2 = c2.getContext('2d', { alpha: false }), N = FPS * SEC, out = [], desc = null, err = null, i = 0, last = -1;
      paintBg(bg.getContext('2d'), o.W, o.H, c.bg);
      function mk() { return new Scene(o.w, o.h, copy(c), { den: o.k, base: o.base, seed: 4242, opening: true, pre: PRE / FPS }); }
      var A = mk(), B = null, j; for (j = 0; j < PRE; j++) A.step(1 / FPS); A.t = 0; A.pose();
      var enc = new VideoEncoder({ output: function (ch, meta) { if (meta && meta.decoderConfig && meta.decoderConfig.description) { var q = meta.decoderConfig.description; desc = new Uint8Array(q.buffer ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q.slice(0)); } var u = new Uint8Array(ch.byteLength); ch.copyTo(u); out.push({ data: u, key: ch.type === 'key', f: Math.round(ch.timestamp * FPS / 1e6) }); }, error: function (e) { err = e; } });
      enc.configure(ec);
      function paint(ctx, s) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0); ctx.setTransform(o.k, 0, 0, o.k, 0, 0); s.draw(ctx); }
      return new Promise(function (ok, no) {
        function run() {
          var s0 = performance.now(), fr;
          if (err) return no(err); if (!isOpen()) { try { enc.close(); } catch (e) { } return no(new Error('closed')); }
          while (i < N && enc.encodeQueueSize < 6 && performance.now() - s0 < 24) {
            if (i) A.step(1 / FPS); paint(x, A);
            if (i >= N - PRE) { if (!B) B = mk(); else B.step(1 / FPS); paint(x2, B); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = smooth((i - (N - PRE) + 1) / PRE); x.drawImage(c2, 0, 0); x.globalAlpha = 1; }
            fr = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(fr, { keyFrame: i % 60 === 0 }); fr.close(); i++;
          }
          j = Math.floor(i / N * 100); if (j !== last) { last = j; toast(T('making') + ' ' + j + '%', true); }
          if (i < N) setTimeout(run, 0); else enc.flush().then(ok, no);
        }
        run();
      }).then(function () { enc.close(); if (err || !desc || out.length !== N) throw err || new Error('frames ' + out.length); var b = mp4(o.W, o.H, FPS, desc, out); give(b, 'usannote-wallpaper.mp4'); toast(T('saved')); return lastSave = { kind: 'mp4', w: o.W, h: o.H, frames: N, ms: Math.round(performance.now() - t0), blob: b, cfg: c }; });
    }).catch(function (e) { if (isOpen()) toast(T('fail')); return lastSave = { kind: 'fail', err: String(e) }; }).then(function (r) { busy = false; hush(false); return r; });
  }

  /* ───── 화면 ───── */
  var IC = {
/* 큐브의 여섯 개는 모두 24×24 판의 가운데 16×16 에 맞춰 그린다 */
    help: '<path d="M7.600 8.400a4.400 4.400 0 1 1 6.600 3.800c-1.400.8-2.200 1.600-2.200 3.100v.3"/><path d="M12 19.990v.01"/>', close: '<path d="M4.500 4.500l15 15M19.500 4.500l-15 15"/>',
    ctl: '<path d="M4 6h8M16 6h4M4 12h2.500M10.500 12H20M4 18h9.500M17.500 18H20"/><circle cx="14" cy="6" r="2"/><circle cx="8.500" cy="12" r="2"/><circle cx="15.500" cy="18" r="2"/>', replay: '<path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4.200 4v4.200h4.200"/><path d="M10.200 9.100v5.800l4.700-2.900z"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', save: '<path d="M12 4v11.500M7.200 10.700l4.800 4.800 4.800-4.800M4 20h16"/>',
    png: '<rect x="3.500" y="5" width="17" height="14" rx="2.400"/><circle cx="8.600" cy="10" r="1.500"/><path d="M4.500 16.600l4.600-4.200 3.400 3.100 2.600-2.200 4.400 3.900"/>', mp4: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.400"/><path d="M10.200 9.200v5.600l4.800-2.800z"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + IC[n] + '</svg>'; }
  function btn(id, ic, x) { return '<button type="button" class="amb-btn" id="' + id + '"' + (x || '') + '>' + svg(ic) + '</button>'; }
  function chips(id, ks, pal) { return '<div class="amb-chips' + (pal ? ' amb-grid' : '') + '" id="' + id + '" role="group">' + ks.map(function (k) { return (k === 'cycle' ? '<hr class="amb-sep" aria-hidden="true">' : '') + '<button type="button" class="amb-chip" data-k="' + k + '" aria-pressed="false">' + (pal ? '<i data-c="' + k + '"></i>' : '') + '<span data-t="' + k + '"></span></button>'; }).join('') + '</div>'; }
  function range(id, k, a, b) { return '<label class="amb-row"><span class="amb-lbl" data-t="' + k + '"></span><input type="range" class="amb-rng" id="' + id + '" min="' + a + '" max="' + b + '" step="1"><output id="' + id + 'V"></output></label>'; }
  var CUBE = '<div class="amb-cube usn-cube">' + btn('ambHelp', 'help', ' aria-expanded="false" aria-controls="ambTour"') + btn('ambientCtlBtn', 'ctl', ' aria-expanded="false" aria-controls="ambientCtl"') + btn('ambientClose', 'close') + btn('ambReplay', 'replay') + btn('ambientClockBtn', 'clock', ' aria-pressed="true"') + btn('ambientLockBtn', 'save', ' aria-expanded="false" aria-controls="ambientDlMenu"') + '</div>';
  var ov = d.createElement('div'); ov.id = 'ambientOverlay'; ov.hidden = true; ov.tabIndex = -1; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="amb-bg"></div><div class="amb-bg"></div><canvas class="amb-cv" id="ambientCv" aria-hidden="true"></canvas><i class="amb-gx" aria-hidden="true"></i><i class="amb-gy" aria-hidden="true"></i>' +
    '<div class="amb-surface"></div><button type="button" class="amb-grab" id="ambGrab"></button><div class="amb-clock" id="ambientClock"></div>' +
    '<div class="amb-foot"><p class="amb-mark">usannote.com</p><p class="amb-hint" data-t="hint"></p></div>' +
    '<div class="amb-dlmenu usn-sheet" id="ambientDlMenu" role="group" hidden><div class="amb-seg"><button type="button" class="amb-chip" id="ambTall" data-t="tall"></button><button type="button" class="amb-chip" id="ambWide" data-t="wide"></button></div><button type="button" class="amb-dlopt" id="ambientDlPng">' + svg('png') + '<span data-t="png"></span></button><button type="button" class="amb-dlopt" id="ambientDlVid">' + svg('mp4') + '<span data-t="mp4"></span></button><p data-t="noclk"></p></div>' +
    '<div class="amb-ctl usn-sheet" id="ambientCtl" role="group" hidden>' + range('ambU', 'usz', 40, 200) + '<div class="amb-sec"><span class="amb-lbl" data-t="bg"></span>' + chips('ambBg', ['navy'].concat(CATS), 1) + '</div><div class="amb-sec"><span class="amb-lbl" data-t="rain"></span>' + chips('ambRain', ['gold'].concat(CATS, 'cycle'), 1) + '</div>' +
    range('ambD', 'amt', 0, 100) + range('ambK', 'thick', 0, 100) + range('ambV', 'spd', 0, 100) + '<div class="amb-row amb-wrap"><span class="amb-lbl" data-t="clk"></span>' + chips('ambSt', STY) + '</div>' + range('ambCs', 'csz', 70, 140) + '<div class="amb-end"><button type="button" class="amb-chip" id="ambCtlReset" data-t="reset"></button></div></div><div class="amb-tour" id="ambTour" role="group" hidden><div class="amb-pic" aria-hidden="true"></div><h2 id="ambTourT"></h2><p id="ambTourB" aria-live="polite"></p><div class="amb-tnav"><button type="button" class="amb-chip" id="ambSkip"></button><span class="amb-dots" aria-hidden="true"><i></i><i></i><i></i></span><button type="button" class="amb-chip amb-main" id="ambNext"></button></div></div><div class="amb-toast" role="status" aria-live="polite" hidden></div>';
  d.body.appendChild(ov);
  function $(s) { return ov.querySelector(s); }
  var gear = w.USN_GEAR({
    host: ov, panel: CUBE, hideMs: 3500, settings: function () { $('#ambientCtlBtn').click(); },      /* 오른쪽 위 칸은 ⚙ 가 대신한다 */ sheets: [$('.amb-ctl'), $('.amb-dlmenu')],
    busy: function () { return np > 0 || !!cd; }, hold: function () { return saving || !tour.hidden; },
    onstate: function (n) { idle = n === 'hidden'; ov.classList.toggle('amb-idle', idle); if (n !== 'box') soften(false); if (n !== 'open' && (!ctl.hidden || !menu.hidden)) panel(null); else if (n !== 'open') refocus(); }
  });
  function each(s, f) { Array.prototype.forEach.call(ov.querySelectorAll(s), f); }
  var cv = $('.amb-cv'), ctx = cv.getContext('2d'), surf = $('.amb-surface'), grab = $('.amb-grab'), clk = $('.amb-clock'), ctl = $('.amb-ctl'), menu = $('.amb-dlmenu'), cube = $('.amb-cube'), tour = $('.amb-tour'), saving = false, idle = true, at = 0, toastEl = $('.amb-toast'), bgs = ov.querySelectorAll('.amb-bg'), gx = $('.amb-gx'), gy = $('.amb-gy');
  var live = null, raf = 0, lastT = 0, dpr = 1, slow = false, meter = null, iv = 0, prevFocus = null, frozen = false, clkA = 1, toastTm = 0, stat = { n: 0, max: 0, long: 0 };
  function isOpen() { return !ov.hidden; }
  /* 저장하는 동안: 큐브·시계(숫자·바늘)·안내 글을 숨기고, 빈 곳을 눌러도 닫히지 않게 한다(ESC 는 취소) */
  function hush(on) { saving = on; ov.classList.toggle('amb-saving', on); if (live && !raf) paint(); if (on) gear.hide(); else gear.show(); }

  function swatches() { each('[data-c]', function (e) { var k = e.getAttribute('data-c'); e.style.background = k === 'cycle' ? 'conic-gradient(' + CSSC.map(function (c, i) { return c + ' ' + (i / NC * 100).toFixed(1) + '% ' + ((i + 1) / NC * 100).toFixed(1) + '%'; }).join(',') + ')' : HEX[k] || HEX.navy; }); }
  function toast(m, stay) { toastEl.textContent = m; toastEl.hidden = false; void toastEl.offsetWidth; toastEl.classList.add('on'); clearTimeout(toastTm); if (!stay) toastTm = setTimeout(function () { toastEl.classList.remove('on'); toastTm = setTimeout(function () { toastEl.hidden = true; }, 320); }, 3400); }
  function setBg() { var s = bgStops(cfg.bg), g = 'radial-gradient(circle farthest-corner at 50% 44%,' + s[0] + ' 0,' + s[1] + ' 54%,' + s[2] + ' 100%)', on = bgs[0].classList.contains('on') ? 0 : 1; if (bgs[on].getAttribute('data-g') === g) return; var n = bgs[1 - on]; n.style.background = g; n.setAttribute('data-g', g); n.classList.add('on'); bgs[on].classList.remove('on'); }

  function size() {
    var W = ov.clientWidth || innerWidth, H = ov.clientHeight || innerHeight; dpr = Math.min(w.devicePixelRatio || 1, slow ? 1 : 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); return [W, H];
  }
  var cubeL = 1e9, cubeB = 0;
  function measureCube() { var r = gear.rect(); cubeL = r.l; cubeB = r.b; }   /* 펼친 큐브 자리를 늘 비워 두어 열고 닫을 때 시계가 움직이지 않는다 */
  function build(opening) { var z = size(); measureCube(); live = new Scene(z[0], z[1], cfg, { den: dpr, opening: opening, half: slow }); if (opening) { live.pre = 0; live.t = 0; live.pose(); } clkA = opening ? 0 : 1; paint(); }
  function paint() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, live.W, live.H); live.draw(ctx); paintHands(); placeClock(); }

  /* 시계 — 화면에만. 바늘은 우산 안, 숫자는 우산 바로 아래(자리가 없으면 위) */
  /* 지붕 안쪽에 들어가는 가장 큰 원: 중심 (32, 28.35) 반지름 7.05. 분침 끝(5.95 + .6)이 그 안이라 몇 시 몇 분이든 우산 밖으로 나가지 않는다.
     길이·굵기가 모두 우산 배율(sc)에 비례한다. 분침은 길고 가늘게, 시침은 짧고 굵게.
     두 바늘이 겹치는 시각에도 구분되도록 시침은 골드, 분침은 밝은 크림색으로 위에 얹는다 */
  var HAND = { y: 28.35, ml: 5.95, mw: 1.2, hl: 3.7, hw: 2.2, hub: 1.5 };
  function drawHands(c, x, y, s, m, h) {
    c.strokeStyle = c.fillStyle = '#F4C95D'; c.lineCap = 'round';
    c.lineWidth = HAND.hw * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(h) * HAND.hl * s, y - Math.cos(h) * HAND.hl * s); c.stroke();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(m) * HAND.ml * s, y - Math.cos(m) * HAND.ml * s);
    c.strokeStyle = '#FFF3D0'; c.lineWidth = HAND.mw * s; c.stroke(); c.beginPath(); c.arc(x, y, HAND.hub * s, 0, TAU); c.fill();
  }
  function paintHands() {
    if (saving || clkA <= 0 || cfg.st === 'none' || cfg.st === 'digital') return;
    var t = new Date(), m = t.getMinutes() * Math.PI / 30, h = (t.getHours() % 12 + t.getMinutes() / 60) * Math.PI / 6, s = live.sc;
    ctx.save(); ctx.globalAlpha = clkA; drawHands(ctx, live.left + 32 * s, live.top + HAND.y * s, s * Math.min(cfg.cs / 100, 1), m, h); ctx.restore();
  }
  /* 숫자는 글꼴 대신 우산과 같은 둥근 굵은 선(SVG)이라 어느 기기에서나 같은 모양이고, 좌우 대칭 판 위에 놓여 정확히 가운데에 온다 */
  var DIG = ['M4 0a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V4a4 4 0 0 1 4-4z', 'M1.8 2.700 5 0v14', 'M.2 3.700A3.900 3.900 0 0 1 8 4c0 2-1.300 3.400-2.900 4.900L0 14h8', 'M.4 2.300A3.800 3.400 0 1 1 3.900 6.700A3.900 3.650 0 1 1 .1 11.300', 'M6 14V0L0 9.700h8.600', 'M7.300 0H1.300L.8 6.300C1.700 5.600 2.800 5.200 4 5.200A4.200 4.400 0 1 1 .1 11.300', 'M6.400 0C3 2.200 0 5.600 0 9.800a4 4.200 0 1 0 8 0a4 4.200 0 0 0-7.900-.9', 'M0 0h8L3.200 14', 'M4 6.500a3.400 3.250 0 1 1 0-6.500a3.400 3.250 0 1 1 0 6.500a4 3.750 0 1 1 0 7.500a4 3.750 0 1 1 0-7.500z'];
  function digits(h, m) {
    function g(n, x) { return '<path transform="translate(' + x + ' 0)' + (n === 9 ? ' rotate(180 4 7)' : '') + '" d="' + DIG[n === 9 ? 6 : n] + '"/>'; }
    return '<svg viewBox="-32.500 -2 65 18" aria-hidden="true">' + g(h / 10 | 0, -30.500) + g(h % 10, -17) + '<path d="M0 4.200v.01M0 9.800v.01" stroke-width="3.600"/>' + g(m / 10 | 0, 9) + g(m % 10, 22.500) + '</svg>';
  }
  /* 자리: 기본은 우산 바로 아래를 따라다닌다. 끌어 옮기면 그 자리(화면 비율)에 머물고, 두 번 누르면 다시 우산을 따른다 */
  var cp = null, cw = 0, ch = 0, cx = 0, cy = 0; try { var c0 = JSON.parse(localStorage.getItem(LSC) || 'null'); if (c0 && c0.fx >= 0 && c0.fx <= 1 && c0.fy >= 0 && c0.fy <= 1) cp = { fx: +c0.fx, fy: +c0.fy }; } catch (e) { }
  var clkOn = function () { return cfg.st === 'both' || cfg.st === 'digital'; };
  function sizeClock() { ch = live.sc * 9.25 * cfg.cs / 100; cw = ch * 65 / 18; clk.style.width = cw.toFixed(2) + 'px'; clk.style.height = ch.toFixed(2) + 'px'; clk.style.display = clkOn() ? '' : 'none'; clkAt = ''; clkSc = live.sc; }   /* 우산과 같은 비율로 커지고 작아진다 */
  var clkSc = 0;
  var clkAt = '';
  function placeClock() {
    if (clkSc !== live.sc) sizeClock();
    if (clkOn()) {
      var hh = HALF_H * live.sc;
      if (cp) { cx = cp.fx * live.W; cy = cp.fy * live.H; } else { cx = live.px; cy = live.py + hh + ch * .85; if (cy + ch / 2 > live.H - 54) cy = live.py - hh - ch * .85; }
      cx = clamp(cx, Math.min(cw / 2 + 6, live.W / 2), Math.max(live.W - cw / 2 - 6, live.W / 2)); cy = clamp(cy, 12 + ch / 2, live.H - 50 - ch / 2);
      if (cx + cw / 2 > cubeL - 8 && cy - ch / 2 < cubeB + 8) cy = cubeB + 8 + ch / 2;   /* 큐브와 겹치지 않는다 */
      var s = 'translate(' + (cx - cw / 2).toFixed(2) + 'px,' + (cy - ch / 2).toFixed(2) + 'px)'; if (s !== clkAt) clk.style.transform = clkAt = s; clk.style.opacity = clkA;
    }
    var g = 40 * live.sc; grab.style.width = grab.style.height = g.toFixed(1) + 'px'; grab.style.transform = 'translate(' + (live.px - g / 2).toFixed(1) + 'px,' + (live.py - g / 2).toFixed(1) + 'px)';
  }
  function clockTick() { var t = new Date(), h = t.getHours(), m = t.getMinutes(), s = ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2); if (clk.getAttribute('data-now') !== s) { clk.setAttribute('data-now', s); clk.innerHTML = digits(h, m); if (live && !raf) paint(); } }

  function tick(now) {
    raf = 0; if (!isOpen() || frozen) return;
    var dt = lastT ? (now - lastT) / 1000 : 1 / 60; lastT = now; stat.n++; stat.max = Math.max(stat.max, dt); if (dt > .034) stat.long++;
    if (meter) { meter.t += dt; meter.n++; if (meter.t >= 1.5) { if (meter.n / meter.t < 42 && !slow) goSlow(); meter = null; } }
    dt = Math.min(dt, .1); while (dt > .0001) { var h = Math.min(dt, 1 / 45); live.step(h); dt -= h; }
    if (clkA < 1 && (live.t === null || live.t > .9)) clkA = Math.min(1, clkA + .035);
    paint(); raf = requestAnimationFrame(tick);
  }
  function goSlow() { slow = true; size(); live.den = dpr; live.half = true; live.sp = {}; live.fill(); }
  function start() { if (raf || !live || frozen) return; lastT = 0; if (reduced()) { paint(); return; } raf = requestAnimationFrame(tick); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  /* 움직임을 줄인 기기: 바뀔 때만 자리를 잡아 한 장 그린다 */
  function still() { if (live && !raf) { for (var i = 0; i < 30; i++) live.step(1 / 30); paint(); } }

  function open() {
    if (isOpen()) return; if (!known) { wantOpen = true; return; } try { if (w.__usanClosePops) w.__usanClosePops(); } catch (e) { }
    prevFocus = d.activeElement; ov.hidden = false; d.body.style.overflow = 'hidden'; frozen = false; panel(null); sync(); setBg(); clockTick();
    build(!reduced()); sizeClock(); placeClock(); meter = slow || reduced() ? null : { t: 0, n: 0 }; stat = { n: 0, max: 0, long: 0 }; openedAt = performance.now(); forget(); histPush(); gear.hide(); gear.show(); clearTimeout(tourTm); if (fresh()) tourTm = setTimeout(function () { if (isOpen() && !paneled() && !saving && !np) { gear.show(); panel('tour'); } }, reduced() ? 300 : 1700);
    clearInterval(iv); iv = setInterval(clockTick, 1000); try { ov.focus({ preventScroll: true }); } catch (e) { } start();
  }
  function replay() { if (!live) return; panel(null); if (reduced()) return; stop(); build(true); start(); }
  /* ── 방문 기록 ── 홈의 다른 창(index.html 의 usanHist)과 같은 usanOverlay 표시를 쓴다 → 새로 고침 뒤 남은 표시도 그쪽에서 함께 지운다 */
  var stacked = false, skipPop = 0;
  function inHist() { try { return !!history.state && history.state.usanOverlay === 'ambient'; } catch (e) { return false; } }
  function histPush() { try { history.pushState({ usanOverlay: 'ambient' }, ''); stacked = true; } catch (e) { stacked = false; } }
  function histDrop(byBack) { var s = stacked; stacked = false; if (s && !byBack && inHist()) { skipPop++; try { history.back(); } catch (e) { skipPop--; } } }
  on(w, 'popstate', function () {
    if (skipPop) { skipPop--; if (isOpen() && !inHist()) histPush(); return; }   /* ✕ 로 닫으며 스스로 되감은 칸. 그새 다시 열었으면 새로 쌓는다 */
    if (isOpen() && !inHist()) close(true);
  });
  /* 주소로 바로 들어온 경우: 지금 칸을 홈 주소로 바꾸고 그 위에 연다 */
  function direct() { if (location.hash !== '#ambient') return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } open(); }
  on(w, 'hashchange', direct);

  function close(byBack) { if (!isOpen()) return; histDrop(byBack === true); forget(); stop(); panel(null); gear.hide(); clearTimeout(tourTm); clearInterval(iv); ov.hidden = true; toastEl.hidden = true; d.body.style.overflow = ''; save(); live = null; try { if (prevFocus && prevFocus.offsetParent) prevFocus.focus({ preventScroll: true }); } catch (e) { } }
  function panel(which) {
    if (!tour.hidden && which !== 'tour') seen();
    ctl.hidden = which !== 'ctl'; menu.hidden = which !== 'menu'; tour.hidden = which !== 'tour';
    [['#ambientCtlBtn', ctl], ['#ambientLockBtn', menu], ['#ambHelp', tour]].forEach(function (a) { $(a[0]).setAttribute('aria-expanded', String(!a[1].hidden)); }); ov.classList.toggle('amb-paneled', !ctl.hidden || !tour.hidden);
    if (which === 'menu') { if (wideOut === null) wideOut = innerWidth > innerHeight; marks(); }
    if (which === 'tour') step(0); if (which === 'ctl') ctl.scrollTop = 0;
    refocus(); gear.arm();
  }
  function refocus() { var a = d.activeElement; if (isOpen() && (!a || !ov.contains(a) || a.closest('[hidden],[inert]'))) try { ov.focus({ preventScroll: true }); } catch (e) { } }   /* 닫힌 창의 단추에 있던 초점을 거둬 ESC·방향키가 이어지게 한다 */
  function paneled() { return !ctl.hidden || !menu.hidden || !tour.hidden; }

  /* ── 사용 안내 3스텝 ── 처음 한 번만 스스로 열리고, 이후에는 ? 로 연다 */
  var LST = 'usannote_ambient_tour_v1';
  function seen() { try { localStorage.setItem(LST, '1'); } catch (e) { } }
  function fresh() { try { return !localStorage.getItem(LST); } catch (e) { return false; } }
  var U = '<path d="M14 38c0-10 8-18 18-18s18 8 18 18c-3.600-2.700-7.200-2.700-9 0-2.700-2.700-6.300-2.700-9 0-2.700-2.700-6.300-2.700-9 0-1.800-2.700-5.400-2.700-9 0z"/><path d="M32 16v3.400M32 38.800V49a4.500 4.500 0 0 1-9 0"/>';
  function pic(n) {
    if (n === 0) return '<svg viewBox="0 0 150 64"><g transform="translate(43 0)" stroke-width="3">' + U + '</g><g stroke-width="2"><path d="M26 34H8M13 29l-5 5 5 5M124 34h18M137 29l5 5-5 5"/><path d="M75 1v7M75 58v5" stroke-dasharray="2 3"/></g></svg>';
    if (n === 1) return '<svg viewBox="0 0 150 64"><g stroke="none">' + RAIN.map(function (k, i) { return '<rect x="' + (12 + i % 3 * 22) + '" y="' + (11 + (i / 3 | 0) * 22) + '" width="18" height="18" rx="5" fill="' + (HEX[k] || HEX.navy) + '"/>'; }).join('') + '</g><g transform="translate(80 0)" stroke-width="3">' + U + '</g><g stroke="none">' + [0, 1, 3, 5].map(function (i, n) { return '<rect x="' + (93 + n * 12) + '" y="' + (n % 2 ? 3 : 8) + '" width="2.500" height="7" rx="1.250" fill="' + CSSC[i] + '"/>'; }).join('') + '</g></svg>';
    return '<svg viewBox="0 0 150 64"><g stroke-width="2.600"><circle cx="30" cy="32" r="17"/><path d="M30 21v11l7.500 4.500"/></g><path d="M58 32h14M67 27l5 5-5 5" stroke-width="2"/><rect x="86" y="3" width="32" height="58" rx="6" stroke-width="2.400"/><g transform="translate(82.500 11) scale(.61)" stroke-width="3.600">' + U + '</g></svg>';
  }
  function step(n) {
    at = n; $('.amb-pic').innerHTML = pic(n); $('#ambTourT').textContent = T('t' + (n + 1)); $('#ambTourB').textContent = T('b' + (n + 1)); $('#ambSkip').textContent = T('skip'); $('#ambSkip').style.visibility = n === 2 ? 'hidden' : ''; $('#ambNext').textContent = T(n === 2 ? 'go' : 'next');
    each('.amb-dots i', function (e, i) { e.className = i === n ? 'on' : ''; });
  }

  function sync(lang) {
    lang = lang || root.getAttribute('data-lang') || 'ko'; li = Math.max(0, L5.indexOf(lang)); ov.classList.toggle('amb-long', li === 1 || li === 2); each('[data-t]', function (e) { e.textContent = T(e.getAttribute('data-t')); });
    function lab(e, k) { if (e) { e.setAttribute('aria-label', T(k)); e.title = T(k); } }
    lab(d.getElementById('hdrAmb'), 'title'); lab(d.getElementById('ambientBtn'), 'title'); var t = d.getElementById('ambientBtnTxt'); if (t) t.textContent = T('btn');
    ov.setAttribute('aria-label', T('title')); lab($('#ambientCtlBtn'), 'ctl'); lab($('#ambReplay'), 'replay'); lab($('#ambientLockBtn'), 'save'); lab($('#ambientClose'), 'close'); lab($('#ambHelp'), 'help'); gear.label(T('gear')); tour.setAttribute('aria-label', T('help')); if (!tour.hidden) step(at); gear.panel.setAttribute('aria-label', T('title')); ctl.setAttribute('aria-label', T('ctl')); menu.setAttribute('aria-label', T('save')); grab.setAttribute('aria-label', T('grab')); clk.title = T('cDrag');
    $('#ambBg').setAttribute('aria-label', T('bg')); $('#ambRain').setAttribute('aria-label', T('rain')); $('#ambSt').setAttribute('aria-label', T('clk')); marks();
  }
  function marks() {
    function set(id, v) { each(id + ' .amb-chip', function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === v)); }); }
    set('#ambBg', cfg.bg); set('#ambRain', cfg.rc); set('#ambSt', cfg.st);
    [['U', 'u'], ['D', 'd'], ['K', 'k'], ['V', 'v'], ['Cs', 'cs']].forEach(function (a) { var e = $('#amb' + a[0]), v = Math.round(cfg[a[1]]); if (+e.value !== v) e.value = v; $('#amb' + a[0] + 'V').textContent = a[1] === 'u' ? (v / 100).toFixed(2) + '×' : v + (a[1] === 'cs' ? '%' : ''); });
    var on = cfg.st !== 'none', b = $('#ambientClockBtn'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', T(on ? 'cOn' : 'cOff')); b.title = T(on ? 'cOn' : 'cOff');
    $('#ambTall').setAttribute('aria-pressed', String(!wideOut)); $('#ambWide').setAttribute('aria-pressed', String(!!wideOut));
  }
  function changed(k) { save(); marks(); if (!live) return; if (k === 'k') live.sp = {}; if (k === 'd') live.fill(); if (k === 'u' || k === 'x') live.target(); if (k === 'bg') setBg(); if (k === 'st' || k === 'cs') sizeClock(); still(); }

  function on(e, t, f, o) { e.addEventListener(t, f, o); }
  each('.amb-chips', function (g) { var key = { ambBg: 'bg', ambRain: 'rc', ambSt: 'st' }[g.id]; on(g, 'click', function (e) { var b = e.target.closest('.amb-chip'); if (!b) return; cfg[key] = b.getAttribute('data-k'); if (key === 'st' && cfg.st !== 'none') stLast = cfg.st; changed(key); }); });
  [['U', 'u'], ['D', 'd'], ['K', 'k'], ['V', 'v'], ['Cs', 'cs']].forEach(function (a) { on($('#amb' + a[0]), 'input', function () { cfg[a[1]] = +this.value; changed(a[1]); }); });
  on($('#ambientCtlBtn'), 'click', function () { panel(ctl.hidden ? 'ctl' : null); }); on($('#ambientLockBtn'), 'click', function () { panel(menu.hidden ? 'menu' : null); });
  on($('#ambientClockBtn'), 'click', function () { cfg.st = cfg.st === 'none' ? stLast : 'none'; changed('st'); });
  on($('#ambReplay'), 'click', replay); on($('#ambHelp'), 'click', function () { panel(tour.hidden ? 'tour' : null); }); on($('#ambSkip'), 'click', function () { panel(null); }); on($('#ambNext'), 'click', function () { if (at < 2) step(at + 1); else panel(null); });
  on($('#ambientClose'), 'click', close);
  on($('#ambTall'), 'click', function () { wideOut = false; marks(); }); on($('#ambWide'), 'click', function () { wideOut = true; marks(); });
  on($('#ambientDlPng'), 'click', function () { panel(null); savePng(); }); on($('#ambientDlVid'), 'click', function () { panel(null); saveMp4(); });
  on($('#ambCtlReset'), 'click', function () { for (var k in DEF) cfg[k] = DEF[k]; stLast = 'both'; cp = null; try { localStorage.removeItem(LSC); } catch (e) { } if (live) { live.sp = {}; live.fill(); live.target(); live.pt = 0; } setBg(); changed('st'); });

  /* ───── 손짓 ───── 끌기 · 꾹 누르기 · 두 손가락 · 휠 · 방향키 */
  var SNAP = 12, pts = {}, np = 0, drag = null, pinch = null, press = 0, acted = false, grabbed = false, openedAt = 0, tourTm = 0, gTm = 0, snapX = false, snapY = false;
  function guide(x, y) { clearTimeout(gTm); gx.className = 'amb-gx' + (x ? ' on' : '') + (snapX ? ' snap' : ''); gy.className = 'amb-gy' + (y ? ' on' : '') + (snapY ? ' snap' : ''); }
  function hideGuide(ms) { clearTimeout(gTm); gTm = setTimeout(function () { gx.className = 'amb-gx'; gy.className = 'amb-gy'; }, ms); }
  function onUmb(x, y) { var s = live.sc, p = Math.max(12, 26 - 18 * s); return Math.abs(x - live.px) < HALF_W * s + p && Math.abs(y - live.py) < HALF_H * s + p; }
  function put(x, y, noSnap) {
    var p = live.limit(x, y, cfg.u), sx = !noSnap && Math.abs(p[0] - live.W / 2) <= SNAP, sy = !noSnap && Math.abs(p[1] - live.H / 2) <= SNAP;
    if (sx) p[0] = live.W / 2; if (sy) p[1] = live.H / 2;
    if (sx && !snapX || sy && !snapY) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { } }
    snapX = sx; snapY = sy; cfg.x = p[0] / live.W; cfg.y = p[1] / live.H; live.target(); guide(sx || held, sy || held); if (!raf) still();
  }
  var held = false, down0 = [0, 0];
  function pos(e) { var r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function two() { var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]]; return { d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; }
  on(surf, 'pointerdown', function (e) {
    if (!live || e.pointerType === 'mouse' && e.button) return; var p = pos(e); if (np && e.isPrimary) letGo();   /* 첫 손가락이 새로 닿았는데 남아 있는 손가락은 떼는 신호를 놓친 것이다 */
    if (!np) { acted = false; down0 = p; } pts[e.pointerId] = p; np = Object.keys(pts).length; try { surf.setPointerCapture(e.pointerId); } catch (x) { }
    if (np === 1 && onUmb(p[0], p[1])) {
      drag = { id: e.pointerId, ox: live.tx - p[0], oy: live.ty - p[1], x: p[0], y: p[1], mv: false }; acted = grabbed = true; ov.classList.add('amb-dragging');
      snapX = Math.abs(live.tx - live.W / 2) < .6; snapY = Math.abs(live.ty - live.H / 2) < .6; clearTimeout(press); press = setTimeout(function () { if (drag) { held = true; guide(true, true); try { if (navigator.vibrate) navigator.vibrate(6); } catch (x) { } } }, 380);
    } else if (np === 2) { clearTimeout(press); var t = two(); pinch = { d: t.d, u: cfg.u, x: t.x, y: t.y, px: live.tx, py: live.ty, mv: !!drag }; drag = null; acted = grabbed = true; }
  });
  on(surf, 'pointermove', function (e) {
    if (!live) return; var p = pos(e);
    if (!pts[e.pointerId]) { surf.style.cursor = onUmb(p[0], p[1]) ? 'grab' : ''; return; }
    pts[e.pointerId] = p; if (!drag && !pinch && Math.hypot(p[0] - down0[0], p[1] - down0[1]) > 10) acted = true;   /* 빈 배경을 문지른 것은 '한 번 누름'이 아니다 */
    if (pinch && np >= 2) { var t = two(); cfg.u = Math.round(clamp(pinch.u * t.d / pinch.d, 40, 200)); put(pinch.px + t.x - pinch.x, pinch.py + t.y - pinch.y); marks(); aside(); return; }
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.mv && Math.hypot(p[0] - drag.x, p[1] - drag.y) < 4) return; if (!drag.mv) { drag.mv = true; aside(); if (!held) clearTimeout(press); }
    put(p[0] + drag.ox, p[1] + drag.oy);
  });
  /* 끌기 시작하면 ⚙·큐브·설정·저장 창이 모두 물러난다(읽는 중인 사용 안내만 남는다) */
  function aside() { ov.classList.add('amb-dragging'); gear.hide(); }
  function soften(v) { ov.classList.toggle('amb-soft', v); }
  /* 손을 떼면 ⚙ 만 옅게 돌아온다. 창은 닫힌 채이고, 다시 손대지 않으면 ambientHideMs 뒤 사라진다 */
  function comeBack() { if (!live || saving) return; if (gear.state() === 'hidden') { soften(true); gear.show(); } else gear.arm(); }
  function forget() { pts = {}; np = 0; drag = pinch = cd = null; held = grabbed = false; clearTimeout(press); ov.classList.remove('amb-dragging'); }
  function done() { var g = grabbed; forget(); hideGuide(450); save(); if (g) comeBack(); else gear.arm(); }
  /* 떼는 신호(pointerup·pointercancel)를 기기가 삼켜도 '끄는 중'으로 잠기지 않게 한다 */
  function letGo() { if (cd) cup(); if (np) done(); }
  function up(e) {
    if (!pts[e.pointerId]) return; delete pts[e.pointerId]; np = Object.keys(pts).length; clearTimeout(press);
    if (pinch && np < 2) { pinch = null; if (np === 1 && live) { var k = Object.keys(pts)[0], p = pts[k]; drag = { id: +k, ox: live.tx - p[0], oy: live.ty - p[1], x: p[0], y: p[1], mv: true }; } }
    if (!np) done();
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { on(surf, t, up); if (t !== 'lostpointercapture') on(w, t, up, true); });
  ['touchend', 'touchcancel'].forEach(function (t) { on(w, t, function (e) { if (!e.touches.length) letGo(); }, { capture: true, passive: true }); }); on(w, 'blur', letGo);
  on(surf, 'contextmenu', function (e) { e.preventDefault(); });
  on(surf, 'click', function () { if (acted) { acted = false; return; } if (saving || performance.now() - openedAt < 400) return; var wasTour = !tour.hidden; if (wasTour) panel(null); if (gear.state() === 'open') gear.fold(); else if (idle) gear.show(); else if (ov.classList.contains('amb-soft')) { soften(false); gear.arm(); } else if (!wasTour) gear.hide(); });
  on(surf, 'wheel', function (e) { e.preventDefault(); if (!live) return; cfg.u = Math.round(clamp(cfg.u * Math.exp(-clamp(e.deltaY, -120, 120) * .0016), 40, 200)); changed('u'); }, { passive: false });
  on(d, 'keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.stopPropagation(); if (gear.state() === 'open') { if (!tour.hidden) panel(null); gear.fold(); } else if (paneled()) panel(null); else close(); return; }
    if (e.key === 'Tab') { if (idle) gear.show(); else gear.arm(); var f = Array.prototype.filter.call(ov.querySelectorAll('button,input'), function (b) { return b.offsetParent && !b.closest('[hidden],[inert]'); }), a = f[0], z = f[f.length - 1]; if (e.shiftKey && (d.activeElement === a || d.activeElement === ov)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus(); } return; }
    if (!live || d.activeElement !== grab && d.activeElement !== ov && d.activeElement !== d.body) return; var s = e.shiftKey ? 48 : 16, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (m) { e.preventDefault(); snapX = snapY = false; put(live.tx + m[0], live.ty + m[1], true); snapX = Math.abs(live.tx - live.W / 2) < 1; snapY = Math.abs(live.ty - live.H / 2) < 1; guide(snapX, snapY); hideGuide(700); save(); }
    else if (e.key === '+' || e.key === '=' || e.key === '-') { cfg.u = clamp(cfg.u + (e.key === '-' ? -5 : 5), 40, 200); changed('u'); }
  });
  /* 숫자 시계 끌기: 우산과 같은 자석 정렬(화면 정중앙 X/Y ±12px) + 우산 가운데 축에도 붙는다 */
  var cd = null, tap = 0;
  on(clk, 'pointerdown', function (e) { if (!live || e.pointerType === 'mouse' && e.button) return; cd = { id: e.pointerId, x: cx - e.clientX, y: cy - e.clientY, sx: e.clientX, sy: e.clientY, mv: false, hold: false }; snapX = Math.abs(cx - live.W / 2) < .6; snapY = Math.abs(cy - live.H / 2) < .6; try { clk.setPointerCapture(e.pointerId); } catch (x) { } clearTimeout(press); press = setTimeout(function () { if (cd) { cd.hold = true; guide(true, true); } }, 380); });
  on(clk, 'pointermove', function (e) {
    if (!cd || !live || e.pointerId !== cd.id) return; if (!cd.mv && Math.hypot(e.clientX - cd.sx, e.clientY - cd.sy) < 4) return; if (!cd.mv) { cd.mv = true; aside(); if (!cd.hold) clearTimeout(press); }
    var x = e.clientX + cd.x, y = e.clientY + cd.y, a = Math.abs(x - live.W / 2) <= SNAP, b = Math.abs(y - live.H / 2) <= SNAP; if (a) x = live.W / 2; else if (Math.abs(x - live.px) <= 8) x = live.px; if (b) y = live.H / 2;
    if (a && !snapX || b && !snapY) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (q) { } } snapX = a; snapY = b; guide(a || cd.hold, b || cd.hold); cp = { fx: clamp(x / live.W, 0, 1), fy: clamp(y / live.H, 0, 1) }; placeClock();
  });
  function cup(e) { if (!cd || e && e.pointerId !== cd.id) return; clearTimeout(press); hideGuide(450); var now = Date.now(); if (!cd.mv) { if (now - tap < 340) { cp = null; if (live) placeClock(); } tap = now; } else cp = { fx: cx / live.W, fy: cy / live.H }; cd = null; if (!np) ov.classList.remove('amb-dragging'); comeBack(); try { if (!cp) localStorage.removeItem(LSC); else localStorage.setItem(LSC, JSON.stringify(cp)); } catch (x) { } }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { on(clk, t, cup); });

  on(w, 'resize', function () { if (!live) return; var z = size(), kx = z[0] / live.W, ky = z[1] / live.H; live.W = z[0]; live.H = z[1]; live.den = dpr; live.sp = {}; live.base = baseSize(z[0], z[1]); live.drops.forEach(function (p) { p.x *= kx; p.y *= ky; p.gy *= ky; }); live.frags = []; live.rips = []; live.drips = []; live.fill(); live.target(true); live.pose(); gear.measure(); measureCube(); sizeClock(); if (reduced()) still(); else paint(); });
  on(d, 'visibilitychange', function () { if (!isOpen()) return; if (d.hidden) { letGo(); stop(); } else start(); });
  ['hdrAmb', 'ambientBtn'].forEach(function (id) { var b = d.getElementById(id); if (b) on(b, 'click', open); });

  direct();
  w.UsanAmbient = { open: open, close: close, sync: sync };
  sync();
  fetch(new URL('../hud-config.json', BASE).href, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (c) { if (c.ambientHideMs >= 1000) gear.hideMs(c.ambientHideMs); }).catch(function () { });   /* 숨김 시간은 공용 설정 한 곳에서 */
  function ready(map) { if (known) return; learn(map); known = true; swatches(); if (wantOpen) { wantOpen = false; open(); } }
  try { fetch(new URL('../theme-map.json?v=5', BASE).href).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(ready).catch(function () { ready(null); }); setTimeout(function () { ready(null); }, 4000); } catch (e) { ready(null); }

  /* 검사용: 우산 안쪽과 그 아래(마른 구역)에 비가 그려진 픽셀 수를 센다 */
  w.__amb = {
    hex: function () { return copy(HEX); }, open: open, close: close, replay: replay, isOpen: isOpen, cfg: function () { return copy(cfg); }, set: function (o) { for (var k in o) cfg[k] = o[k]; if (live) { live.sp = {}; live.fill(); live.target(); } setBg(); changed('st'); },
    freeze: function (t) { frozen = true; stop(); if (t != null) { build(true); while (live.t !== null && live.t < t - 1e-6) live.step(1 / 60); } clkA = t != null ? seg(t, 1, 1.4) : 1; paint(); }, run: function (n) { while (n--) live.step(1 / 60); paint(); }, resume: function () { frozen = false; start(); },
    saving: function () { return saving; }, ui: function () { return { idle: idle, gear: gear.state(), ms: gear.ms(), tour: !tour.hidden, step: at, seen: !fresh() }; }, clock: function () { return { x: cx, y: cy, w: cw, h: ch, free: !!cp }; }, geo: function () { return live && { W: live.W, H: live.H, x: live.px, y: live.py, s: live.sc, cL: live.cL, cR: live.cR, t: live.t, sh: live.sh, dpr: dpr, slow: slow, drops: live.drops.length, beads: live.beads.length, frags: live.frags.length, ca: live.ca, cb: live.cb, cf: live.cf }; },
    colors: function () { var o = {}; live.drops.forEach(function (p) { if (!(p.wait > 0)) o[HEX[RAIN[p.ci]]] = (o[HEX[RAIN[p.ci]]] || 0) + 1; }); return o; },
    stats: function (r) { var s = copy(stat); if (r) stat = { n: 0, max: 0, long: 0 }; return s; }, last: function () { return lastSave; }, savePng: savePng, saveMp4: saveMp4, wide: function (v) { wideOut = v; }, noSlow: function () { meter = null; },
    handFit: function () {   /* 1° 씩 돌려 바늘과 흰 우산 선이 겹치는 픽셀을 센다 */
      var q = 20, c = canvas(64 * q, 64 * q), x = c.getContext('2d', { willReadFrequently: true }), U, a, i, d, w0 = 0; x.scale(q, q); x.lineJoin = x.lineCap = 'round'; x.lineWidth = SW * 2; x.stroke(P_TOP); x.lineWidth = 3; x.stroke(P_HAND); U = x.getImageData(0, 0, 64 * q, 64 * q).data;
      for (d = 0; d < 360; d++) { x.clearRect(0, 0, 64, 64); drawHands(x, 32, HAND.y, 1, d * Math.PI / 180, d * Math.PI / 180); a = x.getImageData(0, 0, 64 * q, 64 * q).data; for (i = 3; i < a.length; i += 4) if (a[i] > 20 && U[i] > 20) w0++; } return w0;
    },
    audit: function () {
      var c = canvas(Math.round(live.W), Math.round(live.H)), x = c.getContext('2d', { willReadFrequently: true }), a, i, j, n = 0, all = 0, l = Math.ceil(live.cL + 1), r = Math.floor(live.cR - 1), y0; live.rain(x); a = x.getImageData(0, 0, c.width, c.height).data;
      for (i = 0; i < c.width; i++) { y0 = i >= l && i < r ? Math.ceil(Math.max(live.roof(i), live.roof(i + 1)) + .5) : 1e9; for (j = 0; j < c.height; j++) if (a[(j * c.width + i) * 4 + 3] > 6) { all++; if (j >= y0) n++; } } return { dry: n, rain: all };
    }
  };
})(window, document);
