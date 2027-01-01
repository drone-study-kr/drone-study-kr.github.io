/* 나만의 커스텀 연표 v3.0 (2027-01-01)
   붙이는 법: <link rel="stylesheet" href="/assets/my-timeline/my-timeline.css?v=3.0"> 와 <script src="/assets/my-timeline/my-timeline.js?v=3.0" defer></script>
   · 홈: 통합 연표(#trackPanel) 네모칸 위에 [통합 | 내 연표 (N)]. 내 연표는 그 칸 안에서 바로 바뀌고, 확장 아이콘을 누르면 큰 창으로 열린다
   · 한능검 3D 연표 허브: 사건 줄마다 ☆, 사건 목록 위에 [내 연표 (N)]
   자료  events.json · text-<언어>.json 은 scripts/build_my_timeline.py 가 만든다. 파일을 고치면 아래 V 와 부르는 쪽의 ?v= 를 함께 올린다
   내 연표는 view.html 에서 열고 export.js 로 출력한다. 기존 공유 링크의 출력은 my-timeline-export.js 가 맡는다.
   색    활성 탭은 usn-shell.js 가 <html> 에 넣는 장르 색(--usn-cat), 사건은 events.json 의 장르 색, 출력 배경은 assets/theme-map.json 에서 읽는다
   저장  localStorage usannote_mytl_v1 = {active: 현재 번호, books: [{title, items: [{eventId,star?,memo?}]}], t: 제목, ids: [사건 ID], c: 비교, h: 가로, v: 홈에서 내 연표를 보던 중, x: {b: 출력 배경, p: 출력 모양, h: 출력 가로}}. 서버로 보내지 않는다. 홈 설정의 내보내기·초기화에 저절로 포함된다
   공유  https://usannote.com/#mytl=ID.ID.ID&t=제목&c=1&h=1. # 뒤라서 서버로 가지 않는다. 받은 연표는 따로 보여 주고 받은 사람의 연표를 덮어쓰지 않는다
   예전 공유 링크의 지구본 재생: 지구 타임머신(/museum/earth-time-machine-3d.html) 주소 뒤에 공유 링크와 같은 # 를 붙여 연다. 비행과 핀은 globe-tour.js 가 맡는다. 좌표(events.json 의 5·6번째 칸)가 없는 사건은 세지 않고 'N / 전체 M건'으로 적는다
   뒤로 가기: 큰 창과 미리보기 팝업 가운데 맨 위의 것 하나만 닫힌다. 방문 기록은 assets/shell/usn-back.js 가 맡는다(규격 S23). 여기서 쌓거나 되감지 않는다
   API   UsanMyTimeline.open('all' | 'mine') · close() · ids() */
