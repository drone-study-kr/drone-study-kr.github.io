/* ═══════════════════════════════════════════════════════════════════════════
   우산노트 공통 컨트롤 바 v1.0 (2026-12-31) — 스피커(음성 언어) · CC(자막 언어)
   같이 쓰는 파일: assets/usannote-player-bar.css

   사용법
     var bar = UsanPlayerBar.mount({
       stage : 영상 칸 요소(16:9, position:relative),
       bar   : 컨트롤 바를 넣을 요소(팝오버가 이 요소 오른쪽 끝 위에 열린다),
       before: (선택) 이 요소 앞에 바를 끼워 넣음,
       yt    : '유튜브 11자리 ID',
       lang  : 화면 언어 'ko' | 'en' | 'ja' | 'zh-TW' | 'zh-CN',
       voice : 유튜브 원음의 언어 (기본 'ko'),
       audio : { en:'./audio/....mp3', ... }   // 없는 언어는 유튜브 원음 + 1줄 안내
       subs  : { ko:'./subs/....srt', ... }    // 없는 언어는 준비 중 안내
       title : 영상 제목(보조 기기용),
       isActive: (선택) 단축키를 받을 상태인지 돌려주는 함수,
       onStart / onReveal / onState : (선택) 첫 재생 누름 · 포스터 치우기 · 상태 통지
     });
     bar.start(초)  ▶ 첫 재생: 소리 켜기 + 볼륨 100%   bar.toggle()  재생/일시정지
     bar.seek(초)   이동 후 재생                         bar.setLang(언어)  화면 문구 전환
     bar.destroy()  소리·영상 즉시 정지 + 전부 정리
   ═══════════════════════════════════════════════════════════════════════════ */
