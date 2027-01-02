/* 디지털 박물관 로비 · 걷기, 작품 카드, 밤의 서재, 5개국어
   작품의 색은 assets/theme-map.json, 제목과 소개는 assets/search/, 연도는 assets/home-timeline.json 에서 읽는다. 이 파일에는 작품 글과 색을 적지 않는다
   주소: ?lang=en · ?work=ww2-map(그 작품 앞에서 시작) · ?night=1(밤의 서재로 시작) · ?gfx=ultra|std|eco(화질 고정) · ?clean=1(조작 요소 없는 촬영 화면) · ?perf=1(성능 표시) · ?work=colosseum(중앙 전시품도 같은 주소로 연다)
   한 파일 판(tools/build_single.py)은 window.LOBBY_INLINE 에 같은 자료를 담아 부른다 */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement, T = w.THREE, PI = Math.PI, $ = function (i) { return d.getElementById(i); }, QS = new URLSearchParams(location.search), IN = w.LOBBY_INLINE || null, CLEAN = QS.get('clean') === '1', PERF = QS.get('perf') === '1';
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function norm(x) { x = String(x || '').replace(/_/g, '-').toLowerCase(); if (/^zh/.test(x)) return /tw|hk|mo|hant/.test(x) ? 'zh-TW' : 'zh-CN'; x = x.slice(0, 2); return LANGS.indexOf(x) >= 0 ? x : ''; }
  var lang = norm(QS.get('lang')) || norm(store('usan_lang')) || norm(navigator.language) || 'en', li = LANGS.indexOf(lang); root.lang = lang; if (CLEAN) root.classList.add('clean');

  /* ───── 화면 글 ───── */
  var TX = {
    title: ['디지털 박물관 로비', 'Digital Museum Lobby', 'デジタル博物館ロビー', '數位博物館大廳', '数字博物馆大厅'],
    seen: ['작품 {n}편 중 {k}편을 봤습니다', '{k} of {n} works viewed', '全{n}作品中 {k}作品を鑑賞', '共 {n} 部作品，已看 {k} 部', '共 {n} 部作品，已看 {k} 部'], count: ['{n}편', '{n} works', '{n}作品', '{n} 部', '{n} 部'], all: ['{n}편을 모두 둘러봤습니다', 'You have visited all {n} works', '全{n}作品を鑑賞しました', '已看完全部 {n} 部作品', '已看完全部 {n} 部作品'],
    home: ['우산노트 홈으로', 'Back to Usan Note', 'Usan Note のホームへ', '回到 Usan Note 首頁', '返回 Usan Note 首页'], open: ['바로 열기', 'Open now', 'すぐ開く', '立即開啟', '立即打开'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'], prev: ['이전 작품', 'Previous work', '前の作品', '上一部作品', '上一部作品'], next: ['다음 작품', 'Next work', '次の作品', '下一部作品', '下一部作品'],
    zones: ['전시 구역', 'Galleries', '展示エリア', '展區', '展区'], menu: ['메뉴 열기', 'Open the menu', 'メニューを開く', '開啟選單', '打开菜单'],
    night: ['밤의 서재', 'Night library', '夜の書斎', '夜晚書房', '夜晚书房'], nightS: ['책장 등과 별빛으로 봅니다', 'Lit by shelf lamps and starlight', '書棚の灯りと星明かりで', '以書櫃燈與星光觀賞', '以书柜灯与星光观赏'],
    gfx: ['그래픽', 'Graphics', '画質', '畫質', '画质'], auto: ['자동', 'Auto', '自動', '自動', '自动'], ultra: ['울트라', 'Ultra', 'ウルトラ', '極致', '极致'], std: ['표준', 'Standard', '標準', '標準', '标准'], eco: ['절약', 'Saver', '省電力', '省電', '省电'], lang: ['언어', 'Language', '言語', '語言', '语言'],
    list: ['전체 작품 목록', 'All works', '全作品リスト', '全部作品', '全部作品'], full: ['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'], spin: ['아무 작품이나 보기', 'Surprise me', 'おまかせで見る', '隨機看一部', '随机看一部'],
    hintPC: ['W A S D 로 걷고, 끌어서 둘러보세요. 작품을 누르면 열립니다', 'Walk with W A S D, drag to look around, click a work to open it', 'W A S D で歩き、ドラッグで見回し、作品をクリックして開きます', '用 W A S D 行走，拖曳環顧，點選作品即可開啟', '用 W A S D 行走，拖动环顾，点击作品即可打开'],
    hintM: ['조이스틱으로 걷고, 화면을 밀어 둘러보세요. 바닥을 누르면 그곳으로 갑니다', 'Walk with the joystick and swipe to look. Tap the floor to go there', 'スティックで歩き、スワイプで見回します。床をタップするとそこへ進みます', '用搖桿行走，滑動環顧。點地板即可走到該處', '用摇杆行走，滑动环顾。点地板即可走到该处'],
    hintN: ['밤의 서재를 열었습니다', 'The night library is open', '夜の書斎を開きました', '夜晚書房已開啟', '夜晚书房已开启'], hintG: ['지구본이 고른 작품으로 안내합니다', 'The globe picked a work for you', '地球儀が選んだ作品へご案内します', '前往地球儀選中的作品', '前往地球仪选中的作品'],
    scene: ['3D 박물관 홀. 방향키로 걷고 Enter 로 앞에 있는 작품을 엽니다', '3D museum hall. Walk with the arrow keys and press Enter to open the work in front of you', '3D博物館ホール。矢印キーで歩き、Enter で目の前の作品を開きます', '3D 博物館大廳。用方向鍵行走，按 Enter 開啟眼前的作品', '3D 博物馆大厅。用方向键行走，按 Enter 打开眼前的作品'],
    ex: ['중앙 전시', 'Centre display', '中央展示', '中央展示', '中央展示'], prevX: ['이전 전시품', 'Previous exhibit', '前の展示品', '上一件展品', '上一件展品'], nextX: ['다음 전시품', 'Next exhibit', '次の展示品', '下一件展品', '下一件展品'],
    perf: ['초당 {f}장 · {m}ms\n삼각형 {t}\n드로우콜 {c}\n근경 {a} · 중경 {b} · 원경 {d}', '{f} fps · {m} ms\nTriangles {t}\nDraw calls {c}\nNear {a} · Mid {b} · Far {d}', '毎秒{f}枚 · {m}ms\n三角形 {t}\nドローコール {c}\n近景 {a} · 中景 {b} · 遠景 {d}', '每秒 {f} 張 · {m}ms\n三角形 {t}\n繪製呼叫 {c}\n近景 {a} · 中景 {b} · 遠景 {d}', '每秒 {f} 帧 · {m}ms\n三角形 {t}\n绘制调用 {c}\n近景 {a} · 中景 {b} · 远景 {d}'],
    nogl: ['이 기기에서는 3D 홀을 그릴 수 없어 작품 목록을 보여 드립니다.', 'This device cannot draw the 3D hall, so here is the list of works.', 'この端末では3Dホールを表示できないため、作品リストを表示します。', '此裝置無法顯示 3D 大廳，以下為作品清單。', '此设备无法显示 3D 大厅，以下为作品列表。'],
    fail: ['작품 자료를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', 'The works could not be loaded. Please refresh in a moment.', '作品データを読み込めませんでした。少し待って再読み込みしてください。', '無法載入作品資料，請稍後重新整理。', '无法加载作品资料，请稍后刷新。']
  };
  function t(k, o) { var s = TX[k][li]; if (o) for (var n in o) s = s.replace('{' + n + '}', o[n]); return s; }
  /* 전시 구역 여섯: theme-map.json 의 7개 분류 가운데 색이 같은 경제사와 3D 명작관을 한 벽에 둔다. hero = 가운데 큰 포스터, obj = 받침 위 모형 둘 */
  var ZONES = [
    { k: ['world_history'], n: ['세계사', 'World History', '世界史', '世界史', '世界史'], hero: 'exploration-map', obj: ['exploration-map', 'history-map'] },
    { k: ['war'], n: ['전쟁사·제국', 'Wars & Empires', '戦争史・帝国', '戰爭史・帝國', '战争史·帝国'], hero: 'roman-empire-map', obj: ['roman-empire-map', 'chibi-battle-3d'] },
    { k: ['science_space'], n: ['과학·기술·해양', 'Science & Sea', '科学・技術・海洋', '科學・技術・海洋', '科学·技术·海洋'], hero: '100-inventions-3d', obj: ['100-inventions-3d', '20000-leagues-3d'] },
    { k: ['economy', 'museum'], n: ['경제사·3D 명작관', 'Economy & Masterworks', '経済史・3D名作館', '經濟史・3D 名作館', '经济史·3D 名作馆'], hero: 'money-power-map', obj: ['money-power-map', 'journey-to-the-west-3d'] },
    { k: ['nature_earth'], n: ['자연·생명·지구', 'Nature & Earth', '自然・生命・地球', '自然・生命・地球', '自然·生命·地球'], hero: 'earth-time-machine-3d', obj: ['mass-extinctions-3d', 'mountaineering-3d'] },
    { k: ['religion_civ'], n: ['종교·문명·우주', 'Faith & Cosmos', '宗教・文明・宇宙', '宗教・文明・宇宙', '宗教·文明·宇宙'], hero: 'stardust-3d', obj: ['bible-map', 'stardust-3d'] }
  ];
  /* theme-map.json 에 있어도 다음 추천작 목록(next-works.json)에 없는 작품은 공개 전이라 걸지 않는다 */

  var BASE = IN ? IN.base : '../', works = [], by = {}, shows = [];
  function get(p) { return IN ? Promise.resolve(IN.json[p]) : fetch('../assets/' + p).then(function (r) { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }); }
  function href(W) { return W.ex ? BASE + W.h + lang : BASE + W.p + '?lang=' + lang; }
  function pic(W) { return W.ex ? W.pic : IN ? IN.img[W.id] : '../' + W.i; }
  function light(hex) { var c = new T.Color(hex), h = {}; c.getHSL(h); return '#' + new T.Color().setHSL(h.h, Math.min(.74, h.s * 1.7 + .05), .6).getHexString(); }

  Promise.all([get('theme-map.json?v=9'), get('shell/next-works.json'), get('search/search-index.json'), get('home-timeline.json')].concat(['ko', 'en', 'ja', 'zh-tw', 'zh-cn'].map(function (l) { return get('search/search-' + l + '.json'); }))).then(function (a) {
    var map = a[0], nx = {}, yr = {}, ix = a[2], row = {}; a[1].works.forEach(function (x) { nx[x.w] = x; }); a[3].works.forEach(function (x) { yr[x.id] = x.y; }); ix.rows.forEach(function (r, i) { if (r[0] === 'w') row[ix.works[r[1]][0]] = i; });
    ZONES.forEach(function (z, zi) {
      z.color = map.categories[z.k[0]].color; z.works = [];
      z.k.forEach(function (k) { map.categories[k].works.forEach(function (id) {
        var n = nx[id], r = n && row[n.p]; if (!n) return;
        var W = { id: id, zone: zi, color: map.categories[k].color, p: n.p, i: n.i, t: r !== undefined ? ix.rows[r][4] : n.t, d: r !== undefined ? a.slice(4).map(function (s) { return s.rows[r][1]; }) : ['', '', '', '', ''], y: yr[id] || null }; W.hero = id === z.hero; z.works.push(W); by[id] = W;
      }); });
      z.works.sort(function (p, q) { return q.hero - p.hero; }); works = works.concat(z.works);
    });
    /* 중앙 전시품 12점의 카드. 한 파일 미리보기(IN)에는 넣지 않는다 */
    if (!IN && w.LOBBY_EXHIBITS) return w.LOBBY_EXHIBITS.cards(ix, a.slice(4), nx, map.categories.museum.color).then(function (L) { shows = L; L.forEach(function (W) { by[W.id] = W; }); }, function (e) { console.warn('lobby exhibits: ' + e.message); });
  }).then(function () {
    start();
  }).catch(function (e) { $('fail').hidden = false; $('fail').firstElementChild.textContent = t('fail'); root.classList.add('ready'); console.warn('lobby: ' + e.message); });

  function start() {
    var mobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 500, GF = { ultra: 3, std: 2, eco: 1 }, gfx = GF[QS.get('gfx')] ? QS.get('gfx') : 'auto', tier = GF[gfx] || (mobile ? 2 : 3), renderer = null, boot = tier;
    var canvas = $('gl'), seen = {}, night = QS.get('night') === '1', nk = night ? 1 : 0, hud, cur = null, boost = 0;
    zonesUI(); words(); wireDialogs();
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { }
    if (!renderer) { root.classList.add('nogl'); $('fail').hidden = false; $('fail').firstElementChild.textContent = t('nogl'); openList(true); gear(); sign(); root.classList.add('ready'); return; }
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.info.autoReset = false;

    /* ───── 포스터 자리: 가운데 큰 한 장, 양옆에 두 줄 ───── */
    var ASPECT = {}; function asp(W) { return ASPECT[W.id] || 16 / 9; }
    Promise.all(works.map(function (W) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ASPECT[W.id] = Math.min(1.78, im.naturalWidth / im.naturalHeight); W.im = im; ok(); }; im.onerror = ok; im.src = pic(W); }); }).concat([fonts()])).then(build).catch(function (e) { console.error(e); });
    function fonts() { if (!d.fonts || !d.fonts.load) return Promise.resolve(); return Promise.race([Promise.all([d.fonts.load('600 40px Hahmlet', '세계사'), d.fonts.load('600 40px Pretendard', '세계사'), d.fonts.load('500 40px Pretendard', '세계사')]), new Promise(function (r) { setTimeout(r, 4000); })]).catch(function () { }); }
    function layout(z) {
      var out = [], H0 = 2.2, h = z.works[0], e = z.works.slice(1), L = Math.ceil(e.length / 2), a0 = Math.min(3.92, H0 * asp(h)); out.push({ W: h, x: 0, y: 3.2, w: a0, h: a0 / asp(h), hero: true });
      function side(s, arr) { var n = arr.length, c1 = 3.42, c2 = 5.68, hh = 1.06; function put(W, x, y, H, mw, low) { var ww = Math.min(mw, H * asp(W)); out.push({ W: W, x: s * x, y: y, w: ww, h: ww / asp(W), low: !!low }); } if (n === 1) put(arr[0], 4.05, 3.12, 1.72, 3); else arr.forEach(function (W, i) { var col = n === 3 ? (i < 2 ? 0 : 1) : i >> 1, single = n === 3 && i === 2; put(W, col ? c2 : c1, single ? 3.12 : i % 2 ? 2.27 : 4.06, hh, 1.9, !single && i % 2); }); }
      side(-1, e.slice(0, L)); side(1, e.slice(L)); return out;
    }

    var exs = null, scene, cam, hall, lay, hits = [], anim = [], texts = [], hi, px = { x: 0, z: -11.6 }, yaw = PI, pitch = .05, vel = { x: 0, z: 0 }, go = null, off = { x: 0, y: 0, tx: 0, ty: 0 }, EYE = 1.68, DIM, seats = {}, eye = 1.68, eyeT = 1.68; /* 윗줄 포스터를 볼 때는 눈높이를 조금 올린다 */
    function build() {
      scene = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, .08, 60); cam.rotation.order = 'YXZ'; lay = ZONES.map(layout); DIM = w.LOBBY_HALL.DIM;
      hall = w.LOBBY_HALL({ renderer: renderer, scene: scene, colors: ZONES.map(function (z) { return z.color; }), accents: ZONES.map(function (z) { return light(z.color); }), layouts: lay, tier: tier, calm: calm });
      hall.desk.group.position.set(-Math.sin(PI / 6) * 13.7, 0, Math.cos(PI / 6) * 13.7); hall.desk.group.rotation.y = PI - PI / 6; hall.desk.hit.userData.light = true; hits.push(hall.desk.hit); hall.globeHit.userData.globe = true; hits.push(hall.globeHit);
      posters(); models(); signs(); exhibits(); resize(); hall.setNight(nk); place(QS.get('work')); gear(); sign(); input();
      addEventListener('resize', resize); new ResizeObserver(resize).observe(canvas);
      hall.tick(0, 0, 0); frame(performance.now()); if (!CLEAN) setTimeout(function () { say(touchy ? t('hintM') : t('hintPC'), 9000, 'walk'); }, 900); requestAnimationFrame(function () { root.classList.add('ready'); });
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; }); canvas.addEventListener('webglcontextrestored', function () { location.reload(); });
      w.LOBBY = { works: works, shows: shows, ex: exs, zones: ZONES, by: by, hall: hall, renderer: renderer, scene: scene, cam: cam, state: function () { return { x: px.x, z: px.z, yaw: yaw, pitch: pitch, night: night, nk: nk, cur: cur && cur.id, go: !!go, lod: exs ? exs.items.map(function (e) { return e.cur; }) : null, near: exs ? exs.items.filter(function (e) { return e.cur === 0; }).map(function (e) { return e.id; }) : [], tier: tier, gfx: gfx, zone: zoneNow, seen: Object.keys(seen).length, calls: info.calls, tris: info.tris, ms: Math.round(avg) }; }, open: open, close: close, goZone: goZone, setNight: setNight, screen: function (id, obj) { var s = seats[obj ? 'o:' + id : id], v = s.at.clone().project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, jump: function (x, z, y, p) { go = null; px.x = x; px.z = z; yaw = y; pitch = p || 0; } };
    }

    /* ───── 포스터 ───── */
    function posters() {
      var n = works.length, gold = new T.MeshStandardMaterial({ color: '#d2a04a', metalness: 1, roughness: .32, envMapIntensity: 1.2 }), fr = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), gold, n * 4), mat = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: '#0a101d', roughness: .8 }), n), lamp = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffd28a', fog: false }), n), arm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), gold, n), o = new T.Object3D(), k = 0, u = 0;
      hall.picLamp = lamp; lay.forEach(function (L, zi) {
        var g = hall.zones[zi].group; g.updateMatrixWorld(); L.forEach(function (p) {
          function set(im, i, x, y, z, sx, sy, sz) { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix.premultiply(g.matrixWorld)); }
          var b = p.hero ? .085 : .05, W = p.w + b * 2, H = p.h + b * 2; set(fr, k++, p.x, p.y + (p.h + b) / 2, .06, W, b, .1); set(fr, k++, p.x, p.y - (p.h + b) / 2, .06, W, b, .1); set(fr, k++, p.x - (p.w + b) / 2, p.y, .06, b, H, .1); set(fr, k++, p.x + (p.w + b) / 2, p.y, .06, b, H, .1); set(mat, u, p.x, p.y, .035, p.w, p.h, .05);
          var lw = Math.min(.9, p.w * .42); /* 아랫줄에는 위 작품의 이름표가 있어 그림등을 달지 않는다 */ var on = p.low ? 0 : 1; set(lamp, u, p.x, p.y + p.h / 2 + b + .075, .235, lw * .94 * on, .018 * on, .03 * on); set(arm, u, p.x, p.y + p.h / 2 + b + .1, .23, lw * on, .045 * on, .07 * on); u++;
          var c = d.createElement('canvas'), big = p.hero ? 1024 : boot > 2 ? 640 : 512; c.width = big; c.height = Math.round(big / (p.w / p.h)); var x = c.getContext('2d'), im = p.W.im; x.fillStyle = p.W.color; x.fillRect(0, 0, c.width, c.height); if (im) { var r = im.naturalWidth / im.naturalHeight, tr = c.width / c.height, sw = im.naturalWidth, sh = im.naturalHeight; if (r > tr) sw = sh * tr; else sh = sw / tr; x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height); p.W.im = null; }
          var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); var m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); m.position.set(p.x, p.y, .064); g.add(m); m.userData.work = p.W; hits.push(m); p.mesh = m; seats[p.W.id] = { at: g.localToWorld(new T.Vector3(p.x, p.y, .07)), zi: zi, x: p.x, z: 0, w: p.w, h: p.h + .5, y: p.y - .1, mesh: m };
        });
      }); [fr, mat, lamp, arm].forEach(function (m) { m.frustumCulled = false; scene.add(m); });
      hi = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, k: { value: 0 }, s: { value: new T.Vector2(1, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;uniform vec2 s;varying vec2 u;void main(){vec2 q=abs(u)*s-(s*.5-.34);float e=length(max(q,0.));gl_FragColor=vec4(c*c*k*pow(clamp(1.-e/.34,0.,1.),2.)*.95,1.);\n#include <colorspace_fragment>\n}' })); hi.visible = false; hall.noReflect.push(hi);
    }
    /* ───── 받침 위 모형 ───── */
    function models() {
      ZONES.forEach(function (z, zi) { z.obj.forEach(function (id, s) { var W = by[id], f = w.LOBBY_OBJECTS[id], slot = hall.zones[zi].slots[s]; if (!W || !f) return; var o = f(); o.group.scale.multiplyScalar(.92); slot.top.add(o.group); o.phase = zi * 1.7 + s; anim.push(o); var h = new T.Mesh(new T.CylinderGeometry(.56, .56, 1.9, 8), new T.MeshBasicMaterial({ visible: false })); h.position.y = .95; h.userData = { work: W, obj: true }; slot.base.add(h); hits.push(h); slot.base.updateMatrixWorld(true); seats['o:' + id] = { at: slot.base.localToWorld(new T.Vector3(0, 1.2, 0)), zi: zi, x: slot.x, z: DIM.ped.z, w: 1.5, h: 1.5, y: 1.12, obj: true }; slot.W = W; }); });
    }
    /* ───── 중앙 전시: 유적 10점과 명작 모형 2점(exhibits.js) ───── */
    function exhibits() {
      if (!shows.length) return; exs = w.LOBBY_EXHIBITS({ renderer: renderer, scene: scene, cam: cam, hall: hall, tier: function () { return tier; }, calm: calm, mobile: boot < 3 }); hits = hits.concat(exs.hits); hall.onMirror = exs.mirror; hall.onNight = exs.setNight;
      exs.items.forEach(function (e) { seats[e.id] = { at: e.at, ex: e.st, w: 1.75, h: 1.35, y: DIM.show.h + .3, obj: true }; }); texts.push(function () { exs.write(li, fam('--sans')); }); texts[texts.length - 1](); setTimeout(exs.start, 60);
    }
    /* ───── 벽 글씨와 이름표: 언어를 바꾸면 다시 쓴다 ───── */
    function label(W, H, draw) { var c = d.createElement('canvas'); c.width = W; c.height = H; var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); texts.push(function () { var x = c.getContext('2d'); x.clearRect(0, 0, W, H); draw(x, W, H); tx.needsUpdate = true; }); return tx; }
    function fam(s) { return getComputedStyle(root).getPropertyValue(s).trim(); }
    function fit(x, s, max, size, wt, f) { do { x.font = wt + ' ' + size + 'px ' + f; size -= 1; } while (size > 12 && x.measureText(s).width > max); return size + 1; }
    function signs() {
      ZONES.forEach(function (z, zi) {
        var g = hall.zones[zi].group, tx = label(1024, 176, function (x, W, H) { x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 12; x.fillStyle = '#f7efdc'; fit(x, z.n[li], W - 80, 92, 600, fam('--serif')); x.fillText(z.n[li], W / 2, 104); x.fillStyle = light(z.color); x.font = '600 34px ' + fam('--sans'); x.fillText(t('count', { n: z.works.length }), W / 2, 156); });
        var m = new T.Mesh(new T.PlaneGeometry(5.6, .9625), new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false })); m.position.set(0, 5.62, .03); g.add(m); z.sign = m;
        lay[zi].forEach(function (p) { var wd = p.hero ? 2.7 : Math.min(1.95, Math.max(1.72, p.w)), PW = p.hero ? 768 : 512, PH = p.hero ? 120 : 104, h = wd * PH / PW, q = label(PW, PH, function (x, W, H) { var y = p.W.y ? p.W.y[li] : '', s = p.W.t[li]; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(5,10,22,.66)'; x.beginPath(); x.roundRect(2, 2, W - 4, H - 4, 12); x.fill(); x.fillStyle = '#f7f0de'; fit(x, s, W - 36, p.hero ? 48 : 40, 600, fam('--sans')); x.fillText(s, W / 2, y ? H * .47 : H * .63); if (y) { x.fillStyle = '#e6c27a'; fit(x, y, W - 36, p.hero ? 33 : 30, 500, fam('--sans')); x.fillText(y, W / 2, H * .84); } }); var l = new T.Mesh(new T.PlaneGeometry(wd, h), new T.MeshBasicMaterial({ map: q, transparent: true, toneMapped: false, depthWrite: false })); l.position.set(p.x, p.y - p.h / 2 - (p.hero ? .1 : .06) - h / 2 - .03, .03); g.add(l); hall.noReflect.push(l); p.label = l; });
        hall.zones[zi].slots.forEach(function (s) { if (!s.W) return; var q = label(384, 72, function (x, W, H) { x.fillStyle = '#0a1122'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c9973f'; x.lineWidth = 3; x.strokeRect(3, 3, W - 6, H - 6); x.fillStyle = '#f6e7c2'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s.W.t[li], W - 30, 38, 600, fam('--sans')); x.fillText(s.W.t[li], W / 2, H / 2 + 2); }), l = new T.Mesh(new T.PlaneGeometry(.7, .131), new T.MeshBasicMaterial({ map: q, toneMapped: false })); l.position.set(0, DIM.ped.h - .2, .44); l.rotation.x = -.16; s.base.add(l); hall.noReflect.push(l); s.label = l; });
      }); texts.forEach(function (f) { f(); });
    }

    /* ───── 걷기 ───── */
    var keys = {}, joy = { x: 0, y: 0, id: null }, touchy = mobile && matchMedia('(pointer:coarse)').matches, zoneNow = -1, hover = null, W0 = 0, H0 = 0, info = { calls: 0, tris: 0 };
    var KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
    function clampPos(p) {
      var i, q, m; for (i = 0; i < 6; i++) { q = hall.zones[i].dir; m = p.x * q.x + p.z * q.z - (DIM.A - .95); if (m > 0) { p.x -= q.x * m; p.z -= q.z * m; } } for (i = 0; i < 6; i++) { var a = (i + .5) * PI / 3, sx = Math.sin(a), sz = Math.cos(a); m = p.x * sx + p.z * sz - (DIM.caseD - 1.15); if (m > 0) { p.x -= sx * m; p.z -= sz * m; } }
      function out(cx, cz, r) { var dx = p.x - cx, dz = p.z - cz, l = Math.hypot(dx, dz); if (l < r) { if (l < 1e-4) { dx = 1; l = 1; } p.x = cx + dx / l * r; p.z = cz + dz / l * r; } } out(0, 0, DIM.dais + .35); obst.forEach(function (o) { out(o[0], o[1], o[2]); }); return p;
    }
    var obst = []; function obstacles() { obst = []; hall.zones.forEach(function (z) { z.slots.forEach(function (s) { var v = s.base.getWorldPosition(new T.Vector3()); obst.push([v.x, v.z, .8]); }); }); var g = hall.desk.group.position; obst.push([g.x, g.z, .95]); if (exs) hall.stands.forEach(function (s) { obst.push([s.x, s.z, 1.3]); }); }
    function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
    /* 목적지까지의 길. 가운데 단을 지나면 바깥으로 돌아간다 */
    function path(a, b) {
      var R = DIM.dais + 1.35, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, k = L2 ? Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / L2)) : 0, cx = a.x + dx * k, cz = a.z + dz * k, P = [new T.Vector3(a.x, 0, a.z)], n; if (Math.hypot(cx, cz) < R) { var a0 = Math.atan2(a.x, a.z), da = wrap(Math.atan2(b.x, b.z) - a0), st = Math.max(1, Math.round(Math.abs(da) / .7)), ra = Math.max(R, Math.hypot(a.x, a.z)), rb = Math.max(R, Math.hypot(b.x, b.z)); for (n = 1; n < st; n++) { var f = n / st, r = R + .5 + (Math.max(0, (f < .5 ? ra : rb) - R - .5)) * Math.pow(Math.abs(f * 2 - 1), 2) * .7; P.push(new T.Vector3(Math.sin(a0 + da * f) * r, 0, Math.cos(a0 + da * f) * r)); } } P.push(new T.Vector3(b.x, 0, b.z)); return exs ? around(P) : P;
    }
    /* 길목에 전시대가 있으면 그 옆으로 비켜 가는 점을 하나 넣는다 */
    function around(P) {
      for (var n = 0, k = 0; n < P.length - 1 && k < 8; n++) { var a = P[n], b = P[n + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, hit = null, best = 2; if (L < .01) continue; hall.stands.forEach(function (s) { var t = ((s.x - a.x) * dx + (s.z - a.z) * dz) / L; if (t <= .02 || t >= .98) return; var ox = a.x + dx * t - s.x, oz = a.z + dz * t - s.z, q = Math.hypot(ox, oz); if (q < 1.42 && t < best) { best = t; hit = { s: s, x: ox, z: oz, q: q }; } }); if (!hit) continue; if (hit.q < .05) { hit.x = -dz; hit.z = dx; hit.q = Math.sqrt(L); } P.splice(n + 1, 0, new T.Vector3(hit.s.x + hit.x / hit.q * 1.62, 0, hit.s.z + hit.z / hit.q * 1.62)); k++; }
      return P;
    }
    function travel(b, ty, tp, slow, done) {
      clampPos(b); var P = path(px, b), c = P.length > 2 ? new T.CatmullRomCurve3(P, false, 'centripetal') : new T.LineCurve3(P[0], P[1]), L = c.getLength(); if (ty === null) ty = yaw; if (tp === null) tp = pitch; vel.x = vel.z = 0;
      if (calm || L < .02 && Math.abs(wrap(ty - yaw)) < .01) { px.x = b.x; px.z = b.z; yaw = ty; pitch = tp; go = null; if (done) done(); return; }
      go = { c: c, t: 0, T: Math.min(4.2, Math.max(.75, L / (slow ? 3.6 : 5.6) + .35)), y0: yaw, dy: wrap(ty - yaw), p0: pitch, dp: tp - pitch, done: done, still: L < .02 };
    }
    /* 작품을 바라보는 자리: 카드가 가리는 만큼 뺀 화면에 포스터가 들어오는 거리 */
    function seat(s, carded) {
      if (s.ex) { var F = free(carded), tv = Math.tan(cam.fov * PI / 360), R = Math.min(4.6, Math.max(2.15, s.h / 2 / (tv * F.h) * 1.16 + .35, s.w / 2 / (tv * cam.aspect * F.w) * 1.06 + .35)), P = clampPos({ x: s.ex.x + Math.sin(s.ex.rot) * R, z: s.ex.z + Math.cos(s.ex.rot) * R }); return { p: P, yaw: Math.atan2(P.x - s.ex.x, P.z - s.ex.z), ey: 1.66, pitch: Math.atan2(s.y - 1.66, Math.hypot(P.x - s.ex.x, P.z - s.ex.z)) }; }
      var f = free(carded), vf = Math.tan(cam.fov * PI / 360), dv = s.h / 2 / (vf * f.h) * 1.16, dh = s.w / 2 / (vf * cam.aspect * f.w) * 1.13, D = Math.min(8.5, Math.max(s.obj ? 1.9 : 2.3, dv, dh)), ey = s.obj ? EYE : Math.max(EYE, Math.min(3.1, s.y - .55)), z = hall.zones[s.zi], v = z.group.localToWorld(new T.Vector3(s.x, 0, s.z + D)), p = clampPos({ x: v.x, z: v.z }), to = z.group.localToWorld(new T.Vector3(s.x, s.y, s.z)); return { p: p, yaw: Math.atan2(p.x - to.x, p.z - to.z), ey: ey, pitch: Math.atan2(to.y - ey, Math.hypot(p.x - to.x, p.z - to.z)) };
    }
    function free(on) { var c = $('card'); if (!on || c.hidden) return { w: 1, h: .86, x: 0, y: 0 }; var r = c.getBoundingClientRect(); if (r.width > W0 * .7) { var top = 92, h = r.top - top; return { w: 1, h: Math.max(.25, h / H0), x: 0, y: (H0 - (r.top + top)) / 2 }; } return { w: Math.max(.35, r.left / W0), h: .86, x: (W0 - r.left) / 2, y: 0 }; }
    function goZone(i) { close(); var z = hall.zones[i], D = cam.aspect < 1 ? 8 : Math.min(9.6, 7.1 / (Math.tan(cam.fov * PI / 360) * cam.aspect) + .4), v = z.group.localToWorld(new T.Vector3(0, 0, D)); travel({ x: v.x, z: v.z }, i * PI / 3 + PI, .11, false); }
    function place(id) { obstacles(); if (id && by[id] && (exs || !by[id].ex)) { open(by[id], false, true); return; } var r0 = exs && cam.aspect < 1 ? 14.3 : 12.6; /* 세로 화면은 한 걸음 물러나 입구의 두 점이 함께 보인다 */ px.x = -Math.sin(PI / 6) * r0; px.z = -Math.cos(PI / 6) * r0; yaw = PI + PI / 6; pitch = .05; }

    /* ───── 카드 ───── */
    function open(W, obj, jump) {
      cur = W; if (!W.ex) seen[W.id] = 1; if (exs) exs.sel = W.ex ? W.id : null; var c = $('card'); root.style.setProperty('--zc', W.color); root.style.setProperty('--za', light(W.color)); fillCard(); $('cI').src = pic(W); var was = c.hidden; c.hidden = false; root.classList.add('carded'); hideSay(); sub(); if (was && !jump) $($('cO').hidden ? 'cX' : 'cO').focus({ preventScroll: true });
      var f = free(true); off.tx = f.x; off.ty = f.y; var s = seats[obj && !W.ex ? 'o:' + W.id : W.id], q = seat(s, true); eyeT = q.ey; travel(q.p, q.yaw, q.pitch, false); if (jump) { px.x = q.p.x; px.z = q.p.z; yaw = q.yaw; pitch = q.pitch; go = null; eye = eyeT; off.x = off.tx; off.y = off.ty; } glow(s.obj ? null : W); if (Object.keys(seen).length === works.length && !open.done) { open.done = 1; boost = 1; say(t('all', { n: works.length }), 6000); }
    }
    function fillCard() { if (!cur) return; var W = cur, o = $('cO'); $('cT').textContent = W.t[li]; $('cD').textContent = W.d[li]; $('cY').textContent = W.y ? W.y[li] : ''; $('cZ').children[1].textContent = W.ex ? W.k[li] : ZONES[W.zone].n[li]; o.textContent = t('open'); o.hidden = W.ex && !W.h; if (o.hidden) o.removeAttribute('href'); else o.href = href(W); [['cP', 'prev'], ['cN', 'next']].forEach(function (a) { var s = t(a[1] + (W.ex ? 'X' : '')); $(a[0]).setAttribute('aria-label', s); $(a[0]).title = s; }); if (IN) { o.target = '_blank'; o.rel = 'noopener noreferrer'; } }
    function close() { var c = $('card'); if (c.hidden) return; var had = c.contains(d.activeElement); c.hidden = true; cur = null; if (exs) exs.sel = null; eyeT = EYE; root.classList.remove('carded'); off.tx = off.ty = 0; glow(null); if (had) canvas.focus({ preventScroll: true }); }
    function step(n) { var L = cur.ex ? shows : works, i = L.indexOf(cur); open(L[(i + n + L.length) % L.length], !!cur.ex); }
    function glow(W) { hover = W; if (!W) { hi.userData.on = false; return; } var s = seats[W.id], m = s.mesh; if (hi.parent !== m.parent) m.parent.add(hi); hi.position.set(m.position.x, m.position.y, .02); var gw = s.w + .9, gh = m.geometry.parameters.height + .9; hi.scale.set(gw, gh, 1); hi.material.uniforms.s.value.set(gw, gh); hi.material.uniforms.c.value.set(light(W.color)); hi.visible = true; hi.userData.on = true; }
    function wireDialogs() {
      $('cX').onclick = close; $('cP').onclick = function () { step(-1); }; $('cN').onclick = function () { step(1); }; $('lX').onclick = closeList; $('list').addEventListener('click', function (e) { if (e.target === this) closeList(); });
      addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!$('list').hidden && !root.classList.contains('nogl')) { closeList(); e.stopPropagation(); } else if (!$('card').hidden) { close(); e.stopPropagation(); } });
    }
    /* ───── 작품 목록 ───── 3D 를 쓰기 어려운 분도 모든 작품을 연다 */
    function openList(direct) {
      var b = $('lB'); b.textContent = ''; $('lT').textContent = t('list') + ' ' + works.length; ZONES.concat(!direct && exs ? [{ color: shows[0].color, n: TX.ex, works: shows }] : []).forEach(function (z) { var s = d.createElement('section'), h = d.createElement('h3'), u = d.createElement('ul'); s.className = 'lz'; s.style.setProperty('--c', z.color); s.style.setProperty('--a', light(z.color)); h.appendChild(d.createElement('i')); h.appendChild(d.createTextNode(z.n[li])); s.appendChild(h); z.works.forEach(function (W) { var l = d.createElement('li'), a = d.createElement(direct ? 'a' : 'button'), im = new Image(), x = d.createElement('div'), tb = d.createElement('b'), y = d.createElement('span'); if (direct) { a.href = href(W); if (IN) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } } else { a.type = 'button'; a.onclick = function () { closeList(); open(W); }; } im.alt = ''; im.loading = 'lazy'; im.src = pic(W); tb.textContent = W.t[li]; y.textContent = W.y ? W.y[li] : ''; x.appendChild(tb); x.appendChild(y); a.appendChild(im); a.appendChild(x); l.appendChild(a); u.appendChild(l); }); s.appendChild(u); b.appendChild(s); });
      close(); $('list').hidden = false; if (!direct) $('lX').focus({ preventScroll: true });
    }
    function closeList() { if (root.classList.contains('nogl')) return; var l = $('list'); if (l.hidden) return; l.hidden = true; canvas.focus({ preventScroll: true }); }

    /* ───── 구역 칩, 제목, 안내 ───── */
    function zonesUI() { var n = $('zones'); ZONES.forEach(function (z, i) { var b = d.createElement('button'); b.type = 'button'; b.style.setProperty('--c', z.color); b.setAttribute('aria-pressed', 'false'); b.appendChild(d.createElement('i')); b.appendChild(d.createElement('span')); b.onclick = function () { goZone(i); }; n.appendChild(b); z.chip = b; }); }
    function sub() { $('sub').textContent = t('seen', { n: works.length, k: Object.keys(seen).length }); }
    function words() { d.title = t('title') + ' — ' + (li ? 'Usan Note' : '우산노트'); $('h1').textContent = t('title'); sub(); $('home').setAttribute('aria-label', t('home')); $('home').title = t('home'); if (IN) { $('home').href = BASE; $('home').target = '_blank'; $('home').rel = 'noopener noreferrer'; } $('zones').setAttribute('aria-label', t('zones')); canvas.setAttribute('aria-label', t('scene')); ZONES.forEach(function (z) { z.chip.lastChild.textContent = z.n[li]; }); [['cX', 'close'], ['lX', 'close'], ['cP', 'prev'], ['cN', 'next']].forEach(function (a) { $(a[0]).setAttribute('aria-label', t(a[1])); $(a[0]).title = t(a[1]); }); fillCard(); }
    function setLang(l) { lang = l; li = LANGS.indexOf(l); root.lang = l; store('usan_lang', l); var q = new URLSearchParams(location.search); q.set('lang', l); try { history.replaceState(history.state, '', location.pathname + '?' + q + location.hash); } catch (e) { } words(); panel(); if (renderer) texts.forEach(function (f) { f(); }); }
    var sayT = 0, sayK = ''; function say(s, ms, k) { if (CLEAN) return; var h = $('hint'); h.textContent = s; h.hidden = false; h.classList.remove('out'); sayK = k || ''; clearTimeout(sayT); sayT = setTimeout(hideSay, ms || 3200); }
    function hideSay() { var h = $('hint'); if (h.hidden) return; h.classList.add('out'); clearTimeout(sayT); sayT = setTimeout(function () { h.hidden = true; }, 520); }
    function setNight(v, quiet) { night = !!v; if (calm) { nk = night ? 1 : 0; if (hall) hall.setNight(nk); } panel(); if (night && !quiet) say(t('hintN'), 2600); }
    function surprise() { var a = works.filter(function (W) { return !seen[W.id]; }); if (!a.length) a = works; var W = a[Math.floor(Math.random() * a.length)]; close(); boost = 1; say(t('hintG'), 2600); setTimeout(function () { open(W); }, calm ? 0 : 1100); }

    /* ───── ⚙ 패널(공용 USN_GEAR) ───── */
    var pan; function gear() { if (CLEAN || !w.USN_GEAR || pan) return; pan = d.createElement('div'); pan.className = 'lb-pan'; panel(); hud = w.USN_GEAR({ host: d.body, panel: pan, outside: true, find: !IN }); hud.show(); }
    function panel() {
      if (!pan) return; pan.textContent = ''; function row(c) { var r = d.createElement('div'); r.className = 'lb-row' + (c ? ' ' + c : ''); pan.appendChild(r); return r; } function btn(s, on, f) { var b = d.createElement('button'); b.type = 'button'; b.textContent = s; if (on !== null) b.setAttribute('aria-pressed', String(on)); b.onclick = f; return b; } function bold(s, sm) { var x = d.createElement('div'), b = d.createElement('b'); b.textContent = s; x.appendChild(b); if (sm) { var q = d.createElement('small'); q.textContent = sm; x.appendChild(q); } return x; }
      var r, s; if (renderer) { r = row(); r.appendChild(bold(t('night'), t('nightS'))); s = btn('', null, function () { setNight(!night); }); s.className = 'lb-sw'; s.id = 'nightSw'; s.setAttribute('role', 'switch'); s.setAttribute('aria-checked', String(night)); s.setAttribute('aria-label', t('night')); r.appendChild(s); }
      function goRow(k, f) { var b = btn(t(k), null, function () { if (hud) hud.fold(); f(); }); b.className = 'lb-go'; b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'); pan.appendChild(b); } if (renderer) { goRow('list', function () { openList(false); }); goRow('spin', surprise); if (d.fullscreenEnabled) goRow('full', function () { if (d.fullscreenElement) d.exitFullscreen(); else root.requestFullscreen().catch(function () { }); });
        r = row('lb-col'); r.appendChild(bold(t('gfx'))); s = d.createElement('div'); s.className = 'lb-seg'; ['auto', 'ultra', 'std', 'eco'].forEach(function (g) { s.appendChild(btn(t(g), gfx === g, function () { gfx = g; setTier(GF[g] || (mobile ? 2 : 3)); panel(); })); }); r.appendChild(s); }
      r = row('lb-col'); r.appendChild(bold(t('lang'))); s = d.createElement('div'); s.className = 'lb-seg'; ['한국어', 'English', '日本語', '繁體中文', '简体中文'].forEach(function (n, i) { var b = btn(n, li === i, function () { setLang(LANGS[i]); }); b.lang = LANGS[i]; s.appendChild(b); }); r.appendChild(s);
    }
    function sign() { var u = d.querySelector('.usn-wm .usn-umb'); d.querySelector('.usn-wm').style.fontSize = (innerWidth >= 900 ? 15 : 13) + 'px'; if (w.UsanLogoLive) w.UsanLogoLive.mount(u, { bare: true }); }

    /* ───── 입력 ───── */
    function input() {
      var ray = new T.Raycaster(), nd = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), ptr = {}, V = new T.Vector3();
      function pick(x, y) { nd.set(x / W0 * 2 - 1, 1 - y / H0 * 2); cam.updateMatrixWorld(); ray.setFromCamera(nd, cam); var h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData : null; }
      function stop() { if (go) go = null; }
      canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button) return; if (e.pointerType === 'touch') showStick(); ptr[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), m: false }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
      canvas.addEventListener('pointermove', function (e) {
        var p = ptr[e.pointerId]; if (!p) { if (e.pointerType === 'mouse') { var h = pick(e.clientX, e.clientY); canvas.classList.toggle('hit', !!h); if (!cur) glow(h && h.work && !h.obj ? h.work : null); } return; }
        if (!p.m && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 9 : 5)) { p.m = true; stop(); canvas.classList.add('drag'); if (sayK === 'walk') hideSay(); } if (p.m) { var k = cam.fov * PI / 180 / H0 * (e.pointerType === 'touch' ? 1.55 : 1.15); yaw += (e.clientX - p.x) * k; pitch = Math.max(-1.05, Math.min(1.2, pitch + (e.clientY - p.y) * k)); } p.x = e.clientX; p.y = e.clientY;
      });
      function up(e) { var p = ptr[e.pointerId]; if (!p) return; delete ptr[e.pointerId]; canvas.classList.remove('drag'); if (e.type !== 'pointerup' || p.m || performance.now() - p.t > 600) return; tap(e.clientX, e.clientY); }
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      function tap(x, y) { var h = pick(x, y); if (h) { if (h.work) open(h.work, h.obj); else if (h.light) setNight(!night); else if (h.globe) surprise(); return; } if (cur) { close(); return; } var v = ray.ray.intersectPlane(ground, V); if (v && Math.hypot(v.x, v.z) < 19) { travel({ x: v.x, z: v.z }, null, null, true); mark(v); if (sayK === 'walk') hideSay(); } }
      canvas.addEventListener('wheel', function (e) { e.preventDefault(); if (cur) return; stop(); var s = Math.max(-1, Math.min(1, -e.deltaY / 100)) * 1.5; vel.x += -Math.sin(yaw) * s; vel.z += -Math.cos(yaw) * s; }, { passive: false });
      addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return; var tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,[contenteditable],dialog,#list,.usn-gear')) return; if (d.querySelector('dialog[open]') || !$('list').hidden) return;
        if (cur && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { step(e.code === 'ArrowRight' ? 1 : -1); e.preventDefault(); return; } var k = KEY[e.code]; if (k) { if (k !== 'run') { if (cur) close(); stop(); if (sayK === 'walk') hideSay(); } keys[k] = 1; if (/^Arrow/.test(e.code)) e.preventDefault(); return; }
        if (e.repeat) return; if (e.code === 'KeyL') setNight(!night); else if (e.code === 'Enter' && tg === canvas) { var h = pick(W0 / 2, H0 / 2) || nearest(); if (h) { if (h.work) open(h.work, h.obj); else if (h.light) setNight(!night); else surprise(); } } else if (/^Digit[1-6]$/.test(e.code)) goZone(+e.code.slice(5) - 1);
      }); function nearest() { var b = null, m = 7, id; for (id in seats) { var s = seats[id]; if (s.obj && !s.ex) continue; var q = s.at.clone().project(cam), r = Math.hypot(s.at.x - px.x, s.at.z - px.z) + Math.abs(q.x) * 4; if (q.z < 1 && Math.abs(q.x) < .9 && r < m) { m = r; b = { work: by[id], obj: !!s.ex }; } } return b; }
      addEventListener('keyup', function (e) { var k = KEY[e.code]; if (k) keys[k] = 0; }); addEventListener('blur', function () { keys = {}; });
      /* 조이스틱 */
      var st = $('stick'), kn = st.firstElementChild; function showStick() { if (!CLEAN && st.hidden) { st.hidden = false; touchy = true; } } if (touchy) showStick();
      function jm(e) { var r = st.getBoundingClientRect(), R = r.width * .36, x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, l = Math.hypot(x, y), q = l > R ? R / l : 1; x *= q; y *= q; kn.style.transform = 'translate(' + x + 'px,' + y + 'px)'; var m = Math.min(1, l / R), z = m < .12 ? 0 : (m - .12) / .88; joy.x = l ? x / R / Math.max(.001, Math.min(1, l / R)) * z : 0; joy.y = l ? y / R / Math.max(.001, Math.min(1, l / R)) * z : 0; }
      st.addEventListener('pointerdown', function (e) { if (joy.id !== null) return; joy.id = e.pointerId; st.setPointerCapture(e.pointerId); stop(); if (sayK === 'walk') hideSay(); jm(e); e.preventDefault(); }); st.addEventListener('pointermove', function (e) { if (e.pointerId === joy.id) jm(e); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { st.addEventListener(n, function (e) { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; kn.style.transform = ''; }); });
      d.addEventListener('visibilitychange', function () { if (d.hidden) { running = false; keys = {}; } else if (!running) { running = true; last = 0; requestAnimationFrame(loop); } });
      running = true; requestAnimationFrame(loop);
    }
    /* 바닥을 누른 자리의 금빛 고리 */
    var ping; function mark(v) { if (!ping) { ping = new T.Mesh(new T.RingGeometry(.2, .24, 40), new T.MeshBasicMaterial({ color: '#ffd27a', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); ping.rotation.x = -PI / 2; scene.add(ping); hall.noReflect.push(ping); } var p = clampPos({ x: v.x, z: v.z }); ping.position.set(p.x, .012, p.z); ping.userData.t = 1; ping.visible = true; }

    /* ───── 성능 표시(?perf=1) ───── 1초마다 센 장수, 한 장에 걸린 시간, 바닥 반사까지 더한 삼각형과 드로우콜, 전시품 단계 */
    var pf = { n: 0, t: 0, el: null }; function perf(now) {
      if (!pf.el) { pf.el = d.createElement('p'); pf.el.id = 'perf'; d.body.appendChild(pf.el); pf.t = now; } pf.n++; if (now - pf.t < 500 && pf.el.textContent) return; var q = [0, 0, 0], s = Math.max(1, now - pf.t); if (exs) exs.items.forEach(function (e) { if (e.cur >= 0) q[e.cur]++; });
      pf.el.textContent = t('perf', { f: Math.round(pf.n * 1000 / s), m: (s / pf.n).toFixed(1), t: info.tris.toLocaleString('en-US'), c: info.calls, a: q[0], b: q[1], d: q[2] }); pf.n = 0; pf.t = now;
    }
    /* ───── 그리기 ───── */
    var running = false, last = 0, time = 0, avg = 16, cnt = 0, slow = 0;
    function dpr() { return Math.min(devicePixelRatio || 1, [0, 1, 1.25, 1.5][tier]); }
    function setTier(n) { tier = Math.max(1, Math.min(3, n)); resize(true); avg = 16; cnt = 0; slow = 0; }
    function resize(f) { var W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight; if (f !== true && W === W0 && H === H0) return; W0 = W; H0 = H; renderer.setPixelRatio(dpr()); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = cam.aspect < .8 ? 74 : cam.aspect < 1.2 ? 66 : 56; var q = tier > 2 ? .55 : .36; hall.sizeReflect(W * dpr() * q, H * dpr() * q); hall.dotMat.uniforms.px.value = H * dpr() / (2 * Math.tan(cam.fov * PI / 360)); if (cur) { var s = free(true); off.tx = s.x; off.ty = s.y; var z = seat(seats[cur.id], true); if (!go) { px.x = z.p.x; px.z = z.p.z; yaw = z.yaw; pitch = z.pitch; eyeT = z.ey; } } var u = d.querySelector('.usn-wm'); if (u) u.style.fontSize = (W >= 900 ? 15 : 13) + 'px'; }
    function loop(now) { if (!running) return; requestAnimationFrame(loop); frame(now); }
    function frame(now) {
      var raw = last ? Math.max(0, now - last) : 16, dt = Math.min(.1, raw / 1000); last = now; time += dt;
      /* 자동 화질: 느리면 한 단계씩 낮춘다 */
      if (raw < 500) { avg += (raw - avg) * .06; if (++cnt > 70 && gfx === 'auto' && tier > 1) { if (avg > 34) { if (++slow > 40) setTier(tier - 1); } else slow = 0; } }
      if (go) { go.t += dt / go.T; var k = Math.min(1, go.t), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, v = go.still ? null : go.c.getPointAt(e); if (v) { px.x = v.x; px.z = v.z; } var ey = Math.min(1, e * 1.08); yaw = go.y0 + go.dy * ey; pitch = go.p0 + go.dp * ey; if (k >= 1) { var D = go.done; go = null; if (D) D(); } }
      else {
        var f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - joy.y, s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + joy.x, m = Math.hypot(f, s), sp = keys.run ? 6.2 : 3.7; if (m > 1) { f /= m; s /= m; } if (keys.tl) yaw += dt * 1.7; if (keys.tr) yaw -= dt * 1.7; var sn = Math.sin(yaw), cs = Math.cos(yaw), ax = (-sn * f + cs * s) * sp, az = (-cs * f - sn * s) * sp, q = 1 - Math.exp(-dt * 9); vel.x += (ax - vel.x) * q; vel.z += (az - vel.z) * q; if (Math.hypot(vel.x, vel.z) > .002) { px.x += vel.x * dt; px.z += vel.z * dt; clampPos(px); }
      }
      var sp2 = go && !go.still ? 2 : Math.hypot(vel.x, vel.z), bob = calm ? 0 : Math.min(1, sp2 / 3.5); frame.b = (frame.b || 0) + (bob - (frame.b || 0)) * .1; frame.p = (frame.p || 0) + dt * 9.5 * bob; eye += (eyeT - eye) * (calm ? 1 : 1 - Math.exp(-dt * 2.6)); cam.position.set(px.x, eye + Math.sin(frame.p) * .022 * frame.b, px.z); cam.rotation.set(pitch, yaw, 0);
      var oq = calm ? 1 : 1 - Math.exp(-dt * 6); off.x += (off.tx - off.x) * oq; off.y += (off.ty - off.y) * oq; if (Math.abs(off.x) + Math.abs(off.y) > .3) cam.setViewOffset(W0, H0, off.x, off.y, W0, H0); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      var nt = night ? 1 : 0; if (nk !== nt) { nk += Math.sign(nt - nk) * Math.min(Math.abs(nt - nk), dt / 1.6); hall.setNight(nk * nk * (3 - 2 * nk)); }
      boost *= Math.exp(-dt * 1.5); hall.tick(time, dt, boost); if (exs) exs.tick(time, dt); anim.forEach(function (o) { if (o.spin && !calm) o.group.rotation.y += dt * o.spin; if (o.tick) o.tick(calm ? 2 + o.phase : time + o.phase, calm ? 0 : dt, nk); });
      var b = nk * .36; lay.forEach(function (L) { L.forEach(function (p) { var on = hover === p.W, g = (on ? 1.06 : .97) - b * (on ? .25 : 1); p.mesh.material.color.setRGB(g, g * (1 - .05 * nk), g * (1 - .16 * nk)); }); }); if (hall.picLamp) hall.picLamp.material.color.setRGB(.35 + 1.5 * nk, .3 + .95 * nk, .22 + .32 * nk);
      if (hi.visible) { var hu = hi.material.uniforms.k; hu.value += ((hi.userData.on ? cur ? .24 : 1 : 0) - hu.value) * .14; if (!hi.userData.on && hu.value < .01) hi.visible = false; } if (ping && ping.visible) { ping.userData.t -= dt * 1.1; var pt = Math.max(0, ping.userData.t); ping.scale.setScalar(1 + (1 - pt) * 1.6); ping.material.opacity = pt; if (!pt) ping.visible = false; }
      /* 지금 바라보는 구역 */
      if (cnt % 8 === 0) { var fx = -Math.sin(yaw), fz = -Math.cos(yaw), best = 1e9, bi = 0; hall.zones.forEach(function (z, i) { var c = fx * z.dir.x + fz * z.dir.z; if (c > .01) { var l = (DIM.A - px.x * z.dir.x - px.z * z.dir.z) / c; if (l < best) { best = l; bi = i; } } }); if (bi !== zoneNow) { zoneNow = bi; ZONES.forEach(function (z, i) { z.chip.setAttribute('aria-pressed', String(i === bi)); }); var n = $('zones'), ch = ZONES[bi].chip; if (n.scrollWidth > n.clientWidth) n.scrollTo({ left: ch.offsetLeft - (n.clientWidth - ch.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); } }
      renderer.info.reset(); hall.reflect(renderer, cam, tier > 1); renderer.render(scene, cam); info.calls = renderer.info.render.calls; info.tris = renderer.info.render.triangles; if (PERF) perf(now, raw);
    }
  }
})();
