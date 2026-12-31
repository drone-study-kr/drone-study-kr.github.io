/* 우산노트 내 데이터 v1.0 (2027-01-01) — 홈 설정 창의 [내보내기 · 가져오기 · 초기화]
   이 브라우저(localStorage)에 남은 즐겨찾기·단어장·본 지도·퀴즈 점수·모의고사 기록·화면 설정을 JSON 파일 하나로 옮긴다. 서버로 보내는 것은 없다
   · 이 사이트가 쓰는 이름(OWN)만 다룬다. 같은 주소의 우산스펙(/usanspec/)이나 다른 도구의 값은 내보내지도 지우지도 않는다
   · 가져오기: 형식·크기·이름·값을 모두 확인한 뒤에만 쓴다. 쓰다가 실패하면(저장 공간 부족 등) 원래 값으로 되돌린다
     파일에 있는 이름만 바꾸고 나머지는 그대로 둔다. 즐겨찾기와 단어장도 파일의 것으로 바뀌므로 먼저 묻는다
   · 초기화: 두 번 확인한다. 되돌릴 수 없으므로 같은 창에 [먼저 내보내기]를 둔다
   새 저장 이름을 만들 때 usan_ · usannote_ · usn_ 으로 시작하면 저절로 포함된다. 다른 이름이면 OWN 에 더한다 */