(function () {
  'use strict';
  var D = document, W = window, R = D.documentElement;
  if (W.UsanMyTimeline || !W.HTMLDialogElement || !HTMLDialogElement.prototype.showModal || /[?&]clean=1\b/.test(location.search)) return;   /* 촬영 화면에는 붙지 않는다 */
  var V = '3.0', BASE = '/assets/my-timeline/', KEY = 'usannote_mytl_v1', MAX = 3000, TMAX = 40;
  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var T = {
    ko: { globe: '지구본 재생', globeN: function (n, m) { return '지구본에서 재생 가능 ' + n + ' / 전체 ' + m + '건'; }, globe0: '사건을 1개 이상 담으면 지구본에서 재생할 수 있습니다.',
      uni: '통합', big: '크게 보기', dl: '저장 · 인쇄 미리보기', toH: '가로로 보기', toV: '세로로 보기', edit: '제목 편집', done: '완료', choose: '사건 고르기', every: '전체', onAll: function (n) { return '보이는 사건 ' + n + '개 모두 담기'; }, offAll: function (n) { return '보이는 사건 ' + n + '개 모두 빼기'; }, put: function (n) { return n + '개를 담았습니다.'; },
      all: '전체 연표', mine: '내 연표', got: '받은 연표', close: '닫기', find: '사건 이름, 연도, 설명으로 찾기', any: '전체', work: '작품', genre: '장르', count: function (a, b) { return a === b ? '사건 ' + b + '개' : '사건 ' + b + '개 중 ' + a + '개'; },
      add: '담기', del: '빼기', none: '조건에 맞는 사건이 없습니다.', load: '불러오는 중', fail: '연표를 불러오지 못했습니다. 연결을 확인한 뒤 다시 눌러 주세요.', again: '다시 불러오기', map: '지도에서 보기', title: '연표 제목', hint: '제목 붙이기 (예: 시험 직전 15선)',
      empty: '아직 담은 사건이 없습니다. 사건 옆의 별을 누르면 여기에 연대순으로 모입니다.', cmp: '비교 모드', copy: '링크 복사', copied: '링크를 복사했습니다.', nocopy: '아래 주소를 길게 눌러 복사해 주세요.', wipe: '전체 비우기', sure: '한 번 더 누르면 비웁니다',
      gone: function (n) { return n + '개를 뺐습니다.'; }, undo: '되돌리기', full: '더 담을 수 없습니다.', gotNote: '공유받은 연표입니다. 내 연표는 그대로 있습니다.', keep: '내 연표에 담기', kept: '내 연표에 담았습니다.', lost: function (n) { return '찾을 수 없는 사건 ' + n + '개는 뺐습니다.'; }, bad: '링크에서 사건을 찾지 못했습니다.',
      era: '시대', sum: '합계', list: function (n) { return '사건 ' + n + '개'; }, nosave: '이 브라우저에 저장하지 못했습니다. 창을 닫으면 사라질 수 있습니다.', g: { w: '전쟁', e: '경제', s: '사회', t: '과학', c: '문화' }, cen: function (n, bc) { return (bc ? '기원전 ' : '') + n + '세기'; } },
    en: { globe: 'Play on globe', globeN: function (n, m) { return 'Playable on the globe: ' + n + ' of ' + m; }, globe0: 'Add at least one event to play your timeline on the globe.',
      uni: 'Combined', big: 'Open larger', dl: 'Save or print preview', toH: 'Show horizontally', toV: 'Show vertically', edit: 'Edit title', done: 'Done', choose: 'Pick events', every: 'All', onAll: function (n) { return n === 1 ? 'Add the event shown' : 'Add all ' + n + ' events shown'; }, offAll: function (n) { return n === 1 ? 'Remove the event shown' : 'Remove all ' + n + ' events shown'; }, put: function (n) { return n === 1 ? '1 event added.' : n + ' events added.'; },
      all: 'All events', mine: 'My timeline', got: 'Shared', close: 'Close', find: 'Search events, years and notes', any: 'All', work: 'Map', genre: 'Topic', count: function (a, b) { return a === b ? b + ' events' : a + ' of ' + b + ' events'; },
      add: 'Add', del: 'Remove', none: 'No events match.', load: 'Loading', fail: 'The timeline could not be loaded. Check your connection and try again.', again: 'Try again', map: 'See it on the map', title: 'Timeline title', hint: 'Name it (e.g. 15 events before the exam)',
      empty: 'Nothing here yet. Tap the star next to an event and it will appear here in date order.', cmp: 'Compare', copy: 'Copy link', copied: 'Link copied.', nocopy: 'Press and hold the address below to copy it.', wipe: 'Clear all', sure: 'Press again to clear',
      gone: function (n) { return n === 1 ? '1 event removed.' : n + ' events removed.'; }, undo: 'Undo', full: 'No more events can be added.', gotNote: 'This timeline was shared with you. Your own timeline is unchanged.', keep: 'Add to my timeline', kept: 'Added to your timeline.', lost: function (n) { return n === 1 ? '1 event could not be found and was left out.' : n + ' events could not be found and were left out.'; }, bad: 'No events were found in this link.',
      era: 'Era', sum: 'Total', list: function (n) { return n === 1 ? '1 event' : n + ' events'; }, nosave: 'This browser could not save your timeline. It may be lost when you close the page.', g: { w: 'War', e: 'Economy', s: 'Society', t: 'Science', c: 'Culture' }, cen: function (n, bc) { var s = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'; return n + s + ' century' + (bc ? ' BC' : ''); } },
    ja: { globe: '地球儀で再生', globeN: function (n, m) { return '地球儀で再生できる出来事 ' + n + ' / 全' + m + '件'; }, globe0: '出来事を1件以上追加すると、地球儀で再生できます。',
      uni: '統合', big: '大きく表示', dl: '保存・印刷プレビュー', toH: '横向きで表示', toV: '縦向きで表示', edit: 'タイトルを編集', done: '完了', choose: '出来事を選ぶ', every: 'すべて', onAll: function (n) { return '表示中の' + n + '件をすべて追加'; }, offAll: function (n) { return '表示中の' + n + '件をすべて外す'; }, put: function (n) { return n + '件を追加しました。'; },
      all: '全体年表', mine: 'マイ年表', got: '共有年表', close: '閉じる', find: '出来事・年・説明で検索', any: 'すべて', work: '作品', genre: 'ジャンル', count: function (a, b) { return a === b ? b + '件' : b + '件中' + a + '件'; },
      add: '追加', del: '外す', none: '条件に合う出来事がありません。', load: '読み込み中', fail: '年表を読み込めませんでした。接続を確認して、もう一度お試しください。', again: 'もう一度読み込む', map: '地図で見る', title: '年表のタイトル', hint: 'タイトルを付ける（例：試験直前の15選）',
      empty: 'まだ何も追加していません。出来事の横の星を押すと、ここに年代順で並びます。', cmp: '比較モード', copy: 'リンクをコピー', copied: 'リンクをコピーしました。', nocopy: '下のアドレスを長押ししてコピーしてください。', wipe: 'すべて外す', sure: 'もう一度押すと空になります',
      gone: function (n) { return n + '件を外しました。'; }, undo: '元に戻す', full: 'これ以上追加できません。', gotNote: '共有された年表です。ご自分の年表はそのまま残っています。', keep: 'マイ年表に追加', kept: 'マイ年表に追加しました。', lost: function (n) { return '見つからない' + n + '件を除きました。'; }, bad: 'リンクに出来事が見つかりませんでした。',
      era: '時代', sum: '合計', list: function (n) { return n + '件'; }, nosave: 'このブラウザに保存できませんでした。画面を閉じると消えることがあります。', g: { w: '戦争', e: '経済', s: '社会', t: '科学', c: '文化' }, cen: function (n, bc) { return (bc ? '紀元前' : '') + n + '世紀'; } },
    'zh-TW': { globe: '地球儀播放', globeN: function (n, m) { return '可在地球儀播放 ' + n + ' / 共 ' + m + ' 個事件'; }, globe0: '加入至少 1 個事件，即可在地球儀上播放。',
      uni: '整合', big: '放大檢視', dl: '儲存・列印預覽', toH: '橫向顯示', toV: '直向顯示', edit: '編輯標題', done: '完成', choose: '挑選事件', every: '全部', onAll: function (n) { return '加入目前顯示的 ' + n + ' 個事件'; }, offAll: function (n) { return '移除目前顯示的 ' + n + ' 個事件'; }, put: function (n) { return '已加入 ' + n + ' 個事件。'; },
      all: '完整年表', mine: '我的年表', got: '收到的年表', close: '關閉', find: '搜尋事件、年份或說明', any: '全部', work: '作品', genre: '類別', count: function (a, b) { return a === b ? '共 ' + b + ' 個事件' : b + ' 個事件中的 ' + a + ' 個'; },
      add: '加入', del: '移除', none: '沒有符合條件的事件。', load: '載入中', fail: '無法載入年表，請確認連線後再試一次。', again: '重新載入', map: '在地圖上查看', title: '年表標題', hint: '取個標題（例：考前必看15則）',
      empty: '還沒有加入任何事件。點選事件旁的星號，就會依年代排列在這裡。', cmp: '比較模式', copy: '複製連結', copied: '已複製連結。', nocopy: '請長按下方網址複製。', wipe: '全部清空', sure: '再按一次即清空',
      gone: function (n) { return '已移除 ' + n + ' 個事件。'; }, undo: '復原', full: '無法再加入更多事件。', gotNote: '這是別人分享的年表，您自己的年表維持不變。', keep: '加入我的年表', kept: '已加入我的年表。', lost: function (n) { return '有 ' + n + ' 個事件找不到，已略過。'; }, bad: '連結中找不到事件。',
      era: '時代', sum: '合計', list: function (n) { return n + ' 個事件'; }, nosave: '此瀏覽器無法儲存年表，關閉頁面後可能會消失。', g: { w: '戰爭', e: '經濟', s: '社會', t: '科學', c: '文化' }, cen: function (n, bc) { return (bc ? '西元前' : '') + n + '世紀'; } },
    'zh-CN': { globe: '地球仪播放', globeN: function (n, m) { return '可在地球仪播放 ' + n + ' / 共 ' + m + ' 个事件'; }, globe0: '加入至少 1 个事件，即可在地球仪上播放。',
      uni: '整合', big: '放大查看', dl: '保存 · 打印预览', toH: '横向显示', toV: '纵向显示', edit: '编辑标题', done: '完成', choose: '挑选事件', every: '全部', onAll: function (n) { return '加入当前显示的 ' + n + ' 个事件'; }, offAll: function (n) { return '移除当前显示的 ' + n + ' 个事件'; }, put: function (n) { return '已加入 ' + n + ' 个事件。'; },
      all: '完整年表', mine: '我的年表', got: '收到的年表', close: '关闭', find: '搜索事件、年份或说明', any: '全部', work: '作品', genre: '类别', count: function (a, b) { return a === b ? '共 ' + b + ' 个事件' : b + ' 个事件中的 ' + a + ' 个'; },
      add: '加入', del: '移除', none: '没有符合条件的事件。', load: '加载中', fail: '无法加载年表，请检查网络连接后重试。', again: '重新加载', map: '在地图上查看', title: '年表标题', hint: '取个标题（例：考前必看15条）',
      empty: '还没有加入任何事件。点按事件旁的星号，就会按年代排列在这里。', cmp: '比较模式', copy: '复制链接', copied: '已复制链接。', nocopy: '请长按下方网址复制。', wipe: '全部清空', sure: '再按一次即清空',
      gone: function (n) { return '已移除 ' + n + ' 个事件。'; }, undo: '撤销', full: '无法再加入更多事件。', gotNote: '这是别人分享的年表，您自己的年表保持不变。', keep: '加入我的年表', kept: '已加入我的年表。', lost: function (n) { return '有 ' + n + ' 个事件找不到，已略过。'; }, bad: '链接中找不到事件。',
      era: '时代', sum: '合计', list: function (n) { return n + ' 个事件'; }, nosave: '此浏览器无法保存年表，关闭页面后可能会消失。', g: { w: '战争', e: '经济', s: '社会', t: '科学', c: '文化' }, cen: function (n, bc) { return (bc ? '公元前' : '') + n + '世纪'; } }
  };
  function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>'; }
  var STAR = svg('<path d="M12 2.8l2.85 5.9 6.45.9-4.7 4.5 1.15 6.4L12 17.4l-5.75 3.1 1.15-6.4-4.7-4.5 6.45-.9z"/>');
  /* 단추 그림: 24칸, 한 가지 굵기의 선 */
  var IC = {
    copy: svg('<path d="M10 14a4.2 4.2 0 0 0 6 0l3.3-3.3a4.2 4.2 0 0 0-6-6L12 6"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3.3 3.3a4.2 4.2 0 0 0 6 6L12 18"/>'),
    dl: svg('<path d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5"/><path d="M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5"/>'),
    hor: svg('<rect x="3" y="4" width="9" height="16" rx="2"/><path d="M15 12h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4"/><path d="M15.5 4.5A4.5 4.5 0 0 1 19.5 9M17.7 7.4L19.5 9.2l1.8-1.8"/>'),
    big: svg('<path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"/>'),
    wipe: svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.2 7l.7 11.2A2 2 0 0 0 8.9 20h6.2a2 2 0 0 0 2-1.8L17.8 7M10 11v5M14 11v5"/>'),
    edit: svg('<path d="M4 20l1-4.2L16.2 4.6a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19zM14 6.8l3.2 3.2"/>'),
    done: svg('<path d="M5 12.5l4.7 4.7L19 7.5"/>'),
    cmp: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.5h16M9.5 4v16M14.75 9.5V20"/>'),
    globe: svg('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.6 2.5 3.9 5.4 3.9 8.6s-1.3 6.1-3.9 8.6c-2.6-2.5-3.9-5.4-3.9-8.6s1.3-6.1 3.9-8.6z"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>')
  };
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
  function htmlLang() { return { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' }[lang()] || lang(); }

  /* ── 저장 ── */
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function validRef(i) { return typeof i === 'string' && /^[a-z][a-z0-9_-]{0,63}$/i.test(i); }
  function uniq(a) { var s = {}; return a.filter(function (i) { return validRef(i) && !has(s, i) && (s[i] = 1); }).slice(0, MAX); }
  function cut(s) { return Array.from(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')).slice(0, TMAX).join(''); }
  function read() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!o || typeof o !== 'object') o = {};
    var x = o.x && typeof o.x === 'object' ? o.x : {};
    var track = o.books && o.books[o.active];
    var ids = track && Array.isArray(track.items) ? track.items.map(function(r){ return r.eventId; }) : o.ids;
    return { books:o.books, active:o.active, t: track ? track.title : cut(o.t), ids: Array.isArray(ids) ? Array.from(new Set(ids.filter(validRef))) : [], c: !!o.c, h: !!o.h, v: !!o.v,
      x: { b: /^(ivory|[a-z_]{2,20}-[ld])$/.test(x.b) ? x.b : 'ivory', p: x.p === 'a' ? 'a' : 'l', h: typeof x.h === 'boolean' ? x.h : null } };
  }
  var my = read(), got = null, saveFail = false;
  function save() {
    // v2 picker and Korean history hub operate on the active book only.
    var track = my.books && my.books[my.active];
    if (track) {
      var refs = new Map(track.items.map(function(r){return [r.eventId,r];}));
      track.items = my.ids.map(function(id){return refs.get(id) || {eventId:id};});
      track.title = my.t;
    }
    try { localStorage.setItem(KEY, JSON.stringify(my)); saveFail = false; } catch (e) { saveFail = true; } badges(); }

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
  function cenOf(i) { var y = data.ev[i][0]; if (y < -3600) return 'k0'; if (y < 0) { var n = Math.max(1, Math.ceil(-Math.floor(y) / 100)); return -n; } return Math.max(1, Math.ceil(Math.floor(y) / 100)); }
  function cenName(c) { return c === 'k0' ? data.eras.k0[li()] : t().cen(Math.abs(c), c < 0); }

  /* ── 화면 두 곳: big = 큰 창(dialog), inl = 홈 통합 연표 칸 안. 그리기와 누름 처리는 함께 쓴다 ── */
  var box = D.createElement('dialog'), inl = null, q = '', fg = '', fw = '', mg = '', page = null, backTo = null;
  var big = { el: box, tab: 'all', row: '' };
  box.id = 'mtl';
  function isOpen() { return box.open; }
  function q1(S, s) { return S.el.querySelector(s); }
  function live(S) { return S && (S === big ? isOpen() : my.v && !inl.el.hidden); }
  function each(f) { [big, inl].forEach(function (S) { if (live(S)) f(S); }); }
  function scroller(S) { return S === big ? q1(S, '.mtl-body') : q1(S, '.mtl-pane'); }

  W.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { my = read(); badges(); stars(); if (inl && inl.uni.hidden !== my.v) home(); } });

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
    each(bulks);
  }
  function badges() { Array.prototype.forEach.call(D.querySelectorAll('[data-mtl-n]'), function (b) { b.textContent = t().mine + ' (' + my.ids.length + ')'; });
    [big, inl].forEach(function (S) { if (S && S.tab !== 'got') Array.prototype.forEach.call(S.el.querySelectorAll('.mtl-ic [data-do]:not([data-do="big"])'), function (b) { b.disabled = !my.ids.length; }); });   /* 담은 것이 없으면 공유 · 저장 · 방향 · 비우기를 쉬게 한다 */
  }
  /* ☆ 전체: 지금 보이는 사건(장르·작품·검색어로 거른 것) 또는 한 시대를 한 번에 담고 뺀다. 일부만 담겨 있으면 나머지를 담는다 */
  function bulkBtn(k, cls) { return '<button type="button" class="mtl-bulk' + (cls || '') + '" data-bulk="' + k + '">' + STAR + '<span>' + esc(t().every) + '</span></button>'; }
  function bulks(S) {
    if (!S.sets) return; var on = {}; my.ids.forEach(function (i) { on[i] = 1; });
    Array.prototype.forEach.call(S.el.querySelectorAll('[data-bulk]'), function (b) {
      var a = S.sets[b.getAttribute('data-bulk')] || [], n = a.filter(function (i) { return has(on, i); }).length, all = n > 0 && n === a.length;
      b.setAttribute('aria-pressed', all ? 'true' : n ? 'mixed' : 'false'); b.disabled = !a.length;
      var s = all ? t().offAll(a.length) : t().onAll(a.length); b.setAttribute('aria-label', s); b.title = s;
    });
  }
  function bulk(S, k) {
    var a = (S.sets && S.sets[k] || []).slice(), was = my.ids.slice(), rest = a.filter(function (i) { return was.indexOf(i) < 0; });
    if (!a.length) return;
    if (!rest.length) { drop(S, a); return; }
    my.ids = uniq(was.concat(rest)); save(); stars();
    toast(saveFail ? t().nosave : t().put(my.ids.length - was.length), undoTo(was));
  }
  function undoTo(was) { return function () { my.ids = was; save(); stars(); each(function (S) { if (S.tab === 'mine') keepPlace(S, draw); }); }; }
  function keepPlace(S, f) {
    var a = scroller(S), y = a ? a.scrollTop : 0, h = q1(S, '.is-h'), x = h ? h.scrollLeft : 0;
    f(S); a = scroller(S); if (a) a.scrollTop = y; h = q1(S, '.is-h'); if (h) h.scrollLeft = x; pages(S);
  }

  /* ── 그리기 ── */
  function shell() {
    var x = t(), tab = big.tab, tabs = [['all', x.all], ['mine', x.mine + ' (' + my.ids.length + ')']];
    if (got) tabs.push(['got', x.got]);
    box.lang = htmlLang();
    box.setAttribute('aria-label', tab === 'all' ? x.all : tab === 'got' ? x.got : x.mine);
    box.classList.toggle('is-dark', !R.hasAttribute('data-theme'));
    box.innerHTML = '<div class="mtl-top"><div class="mtl-tabs" role="tablist">' + tabs.map(function (a) {
      return '<button type="button" role="tab" data-tab="' + a[0] + '" aria-selected="' + (a[0] === tab) + '"' + (a[0] === 'mine' ? ' data-mtl-n' : '') + '>' + esc(a[1]) + '</button>';
    }).join('') + '</div>' + ico('close', 'x', x.close, ' mtl-x', ' data-usn-close') + '</div><div class="mtl-body" role="tabpanel" tabindex="-1"></div><p class="mtl-sr" aria-live="polite"></p>';
  }
  function draw(S) {
    var x = t(), l = lang();
    clearTimeout(S.sureT); S.sets = null;
    if (S === big) shell(); else homeHead();
    var b = q1(S, '.mtl-body');
    b.classList.toggle('mtl-v3', S.tab === 'mine');
    if (S.tab === 'mine') {
      var frame = D.createElement('iframe');
      frame.title = x.mine; frame.className = 'mtl-view'; frame.allowFullscreen = true;
      b.replaceChildren(frame);
      frame.contentWindow.location.replace(BASE + 'view.html?v=3.0&lang=' + l);
      return;
    }
    if (!ready()) {
      b.innerHTML = '<div class="mtl-msg"><p>' + esc(x.load) + '</p></div>';
      need().then(function () { if (live(S) && lang() === l) draw(S); }, function () {
        if (live(S) && lang() === l && !ready()) b.innerHTML = '<div class="mtl-msg"><p>' + esc(x.fail) + '</p><button type="button" class="mtl-b is-main" data-do="again">' + esc(x.again) + '</button></div>';
      });
      return;
    }
    if (S.tab === 'all') drawAll(S, b); else { drawMine(S, b); loadX().catch(function () {}); }
  }
  /* 지구본 재생: 담은 것이 없으면 쉬는 모양이고, 눌러도 안내만 한다 */
  function placed(ids) { return known(ids).filter(function (i) { return data.ev[i].length >= 6; }).length; }
  function globeUrl(o) { return '/museum/earth-time-machine-3d.html?lang=' + lang().toLowerCase() + hash(o); }
  function globeBtn(n, cls) { var x = t(); return '<button type="button" class="' + (cls || 'mtl-b') + ' mtl-globe" data-do="globe" aria-label="' + esc(x.globe) + '" title="' + esc(n ? x.globe : x.globe0) + '"' + (n ? '' : ' aria-disabled="true"') + '>' + IC.globe + (cls ? '' : '<span>' + esc(x.globe) + '</span>') + '</button>'; }
  function globeGo(o) { if (!ready()) return; if (placed(o.ids)) location.href = globeUrl(o); else toast(t().globe0); }
  function ico(d, k, label, cls, more) { return '<button type="button" class="mtl-i' + (cls || '') + '" data-do="' + d + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (more || '') + '>' + IC[k] + '</button>'; }
  /* 공유 · 저장/인쇄 · 세로/가로 · (홈 칸에서만) 크게 보기 · 비우기 */
  function icons(S) {
    var x = t(), o = cur(S), off = o.ids.length ? '' : ' disabled', h = '';
    if (S.tab !== 'all' || S === inl) h += ico('copy', 'copy', x.copy, '', off) + ico('dl', 'dl', x.dl, '', off + ' aria-haspopup="dialog"') + ico('hor', 'hor', o.h ? x.toV : x.toH, '', off);
    if (S === inl) h += ico('big', 'big', x.big, '', ' aria-haspopup="dialog"');
    if (S.tab !== 'got') h += ico('wipe', 'wipe', x.wipe, '', off);
    return '<div class="mtl-ic">' + h + '</div>';
  }

  /* 전체 연표: 세기마다 나눈 사건 목록 */
  function chips(name, label, list, cur, cls) {
    return '<div class="mtl-chips' + (cls || '') + '" role="group" aria-label="' + esc(label) + '">' + list.map(function (a) {
      return '<button type="button" data-' + name + '="' + a[0] + '" aria-pressed="' + (a[0] === cur) + '">' + (a[2] ? '<i class="mtl-dot" style="--g:' + a[2] + '"></i>' : '') + esc(a[1]) + '</button>';
    }).join('') + '</div>';
  }
  function genreList() { return GS.map(function (g) { return [g, t().g[g], data.genres[g]]; }); }
  function drawAll(S, b) {
    var x = t();
    b.innerHTML = '<div class="mtl-find"><div class="mtl-line"><input class="mtl-in" type="search" enterkeyhint="search" autocomplete="off" aria-label="' + esc(x.find) + '" placeholder="' + esc(x.find) + '">'
      + (S === inl ? '<button type="button" class="mtl-b is-main" data-tab="mine">' + IC.done + esc(x.done) + '</button>' : '') + '</div>'
      + chips('g', x.genre, [['', x.any]].concat(genreList()), fg)
      + chips('w', x.work, [['', x.any]].concat(data.works.map(function (w) { return [w.k, w.t[li()]]; })), fw)
      + '<div class="mtl-line mtl-sum"><p class="mtl-num"></p>' + bulkBtn('*') + '</div></div><div class="mtl-pane"><div class="mtl-all"></div></div>';
    q1(S, '.mtl-in').value = q;
    rows(S);
  }
  function rows(S) {
    var x = t(), tx = texts[lang()], ids = Object.keys(data.ev), key = q.trim().toLowerCase().split(/\s+/).filter(Boolean), last = null, h = '';
    var hit = sorted(ids.filter(function (i) {
      if (fg && data.ev[i][1] !== fg || fw && workOf(i) !== fw) return false;
      if (!key.length) return true;
      var s = (tx[i].join(' ') + ' ' + era(i) + ' ' + work(workOf(i)).t[li()]).toLowerCase();
      return key.every(function (k) { return s.indexOf(k) >= 0; });
    }));
    S.sets = { '*': hit };
    hit.forEach(function (i) {
      var c = cenOf(i);
      if (c !== last) { h += (last === null ? '' : '</section>') + '<section class="mtl-sec"><div class="mtl-sh"><h3>' + esc(cenName(c)) + '</h3>' + bulkBtn(c, ' is-s') + '</div>'; last = c; S.sets[c] = []; }
      S.sets[c].push(i); h += row(S, i);
    });
    q1(S, '.mtl-all').innerHTML = h ? h + '</section>' : '<div class="mtl-msg"><p>' + esc(x.none) + '</p></div>';
    q1(S, '.mtl-num').textContent = x.count(hit.length, ids.length);
    bulks(S);
  }
  function row(S, i) {
    var r = texts[lang()][i], on = S.row === i, more = r[2] || mapUrl(i);
    return '<div class="mtl-row" data-row="' + i + '" style="' + col(i) + '"><i class="mtl-dot" aria-hidden="true"></i><button type="button" class="mtl-ev"' + (more ? ' data-ev="' + i + '" aria-expanded="' + on + '"' : '') + '><small>' + esc(when(r[1])) + ' · ' + esc(work(workOf(i)).t[li()]) + '</small><b>' + esc(r[0]) + '</b></button>' + starBtn(i, r[0]) + (on ? moreOf(i) : '') + '</div>';
  }
  function moreOf(i) {
    var r = texts[lang()][i], u = mapUrl(i);
    return '<div class="mtl-more">' + (r[2] ? '<p>' + esc(r[2]) + '</p>' : '') + (u ? '<a href="' + u + '">' + esc(t().map) + '</a>' : '') + '</div>';
  }

  /* 내 연표 · 받은 연표 */
  function cur(S) { return S.tab === 'got' && got ? got : my; }
  function tags(i) { return '<div class="mtl-tags"><span>' + esc(era(i)) + '</span><span class="is-g" style="' + col(i) + '"><i class="mtl-dot"></i>' + esc(t().g[data.ev[i][1]]) + '</span></div>'; }
  function count(ids) { var er = [], n = {}; ids.forEach(function (i) { var e = data.ev[i], k = data.eras[e[2]][li()]; if (er.indexOf(k) < 0) er.push(k); n[k + e[1]] = (n[k + e[1]] || 0) + 1; }); return { er: er, n: n }; }
  function matrix(ids) {
    var x = t(), m = count(ids), er = m.er, n = m.n, gs = GS;
    return '<table class="mtl-cmp"><thead><tr><th scope="col">' + esc(x.era) + '</th>' + gs.map(function (g) { return '<th scope="col" style="--g:' + data.genres[g] + '"><i class="mtl-dot"></i>' + esc(x.g[g]) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + er.map(function (k) { return '<tr><th scope="row">' + esc(k) + '</th>' + gs.map(function (g) { var v = n[k + g]; return v ? '<td class="is-on" style="--g:' + data.genres[g] + '">' + v + '</td>' : '<td></td>'; }).join('') + '</tr>'; }).join('')
      + '</tbody><tfoot><tr><th scope="row">' + esc(x.sum) + '</th>' + gs.map(function (g) { return '<td>' + (er.reduce(function (s, k) { return s + (n[k + g] || 0); }, 0) || '') + '</td>'; }).join('') + '</tr></tfoot></table>';
  }
  function titleRow(S) {
    var x = t();
    return S.edit ? '<input class="mtl-in" data-title maxlength="' + TMAX + '" autocomplete="off" enterkeyhint="done" aria-label="' + esc(x.title) + '" placeholder="' + esc(x.hint) + '">' + ico('title', 'done', x.done)
      : '<h2' + (my.t.trim() ? '' : ' class="is-hint"') + '>' + esc(my.t.trim() || x.title) + '</h2>' + ico('title', 'edit', x.edit);
  }
  function setTitle(S, on) {
    var e = q1(S, '.mtl-ttl'); if (!e || !!S.edit === on) return;
    S.edit = on; e.innerHTML = titleRow(S);
    if (on) { var i = q1(S, '[data-title]'); i.value = my.t; i.focus(); i.select(); }
  }
  function drawMine(S, b) {
    var x = t(), o = cur(S), mine = S.tab === 'mine', ids = sorted(o.ids), show, h = '<div class="mtl-head">';
    S.edit = false;
    if (!mine) h += '<p class="mtl-note">' + esc(ids.length ? x.gotNote : x.bad) + (o.ids.length > ids.length ? '<br>' + esc(x.lost(o.ids.length - ids.length)) : '') + '</p>';
    if (!ids.length) {
      b.innerHTML = h + '</div><div class="mtl-msg">' + (mine ? '<p>' + esc(x.empty) + '</p>' : '') + '<div class="mtl-acts"><button type="button" class="mtl-b is-main" data-tab="all">' + STAR + esc(x.choose) + '</button>' + globeBtn(0) + '</div><p class="mtl-gl">' + esc(x.globe0) + '</p></div>';
      return;
    }
    if (mg && !ids.some(function (i) { return data.ev[i][1] === mg; })) mg = '';
    show = mg ? ids.filter(function (i) { return data.ev[i][1] === mg; }) : ids;
    S.sets = { '*': mine ? show : [] };
    var act = ico('cmp', 'cmp', x.cmp, '', ' aria-pressed="' + o.c + '"')
      + (mine ? '<button type="button" class="mtl-b" data-tab="all">' + IC.plus + esc(x.choose) + '</button>' : '<button type="button" class="mtl-b is-main" data-do="keep">' + STAR + esc(x.keep) + '</button>');
    h += '<div class="mtl-line"><div class="mtl-ttl">' + (mine ? titleRow(S) : '<h2>' + esc(o.t || x.got) + '</h2>') + '</div>' + (S === big ? icons(S) + '</div><div class="mtl-line"><p class="mtl-num">' + esc(x.list(ids.length)) + '</p>' : '') + act + '</div>'
      + '<div class="mtl-line mtl-gline">' + globeBtn(placed(ids)) + '<p class="mtl-gl">' + esc(x.globeN(placed(ids), o.ids.length)) + '</p></div>'
      + '<div class="mtl-line mtl-leg">' + chips('mg', x.genre, genreList(), mg, ' is-leg') + (mine ? bulkBtn('*') : '') + '</div></div>';
    b.innerHTML = h + '<div class="mtl-pane" tabindex="0" role="group" aria-label="' + esc(mine ? x.mine : x.got) + '">' + (o.c ? matrix(show) : '') + '<ol class="mtl-list' + (o.h ? ' is-h" tabindex="0' : '') + '">' + show.map(function (i) { return item(i, mine, o.c); }).join('') + '</ol></div>' + (S === inl ? '<p class="mtl-pg" aria-hidden="true"></p>' : '');
    bulks(S);
    if (S === inl) {
      var p = q1(S, '.mtl-pane'), l = q1(S, '.mtl-list'), f = function () { pages(S); };
      p.addEventListener('scroll', f, { passive: true }); l.addEventListener('scroll', f, { passive: true }); pages(S);
    }
  }
  /* 홈 칸 아래의 1 / 4: 지금 몇 번째 화면을 보고 있는지 */
  function pages(S) {
    var g = S === inl && q1(S, '.mtl-pg'); if (!g) return;
    var h = q1(S, '.is-h'), e = h || q1(S, '.mtl-pane'), size = h ? e.clientWidth : e.clientHeight, full = h ? e.scrollWidth : e.scrollHeight, at = h ? e.scrollLeft : e.scrollTop;
    var n = size ? Math.max(1, Math.ceil((full - 8) / size)) : 1;
    g.textContent = n > 1 ? (at + size >= full - 4 ? n : Math.min(n, Math.floor(at / size + .5) + 1)) + ' / ' + n : '';
    S.el.classList.toggle('is-more', !h && at + size < full - 4);
  }
  function item(i, mine, c) {
    var r = texts[lang()][i];
    return '<li class="mtl-item" style="' + col(i) + '"><i class="mtl-dot" aria-hidden="true"></i><div><small>' + esc(when(r[1])) + '</small><b>' + esc(r[0]) + '</b>' + (r[2] ? '<p>' + esc(r[2]) + '</p>' : '') + (c ? tags(i) : '') + '</div>'
      + (mine ? '<button type="button" class="mtl-star" data-del="' + i + '" aria-pressed="true" aria-label="' + esc(t().del + ': ' + r[0]) + '" title="' + esc(t().del) + '">' + STAR + '</button>' : '') + '</li>';
  }

  /* 알림 */
  var toastT = 0, undo = null;
  function unToast() { clearTimeout(toastT); undo = null; Array.prototype.forEach.call(D.querySelectorAll('.mtl-toast'), function (e) { e.remove(); }); }
  function toast(s, back) {
    unToast(); var S = isOpen() ? big : live(inl) ? inl : null; if (!S) return;
    undo = back || null;
    var p = D.createElement('div'); p.className = 'mtl-toast';
    p.innerHTML = '<span>' + esc(s) + '</span>' + (back ? '<button type="button" data-do="undo">' + esc(t().undo) + '</button>' : '');
    S.el.appendChild(p); var say = q1(S, '.mtl-sr'); if (say) say.textContent = s;
    toastT = setTimeout(unToast, back ? 7000 : 2600);
  }
  function drop(S, ids) {
    var was = my.ids.slice();
    my.ids = was.filter(function (i) { return ids.indexOf(i) < 0; });
    save(); stars(); if (S.tab === 'mine') keepPlace(S, draw);
    toast(t().gone(was.length - my.ids.length), undoTo(was));
    if (S.tab === 'mine') { var f = scroller(S) || q1(S, '.mtl-body'); if (f) f.focus({ preventScroll: true }); }
  }

  /* ── 공유 링크 ── */
  function hash(o) {
    var s = encodeURIComponent(o.t.trim()).replace(/[!'()*~.]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); });
    return '#mytl=' + sorted(o.ids).join('.') + (s ? '&t=' + s : '') + (o.c ? '&c=1' : '') + (o.h ? '&h=1' : '');
  }
  function link(o) { return location.origin + '/' + hash(o); }
  function parse() {
    var m = /^#mytl=([^&]*)(.*)$/.exec(location.hash); if (!m) return null;
    var p = new URLSearchParams(m[2].slice(1)), raw = m[1]; try { raw = decodeURIComponent(raw); } catch (e) {}
    return { t: cut(p.get('t')).trim(), ids: uniq(raw.split('.')), c: p.get('c') === '1', h: p.get('h') === '1' };
  }
  function copy(S) {
    var u = link(cur(S)), x = t();
    function hand() {
      var i = q1(S, '.mtl-url') || D.createElement('input');
      i.className = 'mtl-in mtl-url'; i.readOnly = true; i.value = u; i.setAttribute('aria-label', x.copy); (q1(S, '.mtl-head') || q1(S, '.mtl-find')).appendChild(i); i.focus(); i.select();
      var ok = false; try { ok = D.execCommand('copy'); } catch (e) {}
      if (ok) i.remove(); toast(ok ? x.copied : x.nocopy);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { toast(x.copied); }, hand); else hand();
  }

  /* ── 미리보기 팝업 · 인쇄: my-timeline-export.js ── */
  var XP = null, xw = null;
  function loadX() {
    if (XP) return Promise.resolve(XP);
    if (!xw) xw = new Promise(function (ok, no) {
      var s = D.createElement('script'); s.src = BASE + 'my-timeline-export.js?v=' + V;
      s.onload = function () { XP = W.UsanTimelineExport; XP ? ok(XP) : no(); }; s.onerror = function () { xw = null; s.remove(); no(); }; D.head.appendChild(s);
    });
    return xw;
  }
  function ctx(S) {
    var o = cur(S), x = t(), ids = sorted(o.ids), tx = texts[lang()];
    return { lang: lang(), li: li(), htmlLang: htmlLang(), dark: !R.hasAttribute('data-theme'), title: o.t.trim() || (o === my ? x.mine : x.got), sub: x.list(ids.length), set: my.x, hor: o.h, save: save, close: hidePv,
      genres: GS.map(function (g) { return { k: g, name: x.g[g], color: data.genres[g] }; }), cen: cenName, icon: IC, closeName: x.close,
      globe: { name: x.globe, note: x.globeN(placed(ids), o.ids.length), n: placed(ids), go: function () { globeGo(o); } },
      cmp: o.c ? { head: x.era, sum: x.sum, m: count(ids) } : null,
      ev: ids.map(function (i) { return { id: i, y: data.ev[i][0], g: data.ev[i][1], c: cenOf(i), t: tx[i][0], w: when(tx[i][1]), n: tx[i][2] || '' }; }) };
  }
  var pvS = null;
  function pvOpen() { return !!(XP && XP.isOpen()); }
  function openPv(S) {
    if (!cur(S).ids.length) return;
    Promise.all([loadX(), need()]).then(function () {
      if (pvOpen() || !live(S)) return;
      pvS = S; R.classList.add('mtl-open'); XP.open(ctx(S));
    }, function () { toast(t().fail); });
  }
  function hidePv() { if (!pvOpen()) return; XP.hide(); pvS = null; if (!isOpen()) R.classList.remove('mtl-open'); }
  /* 큰 창이 열려 있으면 브라우저 메뉴로 인쇄해도 같은 종이가 나온다 */
  W.addEventListener('beforeprint', function () { if (XP && ready()) { if (pvOpen()) XP.sheet(); else if (isOpen() && cur(big).ids.length) XP.sheet(ctx(big)); } });
  W.addEventListener('afterprint', function () { if (XP) XP.unsheet(); });

  /* ── 열기 · 닫기 ── */
  function show(name) {
    if (inl) q1(inl,'.mtl-body').replaceChildren();
    big.tab = name;
    if (!isOpen()) {
      backTo = D.activeElement; unToast();
      if (!box.isConnected) D.body.appendChild(box);
      box.showModal(); R.classList.add('mtl-open');
    }
    draw(big);
  }
  function open(name) {
    show(name === 'mine' ? 'mine' : 'all');
  }
  function hide() {
    if (!isOpen()) return;
    unToast(); got = null;
    box.close(); box.replaceChildren(); R.classList.remove('mtl-open');
    home();
    if (backTo && backTo.isConnected && backTo.focus) backTo.focus({ preventScroll: true });
  }
  /* 공유 주소로 들어왔으면 닫을 때 주소의 # 도 지운다. 새로 고쳐도 다시 뜨지 않는다 */
  function close() { hide(); if (/^#mytl=/.test(location.hash)) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} } }
  function fromHash() { var o = parse(); if (!o) return false; got = o; show('got'); return true; }
  W.addEventListener('hashchange', function () { if (/^#mytl=/.test(location.hash) && !isOpen()) fromHash(); });

  box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  box.addEventListener('keydown', function (e) {
    e.stopPropagation();                                            /* 뒤 화면의 방향키·Esc 단축키가 함께 움직이지 않게 */
    if (e.key === 'Escape' && !big.edit) { e.preventDefault(); close(); }
  });
  function wire(S) {
    S.el.addEventListener('keydown', function (e) {
      if (S.edit && e.target.hasAttribute('data-title') && !e.isComposing && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); e.stopPropagation(); setTitle(S, false); var p = q1(S, '[data-do="title"]'); if (p) p.focus({ preventScroll: true }); return; }
      var a = e.target.closest && e.target.closest('[role="tab"]');
      if (a && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { var s = e.key === 'ArrowRight' ? a.nextElementSibling : a.previousElementSibling; if (s) { var k = s.getAttribute('data-tab') || s.getAttribute('data-seg'); s.click(); s = q1(S, '[role="tab"][data-tab="' + k + '"],[role="tab"][data-seg="' + k + '"]'); if (s) s.focus({ preventScroll: true }); } }
    });
    S.el.addEventListener('input', function (e) {
      if (e.target.hasAttribute('data-title')) { my.t = cut(e.target.value); save(); }
      else if (e.target.type === 'search') { q = e.target.value; rows(S); scroller(S).scrollTop = 0; }
    });
    S.el.addEventListener('focusout', function (e) { if (S.edit && e.target.hasAttribute('data-title') && D.hasFocus()) setTimeout(function () { if (S.edit && D.activeElement !== q1(S, '[data-title]')) setTitle(S, false); }, 200); });
    S.el.addEventListener('click', function (e) { press(S, e); });
  }
  function press(S, e) {
    if (e.target === box) { var r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); return; }
    var b = e.target.closest('button'); if (!b) return;
    var v, d = b.getAttribute('data-do'), x = t();
    if (b.hasAttribute('data-star')) return;                        /* 별은 아래 문서 공용 처리 */
    if (b.hasAttribute('data-bulk')) { bulk(S, b.getAttribute('data-bulk')); return; }
    if ((v = b.getAttribute('data-seg'))) { my.v = v === 'mine'; if (my.v && !S.tab) S.tab = 'mine'; save(); home(); v = q1(S, '[data-seg="' + v + '"]'); if (v) v.focus({ preventScroll: true }); return; }
    if ((v = b.getAttribute('data-tab'))) { S.tab = v; unToast(); draw(S); if (scroller(S)) scroller(S).scrollTop = 0; v = q1(S, '[role="tab"][data-tab="' + v + '"]') || q1(S, '.mtl-body'); v.focus({ preventScroll: true }); return; }
    if (b.hasAttribute('data-mg')) { v = b.getAttribute('data-mg'); mg = mg === v ? '' : v; var left = b.parentNode.scrollLeft; draw(S); v = q1(S, '[data-mg="' + v + '"]'); if (v) { v.parentNode.scrollLeft = left; v.focus({ preventScroll: true }); } return; }
    if (b.hasAttribute('data-g') || b.hasAttribute('data-w')) {
      if (b.hasAttribute('data-g')) fg = b.getAttribute('data-g'); else fw = b.getAttribute('data-w');
      Array.prototype.forEach.call(b.parentNode.children, function (c) { c.setAttribute('aria-pressed', c === b); });
      rows(S); scroller(S).scrollTop = 0; return;
    }
    if ((v = b.getAttribute('data-ev'))) {
      var was = q1(S, '.mtl-more'), line = b.parentNode, same = S.row === v;
      if (was) { was.parentNode.querySelector('.mtl-ev').setAttribute('aria-expanded', 'false'); was.remove(); }
      S.row = same ? '' : v; b.setAttribute('aria-expanded', !same);
      if (!same) line.insertAdjacentHTML('beforeend', moreOf(v));
      return;
    }
    if ((v = b.getAttribute('data-del'))) { drop(S, [v]); return; }
    var o = cur(S);
    if (d === 'close') close();
    else if (d === 'again') draw(S);
    else if (d === 'title') setTitle(S, !S.edit);
    else if (d === 'big') open(!my.v || S.tab === 'all' ? 'all' : 'mine');
    else if (d === 'cmp' || d === 'hor') {
      o[d === 'cmp' ? 'c' : 'h'] = !o[d === 'cmp' ? 'c' : 'h']; if (o === my) save();
      if (S.tab === 'all') S.tab = 'mine';
      draw(S); if (S === big) scroller(S).scrollTop = 0; v = q1(S, '[data-do="' + d + '"]'); if (v) v.focus({ preventScroll: true });
    }
    else if (d === 'copy') { if (ready()) copy(S); }
    else if (d === 'dl') openPv(S);
    else if (d === 'globe') globeGo(o);
    else if (d === 'undo') { var f = undo; unToast(); if (f) f(); }
    else if (d === 'wipe') {
      if (!b.classList.contains('is-sure')) {
        b.classList.add('is-sure'); b.setAttribute('aria-label', x.sure); b.title = x.sure; toast(x.sure);
        S.sureT = setTimeout(function () { b.classList.remove('is-sure'); b.setAttribute('aria-label', x.wipe); b.title = x.wipe; }, 3500);
      } else { clearTimeout(S.sureT); b.classList.remove('is-sure'); drop(S, my.ids.slice()); }
    } else if (d === 'keep') {
      var all = uniq(my.ids.concat(sorted(got.ids))), cutOff = all.length === MAX && known(got.ids).some(function (i) { return all.indexOf(i) < 0; });
      if (!my.ids.length) { if (!my.t) my.t = got.t; my.c = got.c; my.h = got.h; }
      my.ids = all; save(); S.tab = 'mine'; draw(S); scroller(S).scrollTop = 0; toast(saveFail ? t().nosave : cutOff ? t().full : t().kept);
    }
  }
  wire(big);
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-star]'); if (!b) return;
    e.stopPropagation(); toggle(b.getAttribute('data-star'));
  });

  /* ── 홈: 통합 연표 칸. 원래 있던 범위 칩 · 안내 · 막대는 .mtl-uni 로 옮겨 담고, 내 연표는 같은 칸에서 자리를 바꿔 선다 ── */
  function homeHead() {
    var x = t(), on = my.v, h = inl.el.firstChild;
    inl.el.lang = htmlLang();
    h.innerHTML = '<div class="mtl-seg" role="tablist" aria-label="' + esc(x.mine) + '"><button type="button" role="tab" data-seg="uni" aria-selected="' + !on + '">' + esc(x.uni) + '</button><button type="button" role="tab" data-seg="mine" data-mtl-n aria-selected="' + on + '">' + esc(x.mine + ' (' + my.ids.length + ')') + '</button></div>'
      + '<div class="mtl-ic">' + ico('big', 'big', x.big, '', ' aria-haspopup="dialog"') + '</div>';
  }
  function home() {
    badges(); if (!inl) return;
    inl.uni.hidden = my.v; q1(inl, '.mtl-body').hidden = !my.v;
    if (my.v) draw(inl); else { q1(inl,'.mtl-body').replaceChildren(); homeHead(); inl.el.classList.remove('is-more'); }
  }
  (function () {
    var host = D.querySelector('#trackPanel .track-in'); if (!host) return;
    var c = D.createElement('div'), u = D.createElement('div'); c.className = 'mtl-card'; u.className = 'mtl-uni';
    while (host.firstChild) u.appendChild(host.firstChild);
    c.innerHTML = '<div class="mtl-bar"></div><div class="mtl-body" role="tabpanel" tabindex="-1"></div><p class="mtl-sr" aria-live="polite"></p>';
    c.insertBefore(u, c.children[1]); host.appendChild(c);
    inl = { el: c, uni: u, tab: 'mine', row: '' }; wire(inl); home();
    if (W.ResizeObserver) new ResizeObserver(function () { if (my.v) pages(inl); }).observe(c);
  })();

  /* ── 한능검 3D 연표 허브: 사건 목록을 새로 그릴 때마다 별을 다시 단다 ── */
  var hub = D.getElementById('p-line');
  function hubStars() {
    var list = hub.querySelector('.evs'); if (!list || !data) return;
    if (!hub.querySelector('.mtl-hubbar')) {
      var d = D.createElement('div'); d.className = 'mtl-hubbar';
      d.innerHTML = '<button type="button">' + STAR + '<span data-mtl-n></span></button>'; d.firstChild.addEventListener('click', function () { open('mine'); });
      list.parentNode.insertBefore(d, list); badges();
    }
    Array.prototype.forEach.call(list.children, function (r) {
      var b = r.firstElementChild, y = b && b.querySelector('small'), n = b && b.querySelector('span'), i;
      if (!y || !n || r.querySelector('.mtl-star') || !has(data.hub, y.textContent + '|' + n.textContent)) return;
      i = data.hub[y.textContent + '|' + n.textContent];
      r.classList.add('mtl-has'); b.insertAdjacentHTML('afterend', starBtn(i, n.textContent));
    });
  }
  if (hub && W.MutationObserver) needEvents().then(function () { new MutationObserver(hubStars).observe(hub, { childList: true }); hubStars(); }, function () {});

  badges();
  // Change the language in place so an active tour keeps its playback position.
  function translateFrame(S) {
    var frame = S && q1(S, 'iframe.mtl-view');
    if (!frame) return false;
    frame.title = t().mine;
    function translate() {
      var picker = frame.contentDocument && frame.contentDocument.getElementById('language');
      if (!picker) return false;
      picker.value = lang().toLowerCase();
      picker.dispatchEvent(new frame.contentWindow.Event('change'));
      return true;
    }
    if (!translate()) frame.addEventListener('load', translate, { once: true });
    return true;
  }
  if (W.MutationObserver) new MutationObserver(function () {
    if (inl) homeHead();
    if (isOpen()) {
      if (translateFrame(big)) {
        box.lang = htmlLang(); box.setAttribute('aria-label', t().mine);
        q1(big, '[data-tab="all"]').textContent = t().all;
        var closeButton = q1(big, '[data-usn-close]');
        closeButton.title = t().close; closeButton.setAttribute('aria-label', t().close);
        if (got) q1(big, '[data-tab="got"]').textContent = t().got;
      } else draw(big);
    } else if (!translateFrame(inl)) home();
    badges(); stars();
    if (pvOpen()) need().then(function () { if (pvOpen() && pvS) XP.open(ctx(pvS)); }, function () {});
  }).observe(R, { attributes: true, attributeFilter: ['data-lang'] });
  if (W.USN_BACK) {
    W.USN_BACK.add({id:'my-timeline',sel:'#mtl[open]',close:close});
    W.USN_BACK.add({id:'timeline-panel',sel:'iframe.mtl-view',on:function(f){
      return !!f.contentDocument?.querySelector('dialog[open]');
    },close:function(f){ f.contentDocument.querySelector('[data-usn-close]').click(); }});
  }
  W.UsanMyTimeline = { open: open, close: close, ids: function () { return my.ids.slice(); } };
  fromHash();
})();
