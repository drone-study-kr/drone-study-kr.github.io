/* 우산노트 'AI로 더 묻기' v1.1 (2027-01-02) — 지도 · museum · specials · 3D 영상 · 문화재 3편 · 단어장의 명언 탭 공용 (규격 S29)
   방문자가 평소 쓰는 AI 를 새 탭으로 열고, 지금 보는 장면과 출처 주소를 질문에 담아 준다.
   우산노트는 질문을 받거나 저장하지 않는다. AI 를 부르는 서버도 열쇠(API key)도 없다. 이 브라우저에 남는 것은 고른 기본 AI 이름 하나(usannote_ask_v1)뿐이다.

   · ChatGPT · Claude · Perplexity 는 주소의 q 에 질문을 담는다. Gemini 는 주소로 질문을 받지 않아 복사한 뒤 연다
   · 주소가 MAX 를 넘으면 요약 → 제목 → 질문 차례로 줄이고, 줄이지 않은 글을 클립보드에 담는다. 출처 주소는 끝까지 남긴다
   · [이 AI를 기본으로 기억하기]를 켜고 AI 를 고르면 다음부터 단추 한 번에 그 AI 가 열린다. 길게 누르면(0.5초) 늘 팝업이 열려 다른 AI 를 고른다
   · 단추는 어디서나 반짝임 아이콘 하나다(30×30, 누르는 자리 44px). 'AI' 라는 글자나 배지를 화면에 적지 않는다. 이름은 aria-label 과 title 이 갖는다
   · 팝업이 떠 있을 때 뒤로 가기는 팝업만 닫는다(assets/shell/usn-back.js, S23)
   · 단추 자리: 화면 위에 따로 띄우지 않는다. ⚙ 패널의 맨 윗줄(usn-shell.js 의 .usn-askrow), 명작관·스페셜 설명 카드의 머리줄, 지도 학습 모드의 장면 설명, 명언 카드. 패널이 없는 3D 영상은 위쪽 막대 아래, 문화재 3편은 핀 설명 안
   · 색은 작품 색 60%(서명 우산의 안쪽과 같다)

   붙이는 법   </body> 앞   <script src="../assets/usannote-ask.js?v=1.1" defer></script>
   다른 화면에서   USANNOTE_ASK.pill(function(){ return {work,no,total,title,year,lines:[…],url,quote} })  → 단추 요소
   검사   node scripts/test_ask.js */