(function () {
  'use strict';
  var D = document, W = window, pop = D.getElementById('themePop');
  if (!pop || W.UsanMyData) return;
  var OWN = /^(?:usan_|usannote_|usn_|usanquiz_|s[1-9]_(?:answers|counted|submitted|best|last|timer|mode)$|(?:stats|pick|grad)_q_|prog_ch_|cfg_(?:mode|notesort|statsort|exam_date|target_score)$|firing\.mode$|docent_rate$|(?:cheomseongdae|dabotap|seokgatap)\.ox\.)/;
  var MAX_FILE = 5 * 1024 * 1024, MAX_KEYS = 3000, FORMAT = 1;
  var T = {
    ko: { h: '내 데이터', hint: '이 브라우저에만 저장된 기록을 파일로 옮깁니다.', out: '내보내기', inn: '가져오기', reset: '초기화', cancel: '취소', close: '닫기',
      done: function (n) { return n + '개 항목을 파일로 저장했습니다.'; }, none: '아직 저장된 기록이 없습니다.', failOut: '파일을 만들지 못했습니다.',
      inT: '이 파일로 바꿀까요?', inB: function (d, n) { return d + '에 저장한 ' + n + '개 항목입니다. 지금 브라우저의 같은 항목(즐겨찾기·단어장 포함)이 파일의 내용으로 바뀝니다.'; }, inOk: '바꾸기', inDone: '가져왔습니다. 화면을 새로 엽니다.',
      bad: { type: '우산노트에서 내보낸 파일이 아닙니다.', json: '파일이 깨져 읽을 수 없습니다.', big: '파일이 너무 큽니다(5MB까지).', newer: '더 새로운 형식의 파일입니다. 화면을 새로 연 뒤 다시 시도해 주세요.', empty: '가져올 항목이 없습니다.', full: '저장 공간이 모자라 원래 상태로 되돌렸습니다.' },
      reT: '모든 기록을 지울까요?', reB: function (n) { return '즐겨찾기, 단어장, 본 지도와 퀴즈 점수, 모의고사 기록, 화면 설정 등 ' + n + '개 항목이 지워지며 되돌릴 수 없습니다.'; }, reFirst: '먼저 내보내기', reOk: '모두 지우기', reSure: '한 번 더 누르면 지웁니다', reDone: '모두 지웠습니다. 화면을 새로 엽니다.' },
    en: { h: 'My data', hint: 'Move records kept only in this browser to a file.', out: 'Export', inn: 'Import', reset: 'Reset', cancel: 'Cancel', close: 'Close',
      done: function (n) { return n + ' items saved to a file.'; }, none: 'Nothing has been saved yet.', failOut: 'The file could not be created.',
      inT: 'Replace with this file?', inB: function (d, n) { return n + ' items saved on ' + d + '. Matching items in this browser, including bookmarks and the wordbook, will be replaced by the file.'; }, inOk: 'Replace', inDone: 'Imported. Reloading the page.',
      bad: { type: 'This file was not exported from Usan Note.', json: 'The file is damaged and cannot be read.', big: 'The file is too large (5 MB maximum).', newer: 'This file uses a newer format. Reload the page and try again.', empty: 'There is nothing to import.', full: 'There was not enough storage, so your records were put back as they were.' },
      reT: 'Erase all records?', reB: function (n) { return n + ' items will be erased, including bookmarks, the wordbook, finished maps, quiz scores, mock exam records and display settings. This cannot be undone.'; }, reFirst: 'Export first', reOk: 'Erase all', reSure: 'Press again to erase', reDone: 'All records erased. Reloading the page.' },
    ja: { h: 'マイデータ', hint: 'このブラウザだけに保存された記録をファイルに移します。', out: '書き出し', inn: '読み込み', reset: '初期化', cancel: 'キャンセル', close: '閉じる',
      done: function (n) { return n + '件をファイルに保存しました。'; }, none: '保存された記録はまだありません。', failOut: 'ファイルを作成できませんでした。',
      inT: 'このファイルの内容に置き換えますか？', inB: function (d, n) { return d + 'に保存した' + n + '件です。このブラウザの同じ項目（お気に入りと単語帳を含む）がファイルの内容に置き換わります。'; }, inOk: '置き換える', inDone: '読み込みました。画面を開き直します。',
      bad: { type: 'Usan Note から書き出したファイルではありません。', json: 'ファイルが壊れていて読み取れません。', big: 'ファイルが大きすぎます（5MBまで）。', newer: '新しい形式のファイルです。画面を開き直してからお試しください。', empty: '読み込む項目がありません。', full: '保存容量が足りないため、元の状態に戻しました。' },
      reT: 'すべての記録を消しますか？', reB: function (n) { return 'お気に入り、単語帳、見終えた地図とクイズの点数、模擬試験の記録、画面設定など' + n + '件が消え、元に戻せません。'; }, reFirst: '先に書き出す', reOk: 'すべて消す', reSure: 'もう一度押すと消えます', reDone: 'すべて消しました。画面を開き直します。' },
    'zh-TW': { h: '我的資料', hint: '將只存在此瀏覽器的紀錄移到檔案。', out: '匯出', inn: '匯入', reset: '重設', cancel: '取消', close: '關閉',
      done: function (n) { return '已將 ' + n + ' 個項目存成檔案。'; }, none: '目前還沒有儲存的紀錄。', failOut: '無法建立檔案。',
      inT: '要以這個檔案取代嗎？', inB: function (d, n) { return '這是 ' + d + ' 儲存的 ' + n + ' 個項目。此瀏覽器中相同的項目（包含書籤與單字本）會換成檔案的內容。'; }, inOk: '取代', inDone: '匯入完成，即將重新開啟頁面。',
      bad: { type: '這不是從 Usan Note 匯出的檔案。', json: '檔案已損毀，無法讀取。', big: '檔案太大（上限 5MB）。', newer: '這是較新格式的檔案，請重新開啟頁面後再試一次。', empty: '沒有可匯入的項目。', full: '儲存空間不足，已還原為原本的狀態。' },
      reT: '要清除所有紀錄嗎？', reB: function (n) { return '書籤、單字本、看完的地圖與測驗分數、模擬考紀錄、畫面設定等 ' + n + ' 個項目將被清除，無法復原。'; }, reFirst: '先匯出', reOk: '全部清除', reSure: '再按一次即清除', reDone: '已全部清除，即將重新開啟頁面。' },
    'zh-CN': { h: '我的数据', hint: '将只保存在此浏览器的记录移到文件。', out: '导出', inn: '导入', reset: '重置', cancel: '取消', close: '关闭',
      done: function (n) { return '已将 ' + n + ' 个项目保存为文件。'; }, none: '目前还没有保存的记录。', failOut: '无法创建文件。',
      inT: '要用这个文件替换吗？', inB: function (d, n) { return '这是 ' + d + ' 保存的 ' + n + ' 个项目。此浏览器中相同的项目（包括收藏和单词本）会换成文件的内容。'; }, inOk: '替换', inDone: '导入完成，即将重新打开页面。',
      bad: { type: '这不是从 Usan Note 导出的文件。', json: '文件已损坏，无法读取。', big: '文件太大（上限 5MB）。', newer: '这是较新格式的文件，请重新打开页面后再试。', empty: '没有可导入的项目。', full: '存储空间不足，已恢复为原来的状态。' },
      reT: '要清除所有记录吗？', reB: function (n) { return '收藏、单词本、看完的地图与测验分数、模拟考记录、画面设置等 ' + n + ' 个项目将被清除，无法恢复。'; }, reFirst: '先导出', reOk: '全部清除', reSure: '再按一次即清除', reDone: '已全部清除，即将重新打开页面。' }
  };
  function lang() { var l = D.documentElement.getAttribute('data-lang'); return T[l] ? l : 'ko'; }
  function t() { return T[lang()]; }

  /* ── 저장소 ── */
  function mine() {
    var o = {}, i, k;
    try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (OWN.test(k)) o[k] = localStorage.getItem(k); } } catch (e) {}
    return o;
  }
  function count(o) { return Object.keys(o).length; }
  function pack() { return { app: 'usannote.com', format: FORMAT, savedAt: new Date().toISOString(), data: mine() }; }
  /* 맞으면 {data, savedAt}, 아니면 오류 이름(글자) */
  function check(text) {
    var o, out = {}, n = 0;
    try { o = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { return 'json'; }
    if (!o || typeof o !== 'object' || o.app !== 'usannote.com' || !o.data || typeof o.data !== 'object' || Array.isArray(o.data)) return 'type';
    if (!(+o.format >= 1)) return 'type';
    if (+o.format > FORMAT) return 'newer';
    Object.keys(o.data).forEach(function (k) { if (n < MAX_KEYS && k.length <= 120 && OWN.test(k) && typeof o.data[k] === 'string') { out[k] = o.data[k]; n++; } });
    return n ? { data: out, savedAt: o.savedAt } : 'empty';
  }
  function restore(data) {
    var before = {}, done = [], k;
    try {
      for (k in data) { before[k] = localStorage.getItem(k); localStorage.setItem(k, data[k]); done.push(k); }
      return true;
    } catch (e) {
      try { done.concat(k).forEach(function (x) { localStorage.removeItem(x); }); done.concat(k).forEach(function (x) { if (before[x] !== null && before[x] !== undefined) localStorage.setItem(x, before[x]); }); } catch (e2) {}
      return false;
    }
  }
  function wipe() { try { Object.keys(mine()).forEach(function (k) { localStorage.removeItem(k); }); return true; } catch (e) { return false; } }

  /* ── 파일 ── */
  function stamp(d) { var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function exportFile() {
    var o = pack(), n = count(o.data); if (!n) { say(t().none); return Promise.resolve(false); }
    var name = 'usannote-backup-' + stamp(new Date()) + '.json', blob = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' });
    /* 홈 화면에 추가한 아이폰 앱에서는 내려받기 링크가 듣지 않아 공유 창으로 건넨다 */
    try {
      var f = new File([blob], name, { type: 'application/json' });
      if (navigator.standalone && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(function () { say(t().done(n)); return true; }, function () { return false; });
    } catch (e) {}
    try {
      var u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = name; a.click();   /* 문서에 붙이지 않는다: 홈의 '바깥을 누르면 닫기'와 링크 가로채기가 끼어들지 않게 */
      setTimeout(function () { URL.revokeObjectURL(u); }, 30000); say(t().done(n)); return Promise.resolve(true);
    } catch (e) { say(t().failOut); return Promise.resolve(false); }
  }

  /* ── 화면 ── */
  var css = D.createElement('style');
  css.textContent = '.md-box{margin-top:9px;padding-top:9px;border-top:1px solid var(--line)}.md-h{margin:0;padding:0 2px;font-size:12px;font-weight:800;color:var(--ink)}.md-hint{margin:2px 0 7px;padding:0 2px;font-size:11px;line-height:1.45;color:var(--muted)}' +
    '.md-row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.md-row button,.md-act button{min-width:0;min-height:44px;padding:0 6px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit;font-size:12.5px;font-weight:700;line-height:1.25;cursor:pointer}' +
    '.md-row button:hover,.md-act button:hover{background:var(--soft)}:is(.md-row,.md-act) button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}' +
    '.md-say{margin:7px 0 0;padding:0 2px;font-size:11.5px;line-height:1.45;color:var(--ink);overflow-wrap:anywhere}.md-say:empty{display:none}' +
    '.md-dlg{box-sizing:border-box;width:min(380px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);box-shadow:0 20px 60px rgba(0,0,0,.4)}.md-dlg::backdrop{background:rgba(8,16,28,.6)}' +
    '.md-dlg h2{margin:0;font-size:18px;line-height:1.35}.md-dlg p{margin:9px 0 0;font-size:14px;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere}:lang(ja) .md-dlg p,:lang(zh) .md-dlg p{word-break:normal}.md-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.md-act button{flex:1 1 104px;font-size:14px}.md-act .go{background:var(--navy);border-color:var(--navy);color:#fff}.md-act .del{border-color:#B3261E;color:#B3261E}html[data-theme=dark] .md-act .del{border-color:#FFB4AB;color:#FFB4AB}.md-act .del.sure{background:#B3261E;border-color:#B3261E;color:#fff}';
  D.head.appendChild(css);
  var box = D.createElement('section'); box.className = 'md-box'; box.setAttribute('aria-labelledby', 'mdH');
  box.innerHTML = '<h3 class="md-h" id="mdH"></h3><p class="md-hint"></p><div class="md-row"><button type="button" id="mdOut"></button><button type="button" id="mdIn"></button><button type="button" id="mdReset"></button></div><p class="md-say" role="status" aria-live="polite"></p><input type="file" accept=".json,application/json" hidden tabindex="-1" aria-hidden="true">';
  (pop.querySelector('.tp-about-row') || pop.lastElementChild).insertAdjacentElement('afterend', box);
  var q = function (s) { return box.querySelector(s); }, file = q('input'), note = q('.md-say');
  function say(m) { note.textContent = m; }
  function draw() { var x = t(); q('.md-h').textContent = x.h; q('.md-hint').textContent = x.hint; q('#mdOut').textContent = x.out; q('#mdIn').textContent = x.inn; q('#mdReset').textContent = x.reset; say(''); }
  new MutationObserver(draw).observe(D.documentElement, { attributes: true, attributeFilter: ['data-lang'] });
  draw();

  function ask(title, body, acts) {
    var d = D.createElement('dialog'), h = D.createElement('h2'), p = D.createElement('p'), row = D.createElement('div');
    d.className = 'md-dlg'; h.id = 'mdDlgH'; d.setAttribute('aria-labelledby', 'mdDlgH'); h.textContent = title; p.textContent = body; row.className = 'md-act';
    acts.forEach(function (a) { var b = D.createElement('button'); b.type = 'button'; b.textContent = a.t; if (a.c) b.className = a.c; b.addEventListener('click', function () { a.f(d, b, p); }); row.appendChild(b); });
    d.append(h, p, row); box.appendChild(d);       /* 설정 창 안에 둔다. 밖에 두면 첫 누름이 '바깥을 눌러 접기'로 먹힌다 */
    ['pointerdown', 'mousedown', 'click', 'keydown'].forEach(function (k) { d.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'click' && e.target === d) d.close(); }); });   /* 뒤의 설정 창이 '바깥을 눌렀다'고 보고 닫히지 않게 */
    d.addEventListener('close', function () { d.remove(); }); d.showModal(); row.firstChild.focus();
  }
  function bye(d, msg) { d.querySelector('h2').textContent = msg; d.querySelector('p').textContent = ''; d.querySelector('.md-act').remove(); setTimeout(function () { location.reload(); }, 900); }

  q('#mdOut').addEventListener('click', exportFile);
  q('#mdIn').addEventListener('click', function () { say(''); file.value = ''; file.click(); });
  file.addEventListener('click', function (e) { e.stopPropagation(); });
  file.addEventListener('change', function () {
    var f = file.files && file.files[0], x = t(); if (!f) return;
    if (f.size > MAX_FILE) return say(x.bad.big);
    var r = new FileReader();
    r.onerror = function () { say(x.bad.json); };
    r.onload = function () {
      var c = check(r.result); if (typeof c === 'string') return say(x.bad[c]);
      var when = new Date(c.savedAt); when = isNaN(when) ? '?' : stamp(when);
      ask(x.inT, x.inB(when, count(c.data)), [{ t: x.cancel, f: function (d) { d.close(); } }, { t: x.inOk, c: 'go', f: function (d) { if (restore(c.data)) bye(d, x.inDone); else { d.close(); say(x.bad.full); } } }]);
    };
    r.readAsText(f);
  });
  q('#mdReset').addEventListener('click', function () {
    var x = t(), n = count(mine()); if (!n) return say(x.none); say('');
    ask(x.reT, x.reB(n), [{ t: x.cancel, f: function (d) { d.close(); } }, { t: x.reFirst, f: function () { exportFile(); } },
      { t: x.reOk, c: 'del', f: function (d, b) { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = x.reSure; return; } wipe(); bye(d, x.reDone); } }]);
  });
  W.UsanMyData = { version: '1.0', pack: pack, check: check, restore: restore, wipe: wipe, owns: function (k) { return OWN.test(k); } };
})();
