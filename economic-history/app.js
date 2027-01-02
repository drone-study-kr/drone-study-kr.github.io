/* 세계 경제사 지도 · 시대 일곱과 장면을 연도 차례로 잇는다. 연도 축 ↔ 지구본의 흐름선 ↔ 글이 함께 움직인다
   글 · 값 · 좌표 · 출처는 data/ 에서만 읽는다(뜻은 SPEC.md, 검사는 tools/check_data.py). 이 파일에는 화면 문구만 적는다
   상태는 둘이다: S.i(장면, -1 = 첫 화면) · S.cp(고른 초크포인트). 무엇을 눌러도 render() 하나가 모두 다시 그린다
   주소: ?scene=1…33 · ?point=suez|hormuz|malacca|panama · ?lang= · ?clean=1(촬영 화면)
   지구본은 one-earth/globe.js, 돈의 권력 지도와 유가 편의 자료는 money.json · oil.json(tools/build_links.py)으로 읽고 고치지 않는다 */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement, $ = function (i) { return d.getElementById(i); }, QS = new URLSearchParams(location.search), CLEAN = QS.get('clean') === '1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function norm(x) { x = String(x || '').replace(/_/g, '-').toLowerCase(); if (/^zh/.test(x)) return /tw|hk|mo|hant/.test(x) ? 'zh-TW' : 'zh-CN'; x = x.slice(0, 2); return LANGS.indexOf(x) >= 0 ? x : ''; }
  var lang = norm(QS.get('lang')) || norm(store('usan_lang')) || norm(navigator.language) || 'en', li = LANGS.indexOf(lang); root.lang = lang; if (CLEAN) root.classList.add('clean');

  /* ───── 화면 문구 ───── */
  var TX = {
    sub: ['자료 기준 {d}', 'Data as of {d}', '資料基準日 {d}', '資料截至 {d}', '数据截至 {d}'], est: ['[추정]', '[Estimate]', '[推定]', '[推定]', '[推定]'], start: ['처음', 'Start', '最初', '開頭', '开头'],
    goods: ['상품', 'Goods', '商品', '商品', '商品'], money: ['은과 통화', 'Silver and money', '銀と通貨', '白銀與貨幣', '白银与货币'], rail: ['철도', 'Railway', '鉄道', '鐵路', '铁路'], crisis: ['위기가 번진 차례', 'Order the crisis spread', '危機が広がった順', '危機蔓延順序', '危机蔓延顺序'], oil: ['석유', 'Oil', '石油', '石油', '石油'], old: ['돌아가는 길', 'The long way around', '遠回りの道', '繞行路線', '绕行路线'], pmoney: ['돈의 권력 지도에도 나오는 곳', 'Also on the money map', 'お金の権力マップにも出る場所', '金錢權力地圖也有的地點', '金钱权力地图也有的地点'],
    eras: ['시대', 'Periods', '時代', '時代', '时代'], cps: ['초크포인트', 'Chokepoints', 'チョークポイント', '航運咽喉', '航运咽喉'], scene: ['장면 {n}', 'Scene {n}', '場面{n}', '場景 {n}', '场景 {n}'],
    play: ['재생', 'Play', '再生', '播放', '播放'], pause: ['일시정지', 'Pause', '一時停止', '暫停', '暂停'], prev: ['이전 장면', 'Previous scene', '前の場面', '上一個場景', '上一个场景'], next: ['다음 장면', 'Next scene', '次の場面', '下一個場景', '下一个场景'],
    more: ['돈의 권력 지도에서 이어 보기', 'Continue on the money map', 'お金の権力マップで続きを見る', '在金錢權力地圖繼續看', '在金钱权力地图继续看'], cpgo: ['길목 자세히 보기', 'About this chokepoint', 'この要所を詳しく', '詳看此咽喉', '详看此咽喉'], seen: ['이 길목이 나오는 장면', 'Scenes with this chokepoint', 'この要所が出る場面', '出現此咽喉的場景', '出现此咽喉的场景'], back: ['연표로 돌아가기', 'Back to the timeline', '年表に戻る', '返回年表', '返回年表'],
    flow: ['석유 통행량, 하루 100만 배럴', 'Oil flow, million barrels a day', '石油の通過量、日量100万バレル', '石油通行量，每日百萬桶', '石油通行量，每天百万桶'],
    flowN: ['EIA의 추정값이다. 빗금은 자주 고쳐지는 2026년 값이고, 2025년 상반기까지와 그 뒤는 발표한 때가 다르다.', 'EIA estimates. Hatched bars are 2026 values, which are often revised. Values up to the first half of 2025 and those after come from different releases.', 'EIAの推定値。斜線はたびたび改訂される2026年の値で、2025年上半期までとその後は発表時期が異なる。', 'EIA 的估計值。斜線為經常修正的 2026 年數值；2025 年上半年以前與之後的數值來自不同時間的發布。', 'EIA 的估计值。斜线为经常修正的 2026 年数值；2025 年上半年以前与之后的数值来自不同时间的发布。'],
    flowP: ['EIA의 추정값이다. 회계연도는 전해 10월부터 그해 9월까지다.', 'EIA estimates. Fiscal years run from October of the year before to September.', 'EIAの推定値。会計年度は前年10月から当年9月まで。', 'EIA 的估計值。會計年度為前一年 10 月至當年 9 月。', 'EIA 的估计值。财政年度为前一年 10 月至当年 9 月。'],
    bars: ['네 길목의 석유 통행량, 하루 100만 배럴', 'Oil flow at the four chokepoints, million barrels a day', '四つの要所の石油通過量、日量100万バレル', '四處咽喉的石油通行量，每日百萬桶', '四处咽喉的石油通行量，每天百万桶'], barsN: ['2025년 상반기 값이고, 파나마만 2025 회계연도 값이다. 수에즈는 수메드 송유관을 더했다.', 'First half of 2025, except Panama, which is fiscal year 2025. Suez includes the SUMED pipeline.', '2025年上半期の値で、パナマだけ2025会計年度の値。スエズはSUMEDパイプラインを含む。', '2025 年上半年數值，唯巴拿馬為 2025 會計年度。蘇伊士含 SUMED 輸油管。', '2025 年上半年数值，唯巴拿马为 2025 财政年度。苏伊士含 SUMED 输油管。'],
    src: ['출처와 자료', 'Sources and data', '出典と資料', '來源與資料', '来源与数据'], rule: ['[추정]을 붙이는 기준', 'When [Estimate] is used', '[推定]を付ける基準', '標示 [推定] 的準則', '标示 [推定] 的准则'], list: ['출처', 'Sources', '出典', '來源', '来源'], read: ['읽은 날 {d}', 'Read on {d}', '閲覧日 {d}', '查閱日期 {d}', '查阅日期 {d}'], via: ['받은 곳', 'via', '入手先', '取自', '取自'], self: ['이 지도에서 잰 값', 'Measured on this map', 'この地図で測った値', '於本地圖量得', '在本地图量得'], selfN: ['data/routes.json의 선을 지구 반지름 6,371km의 공 위에서 잰 길이. 실제 항해 거리와 다르다.', 'Length of the lines in data/routes.json on a sphere of radius 6,371 km. Actual sailing distances differ.', 'data/routes.jsonの線を半径6,371kmの球面で測った長さ。実際の航海距離とは異なる。', '將 data/routes.json 的路線在半徑 6,371 公里的球面上量得的長度，與實際航程不同。', '将 data/routes.json 的路线在半径 6,371 公里的球面上量得的长度，与实际航程不同。'],
    home: ['우산노트 홈으로', 'Back to Usan Note', 'Usan Note のホームへ', '回到 Usan Note 首頁', '返回 Usan Note 首页'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
    globe: ['3D 지구본. 방향키로 돌리고 + 와 - 로 확대합니다', '3D globe. Use the arrow keys to turn and + or - to zoom', '3D地球儀。矢印キーで回し、+ と - で拡大します', '3D 地球儀。用方向鍵旋轉，按 + 或 - 縮放', '3D 地球仪。用方向键旋转，按 + 或 - 缩放'], axis: ['연도 축. 왼쪽과 오른쪽 방향키로 장면을 옮깁니다', 'Year axis. Use the left and right arrow keys to change scenes', '年の軸。左右の矢印キーで場面を移ります', '年份軸。用左右方向鍵切換場景', '年份轴。用左右方向键切换场景'],
    whole: ['지구 전체 보기', 'See the whole globe', '地球全体を見る', '檢視整個地球', '查看整个地球'], skin: ['지구본 색', 'Globe color', '地球儀の色', '地球儀顏色', '地球仪颜色'], dark: ['우주 다크', 'Space dark', '宇宙ダーク', '宇宙深色', '宇宙深色'], atlas: ['세계사', 'History map', '世界史', '世界史', '世界史'], color: ['컬러', 'Color', 'カラー', '彩色', '彩色'], lang: ['언어', 'Language', '言語', '語言', '语言'],
    border: ['국경은 지금의 나라 기준이며 Natural Earth 자료입니다. 그때의 국경이 아닙니다.', 'Borders show present-day countries (Natural Earth), not those of the time.', '国境は現在の国を示し(Natural Earth)、当時のものではありません。', '國界以現今國家為準（Natural Earth），並非當時的國界。', '国界以现今国家为准（Natural Earth），并非当时的国界。'],
    fail: ['자료를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', 'The data could not be loaded. Please refresh in a moment.', 'データを読み込めませんでした。少し待って再読み込みしてください。', '無法載入資料，請稍後重新整理。', '无法加载数据，请稍后刷新。']
  };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function t(k, o) { var s = TX[k][li]; if (o) for (var n in o) s = s.replace('{' + n + '}', o[n]); return s; }
  function vol(v) { var k = Math.round(v * 100).toLocaleString('en-US'); return ['하루 ' + k + '만 배럴', (v % 1 ? v.toFixed(1) : v) + ' million barrels a day', '日量' + k + '万バレル', '每日 ' + k + ' 萬桶', '每天 ' + k + ' 万桶'][li]; }
  function kmS(v) { var k = (Math.round(v / 100) * 100).toLocaleString('en-US'); return [k + 'km', k + ' km', k + 'km', k + ' 公里', k + ' 公里'][li]; }
  function day(s, short) { var a = s.split('-').map(Number), y = a[0], m = a[1], q = a[2], z = li > 2 ? ' ' : ''; if (li === 1) return (q ? q + ' ' : '') + (m ? (short ? MON[m - 1].slice(0, 3) : MON[m - 1]) + ' ' : '') + y; var u = [['년 ', '월 ', '일'], 0, ['年', '月', '日']][li] || ['年', '月', '日']; if (li === 0) return y + '년' + (m ? ' ' + m + '월' : '') + (q ? ' ' + q + '일' : ''); return y + z + u[0] + (m ? z + m + z + u[1] : '') + (q ? z + q + z + u[2] : ''); }
  function per(p) { if (/^FY/.test(p)) return p; return /^\d{4}$/.test(p) ? '’' + p.slice(2) : p; }
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function get(f, v) { return fetch(f + '?v=' + (v || 2)).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); }
  function broke(e) { $('fail').hidden = false; $('fail').firstElementChild.textContent = t('fail'); root.classList.add('ready'); console.warn('eco: ' + (e.stack || e)); }
  Promise.all([get('data/story.json'), get('data/routes.json'), get('data/points.json'), get('data/sources.json'), get('data/money.json'), get('data/oil.json'), get('../one-earth/data/world.json', 3)]).then(function (a) { start.apply(null, a); }).catch(broke);

  function start(ST, RT, PT, SR, MN, OL, world) {
    /* ───── 자료 잇기 ───── */
    var PL = {}, LN = {}, CP = {}, EV = [], SRC = [], SN = {}, R = 6371, rad = Math.PI / 180;
    for (var k in ST.places) PL[k] = { id: k, ll: ST.places[k].from ? MN.pins[ST.places[k].from] : ST.places[k].ll, n: ST.places[k].n, m: !!ST.places[k].from };
    function lane(id, L, pin) { var p = L.p; if (pin) p = [PL[L.from].ll].concat(p, [PL[L.to].ll]); LN[id] = { id: id, k: L.k || 'oil', mode: L.mode || 'sea', p: p, via: L.via || [], old: L.old, sea: L.p, bare: L.k === 'rail' || id === 'oil:gulf' }; }
    RT.lanes.forEach(function (L) { lane(L.id, L, true); }); OL.lanes.forEach(function (L) { lane('oil:' + L.id, L); }); for (k in MN.lanes) lane('money:' + k, MN.lanes[k], true);
    PT.points.forEach(function (p) { var o = p.from ? OL.points.filter(function (q) { return q.id === p.id; })[0] : p; CP[p.id] = { id: p.id, lat: o.lat, lon: o.lon, d: o.d, name: o.name, short: o.short, flow: o.flow, periods: o.periods || OL.periods, text: o.text, since: p.since }; });
    ST.eras.forEach(function (e, n) { e.steps.forEach(function (s) { s.era = n; s.i = EV.length; var a = s.d.split('-').map(Number); s.y = a[0] + ((a[1] || 1) - 1) / 12 + ((a[2] || 1) - 1) / 366; EV.push(s); }); });
    SRC = SR.list.concat(OL.sources); SRC.push({ id: 'self' }); SRC.forEach(function (s, i) { SN[s.id] = i + 1; });
    function arcKm(p) { var s = 0; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], c = Math.sin(a[1] * rad) * Math.sin(b[1] * rad) + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((a[0] - b[0]) * rad); s += R * Math.acos(Math.max(-1, Math.min(1, c))); } return s; }
    function name(s) { return s.dl ? s.dl[li] : day(s.d, true); }   /* 재생 바의 좁은 자리. 영어만 달 이름을 줄인다 */
    function shown(p, s) { return !p.since || !s || s.y >= (+p.since.slice(0, 4)) + (+p.since.slice(5) - 1) / 12 - 1e-6; }   /* 운하는 열린 해부터 나타난다 */
    /* 장면 i 에서 보이는 선: 같은 시대에서 마지막 keep:0 뒤의 것까지. 지금 장면의 선만 밝다 */
    function lit(i) { var m = {}; if (i < 0) return m; var s = EV[i], j = i; while (j > 0 && EV[j].keep !== 0 && EV[j - 1].era === s.era) j--; for (; j <= i; j++) EV[j].lanes.forEach(function (id) { m[id] = [LN[id].old ? .34 : j === i ? 1 : .5, EV[j].as]; }); return m; }

    var n0 = parseInt(QS.get('scene'), 10), S = { i: n0 >= 1 && n0 <= EV.length ? n0 - 1 : -1, cp: CP[QS.get('point')] ? QS.get('point') : '', play: false, left: 0 }, G = null, F = null, hud = null, pan = null;

    /* ───── 글 ───── 값은 토큰으로만 들어온다 */
    function fill(s) { return s.replace(/\{(v|km):([^}]+)\}/g, function (_, k, a) { if (k === 'km') return kmS(arcKm(LN[a].sea)); if (/^[\d.]+$/.test(a)) return vol(+a); a = a.split(':'); return vol(CP[a[0]].flow[CP[a[0]].periods.indexOf(a[1])]); }); }
    function refs(p, s) { s.forEach(function (id) { var b = el('button', 'ref', '[' + SN[id] + ']'); b.type = 'button'; b.setAttribute('aria-label', t('list') + ' ' + SN[id]); b.onclick = function () { sources(id); }; p.appendChild(b); }); }
    function para(q) { var p = el('p'); if (q.k === 'est') p.appendChild(el('span', 'est', t('est'))); p.appendChild(d.createTextNode(fill(q.t[li]))); refs(p, q.s); return p; }
    function go(cls, small, big, f, href) { var b = el(href ? 'a' : 'button', 'go' + cls), s = el('span'); if (href) b.href = href; else { b.type = 'button'; b.onclick = f; } if (small) s.appendChild(el('small', '', small)); s.appendChild(d.createTextNode(big)); b.appendChild(s); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'); return b; }
    function note(f, s) { var q = el('p'); q.appendChild(el('span', 'est', t('est'))); q.appendChild(d.createTextNode(s)); refs(q, ['choke'].concat(s === t('flowN') ? ['steo2611'] : [])); f.appendChild(q); }
    function body() {
      var b = $('tB'), s = EV[S.i], p = CP[S.cp]; b.textContent = ''; $('tT').textContent = (p ? p.name : s ? s.title : ST.title)[li]; (p || s || ST.intro).text.forEach(function (q) { b.appendChild(para(q)); });
      if (p) {
        var f = el('div', 'flow'), x = Math.max.apply(null, p.flow), B = el('div', 'bars'); f.appendChild(el('b', '', t('flow'))); p.periods.forEach(function (k, n) { var c = el('div', /26$/.test(k) ? 'p26' : ''), z = el('i'); c.title = k + ' · ' + vol(p.flow[n]); c.appendChild(d.createTextNode(p.flow[n].toFixed(1))); z.style.height = p.flow[n] / x * 64 + '%'; c.appendChild(z); c.appendChild(el('span', '', per(k))); B.appendChild(c); }); f.appendChild(B); note(f, t(p.id === 'panama' ? 'flowP' : 'flowN')); b.appendChild(f);
        b.appendChild(el('h3', '', t('seen'))); EV.forEach(function (e) { if (e.cp === p.id || e.lanes.some(function (l) { return LN[l].via.indexOf(p.id) >= 0; })) b.appendChild(go('', name(e), e.title[li], function () { pick(e.i); })); }); b.appendChild(go(' m', '', t('back'), function () { point(''); }));
      } else if (s) {
        if (s.bars) { f = el('div', 'flow'); f.appendChild(el('b', '', t('bars'))); var H = el('div', 'hb'), L = PT.points.map(function (q) { var c = CP[q.id]; return [c, c.flow[c.periods.indexOf(c.id === 'panama' ? 'FY2025' : '1H25')]]; }).sort(function (a, c) { return c[1] - a[1]; }); L.forEach(function (q) { H.appendChild(el('span', '', q[0].short[li])); var z = el('i'); z.style.width = q[1] / L[0][1] * 100 + '%'; z.title = q[0].name[li] + ' · ' + vol(q[1]); H.appendChild(z); H.appendChild(el('b', '', q[1].toFixed(1))); }); f.appendChild(H); note(f, t('barsN')); b.appendChild(f); }
        if (s.cp) b.appendChild(go('', t('cpgo'), CP[s.cp].name[li], function () { point(s.cp); }));
        if (s.money) b.appendChild(go(' m', t('more'), MN.scenes[s.money][li], null, '../' + MN.page + '?scene=' + s.money + '&lang=' + lang));
      }
      b.scrollTop = 0;
    }

    /* ───── 시대 칩 · 재생 바 · 연도 축 ───── */
    function chips() {
      var n = $('eras'), x = n.scrollLeft; n.textContent = ''; [null].concat(ST.eras).forEach(function (e, k) { var b = el('button', 'chip', e ? e.name[li] : t('start')); b.type = 'button'; b.dataset.e = e ? k - 1 : -1; b.onclick = function () { pick(e ? e.steps[0].i : -1); }; n.appendChild(b); }); n.scrollLeft = x;
      n = $('cps'); n.textContent = ''; PT.points.forEach(function (q) { var p = CP[q.id], b = el('button', 'chip', p.short[li]); b.type = 'button'; b.dataset.p = p.id; b.setAttribute('aria-label', p.name[li]); b.onclick = function () { point(S.cp === p.id ? '' : p.id); }; n.appendChild(b); });
    }
    function press() { var s = EV[S.i], er = s ? s.era : -1; d.querySelectorAll('#eras .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.e === er)); }); d.querySelectorAll('#cps .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === S.cp)); }); ['eras', 'cps'].forEach(function (i) { var n = $(i), b = n.querySelector('[aria-pressed=true]'); if (b && n.scrollWidth > n.clientWidth) n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }); }
    var Y0 = 1490, Y1 = 2030, rows = [], AX = { w: 0 }; ST.eras.forEach(function (e) { var a = e.steps[0].y, b = e.steps[e.steps.length - 1].y, r = 0; while (rows[r] > a - 1) r++; rows[r] = b; e.row = r; e.span = [a, b]; });
    function ax(y) { return (y - Y0) / (Y1 - Y0) * AX.w; }
    function axis() {
      var n = $('axis'), W = n.clientWidth, H = n.clientHeight, h = H < 45 ? 7 : 9, gap = h + 4, top = 7, s = EV[S.i], o = '', y; if (!W) return; AX.w = W; for (y = 1500; y <= 2000; y += 100) o += '<line class="gr" x1="' + ax(y) + '" x2="' + ax(y) + '" y1="2" y2="' + (H - 15) + '"/><text x="' + ax(y) + '" y="' + (H - 3) + '" text-anchor="middle">' + y + '</text>';
      ST.eras.forEach(function (e, k) { var x0 = ax(e.span[0]), x1 = Math.max(x0 + 5, ax(e.span[1])); o += '<rect class="era' + (s && s.era === k ? ' on' : '') + '" x="' + (x0 - 2).toFixed(1) + '" y="' + (top + e.row * gap) + '" width="' + (x1 - x0 + 4).toFixed(1) + '" height="' + h + '" rx="3"/>'; e.steps.forEach(function (q) { if (!s || q.era !== s.era || q.i <= S.i) o += '<circle class="st' + (s && q.era === k && s.era === k ? ' on' : '') + '" cx="' + ax(q.y).toFixed(1) + '" cy="' + (top + e.row * gap + h / 2) + '" r="1.8"/>'; }); });
      if (s) { var x = ax(s.y).toFixed(1), c = top + ST.eras[s.era].row * gap + h / 2; o += '<line class="cur" x1="' + x + '" x2="' + x + '" y1="1" y2="' + (H - 15) + '"/><circle class="cd" cx="' + x + '" cy="' + c + '" r="5"/>'; } n.innerHTML = '<svg aria-hidden="true">' + o + '</svg>'; n.setAttribute('aria-valuemin', 0); n.setAttribute('aria-valuemax', EV.length); n.setAttribute('aria-valuenow', S.i + 1); n.setAttribute('aria-valuetext', s ? name(s) + ', ' + s.title[li] : t('start'));
    }
    $('axis').addEventListener('click', function (e) { var r = $('axis').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, row = y > 7 + (r.height < 45 ? 11 : 13) ? 1 : 0, b = null; AX.w = r.width; EV.forEach(function (q) { var g = Math.abs(ax(q.y) - x) + (ST.eras[q.era].row === row ? 0 : 14); if (!b || g < b[0]) b = [g, q.i]; }); pick(b[1]); });
    $('axis').addEventListener('keydown', function (e) { var k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) step(k); else if (e.key === 'Home') pick(-1); else if (e.key === 'End') pick(EV.length - 1); else return; e.preventDefault(); });
    function head() { var s = EV[S.i]; $('when').textContent = s ? name(s) : ''; $('cnt').textContent = (S.i + 1) + ' / ' + EV.length; $('pv').disabled = S.i < 0; $('nx').disabled = S.i >= EV.length - 1; playing(); }
    function playing() { var b = $('pl'); b.classList.toggle('on', S.play); b.title = t(S.play ? 'pause' : 'play'); b.setAttribute('aria-label', b.title); }

    /* ───── 고르기와 재생 ───── 장면마다 글을 읽을 시간(6 ~ 17초)을 둔다. 화면을 벗어나면 멈추고 스스로 다시 재생하지 않는다 */
    function pick(i, keep) { S.i = i; S.cp = ''; if (!keep) S.play = false; render(true); } function point(id) { S.cp = id; S.play = false; render(true); } function step(n) { pick(Math.max(-1, Math.min(EV.length - 1, S.i + n))); }
    function dwell() { var s = EV[S.i] || ST.intro, n = s.text.reduce(function (a, q) { return a + fill(q.t[li]).length; }, 0); return Math.max(6, Math.min(17, 2.6 + n * [.072, .036, .072, .085, .085][li])); }
    function play(on) { if (on && S.i >= EV.length - 1) { S.i = -1; } if (on && (S.cp || S.i < 0)) { S.cp = ''; S.i = Math.max(0, S.i); S.play = true; render(true); return; } S.play = on; if (on) S.left = dwell(); playing(); wake(); }
    function advance() { if (S.i < EV.length - 1) pick(S.i + 1, true); else { S.play = false; playing(); } }
    d.addEventListener('visibilitychange', function () { if (d.hidden && S.play) play(false); });
    function render(move) {
      var s = EV[S.i], p = CP[S.cp]; press(); head(); axis(); body(); url(); if (S.play) S.left = dwell(); if (!G) return; var m = p ? through(p) : lit(S.i); F.show(m); key(m); vis = at(s, p); G.showPins(function (i) { return vis.indexOf(PINS[i]) >= 0; }); G.pinSel(p || s && s.cp ? PINS.findIndex(function (q) { return q.cp === (p ? p.id : s.cp); }) : -1); wake();
      if (move) { var c = p || (s || ST.intro).cam; G.fly({ lon: c.lon, lat: c.lat, d: fit(c.d), pitch: p ? undefined : c.d && c.d < .3 ? 12 : 0, head: 0 }); } labels(true); G.touch();
    }
    function fit(x) { if (!x) return G.home(); var f = free(), k = f.w / f.h; return Math.min(G.home(), x * (k < 1 ? 1 + (1 / k - 1) * .5 : 1)); }
    function through(p) { var m = {}; for (var id in LN) if (LN[id].via.indexOf(p.id) >= 0 && (LN[id].k === 'oil')) m[id] = [1]; if (p.id === 'hormuz') m['oil:east'] = m['oil:west'] = [.5]; return m; }
    function at(s, p) { var L = PINS.filter(function (q) { return q.cp && (!s || p || shown(CP[q.cp], s)); }); if (s && !p) PINS.forEach(function (q) { if (q.pl && s.at.indexOf(q.pl) >= 0) L.push(q); }); return L; }
    function url() { var q = new URLSearchParams(location.search), o = { lang: lang, scene: S.i >= 0 ? S.i + 1 : '', point: S.cp }; for (var k in o) if (o[k]) q.set(k, o[k]); else q.delete(k); try { history.replaceState(history.state, '', location.pathname + '?' + q + location.hash); } catch (e) { } }

    /* ───── 선의 뜻 ───── */
    function key(m) { var n = $('key'), K = {}, old = '', s = EV[S.i]; for (var id in m) { if (LN[id].old) old = LN[id].k; else K[m[id][1] || LN[id].k] = 1; } n.textContent = ''; Object.keys(w.ECO_KIND).forEach(function (k) { if (!K[k]) return; var e = el('span'); e.style.setProperty('--c', w.ECO_KIND[k]); e.appendChild(el('i')); e.appendChild(d.createTextNode(t(k))); n.appendChild(e); }); if (old) { var o = el('span', 'old'); o.style.setProperty('--c', w.ECO_KIND[old]); o.appendChild(el('i')); o.appendChild(d.createTextNode(t('old'))); n.appendChild(o); } if (!S.cp && s && s.at.some(function (q) { return PL[q].m; })) { o = el('span', 'dia'); o.appendChild(el('i')); o.appendChild(d.createTextNode(t('pmoney'))); n.appendChild(o); } n.appendChild(el('span', 'note', w.USN_NOTE ? w.USN_NOTE.text('film') : '')); }

    /* ───── 출처 창 ───── */
    function sources(id) {
      var b = $('sB'); b.textContent = ''; $('sT').textContent = t('src'); b.appendChild(el('h3', '', t('rule'))); b.appendChild(el('p', '', ST.intro.text[1].t[li])); b.appendChild(el('p', '', ST.intro.text[2].t[li])); b.appendChild(el('p', '', t('border'))); b.appendChild(el('h3', '', t('list') + ' · ' + t('read', { d: day(SR.read) }))); var o = el('ol'), hit = null;
      SRC.forEach(function (s) { var l = el('li'); if (s.id === 'self') { l.appendChild(d.createTextNode(t('self'))); l.appendChild(el('small', '', t('selfN'))); } else { var a = el('a', '', s.title); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.lang = 'en'; l.appendChild(el('span', '', s.by + ', ')); l.appendChild(a); l.appendChild(el('small', '', s.use[li])); } if (s.id === id) { l.className = 'hit'; hit = l; } o.appendChild(l); }); b.appendChild(o);
      if (S.play) play(false); $('src').hidden = false; b.scrollTop = hit ? hit.offsetTop - b.offsetTop - 60 : 0; $('sX').focus({ preventScroll: true });
    }
    function shut() { if ($('src').hidden) return; $('src').hidden = true; $('txt').focus({ preventScroll: true }); }

    /* ───── 지구본 ───── */
    var PINS = PT.points.map(function (q) { var p = CP[q.id]; return { lat: p.lat, lon: p.lon, color: '#F0C667', shape: 1, cp: p.id }; }); for (k in PL) PINS.push({ lat: PL[k].ll[1], lon: PL[k].ll[0], color: PL[k].m ? '#EDE6D6' : '#9FC6EE', shape: PL[k].m ? 2 : 0, pl: k });
    var vis = [], canvas = $('gl'), until = 0, coarse = matchMedia('(pointer:coarse)').matches, mobile = coarse || Math.min(innerWidth, innerHeight) < 500, tier = mobile ? 2 : 3, size = [0, 0]; function wake() { until = performance.now() + 7000; }
    function free() { var W = canvas.clientWidth || 300, H = canvas.clientHeight || 300, top = CLEAN ? 0 : $('top').offsetHeight - 6, b = CLEAN ? H : H - $('cps').offsetHeight; return { w: W, h: Math.max(110, b - top), y: (top + b) / 2 }; }
    try { G = w.OE_GLOBE({ canvas: canvas, world: world, mobile: mobile, calm: calm, free: free }); } catch (e) { console.warn('eco webgl: ' + e.message); root.classList.add('nogl'); }
    var SKIN = 'usannote_oe_color_v1', SKINS = ['dark', 'atlas', 'color'], skin = store(SKIN); skin = skin === '1' ? 'color' : skin === 'mono' ? 'atlas' : SKINS.indexOf(skin) < 0 ? 'dark' : skin;   /* One Earth 박물관과 같은 저장값 */
    function flows() { var near = {}; EV.forEach(function (s) { s.lanes.forEach(function (id) { var x = s.cam.d || 2.6; near[id] = Math.min(near[id] || 9, x); }); }); var L = []; for (var id in LN) if (near[id]) { var q = LN[id]; q.gap = near[id] * (q.k === 'rail' ? .0036 : .0056); L.push(q); } return w.ECO_FLOWS(G, L); }

    /* 이름표: 고른 것부터 자리를 잡고, 서로와 단추를 비켜 선다 */
    var pool = {}, tags = []; function labels(fresh) {
      if (!G || !size[0]) return; var s = EV[S.i], Q = canvas.getBoundingClientRect(), B = [], onp = S.cp || s && s.cp || ''; ['#home', '#ttl', '#cps .chip', '#key span', '.usn-find-b', '.usn-gear-b', '.usn-wm'].forEach(function (q) { d.querySelectorAll(q).forEach(function (x) { var r = x.getBoundingClientRect(); if (r.width) B.push([r.left - Q.left - 3, r.top - Q.top - 3, r.right - Q.left + 3, r.bottom - Q.top + 3]); }); });
      var L = vis.slice().sort(function (a, b) { return (b.cp === onp && !!onp) - (a.cp === onp && !!onp) || !!b.pl - !!a.pl; }); L.forEach(function (q) { var p = G.project(q.v); q.p = G.horizon(q.v) > (q.pl || q.cp === onp ? .05 : .2) && p[0] > 4 && p[1] > 4 && p[0] < size[0] - 4 && p[1] < size[1] - 4 ? p : null; if (q.p) B.push([q.p[0] - 7, q.p[1] - 7, q.p[0] + 7, q.p[1] + 7]); }); tags = []; for (var k in pool) pool[k].want = false;
      L.forEach(function (q) { if (!q.p) return; var id = (q.cp ? 'c:' : 'p:') + (q.cp || q.pl), x = pool[id]; if (!x) { x = pool[id] = el('div'); $('labels').appendChild(x); } if (fresh || !x.w) { x.textContent = q.cp ? CP[q.cp].short[li] : PL[q.pl].n[li]; x.className = 'lb' + (q.cp ? q.cp === onp ? ' on' : '' : PL[q.pl].m ? ' mp' : ' pl'); x.hidden = false; x.w = x.offsetWidth; x.h = x.offsetHeight; }
        var W = x.w, H = x.h, c = [[11, -H / 2], [-W - 11, -H / 2], [-W / 2, 11], [-W / 2, -H - 11], [9, 7], [9, -H - 7], [-W - 9, 7], [-W - 9, -H - 7], [18, 16], [-W - 18, 16], [18, -H - 16], [-W - 18, -H - 16]]; for (var i = 0; i < c.length; i++) { var a = q.p[0] + c[i][0], b = q.p[1] + c[i][1], r = [a, b, a + W, b + H]; if (a < 4 || b < 4 || r[2] > size[0] - 4 || r[3] > size[1] - 4 || B.some(function (z) { return r[0] < z[2] && r[2] > z[0] && r[1] < z[3] && r[3] > z[1]; })) continue; B.push([a - 2, b - 2, r[2] + 2, r[3] + 2]); x.want = true; x.style.transform = 'translate(' + Math.round(a) + 'px,' + Math.round(b) + 'px)'; tags.push({ q: q, r: r }); break; } });
      for (k in pool) pool[k].hidden = !pool[k].want;
    }
    function resize() { axis(); var u = d.querySelector('.usn-wm'); if (u) u.style.fontSize = (innerWidth >= 900 ? 15 : 13) + 'px'; if (!G) return; var W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; if (W !== size[0] || H !== size[1]) { size = [W, H]; G.resize(W, H, Math.min(devicePixelRatio || 1, [0, 1, 1.25, 1.5][tier])); var f = free(), c = (CP[S.cp] || (EV[S.i] || ST.intro).cam); G.shift(0, H / 2 - f.y, true); if (!G.flying()) G.pose.d = fit(c.d); } labels(true); G.touch(); }
    function input() {
      var P = {}, pinch = 0; function ids() { return Object.keys(P); } function two() { var a = ids().map(function (k) { return P[k]; }); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
      function turn(dx, dy) { var c = G.pose, k = 2 * Math.tan(G.FOV * Math.PI / 360) / size[1] * Math.min(c.d, 2.2) * 57.3; c.lon -= dx * k / Math.max(.25, Math.cos(c.lat * rad)); c.lat = Math.max(-82, Math.min(82, c.lat + dy * k / Math.max(.5, Math.cos(c.pitch * rad)))); G.touch(); } function zoom(f) { var c = G.pose; c.d = Math.max(.05, Math.min(G.home(.72), c.d * f)); G.touch(); }
      function find(x, y, r) { var Q = canvas.getBoundingClientRect(); x -= Q.left; y -= Q.top; var g = tags.filter(function (q) { return q.q.cp && x > q.r[0] - 4 && x < q.r[2] + 4 && y > q.r[1] - 6 && y < q.r[3] + 6; })[0]; if (g) return g.q; return vis.filter(function (q) { return q.cp && q.p && Math.hypot(q.p[0] - x, q.p[1] - y) < r; })[0]; }
      canvas.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button) return; G.stop(); P[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m: ids().length > 0 }; if (ids().length === 2) pinch = two(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
      canvas.addEventListener('pointermove', function (e) { var p = P[e.pointerId]; if (!p) { if (e.pointerType === 'mouse') canvas.classList.toggle('hit', !!find(e.clientX, e.clientY, 12)); return; } var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (Math.hypot(p.x - p.x0, p.y - p.y0) > (e.pointerType === 'touch' ? 8 : 4)) { p.m = true; canvas.classList.add('drag'); } if (ids().length === 2) { var q = two(); zoom(pinch / Math.max(20, q)); pinch = q; } else if (p.m) turn(dx, dy); });
      function up(e) { var p = P[e.pointerId]; if (!p) return; delete P[e.pointerId]; canvas.classList.remove('drag'); if (e.type === 'pointerup' && !p.m) { var q = find(e.clientX, e.clientY, coarse ? 24 : 14); if (q) point(q.cp); } } canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', function (e) { e.preventDefault(); G.stop(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * .0032)); }, { passive: false }); canvas.addEventListener('keydown', function (e) { var c = { ArrowLeft: [34, 0], ArrowRight: [-34, 0], ArrowUp: [0, 34], ArrowDown: [0, -34] }[e.key]; if (c) { G.stop(); turn(c[0], c[1]); } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); else return; e.preventDefault(); });
    }

    /* ───── ⚙ 패널(공용 USN_GEAR) ───── */
    function gear() { if (CLEAN || !w.USN_GEAR || pan) return; pan = el('div', 'oe-pan'); panel(); hud = w.USN_GEAR({ host: d.body, panel: pan, outside: true, find: true }); hud.show(); }
    function panel() {
      if (!pan) return; pan.textContent = ''; function line(k, f) { var b = el('button', 'oe-go', t(k)); b.type = 'button'; b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'); b.onclick = function () { if (hud) hud.fold(); f(); }; pan.appendChild(b); } function seg(k, L) { var r = el('div', 'oe-row'), s = el('div', 'oe-seg'); r.appendChild(el('b', '', t(k))); L.forEach(function (q) { var b = el('button', '', q[0]); b.type = 'button'; b.setAttribute('aria-pressed', String(q[1])); if (q[3]) b.lang = q[3]; b.onclick = q[2]; s.appendChild(b); }); r.appendChild(s); pan.appendChild(r); }
      line('src', function () { sources(); }); if (G) { line('whole', function () { G.fly({ d: G.home(), pitch: 0, head: 0 }); }); seg('skin', SKINS.map(function (k) { return [t(k), skin === k, function () { skin = k; store(SKIN, k); G.skin(k); panel(); }]; })); } seg('lang', ['한국어', 'English', '日本語', '繁體中文', '简体中文'].map(function (n, i) { return [n, li === i, function () { setLang(i); }, LANGS[i]]; }));
    }
    function words() { var n = ST.title[li]; d.title = n + ' — ' + (li ? 'Usan Note' : '우산노트'); $('h1').textContent = n; $('sub').textContent = t('sub', { d: day(SR.read) }); canvas.setAttribute('aria-label', t('globe')); $('axis').setAttribute('aria-label', t('axis')); $('eras').setAttribute('aria-label', t('eras')); $('cps').setAttribute('aria-label', t('cps')); [['home', 'home'], ['sX', 'close'], ['pv', 'prev'], ['nx', 'next']].forEach(function (a) { $(a[0]).title = t(a[1]); $(a[0]).setAttribute('aria-label', t(a[1])); }); }
    function setLang(i) { li = i; lang = LANGS[i]; root.lang = lang; store('usan_lang', lang); for (var k in pool) pool[k].w = 0; words(); chips(); panel(); render(false); if (!$('src').hidden) sources(); }

    words(); chips(); $('pv').onclick = function () { step(-1); }; $('nx').onclick = function () { step(1); }; $('pl').onclick = function () { play(!S.play); }; $('sX').onclick = shut; addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.defaultPrevented && !$('src').hidden) { shut(); e.stopPropagation(); } });
    if (G) { G.setPins(PINS); PINS.forEach(function (q) { q.v = G.xyz(q.lon, q.lat); }); G.skin(skin, true); F = flows(); input(); }
    gear(); var um = d.querySelector('.usn-wm .usn-umb'); if (w.UsanLogoLive) w.UsanLogoLive.mount(um, { bare: true }); resize(); if (G) { G.pose.lon = 62; G.pose.lat = 20; G.pose.d = G.home(); G.place(); } render(true); addEventListener('resize', resize); new ResizeObserver(resize).observe($('axis')); new ResizeObserver(resize).observe($('stage')); if (d.fonts) d.fonts.ready.then(resize);
    w.ECO = { S: S, EV: EV, CP: CP, LN: LN, PL: PL, ST: ST, PINS: PINS, G: G, F: F, fill: fill, pick: pick, point: point, play: play, lit: lit, dwell: dwell, sources: sources, lang: function (l) { setLang(LANGS.indexOf(l)); }, vis: function () { return vis; }, tags: function () { return tags; }, idle: function () { return !G || G.up && !G.flying(); } };
    if (!G) root.classList.add('ready');
    var last = 0, tick = 0, avg = 16, n = 0; function loop(now) { requestAnimationFrame(loop); if (d.hidden) { last = now; return; } var raw = last ? now - last : 16, dt = Math.min(.25, raw / 1000), run = !calm && (S.play || now < until); last = now; if (S.play) { if (!G || !G.flying()) S.left -= dt; if (S.left <= 0) advance(); } if (!G) return; if (G.frame(Math.min(.1, dt), function () { F.frame(now, run); }, run || run !== loop.was)) { if (!G.flying() || now - tick > 90) { tick = now; labels(); } if (raw < 500 && ++n > 60) { avg += (raw - avg) * .06; if (avg > 38 && tier > 1) { tier--; n = 0; avg = 16; size = [0, 0]; resize(); } } } loop.was = run; } requestAnimationFrame(loop);
    if (!G) return; G.ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('ready'); labels(true); }); }); }).catch(broke);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', function () { location.reload(); });
  }
})();
