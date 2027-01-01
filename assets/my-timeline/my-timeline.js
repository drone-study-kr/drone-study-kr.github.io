/* 나만의 커스텀 연표 v1.0 (2027-01-01)
   붙이는 법: <link rel="stylesheet" href="/assets/my-timeline/my-timeline.css?v=1.0"> 와 <script src="/assets/my-timeline/my-timeline.js?v=1.0" defer></script>
   · 홈: 통합 연표(#trackPanel) 맨 위에 [☆ 전체 연표에서 고르기] [내 연표 (N)]
   · 한능검 3D 연표 허브: 사건 줄마다 ☆, 사건 목록 위에 [내 연표 (N)]
   자료  events.json · text-<언어>.json 은 scripts/build_my_timeline.py 가 만든다. 파일을 고치면 아래 V 와 부르는 쪽의 ?v= 를 함께 올린다
   저장  localStorage usannote_mytl_v1 = {t: 제목, ids: [사건 ID], c: 비교, h: 가로}. 서버로 보내지 않는다. 홈 설정의 내보내기·초기화에 저절로 포함된다
   공유  https://usannote.com/#mytl=ID.ID.ID&t=제목&c=1&h=1. # 뒤라서 서버로 가지 않는다. 받은 연표는 따로 보여 주고 받은 사람의 연표를 덮어쓰지 않는다
   뒤로 가기: 창을 열 때 기록 한 칸을 쌓고, 뒤로 가면 창만 닫힌다
   API   UsanMyTimeline.open('all' | 'mine') · close() · ids() */