(function (W, D) {
  'use strict';
  if (W.UsanPlayerBar) return;

  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var CODE = { off: 'OFF', ko: 'KO', en: 'EN', ja: 'JA', 'zh-TW': 'ZH-TW', 'zh-CN': 'ZH-CN' };
  var NAME = { ko: '한국어', en: 'English', ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
  var TX = {
    ko: { bar: '영상 컨트롤', play: '재생', pause: '일시정지', sound: '소리 · 음성 언어', mute: '음소거', unmute: '음소거 해제', vol: '볼륨', voice: '음성 언어', cc: '자막', off: '자막 끄기',
      gearVoice: '영상 속 톱니바퀴 → 오디오 트랙에서 선택해 주세요', gearSub: '영상 속 톱니바퀴 → 자막에서 선택해 주세요', soonSub: '이 언어 자막은 준비 중이에요',
      failVoice: '음성을 불러오지 못해 원음으로 재생해요', failSub: '자막을 불러오지 못했어요', phoneVol: '볼륨은 휴대폰 옆면 단추로 조절해 주세요', plain: '소리와 자막은 영상 속 톱니바퀴에서 조절해 주세요' },
    en: { bar: 'Video controls', play: 'Play', pause: 'Pause', sound: 'Sound and voice language', mute: 'Mute', unmute: 'Unmute', vol: 'Volume', voice: 'Voice', cc: 'Subtitles', off: 'Subtitles off',
      gearVoice: 'Use the gear in the video → Audio track', gearSub: 'Use the gear in the video → Subtitles', soonSub: 'Subtitles in this language are coming soon',
      failVoice: 'Voice did not load, playing the original', failSub: 'Subtitles did not load', phoneVol: 'Use the side buttons on your phone', plain: 'Use the gear in the video for sound and subtitles' },
    ja: { bar: '動画コントロール', play: '再生', pause: '一時停止', sound: '音量・音声の言語', mute: 'ミュート', unmute: 'ミュート解除', vol: '音量', voice: '音声の言語', cc: '字幕', off: '字幕オフ',
      gearVoice: '動画内の歯車 → 音声トラックで選べます', gearSub: '動画内の歯車 → 字幕で選べます', soonSub: 'この言語の字幕は準備中です',
      failVoice: '音声を読み込めず、元の音声で再生します', failSub: '字幕を読み込めませんでした', phoneVol: '音量は本体の側面ボタンで調整できます', plain: '音量と字幕は動画内の歯車で調整できます' },
    'zh-TW': { bar: '影片控制列', play: '播放', pause: '暫停', sound: '聲音 · 語音語言', mute: '靜音', unmute: '取消靜音', vol: '音量', voice: '語音語言', cc: '字幕', off: '關閉字幕',
      gearVoice: '請由影片內的齒輪 → 音軌選擇', gearSub: '請由影片內的齒輪 → 字幕選擇', soonSub: '此語言的字幕準備中',
      failVoice: '無法載入語音，改播原音', failSub: '無法載入字幕', phoneVol: '請用手機側邊按鍵調整音量', plain: '請由影片內的齒輪調整聲音與字幕' },
    'zh-CN': { bar: '视频控制栏', play: '播放', pause: '暂停', sound: '声音 · 语音语言', mute: '静音', unmute: '取消静音', vol: '音量', voice: '语音语言', cc: '字幕', off: '关闭字幕',
      gearVoice: '请在视频内的齿轮 → 音轨中选择', gearSub: '请在视频内的齿轮 → 字幕中选择', soonSub: '该语言的字幕准备中',
      failVoice: '语音加载失败，改播原声', failSub: '字幕加载失败', phoneVol: '请用手机侧边按键调节音量', plain: '请在视频内的齿轮中调节声音和字幕' }
  };

  var SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
  var ICON = {
    play: SVG + '<path class="upb-fill" d="M8 5.6v12.8L18.4 12z"/></svg>',
    pause: SVG + '<path class="upb-fill" d="M7.2 5.5h3.2v13H7.2zM13.6 5.5h3.2v13h-3.2z"/></svg>',
    on: SVG + '<path d="M4 9.6v4.8h3.4L12 18.2V5.8L7.4 9.6z"/><path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>',
    off: SVG + '<path d="M4 9.6v4.8h3.4L12 18.2V5.8L7.4 9.6z"/><path d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8"/></svg>',
    cc: SVG + '<rect x="3.2" y="5.4" width="17.6" height="13.2" rx="2.6"/><path d="M10.6 10.6a2.2 2.2 0 1 0 0 2.8M17 10.6a2.2 2.2 0 1 0 0 2.8"/></svg>',
    gear: SVG + '<circle cx="12" cy="12" r="6.3"/><circle cx="12" cy="12" r="2.3"/><path stroke-width="3" d="M12 5.2V3.6M12 20.4v-1.6M5.2 12H3.6M20.4 12h-1.6M7.2 7.2L6.1 6.1M17.9 17.9l-1.1-1.1M16.8 7.2l1.1-1.1M6.1 17.9l1.1-1.1"/></svg>'
  };

  function noop() {}
  function quiet(p) { if (p && p.catch) p.catch(noop); }
  function el(tag, cls, html) { var n = D.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }
  function btn(cls, html) { var b = el('button', cls, html); b.type = 'button'; return b; }
  function label(node, tx) { node.setAttribute('aria-label', tx); node.title = tx; }
  function clock(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }

  /* ── .srt 읽기 ── */
  function srtTime(s) {
    var m = /(?:(\d+):)?(\d+):(\d+)[.,](\d{1,3})/.exec(s);
    return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+(m[4] + '00').slice(0, 3)) / 1000 : NaN;
  }
  function parseSrt(text) {
    var out = [];
    String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/).forEach(function (block) {
      var ln = block.split('\n'), i = 0;
      while (i < ln.length && ln[i].indexOf('-->') < 0) i++;
      if (i >= ln.length) return;
      var t = ln[i].split('-->'), a = srtTime(t[0]), b = srtTime(t[1] || '');
      var tx = ln.slice(i + 1).map(function (s) { return s.replace(/<[^>]*>|\{\\[^}]*\}/g, '').trim(); }).filter(Boolean);
      if (!(b > a) || !tx.length) return;
      /* 3줄 이상으로 적힌 자막은 한 문단으로 합쳐 화면 폭에 맞게 1~2줄로 다시 나눈다 */
      out.push({ a: a, b: b, t: tx.length > 2 ? tx.join(' ') : tx.join('\n') });
    });
    return out.sort(function (x, y) { return x.a - y.a; });
  }

  /* ── 유튜브 IFrame API — 처음 필요할 때 한 번만 받는다 ── */
  var apiP = null;
  function loadApi() {
    if (W.YT && W.YT.Player) return Promise.resolve(W.YT);
    if (apiP) return apiP;
    apiP = new Promise(function (ok, no) {
      var prev = W.onYouTubeIframeAPIReady, s = el('script');
      var tm = setTimeout(function () { fail(); }, 8000);
      function fail() { clearTimeout(tm); apiP = null; no(new Error('yt-api')); }
      W.onYouTubeIframeAPIReady = function () { clearTimeout(tm); if (typeof prev === 'function') { try { prev(); } catch (e) {} } ok(W.YT); };
      s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = fail;
      D.head.appendChild(s);
    });
    return apiP;
  }

  function mount(o) {
    var stage = o.stage, audio = o.audio || {}, subs = o.subs || {}, voice = o.voice || 'ko';
    var hasSubs = LANGS.some(function (l) { return !!subs[l]; });
    var ui = TX[o.lang] ? o.lang : 'ko';
    var dead = false, ready = false, plain = false, want = null, st = -1, started = false;
    var vol = 100, muted = false, volFixed = false;
    var track = '';                       /* '' = 유튜브 원음, 그 밖 = 재생 중인 외부 음성 언어 */
    var cc = 'off', cues = [], cueIdx = -2, ccTok = 0, srtCache = {};
    var pop = '', ticks = 0, tickT = 0, revealT = 0, setAt = 0, lastSeek = 0, silentAt = 0, byPointer = true;
    var player = null, lock = null, lockWant = false;
    var noteKey = { snd: '', cc: '' };

    /* ── 화면 요소 ── */
    var holder = el('div', 'upb-yt'), slot = el('div');
    holder.appendChild(slot);
    var layer = el('div', 'upb-layer'), subBox = el('div', 'upb-sub'), subTx = el('span', 'upb-sub-t');
    subBox.hidden = true; subBox.appendChild(subTx); layer.appendChild(subBox);
    var shield = el('div', 'upb-shield'); shield.hidden = true;
    stage.appendChild(holder); stage.appendChild(layer); stage.appendChild(shield);

    var root = el('div', 'upb'); root.setAttribute('role', 'group');
    var bPlay = btn('upb-btn upb-play', ICON.play), time = el('span', 'upb-time');
    var bSnd = btn('upb-btn upb-snd'), bCc = btn('upb-btn upb-cc');
    root.appendChild(bPlay); root.appendChild(time); root.appendChild(bSnd); root.appendChild(bCc);

    function tag(b, icon, code) { b.innerHTML = icon + '<b class="upb-tag"></b>'; b.lastChild.textContent = code; }
    function popEl(id) { var p = el('div', 'upb-pop upb-pop-' + id); p.hidden = true; p.setAttribute('role', 'dialog'); root.appendChild(p); return p; }
    var pSnd = popEl('snd'), pCc = popEl('cc');
    var row = el('div', 'upb-vol'), bMute = btn('upb-btn upb-mute'), rng = el('input', 'upb-rng'), num = el('span', 'upb-num');
    rng.type = 'range'; rng.min = 0; rng.max = 100; rng.step = 1;
    row.appendChild(bMute); row.appendChild(rng); row.appendChild(num); pSnd.appendChild(row);
    function group(p, list, pick) {
      var h = el('div', 'upb-h'), g = el('div', 'upb-grid'), n = el('div', 'upb-note', ICON.gear + '<span></span>');
      g.setAttribute('role', 'radiogroup'); n.setAttribute('role', 'status'); n.hidden = true;
      var map = {};
      list.forEach(function (l) {
        var b = btn('upb-opt'); b.textContent = CODE[l]; b.setAttribute('role', 'radio'); b.setAttribute('data-lang', l);
        b.addEventListener('click', function () { pick(l); });
        g.appendChild(b); map[l] = b;
      });
      p.appendChild(h); p.appendChild(g); p.appendChild(n);
      return { h: h, g: g, n: n, map: map };
    }
    var gSnd = group(pSnd, LANGS, pickVoice), gCc = group(pCc, ['off'].concat(LANGS), pickCc);
    if (getComputedStyle(o.bar).position === 'static') o.bar.style.position = 'relative';
    if (o.before) o.bar.insertBefore(root, o.before); else o.bar.appendChild(root);

    var au = new Audio(); au.preload = 'auto';
    /* iOS 는 음성 요소의 볼륨을 코드로 바꿀 수 없다 → 슬라이더 대신 1줄 안내 */
    try { au.volume = .5; volFixed = au.volume !== .5; au.volume = 1; } catch (e) { volFixed = true; }

    function T() { return TX[ui]; }
    function yt(fn) {
      if (!player || !ready) return undefined;
      try { return player[fn].apply(player, [].slice.call(arguments, 1)); } catch (e) { return undefined; }
    }
    function now() { return +yt('getCurrentTime') || 0; }

    /* ── 그리기 ── */
    function note(id, key) {
      noteKey[id] = key || '';
      var n = id === 'snd' ? gSnd.n : gCc.n;
      n.hidden = !key;
      n.lastChild.textContent = key ? T()[key] : '';
      n.classList.toggle('is-gear', key === 'gearVoice' || key === 'gearSub' || key === 'plain');
    }
    function paint() {
      var t = T(), playing = st === 1 || st === 3, silent = muted || vol === 0;
      root.setAttribute('aria-label', t.bar);
      bPlay.innerHTML = playing ? ICON.pause : ICON.play; label(bPlay, playing ? t.pause : t.play);
      tag(bSnd, silent ? ICON.off : ICON.on, CODE[track || voice]); label(bSnd, t.sound); pSnd.setAttribute('aria-label', t.sound);
      tag(bCc, ICON.cc, CODE[cc]); label(bCc, t.cc); pCc.setAttribute('aria-label', t.cc);
      bSnd.setAttribute('aria-expanded', pop === 'snd'); bCc.setAttribute('aria-expanded', pop === 'cc');
      bSnd.classList.toggle('is-off', silent); bCc.classList.toggle('is-off', cc === 'off');
      bMute.innerHTML = silent ? ICON.off : ICON.on; label(bMute, silent ? t.unmute : t.mute); bMute.setAttribute('aria-pressed', silent);
      var v = muted ? 0 : vol;
      rng.value = v; rng.style.setProperty('--v', v + '%'); rng.setAttribute('aria-label', t.vol); rng.disabled = volFixed || plain;
      bMute.disabled = plain; num.textContent = v;
      gSnd.h.textContent = t.voice; gCc.h.textContent = t.cc;
      gSnd.g.setAttribute('aria-label', t.voice); gCc.g.setAttribute('aria-label', t.cc);
      LANGS.forEach(function (l) {
        var a = gSnd.map[l], c = gCc.map[l];
        a.setAttribute('aria-checked', l === (track || voice)); a.classList.toggle('is-none', plain || (!audio[l] && l !== voice)); label(a, NAME[l]);
        c.setAttribute('aria-checked', l === cc); c.classList.toggle('is-none', plain || !subs[l]); label(c, NAME[l]);
      });
      gCc.map.off.setAttribute('aria-checked', cc === 'off'); label(gCc.map.off, t.off);
      note('snd', noteKey.snd); note('cc', noteKey.cc);
    }
    function paintTime() {
      var d = +yt('getDuration') || 0;
      time.textContent = clock(ready ? now() : 0) + (d ? ' / ' + clock(d) : '');
    }

    /* ── 팝오버 ── */
    function openPop(id) {
      pop = (pop === id) ? '' : id;
      pSnd.hidden = pop !== 'snd'; pCc.hidden = pop !== 'cc'; shield.hidden = !pop;
      if (!pop) { noteKey.snd = noteKey.cc = ''; }
      else if (plain) noteKey[pop] = 'plain';
      else if (pop === 'snd' && volFixed) noteKey.snd = 'phoneVol';
      else if (pop === 'cc' && !hasSubs) noteKey.cc = 'gearSub';
      paint();
    }
    function closePop() { if (pop) openPop(pop); }

    /* ── 소리: 원음과 외부 음성 중 항상 하나만 들리게 ── */
    function applySound() {
      setAt = Date.now();
      if (track) { yt('mute'); au.muted = muted; try { au.volume = vol / 100; } catch (e) {} }
      else {
        if (!au.paused) au.pause();
        yt('setVolume', vol);
        yt(muted ? 'mute' : 'unMute');
      }
    }
    function setMuted(m) { muted = m; if (!m && vol === 0) vol = 100; applySound(); paint(); }
    function pickVoice(l) {
      if (plain) { note('snd', 'plain'); return; }
      if (audio[l]) {
        if (track !== l) { useTrack(l); primeAudio(); applySound(); syncAudio(true); }
        noteKey.snd = '';
      } else {
        if (l === voice) { track = ''; noteKey.snd = ''; applySound(); }
        else noteKey.snd = 'gearVoice';
      }
      paint();
    }
    function useTrack(l) { track = l; silentAt = 0; au.src = audio[l]; au.load(); }
    /* 손가락이 닿은 순간에 한 번 재생을 걸어 두어야 휴대폰에서 이후 자동 동기화 재생이 허용된다 */
    function primeAudio() { if (!track) return; quiet(au.play()); if (st !== 1) au.pause(); }
    function trackFail() { if (!track || dead) return; track = ''; au.pause(); noteKey.snd = 'failVoice'; applySound(); paint(); }
    au.addEventListener('error', function () { if (au.getAttribute('src')) trackFail(); });
    au.addEventListener('playing', function () { silentAt = 0; if (dead || st !== 1 || !track) au.pause(); });

    function syncAudio(force) {
      if (!track) return;
      if (st !== 1) { if (!au.paused) au.pause(); silentAt = 0; return; }
      var t = now(), base = +yt('getPlaybackRate') || 1, n = Date.now();
      if (au.duration && t >= au.duration - .05) { if (!au.paused) au.pause(); silentAt = 0; return; }
      if (au.readyState < 2) {                       /* 6초 안에 음성이 준비되지 않으면 원음으로 */
        if (!silentAt) silentAt = n; else if (n - silentAt > 6000) { trackFail(); return; }
      } else silentAt = 0;
      var d = au.currentTime - t;
      if (au.readyState >= 1 && !au.seeking && (force || au.paused ? Math.abs(d) > .08 : Math.abs(d) > .3 && n - lastSeek > 1200)) {
        lastSeek = n; try { au.currentTime = t + (au.paused ? 0 : .04); } catch (e) {}
        d = 0;
      }
      var rate = Math.abs(d) > .06 ? base * (d > 0 ? .96 : 1.04) : base;
      if (au.playbackRate !== rate) au.playbackRate = rate;
      if (au.paused) { var p = au.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') trackFail(); }); }
    }

    /* ── 자막 ── */
    function pickCc(l) {
      if (plain) { note('cc', 'plain'); return; }
      if (l !== 'off' && !subs[l]) { note('cc', hasSubs ? 'soonSub' : 'gearSub'); return; }
      cc = l; cues = []; cueIdx = -2; noteKey.cc = ''; drawCue(''); paint();
      var tok = ++ccTok;
      if (l === 'off') return;
      var p = srtCache[l] || (srtCache[l] = fetch(subs[l]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(parseSrt));
      p.then(function (list) { if (!dead && tok === ccTok) { cues = list; cueIdx = -2; subTick(); } })
        .catch(function () { delete srtCache[l]; if (!dead && tok === ccTok) { cc = 'off'; noteKey.cc = 'failSub'; paint(); } });
    }
    function drawCue(tx) {
      subTx.textContent = tx; subTx.lang = cc === 'off' ? '' : cc; subBox.hidden = !tx;
      subTx.style.fontSize = '';
      if (tx) fitCue();
    }
    /* 두 줄을 넘으면 글자를 조금씩 줄여 1~2줄을 지킨다 */
    function fitCue() {
      subTx.style.fontSize = '';
      var fs = parseFloat(getComputedStyle(subTx).fontSize), min = Math.max(10, fs * .66);
      while (fs > min && subTx.getClientRects().length > 2) { fs = Math.max(min, fs - .5); subTx.style.fontSize = fs + 'px'; }
    }
    function subTick() {
      if (cc === 'off' || !cues.length || !started) return;
      var t = now(), i, hit = -1;
      for (i = 0; i < cues.length; i++) { if (cues[i].a > t) break; if (t < cues[i].b) hit = i; }
      if (hit !== cueIdx) { cueIdx = hit; drawCue(hit < 0 ? '' : cues[hit].t); }
    }
    /* 커스텀 자막이 있는 작품에서는 유튜브 기본 자막을 꺼서 두 겹으로 겹치지 않게 한다 */
    function killNativeCc() {
      if (!hasSubs) return;
      yt('setOption', 'captions', 'track', {});
      yt('unloadModule', 'captions');
    }

    /* ── 화면 꺼짐 방지 ── */
    function wake(on) {
      lockWant = on;
      if (!on) { if (lock) { quiet(lock.release()); lock = null; } return; }
      if (lock || !navigator.wakeLock || D.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(function (l) {
        if (dead || !lockWant || lock) { quiet(l.release()); return; }
        lock = l; l.addEventListener('release', function () { if (lock === l) lock = null; });
      }).catch(noop);
    }
    function onVis() { if (D.visibilityState === 'visible' && lockWant) wake(true); }

    /* ── 유튜브 상태 ── */
    function onState(e) {
      if (dead) return;
      st = e.data;
      if (st === 1) { reveal(); killNativeCc(); }
      wake(st === 1 || st === 3);
      syncAudio(true); subTick(); paint(); paintTime();
      root.classList.toggle('is-playing', st === 1);
      if (o.onState) o.onState(st);
    }
    function reveal() { clearTimeout(revealT); if (o.onReveal) o.onReveal(); }
    function tick() {
      ticks++;
      subTick();
      if (ticks % 2 === 0) { syncAudio(false); paintTime(); }
      if (ticks % 10 === 0 && ready) {
        if (st === 1) killNativeCc();
        if (Date.now() - setAt > 1500) readBack();
      }
    }
    /* 영상 속 유튜브 단추로 소리를 바꾼 경우에도 바 표시와 이중 음성을 맞춘다 */
    function readBack() {
      var m = yt('isMuted'), v = yt('getVolume');
      if (track) { if (m === false) yt('mute'); return; }
      if (typeof m !== 'boolean' || typeof v !== 'number') return;
      if (m !== muted || Math.round(v) !== vol) { muted = m; vol = Math.round(v); paint(); }
    }

    function begin(sec) {
      if (sec > 0) yt('seekTo', sec, true);
      applySound(); yt('playVideo');
      /* 휴대폰이 재생을 막으면 포스터를 치워 유튜브 재생 단추를 바로 누를 수 있게 한다 */
      clearTimeout(revealT); revealT = setTimeout(reveal, 2500);
    }
    function start(sec) {
      if (dead) return;
      if (plain) { plainPlay(sec); return; }
      if (!started) { started = true; muted = false; vol = 100; if (o.onStart) o.onStart(); }
      primeAudio(); paint();
      if (ready) begin(sec || 0); else want = sec || 0;
      try { bPlay.focus({ preventScroll: true }); } catch (e) {}
    }
    function toggle() {
      if (plain) return;
      if (!started) { start(0); return; }
      if (st === 1 || st === 3) { au.pause(); yt('pauseVideo'); } else { primeAudio(); yt('playVideo'); }
    }
    function seek(sec) {
      if (!started) { start(sec); return; }
      if (plain) { plainPlay(sec); return; }
      primeAudio(); yt('seekTo', sec, true); yt('playVideo');
    }
    /* 재생 도구를 받지 못한 경우: 유튜브 기본 화면으로 재생하고 안내만 남긴다 */
    function plainPlay(sec) {
      started = true;
      var f = el('iframe'); f.title = o.title || ''; f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(o.yt) + '?autoplay=1&rel=0&playsinline=1&fs=0&hl=' + ui + (sec > 0 ? '&start=' + Math.floor(sec) : '');
      holder.textContent = ''; holder.appendChild(f); reveal();
    }
    function goPlain() {
      if (dead) return;
      plain = true; track = ''; cc = 'off'; ccTok++; drawCue(''); root.classList.add('is-plain'); bPlay.disabled = true; paint();
      if (want !== null) plainPlay(want);
    }

    /* ── 단축키 ── */
    function onKey(e) {
      if (dead || (o.isActive && !o.isActive())) return;
      var esc = e.key === 'Escape' || e.key === 'Esc', sp = e.key === ' ' || e.key === 'Spacebar';
      if (esc && pop && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); var b = pop === 'snd' ? bSnd : bCc; closePop(); b.focus({ preventScroll: true }); return; }
      if (e.key === 'Tab') byPointer = false;
      if (!sp || e.ctrlKey || e.metaKey || e.altKey || plain) return;
      var a = D.activeElement, ctl = a && a !== D.body && a.matches && a.matches('button,a[href],input,textarea,select,[role="button"]');
      if (ctl && a !== bPlay && !byPointer) return;       /* Tab 으로 고른 단추는 그 단추가 눌리게 둔다 */
      if (a && a.matches && a.matches('input:not([type="range"]),textarea,select')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.type === 'keydown' && !e.repeat) toggle();
    }
    function onDown(e) {
      byPointer = true;
      if (pop && !root.contains(e.target)) closePop();
    }
    function onBlur() { setTimeout(function () { if (!dead && holder.contains(D.activeElement)) closePop(); }, 0); }
    W.addEventListener('keydown', onKey, true); W.addEventListener('keyup', onKey, true);
    D.addEventListener('pointerdown', onDown, true); W.addEventListener('blur', onBlur);
    D.addEventListener('visibilitychange', onVis);
    shield.addEventListener('click', function (e) { e.stopPropagation(); closePop(); });

    bPlay.addEventListener('click', toggle);
    bSnd.addEventListener('click', function () { openPop('snd'); });
    bCc.addEventListener('click', function () { openPop('cc'); });
    bMute.addEventListener('click', function () { setMuted(!(muted || vol === 0)); });
    rng.addEventListener('input', function () { vol = +rng.value; muted = false; applySound(); paint(); });

    /* 영상 위에 손·마우스가 올라오거나 멈추면 유튜브 하단 단추가 나타난다 → 자막을 그 위로 올린다 */
    var liftT = 0;
    function lift() { layer.classList.add('is-lift'); clearTimeout(liftT); liftT = setTimeout(function () { layer.classList.remove('is-lift'); }, 3200); }
    holder.addEventListener('pointerenter', lift); holder.addEventListener('pointermove', lift);
    var ro = W.ResizeObserver ? new ResizeObserver(function () { if (!subBox.hidden) fitCue(); }) : null;
    if (ro) ro.observe(stage);

    /* ── 시작 준비: 화면 언어의 음성·자막이 있으면 먼저 골라 둔다 ── */
    if (audio[ui]) useTrack(ui); else if (audio[voice]) useTrack(voice);
    pickCc(subs[ui] ? ui : 'off');
    paint(); paintTime();
    tickT = setInterval(tick, 100);
    loadApi().then(function (YT) {
      if (dead) return;
      player = new YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com', videoId: o.yt, width: '100%', height: '100%',
        playerVars: { rel: 0, playsinline: 1, controls: 1, fs: 0, iv_load_policy: 3, hl: ui, origin: location.origin },
        events: {
          onReady: function () {
            if (dead) return;
            ready = true;
            try { var f = player.getIframe(); f.title = o.title || ''; f.removeAttribute('allowfullscreen'); } catch (e) {}
            applySound(); killNativeCc(); paintTime();
            if (want !== null) { var s = want; want = null; begin(s); }
          },
          onStateChange: onState,
          onApiChange: killNativeCc,
          onError: function () { reveal(); }
        }
      });
    }).catch(goPlain);

    return {
      start: start, toggle: toggle, seek: seek, closePop: closePop,
      setLang: function (l) { if (TX[l]) { ui = l; paint(); } },
      state: function () { return { ready: ready, plain: plain, started: started, st: st, vol: vol, muted: muted, track: track, cc: cc, pop: pop, wake: !!lock, t: now(), at: au.currentTime, audioOn: !au.paused, sub: subBox.hidden ? '' : subTx.textContent }; },
      destroy: function () {
        if (dead) return;
        dead = true;
        au.pause(); au.removeAttribute('src'); try { au.load(); } catch (e) {}
        yt('mute'); yt('stopVideo');
        try { if (player) player.destroy(); } catch (e) {}
        wake(false);
        clearInterval(tickT); clearTimeout(revealT); clearTimeout(liftT); if (ro) ro.disconnect();
        W.removeEventListener('keydown', onKey, true); W.removeEventListener('keyup', onKey, true);
        D.removeEventListener('pointerdown', onDown, true); W.removeEventListener('blur', onBlur);
        D.removeEventListener('visibilitychange', onVis);
        [holder, layer, shield, root].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      }
    };
  }

  W.UsanPlayerBar = { version: '1.0', langs: LANGS.slice(), mount: mount, parseSrt: parseSrt };
})(window, document);