(function (root, make) {
  var core = make();
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }
  if (!root.USANNOTE_ASK) { root.USANNOTE_ASK = core; core.start(root, root.document); }
})(typeof window === 'object' ? window : this, function () {
'use strict';
var MAX = 4000;      /* 주소 전체 길이(부호화한 글자 수). 한글 한 자는 9자가 된다 */
var ASK_MAX = 600;   /* 추가 질문 입력란 */
var AIS = [
  { id: 'chatgpt', name: 'ChatGPT', base: 'https://chatgpt.com/?q=' },
  { id: 'claude', name: 'Claude', base: 'https://claude.ai/new?q=' },
  { id: 'gemini', name: 'Gemini', open: 'https://gemini.google.com/app' },
  { id: 'perplexity', name: 'Perplexity', base: 'https://www.perplexity.ai/search?q=' }
];
var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
var TX = {
  ask:    ['AI로 더 묻기', 'Ask an AI', 'AIにもっと聞く', '用 AI 繼續問', '用 AI 继续问'],
  direct: ['{n}에 바로 묻기', 'Ask {n} now', '{n}にすぐ聞く', '直接問 {n}', '直接问 {n}'],
  hold:   ['{n}에 바로 묻기 · 길게 누르면 다른 AI 고르기', 'Ask {n} now · hold to choose another AI', '{n}にすぐ聞く・長押しで別のAIを選ぶ', '直接問 {n} · 長按可選擇其他 AI', '直接问 {n} · 长按可选择其他 AI'],
  row:    ['이 내용 더 묻기', 'Ask more about this', 'この内容をもっと聞く', '繼續詢問這個內容', '继续询问这个内容'],
  close:  ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  q:      ['궁금한 점 (선택)', 'Your question (optional)', '聞きたいこと（任意）', '想問的問題（選填）', '想问的问题（选填）'],
  hint:   ['비워 두면 이 장면의 설명을 부탁합니다', 'Leave blank to ask for more about this scene', '空欄なら、この場面の説明を頼みます', '留空則請 AI 說明這個場景', '留空则请 AI 说明这个场景'],
  hintW:  ['비워 두면 이 작품의 설명을 부탁합니다', 'Leave blank to ask for more about this work', '空欄なら、この作品の説明を頼みます', '留空則請 AI 說明這部作品', '留空则请 AI 说明这部作品'],
  hintQ:  ['비워 두면 이 말의 배경과 뜻을 묻습니다', 'Leave blank to ask about this quote', '空欄なら、この言葉の背景と意味を聞きます', '留空則詢問這句話的背景與意思', '留空则询问这句话的背景与意思'],
  paste:  ['복사한 뒤 붙여넣기', 'Copy, then paste', 'コピーして貼り付け', '複製後貼上', '复制后粘贴'],
  copy:   ['질문만 복사하기', 'Copy the question only', '質問だけコピー', '只複製問題', '只复制问题'],
  keep:   ['이 AI를 기본으로 기억하기', 'Remember this AI as my default', 'このAIを既定として記憶する', '記住這個 AI 作為預設', '记住这个 AI 作为默认'],
  keepOn: ['이제 AI를 고르면 다음부터 단추 한 번에 열립니다. 길게 누르면 다시 고를 수 있습니다', 'Now pick an AI. Next time one tap opens it. Hold the button to choose again', 'AIを選ぶと、次からワンタップで開きます。長押しで選び直せます', '選擇 AI 後，下次點一下即可開啟，長按可重新選擇', '选择 AI 后，下次点一下即可打开，长按可重新选择'],
  keepNo: ['기본 AI를 해제했습니다', 'Default AI cleared', '既定のAIを解除しました', '已取消預設 AI', '已取消默认 AI'],
  see:    ['보낼 질문 보기', 'Preview the question', '送る質問を見る', '預覽要送出的問題', '预览要发送的问题'],
  copied: ['질문을 복사했습니다', 'Question copied', '質問をコピーしました', '已複製問題', '已复制问题'],
  gem:    ['질문을 복사했습니다. Gemini 입력란에 붙여 넣으세요', 'Question copied. Paste it into Gemini', '質問をコピーしました。Geminiの入力欄に貼り付けてください', '已複製問題，請貼到 Gemini 的輸入框', '已复制问题，请粘贴到 Gemini 的输入框'],
  cut:    ['글이 길어 줄여서 보냅니다. 전체 질문은 복사해 두었습니다', 'Shortened to fit. The full question is on your clipboard', '長いため短くして送ります。全文はコピーしてあります', '內容較長，已縮短後送出；完整問題已複製', '内容较长，已缩短后发送；完整问题已复制'],
  cutPre: ['글이 길어 줄여서 보냅니다. 전체 질문은 함께 복사됩니다', 'This will be shortened to fit. The full question is copied too', '長いため短くして送ります。全文も一緒にコピーされます', '內容較長，將縮短後送出，並複製完整問題', '内容较长，将缩短后发送，并复制完整问题'],
  noCopy: ['복사하지 못했습니다. 아래 글을 길게 눌러 복사해 주세요', 'Could not copy. Press and hold the text below to copy it', 'コピーできませんでした。下の文を長押ししてコピーしてください', '無法複製，請長按下方文字複製', '无法复制，请长按下方文字复制'],
  scene:  ['장면 {n}', 'Scene {n}', '場面 {n}', '場景 {n}', '场景 {n}'],
  sum:    ['요약', 'Summary', '要約', '摘要', '摘要'],
  quote:  ['명언', 'Quote', '名言', '名言', '名言'],
  src:    ['출처', 'Source', '出典', '來源', '来源'],
  ques:   ['질문', 'Question', '質問', '問題', '问题'],
  d0: ['이 장면의 배경과 결과를 더 자세히 설명해 주세요. 학자들의 의견이 갈리거나 확실하지 않은 내용은 그렇다고 알려 주세요.',
       'Please explain the background and outcome of this scene in more detail. Point out anything that is uncertain or that scholars disagree on.',
       'この場面の背景と結果をもっと詳しく説明してください。研究者の意見が分かれる点や確かでない点は、そのように示してください。',
       '請更詳細說明這個場景的背景與結果。若有學者看法不同或尚未確定的內容，也請註明。',
       '请更详细地说明这个场景的背景与结果。如有学者看法不同或尚未确定的内容，也请注明。'],
  d1: ['이 말이 나온 배경과 뜻을 설명해 주세요. 실제로 남은 기록인지, 뒷날 전해진 말인지도 알려 주세요.',
       'Please explain the background and meaning of this quote. Is it recorded at the time, or attributed later?',
       'この言葉の背景と意味を説明してください。当時の記録に残る言葉か、後の時代に伝えられた言葉かも教えてください。',
       '請說明這句話的背景與意思，並告訴我它是當時留下的紀錄，還是後世流傳的說法。',
       '请说明这句话的背景与意思，并告诉我它是当时留下的记录，还是后世流传的说法。'],
  /* 장면이 정해지지 않았을 때(여는 화면 · 전체 보기) */
  d2: ['이 작품이 다루는 내용의 배경과 핵심을 설명해 주세요. 학자들의 의견이 갈리거나 확실하지 않은 내용은 그렇다고 알려 주세요.',
       'Please explain the background and key points of what this work covers. Point out anything that is uncertain or that scholars disagree on.',
       'この作品が扱う内容の背景と要点を説明してください。研究者の意見が分かれる点や確かでない点は、そのように示してください。',
       '請說明這部作品所談內容的背景與重點。若有學者看法不同或尚未確定的內容，也請註明。',
       '请说明这部作品所讲内容的背景与重点。如有学者看法不同或尚未确定的内容，也请注明。']
};
function T(k, L, n) { return TX[k][L].replace('{n}', n); }
function langIndex(v) { v = String(v || 'ko').toLowerCase(); return /^ko/.test(v) ? 0 : /^ja/.test(v) ? 2 : /^zh/.test(v) ? (/tw|hk|mo|hant/.test(v) ? 3 : 4) : 1; }

/* ═ 글 다듬기 ═ */
function plain(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
/* 글자 하나가 반으로 잘리지 않게 센다 */
function clip(s, n) { var a = Array.from(s); return a.length <= n ? s : a.slice(0, Math.max(0, n - 1)).join('').replace(/[\s,、，·]+$/, '') + '…'; }
/* 문장 나누기. 1099.7.15 나 5.2 같은 숫자 사이의 점에서는 나누지 않는다 */
function sentences(s) { return plain(s).replace(/([。！？][」』”’）]*)(?=.)/g, '$1\n').replace(/([.!?]["'”’)\]]*)\s+(?=\S)/g, '$1\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
function two(s, L) { return sentences(s).slice(0, 2).map(function (x) { return clip(x, L === 1 ? 220 : 120); }); }

/* ═ 질문 만들기 ═  c = { work, no, total, title, year, lines, url, quote }
   [작품 · 장면 2/10 · 제목 · 연도] / 요약 2줄 / 출처 / 질문 */
function compose(c, q, L, o) {
  o = o || {};
  var t = o.title ? clip(plain(c.title), o.title) : plain(c.title), w = plain(c.work), lines = (c.lines || []).map(plain).filter(Boolean).slice(0, o.lines == null ? 2 : o.lines), out = [];
  if (o.line) lines = lines.map(function (x) { return clip(x, o.line); });
  var head = [w, c.no ? T('scene', L, c.total ? c.no + '/' + c.total : c.no) : '', t && t !== w ? t : '', plain(c.year)].filter(Boolean).join(' · ');
  if (head) out.push('[' + head + ']');
  if (lines.length) out.push(T(c.quote ? 'quote' : 'sum', L) + ':\n' + lines.map(function (x) { return '- ' + x; }).join('\n'));
  if (c.url) out.push(T('src', L) + ': ' + c.url);
  q = String(q || '').replace(/\r\n?/g, '\n').trim();
  return out.join('\n') + '\n\n' + T('ques', L) + ': ' + (q ? (o.ask ? clip(q, o.ask) : q) : T(c.quote ? 'd1' : t && t !== w ? 'd0' : 'd2', L));
}
/* 짝이 없는 서로게이트가 있으면 encodeURIComponent 가 멈추므로 먼저 바꿔 둔다 */
function enc(s) { return encodeURIComponent(s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1\uFFFD')); }
var STEPS = [{}, { line: 80 }, { lines: 1, line: 80 }, { lines: 0 }, { lines: 0, title: 40 }];
/* 돌려주는 값: url 열 주소 · full 줄이지 않은 질문 · text 주소에 담은 질문 · copy 먼저 복사해야 하는지 · cut 줄였는지 */
function link(id, c, q, L, max) {
  var ai = AIS.filter(function (a) { return a.id === id; })[0], full = compose(c, q, L), i, t, u, n;
  if (!ai) return null;
  if (!ai.base) return { url: ai.open, full: full, text: full, copy: true, cut: false };
  max = max || MAX;
  for (i = 0; i < STEPS.length; i++) { t = compose(c, q, L, STEPS[i]); u = ai.base + enc(t); if (u.length <= max) return { url: u, full: full, text: t, copy: i > 0, cut: i > 0 }; }
  for (n = Math.min(ASK_MAX, Array.from(String(q || '')).length); n >= 0; n -= 20) { t = compose(c, q, L, { lines: 0, title: 40, ask: Math.max(1, n) }); u = ai.base + enc(t); if (u.length <= max) break; }
  return { url: u, full: full, text: t, copy: true, cut: true };
}

/* ═ 3D 영상(플레이어 9편)의 자막에서 지금 장면 읽기 ═ */
function srt(s) {
  function sec(x) { var m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(x); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + m[4] / 1000 : 0; }
  return String(s || '').replace(/\r/g, '').split(/\n{2,}/).map(function (b) { var l = b.trim().split('\n'), k = l.findIndex(function (x) { return x.indexOf('-->') > 0; }); if (k < 0) return null; var p = l[k].split('-->'); return { a: sec(p[0]), b: sec(p[1]), text: l.slice(k + 1).map(plain).filter(Boolean) }; }).filter(function (x) { return x && x.text.length; });
}
function yearText(n, L) { var b = Math.abs(n); return n < 0 ? [`기원전 ${b}년`, `${b} BC`, `紀元前${b}年`, `西元前${b}年`, `公元前${b}年`][L] : [`${b}년`, `${b}`, `${b}年`, `${b}年`, `${b}年`][L]; }
function film(scenes, cues, t, L) {
  var i = -1, s, m, h, y, c; scenes.forEach(function (x, k) { if (x.start <= t + .01) i = k; }); if (i < 0) return null;
  s = scenes[i]; c = cues.filter(function (x) { return x.a >= s.start - .05 && x.a < (s.end || 1e9) - .05; }); if (!c.length) return { no: i + 1, total: scenes.length, lines: [] };
  /* '고구려군 : 수나라군' 같은 화면 이름표는 요약으로 쓰지 않는다 */
  h = c[0]; m = c.slice(1).filter(function (x) { return !/\s[:：]\s/.test(x.text.join(' ')); }); y = (s.beats || []).map(function (b) { return b.year; }).filter(function (v) { return typeof v === 'number'; });
  var past = m.filter(function (x) { return x.a <= t + .05; }).slice(-2); if (past.length < 2) past = m.slice(0, 2);
  return { no: i + 1, total: scenes.length, title: h.text[0].replace(/^(?:제\s*\d+\s*장|chapter\s+\d+|第\s*\d+\s*章)\s*[·.:：]?\s*/i, ''), year: h.text[1] || (y.length ? yearText(y[0], L) + (y[y.length - 1] !== y[0] ? ' ~ ' + yearText(y[y.length - 1], L) : '') : ''), lines: past.map(function (x) { return x.text.join(' '); }) };
}

return { version: '1.0', AIS: AIS, LANGS: LANGS, TX: TX, MAX: MAX, langIndex: langIndex, compose: compose, link: link, two: two, sentences: sentences, srt: srt, film: film, start: start };

/* ════════ 화면 ════════ */
function start(w, d) {
  var api = w.USANNOTE_ASK, R = d.documentElement, KEY = 'usannote_ask_v1', HERE = d.currentScript && d.currentScript.src || location.origin + '/assets/usannote-ask.js', SITE = 'https://usannote.com/';
  /* 촬영 화면(?clean=1)과 홈의 미리보기 안에서는 나오지 않는다 */
  var qs = new URLSearchParams(location.search), off = /^(1|true|yes)$/i.test(qs.get('clean') || '') || qs.get('preview') === '60' || qs.get('wm') === '1'; try { off = off || w.self !== w.top; } catch (e) { off = true; }
  var slug = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, ''), pills = [];
  function li() { return langIndex(R.getAttribute('data-lang') || R.lang); }
  function $(s) { return d.querySelector(s); }
  function saved() { try { var v = localStorage.getItem(KEY); return AIS.some(function (a) { return a.id === v; }) ? v : ''; } catch (e) { return ''; } }
  function save(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} pills.forEach(function (p) { p.draw(); }); }
  function nameOf(id) { return AIS.filter(function (a) { return a.id === id; })[0].name; }

  /* ── 지금 장면 ── */
  function lc() { return LANGS[li()].toLowerCase(); }
  function page() { var c = $('link[rel="canonical"]'); return c ? c.href : SITE + location.pathname.replace(/^\//, ''); }
  function text(s) { var e = $(s); return e ? plain(e.textContent) : ''; }
  function titleOf() { return plain(d.title.split(/\s+[—|]\s+/)[0]); }
  var cues = null, cueL = '';
  function context() {
    var L = li(), c = null, i, s, u = page(), x;
    try {
      if (w.ROME && ROME.scene && ROME.cur) {
        i = ROME.cur(); s = ROME.scene(i, LANGS[L], true);   /* true = 재생이 어디까지 왔든 그 장면의 글 전체 */
        c = { work: text('#pageTitle') || titleOf(), no: i + 1, total: ROME.SCENES.length, title: s.title, year: s.tagYear || s.year, lines: two(s.lede, L), url: u + '?scene=' + (i + 1) + '&lang=' + lc() };
      } else if (w.USANNOTE_WORDBOOK && USANNOTE_WORDBOOK.scene && (x = USANNOTE_WORDBOOK.scene())) {
        c = x; c.lines = (x.lines || []).map(function (v) { return clip(plain(v), L === 1 ? 220 : 120); });
      } else if (w.__U3D && w.__INFO) {
        if (!cues) { s = typeof w.__SRT === 'function' ? w.__SRT() : w.__SRT; if (s && typeof s === 'object') s = s.text || s[LANGS[L]] || s[lc()] || s.ko || s[Object.keys(s)[0]]; cues = srt(s); }
        c = film(w.__INFO.scenes || [], cues, w.__U3D.time, L) || {}; c.work = text('.u3d-title') || titleOf(); c.url = u + '?' + (c.no ? 'scene=' + c.no + '&' : '') + 'lang=' + lc();
      } else if ($('#pcTitle')) {
        c = { work: text('h1') || titleOf(), no: $('#pincard').hidden ? 0 : +text('#pcNum') || 0, title: text('#pcTitle'), lines: two(text('#pcBody'), L), url: u };
      }
    } catch (e) {}
    return c || { work: titleOf(), url: u + '?lang=' + lc(), lines: [] };
  }

  /* ── 복사 ──  새 탭이 먼저 열리면 clipboard API 가 거절되므로, 누른 그 순간 끝나는 방법을 먼저 쓴다 */
  function copy(s) {
    var box = P && P.dlg.open ? P.dlg : d.body, a = d.createElement('textarea'), at = P && P.dlg.open ? P.root.activeElement : d.activeElement, ok = false;
    a.value = s; a.readOnly = true; a.setAttribute('aria-hidden', 'true'); a.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px';
    box.appendChild(a); try { a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, s.length); ok = d.execCommand('copy'); } catch (e) {}
    a.remove(); if (at && at.focus) try { at.focus({ preventScroll: true }); } catch (e) {}
    if (ok) return Promise.resolve(true);
    try { return navigator.clipboard.writeText(s).then(function () { return true; }, function () { return false; }); } catch (e) { return Promise.resolve(false); }
  }

  /* ── 모양 ──  페이지마다 다른 CSS 와 섞이지 않게 섀도 DOM 안에 그린다. 색은 공용 셸이 <html> 에 넣는 장르 색(--usn-…)을 읽고, 셸이 없는 3D 영상에서는 아래 tone() 이 작품 색만 넣는다 */
  var SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">', STAR = SVG + '<path fill="currentColor" d="M10.2 4.200c.9 4.300 2.300 5.700 6.600 6.600-4.300.9-5.700 2.300-6.600 6.600-.9-4.300-2.300-5.700-6.600-6.600 4.300-.9 5.700-2.300 6.600-6.600zM18 14.200c.45 2.100 1.150 2.800 3.200 3.200-2.050.45-2.750 1.150-3.200 3.200-.45-2.050-1.150-2.750-3.200-3.200 2.050-.4 2.750-1.100 3.200-3.200z"/></svg>',
    OUT = SVG + '<path d="M9 6H6v12h12v-3M13 5h6v6M19 5l-8 8"/></svg>', CROSS = SVG + '<path d="M6 6l12 12M18 6L6 18"/></svg>', COPY = SVG + '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-4h-11v11h4"/></svg>', PASTE = COPY;
  var FONT = 'font-family:"Pretendard Variable",Pretendard,system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans JP","Noto Sans TC","Noto Sans SC",sans-serif;', FILL = 'background:var(--usn-panel,#1b2c42);background:color-mix(in srgb,var(--usn-cat,var(--usn-ask-cat,#56779B)) 60%,#0E1B2B);', EDGE = 'var(--usn-cat,var(--usn-ask-cat,#7c97b6))';
  var ICO = 'svg{display:block;flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}';
  var PILL = '<style>*{box-sizing:border-box}.m{all:unset;box-sizing:border-box;position:relative;display:grid;place-items:center;width:30px;height:30px;border:1px solid ' + EDGE + ';border-radius:10px;' + FILL + 'color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;touch-action:manipulation;-webkit-user-select:none;user-select:none}' + ICO +
    '.m::before{content:"";position:absolute;inset:-7px}.m svg{width:17px;height:17px}.m:focus-visible{outline:2px solid #fff;outline-offset:1px}@media(hover:hover){.m:hover{border-color:#fff}}@media print{:host{display:none}}</style>';
  var POP = '<style>*{box-sizing:border-box;margin:0}[hidden]{display:none!important}' + ICO +
    'dialog{position:fixed;inset:auto;left:var(--x,50%);top:var(--y,50%);width:min(372px,calc(var(--W) - 24px));max-width:none;max-height:calc(var(--H) - 24px);overflow:auto;overscroll-behavior:contain;padding:14px;border:1px solid var(--usn-edge,rgba(124,151,182,.5));border-radius:16px;background:var(--usn-panel-s,#14253a);color:#FBF7EE;color-scheme:dark;box-shadow:0 18px 48px rgba(0,0,0,.55);' + FONT + 'font-size:14px;line-height:1.5;text-align:left;word-break:keep-all;overflow-wrap:anywhere;-webkit-text-size-adjust:100%}' +
    'dialog::backdrop{background:rgba(3,7,14,.5)}dialog:lang(ja),dialog:lang(zh){word-break:normal}' +
    '.turn{left:50%;top:50%;transform:translate(-50%,-50%) rotate(90deg)}.turn.ccw{transform:translate(-50%,-50%) rotate(-90deg)}' +
    'button,a,textarea,input{font:inherit;color:inherit}button,a{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '.h{display:flex;align-items:center;gap:8px;min-height:32px}.h svg{width:18px;height:18px;color:var(--usn-accent,#F4C95D)}h2{flex:1;font-size:16px;font-weight:700;line-height:1.3;outline:0}.x{display:grid;place-items:center;width:44px;height:44px;margin:-8px -10px -8px 0;padding:0;border:0;border-radius:12px;background:none}.x svg{color:#C9CCD3}' +
    '.s{margin-top:8px;padding:8px 10px;border-left:3px solid ' + EDGE + ';border-radius:4px 8px 8px 4px;background:var(--usn-panel-2,rgba(255,255,255,.06));font-size:13px;line-height:1.45}.s b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-weight:600}.s span{display:block;color:#C9CCD3}' +
    'label.l{display:block;margin-top:10px;font-size:13px;color:#C9CCD3}textarea{display:block;width:100%;height:62px;margin-top:4px;padding:9px 11px;resize:none;border:1px solid var(--usn-edge,rgba(124,151,182,.5));border-radius:10px;background:rgba(0,0,0,.22);font-size:16px;line-height:1.4}textarea::placeholder{color:#A7ADB8;font-size:14px;opacity:1}' +
    '.g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.g a{display:flex;align-items:center;gap:6px;min-height:48px;padding:5px 11px;border:1px solid ' + EDGE + ';border-radius:12px;' + FILL + 'color:#fff;text-decoration:none;font-weight:700;line-height:1.25}.g a>span{flex:1;min-width:0}.g small{display:block;font-size:11.5px;font-weight:500;color:#E3E6EB}.g a svg{width:15px;height:15px;opacity:.85}.g a[aria-current]{box-shadow:0 0 0 2px var(--usn-accent,#F4C95D)}' +
    '.b{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:44px;margin-top:8px;padding:0 12px;border:1px solid var(--usn-edge,rgba(124,151,182,.5));border-radius:12px;background:none;font-weight:600}' +
    '.k{display:flex;align-items:center;gap:9px;min-height:44px;margin-top:4px;cursor:pointer}.k input{flex:none;width:19px;height:19px;margin:0;accent-color:var(--usn-accent,#F4C95D)}' +
    '.n{min-height:0;font-size:13px;line-height:1.45;color:var(--usn-accent,#F4C95D)}.n:not(:empty){padding:2px 0 6px}' +
    'details{border-top:1px solid var(--usn-hair,rgba(124,151,182,.28))}summary{min-height:40px;padding-top:10px;font-size:13px;color:#C9CCD3;cursor:pointer}pre{max-height:150px;overflow:auto;padding:9px 11px;border-radius:10px;background:rgba(0,0,0,.25);font:inherit;font-size:12.5px;line-height:1.5;white-space:pre-wrap;-webkit-user-select:text;user-select:text}' +
    ':focus-visible{outline:2px solid var(--usn-accent,#F4C95D);outline-offset:2px}h2:focus-visible{outline:0}@media(hover:hover){.g a:hover,.b:hover,.x:hover{filter:brightness(1.16)}.b:hover,.x:hover{background:rgba(255,255,255,.07)}}' +
    /* 낮은 화면(가로로 누운 폰): 왼쪽 질문, 오른쪽 AI */
    '.low{width:min(700px,calc(var(--W) - 24px));padding:10px 14px}.low .w{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}.low .g{margin-top:8px}' +
    '@media(prefers-reduced-motion:no-preference){dialog[open]{animation:i .2s ease}@keyframes i{from{opacity:0}}}' +
    '.o{position:fixed;z-index:2147483000;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:10px 15px;border-radius:12px;background:var(--usn-panel-s,#14253a);border:1px solid ' + EDGE + ';color:#FBF7EE;' + FONT + 'font-size:14px;line-height:1.45;word-break:keep-all;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s,visibility 0s .2s}.o.on{opacity:1;visibility:visible;transition:opacity .2s}@media print{dialog,.o{display:none}}</style>' +
    '<dialog aria-labelledby="t"><div class="h">' + STAR + '<h2 id="t" tabindex="-1" autofocus></h2><button type="button" class="x">' + CROSS + '</button></div><div class="w"><div><p class="s"><b></b><span></span></p><label class="l" for="q"></label><textarea id="q" maxlength="' + ASK_MAX + '" enterkeyhint="done"></textarea></div>' +
    '<div><div class="g">' + AIS.map(function (a) { return '<a data-ai="' + a.id + '" target="_blank" rel="noopener noreferrer"><span>' + a.name + (a.base ? '' : '<small></small>') + '</span>' + (a.base ? OUT : PASTE) + '</a>'; }).join('') + '</div><button type="button" class="b">' + COPY + '<span></span></button><label class="k"><input type="checkbox"><span></span></label><p class="n" role="status"></p></div></div><details><summary></summary><pre></pre></details></dialog><p class="o" role="status"></p>';
  var STOP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup', 'keypress', 'click', 'dblclick', 'contextmenu'];
  function quiet(e) { STOP.forEach(function (k) { e.addEventListener(k, function (v) { v.stopPropagation(); }, { passive: true }); }); }   /* 뒤의 3D 화면이 끌리거나 단축키가 눌리지 않게 */

  /* ── 팝업 ── */
  var P = null, C = null, from = null, host = null;
  function build() {
    host = d.createElement('div'); host.id = 'usnAsk'; host.style.cssText = 'position:static;display:contents'; var S = host.attachShadow({ mode: 'open' }); S.innerHTML = POP; R.appendChild(host); quiet(host);
    var f = function (q) { return S.querySelector(q); };
    P = { root: S, dlg: f('dialog'), q: f('textarea'), ck: f('input'), note: f('.n'), pre: f('pre'), det: f('details'), toast: f('.o'), ais: [].slice.call(S.querySelectorAll('.g a')), f: f };
    P.q.addEventListener('input', fill);
    P.ais.forEach(function (a) { a.addEventListener('click', function () { var id = a.getAttribute('data-ai'); fill(); save(P.ck.checked ? id : ''); mark(); sent(id, link(id, C, P.q.value, li()), say); }); });
    f('.b').addEventListener('click', function () { copy(compose(C, P.q.value, li())).then(function (ok) { say(T(ok ? 'copied' : 'noCopy', li())); if (!ok) P.det.open = true; }); });
    P.ck.addEventListener('change', function () { if (!P.ck.checked && saved()) { save(''); mark(); say(T('keepNo', li())); } else say(P.ck.checked && !saved() ? T('keepOn', li()) : ''); });
    f('.x').addEventListener('click', close);
    P.dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    /* 단추를 길게 눌러 열었을 때 그 손가락을 떼며 생기는 click 은 바깥 누르기로 세지 않는다 */
    var out = false; P.dlg.addEventListener('pointerdown', function (e) { out = e.target === P.dlg; });
    P.dlg.addEventListener('click', function (e) { if (e.target !== P.dlg || !out) return; out = false; var r = P.dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); });
    w.addEventListener('resize', seat); if (w.visualViewport) { visualViewport.addEventListener('resize', seat); visualViewport.addEventListener('scroll', seat); }
  }
  function say(s) { P.note.textContent = s || ''; seat(); }
  function toast(s) { if (!P) build(); P.toast.lang = LANGS[li()]; P.toast.textContent = s; P.toast.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { P.toast.classList.remove('on'); }, 4200); }
  /* 여는 일은 링크가 스스로 한다. 여기서는 복사와 안내만 맡는다 */
  function sent(id, r, tell) { if (!r.copy) { tell(''); return; } copy(r.full).then(function (ok) { tell(T(!ok ? 'noCopy' : r.cut ? 'cut' : 'gem', li())); if (!ok && P.dlg.open) P.det.open = true; }); }
  function mark() { var s = saved(); P.ais.forEach(function (a) { if (a.getAttribute('data-ai') === s) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  function fill() {
    var L = li(), v = P.q.value, cut = false;
    P.ais.forEach(function (a) { var r = link(a.getAttribute('data-ai'), C, v, L); a.href = r.url; cut = cut || r.cut; });
    P.pre.textContent = compose(C, v, L); if (cut !== !!P.cut) { P.cut = cut; say(cut ? T('cutPre', L) : ''); }
  }
  /* 자리: 좁은 화면은 아래쪽 가운데, 넓은 화면은 누른 단추 곁. 글자판이 올라오면 그 위로 비킨다 */
  function seat() {
    if (!P || !P.dlg.open) return;
    var t = R.classList.contains('ux-land'), vv = w.visualViewport, s = P.dlg.style, W = t ? innerHeight : innerWidth, H = t ? innerWidth : vv ? Math.min(innerHeight, vv.height) : innerHeight, y0 = !t && vv ? vv.offsetTop : 0, r, b, x, y;
    P.dlg.className = (t ? 'turn' + (R.classList.contains('land-ccw') ? ' ccw' : '') : '') + (H < 560 && W >= 600 ? ' low' : ''); s.setProperty('--W', W + 'px'); s.setProperty('--H', H + 'px'); if (t) return;
    b = P.dlg.getBoundingClientRect(); x = (W - P.dlg.offsetWidth) / 2; y = H - P.dlg.offsetHeight - 12;
    if (W >= 760 && H >= 560) { r = from && from.isConnected && from.getBoundingClientRect(); if (r && r.width) { x = r.right - P.dlg.offsetWidth; y = r.top - P.dlg.offsetHeight - 10; if (y < 12) y = Math.min(r.bottom + 10, H - P.dlg.offsetHeight - 12); } else y = (H - P.dlg.offsetHeight) / 2; }
    else if (H < 560) y = (H - P.dlg.offsetHeight) / 2;
    s.setProperty('--x', Math.round(Math.max(12, Math.min(W - P.dlg.offsetWidth - 12, x))) + 'px'); s.setProperty('--y', Math.round(y0 + Math.max(8, y)) + 'px');
  }
  function open(c, by) {
    if (off) return; if (!P) build(); if (P.dlg.open) return;
    var L = li(), f = P.f; C = c || context(); from = by || null; P.dlg.lang = LANGS[L]; P.cut = false; P.note.textContent = ''; P.det.open = false; P.q.value = '';
    f('h2').textContent = T('ask', L); f('.x').setAttribute('aria-label', T('close', L)); f('.l').textContent = T('q', L); P.q.placeholder = T(C.quote ? 'hintQ' : C.title ? 'hint' : 'hintW', L); f('small').textContent = T('paste', L); f('.b span').textContent = T('copy', L); f('.k span').textContent = T('keep', L); f('summary').textContent = T('see', L);
    f('.s b').textContent = plain(C.title) || plain(C.work); f('.s span').textContent = [C.title && plain(C.title) !== plain(C.work) ? plain(C.work) : '', C.no ? T('scene', L, C.total ? C.no + '/' + C.total : C.no) : '', plain(C.year)].filter(Boolean).join(' · ');
    P.ck.checked = !!saved(); mark(); fill(); P.dlg.showModal(); seat(); P.dlg.scrollTop = 0;
host.setAttribute('open', '');
  }
  /* 뒤로 가기는 공용 모듈(assets/shell/usn-back.js, 규격 S23)이 맡는다. 팝업이 섀도 DOM 안에 있어 겉 요소(#usnAsk)의 open 으로 알린다 */
  function close() { if (!P || !P.dlg.open) return; P.dlg.close(); host.removeAttribute('open'); if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); }
  if (w.USN_BACK) w.USN_BACK.add({ id: 'ask', sel: '#usnAsk[open]', on: function () { return true; }, close: close });

  /* ── 단추 ──  어디서나 아이콘 하나. 기본 AI 가 없으면 누를 때 팝업, 있으면 그 AI 가 바로 열리고 길게 누르면(또는 오른쪽 클릭 · Shift+Enter) 팝업 */
  function pill(get) {
    var e = d.createElement('span'), S = e.attachShadow({ mode: 'open' }); e.className = 'usn-askp'; e.style.display = 'inline-block'; e.style.flex = 'none'; S.innerHTML = PILL + '<a class="m">' + STAR + '</a>'; quiet(e);
    var m = S.querySelector('.m'), key = '', t = 0, at = null, held = 0;
    function pop() { open((get || context)(), e); }
    e.draw = function () {
      var L = li(), id = saved(), k = L + id; if (k === key) return; key = k; m.lang = LANGS[L];
      var a = AIS.filter(function (x) { return x.id === id; })[0]; m.setAttribute('aria-label', id ? T('direct', L, a.name) : T('ask', L)); m.title = id ? T('hold', L, a.name) : T('ask', L);
      if (id) { m.href = a.open || a.base.split('?')[0]; m.target = '_blank'; m.rel = 'noopener noreferrer'; m.removeAttribute('role'); m.removeAttribute('aria-haspopup'); m.removeAttribute('tabindex'); m.setAttribute('aria-keyshortcuts', 'Shift+Enter'); }
      else { m.removeAttribute('href'); m.removeAttribute('target'); m.removeAttribute('aria-keyshortcuts'); m.setAttribute('role', 'button'); m.setAttribute('aria-haspopup', 'dialog'); m.tabIndex = 0; }
    };
    e.focus = function (o) { m.focus(o); };
    function stop() { clearTimeout(t); t = 0; at = null; }
    m.addEventListener('pointerdown', function (v) { held = 0; stop(); if (v.button || !saved()) return; at = [v.clientX, v.clientY]; t = setTimeout(function () { t = 0; held = Date.now(); pop(); }, 500); });
    m.addEventListener('pointermove', function (v) { if (at && Math.hypot(v.clientX - at[0], v.clientY - at[1]) > 10) stop(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { m.addEventListener(n, stop); });
    m.addEventListener('dragstart', function (v) { v.preventDefault(); });
    m.addEventListener('contextmenu', function (v) { if (!saved()) return; v.preventDefault(); if (!held && !t) pop(); });
    m.addEventListener('click', function (v) {
      if (held) { held = 0; v.preventDefault(); return; }
      var id = saved(), r; if (!id) { v.preventDefault(); pop(); return; }
      r = link(id, (get || context)(), '', li()); m.href = r.url; sent(id, r, function (s) { if (s) toast(s); });
    });
    m.addEventListener('keydown', function (v) { if ((v.key === 'Enter' || v.key === ' ') && (!m.href || v.shiftKey)) { v.preventDefault(); pop(); } });
    pills = pills.filter(function (p) { return p.isConnected || p.keep; }); pills.push(e); e.keep = 1; setTimeout(function () { e.keep = 0; }, 4000); e.draw(); return e;
  }

  api.open = open; api.close = close; api.pill = pill; api.context = context; api.off = off; api.isOpen = function () { return !!(P && P.dlg.open); };
  if (off) { api.pill = function () { var e = d.createElement('span'); e.hidden = true; return e; }; return; }
  new MutationObserver(function () { pills.forEach(function (p) { p.draw(); }); cues = null; }).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
  w.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) pills.forEach(function (p) { p.draw(); }); });

  /* ── 붙이는 곳 ── */
  function css(t) { var s = d.createElement('style'); s.textContent = t; d.head.appendChild(s); }
  /* 셸이 없는 3D 영상: 작품 색만 넣는다. 영상은 같은 이야기의 지도와 색이 같다 */
  function tone() {
    var mate = { discovery: 'exploration', korea: 'history', worldciv: 'world-civ', moneypower: 'money-power' }, m = $('meta[name="usan-theme"]'), k = slug.replace(/-3d$/, ''), want = [m && m.content, slug, (mate[k] || k) + '-map'];
    fetch(new URL('theme-map.json?v=9', HERE).href).then(function (r) { return r.json(); }).then(function (j) {
      var g = j.categories, c = null; want.some(function (x) { for (var n in g) if (x && (n === x || g[n].topic === x || g[n].works.indexOf(x) >= 0)) { c = g[n]; return true; } return false; });
      R.style.setProperty('--usn-ask-cat', (c || g.world_history).color);
    }).catch(function () {});
  }
  function put(n) {
    var e, q = $('.usn-askrow');
    if (q) { var lb = d.createElement('b'); e = pill(); q.appendChild(lb); q.appendChild(e); (e.say = function () { lb.textContent = T('row', li()); })(); new MutationObserver(e.say).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] }); q.hidden = false; if (/-map$/.test(slug)) card(); return; }
    if ((q = $('#pincard'))) { tone(); e = pill(); e.style.cssText = 'display:block;width:max-content;align-self:flex-start;margin-top:12px'; q.appendChild(e); return; }
    if ((q = $('#u3d-ui'))) { if (!$('script[src*="usn-shell.js"]')) tone(); floatAt(q); return; }
    if (n < 240 && !$('#hdrCapsule')) setTimeout(put, 250, n + 1);
  }
  /* 지도의 장면 설명: 장면이 바뀔 때마다 글을 새로 쓰므로(core-v3.js 의 renderCard) 요약 바로 아래에 다시 넣는다 */
  function card() {
    var c = $('#card'), e; if (!c) return;
    function add() { var l = c.querySelector('.lede'); if (!l || e && c.contains(e)) return; e = e || pill(); e.keep = 1; e.style.cssText = 'display:block;width:max-content;margin:10px 0 4px'; l.after(e); }
    add(); new MutationObserver(add).observe(c, { childList: true, subtree: true });
  }
  /* ⚙ 패널이 없는 3D 영상: 위쪽 조작(⚙ · 그래픽 단추 · 머리줄) 바로 아래 오른쪽 */
  function floatAt(q) {
    var e = pill(); e.id = 'usnAskF'; q.appendChild(e);
    css('#usnAskF{position:absolute;z-index:4;right:calc(12px + env(safe-area-inset-right,0px));top:var(--ask-y,62px);pointer-events:auto;transition:opacity .3s ease}.gear-open #usnAskF,html.usn-lock #usnAskF,html.unh-idle #usnAskF{opacity:0;visibility:hidden;pointer-events:none}');
    function at() { var b = 0, p = q.getBoundingClientRect(), t = R.classList.contains('ux-land'); [].forEach.call(d.querySelectorAll('#u3d-ui .u3d-top,#oeGfx'), function (x) { if (x.offsetWidth) b = Math.max(b, t ? x.offsetTop + x.offsetHeight : x.getBoundingClientRect().bottom - p.top); }); 
      /* 그림 안 오른쪽 위의 연도(1920×1080 기준 세로 58~150, 오른쪽 끝 1824)와 겹치면 그 아래로 내린다 */
      var W = q.clientWidth, H = q.clientHeight, k = Math.min(W / 1920, H / 1080), x = (W - 1920 * k) / 2, y = (H - 1080 * k) / 2; b = b || 54; if (W - 12 - e.offsetWidth < x + 1824 * k + 8 && b + 8 < y + 150 * k && b + 16 + e.offsetHeight > y + 58 * k) b = y + 150 * k;
      e.style.setProperty('--ask-y', Math.round(b + 8) + 'px'); }
    at(); w.addEventListener('resize', at); [300, 1200, 3000, 7000].forEach(function (ms) { setTimeout(at, ms); });
  }
  put(0);
}
});