(function () {
  'use strict';
  var D = document, W = window, R = D.documentElement;
  if (W.UsanMyTimeline || !W.HTMLDialogElement || !HTMLDialogElement.prototype.showModal || /[?&]clean=1\b/.test(location.search)) return;   /* 촬영 화면에는 붙지 않는다 */
  var V = '1.0', BASE = '/assets/my-timeline/', KEY = 'usannote_mytl_v1', MAX = 200, TMAX = 40;
  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var T = {
    ko: { all: '전체 연표', mine: '내 연표', got: '받은 연표', pick: '전체 연표에서 고르기', close: '닫기', find: '사건 이름, 연도, 설명으로 찾기', any: '전체', work: '작품', genre: '장르', count: function (a, b) { return a === b ? '사건 ' + b + '개' : '사건 ' + b + '개 중 ' + a + '개'; },
      add: '담기', del: '빼기', none: '조건에 맞는 사건이 없습니다.', load: '불러오는 중', fail: '연표를 불러오지 못했습니다. 연결을 확인한 뒤 다시 눌러 주세요.', again: '다시 불러오기', map: '지도에서 보기', title: '연표 제목', hint: '제목 붙이기 (예: 시험 직전 15선)',
      empty: '아직 담은 사건이 없습니다. 사건 옆의 별을 누르면 여기에 연대순으로 모입니다.', cmp: '비교 모드', ver: '세로', hor: '가로', copy: '링크 복사', copied: '링크를 복사했습니다.', nocopy: '아래 주소를 길게 눌러 복사해 주세요.', print: '인쇄 · PDF', wipe: '전체 비우기', sure: '한 번 더 누르면 비웁니다',
      gone: function (n) { return n + '개를 뺐습니다.'; }, undo: '되돌리기', full: '200개까지 담을 수 있습니다.', gotNote: '공유받은 연표입니다. 내 연표는 그대로 있습니다.', keep: '내 연표에 담기', kept: '내 연표에 담았습니다.', lost: function (n) { return '찾을 수 없는 사건 ' + n + '개는 뺐습니다.'; }, bad: '링크에서 사건을 찾지 못했습니다.',
      era: '시대', sum: '합계', list: function (n) { return '사건 ' + n + '개'; }, nosave: '이 브라우저에 저장하지 못했습니다. 창을 닫으면 사라질 수 있습니다.', g: { w: '전쟁', e: '경제', s: '사회', t: '과학', c: '문화' }, cen: function (n, bc) { return (bc ? '기원전 ' : '') + n + '세기'; } },
    en: { all: 'All events', mine: 'My timeline', got: 'Shared', pick: 'Pick from all events', close: 'Close', find: 'Search events, years and notes', any: 'All', work: 'Map', genre: 'Topic', count: function (a, b) { return a === b ? b + ' events' : a + ' of ' + b + ' events'; },
      add: 'Add', del: 'Remove', none: 'No events match.', load: 'Loading', fail: 'The timeline could not be loaded. Check your connection and try again.', again: 'Try again', map: 'See it on the map', title: 'Timeline title', hint: 'Name it (e.g. 15 events before the exam)',
      empty: 'Nothing here yet. Tap the star next to an event and it will appear here in date order.', cmp: 'Compare', ver: 'Vertical', hor: 'Horizontal', copy: 'Copy link', copied: 'Link copied.', nocopy: 'Press and hold the address below to copy it.', print: 'Print · PDF', wipe: 'Clear all', sure: 'Press again to clear',
      gone: function (n) { return n === 1 ? '1 event removed.' : n + ' events removed.'; }, undo: 'Undo', full: 'You can add up to 200 events.', gotNote: 'This timeline was shared with you. Your own timeline is unchanged.', keep: 'Add to my timeline', kept: 'Added to your timeline.', lost: function (n) { return n === 1 ? '1 event could not be found and was left out.' : n + ' events could not be found and were left out.'; }, bad: 'No events were found in this link.',
      era: 'Era', sum: 'Total', list: function (n) { return n === 1 ? '1 event' : n + ' events'; }, nosave: 'This browser could not save your timeline. It may be lost when you close the page.', g: { w: 'War', e: 'Economy', s: 'Society', t: 'Science', c: 'Culture' }, cen: function (n, bc) { var s = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'; return n + s + ' century' + (bc ? ' BC' : ''); } },
    ja: { all: '全体年表', mine: 'マイ年表', got: '共有年表', pick: '全体年表から選ぶ', close: '閉じる', find: '出来事・年・説明で検索', any: 'すべて', work: '作品', genre: 'ジャンル', count: function (a, b) { return a === b ? b + '件' : b + '件中' + a + '件'; },
      add: '追加', del: '外す', none: '条件に合う出来事がありません。', load: '読み込み中', fail: '年表を読み込めませんでした。接続を確認して、もう一度お試しください。', again: 'もう一度読み込む', map: '地図で見る', title: '年表のタイトル', hint: 'タイトルを付ける（例：試験直前の15選）',
      empty: 'まだ何も追加していません。出来事の横の星を押すと、ここに年代順で並びます。', cmp: '比較モード', ver: '縦', hor: '横', copy: 'リンクをコピー', copied: 'リンクをコピーしました。', nocopy: '下のアドレスを長押ししてコピーしてください。', print: '印刷・PDF', wipe: 'すべて外す', sure: 'もう一度押すと空になります',
      gone: function (n) { return n + '件を外しました。'; }, undo: '元に戻す', full: '追加できるのは200件までです。', gotNote: '共有された年表です。ご自分の年表はそのまま残っています。', keep: 'マイ年表に追加', kept: 'マイ年表に追加しました。', lost: function (n) { return '見つからない' + n + '件を除きました。'; }, bad: 'リンクに出来事が見つかりませんでした。',
      era: '時代', sum: '合計', list: function (n) { return n + '件'; }, nosave: 'このブラウザに保存できませんでした。画面を閉じると消えることがあります。', g: { w: '戦争', e: '経済', s: '社会', t: '科学', c: '文化' }, cen: function (n, bc) { return (bc ? '紀元前' : '') + n + '世紀'; } },
    'zh-TW': { all: '完整年表', mine: '我的年表', got: '收到的年表', pick: '從完整年表挑選', close: '關閉', find: '搜尋事件、年份或說明', any: '全部', work: '作品', genre: '類別', count: function (a, b) { return a === b ? '共 ' + b + ' 個事件' : b + ' 個事件中的 ' + a + ' 個'; },
      add: '加入', del: '移除', none: '沒有符合條件的事件。', load: '載入中', fail: '無法載入年表，請確認連線後再試一次。', again: '重新載入', map: '在地圖上查看', title: '年表標題', hint: '取個標題（例：考前必看15則）',
      empty: '還沒有加入任何事件。點選事件旁的星號，就會依年代排列在這裡。', cmp: '比較模式', ver: '直向', hor: '橫向', copy: '複製連結', copied: '已複製連結。', nocopy: '請長按下方網址複製。', print: '列印・PDF', wipe: '全部清空', sure: '再按一次即清空',
      gone: function (n) { return '已移除 ' + n + ' 個事件。'; }, undo: '復原', full: '最多可加入 200 個事件。', gotNote: '這是別人分享的年表，您自己的年表維持不變。', keep: '加入我的年表', kept: '已加入我的年表。', lost: function (n) { return '有 ' + n + ' 個事件找不到，已略過。'; }, bad: '連結中找不到事件。',
      era: '時代', sum: '合計', list: function (n) { return n + ' 個事件'; }, nosave: '此瀏覽器無法儲存年表，關閉頁面後可能會消失。', g: { w: '戰爭', e: '經濟', s: '社會', t: '科學', c: '文化' }, cen: function (n, bc) { return (bc ? '西元前' : '') + n + '世紀'; } },
    'zh-CN': { all: '完整年表', mine: '我的年表', got: '收到的年表', pick: '从完整年表挑选', close: '关闭', find: '搜索事件、年份或说明', any: '全部', work: '作品', genre: '类别', count: function (a, b) { return a === b ? '共 ' + b + ' 个事件' : b + ' 个事件中的 ' + a + ' 个'; },
      add: '加入', del: '移除', none: '没有符合条件的事件。', load: '加载中', fail: '无法加载年表，请检查网络连接后重试。', again: '重新加载', map: '在地图上查看', title: '年表标题', hint: '取个标题（例：考前必看15条）',
      empty: '还没有加入任何事件。点按事件旁的星号，就会按年代排列在这里。', cmp: '比较模式', ver: '纵向', hor: '横向', copy: '复制链接', copied: '已复制链接。', nocopy: '请长按下方网址复制。', print: '打印 · PDF', wipe: '全部清空', sure: '再按一次即清空',
      gone: function (n) { return '已移除 ' + n + ' 个事件。'; }, undo: '撤销', full: '最多可加入 200 个事件。', gotNote: '这是别人分享的年表，您自己的年表保持不变。', keep: '加入我的年表', kept: '已加入我的年表。', lost: function (n) { return '有 ' + n + ' 个事件找不到，已略过。'; }, bad: '链接中找不到事件。',
      era: '时代', sum: '合计', list: function (n) { return n + ' 个事件'; }, nosave: '此浏览器无法保存年表，关闭页面后可能会消失。', g: { w: '战争', e: '经济', s: '社会', t: '科学', c: '文化' }, cen: function (n, bc) { return (bc ? '公元前' : '') + n + '世纪'; } }
  };
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8l2.85 5.9 6.45.9-4.7 4.5 1.15 6.4L12 17.4l-5.75 3.1 1.15-6.4-4.7-4.5 6.45-.9z"/></svg>';
  var GS = ['w', 'e', 's', 't', 'c'];

  /* ── 언어 ── */
  function norm(l) { l = String(l || '').toLowerCase(); return /^en/.test(l) ? 'en' : /^ja/.test(l) ? 'ja' : /^zh-(tw|hk|hant)/.test(l) ? 'zh-TW' : /^zh/.test(l) ? 'zh-CN' : 'ko'; }
  function lang() {
    var l = R.getAttribute('data-lang');
    if (!l) { try { l = new URLSearchParams(location.search).get('lang') || localStorage.getItem('usan_lang'); } catch (e) {} }
    return norm(l);
  }
  function t() { return T[lang()]; }
  function li() { return LANGS.indexOf(lang()); }

  /* ── 저장 ── */
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function okId(i) { return typeof i === 'string' && /^[a-z]{1,2}\d{1,3}[a-z]?$/.test(i); }
  function uniq(a) { var s = {}; return a.filter(function (i) { return okId(i) && !has(s, i) && (s[i] = 1); }).slice(0, MAX); }
  function cut(s) { return Array.from(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')).slice(0, TMAX).join(''); }
  function read() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!o || typeof o !== 'object') o = {};
    return { t: cut(o.t), ids: uniq(Array.isArray(o.ids) ? o.ids : []), c: !!o.c, h: !!o.h };
  }
  var my = read(), got = null, saveFail = false;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(my)); saveFail = false; } catch (e) { saveFail = true; } badges(); }
  W.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { my = read(); badges(); stars(); if (isOpen() && tab === 'mine') draw(); } });

  /* ── 자료 ── */
  var data = null, texts = {}, wait = {};
  function get(f) {
    if (!wait[f]) wait[f] = fetch(BASE + f + '?v=' + V).then(function (r) { if (!r.ok) throw Error(r.status); return r.json(); }).catch(function (e) { delete wait[f]; throw e; });
    return wait[f];
  }
  function needEvents() { return data ? Promise.resolve(data) : get('events.json').then(function (d) { return (data = d); }); }
  function need() { var l = lang(); return Promise.all([needEvents(), texts[l] || get('text-' + l + '.json').then(function (d) { texts[l] = d; })]); }
  function ready() { return data && texts[lang()]; }
  function known(a) { return a.filter(function (i) { return has(data.ev, i); }); }
  function sorted(a) { return known(a).sort(function (x, y) { return data.ev[x][0] - data.ev[y][0] || (x < y ? -1 : 1); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function when(s) { return s.replace(/\s*[(（][^()（）]*[)）]/g, '').trim() || s; }
  function workOf(i) { return i.charAt(0) === 'k' ? 'h' : i.charAt(0); }
  function work(k) { return data.works.filter(function (w) { return w.k === k; })[0]; }
  function col(i) { return '--g:' + data.genres[data.ev[i][1]]; }
  function era(i) { return data.eras[data.ev[i][2]][li()]; }
  function mapUrl(i) { var n = data.ev[i][3]; return n ? '/' + work(workOf(i)).slug + '.html?scene=' + n + '&lang=' + lang() : ''; }
  function starBtn(i, name) { var on = my.ids.indexOf(i) >= 0; return '<button type="button" class="mtl-star" data-star="' + i + '" style="' + col(i) + '" aria-pressed="' + on + '" aria-label="' + esc(t().mine + ' ' + t().add + ': ' + name) + '" title="' + esc(on ? t().del : t().add) + '">' + STAR + '</button>'; }

  /* ── 담기 · 빼기 ── */
  function toggle(i) {
    var at = my.ids.indexOf(i);
    if (at >= 0) my.ids.splice(at, 1);
    else if (my.ids.length >= MAX) { toast(t().full); return; }
    else my.ids.push(i);
    save(); stars();
    if (saveFail) toast(t().nosave);
  }
  function stars() {
    Array.prototype.forEach.call(D.querySelectorAll('[data-star]'), function (b) {
      var on = my.ids.indexOf(b.getAttribute('data-star')) >= 0;
      b.setAttribute('aria-pressed', on); b.title = on ? t().del : t().add;
    });
  }
  function badges() { Array.prototype.forEach.call(D.querySelectorAll('[data-mtl-n]'), function (b) { b.textContent = t().mine + ' (' + my.ids.length + ')'; }); }

  /* ── 창 ── */
  var box = D.createElement('dialog'), tab = 'all', q = '', fg = '', fw = '', openRow = '', undo = null, toastT = 0, sureT = 0, page = null, backTo = null;
  box.id = 'mtl';
  function isOpen() { return box.open; }
  function $(s) { return box.querySelector(s); }
  function shell() {
    var x = t(), tabs = [['all', x.all], ['mine', x.mine + ' (' + my.ids.length + ')']];
    if (got) tabs.push(['got', x.got]);
    box.lang = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' }[lang()] || lang();
    box.setAttribute('aria-label', tab === 'all' ? x.all : tab === 'got' ? x.got : x.mine);
    box.classList.toggle('is-dark', !R.hasAttribute('data-theme'));
    box.innerHTML = '<div class="mtl-top"><div class="mtl-tabs" role="tablist">' + tabs.map(function (a) {
      return '<button type="button" role="tab" data-tab="' + a[0] + '" aria-selected="' + (a[0] === tab) + '"' + (a[0] === 'mine' ? ' data-mtl-n' : '') + '>' + esc(a[1]) + '</button>';
    }).join('') + '</div><button type="button" class="mtl-x" data-do="close" aria-label="' + esc(x.close) + '">×</button></div><div class="mtl-body" role="tabpanel" tabindex="-1"></div><p class="mtl-sr" aria-live="polite"></p>';
  }
  function draw() {
    shell();
    var b = $('.mtl-body'), x = t(), l = lang();
    clearTimeout(sureT);
    if (!ready()) {
      b.innerHTML = '<div class="mtl-msg"><p>' + esc(x.load) + '</p></div>';
      need().then(function () { if (isOpen() && lang() === l) draw(); }, function () {
        if (isOpen() && lang() === l && !ready()) b.innerHTML = '<div class="mtl-msg"><p>' + esc(x.fail) + '</p><button type="button" class="mtl-b is-main" data-do="again">' + esc(x.again) + '</button></div>';
      });
      return;
    }
    if (tab === 'all') drawAll(b); else drawMine(b);
  }

  /* 전체 연표: 세기마다 나눈 사건 목록 */
  function cenOf(i) { var y = data.ev[i][0]; if (y < -3600) return 'k0'; if (y < 0) { var n = Math.max(1, Math.ceil(-Math.floor(y) / 100)); return -n; } return Math.max(1, Math.ceil(Math.floor(y) / 100)); }
  function chips(name, label, list, cur) {
    return '<div class="mtl-chips" role="group" aria-label="' + esc(label) + '">' + list.map(function (a) {
      return '<button type="button" data-' + name + '="' + a[0] + '" aria-pressed="' + (a[0] === cur) + '">' + (a[2] ? '<i class="mtl-dot" style="--g:' + a[2] + '"></i>' : '') + esc(a[1]) + '</button>';
    }).join('') + '</div>';
  }
  function drawAll(b) {
    var x = t();
    b.innerHTML = '<div class="mtl-find"><input class="mtl-in" type="search" enterkeyhint="search" autocomplete="off" aria-label="' + esc(x.find) + '" placeholder="' + esc(x.find) + '">'
      + chips('g', x.genre, [['', x.any]].concat(GS.map(function (g) { return [g, x.g[g], data.genres[g]]; })), fg)
      + chips('w', x.work, [['', x.any]].concat(data.works.map(function (w) { return [w.k, w.t[li()]]; })), fw)
      + '<p class="mtl-num"></p></div><div class="mtl-all"></div>';
    $('.mtl-in').value = q;
    rows();
  }
  function rows() {
    var x = t(), tx = texts[lang()], ids = Object.keys(data.ev), key = q.trim().toLowerCase().split(/\s+/).filter(Boolean), last = null, h = '';
    var hit = ids.filter(function (i) {
      if (fg && data.ev[i][1] !== fg || fw && workOf(i) !== fw) return false;
      if (!key.length) return true;
      var s = (tx[i].join(' ') + ' ' + era(i) + ' ' + work(workOf(i)).t[li()]).toLowerCase();
      return key.every(function (k) { return s.indexOf(k) >= 0; });
    });
    sorted(hit).forEach(function (i) {
      var c = cenOf(i);
      if (c !== last) { h += (last === null ? '' : '</section>') + '<section class="mtl-sec"><h3>' + esc(c === 'k0' ? data.eras.k0[li()] : x.cen(Math.abs(c), c < 0)) + '</h3>'; last = c; }
      h += row(i);
    });
    $('.mtl-all').innerHTML = h ? h + '</section>' : '<div class="mtl-msg"><p>' + esc(x.none) + '</p></div>';
    $('.mtl-num').textContent = x.count(hit.length, ids.length);
  }
  function row(i) {
    var r = texts[lang()][i], on = openRow === i, more = r[2] || mapUrl(i);
    return '<div class="mtl-row" data-row="' + i + '" style="' + col(i) + '"><i class="mtl-dot" aria-hidden="true"></i><button type="button" class="mtl-ev"' + (more ? ' data-ev="' + i + '" aria-expanded="' + on + '"' : '') + '><small>' + esc(when(r[1])) + ' · ' + esc(work(workOf(i)).t[li()]) + '</small><b>' + esc(r[0]) + '</b></button>' + starBtn(i, r[0]) + (on ? moreOf(i) : '') + '</div>';
  }
  function moreOf(i) {
    var r = texts[lang()][i], u = mapUrl(i);
    return '<div class="mtl-more">' + (r[2] ? '<p>' + esc(r[2]) + '</p>' : '') + (u ? '<a href="' + u + '">' + esc(t().map) + '</a>' : '') + '</div>';
  }

  /* 내 연표 · 받은 연표 */
  function cur() { return tab === 'got' ? got : my; }
  function tags(i) { return '<div class="mtl-tags"><span>' + esc(era(i)) + '</span><span class="is-g" style="' + col(i) + '"><i class="mtl-dot"></i>' + esc(t().g[data.ev[i][1]]) + '</span></div>'; }
  function matrix(ids) {
    var x = t(), er = [], n = {}, gs = GS;
    ids.forEach(function (i) { var e = data.ev[i], k = data.eras[e[2]][li()]; if (er.indexOf(k) < 0) er.push(k); n[k + e[1]] = (n[k + e[1]] || 0) + 1; });
    return '<table class="mtl-cmp"><thead><tr><th scope="col">' + esc(x.era) + '</th>' + gs.map(function (g) { return '<th scope="col" style="--g:' + data.genres[g] + '"><i class="mtl-dot"></i>' + esc(x.g[g]) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + er.map(function (k) { return '<tr><th scope="row">' + esc(k) + '</th>' + gs.map(function (g) { var v = n[k + g]; return v ? '<td class="is-on" style="--g:' + data.genres[g] + '">' + v + '</td>' : '<td></td>'; }).join('') + '</tr>'; }).join('')
      + '</tbody><tfoot><tr><th scope="row">' + esc(x.sum) + '</th>' + gs.map(function (g) { return '<td>' + (er.reduce(function (s, k) { return s + (n[k + g] || 0); }, 0) || '') + '</td>'; }).join('') + '</tr></tfoot></table>';
  }
  function drawMine(b) {
    var x = t(), o = cur(), mine = tab === 'mine', ids = sorted(o.ids), h = '<div class="mtl-head">';
    if (mine) h += '<input class="mtl-in" data-title maxlength="' + TMAX + '" autocomplete="off" aria-label="' + esc(x.title) + '" placeholder="' + esc(x.hint) + '">';
    else h += '<p class="mtl-note">' + esc(ids.length ? x.gotNote : x.bad) + (o.ids.length > ids.length ? '<br>' + esc(x.lost(o.ids.length - ids.length)) : '') + '</p><h2>' + esc(o.t || x.got) + '</h2>';
    if (ids.length) {
      h += '<p class="mtl-num">' + esc(x.list(ids.length)) + '</p><div class="mtl-acts">';
      if (!mine) h += btn('keep', x.keep, ' is-main');
      h += btn('cmp', x.cmp, '', o.c) + btn('hor', o.h ? x.ver : x.hor) + btn('copy', x.copy) + btn('print', x.print) + (mine ? btn('wipe', x.wipe) : '') + '</div>'
        + (o.c ? matrix(ids) : '') + '</div><ol class="mtl-list' + (o.h ? ' is-h" tabindex="0' : '') + '">' + ids.map(function (i) { return item(i, mine, o.c); }).join('') + '</ol>';
    } else h += '</div><div class="mtl-msg">' + (mine ? '<p>' + esc(x.empty) + '</p>' : '') + '<button type="button" class="mtl-b is-main" data-tab="all">' + esc(x.pick) + '</button></div>';
    b.innerHTML = h;
    if (mine) $('[data-title]').value = o.t;
  }
  function btn(d, s, c, on) { return '<button type="button" class="mtl-b' + (c || '') + '" data-do="' + d + '"' + (on == null ? '' : ' aria-pressed="' + !!on + '"') + '>' + esc(s) + '</button>'; }
  function item(i, mine, c) {
    var r = texts[lang()][i];
    return '<li class="mtl-item" style="' + col(i) + '"><i class="mtl-dot" aria-hidden="true"></i><div><small>' + esc(when(r[1])) + '</small><b>' + esc(r[0]) + '</b>' + (r[2] ? '<p>' + esc(r[2]) + '</p>' : '') + (c ? tags(i) : '') + '</div>'
      + (mine ? '<button type="button" class="mtl-del" data-del="' + i + '" aria-label="' + esc(t().del + ': ' + r[0]) + '" title="' + esc(t().del) + '">×</button>' : '') + '</li>';
  }

  /* 알림 */
  function toast(s, back) {
    var old = $('.mtl-toast'); if (old) old.remove();
    clearTimeout(toastT); undo = back || null;
    if (!isOpen()) return;
    var p = D.createElement('div'); p.className = 'mtl-toast';
    p.innerHTML = '<span>' + esc(s) + '</span>' + (back ? '<button type="button" data-do="undo">' + esc(t().undo) + '</button>' : '');
    box.appendChild(p); var live = $('.mtl-sr'); if (live) live.textContent = s;
    toastT = setTimeout(function () { p.remove(); undo = null; }, back ? 7000 : 2600);
  }
  function drop(ids) {
    var was = my.ids.slice();
    my.ids = my.ids.filter(function (i) { return ids.indexOf(i) < 0; });
    var y = $('.mtl-body').scrollTop, hx = $('.is-h') ? $('.is-h').scrollLeft : 0;
    save(); stars(); draw(); $('.mtl-body').scrollTop = y; if ($('.is-h')) $('.is-h').scrollLeft = hx;
    toast(t().gone(was.length - my.ids.length), function () { my.ids = was; save(); stars(); draw(); });
    $('.mtl-body').focus({ preventScroll: true });
  }

  /* ── 공유 링크 ── */
  function link(o) {
    var s = encodeURIComponent(o.t.trim()).replace(/[!'()*~.]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); });
    return location.origin + '/#mytl=' + sorted(o.ids).join('.') + (s ? '&t=' + s : '') + (o.c ? '&c=1' : '') + (o.h ? '&h=1' : '');
  }
  function parse() {
    var m = /^#mytl=([^&]*)(.*)$/.exec(location.hash); if (!m) return null;
    var p = new URLSearchParams(m[2].slice(1)), raw = m[1]; try { raw = decodeURIComponent(raw); } catch (e) {}
    return { t: cut(p.get('t')).trim(), ids: uniq(raw.split('.')), c: p.get('c') === '1', h: p.get('h') === '1' };
  }
  function copy() {
    var u = link(cur()), x = t();
    function hand() {
      var i = $('.mtl-url') || D.createElement('input');
      i.className = 'mtl-in mtl-url'; i.readOnly = true; i.value = u; i.setAttribute('aria-label', x.copy); $('.mtl-head').appendChild(i); i.focus(); i.select();
      var ok = false; try { ok = D.execCommand('copy'); } catch (e) {}
      if (ok) i.remove(); toast(ok ? x.copied : x.nocopy);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { toast(x.copied); }, hand); else hand();
  }

  /* ── 인쇄: 창이 열려 있으면 브라우저 메뉴로 인쇄해도 같은 종이가 나온다 ── */
  function sheet() {
    var old = D.getElementById('mtlPrint'); if (old) old.remove();
    if (!isOpen() || !ready()) return;
    var o = tab === 'got' ? got : my, ids = sorted(o.ids), x = t(), p = D.createElement('section');
    p.id = 'mtlPrint'; p.lang = box.lang;
    p.innerHTML = '<h1>' + esc(o.t.trim() || x.mine) + '</h1><p class="mtl-by">' + esc(x.list(ids.length)) + ' · usannote.com</p>' + (o.c && ids.length ? matrix(ids) : '') + '<ol>' + ids.map(function (i) {
      var r = texts[lang()][i];
      return '<li style="' + col(i) + '"><i class="mtl-dot"></i><time>' + esc(when(r[1])) + '</time><div><b>' + esc(r[0]) + '</b>' + (r[2] ? '<p>' + esc(r[2]) + '</p>' : '') + (o.c ? tags(i) : '') + '</div></li>';
    }).join('') + '</ol>';
    D.body.appendChild(p);
  }
  W.addEventListener('beforeprint', sheet);

  /* ── 열기 · 닫기 · 뒤로 가기 ── */
  function mine() { return !!(history.state && history.state.usnMytl); }
  function show(name) {
    tab = name;
    if (!isOpen()) {
      backTo = D.activeElement;
      if (!box.isConnected) D.body.appendChild(box);
      box.showModal(); R.classList.add('mtl-open');
      page = D.createElement('style'); page.textContent = '@page{margin:14mm}'; D.head.appendChild(page);
    }
    draw();
  }
  function open(name) {
    if (!isOpen() && !mine()) { try { history.pushState({ usnMytl: 1 }, ''); } catch (e) {} }
    show(name === 'mine' ? 'mine' : 'all');
  }
  function hide() {
    if (!isOpen()) return;
    clearTimeout(toastT); undo = null; got = null;
    box.close(); R.classList.remove('mtl-open'); if (page) page.remove();
    var p = D.getElementById('mtlPrint'); if (p) p.remove();
    if (backTo && backTo.isConnected && backTo.focus) backTo.focus({ preventScroll: true });
  }
  function close() { var b = mine(); hide(); if (b) history.back(); }
  function fromHash() {
    var o = parse(); if (!o) return false;
    /* 주소로 바로 들어온 경우에도 뒤로 가면 창만 닫히도록, 원래 화면을 한 칸 아래에 깔아 둔다 */
    if (!mine()) { var u = location.href; try { history.replaceState(history.state, '', location.pathname + location.search); history.pushState({ usnMytl: 1 }, '', u); } catch (e) {} }
    got = o; show('got'); return true;
  }
  W.addEventListener('popstate', function () { if (mine()) { if (!isOpen() && !fromHash()) show('mine'); } else hide(); });
  W.addEventListener('hashchange', function () { if (/^#mytl=/.test(location.hash) && !isOpen()) fromHash(); });

  box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  box.addEventListener('keydown', function (e) {
    e.stopPropagation();                                            /* 뒤 화면의 방향키·Esc 단축키가 함께 움직이지 않게 */
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    var a = e.target.closest && e.target.closest('[role="tab"]');
    if (a && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { var s = e.key === 'ArrowRight' ? a.nextElementSibling : a.previousElementSibling; if (s) { var k = s.getAttribute('data-tab'); s.click(); $('[role="tab"][data-tab="' + k + '"]').focus(); } }
  });
  box.addEventListener('input', function (e) {
    if (e.target.hasAttribute('data-title')) { my.t = cut(e.target.value); save(); }
    else if (e.target.type === 'search') { q = e.target.value; rows(); $('.mtl-body').scrollTop = 0; }
  });
  box.addEventListener('click', function (e) {
    if (e.target === box) { var r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); return; }
    var b = e.target.closest('button'); if (!b) return;
    var v, d = b.getAttribute('data-do');
    if ((v = b.getAttribute('data-star'))) return;                  /* 별은 아래 문서 공용 처리 */
    if ((v = b.getAttribute('data-tab'))) { tab = v; draw(); $('.mtl-body').scrollTop = 0; $('[role="tab"][data-tab="' + v + '"]').focus({ preventScroll: true }); return; }
    if (b.hasAttribute('data-g') || b.hasAttribute('data-w')) {
      var n = b.hasAttribute('data-g') ? 'data-g' : 'data-w';
      if (n === 'data-g') fg = b.getAttribute(n); else fw = b.getAttribute(n);
      Array.prototype.forEach.call(b.parentNode.children, function (c) { c.setAttribute('aria-pressed', c === b); });
      rows(); $('.mtl-body').scrollTop = 0; return;
    }
    if ((v = b.getAttribute('data-ev'))) {
      var was = $('.mtl-more'), line = b.parentNode, same = openRow === v;
      if (was) { was.parentNode.querySelector('.mtl-ev').setAttribute('aria-expanded', 'false'); was.remove(); }
      openRow = same ? '' : v; b.setAttribute('aria-expanded', !same);
      if (!same) line.insertAdjacentHTML('beforeend', moreOf(v));
      return;
    }
    if ((v = b.getAttribute('data-del'))) { drop([v]); return; }
    var o = cur();
    if (d === 'close') close();
    else if (d === 'again') draw();
    else if (d === 'cmp' || d === 'hor') { o[d === 'cmp' ? 'c' : 'h'] = !o[d === 'cmp' ? 'c' : 'h']; if (o === my) save(); var y = $('.mtl-body').scrollTop; draw(); $('.mtl-body').scrollTop = y; $('[data-do="' + d + '"]').focus({ preventScroll: true }); }
    else if (d === 'copy') copy();
    else if (d === 'print') { sheet(); W.print(); }
    else if (d === 'undo') { var f = undo; toast(''); $('.mtl-toast').remove(); if (f) f(); }
    else if (d === 'wipe') {
      if (!b.classList.contains('is-sure')) { b.classList.add('is-sure'); b.textContent = t().sure; sureT = setTimeout(function () { b.classList.remove('is-sure'); b.textContent = t().wipe; }, 3500); }
      else drop(my.ids.slice());
    } else if (d === 'keep') {
      var all = uniq(my.ids.concat(sorted(got.ids))), cutOff = all.length === MAX && known(got.ids).some(function (i) { return all.indexOf(i) < 0; });
      if (!my.ids.length) { if (!my.t) my.t = got.t; my.c = got.c; my.h = got.h; }
      my.ids = all; save(); tab = 'mine'; draw(); $('.mtl-body').scrollTop = 0; toast(saveFail ? t().nosave : cutOff ? t().full : t().kept);
    }
  });
  D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-star]'); if (b) { e.stopPropagation(); toggle(b.getAttribute('data-star')); } });

  /* ── 홈: 통합 연표 안 ── */
  function entry(cls, both) {
    var d = D.createElement('div'); d.className = cls;
    d.innerHTML = (both ? '<button type="button" class="is-main" data-mtl-open="all">' + STAR + '<span data-mtl-pick></span></button>' : '') + '<button type="button" data-mtl-open="mine">' + (both ? '' : STAR) + '<span data-mtl-n></span></button>';
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-mtl-open]'); if (b) open(b.getAttribute('data-mtl-open')); });
    return d;
  }
  function label() {
    badges();
    Array.prototype.forEach.call(D.querySelectorAll('[data-mtl-pick]'), function (b) { b.textContent = t().pick; });
  }
  var home = D.querySelector('#trackPanel .track-in');
  if (home) home.insertBefore(entry('mtl-entry', true), home.firstChild);

  /* ── 한능검 3D 연표 허브: 사건 목록을 새로 그릴 때마다 별을 다시 단다 ── */
  var hub = D.getElementById('p-line');
  function hubStars() {
    var list = hub.querySelector('.evs'); if (!list || !data) return;
    if (!hub.querySelector('.mtl-hubbar')) { list.parentNode.insertBefore(entry('mtl-hubbar', false), list); label(); }
    Array.prototype.forEach.call(list.children, function (r) {
      var b = r.firstElementChild, y = b && b.querySelector('small'), n = b && b.querySelector('span'), i;
      if (!y || !n || r.querySelector('.mtl-star') || !has(data.hub, y.textContent + '|' + n.textContent)) return;
      i = data.hub[y.textContent + '|' + n.textContent];
      r.classList.add('mtl-has'); b.insertAdjacentHTML('afterend', starBtn(i, n.textContent));
    });
  }
  if (hub && W.MutationObserver) needEvents().then(function () { new MutationObserver(hubStars).observe(hub, { childList: true }); hubStars(); }, function () {});

  label();
  if (W.MutationObserver) new MutationObserver(function () { label(); stars(); if (isOpen()) draw(); }).observe(R, { attributes: true, attributeFilter: ['data-lang'] });
  W.UsanMyTimeline = { open: open, close: close, ids: function () { return my.ids.slice(); } };
  if (!fromHash() && mine()) show('mine');
})();
