/*! 우산노트 · sfx-map.js v1.0 (2027-01-03) — 장면 태그를 읽어 CC0 실녹음을 저절로 연결한다
    태그  sea · naval · battle · siege · mountain · snow · desert · city · temple · night
    자료  manifest.json(소리와 태그별 연결) · scenes/<작품>.json(장면마다의 태그). 소리는 공용 엔진 assets/usan-audio/usan-audio.js 가 낸다
    지도  <script defer src="assets/usan-audio/usan-audio.js?v=1.4.0" data-manifest="../usan-sfx/manifest.json"></script>
          <script defer src="assets/usan-sfx/sfx-map.js?v=1.0.0" data-work="roman-empire-map"></script>
    그 밖  USAN_SFX.scene({ tags: ['sea'], year: 1492 }) 를 장면이 바뀔 때마다 부르고, USAN_SFX.run(참·거짓) 으로 재생 여부를 알린다
    지킴  처음에는 꺼져 있다(⋯ · ⚙ 의 '효과음'). 해설이 나오면 엔진이 10 dB 낮춘다. 멈춤 · 음소거 · 화면 이탈이면 함께 멈춘다
          녹음이 없는 태그는 비워 둔다. 지도 엔진과 공용 셸, 로딩 화면은 고치지 않는다 */
