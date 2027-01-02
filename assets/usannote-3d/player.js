/* 우산노트 3D 지도 공용 플레이어 (2026-12-29)
   - 엔진이 노출한 window.__U3D(시각·재생상태·배속·toggle) / window.__seek / window.__setClean 만 사용
   - 엔진의 고증·좌표·셰이더·자막 타이밍 코드는 수정하지 않음
   - 페이지별 설정: window.__U3D_PAGE = { liveClean: true|false, langs: ['ko','en'] | null }
       · liveClean true(로마 v5)만 클린을 즉시 토글(__setClean), 나머지는 ?clean=1&t=.. 로 리로드(엔진 사양)
       · langs 에 'en' 이 있으면 KO | EN | 클린 3버튼, 없으면 자막 | 클린 2버튼 (언어는 ?lang=en 리로드) */
(function () {
  'use strict';
  var W = window, D = document;
  var P = W.__U3D_PAGE || {};
  var qs = new URLSearchParams(location.search);
  var cleanState = /^(1|true|yes)$/i.test(qs.get('clean') || '');
  var liveClean = P.liveClean === true;
  var hasLang = Array.isArray(P.langs) && P.langs.indexOf('en') >= 0;
  var lang = hasLang && String(qs.get('lang') || '').toLowerCase() === 'en' ? 'en' : 'ko';

  var ui = D.getElementById('u3d-ui');
  var playBtn = D.getElementById('u3dPlay');
  var range = D.getElementById('u3dRange');
  var timeEl = D.getElementById('u3dTime');
  var rateBtn = D.getElementById('u3dRate');
  var subsBtn = D.getElementById('u3dSubsBtn');
  var koBtn = D.getElementById('u3dKoBtn');
  var enBtn = D.getElementById('u3dEnBtn');
  var cleanBtn = D.getElementById('u3dCleanBtn');
  if (!ui || !playBtn || !range || !timeEl || !rateBtn) return;

  var DUR = 0, dragging = false, wasPlaying = false, lastTimeText = '';

  if (hasLang && lang === 'en') { try { D.documentElement.lang = 'en'; } catch (e) {} }

  /* ── 소리 (규격 A06 · 2027-01-01) ──
     · 영상은 소리 없이 저절로 시작한다(audioBlocked). 첫 ▶ · 화면 탭 · Space 의 그 click 안에서 바로 play() 한다. 이때의 ▶ 는 멈춤이 아니라 소리 켜기다
     · 단추 그림은 실제로 소리가 날 수 있을 때만 켜짐이다. 막혀 있으면 음소거 그림 + '탭하여 소리 켜기' 안내를 6초 동안 한 번 띄운다
     · 로마(window.__U3D_PAGE.audio)는 열자마자 한 번 시도하고, 브라우저가 막으면(NotAllowedError) 같은 상태가 된다
     · 페이지 언어가 English 이고 P.audioEn 이 있으면 영어 파일을 쓴다(없으면 P.audio 그대로)
     · 그 밖의 언어(ja · zh-tw · zh-cn)는 P.audioLang[언어] 주소가 있으면 그 파일을 쓴다(없으면 P.audio 그대로)
     · 재생/일시정지·스크럽·1×/2× 배속·클린 토글 리로드(?clean=1&t=..) 모두 엔진 시계 window.__U3D.time 과 동기 */
  var audioSrc = (typeof P.audio === 'string' && P.audio) ? P.audio : null;
  var pageLang = ''; try { pageLang = String((W.U3DLang && W.U3DLang.cur) || W.__LANG5 || '').toLowerCase(); } catch (e) {}   /* 대항해시대는 lang.js 없이 __LANG5 로 알린다 */
  try { if (audioSrc && typeof P.audioEn === 'string' && P.audioEn && pageLang === 'en') audioSrc = P.audioEn; } catch (e) {}
  try { if (audioSrc && pageLang && pageLang !== 'ko' && pageLang !== 'en' && P.audioLang && typeof P.audioLang === 'object' && typeof P.audioLang[pageLang] === 'string' && P.audioLang[pageLang]) audioSrc = P.audioLang[pageLang]; } catch (e) {}
  var audio = null, sndBtn = D.getElementById('u3dSound'), sndHint = D.getElementById('u3dSoundHint');
  var soundOn = true, audioBlocked = false, audioDead = false, audioFail = false, lastPlayTry = 0, loadTry = 0;
  /* pend = 파일이 있는지 아직 모른다. 그동안 눌러도 그 click 안에서 먼저 play() 를 부른다(나중에 부르면 휴대폰이 막는다) */
  var pend = false, hintT = 0, hinted = false, hintOn = false;
  /* ── 나레이션 슬롯 (narration.js 의 window.USAN_NARRATION[페이지 이름] · 영어는 window.USAN_NARRATION_EN · 일본어·중국어는 window.USAN_NARRATION_LANG[페이지 이름][언어]) ──
     · 실제 mp3 가 있는 편에만 🔊 버튼이 보인다. 자리표시(0바이트) 파일이면 숨긴 채 두고 내려받지도 않는다
     · 첫 탭 전에는 소리 없이 시작하고 길이와 앞부분(약 10초)만 받아 둔다. 첫 ▶ 에서 엔진 시계에 맞춰 그 자리부터 나온다
     · 페이지 언어가 English 이고 영어 주소가 있으면 영어 파일을 먼저 찾는다. 없거나 못 받으면 한국어 파일로 돌아간다
     · 페이지 언어가 ja · zh-tw · zh-cn 이고 그 언어 주소가 있으면 그 파일을 먼저 찾는다. 없거나 못 받으면 한국어 파일로 돌아간다 */
  var NARR = null, narrWait = false, narrLang = 'ko', narrFallback = null;
  if (!audioSrc) {
    var slug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    var slot = (W.USAN_NARRATION || {})[slug];
    var pageCur = ''; try { pageCur = pageLang; } catch (e) {}
    if ((!slot || typeof slot !== 'string') && pageCur === 'en') {
      var enSlot = (W.USAN_NARRATION_EN || {})[slug];
      if (typeof enSlot === 'string' && enSlot) { slot = enSlot; narrLang = 'en'; narrFallback = 'audio/narration/' + slug + '-ko.mp3'; narrWait = true; }
    }
    if ((!slot || typeof slot !== 'string') && pageCur && pageCur !== 'ko' && pageCur !== 'en') {
      var langSlots = (W.USAN_NARRATION_LANG || {})[slug];
      var langSlot = (langSlots && typeof langSlots === 'object') ? langSlots[pageCur] : null;
      if (typeof langSlot === 'string' && langSlot) { slot = langSlot; narrLang = pageCur; narrFallback = 'audio/narration/' + slug + '-ko.mp3'; narrWait = true; }
    }
    if (typeof slot === 'string') {
      /* 빈 칸이면 정해진 자리(audio/narration/<페이지 이름>-ko.mp3)를 본다. 실제 파일이 있을 때만 버튼이 나온다 */
      if (!slot) { slot = 'audio/narration/' + slug + '-ko.mp3'; narrWait = true; narrLang = 'ko'; narrFallback = null; }
      NARR = slot; audioSrc = slot; audioBlocked = true;
    }
  }
  /* ── 5개국어 즉시 전환 (2027-01-02 · window.__U3D_PAGE.live 를 켠 편: 로마 제국 · 대항해시대) ──
     · 언어마다 <audio> 를 하나씩 두고, 단추를 누른 그 click 안에서 옛 소리를 멈추고 새 소리를 그림의 같은 자리부터 튼다. 페이지를 다시 열지 않는다
     · 그림의 시각(film)은 언어와 상관없이 하나다. 녹음은 언어마다 길이와 쉼이 달라 assets/usannote-3d/sync/<편>.js 의 표(문장이 시작하는 시각)로 잇는다
     · 표가 없는 편에서는 filmOf · voiceOf 가 받은 값을 그대로 돌려주어 예전과 같다 */
  var SYNC = P.live && W.USAN_U3D_SYNC || null, LIVE = null, liveLang = pageLang || 'ko', voices = {}, curve = null;
  if (SYNC && audioSrc) {
    var page5 = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), more = P.audioLang || (W.USAN_NARRATION_LANG || {})[page5] || {};
    LIVE = { ko: P.audio || 'audio/narration/' + page5 + '-ko.mp3', en: P.audioEn || (W.USAN_NARRATION_EN || {})[page5], ja: more.ja, 'zh-tw': more['zh-tw'], 'zh-cn': more['zh-cn'] };
    if (!LIVE[liveLang]) liveLang = 'ko';
    audioSrc = LIVE[liveLang]; narrLang = liveLang; narrWait = false; narrFallback = null;
    if (NARR) NARR = audioSrc;
  }
  /* 점과 점 사이를 부드럽게 잇는 단조 곡선(뒤로 가지 않는다). 표의 바깥은 1배로 흐른다 */
  function curveOf(l) {
    var v = SYNC && SYNC.voice[l]; if (!v) return null;
    var x = v, y = SYNC.film, n = x.length, s = [], m = [], i, a, b;
    for (i = 0; i < n - 1; i++) s.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    m[0] = s[0]; m[n - 1] = s[n - 2];
    for (i = 1; i < n - 1; i++) { a = x[i] - x[i - 1]; b = x[i + 1] - x[i]; m[i] = (2 * b + a + b + 2 * a) / ((2 * b + a) / s[i - 1] + (b + 2 * a) / s[i]); }
    return { x: x, y: y, m: m, n: n };
  }
  function seg(k, v) { var a = 0, b = k.length - 1, c; while (b - a > 1) { c = (a + b) >> 1; if (k[c] <= v) a = c; else b = c; } return a; }
  function bend(c, i, u) { var h = c.x[i + 1] - c.x[i], u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * c.y[i] + (u3 - 2 * u2 + u) * h * c.m[i] + (3 * u2 - 2 * u3) * c.y[i + 1] + (u3 - u2) * h * c.m[i + 1]; }
  function filmOf(a) {                                          /* 녹음의 초 → 그림의 초 */
    var c = curve; if (!c) return a;
    if (a <= c.x[0]) return c.y[0] + a - c.x[0];
    if (a >= c.x[c.n - 1]) return c.y[c.n - 1] + a - c.x[c.n - 1];
    var i = seg(c.x, a); return bend(c, i, (a - c.x[i]) / (c.x[i + 1] - c.x[i]));
  }
  function voiceOf(t) {                                         /* 그림의 초 → 녹음의 초 */
    var c = curve; if (!c) return t;
    if (t <= c.y[0]) return Math.max(0, c.x[0] + t - c.y[0]);
    if (t >= c.y[c.n - 1]) return c.x[c.n - 1] + t - c.y[c.n - 1];
    var i = seg(c.y, t), a = 0, b = 1, k, u = 0.5; for (k = 0; k < 22; k++) { u = (a + b) / 2; if (bend(c, i, u) < t) a = u; else b = u; }
    return c.x[i] + u * (c.x[i + 1] - c.x[i]);
  }
  curve = curveOf(liveLang);
  if (SYNC) {
    W.__U3D_FILM = filmOf; W.__U3D_VOICE = voiceOf;
    W.__U3D_PACE = function (t) { if (!curve) return 1; var a = voiceOf(t); return Math.max(0.2, Math.min(4, (filmOf(a + 0.05) - filmOf(a - 0.05)) / 0.1)); };
  }
  var NT = {
    ko: ['한국어 나레이션 켜기', '한국어 나레이션 끄기', '음성을 불러오지 못했습니다. 자막으로 이어지며, 누르면 다시 시도합니다'], en: ['Turn on Korean narration', 'Turn off Korean narration', 'Narration could not be loaded. Captions continue; press to try again'], ja: ['韓国語ナレーションをオン', '韓国語ナレーションをオフ', '音声を読み込めませんでした。字幕で続きます。押すと再試行します'],
    'zh-tw': ['開啟韓語旁白', '關閉韓語旁白', '無法載入語音，將以字幕繼續；點一下可重試'], 'zh-cn': ['开启韩语旁白', '关闭韩语旁白', '无法加载语音，将以字幕继续；点一下可重试']
  };
  var NE = {
    ko: ['영어 나레이션 켜기', '영어 나레이션 끄기', '음성을 불러오지 못했습니다. 자막으로 이어지며, 누르면 다시 시도합니다'], en: ['Turn on English narration', 'Turn off English narration', 'Narration could not be loaded. Captions continue; press to try again'], ja: ['英語ナレーションをオン', '英語ナレーションをオフ', '音声を読み込めませんでした。字幕で続きます。押すと再試行します'],
    'zh-tw': ['開啟英語旁白', '關閉英語旁白', '無法載入語音，將以字幕繼續；點一下可重試'], 'zh-cn': ['开启英语旁白', '关闭英语旁白', '无法加载语音，将以字幕继续；点一下可重试']
  };
  var TAP = { ko: '탭하여 소리 켜기', en: 'Tap to turn on sound', ja: 'タップして音を出す', 'zh-tw': '點一下開啟聲音', 'zh-cn': '点一下打开声音' };
  /* 일본어 · 번체 중국어 · 간체 중국어 나레이션 단추 문구 (UI 언어별). 깃발 언어는 documentElement.lang 이 zh-Hans · zh-Hant 다 */
  var NL = {
    ja: { ko: '일본어', en: 'Japanese', ja: '日本語', 'zh-tw': '日語', 'zh-cn': '日语' },
    'zh-tw': { ko: '중국어(번체)', en: 'Traditional Chinese', ja: '繁体字中国語', 'zh-tw': '繁體中文', 'zh-cn': '繁体中文' },
    'zh-cn': { ko: '중국어(간체)', en: 'Simplified Chinese', ja: '簡体字中国語', 'zh-tw': '簡體中文', 'zh-cn': '简体中文' }
  };
  var NF = {
    ko: ['{n} 나레이션 켜기', '{n} 나레이션 끄기', '음성을 불러오지 못했습니다. 자막으로 이어지며, 누르면 다시 시도합니다'],
    en: ['Turn on {n} narration', 'Turn off {n} narration', 'Narration could not be loaded. Captions continue; press to try again'],
    ja: ['{n}ナレーションをオン', '{n}ナレーションをオフ', '音声を読み込めませんでした。字幕で続きます。押すと再試行します'],
    'zh-tw': ['開啟{n}旁白', '關閉{n}旁白', '無法載入語音，將以字幕繼續；點一下可重試'],
    'zh-cn': ['开启{n}旁白', '关闭{n}旁白', '无法加载语音，将以字幕继续；点一下可重试']
  };
  function uiKey() { var l = (D.documentElement.lang || 'ko').toLowerCase(); return l === 'zh-hant' ? 'zh-tw' : (l === 'zh-hans' ? 'zh-cn' : l); }
  function tapText() { var k = uiKey(); return TAP[k] || TAP.ko; }
  function narrLabel() {
    var k = uiKey(), t;
    if (NL[narrLang]) { var f = NF[k] || NF.ko, nm = NL[narrLang][k] || NL[narrLang].en; t = [f[0].replace('{n}', nm), f[1].replace('{n}', nm), f[2]]; }
    else { var table = narrLang === 'en' ? NE : NT; t = table[k] || (narrLang === 'en' ? NE.ko : NT.ko); }
    return audioFail ? t[2] : soundOn ? t[1] : t[0];
  }
  if (NARR && !sndBtn) {
    sndBtn = D.createElement('button');
    sndBtn.type = 'button'; sndBtn.id = 'u3dSound'; sndBtn.className = 'u3d-btn u3d-sound';
    sndBtn.innerHTML = '<svg class="u3d-ic u3d-ic-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12 5.6v12.8L7.6 14.5H4zM14.6 8.4a5.2 5.2 0 0 1 0 7.2l1.3 1.3a7 7 0 0 0 0-9.8zM17.2 5.8a8.8 8.8 0 0 1 0 12.4l1.3 1.3a10.6 10.6 0 0 0 0-15z"/></svg>' +
      '<svg class="u3d-ic u3d-ic-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12 5.6v12.8L7.6 14.5H4zM15.2 9.6l1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z"/></svg>';
    rateBtn.parentNode.insertBefore(sndBtn, rateBtn.nextSibling);
    try { new MutationObserver(function () { paintSound(); }).observe(D.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}
  }
  if (audioSrc && !sndHint) {
    sndHint = D.createElement('button'); sndHint.type = 'button'; sndHint.id = 'u3dSoundHint'; ui.appendChild(sndHint);
  }
  /* 나레이션이 영상보다 짧으면 끝난 뒤에는 다시 틀지 않는다 */
  function audioOver(t) { return !!(audio && isFinite(audio.duration) && audio.duration > 0 && voiceOf(t) >= audio.duration - 0.05); }
  if (audioSrc) {
    try {
      audio = new Audio();
      audio.preload = NARR ? (LIVE ? 'metadata' : 'none') : 'auto';
      audio.setAttribute('playsinline', '');
      audio.src = audioSrc;
      if (!NARR || LIVE) audio.load();
      W.__U3D_AUDIO = audio; voices[liveLang] = audio;
    } catch (e) { audio = null; }
  }
  function rateNow() { var h = hook(); return (h && +h.rate === 2) ? 2 : 1; }
  function paintSound() {
    var need = !!(audio && soundOn && audioBlocked && !audioDead), h = hook();
    /* 안내는 영상이 소리 없이 돌기 시작한 뒤 한 번, 6초 */
    if (need && !hinted && !cleanState && h && h.playing) { hinted = hintOn = true; clearTimeout(hintT); hintT = setTimeout(function () { hintOn = false; paintSound(); }, 6000); }
    if (!need) hintOn = false;
    if (sndHint && sndHint.textContent !== tapText()) sndHint.textContent = tapText();
    ui.classList.toggle('u3d-need-sound', hintOn);
    if (!sndBtn) return;
    sndBtn.setAttribute('aria-pressed', soundOn && !audioFail && !audioBlocked ? 'true' : 'false');
    sndBtn.setAttribute('data-blocked', need ? '1' : '0');
    var label = !soundOn ? '소리 켜기' : (need ? '소리 켜기 (탭하면 소리가 켜집니다)' : '소리 끄기');
    if (NARR) { label = need ? tapText() : narrLabel(); }
    sndBtn.hidden = audioDead && !audioFail; sndBtn.style.display = audioDead && !audioFail ? 'none' : ''; /* .u3d-btn 의 display 가 hidden 을 이기므로 같이 적는다 */
    sndBtn.setAttribute('aria-label', label);
    sndBtn.title = label;
  }
  function syncAudioTo(t, forcePlay) {
    if (!audio || audioDead || audioOver(+t || 0)) return;
    try {
      audio.playbackRate = rateNow();
      var dur = total();
      t = Math.max(0, Math.min(+t || 0, dur > 0 ? dur : 1e9));
      var at = voiceOf(t);
      if (Math.abs((+audio.currentTime || 0) - at) > 0.12) audio.currentTime = at;
      if (forcePlay !== false && soundOn && !audioBlocked) {
        var pr = audio.play(), mine = audio;
        if (pr && typeof pr.catch === 'function') pr.catch(function (err) {
          if (mine !== audio) return;                           /* 그사이 다른 언어로 바꿨다 */
          if (err && (err.name === 'AbortError' || err.name === 'NotSupportedError')) return;   /* 못 받은 것은 error 처리기가 맡는다. 막힘(NotAllowedError)과 섞지 않는다 */
          audioBlocked = true; hinted = false; paintSound();
        });
      }
    } catch (e) {}
  }
  /* 누른 click · keydown 안에서 바로 부른다(await · setTimeout 뒤로 미루지 않는다) */
  function wake() {
    var h = hook();
    if (pend) audioDead = false;
    audioBlocked = false; paintSound();
    if (h && h.playing) syncAudioTo(+h.time || 0, true);
  }
  function waiting() { return !!(audio && soundOn && audioBlocked && (!audioDead || pend)); }
  function unlockSound(e) {
    var h = hook(), t = e && e.target;
    if (!waiting() || !h || !h.playing) return;
    if (e.type === 'keydown' ? !(e.code === 'Space' || e.key === ' ') : false) return;
    /* 단추와 입력칸은 제 할 일만 한다. ▶ · 🔊 · 안내는 아래 저마다의 처리기가 맡는다 */
    if (t && t.closest && t.closest('button,a,input,select,textarea,label,[role="button"],[role="dialog"],usn-select')) return;
    wake();
    /* 막혀 있던 소리를 켜는 첫 탭이 화면(캔버스)이나 Space 의 일시정지까지 일으키지 않게 한다 */
    if (e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); }
    else if (t && t.tagName === 'CANVAS') e.stopImmediatePropagation();
  }

  /* ── 시계는 하나 (규격 A04) ──  소리가 나오는 동안에는 audio.currentTime 이 영상의 시각이다.
     엔진의 tick 이 매 프레임 물어보고 그 값으로 자막과 장면을 그린다. 그래서 배속을 바꾸거나 화면이 버벅여도 자막이 목소리보다 늦지 않다.
     언어마다 녹음의 길이가 다르므로 audio.currentTime 을 filmOf 로 그림의 초로 바꿔 돌려준다(한국어와 표가 없는 편은 그대로다).
     소리가 꺼졌거나 막혔거나 끝났으면 null 을 돌려주고, 영상은 제 시계로 간다
     · 건너뛰기(화살표·숫자 키)로 영상 시각이 바뀌면 소리를 그 자리로 옮긴다
     · 소리를 받는 동안은 1.5초까지 화면도 기다린다. 더 늦으면 영상이 먼저 가고, 받은 뒤 지금 자리부터 붙는다 */
  /* 받는 중에 다시 자리를 옮기면 받던 것을 버리고 처음부터 받아, 느린 통신에서는 소리가 끝내 붙지 않는다. 받는 동안에는 사람이 건너뛴 때(3초 넘게 벌어짐)만 옮기고, 나머지는 다 받은 뒤 한 번 맞춘다 */
  var clkGiven = -1, clkSeek = -1e9, clkWait = 0;
  W.__U3D_CLOCK = function (t) {
    if (!audio || audioDead || !soundOn || audioBlocked || audio.paused || audio.ended || audioOver(t)) { clkGiven = -1; clkWait = 0; return null; }
    var now = performance.now(), moved = t !== clkGiven, busy = audio.seeking || audio.readyState < 3;
    if (moved && Math.abs(filmOf(audio.currentTime) - t) > (busy ? 3 : 0.25) && (clkGiven >= 0 || now - clkSeek > 1500)) { clkSeek = now; try { audio.currentTime = voiceOf(t); } catch (e) {} }
    if (busy || audio.seeking) {
      if (!clkWait) clkWait = now;
      if (now - clkWait < 1500) return (clkGiven = t);
      clkGiven = -1; return null;
    }
    clkWait = 0;
    var a = filmOf(audio.currentTime);
    if (moved && Math.abs(a - t) > 0.25) { clkGiven = -1; return null; }
    return (clkGiven = a < t && t - a < 0.25 ? t : a);          /* 아주 조금 되돌아가는 떨림은 멈춘 것으로 본다 */
  };

  function hook() { return W.__U3D || null; }
  function total() {
    var h = hook();
    var d = h && isFinite(+h.duration) ? +h.duration : 0;
    if (d > 1) DUR = d;
    return DUR;
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(s) {
    s = Math.max(0, Math.floor((+s || 0) + 0.001));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? (h + ':' + pad(m) + ':' + pad(sec)) : (m + ':' + pad(sec));
  }
  function paintTime(t) {
    var d = total(), z = curve ? voiceOf(0) : 0;                 /* 적는 시간은 그 언어로 들었을 때의 시간이다(로마 한국어 9:53, 일본어 10:21) */
    var txt = fmt(curve ? voiceOf(t) - z : t) + ' / ' + fmt(curve ? voiceOf(d) - z : d);
    if (txt !== lastTimeText) { lastTimeText = txt; timeEl.textContent = txt; }
    var pct = d > 0 ? Math.max(0, Math.min(100, (t / d) * 100)) : 0;
    range.style.setProperty('--u3d-fill', pct.toFixed(2) + '%');
    range.setAttribute('aria-valuetext', txt);
  }
  function paintPlay(p) {
    playBtn.setAttribute('data-playing', p ? '1' : '0');
    var label = p ? '일시정지' : '재생';
    if (playBtn.getAttribute('aria-label') !== label) playBtn.setAttribute('aria-label', label);
    playBtn.title = label + ' (Space)';
  }
  function paintMode() {
    if (subsBtn) subsBtn.setAttribute('aria-pressed', cleanState ? 'false' : 'true');
    if (koBtn) koBtn.setAttribute('aria-pressed', (!cleanState && lang === 'ko') ? 'true' : 'false');
    if (enBtn) enBtn.setAttribute('aria-pressed', (!cleanState && lang === 'en') ? 'true' : 'false');
    if (cleanBtn) cleanBtn.setAttribute('aria-pressed', cleanState ? 'true' : 'false');
  }
  function setRate(r, save) {
    r = (+r === 2) ? 2 : 1;
    var h = hook();
    if (h && 'rate' in h) h.rate = r;
    rateBtn.textContent = r + '×';
    rateBtn.setAttribute('data-rate', String(r));
    rateBtn.setAttribute('aria-label', '재생 속도 ' + (r === 2 ? '2배' : '1배') + ' (누르면 ' + (r === 2 ? '1배' : '2배') + ')');
    rateBtn.setAttribute('aria-pressed', r === 2 ? 'true' : 'false');
    rateBtn.title = '재생 속도 ' + r + '×';
    if (audio && !audioDead) { try { audio.playbackRate = r; } catch (e) {} }
    if (save) { try { sessionStorage.setItem('u3d_rate', String(r)); } catch (e) {} }
  }

  /* ── 재생/일시정지 ── */
  playBtn.addEventListener('click', function () {
    var h = hook();
    if (!h) return;
    /* 소리 없이 저절로 재생 중일 때의 첫 탭은 멈춤이 아니라 소리 켜기 */
    if (waiting() && h.playing) { wake(); return; }
    h.toggle();
    paintPlay(!!h.playing);
    if (audio && (!audioDead || pend)) {
      if (h.playing) { if (soundOn) wake(); }
      else { try { audio.pause(); } catch (e) {} }
    }
  });

  /* ── 배속 1× / 2× ── */
  rateBtn.addEventListener('click', function () {
    var h = hook();
    if (!h) return;
    setRate((+h.rate === 2) ? 1 : 2, true);
  });

  /* ── 자막 / 클린 ── */
  function setClean(next) {
    next = !!next;
    if (liveClean) {
      if (typeof W.__setClean === 'function') W.__setClean(next);
      cleanState = next;
      try {
        var u = new URL(location.href);
        if (next) u.searchParams.set('clean', '1'); else u.searchParams.delete('clean');
        history.replaceState(null, '', u.href);
      } catch (e) {}
      paintMode();
    } else {
      var u2 = new URL(location.href);
      if (next) u2.searchParams.set('clean', '1'); else u2.searchParams.delete('clean');
      var h = hook();
      var t = h ? +h.time || 0 : 0;
      u2.searchParams.set('t', t.toFixed(2));
      try { sessionStorage.setItem('u3d_resume', '1'); } catch (e) {}
      location.href = u2.href;
    }
  }
  if (subsBtn) subsBtn.addEventListener('click', function () { if (cleanState) setClean(false); });
  if (cleanBtn) cleanBtn.addEventListener('click', function () { setClean(!cleanState); });

  /* ── 언어 KO / EN (?lang=en 리로드, 클린은 해제하고 자막 화면으로) ── */
  function setLang(next) {
    next = next === 'en' ? 'en' : 'ko';
    if (next === lang && !cleanState) return;
    var u = new URL(location.href);
    if (next === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
    u.searchParams.delete('clean');
    var h = hook();
    var t = h ? +h.time || 0 : 0;
    u.searchParams.set('t', t.toFixed(2));
    try { sessionStorage.setItem('u3d_resume', '1'); } catch (e) {}
    location.href = u.href;
  }
  if (koBtn) koBtn.addEventListener('click', function () { setLang('ko'); });
  if (enBtn) enBtn.addEventListener('click', function () { setLang('en'); });
  paintMode();

  /* 엔진의 C 키(로마는 즉시 토글)와 UI 상태 동기화 — 로마만 */
  addEventListener('keydown', function (e) {
    if (!liveClean) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyC') {
      cleanState = !cleanState;
      try {
        var u = new URL(location.href);
        if (cleanState) u.searchParams.set('clean', '1'); else u.searchParams.delete('clean');
        history.replaceState(null, '', u.href);
      } catch (err) {}
      paintMode();
    }
  });

  /* ── 스크럽 바 ── */
  function endScrub() {
    if (!dragging && !wasPlaying) return;
    dragging = false;
    var h = hook();
    if (wasPlaying && h && !h.playing) {
      if ((+h.time || 0) < total() - 0.05) h.toggle();
    }
    wasPlaying = false;
  }
  range.addEventListener('pointerdown', function () {
    var h = hook();
    if (h) wasPlaying = !!h.playing;
  });
  range.addEventListener('input', function () {
    var h = hook();
    if (!h) return;
    dragging = true;
    var v = +range.value;
    W.__seek(v);
    paintTime(v);
    if (audio && !audioDead && soundOn && !audioBlocked) { try { audio.pause(); audio.currentTime = voiceOf(v); } catch (e) {} }
  });
  range.addEventListener('change', endScrub);
  addEventListener('pointerup', endScrub);
  addEventListener('pointercancel', endScrub);
  range.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown)$/.test(e.key)) {
      if (!dragging) {
        var h = hook();
        wasPlaying = !!(h && h.playing);
      }
    } else if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      playBtn.click();
    }
  });

  /* 오버레이 안에서 누른 키는 엔진 전역 단축키로 새지 않게 */
  ui.addEventListener('keydown', function (e) { e.stopPropagation(); });

  /* ── 시간·상태 동기 루프 ── */
  function loop() {
    requestAnimationFrame(loop);
    var h = hook();
    if (!h) return;
    var d = total();
    if (d > 1 && range.max !== String(d)) range.max = String(d);
    var t = +h.time || 0;
    if (!dragging) {
      if (Math.abs(+range.value - t) > 0.05) range.value = String(t);
      paintTime(t);
    }
    paintPlay(!!h.playing);
    if (!hinted && waiting() && !audioDead) paintSound();
    /* 소리의 켜짐·멈춤을 영상에 맞춘다 */
    if (audio && !audioDead) {
      var r = (+h.rate === 2) ? 2 : 1;
      if (audio.playbackRate !== r) { try { audio.playbackRate = r; } catch (e) {} }
      if (!soundOn || audioBlocked) {
        if (!audio.paused) { try { audio.pause(); } catch (e) {} }
      } else if (audioOver(t)) {
        if (!audio.paused) { try { audio.pause(); } catch (e) {} }
      } else if (h.playing) {
        if (audio.paused) {
          var nw = (W.performance && performance.now) ? performance.now() : Date.now();
          if (nw - lastPlayTry > 500) { lastPlayTry = nw; syncAudioTo(t, true); }
        }                                                        /* 재생 중에는 영상이 소리를 따라간다(__U3D_CLOCK). 여기서 소리를 되감지 않는다 */
      } else {
        if (!audio.paused) { try { audio.pause(); } catch (e) {} }
        if (!dragging && Math.abs(filmOf(+audio.currentTime || 0) - t) > 0.25) { try { audio.currentTime = voiceOf(t); } catch (e) {} }
      }
    }
  }
  requestAnimationFrame(loop);

  /* ── 저장된 배속 복원 · 클린/언어 전환 후 자동 이어재생 ── */
  try {
    var sr = sessionStorage.getItem('u3d_rate');
    if (sr) setRate(+sr, false);
    if (sessionStorage.getItem('u3d_resume') === '1') {
      sessionStorage.removeItem('u3d_resume');
      var wait = setInterval(function () {
        var h = hook();
        if (h && W.__READY && +h.duration > 1) {
          clearInterval(wait);
          if (!h.playing && (+h.time || 0) < +h.duration - 0.05) h.toggle();
        }
      }, 120);
    }
  } catch (e) {}

  /* ── 클린 오디오: 언락(첫 탭/키) · 소리 버튼 · 안내 알약 ── */
  if (audio) {
    /* 휴대폰은 손가락이 닿는 순간(pointerdown·touchstart)의 play() 를 사용자 조작으로 인정하지 않는다 → click 에서 푼다 */
    D.addEventListener('click', unlockSound, true);
    D.addEventListener('keydown', unlockSound, true);
    if (sndHint) sndHint.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (waiting()) wake();
    });
    if (sndBtn) sndBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (audio && audioFail) {                    /* 다시 시도: 누른 순간이 사용자 조작이므로 받는 대로 바로 이어진다 */
        audioFail = audioDead = audioBlocked = false; loadTry = 0; soundOn = true; paintSound(); audio.load();
        var g = hook(); if (g && g.playing) syncAudioTo(+g.time || 0, true);
        return;
      }
      if (!audio || audioDead) return;
      if (!soundOn || audioBlocked) { soundOn = true; wake(); }
      else {
        soundOn = false; paintSound();
        try { audio.pause(); } catch (err) {}
      }
    });
    var wire = function (audio_) {
    /* 길이를 읽기 전에 넣은 위치는 무시될 수 있으므로 읽은 뒤 한 번 더 맞춘다 */
    audio_.addEventListener('loadedmetadata', function () {
      if (audio_ !== audio) return;
      loadTry = 0;
      var h = hook(), t = h ? +h.time || 0 : 0;
      if (h && !audioOver(t) && Math.abs(filmOf(+audio.currentTime || 0) - t) > 0.25) { try { audio.currentTime = voiceOf(t); } catch (e) {} }
    });
    /* 받다가 끊기거나 처음부터 못 받으면 두 번까지 다시 받는다. 그래도 안 되면 영상과 자막만 이어 가고, 소리 단추를 '다시 시도'로 바꾼다 */
    audio_.addEventListener('error', function () {
      if (audio_ !== audio) { if (voices[audio_.__lang] === audio_) delete voices[audio_.__lang]; return; }   /* 미리 받던 다른 언어: 누를 때 다시 받는다 */
      if (pend) { audioDead = true; paintSound(); return; }   /* 있는지 확인하는 중 */
      if (audio.error && (audio.error.code === 2 || audio.error.code === 4) && loadTry < 2) {
        loadTry++;
        setTimeout(function () { if (audio_ !== audio) return; audio.load(); var h = hook(); if (h && h.playing && soundOn && !audioBlocked) syncAudioTo(+h.time || 0, true); }, 1500 * loadTry);
        return;
      }
      audioDead = true; audioBlocked = false; audioFail = !!NARR; paintSound();
    });
    };
    wire(audio);
    if (LIVE) {
      var make = function (l, pre) { var a = new Audio(); a.__lang = l; a.preload = pre; a.setAttribute('playsinline', ''); a.src = LIVE[l]; wire(a); voices[l] = a; return a; };
      audio.__lang = liveLang;
      /* 누른 click 안에서 부른다. 소리를 스스로 끈 사람(soundOn=false)에게는 글만 바뀌고 소리는 꺼진 채로 둔다 */
      W.__U3D_SETVOICE = function (l) {
        if (!LIVE[l] || l === liveLang) return false;
        var h = hook(), t = h ? +h.time || 0 : 0, old = audio, on = !!(h && h.playing);
        try { old.pause(); } catch (e) {}
        liveLang = narrLang = l; curve = curveOf(l); if (NARR) NARR = LIVE[l];
        audio = voices[l] || make(l, 'auto'); W.__U3D_AUDIO = audio;
        audioDead = audioFail = pend = false; loadTry = 0; clkGiven = -1; clkWait = 0; clkSeek = -1e9; lastTimeText = '';
        if (audio.error) audio.load();
        if (soundOn && on) { audioBlocked = false; syncAudioTo(t, true); }
        else { try { audio.playbackRate = rateNow(); audio.currentTime = voiceOf(t); } catch (e) {} }
        paintTime(t); paintSound();
        return true;
      };
      /* 나머지 언어는 길이와 앞부분만 미리 받아 둔다(데이터 절약을 켠 사람은 누를 때 받는다) */
      var ahead = setInterval(function () {
        if (!hook() || !W.__READY || audio.readyState < 1) return;
        clearInterval(ahead);
        if (navigator.connection && navigator.connection.saveData) return;
        setTimeout(function () { Object.keys(LIVE).forEach(function (l) { if (LIVE[l] && !voices[l]) make(l, 'metadata').load(); }); }, 2500);
      }, 500);
    }
    if (narrWait) {
      audioDead = pend = true;
      var look = function (left) {
        fetch(NARR, { method: 'HEAD', cache: 'no-cache' }).then(function (r) {
          var n = r.headers.get('content-length');
          if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '') && (n === null || +n >= 200)) { pend = audioDead = false; if (audio.error) audio.load(); else if (audio.paused && audio.readyState < 1) { audio.preload = 'metadata'; audio.load(); } paintSound(); }   /* 길이와 앞부분만 미리 받아 둔다. 첫 ▶ 에서 바로 들린다 */
          else if (narrFallback) {                   /* 영어 파일이 없으면 한국어 파일로 돌아간다 */
            var fb = narrFallback; narrFallback = null; narrLang = 'ko'; NARR = fb; audioSrc = fb;
            if (audio) { try { audio.src = fb; } catch (e) {} }
            look(left);
          } else { pend = false; audioDead = true; try { audio.pause(); } catch (e) {} paintSound(); }
        }).catch(function () {                       /* 파일이 없는 것과 연결이 끊긴 것은 다르다. 끊긴 것이면 다시 본다 */
          if (left > 0) setTimeout(function () { look(left - 1); }, 2500); else W.addEventListener('online', function () { look(1); }, { once: true });
        });
      };
      look(2);
    }
  } else if (sndBtn) {
    sndBtn.hidden = true;
  }
  paintSound();

  /* 엔진 준비 전에는 재생 버튼 비활성 표시 */
  playBtn.disabled = true;
  var waitHook = setInterval(function () {
    if (hook() && W.__READY) { clearInterval(waitHook); playBtn.disabled = false; }
  }, 100);
})();
