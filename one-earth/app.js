/* One Earth 박물관 · 자료, 카테고리 ↔ 나라 탐색, 카드, 이름표, 5개국어
   항목의 글과 좌표는 data/ 에서만 읽는다(뜻은 SCHEMA.md, 만드는 것은 tools/build_items.py). 이 파일에는 화면 문구만 적는다
   탐색은 두 길이다
     카테고리 → 나라   위의 칩을 고르면 그 카테고리의 핀과 모형만 남고, 나라마다 몇 점인지 나라 목록에 나온다. 나라를 누르면 그 나라의 그 카테고리 항목을 본다
     나라 → 카테고리   지구본에서 나라를 누르면 그 나라의 모든 항목이 카테고리별로 나온다. 창 안의 칩으로 좁혀 본다
   주소: ?lang= · ?cat=battle · ?country=IT · ?item=colosseum · ?gfx=ultra|std|eco · ?clean=1(촬영 화면) · ?perf=1(그리는 횟수) · ?lod=0|1(모형 단계 고정)
         ?year=1931(그 해까지 세워진 것만) · ?year=play(연도 타임랩스를 바로 시작) */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement, $ = function (i) { return d.getElementById(i); }, QS = new URLSearchParams(location.search), CLEAN = QS.get('clean') === '1', PERF = QS.get('perf') === '1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function norm(x) { x = String(x || '').replace(/_/g, '-').toLowerCase(); if (/^zh/.test(x)) return /tw|hk|mo|hant/.test(x) ? 'zh-TW' : 'zh-CN'; x = x.slice(0, 2); return LANGS.indexOf(x) >= 0 ? x : ''; }
  var lang = norm(QS.get('lang')) || norm(store('usan_lang')) || norm(navigator.language) || 'en', li = LANGS.indexOf(lang); root.lang = lang; if (CLEAN) root.classList.add('clean');

  /* ───── 화면 글 ───── */
  var TX = {
    title: ['One Earth 박물관', 'One Earth Museum', 'One Earth ミュージアム', 'One Earth 博物館', 'One Earth 博物馆'],
    /* 거른 수와 전체 수를 한 줄에 나란히 적어 헷갈리지 않게 한다 */
    part: ['{c} {n}점 · 전체 {k}점', '{c}: {n} of {k} entries', '{c} {n}件・全{k}件', '{c} {n} 件 · 共 {k} 件', '{c} {n} 件 · 共 {k} 件'],
    sub: ['{n}점 · 나라와 바다 {k}곳', '{n} entries in {k} places', '{n}件・{k}の国と海', '{n} 件 · {k} 個國家與海域', '{n} 件 · {k} 个国家与海域'],
    lands: ['나라별로 보기', 'By country', '国から見る', '依國家瀏覽', '按国家浏览'], cats: ['카테고리', 'Categories', 'カテゴリー', '類別', '类别'],
    home: ['우산노트 홈으로', 'Back to Usan Note', 'Usan Note のホームへ', '回到 Usan Note 首頁', '返回 Usan Note 首页'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'], prev: ['이전 항목', 'Previous', '前の項目', '上一項', '上一项'], next: ['다음 항목', 'Next', '次の項目', '下一項', '下一项'], menu: ['메뉴 열기', 'Open the menu', 'メニューを開く', '開啟選單', '打开菜单'],
    count: ['{n}점', '{n} entries', '{n}件', '{n} 件', '{n} 件'], one: ['1점', '1 entry', '1件', '1 件', '1 件'], none: ['아직 이 나라의 항목이 없습니다.', 'There are no entries for this country yet.', 'この国の項目はまだありません。', '目前還沒有這個國家的項目。', '目前还没有这个国家的项目。'], near: ['이 근처', 'Around here', 'この付近', '這附近', '这附近'],
    work: ['작품 열기', 'Open the work', '作品を開く', '開啟作品', '打开作品'], src: ['자료 보기', 'View source', '資料を見る', '查看資料', '查看资料'], all: ['{c} 전체', 'All of {c}', '{c}のすべて', '{c}全部', '{c}全部'],
    model: ['3D 모형', '3D model', '3Dモデル', '3D 模型', '3D 模型'],
    exact: ['확인된 자리', 'confirmed site', '確認された場所', '已確認的位置', '已确认的位置'], approx: ['도시나 해역의 대표 자리', 'representative point for the area', '都市や海域の代表地点', '城市或海域的代表位置', '城市或海域的代表位置'], inferred: ['전승이나 연구로 추정한 자리', 'estimated from tradition or research', '伝承や研究による推定地', '依傳說或研究推定的位置', '依传说或研究推定的位置'],
    story: ['작품 속 이야기를 따라 놓은 자리', 'placed by following the story', '作品の記述に沿って置いた場所', '依作品敘述標示的位置', '依作品叙述标示的位置'],
    /* 배지 셋. 핀의 모양(● ○ ◇)과 짝이다 */
    tReal: ['실재', 'Real', '実在', '真實', '真实'], tGuess: ['추정', 'Estimated', '推定', '推定', '推定'], tStory: ['문학적 가상', 'Fictional', '文学上の架空', '文學虛構', '文学虚构'],
    lReal: ['지금 있거나 기록으로 확인되는 곳', 'Exists today or is confirmed by records', '現存する、または記録で確認できる場所', '現存或有紀錄可查的地點', '现存或有记录可查的地点'], lGuess: ['전승이나 연구로 자리를 짐작한 곳', 'Position estimated from tradition or research', '伝承や研究から位置を推定した場所', '依傳說或研究推定位置的地點', '依传说或研究推定位置的地点'], lStory: ['작품 속 이야기에 나오는 곳', 'A place that belongs to the story', '作品の物語に出てくる場所', '作品故事中的地點', '作品故事中的地点'],
    /* 실제 위치를 가리키는 표시와 크게 키운 모형을 나누어 적는다 */
    atReal: ['실제 위치', 'Actual location', '実際の場所', '實際位置', '实际位置'], atGuess: ['추정 위치', 'Estimated location', '推定の場所', '推定位置', '推定位置'], atStory: ['작품 속 위치', 'Location in the story', '作中の場所', '作品中的位置', '作品中的位置'], big: ['전시용 확대 모형', 'Enlarged display model', '展示用の拡大模型', '展示用放大模型', '展示用放大模型'],
    bigD: ['지구본 위의 모형은 알아보기 쉽게 키운 전시용입니다. 가운데의 흰 표시가 위치입니다.', 'The model is enlarged for display. The white marker at its center shows the location.', '地球儀の模型は展示用に拡大したものです。中央の白い印が場所を示します。', '地球儀上的模型為展示而放大，中央的白色標記才是所在位置。', '地球仪上的模型为展示而放大，中央的白色标记才是所在位置。'],
    /* 연도 타임랩스와 벌려 세운 모형 */
    lapse: ['연도 타임랩스', 'Time-lapse by year', '年代タイムラプス', '年代縮時', '年代延时'], lapseH: ['화면을 누르면 멈춥니다', 'Tap the screen to stop', '画面をタップすると止まります', '點一下畫面即可停止', '点一下画面即可停止'],
    apart: ['가까워서 겹치는 모형은 옆으로 벌려 세우고, 점선으로 실제 위치를 잇습니다.', 'Models too close to fit are set side by side; a dotted line leads to the actual location.', '近すぎて重なる模型は横にずらして置き、点線で実際の場所を示します。', '距離太近而重疊的模型會並排擺放，並以虛線連到實際位置。', '距离太近而重叠的模型会并排摆放，并以虚线连到实际位置。'],
    going: ['이동 중', 'On the way', '移動中', '前往中', '前往中'],
    skin: ['지구본 색', 'Globe color', '地球儀の色', '地球儀顏色', '地球仪颜色'], dark: ['우주 다크', 'Space dark', '宇宙ダーク', '宇宙深色', '宇宙深色'], atlas: ['세계사', 'History map', '世界史', '世界史', '世界史'], color: ['컬러', 'Color', 'カラー', '彩色', '彩色'],
    hintM: ['끌어서 돌리고, 두 손가락으로 확대합니다. 나라나 모형을 눌러 보세요', 'Drag to turn, pinch to zoom. Tap a country or a model', 'ドラッグで回し、ピンチで拡大。国や模型をタップしてください', '拖曳旋轉，雙指縮放。點選國家或模型', '拖动旋转，双指缩放。点选国家或模型'], hintPC: ['끌어서 돌리고, 휠로 확대합니다. 나라나 모형을 눌러 보세요', 'Drag to turn, scroll to zoom. Click a country or a model', 'ドラッグで回し、ホイールで拡大。国や模型をクリックしてください', '拖曳旋轉，滾輪縮放。點選國家或模型', '拖动旋转，滚轮缩放。点选国家或模型'],
    scene: ['3D 지구본. 방향키로 돌리고 + 와 - 로 확대합니다. 모든 항목은 나라 목록에서도 열 수 있습니다', '3D globe. Use the arrow keys to turn and + or - to zoom. Every entry can also be opened from the country list', '3D地球儀。矢印キーで回し、+ と - で拡大します。すべての項目は国の一覧からも開けます', '3D 地球儀。用方向鍵旋轉，按 + 或 - 縮放。所有項目也可從國家清單開啟', '3D 地球仪。用方向键旋转，按 + 或 - 缩放。所有项目也可从国家列表打开'],
    gfx: ['그래픽', 'Graphics', '画質', '畫質', '画质'], auto: ['자동', 'Auto', '自動', '自動', '自动'], ultra: ['울트라', 'Ultra', 'ウルトラ', '極致', '极致'], std: ['표준', 'Standard', '標準', '標準', '标准'], eco: ['절약', 'Saver', '省電力', '省電', '省电'], lang: ['언어', 'Language', '言語', '語言', '语言'], pins: ['핀의 뜻', 'What the pins mean', 'ピンの意味', '圖釘的意義', '图钉的含义'], whole: ['지구 전체 보기', 'See the whole globe', '地球全体を見る', '檢視整個地球', '查看整个地球'], full: ['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'],
    border: ['국경은 지금의 나라 기준이며 Natural Earth 자료입니다.', 'Borders show present-day countries (Natural Earth).', '国境は現在の国を示します(Natural Earth)。', '國界以現今國家為準（Natural Earth）。', '国界以现今国家为准（Natural Earth）。'],
    nogl: ['이 기기에서는 3D 지구본을 그릴 수 없어 나라 목록을 보여 드립니다.', 'This device cannot draw the 3D globe, so here is the list of countries.', 'この端末では3D地球儀を表示できないため、国の一覧を表示します。', '此裝置無法顯示 3D 地球儀，以下為國家清單。', '此设备无法显示 3D 地球仪，以下为国家列表。'], fail: ['자료를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', 'The data could not be loaded. Please refresh in a moment.', 'データを読み込めませんでした。少し待って再読み込みしてください。', '無法載入資料，請稍後重新整理。', '无法加载资料，请稍后刷新。']
  };
  function t(k, o) { var s = TX[k][li]; if (o) for (var n in o) s = s.replace('{' + n + '}', o[n]); return s; }
  function cnt(n) { return n === 1 ? t('one') : t('count', { n: n }); }
  /* 카테고리 여섯. 색은 작품 분류(theme-map.json)의 여섯 색을 어두운 바탕에서 읽히게 밝힌 것 */
  var CATS = [['heritage', '#E3B24A', ['유적/건축', 'Sites', '遺跡・建築', '遺跡・建築', '遗迹·建筑']], ['art', '#B79BDD', ['그림/미술', 'Art', '絵画・美術', '繪畫・美術', '绘画·美术']], ['literature', '#7FB0E6', ['문학', 'Literature', '文学', '文學', '文学']], ['battle', '#E4796C', ['전투', 'Battles', '戦い', '戰役', '战役']], ['science', '#55BFC4', ['과학', 'Science', '科学', '科學', '科学']], ['exploration', '#79C08B', ['탐험', 'Exploration', '探検', '探險', '探险']]].map(function (c) { return { id: c[0], color: c[1], n: c[2] }; }), ALL = { id: '', color: '#f0e6cf', n: ['전체', 'All', 'すべて', '全部', '全部'] }, CAT = {}; CATS.forEach(function (c) { CAT[c.id] = c; });
  var SPECIAL = { XZ: ['바다', 'At sea', '海', '海域', '海域'], XJ: ['예루살렘', 'Jerusalem', 'エルサレム', '耶路撒冷', '耶路撒冷'] }, ORDER = ['colosseum', 'giza', 'geunjeong', 'moby-dick', 'angkor', 'machu', 'taihe', 'notredame', 'nautilus', 'petra', 'parthenon', 'greatwall'],
    /* 근현대 랜드마크 12점(data/modern.json). 타임랩스는 이 차례가 아니라 연도 차례로 돈다 */
    MODERN = ['empire', 'burj', 'goldengate', 'tokyotower', 'redeemer', 'marina', 'lotte', 'ksc39a', 'taipei101', 'panama', 'suez', 'cntower'],
    /* 아무리 다가가도 포개지는 이웃: 엠파이어 스테이트 ↔ 자유의 여신상 8km, 롯데월드타워 ↔ 경복궁 13km. 뒤에 지은 쪽이 비켜 선다 */
    BESIDE = { empire: 'her-statue-of-liberty', lotte: 'geunjeong' }; ORDER = ORDER.concat(MODERN);
  function thumb(m) { return MODERN.indexOf(m) < 0 ? '../museum-lobby/img/ex-' + m + '.webp' : 'img/ex-' + m + '.webp?v=1'; }

  var items = [], by = {}, LAND = {}, text = {}, V = '?v=5';
  function get(f) { return fetch('data/' + f + V).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); }
  function need(i) { return text[i] ? Promise.resolve() : get('text-' + LANGS[i] + '.json').then(function (x) { text[i] = x; }); }
  function T4(x) { return text[li][x.id]; } function land(c) { return (SPECIAL[c] || LAND[c].n)[li]; }
  function short(x) { var s = T4(x)[0].split(' — '); return x.m === 'nautilus' ? { ko: '노틸러스호', en: 'Nautilus', ja: 'ノーチラス号', 'zh-TW': '鸚鵡螺號', 'zh-CN': '鹦鹉螺号' }[lang] : x.m ? s[0] : x.category === 'literature' ? s[1] || s[0] : s[0]; }
  function tier3(x) { return x.fiction ? 'Story' : x.certainty === 'inferred' ? 'Guess' : 'Real'; }   /* 실재 · 추정 · 문학적 가상 */
  function inLand(x, c) { return x.country === c || (x.also || []).indexOf(c) >= 0; }

  Promise.all([get('items.json'), get('countries.json'), get('world.json'), need(li)]).then(function (a) { items = a[0].items; items.forEach(function (x, i) { x.i = i; by[x.id] = x; }); LAND = a[1]; start(a[2]); }).catch(function (e) { $('fail').hidden = false; $('fail').firstElementChild.textContent = t('fail'); root.classList.add('ready'); console.warn('one-earth: ' + (e.stack || e)); });

  function start(world) {
    var coarse = matchMedia('(pointer:coarse)').matches, mobile = coarse || Math.min(innerWidth, innerHeight) < 500, GF = { ultra: 3, std: 2, eco: 1 }, gfx = GF[QS.get('gfx')] ? QS.get('gfx') : 'auto', tier = GF[gfx] || (mobile ? 2 : 3), canvas = $('gl'), G = null, M = null, hud = null, pan = null;
    var S = { cat: CAT[QS.get('cat')] ? QS.get('cat') : '', land: null, sub: '', near: null, item: null, go: null, pick: null, list: [], year: null };   /* year: 이 해까지 세워진 것만 보인다(null = 모두), land: 연 나라, sub: 창 안의 칩, near: 한곳에 모인 항목, item: 연 카드, go: 날아가는 중인 항목(닿아야 카드를 펼친다), pick: 나라 목록을 사람이 직접 펴거나 접었는지, list: 이전 · 다음이 도는 차례 */
    try { G = w.OE_GLOBE({ canvas: canvas, world: world, mobile: mobile, calm: calm, free: free }); } catch (e) { console.warn('one-earth webgl: ' + e.message); }
    /* 지구본 색 셋. 앞서 쓰던 저장값 '1' 은 컬러, '0' 은 우주 다크, 'mono'(흑백)는 그 자리에 들어온 세계사로 읽는다. 컬러는 땅이 밝아 이름표의 바탕을 더 짙게 한다 */
    var SKIN = 'usannote_oe_color_v1', SKINS = ['dark', 'atlas', 'color'], skin = store(SKIN); skin = skin === '1' ? 'color' : skin === 'mono' ? 'atlas' : SKINS.indexOf(skin) < 0 ? 'dark' : skin; function paint(now) { if (G) G.skin(skin, now); root.classList.toggle('oe-col', skin === 'color'); } paint(true);
    chips(); wire(); words();
    if (!G) { root.classList.add('nogl'); $('fail').hidden = false; $('fail').firstElementChild.textContent = t('nogl'); gear(); sign(); root.classList.add('ready'); deep(); return; }

    M = w.OE_MODELS({ globe: G, mobile: mobile, calm: calm, tier: function () { return tier; }, items: ORDER.map(function (m) { var x = items.filter(function (q) { return q.m === m; })[0]; var nb = by[BESIDE[m]]; return { id: m, lat: x.lat, lon: x.lon, by: nb ? [nb.lon, nb.lat] : null }; }) }); M.show = function (m) { return shown(by[m]); };
    G.setPins(items.map(function (x) { return { lat: x.lat, lon: x.lon, color: CAT[x.category].color, shape: { Real: 0, Guess: 1, Story: 2 }[tier3(x)] }; })); items.forEach(function (x) { x.v = G.xyz(x.lon, x.lat); });
    resize(); G.pose.lon = li === 1 ? 24 : 104; G.pose.lat = li === 1 ? 30 : 24; G.pose.d = G.home(); G.place(); filter(); input(); gear(); sign(); addEventListener('resize', resize); new ResizeObserver(resize).observe(canvas); M.start(); M.onmodel = function (e) { if (S.item && S.item.m === e.id && tallY(S.item)) { seat(); flyItem(S.item); } };
    w.OE = { name: function (m) { return short(by[m]); }, items: items, by: by, G: G, M: M, S: S, open: openItem, land: openLand, cat: setCat, close: closeAll, lang: setLang, idle: function () { return !T && !G.flying() && !S.go && G.up && M.ready === M.items.length; }, year: function (y) { stopLapse(); setYear(y === undefined || y === null ? null : +y); }, play: play, lapse: function () { return T ? { y: T.y, i: T.i, id: T.L[T.i] && T.L[T.i].id, step: T.step } : null; }, labels: function () { return pool.filter(function (e) { return !e.hidden; }); } };
    var last = 0, avg = 16, n = 0, slow = 0; function loop(now) { requestAnimationFrame(loop); if (d.hidden) { last = now; return; } var raw = last ? now - last : 16; last = now; if (T) lapse(now); var drew = G.frame(Math.min(.1, raw / 1000), function (C) { M.place(C); }, spin()); if (drew) { labels(now); anchor(); ties(); if (PERF) perf(now, raw); if (raw < 500) { avg += (raw - avg) * .06; if (++n > 90 && gfx === 'auto' && tier > 1) { if (avg > 36) { if (++slow > 45) { tier--; slow = 0; n = 0; avg = 16; resize(true); } } else slow = 0; } } } else avg += (16 - avg) * .02; }
    requestAnimationFrame(loop); G.ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ready'); deep(); if (!CLEAN && !S.item && !S.land) setTimeout(function () { say(t(coarse ? 'hintM' : 'hintPC'), 7000); }, 900); }); }); }).catch(function (e) { $('fail').hidden = false; $('fail').firstElementChild.textContent = t('fail'); root.classList.add('ready'); console.warn('one-earth: ' + e.message); });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', function () { location.reload(); });

    /* ───── 지금 보일 항목 ───── 나라를 열면 그 나라의 것만, 아니면 고른 카테고리만 */
    function match(x) { if (S.year !== null && x.year > S.year) return false; return S.land ? inLand(x, S.land) && (!S.sub || x.category === S.sub) : !S.cat || x.category === S.cat; }
    function shown(x) { return x.vis; }
    function filter() {
      items.forEach(function (x) { x.vis = match(x) || x === S.item; }); if (!G) return; pinVis = ''; var c = {}, m = 0; items.forEach(function (x) { if (S.cat && x.category === S.cat) { c[x.country] = (c[x.country] || 0) + 1; m = Math.max(m, c[x.country]); } });
      if (S.cat) { for (var k in c) c[k] = .35 + .65 * Math.sqrt(c[k] / m); G.tint(c, CAT[S.cat].color); } else G.tint(null); G.select(S.land || null); G.dim(!!S.item); cells = null; G.touch();
    }
    var pinVis = ''; /* 모형이 서 있는 자리에는 핀을 겹쳐 세우지 않는다 */
    function pinsNow() { var k = M.items.map(function (e) { return e.want; }).join('') + (S.item ? S.item.id : ''); if (k === pinVis) return; pinVis = k; var on = {}; M.items.forEach(function (e) { on[e.id] = e.want; }); G.showPins(function (i) { var x = items[i]; return x.vis && !(x.m && on[x.m]); }); G.pinSel(S.item && !(S.item.m && on[S.item.m]) ? S.item.i : -1); }

    /* ───── 칩과 나라 목록 ───── */
    function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
    function chip(c, n, on, f) { var b = el('button', 'chip'); b.type = 'button'; b.style.setProperty('--c', c.color); b.setAttribute('aria-pressed', String(on)); b.appendChild(el('i')); b.appendChild(el('span', '', c.n[li])); b.appendChild(el('small', '', n)); b.onclick = f; return b; }
    function chips() {
      var n = $('cats'), at = n.scrollLeft; n.textContent = ''; [ALL].concat(CATS).forEach(function (c) { var k = c.id ? items.filter(function (x) { return x.category === c.id; }).length : items.length; n.appendChild(chip(c, k, S.cat === c.id, function () { setCat(c.id); })); }); n.scrollLeft = at; sub(); lands();
    }
    function sub() { $('sub').textContent = S.cat ? t('part', { c: CAT[S.cat].n[li], n: items.filter(function (x) { return x.category === S.cat; }).length, k: items.length }) : t('sub', { n: items.length, k: Object.keys(tally()).length }); }
    function tally(f) { var o = {}; items.forEach(function (x) { if (f && !f(x)) return; [x.country].concat(x.also || []).forEach(function (c) { o[c] = (o[c] || 0) + 1; }); }); return o; }
    function lands() {
      var L = $('landL'), o = tally(function (x) { return !S.cat || x.category === S.cat; }), all = S.cat ? tally() : null, col = new Intl.Collator(lang); L.textContent = ''; Object.keys(o).sort(function (a, b) { return o[b] - o[a] || col.compare(land(a), land(b)); }).forEach(function (c) { var b = el('button', 'land'); b.type = 'button'; b.dataset.c = c; b.setAttribute('aria-pressed', String(S.land === c)); b.appendChild(el('span', '', land(c))); b.appendChild(el('small', '', o[c])); if (all) b.appendChild(el('em', '', '/ ' + all[c])); b.onclick = function () { openLand(c, S.cat); }; L.appendChild(b); });
    }
    function setCat(c) { stopLapse(); S.cat = c; if (S.item) shut('card'); if (S.land || S.near) { S.land = S.near = null; shut('sheet'); } chips(); var on = $('cats').querySelector('[aria-pressed=true]'); if (on) $('cats').scrollTo({ left: on.offsetLeft - ($('cats').clientWidth - on.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); filter(); seat(); if (G && (G.pose.d < .9 || G.pose.head)) G.fly({ d: G.home(), pitch: 0, head: 0 }); url(); }

    /* ───── 나라 창 ───── */
    function openLand(c, sub) { stopLapse(); S.land = c; S.sub = sub || ''; S.near = null; if (S.item) shut('card'); sheet(); flyLand(c); url(); }
    function openNear(L) { S.near = L; S.land = null; S.sub = ''; if (S.item) shut('card'); sheet(); }
    function sheetItems() { return S.near || items.filter(function (x) { return inLand(x, S.land); }); }
    function sheet() {
      var all = sheetItems(), L = S.sub ? all.filter(function (x) { return x.category === S.sub; }) : all, f = $('sF'), b = $('sL'); $('sT').textContent = S.near ? t('near') : land(S.land); $('sS').textContent = !all.length ? '' : S.sub ? t('part', { c: CAT[S.sub].n[li], n: L.length, k: all.length }) : cnt(all.length);
      f.textContent = ''; var cs = CATS.filter(function (c) { return all.some(function (x) { return x.category === c.id; }); }); f.hidden = cs.length < 2; if (cs.length > 1) [ALL].concat(cs).forEach(function (c) { f.appendChild(chip(c, c.id ? all.filter(function (x) { return x.category === c.id; }).length : all.length, S.sub === c.id, function () { S.sub = c.id; sheet(); $('sF').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); })); });
      b.textContent = ''; if (!L.length) b.appendChild(el('p', '', t('none'))); S.list = []; CATS.forEach(function (c) { var q = L.filter(function (x) { return x.category === c.id; }); if (!q.length) return; q.sort(function (x, y) { return !!y.m - !!x.m || x.year - y.year; }); var h = el('h3'); h.style.setProperty('--c', c.color); h.style.setProperty('--a', c.color); h.appendChild(el('i')); h.appendChild(d.createTextNode(c.n[li] + ' ' + q.length)); b.appendChild(h); var u = el('ul'); q.forEach(function (x) { S.list.push(x); var l = el('li'), a = el('button', 'it' + (x.m ? ' im' : '')), z = T4(x), m = el('div'); a.type = 'button'; if (x.m) { var im = new Image(); im.alt = ''; im.loading = 'lazy'; im.src = thumb(x.m); a.appendChild(im); } m.appendChild(el('b', '', z[0])); m.appendChild(el('span', '', [z[1], z[2]].filter(Boolean).join(' · '))); a.appendChild(m); var tg = el('div', 'tg'), k3 = tier3(x); if (x.m) tg.appendChild(el('em', '', t('model'))); if (k3 !== 'Real') tg.appendChild(el('em', 't3 ' + k3, t('t' + k3))); a.appendChild(tg); a.onclick = function () { openItem(x.id, true); }; l.appendChild(a); u.appendChild(l); }); b.appendChild(u); });
      $('sheet').hidden = false; b.scrollTop = 0; if (!S.near) lands(); var on = $('landL').querySelector('[aria-pressed=true]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); filter(); seat();
    }
    function flyLand(c) {
      if (!G) return; var L = items.filter(function (x) { return inLand(x, c); }), e = SPECIAL[c] ? null : G.extent(c); if (c === 'XZ') { G.fly({ d: G.home() }); return; } if (!e && !L.length) return; if (!e) { G.fly({ lon: L[0].lon, lat: L[0].lat, d: .3 }); return; }
      var F = free(), sz = G.size(), frac = Math.min(F.w / sz[1], F.h / sz[1]), ang = Math.max(e.w * (F.h / F.w > 1 ? 1 : .8), e.h) * Math.PI / 180, x = Math.min(1.5, Math.max(.16, ang / (2 * Math.tan(G.FOV * Math.PI / 360) * frac * .8))); G.fly({ lon: e.lon, lat: e.lat, d: x });
    }

    /* ───── 항목 카드 ───── */
    function openItem(id, keep) { stopLapse(); var x = by[id] || items.filter(function (q) { return q.m === id; })[0]; if (!x) return; if (!keep && !(S.land && inLand(x, S.land)) && !(S.near && S.near.indexOf(x) >= 0)) { S.land = S.near = null; S.list = []; } if (S.list.indexOf(x) < 0) S.list = x.m ? ORDER.map(function (m) { return items.filter(function (q) { return q.m === m; })[0]; }) : items.filter(function (q) { return match(q) && q.category === x.category; }); var same = S.item === x && !S.go; S.item = x; $('sheet').hidden = true; if (G && !same) S.go = x; card(); filter(); seat(); flyItem(x); url(); }
    /* 카드는 카메라가 그 자리에 닿은 뒤에 펼친다. 날아가는 동안에는 크기만 잡아 두고 가는 곳의 이름을 보인다(경복궁 위에 모비 딕의 설명이 먼저 뜨지 않게) */
    function arrive(x) { if (S.go !== x) return; S.go = null; $('card').classList.remove('go'); G.touch(); }
    function card() {
      var x = S.item; if (!x) return; var z = T4(x), c = CAT[x.category], e = $('card'); e.style.setProperty('--c', c.color); e.style.setProperty('--a', c.color); $('cK').children[1].textContent = c.n[li] + (x.m && w.USN_NOTE ? ' · ' + w.USN_NOTE.text('film') : ''); var k3 = tier3(x), ce = $('cE'); ce.className = 't3 ' + k3; ce.textContent = t('t' + k3); ce.title = t('l' + k3); $('cM').hidden = !x.m; $('cM').textContent = t('bigD'); e.classList.toggle('go', S.go === x); $('cW').lastElementChild.textContent = S.go === x ? t('going') + ' · ' + short(x) : ''; $('cT').textContent = z[0]; $('cY').textContent = [z[1], z[2]].filter(Boolean).join(' · '); $('cD').textContent = z[3]; var im = $('cI'); im.hidden = !x.m; if (x.m) im.src = thumb(x.m);
      $('cG').lastElementChild.textContent = Math.abs(x.lat).toFixed(2) + '°' + (x.lat < 0 ? 'S' : 'N') + ' ' + Math.abs(x.lon).toFixed(2) + '°' + (x.lon < 0 ? 'W' : 'E') + ' · ' + t(x.fiction ? 'story' : x.certainty); $('cC').textContent = t('all', { c: land(x.country) }); var a = $('cO'), ext = /^https/.test(x.source); a.hidden = !x.h && !ext; if (x.h) { a.href = '../' + x.h + (x.h.indexOf('?') < 0 ? '?' : '&') + 'lang=' + lang; a.removeAttribute('target'); a.removeAttribute('rel'); a.textContent = t('work'); } else if (ext) { a.href = x.source; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = t('src'); }
      e.hidden = false; $('cB').scrollTop = 0; $('cP').hidden = $('cN').hidden = S.list.length < 2;
    }
    /* 키 큰 모형(높이가 받침 반지름의 1.15배 넘는 것): 꼭대기까지 들어오는 배율과, 가운데에서 내려 앉힐 화소. 나머지는 0 */
    function tallY(x) { var t = x && x.m && M ? M.tall(M[x.m]) : 0; return t > 1.15 ? t : 0; }
    function tallPx(f, t) { return Math.min(f.h * .43, f.w * .4, f.h * .95 / (t * 1.08 + .8)); }   /* 받침 반지름이 화면에서 차지할 화소 */
    function flyItem(x) { if (!G) return; M.sel = x.m || null; G.foot(x.lon, x.lat, x.m ? M.radius() : 0); if (x.m) { var F = free(), sz = G.size(), f = Math.min(F.h * 1.0, F.w * .92) / sz[1], tt = tallY(x); if (tt) f = Math.min(f, tallPx(F, tt) * 2.32 / sz[1]); G.fly({ lon: x.lon, lat: x.lat, d: Math.min(.52, M.radius() * 1.16 / (Math.tan(G.FOV * Math.PI / 360) * f)), pitch: 58, head: 0 }, undefined, function () { arrive(x); }); } else G.fly({ lon: x.lon, lat: x.lat, d: Math.min(G.pose.d, .42) }, undefined, function () { arrive(x); }); }
    function step(n) { if (!S.item || S.list.length < 2) return; var i = S.list.indexOf(S.item); openItem(S.list[(i + n + S.list.length) % S.list.length].id, true); }
    /* 닫기: 카드를 닫으면 나라 창으로, 나라 창을 닫으면 지구본으로 */
    function shut(which) { if (which === 'card') { $('card').hidden = true; S.item = S.go = null; $('card').classList.remove('go'); if (G) { M.sel = null; G.foot(0, 0, 0); } } else $('sheet').hidden = true; }
    function closeCard() { if (!S.item) return; var was = S.item; shut('card'); if (S.land || S.near) sheet(); else { filter(); seat(); } if (G && was.m) G.fly({ d: Math.max(.6, G.pose.d * 3), head: 0 }); url(); canvas.focus({ preventScroll: true }); }
    function closeSheet() { if ($('sheet').hidden) return; shut('sheet'); S.land = S.near = null; lands(); filter(); seat(); url(); canvas.focus({ preventScroll: true }); }
    function closeAll() { if (S.item) { shut('card'); } if (S.land || S.near) { shut('sheet'); S.land = S.near = null; } lands(); filter(); seat(); url(); }
    function wire() {
      $('cX').onclick = closeCard; $('sX').onclick = closeSheet; $('cP').onclick = function () { step(-1); }; $('cN').onclick = function () { step(1); }; $('cC').onclick = function () { openLand(S.item.country, ''); }; $('landB').onclick = function () { S.pick = root.classList.contains('lfold'); seat(); if (G) G.touch(); };
      addEventListener('keydown', function (e) { if (e.key !== 'Escape' || e.defaultPrevented) return; if (T) { stopLapse(); e.stopPropagation(); return; } if (!$('card').hidden) { closeCard(); e.stopPropagation(); } else if (!$('sheet').hidden) { closeSheet(); e.stopPropagation(); } });
    }

    /* ───── 카드가 가리지 않는 자리 ───── 지구본을 그 한가운데로 민다 */
    /* 나라 목록(넓은 화면): 한 점을 감상하는 동안 저절로 접히고, 카드를 닫으면 다시 펴진다. 단추로 직접 펴거나 접은 것은 그동안 지킨다 */
    function fold() { var on = !!S.item; if (on !== fold.on) { fold.on = on; S.pick = null; } var f = !!G && (S.pick === null ? on : !S.pick); root.classList.toggle('lfold', f); $('landB').setAttribute('aria-expanded', String(!f)); }
    function free() {
      var W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight, top = $('cats').getBoundingClientRect().bottom || 92, e = !$('card').hidden ? $('card') : !$('sheet').hidden ? $('sheet') : null, wide = W >= 900 && H > 520, l = wide && !root.classList.contains('lfold') ? 232 : 0, r = W, b = wide || H <= 520 ? H - 8 : H - 92; if (CLEAN) { top = 0; l = 0; b = H; }
      if (e) { var q = e.getBoundingClientRect(); if (q.width > W * .7) b = Math.min(b, q.top); else r = q.left; } return { w: Math.max(120, r - l), h: Math.max(110, b - top), x: (l + r) / 2, y: (top + b) / 2, l: l, r: r, t: top, b: b };
    }
    function seat(now) { fold(); root.classList.toggle('paned', !$('card').hidden || !$('sheet').hidden); root.classList.toggle('viewing', !$('card').hidden); if (!G) return; var f = free(), s = G.size(); var dn = S.item && S.item.m ? Math.min(f.h * .1, 46) : 0, tt = tallY(S.item); if (tt) dn = Math.max(dn, tallPx(f, tt) * (tt * 1.08 - .4) / 2); G.shift(s[0] / 2 - f.x, s[1] / 2 - f.y - dn, now); cells = null; }
    function resize(f) { var W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight; if (G && (f === true || W !== resize.w || H !== resize.h)) { var far = !S.item && !S.land && resize.w; resize.w = W; resize.h = H; G.resize(W, H, Math.min(devicePixelRatio || 1, [0, 1, 1.25, 1.5][tier])); seat(true); if (far && G.pose.d > 1.4) G.pose.d = G.home(); if (S.item) flyItem(S.item); } var u = d.querySelector('.usn-wm'); if (u) u.style.fontSize = (W >= 900 ? 15 : 13) + 'px'; }

    /* ───── 이름표 ───── 모형 이름 → 나라(멀 때) 또는 항목(가까울 때) 차례로, 서로와 단추를 비켜 세운다 */
    var pool = [], cells = null, cx = d.createElement('canvas').getContext('2d'), wide = {}, tickL = 0, tags = [];
    function width(s, z) { var k = z + lang + s; return wide[k] || (cx.font = '600 ' + z + 'px ' + getComputedStyle(d.body).fontFamily, wide[k] = Math.ceil(cx.measureText(s).width)); }
    function walls() { var L = []; ['#top #home', '#ttl', '#cats', '#lands', '.usn-gear-b', '.usn-find-b', '.usn-gear.is-open', '.usn-wm', '#hint', '#year', '.pane:not([hidden])', '#aT', '#aM', '#aL', '#aD'].forEach(function (s) { d.querySelectorAll(s).forEach(function (e) { if (e.hidden || getComputedStyle(e).visibility === 'hidden') return; var r = e.getBoundingClientRect(); if (r.width || r.height) { var q = [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]; q.own = s[1] === 'a'; L.push(q); } }); }); return L; }
    function free4(r, L) { for (var i = 0; i < L.length; i++) if (r[0] < L[i][2] && r[2] > L[i][0] && r[1] < L[i][3] && r[3] > L[i][1]) return false; return r[0] >= 4 && r[1] >= 4 && r[2] <= resize.w - 4 && r[3] <= resize.h - 4; }
    function cluster(D) {   /* 화면에서 34화소 안에 모인 핀은 하나로 묶는다 */
      var L = [], on = {}; M.items.forEach(function (e) { on[e.id] = e.want; }); items.forEach(function (x) { if (!x.vis || x === S.item || x.m && on[x.m] || G.horizon(x.v) < .14) return; var p = G.project(x.v); if (p[0] < -20 || p[1] < 0 || p[0] > resize.w + 20 || p[1] > resize.h) return; var c = null; for (var i = 0; i < L.length; i++) if (Math.hypot(L[i].x - p[0], L[i].y - p[1]) < 34) { c = L[i]; break; } if (c) c.l.push(x); else L.push({ x: p[0], y: p[1], l: [x] }); }); L.sort(function (a, b) { return b.l.length - a.l.length || a.l[0].i - b.l[0].i; }); return L;
    }
    function labels(now) {
      pinsNow(); if (CLEAN && !S.item && !M.ready) return; var moving = G.flying() || dragging; if (moving && now - tickL < 90 && tags.length) { tags.forEach(put); return; } tickL = now; var B = walls(), D = G.pose.d, out = [], cap = mobile ? 14 : 26; M.boxes.forEach(function (b) { if (b.s > 20) var g = b.up > .7 ? .2 : .42; B.push([b.x - b.s * .42, b.y - b.s * Math.min(.52, b.up), b.x + b.s * .42, b.y + b.s * .26]); if (b.up > .52) B.push([b.x - b.s * g, b.y - b.s * b.up, b.x + b.s * g, b.y - b.s * .5]); });
      function seatOne(o, spots) { for (var i = 0; i < spots.length; i++) { var x = o.ax + spots[i][0], y = o.ay + spots[i][1], r = [x - 2, y - 2, x + o.w + 2, y + o.h + 2]; if (free4(r, B)) { o.dx = spots[i][0]; o.dy = spots[i][1]; B.push(r); out.push(o); return true; } } return false; }
      M.boxes.forEach(function (b) { var x = by[b.id] || items.filter(function (q) { return q.m === b.id; })[0]; if (b.sel || b.s < 26) return; var s = short(x), W = width(s, 12.5) + 16; seatOne({ k: 'm' + b.id, cls: 'lb m', s: s, n: '', w: W, h: 24, v: M[b.id].pos.clone(), ax: b.x, ay: b.y, f: function () { openItem(x.id); } }, [[-W / 2, b.s * .3], [-W / 2, -b.s * (b.up + .1) - 24], [b.s * .46, -12], [-b.s * .46 - W, -12], [b.s * .2, b.s * .34], [-b.s * .2 - W, b.s * .34], [b.s * .2, -b.s * .6 - 24], [-b.s * .2 - W, -b.s * .6 - 24]]); });
      if (D > 1.05 && !S.land) {
        var o = tally(function (x) { return x.vis; }); Object.keys(o).filter(function (c) { return !SPECIAL[c] && LAND[c].ll; }).sort(function (a, b) { return o[b] - o[a]; }).forEach(function (c) { if (out.length >= cap) return; var q = LAND[c]; q.v = q.v || G.xyz(q.ll[0], q.ll[1]); if (G.horizon(q.v) < .3) return; var p = G.project(q.v), s = land(c), n = String(o[c]), W = width(s, 13) + width(n, 11.5) + 23; seatOne({ k: 'c' + c, cls: 'lb c', s: s, n: n, w: W, h: 26, v: q.v, ax: p[0], ay: p[1], f: function () { openLand(c, S.cat); } }, [[-W / 2, -13], [-W / 2, 12], [-W / 2, -38]].concat(o[c] > 29 ? [[14, -13], [-W - 14, -13], [16, 12], [-W - 16, 12]] : []) /* 옆으로 비켜 서면 이웃 나라의 이름처럼 보이므로 항목이 많은 나라만 */); });
      } else {
        cells = cluster(D); cells.forEach(function (c) { if (out.length >= (S.item ? 4 : cap)) return; var x = c.l[0], s = short(x), n = c.l.length > 1 ? '+' + (c.l.length - 1) : ''; if (s.length > (li === 1 ? 30 : 17)) s = s.slice(0, li === 1 ? 28 : 16).trim() + '…'; var W = width(s, 12.5) + (n ? width(n, 11.5) + 5 : 0) + 16; seatOne({ k: 'i' + x.id, cls: 'lb', s: s, n: n, w: W, h: 24, v: x.v, ax: c.x, ay: c.y, f: function () { hitCluster(c); } }, [[9, -12], [-W - 9, -12], [-W / 2, 9], [-W / 2, -33]]); });
      }
      tags = out; out.forEach(function (o, i) { var e = pool[i]; if (!e) { e = el('div'); e.appendChild(el('span')); e.appendChild(el('small')); $('labels').appendChild(e); pool.push(e); } if (e.k !== o.k + lang + o.n) { e.k = o.k + lang + o.n; e.className = o.cls; e.firstChild.textContent = o.s; e.lastChild.textContent = o.n; e.lastChild.hidden = !o.n; } e.style.width = o.w + 'px'; e.hidden = false; put(o, i); }); for (var i = out.length; i < pool.length; i++) pool[i].hidden = true;
      function put(o, i) { var p = G.project(o.v), e = pool[i]; if (o.k[0] === 'm' && !moving) p = [o.ax, o.ay]; e.style.transform = 'translate(' + Math.round(p[0] + o.dx) + 'px,' + Math.round(p[1] + o.dy) + 'px)'; }
    }
    /* 모형을 감상할 때: 실제 좌표에 표시를 찍고, 모형 앞으로 점선을 내어 '실제 위치'라고 적는다. 모형에는 '전시용 확대 모형'이라고 따로 적는다 */
    var aw = null; function anchor() {
      var A = $('anchor'), x = S.item, b = x && x.m && !S.go && M.boxes.filter(function (q) { return q.sel; })[0]; if (!b) { if (!A.hidden) A.hidden = true; return; } var first = A.hidden; A.hidden = false;
      var T1 = $('aT'), T2 = $('aM'), s1 = t('at' + tier3(x)), s2 = t('big'); if (T1.textContent !== s1 || T2.textContent !== s2 || !aw) { T1.textContent = s1; T2.textContent = s2; A.className = tier3(x); aw = [T1.offsetWidth, T2.offsetWidth, T1.offsetHeight]; }
      /* 점선 끝은 받침 바로 앞(카메라 쪽) 땅이다 */
      var C = G.pose, p = G.project(x.v), r = M.radius() * 1.06, o3 = M[x.m], tall = (o3.top - o3.bottom) * o3.rad / o3.R, hd = G.project(x.v.clone().multiplyScalar(1 + tall)), n = x.v.clone(), q = G.cam.position.clone().sub(n); q.addScaledVector(n, -q.dot(n)); if (q.length() < 1e-5) q.set(0, -1, 0); var e = G.project(n.addScaledVector(q.normalize(), r).normalize()), y = Math.max(e[1], p[1] + b.s * .2), L = walls2(), h = aw[2];
      var bx = [Math.round(p[0] - aw[0] / 2), Math.round(y)], mx = [Math.round(hd[0] - aw[1] / 2), Math.round(hd[1] - h - 12)]; function fits(z, w0) { return free4([z[0], z[1], z[0] + w0, z[1] + h], L); }
      var low = L.reduce(function (m, r) { return r[0] < bx[0] + aw[0] && r[2] > bx[0] && r[1] > p[1] + 20 ? Math.min(m, r[1]) : m; }, resize.h - 4); bx[1] = Math.min(bx[1], Math.floor(low - h - 1)); var top = L.reduce(function (m, r) { return r[0] < mx[0] + aw[1] && r[2] > mx[0] && r[3] < p[1] ? Math.max(m, r[3]) : m; }, 4); mx[1] = Math.max(mx[1], Math.ceil(top + 1));
      var v1 = bx[1] > p[1] + 16 && fits(bx, aw[0]), v2 = mx[1] + h < Math.min(p[1] - 20, hd[1] + 30) && fits(mx, aw[1]); T1.style.visibility = v1 ? '' : 'hidden'; T2.style.visibility = v2 ? '' : 'hidden'; T1.style.transform = 'translate(' + bx[0] + 'px,' + bx[1] + 'px)'; T2.style.transform = 'translate(' + mx[0] + 'px,' + mx[1] + 'px)'; $('aD').style.transform = 'translate(' + (p[0] - 6) + 'px,' + (p[1] - 6) + 'px)';
      var l = $('aL'); l.style.display = v1 ? '' : 'none'; l.setAttribute('x1', p[0]); l.setAttribute('y1', p[1] + 7); l.setAttribute('x2', p[0]); l.setAttribute('y2', bx[1]); if (first) { cells = null; tickL = 0; G.touch(); }
    }
    /* 벌려 세운 모형: 실제 위치에 점을 찍고 받침 가장자리까지 점선을 잇는다. 3D 가 아니라 화면 위의 선이라 그리기 횟수가 늘지 않는다 */
    var tie = {}; function ties() {
      M.items.forEach(function (e) {
        if (!e.by) return; var g = tie[e.id], on = e.vis && e.want && e.tie && e.tie[2] > e.px * .55; if (!on) { if (g) g.setAttribute('visibility', 'hidden'); return; }
        if (!g) { var NS = 'http://www.w3.org/2000/svg'; g = tie[e.id] = d.createElementNS(NS, 'g'); ['line', 'circle'].forEach(function (k) { g.appendChild(d.createElementNS(NS, k)); }); g.lastChild.setAttribute('r', 3.2); $('ties').appendChild(g); }
        var a = e.tie, k = Math.max(0, 1 - e.px * .44 / a[2]); g.removeAttribute('visibility'); [['x1', a[0]], ['y1', a[1]], ['x2', a[0] + (e.sp[0] - a[0]) * k], ['y2', a[1] + (e.sp[1] - a[1]) * k]].forEach(function (q) { g.firstChild.setAttribute(q[0], q[1].toFixed(1)); }); g.lastChild.setAttribute('cx', a[0].toFixed(1)); g.lastChild.setAttribute('cy', a[1].toFixed(1));
      });
    }

    /* ───── 연도 타임랩스 ───── 1860년에서 시작해 근현대 랜드마크를 지은 차례로 찾아간다. 아직 오지 않은 해의 핀과 모형은 그리지 않는다
       카메라가 가는 동안 연도가 흐르고, 닿는 순간 그 해가 되어 모형이 선다. 화면을 누르거나 끌거나 Esc 를 누르면 멈추고 모두 다시 보인다 */
    var T = null, FROM = 1860, GO = 2300, STAY = 1700;
    function setYear(y) { S.year = y; var e = $('year'); e.hidden = y === null; if (y !== null) $('yN').textContent = y; if (y === null) $('yT').textContent = $('yH').textContent = ''; filter(); }
    function tickYear(y) { if (y === S.year) return; var a = S.year, hit = items.some(function (x) { return x.year > a && x.year <= y; }); if (hit) setYear(y); else { S.year = y; $('yN').textContent = y; } }
    function play() {
      if (!G || T) return; if (S.cat) setCat(''); closeAll(); if (hud) hud.fold(); hideSay(); var L = MODERN.map(function (m) { return by[m]; }).sort(function (a, b) { return a.year - b.year || a.i - b.i; }); root.classList.add('lapsing');
      T = { L: L, i: -1, y: FROM, step: 'wait', t: performance.now() }; setYear(FROM); $('yT').textContent = t('lapse'); $('yH').textContent = CLEAN ? '' : t('lapseH'); seat(); next(performance.now());
    }
    function next(now) { T.i++; var x = T.L[T.i]; T.step = 'go'; T.t = now; T.a = S.year; T.at = false; var me = T, n = T.i; $('yT').textContent = T.i ? '' : t('lapse'); G.fly({ lon: x.lon, lat: x.lat, d: .95, head: 0 }, GO, function () { if (T === me && me.i === n) me.at = true; }); }
    function lapse(now) {
      var x = T.L[T.i], q = now - T.t; if (T.step === 'go') {
        var k = T.at ? 1 : Math.min(.98, q / GO), ready = M[x.m].on || M.error;   /* 느린 기기에서는 카메라가 닿을 때까지 기다린다 */ tickYear(k < 1 || !ready ? Math.max(T.a, Math.min(x.year - 1, Math.floor(T.a + (x.year - T.a) * k))) : x.year); if (k < 1 || !ready && q < 20000) return;
        M.lead = x.m; tickYear(x.year); setYear(x.year); $('yT').textContent = short(x); T.step = 'stay'; T.t = now; T.y = x.year; G.touch(); return;
      }
      if (q < STAY) return; if (T.i < T.L.length - 1) { next(now); return; } if (T.step !== 'end') { T.step = 'end'; G.fly({ d: G.home(), pitch: 0, head: 0 }); } if (q > STAY + 2600) stopLapse();
    }
    function stopLapse() { if (!T) return; T = null; M.lead = null; root.classList.remove('lapsing'); G.stop(); setYear(null); seat(); }
    function walls2() { return walls().filter(function (r) { return !r.own; }); }
    function put(o, i) { var p = G.project(o.v); pool[i].style.transform = 'translate(' + Math.round(p[0] + o.dx) + 'px,' + Math.round(p[1] + o.dy) + 'px)'; if (G.horizon(o.v) < .1) pool[i].hidden = true; }
    function hitCluster(c) { if (c.l.length === 1) { openItem(c.l[0].id); return; } var a = 0; c.l.forEach(function (x) { a = Math.max(a, x.v.distanceTo(c.l[0].v)); }); if (a > G.pose.d * .02 && G.pose.d > .2 && a > .006) { var v = c.l.reduce(function (s, x) { return s.add(x.v); }, c.l[0].v.clone().multiplyScalar(0)).normalize(); G.fly({ lat: Math.asin(v.y) * 180 / Math.PI, lon: Math.atan2(-v.z, v.x) * 180 / Math.PI, d: Math.max(.14, Math.min(G.pose.d * .42, a * 5)) }); return; } openNear(c.l); }

    /* ───── 손과 마우스 ───── 모형 카드를 연 동안에는 모형을 가운데 두고 돌린다 */
    /* 카드를 향해 날아가는 동안(길어야 2.4초)에는 끌기와 확대를 받지 않는다. 그래야 카드와 자리가 어긋나지 않는다 */
    function halt() { if (!S.go) G.stop(); }
    var dragging = false, vel = { x: 0, y: 0 }, lastMove = 0; function orbit() { return !!(S.item && S.item.m); }
    function turn(dx, dy) { if (S.go) return; var C = G.pose, H = resize.h; if (orbit()) { C.head -= dx * .32; C.pitch = Math.max(8, Math.min(80, C.pitch + dy * -.22)); } else { var k = 2 * Math.tan(G.FOV * Math.PI / 360) / H * Math.min(C.d, 2.2) * 57.3, h = C.head * Math.PI / 180, ex = -dx * Math.cos(h) + dy * Math.sin(h), ny = dy * Math.cos(h) + dx * Math.sin(h); C.lon += ex * k / Math.max(.25, Math.cos(C.lat * Math.PI / 180)); C.lat = Math.max(-82, Math.min(82, C.lat + ny * k / Math.max(.5, Math.cos(C.pitch * Math.PI / 180)))); } G.touch(); }
    function zoom(f, x, y) { if (S.go) return; var C = G.pose, max = G.home(.72), min = orbit() ? M.radius() * 2.3 : .11, g = !orbit() && x !== undefined && f < 1 ? G.ground(x, y) : null, d0 = C.d; C.d = Math.max(min, Math.min(max, C.d * f)); if (g) { var k = 1 - C.d / d0; C.lon += G.ease.wrap(g.lon - C.lon) * k; C.lat += (g.lat - C.lat) * k; } if (!orbit()) { C.pitch = G.autoPitch(C.d); if (C.d > 1.3) C.head *= .8; } G.touch(); }
    function spin() { if (dragging || Math.abs(vel.x) + Math.abs(vel.y) < .15) return false; turn(vel.x, vel.y); vel.x *= .93; vel.y *= .93; return true; }
    function input() {
      var P = {}, pinch = 0; function ids() { return Object.keys(P); } function two() { var a = ids().map(function (k) { return P[k]; }); return { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
      canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button > 0) return; if (T) { stopLapse(); return; } halt(); vel.x = vel.y = 0; P[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), m: ids().length > 0 }; if (ids().length === 2) { pinch = two(); ids().forEach(function (k) { P[k].m = true; }); } try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
      canvas.addEventListener('pointermove', function (e) { var p = P[e.pointerId]; if (!p) { if (e.pointerType === 'mouse') canvas.classList.toggle('hit', !!(tagAt(e.clientX, e.clientY) || M.hit(e.clientX, e.clientY) || pinAt(e.clientX, e.clientY, 11))); return; } var dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.m && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 8 : 4)) { p.m = true; canvas.classList.add('drag'); hideSay(); } p.x = e.clientX; p.y = e.clientY; if (ids().length === 2) { var q = two(); zoom(pinch.d / Math.max(20, q.d), q.x, q.y); turn((q.x - pinch.x) , (q.y - pinch.y)); pinch = q; dragging = true; return; } if (p.m) { dragging = true; turn(dx, dy); var now = performance.now(), k = Math.min(1, 16 / Math.max(4, now - lastMove)); vel.x = vel.x * .5 + dx * k * .5; vel.y = vel.y * .5 + dy * k * .5; lastMove = now; } });
      function up(e) { var p = P[e.pointerId]; if (!p) return; delete P[e.pointerId]; canvas.classList.remove('drag'); if (!ids().length) { dragging = false; if (calm || performance.now() - lastMove > 60) vel.x = vel.y = 0; G.touch(); } if (e.type === 'pointerup' && !p.m && performance.now() - p.t < 700) tap(e.clientX, e.clientY); }
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', function (e) { e.preventDefault(); stopLapse(); halt(); hideSay(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * .0032), e.clientX, e.clientY); }, { passive: false });
      addEventListener('keydown', function (e) { if (e.ctrlKey || e.metaKey || e.altKey) return; var a = d.activeElement, c = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (a && a !== canvas && a !== d.body) return; if (c) { stopLapse(); halt(); turn(c[0] * 34, c[1] * 34); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); });
    }
    function pinAt(x, y, r) { var b = null, m = r; items.forEach(function (q) { if (!q.vis || G.horizon(q.v) < .1) return; var p = G.project(q.v), e = Math.hypot(p[0] - x, p[1] - y); if (e < m) { m = e; b = q; } }); return b; }
    /* 누르기: 모형 → 핀 → 나라. 멀리서는 핀이 촘촘하므로 나라가 먼저다 */
    function tagAt(x, y) { for (var i = 0; i < tags.length; i++) { var o = tags[i], p = G.project(o.v); if (o.k[0] === 'm') p = [o.ax, o.ay]; if (!pool[i].hidden && x > p[0] + o.dx - 3 && x < p[0] + o.dx + o.w + 3 && y > p[1] + o.dy - 6 && y < p[1] + o.dy + o.h + 6) return o; } return null; }
    function tap(x, y) { hideSay(); var g0 = tagAt(x, y); if (g0) { g0.f(); return; } var m = M.hit(x, y); if (m) { if (M.sel !== m) openItem(items.filter(function (q) { return q.m === m; })[0].id); return; } var q = G.pose.d < 1.05 || S.land ? pinAt(x, y, coarse ? 22 : 13) : null; if (q) { var c = (cells || cluster()).filter(function (k) { return k.l.indexOf(q) >= 0; })[0]; hitCluster(c || { l: [q] }); return; } var g = G.country(x, y); if (g) { if (g !== S.land || S.item) openLand(g, ''); return; } if (S.item) closeCard(); else if (S.land || S.near) closeSheet(); }

    /* ───── 글과 언어 ───── */
    function words() {
      d.title = t('title') + ' — ' + (li ? 'Usan Note' : '우산노트'); $('h1').textContent = t('title'); sub(); $('home').title = t('home'); $('home').setAttribute('aria-label', t('home')); $('cats').setAttribute('aria-label', t('cats')); $('landB').firstElementChild.textContent = t('lands'); canvas.setAttribute('aria-label', t('scene')); [['cX', 'close'], ['sX', 'close'], ['cP', 'prev'], ['cN', 'next']].forEach(function (a) { $(a[0]).title = t(a[1]); $(a[0]).setAttribute('aria-label', t(a[1])); });
    }
    function setLang(l) { var i = LANGS.indexOf(l); return need(i).then(function () { lang = l; li = i; root.lang = l; store('usan_lang', l); wide = {}; aw = null; words(); chips(); panel(); if (T) { $('yH').textContent = CLEAN ? '' : t('lapseH'); $('yT').textContent = T.step === 'stay' ? short(T.L[T.i]) : ''; } if (!$('sheet').hidden) sheet(); if (S.item) card(); seat(); url(); if (G) G.touch(); }); }
    function url() { var q = new URLSearchParams(location.search), o = { lang: lang, cat: S.cat, country: S.land, item: S.item && S.item.id }; for (var k in o) if (o[k]) q.set(k, o[k]); else q.delete(k); try { history.replaceState(history.state, '', location.pathname + '?' + q + location.hash); } catch (e) { } }
    function deep() { var i = QS.get('item'), c = (QS.get('country') || '').toUpperCase(); if (c && (LAND[c] || SPECIAL[c])) openLand(c, S.cat); if (i) openItem(i); var y = QS.get('year'); if (y === 'play') play(); else if (G && /^-?\d+$/.test(y || '')) setYear(+y); }
    var sayT = 0; function say(s, ms) { if (CLEAN || !$('card').hidden || !$('sheet').hidden) return; var h = $('hint'); h.textContent = s; h.hidden = false; h.classList.remove('out'); clearTimeout(sayT); sayT = setTimeout(hideSay, ms); G.touch(); } function hideSay() { var h = $('hint'); if (h.hidden || h.classList.contains('out')) return; h.classList.add('out'); clearTimeout(sayT); sayT = setTimeout(function () { h.hidden = true; G.touch(); }, 420); }

    /* ───── ⚙ 패널(공용 USN_GEAR) ───── */
    function gear() { if (CLEAN || !w.USN_GEAR || pan) return; pan = el('div', 'oe-pan'); panel(); hud = w.USN_GEAR({ host: d.body, panel: pan, outside: true, find: true }); hud.show(); var bx = pan.closest('.usn-gear'), was = false, pt = 0;   /* 접히고 나면(움직임 0.42초 뒤) 다음에 열 때를 위해 전부 되돌려 둔다 */
      new MutationObserver(function () { var on = bx.classList.contains('is-open'); if (on === was) return; was = on; clearTimeout(pt); if (on) pan.classList.remove('peek'); else pt = setTimeout(function () { pan.classList.remove('peek'); }, 480); }).observe(bx, { attributes: true, attributeFilter: ['class'] }); }
    /* 좁은 화면에서는 펼친 패널이 지구본의 78~94%를 덮어 색을 바꿔도 바뀐 것이 보이지 않았다. 색을 누르면 그 한 줄만 남기고 물러난다(peek). 다음에 ⚙ 를 열면 다시 전부 나온다 */
    function panel() {
      if (!pan) return; pan.textContent = ''; pan.classList.remove('peek'); function go(k, f) { var b = el('button', 'oe-go', t(k)); b.type = 'button'; b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'); b.onclick = function () { if (hud) hud.fold(); f(); }; pan.appendChild(b); } function row(k) { var r = el('div', 'oe-row'); r.appendChild(el('b', '', t(k))); pan.appendChild(r); return r; } function seg(r, L) { var s = el('div', 'oe-seg'); L.forEach(function (q) { var b = el('button', q[4] || '', q[0]); b.type = 'button'; b.setAttribute('aria-pressed', String(q[1])); if (q[3]) b.lang = q[3]; b.onclick = q[2]; s.appendChild(b); }); r.appendChild(s); }
      if (G) {
        go('lapse', play); go('whole', function () { stopLapse(); closeAll(); G.fly({ d: G.home(), pitch: 0, head: 0 }); }); if (d.fullscreenEnabled) go('full', function () { if (d.fullscreenElement) d.exitFullscreen(); else root.requestFullscreen().catch(function () { }); });
        seg(row('skin'), SKINS.map(function (k) { return [t(k), skin === k, function () { skin = k; store(SKIN, k); paint(); panel(); if (innerWidth < 900 || innerHeight <= 520) pan.classList.add('peek'); var b = pan.querySelector('.sk-' + k); if (b) b.focus({ preventScroll: true }); }, '', 'sk sk-' + k]; })); pan.lastElementChild.classList.add('oe-t'); var r = row('pins'); ['Real', 'Guess', 'Story'].forEach(function (k) { var p = el('p'); p.appendChild(el('i', k)); var s = el('span'); s.appendChild(el('strong', '', t('t' + k))); s.appendChild(d.createTextNode(' ' + t('l' + k))); p.appendChild(s); r.appendChild(p); }); r.appendChild(el('p', '', t('apart'))); r.appendChild(el('p', '', t('border'))); seg(row('gfx'), ['auto', 'ultra', 'std', 'eco'].map(function (g) { return [t(g), gfx === g, function () { gfx = g; tier = GF[g] || (mobile ? 2 : 3); resize(true); panel(); }]; })); }
      seg(row('lang'), ['한국어', 'English', '日本語', '繁體中文', '简体中文'].map(function (n, i) { return [n, li === i, function () { setLang(LANGS[i]); }, LANGS[i]]; }));
    }
    function sign() { var u = d.querySelector('.usn-wm .usn-umb'); if (w.UsanLogoLive) w.UsanLogoLive.mount(u, { bare: true }); }
    var pf = null; function perf() { if (!pf) { pf = el('p'); pf.id = 'perf'; d.body.appendChild(pf); } var s = G.stats, m = M.stats(); pf.textContent = 'draw calls ' + s.calls + '\nmodels ' + s.model + ' (' + M.items.length + ' = ' + m.batch + (m.near ? ' + ' + m.near.draws : '') + ')\ntriangles ' + s.tris.toLocaleString('en-US'); }
  }
})();