(function (W, D) {
  'use strict';
  if (W.USAN_SFX || /[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
  var A = W.USAN_AUDIO, me = D.currentScript; if (!A) return;
  var HERE = new URL('.', (me && me.src) || location.href).href, WORK = me && me.getAttribute('data-work');
  var KEY = 'usannote_sfx_saver_v1', LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var M = null, map = null, hand = null, handRun = false, now = { key: '', use: [], why: 'no_tag', tags: [] }, live = {}, shots = {}, n = 0;

  function $(s) { return D.querySelector(s); }
  function lang() { var l = D.documentElement.lang || 'ko'; return LANG.indexOf(l) >= 0 ? l : 'ko'; }
  /* 되풀이할 때마다 조금씩 다르게 할 때 쓰는 0~1 값 */
  function vary() { n++; var x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); }

  /* ───── 절약 모드: 사람이 고르지 않았으면 기기와 회선을 보고 정한다 ───── */
  function pick() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function weak() {
    var c = navigator.connection || {}, U = W.USHELL || {};
    return !!c.saveData || /(^|-)2g$|^3g$/.test(c.effectiveType || '') || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || U.gfx === 'eco' || !!U.eco;
  }
  function saver(v) {
    if (v !== undefined) { try { if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} now.key = ''; tick(); }
    var p = pick(); return p === null ? weak() : p === '1';
  }

  /* ───── 태그 → 소리 ───── */
  /* 한 태그에 시대가 다른 소리가 여럿이면 연도에 맞는 첫 줄만 쓴다. 로마의 전투에 총성이나 전차가 나오지 않는다 */
  function plan(tags, year) {
    var use = [], why = '', has = typeof year === 'number';
    (tags || []).forEach(function (t) {
      var r = M && M.tags[t]; if (!r) return;
      if (r.silent) { why = why || r.silent; return; }
      var v = r.play.filter(function (v) { return (v.from == null || (has && year >= v.from)) && (v.to == null || (has && year <= v.to)); })[0];
      if (!v) { why = why || 'no_period'; return; }
      v.use.forEach(function (u) { if (!use.some(function (x) { return x.id === u.id; })) use.push(u); });
    });
    return { use: use, why: use.length ? '' : why || 'no_tag' };
  }
  function where() {
    if (hand) return hand;
    if (!map || !W.ROME) return null;
    var i = W.ROME.cur(), s = map.scenes[i], k = 0, pins, pin; if (!s || !s.length) return null;
    /* 엔진의 stage() 는 아직 열리지 않은 지점까지 셀 때가 있다. 화면에 열린 지점(ROME.scene().pins) 안에서 마지막 것을 이름으로 찾는다. 하나도 안 열렸으면 첫 지점 */
    try { k = W.EXPLORATION_GLOBE.v2.stage(); } catch (e) {}
    try { pins = W.ROME.scene(i).pins; pin = pins[Math.max(0, Math.min(pins.length - 1, k || 0))]; } catch (e) {}
    return s.filter(function (x) { return pin && x.id === pin.id; })[0] || s[0];
  }
  /* 소리를 내도 되는 때: 지도가 재생 중이고 스피커가 켜져 있다 */
  function going() {
    if (D.hidden) return false;
    if (hand) return handRun;
    var a = $('#docentAudio'), p = $('#gvPlay'), S = W.USAN_SOUND && W.USAN_SOUND.state();
    if (!(a && !a.paused && !a.ended) && !(p && p.getAttribute('aria-pressed') === 'true')) return false;
    return !!S && (S.live || (S.novoice && !S.held && S.pref !== '0'));
  }

  function off(id, sec) {
    if (shots[id]) { clearTimeout(shots[id]); delete shots[id]; }
    if (live[id]) { delete live[id]; A.stop(id, sec); }
  }
  function shoot(u) {
    var gap = u.everySec; if (!live[u.id]) return;
    A.play(u.id, { gainDb: (u.gainDb || 0) - 2 * vary(), rate: .95 + .1 * vary(), pan: vary() * .8 - .4 });
    shots[u.id] = setTimeout(function () { shoot(u); }, (gap[0] + (gap[1] - gap[0]) * vary()) * 1000);
  }
  function tick() {
    if (!M) return;
    var at = where(), y = at && at.year, tags = at ? at.tags : [], eco = saver(), go = A.enabled() && going();
    var key = tags.join() + '|' + y + '|' + eco;
    if (key !== now.key) { var p = plan(tags, y); now = { key: key, tags: tags, year: y, use: eco ? p.use.slice(0, 1) : p.use, why: p.why, eco: eco }; A.lite(eco); paint(); }
    var ids = go ? now.use.map(function (u) { return u.id; }) : [];
    Object.keys(live).forEach(function (id) { if (ids.indexOf(id) < 0) off(id, go ? 1.6 : .5); });
    if (go) now.use.forEach(function (u) {
      if (live[u.id] || A.status(u.id) !== 'ready') return;
      live[u.id] = true;
      if (u.everySec) shots[u.id] = setTimeout(function () { shoot(u); }, 1200);
      else A.play(u.id, { gainDb: u.gainDb || 0, fade: 1.6 });
    });
  }

  /* ───── ⋯ · ⚙ 의 줄 ───── */
  var T = {
    ko: ['효과음', '효과음 음량', '소리 데이터 절약', '지금 장면'], en: ['Sound effects', 'Effects volume', 'Save audio data', 'This scene'],
    ja: ['効果音', '効果音の音量', '音声データ節約', 'この場面'], 'zh-TW': ['音效', '音效音量', '節省音訊流量', '目前場景'], 'zh-CN': ['音效', '音效音量', '节省音频流量', '当前场景']
  };
  var TAG = {
    sea: ['바다', 'Sea', '海', '海', '海'], naval: ['해전', 'Naval battle', '海戦', '海戰', '海战'], battle: ['전투', 'Battle', '戦闘', '戰鬥', '战斗'], siege: ['공성', 'Siege', '攻城', '攻城', '攻城'],
    mountain: ['산', 'Mountain', '山', '山', '山'], snow: ['눈', 'Snow', '雪', '雪', '雪'], desert: ['사막', 'Desert', '砂漠', '沙漠', '沙漠'], city: ['도시', 'City', '都市', '城市', '城市'],
    temple: ['신전·성당', 'Temple or church', '神殿・聖堂', '神殿・教堂', '神殿·教堂'], night: ['밤', 'Night', '夜', '夜晚', '夜晚']
  };
  var ui = null;
  function el(t, c) { var e = D.createElement(t); if (c) e.className = c; return e; }
  function row(k) { var r = el('div', 'usn-row'), b = el('b'); r.setAttribute('data-o', k); r.appendChild(b); return r; }
  function swi(k, fn) {
    var r = row(k), s = el('button', 'usn-sw'); r.classList.add('usn-r2'); s.type = 'button'; s.setAttribute('role', 'switch'); s.appendChild(el('i')); r.appendChild(s); r.s = s;
    s.addEventListener('click', function (e) { e.stopPropagation(); fn(s.getAttribute('aria-checked') !== 'true'); paint(); }); return r;
  }
  function build() {
    var host = $('.usn-opts'); if (!host || ui) return !!ui;
    var st = el('style'); st.textContent = '.usn-opts .usfx-v input[type=range]{width:100%;height:44px;margin:0;grid-column:1/-1;accent-color:var(--usn-accent,#D6B674);background:none}.usn-opts .usfx-v output{font-size:13px;font-variant-numeric:tabular-nums;opacity:.8}.usn-opts [data-o=sfx] small{grid-column:1/-1;overflow-wrap:anywhere}#zen .usn-opts .usfx-v input[type=range]{accent-color:var(--zs)}';
    D.head.appendChild(st);
    ui = { on: swi('sfx', function (v) { A.enabled(v); if (v) A.unlock(); tick(); }), vol: row('sfxvol'), eco: swi('sfxeco', function (v) { saver(v); }), note: el('small'), o: el('output'), i: el('input') };
    ui.on.appendChild(ui.note);
    ui.vol.classList.add('usn-r2', 'usfx-v'); ui.i.type = 'range'; ui.i.min = 0; ui.i.max = 100; ui.i.step = 1; ui.i.id = 'usfxVol';
    ui.i.addEventListener('input', function () { A.volume('sfx', +ui.i.value); }); ['pointerdown', 'touchstart', 'click'].forEach(function (k) { ui.i.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
    ui.vol.appendChild(ui.o); ui.vol.appendChild(ui.i);
    var before = host.querySelector('[data-o="quiz"]') || host.querySelector('.usn-ends');
    [ui.on, ui.vol, ui.eco].forEach(function (r) { host.insertBefore(r, before); });
    paint(); return true;
  }
  function txt(e, s) { if (e.textContent !== s) e.textContent = s; }
  /* 지금 장면의 태그와 들리는 소리. 비워 둔 장면은 까닭을 적는다 */
  function note() {
    var l = lang(), i = LANG.indexOf(l), t = now.tags.map(function (k) { return TAG[k] ? TAG[k][i] : k; }).join(' + '), s, w = now.why;
    if (now.use.length) { s = now.use.filter(function (u) { return A.status(u.id) === 'ready'; }).map(function (u) { return M.sounds[u.id].name[l]; }).join(', '); if (!s) w = 'waiting'; }
    return T[l][3] + ': ' + (t ? t + ' · ' : '') + (s || M.silent[w || 'no_tag'][l]);
  }
  function paint() {
    if (!ui || !M) return; var t = T[lang()], on = A.enabled();
    txt(ui.on.firstChild, t[0]); txt(ui.vol.firstChild, t[1]); txt(ui.eco.firstChild, t[2]); txt(ui.note, note());
    ui.on.s.setAttribute('aria-checked', on); ui.on.s.setAttribute('aria-label', t[0]); ui.eco.s.setAttribute('aria-checked', saver()); ui.eco.s.setAttribute('aria-label', t[2]);
    ui.vol.hidden = ui.eco.hidden = !on; var v = Math.round(A.volume('sfx')); if (+ui.i.value !== v) ui.i.value = v; txt(ui.o, v + '%'); ui.i.setAttribute('aria-label', t[1]);
  }

  /* ───── 시작 ───── */
  var get = WORK ? fetch(HERE + 'scenes/' + WORK + '.json?v=' + (W.USAN_SFX_V || '1.0.0')).then(function (r) { return r.ok ? r.json() : null; }, function () { return null; }) : Promise.resolve(null);
  var ready = Promise.all([A.ready, get]).then(function (r) {
    M = r[0] && r[0].tags ? r[0] : null; map = r[1]; if (!M) return;
    var a = $('#docentAudio'); if (a) A.narration(a);
    A.on(paint); var c = 0, t = setInterval(function () { if (build() || ++c > 120) clearInterval(t); }, 500); build();
    setInterval(tick, 300); tick();
  });
  /* 켜 둔 사람은 ▶ 를 누른 그 click 안에서 소리 장치를 깨운다(휴대폰) */
  D.addEventListener('click', function (e) { if (e.isTrusted && M && A.enabled() && e.target.closest && e.target.closest('#gvPlay,#uxAudioBtn,#uxAudioFs')) A.unlock(); }, true);
  new MutationObserver(paint).observe(D.documentElement, { attributes: true, attributeFilter: ['lang'] });
  ['rome:scene', 'exp:scene'].forEach(function (k) { D.addEventListener(k, function () { setTimeout(tick, 0); }); });

  W.USAN_SFX = {
    version: '1.0.0', at: function () { var a = where(); return a ? a.id || '' : ''; }, ready: ready, plan: function (t, y) { return plan(t, y); }, saver: saver,
    scene: function (s) { hand = s || null; tick(); }, run: function (v) { handRun = !!v; tick(); },
    state: function () { return { on: A.enabled(), going: going(), tags: now.tags, year: now.year, use: now.use.map(function (u) { return u.id; }), why: now.why, saver: saver(), live: Object.keys(live) }; }
  };
})(window, document);
