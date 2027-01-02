/* 나만의 커스텀 연표 → 지구본 재생 v1.0 (2027-01-01)
   지구 타임머신(museum/earth-time-machine-3d.html)에 #mytl=ID.ID&t=제목 이 붙어 오면, 담은 사건만 연대순으로 날아가며 보여 준다.
   주소의 # 뒤는 홈의 공유 링크(assets/my-timeline/my-timeline.js 의 link)와 같은 모양이다. 그래서 받은 사람도 똑같이 재생한다. # 가 없으면 아무것도 하지 않는다: 원래 타임라인은 그대로다.

   자료   events.json(줄 값 · 좌표)과 text-<언어>.json(제목 · 연도 글 · 설명). scripts/build_my_timeline.py 가 만든다. 글과 좌표를 여기서 적지 않는다
          좌표가 없는 사건은 건너뛰고, 몇 건을 재생하는지 제목 아래에 적는다. 대표 좌표로 세운 사건은 설명 창에 '대표 위치'라고 적는다
   시계   tau 하나(초)다. 사건마다 [비행][머무름] 칸이 있고, 같은 tau 는 늘 같은 그림이다. 막대 끌기, 튕기기(usannote-timelapse-fling.js), 배속이 모두 tau 만 움직인다
          재생을 멈추는 것은 재생 단추, Space, 단어장 창, 화면 이탈(usannote-audio-guard.js)뿐이다. ⚙ 설정, 자막 크기, 설명 창 옮기기, 지구본 돌리기, 막대 튕기기는 멈추지 않는다
   화면   그리기는 본편 엔진(window.GTM)이 한다. 여기서는 카메라 자리(USHELL.pose)와 해(GTM.seek)만 준다
          재생 단추 · 설명 창 · 자막 띠 · ⚙ · 뒤로 가기는 본편의 것을 그대로 쓴다. 설명 창은 assets/usannote-wordbook.js 가 아래 USN_TOUR.cur() · item() 을 읽는다
   조이스틱  ⚙ 패널의 '카메라 고정'을 켠 동안에만 나온다. 지도의 것(규격 S30)과 같은 모양(usn-shell.css 의 .usn-joy)과 동작이다: 잡은 구도는 사건이 바뀌어도 그대로고, ↺ 는 지금 사건의 기본 구도로 되돌리며 고정은 풀지 않는다
   끄기   ⚙ 패널의 '내 연표 재생' 스위치. 끄면 본편 타임라인으로 돌아간다
   파일을 고치면 부르는 쪽의 ?v= 를 올린다. 연표 자료도 이 ?v= 로 받는다 */
(function () {
  'use strict';
  var W = window, D = document, R = D.documentElement;
  if (W.USN_TOUR || /[?&](clean|notext|still)\b/.test(location.search)) return;
  var ME = (D.currentScript && D.currentScript.src) || new URL('/assets/my-timeline/globe-tour.js', location.href).href;
  var BASE = new URL('./', ME).href, VER = new URL(ME).search;
  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], SPEED = [1, 1.5, 2, 0.5];
  var T = {
    mine: ['내 연표', 'My timeline', 'マイ年表', '我的年表', '我的年表'],
    sw: ['내 연표 재생', 'Play my timeline', 'マイ年表を再生', '播放我的年表', '播放我的年表'],
    prev: ['이전', 'Prev', '前へ', '上一個', '上一个'], next: ['다음', 'Next', '次へ', '下一個', '下一个'],
    play: ['재생', 'Play', '再生', '播放', '播放'], pause: ['일시정지', 'Pause', '一時停止', '暫停', '暂停'],
    speed: ['재생 속도', 'Playback speed', '再生速度', '播放速度', '播放速度'],
    bar: ['내 연표 재생 위치', 'Position in my timeline', 'マイ年表の再生位置', '我的年表播放位置', '我的年表播放位置'],
    joy: ['지구본 이동 조이스틱. 방향키로도 움직입니다', 'Joystick to move the globe. Arrow keys also work', '地球儀を動かすスティック。矢印キーでも動きます', '移動地球儀的搖桿，也可使用方向鍵', '移动地球仪的摇杆，也可使用方向键'],
    home: ['기본 구도', 'Default view', '基本の構図', '預設構圖', '默认构图'], zin: ['가까이', 'Closer', '近づく', '拉近', '拉近'], zout: ['멀리', 'Farther', '遠ざかる', '拉遠', '拉远'],
    near: ['대표 위치', 'Approximate location', '代表地点', '代表位置', '代表位置'],
    bad: ['링크에서 재생할 사건을 찾지 못해 전체 타임라인을 보여 드립니다.', 'No playable events were found in this link, so the full timeline is shown.', 'リンクに再生できる出来事が見つからないため、全体のタイムラインを表示します。', '連結中找不到可播放的事件，改為顯示完整時間軸。', '链接中找不到可播放的事件，改为显示完整时间轴。'],
    fail: ['연표를 불러오지 못해 전체 타임라인을 보여 드립니다. 연결을 확인한 뒤 새로 고쳐 주세요.', 'Your timeline could not be loaded, so the full timeline is shown. Check your connection and reload.', '年表を読み込めないため、全体のタイムラインを表示します。接続を確認して再読み込みしてください。', '無法載入年表，改為顯示完整時間軸。請確認連線後重新整理。', '无法加载年表，改为显示完整时间轴。请检查网络连接后刷新。']
  };
  function count(n, m) { return ['지구본에서 재생 가능 ' + n + ' / 전체 ' + m + '건', 'Playable on the globe: ' + n + ' of ' + m, '地球儀で再生できる出来事 ' + n + ' / 全' + m + '件', '可在地球儀播放 ' + n + ' / 共 ' + m + ' 個事件', '可在地球仪播放 ' + n + ' / 共 ' + m + ' 个事件'][li()]; }

  function $(s) { return D.querySelector(s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function soft(k) { k = clamp(k, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function li() { var l = String(W.GTM && W.GTM.ready ? W.GTM.state().lang : new URLSearchParams(location.search).get('lang') || R.lang || 'ko').toLowerCase(); return /^en/.test(l) ? 1 : /^ja/.test(l) ? 2 : /^zh-(tw|hk|hant)/.test(l) ? 3 : /^zh/.test(l) ? 4 : 0; }
  function t(k) { return T[k][li()]; }
  function el(tag, id, cls) { var e = D.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; return e; }

  /* ── 주소 ── my-timeline.js 의 parse 와 같은 규칙 */
  function parse() {
    var m = /^#mytl=([^&]*)(.*)$/.exec(location.hash); if (!m) return null;
    var raw = m[1], seen = {}; try { raw = decodeURIComponent(raw); } catch (e) {}
    return {
      t: Array.from(String(new URLSearchParams(m[2].slice(1)).get('t') || '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')).slice(0, 40).join('').trim(),
      ids: raw.split('.').filter(function (i) { return /^[a-z]{1,2}\d{1,3}[a-z]?$/.test(i) && !has(seen, i) && (seen[i] = 1); }).slice(0, 999)
    };
  }

  /* ── 자료 ── */
  var data = null, texts = {}, wait = {};
  function get(f) { return wait[f] = wait[f] || fetch(BASE + f + VER).then(function (r) { if (!r.ok) throw Error(r.status); return r.json(); }).catch(function (e) { delete wait[f]; throw e; }); }
  function text(l) { return texts[l] ? Promise.resolve() : get('text-' + LANGS[l] + '.json').then(function (d) { texts[l] = d; }); }
  function need() { var l = li(); return Promise.all([data || get('events.json').then(function (d) { data = d; }), text(l)]); }

  /* ── 상태 ── */
  var on = false, list = [], total = 0, asked = 0, name = '', tau = 0, playing = false, hop = null, speed = 1, drift = 0, pose = [0, 0, 2], filmT = 0, veil = 1, ice = 0;
  var G = null, E = null, raw = null, mine = false, dirty = true, raf = 0, last = 0, still = false, shown = -1, lab = -1, ui = null, fl = [], keep = {}, pins = [], drawn = '';

  function build(q) {
    var ids = q.ids.filter(function (i) { return has(data.ev, i) && data.ev[i].length >= 6; });
    ids.sort(function (a, b) { return data.ev[a][0] - data.ev[b][0] || (a < b ? -1 : 1); });
    asked = q.ids.length; name = q.t; ice = G.tOf(-6000);
    var V = E.cam.position, prev = null, at = 0;
    list = ids.map(function (i) {
      var e = data.ev[i], y = e[0], la = e[5], lo = e[4], r = Math.PI / 180, o = { id: i, la: la, lo: lo, near: e[6] === 1, T: clamp(G.tOf(y < 0 ? y + 1 : y), 0, G.duration()) }, gap = 0;
      if (prev) {
        while (o.lo - prev.lo > 180) o.lo -= 360; while (o.lo - prev.lo < -180) o.lo += 360;   /* 날짜변경선은 가까운 쪽으로 넘는다 */
        gap = Math.acos(clamp(Math.sin(la * r) * Math.sin(prev.la * r) + Math.cos(la * r) * Math.cos(prev.la * r) * Math.cos((o.lo - prev.lo) * r), -1, 1)) / r;
        o.T = Math.max(o.T, prev.T);
      }
      o.v = V.clone().set(Math.cos(la * r) * Math.cos(lo * r), Math.sin(la * r), -Math.cos(la * r) * Math.sin(lo * r)).multiplyScalar(1.006);
      o.gap = gap; o.fly = still ? 0.01 : prev ? 1.5 + 2.7 * Math.pow(gap / 180, 0.55) : 2.8; o.rise = Math.min(1.05, gap / 70);
      return (prev = o);
    });
    time();
    list.forEach(function (o) { at = Math.max(at, o.e); }); total = at;
  }
  /* 머무는 시간은 그 언어의 글 길이에 맞춘다 */
  function time() {
    var tx = texts[li()], s = 0, per = li() === 1 ? 0.035 : 0.065;
    list.forEach(function (o) { var r = tx[o.id]; o.s = s; o.a = s + o.fly; o.e = s = o.a + clamp(2.6 + (r[0] + r[2]).length * per, 4, 10); });
    total = s;
  }
  function idx(x) { for (var i = 0; i < list.length - 1 && x >= list[i].e; i++); return i; }
  function high() { return innerWidth < innerHeight ? 1.62 : 1.95; }   /* 세로 화면은 엔진이 카메라를 더 물리므로 그만큼 다가간다 */
  /* 해가 바뀌는 비행: 수백 년의 영토가 몇 초에 스치면 화면이 깜빡인다. 떠나면서 영토와 나라 이름을 지우고(veil 0), 지워진 사이에 해를 옮긴 뒤, 도착하면서 그해의 것을 띄운다.
     빙하기를 지나는 비행(기원전 6000년보다 앞)은 얼음과 바다 높이가 여러 번 오르내리므로 가운데에서 한 번에 바꾼다 */
  function years(a, b, k) { return Math.abs(b - a) < 0.8 ? [a + (b - a) * k, 1] : [Math.min(a, b) < ice ? (k < 0.5 ? a : b) : a + (b - a) * soft((k - 0.3) / 0.4), k < 0.5 ? 1 - soft((k - 0.02) / 0.26) : soft((k - 0.72) / 0.26)]; }
  /* tau → 카메라 · 해 · 보이는 사건(card) · 도착한 사건(reach) */
  function at(x) {
    var i = idx(x), o = list[i], p = list[i - 1], k = soft((x - o.s) / (o.a - o.s)), h = high();
    if (!p) return { la: o.la * (0.55 + 0.45 * k), lo: o.lo - 38 * (1 - k), D: h + 1.5 * (1 - k), T: o.T, veil: 1, s0: o.T, sk: 1, card: 0, reach: x >= o.a - 0.3 ? 0 : -1 };
    var y = years(p.T, o.T, k);
    return { la: p.la + (o.la - p.la) * k, lo: p.lo + (o.lo - p.lo) * k, D: h + o.rise * 16 * k * k * (1 - k) * (1 - k), T: y[0], veil: y[1], s0: p.T, sk: soft((k - 0.45) / 0.5), card: k >= 0.5 ? i : i - 1, reach: x >= o.a - 0.3 ? i : i - 1 };
  }
  function now() {
    if (!hop) return at(tau);
    var o = list[hop.j], f = hop.from, k = soft(hop.t / hop.d), c = k * (1 - k), y = years(f.T, o.T, k);
    return { la: f.la + (o.la - f.la) * k, lo: f.lo + (o.lo - f.lo) * k, D: f.D + (high() - f.D) * k + hop.rise * 16 * c * c, T: y[0], veil: k < 0.5 ? Math.min(f.veil, y[1]) : y[1], s0: f.T, sk: soft((k - 0.45) / 0.5), card: hop.j, reach: k > 0.94 ? hop.j : Math.min(hop.j - 1, hop.reach) };
  }
  /* ◀ ▶: 지금 자리에서 그 사건으로 날아간다. 재생 중이면 도착한 뒤 이어서 재생한다 */
  function go(d) {
    var n = now(), i = hop ? hop.j : n.card, j = clamp(i + d, 0, list.length - 1), r = Math.PI / 180, o = list[j];
    if (d < 0 && !hop && tau - list[i].a > 2.2) j = i, o = list[j];
    var g = Math.acos(clamp(Math.sin(o.la * r) * Math.sin(n.la * r) + Math.cos(o.la * r) * Math.cos(n.la * r) * Math.cos((o.lo - n.lo) * r), -1, 1)) / r;
    fl.forEach(function (f) { f.stop(); });
    hop = { j: j, t: 0, d: still ? 0.01 : 0.9 + 1.9 * Math.pow(g / 180, 0.55), from: n, rise: Math.min(0.8, g / 90), reach: n.reach };
    dirty = true;
  }
  function play() { if (tau >= total - 0.01 && !hop) tau = 0; playing = true; last = 0; paint(); }
  function pause() { playing = false; paint(); }

  /* ── 매 장 ── */
  function busy() { return fl.some(function (f) { var s = f.state(); return s.running || s.dragging; }); }
  function frame(ms) {
    if (!on) return; raf = requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (ms - last) / 1000) : 1 / 60, go0 = false, S = G.view; if (last) tune(ms - last); last = ms;
    steer(dt); if (hop) { hop.t += dt * Math.sqrt(speed); go0 = true; if (hop.t >= hop.d) { tau = list[hop.j].a; hop = null; } }
    else if (playing && !busy()) { tau = Math.min(total, tau + dt * speed); go0 = true; if (tau >= total) { playing = false; paint(); } }
    if (go0) {
      if (!still) drift += dt;
      /* 손으로 돌려 둔 지구본은 손을 떼고 4.5초 뒤, 다음 사건으로 날아가는 중이면 1.2초 뒤에 제자리로 돌아온다 */
      if (S && !pinned() && !S.hold && Math.abs(S.lo) + Math.abs(S.la) + Math.abs(S.z - 1) > 0.001 && ms - S.last > (hop || tau < list[idx(tau)].a ? 1200 : 4500)) { var e = Math.exp(-dt * 1.8); S.lo *= e; S.la *= e; S.z = 1 + (S.z - 1) * e; }
    }
    if (go0 || dirty) draw(dt);
  }
  /* 핀이 머리글과 연도 사이의 가운데에 오도록 카메라를 위아래로 조금 기울인다. 몇 도에 몇 px 움직이는지는 화면 크기가 바뀔 때 한 번만 재고,
     설명 창이 늦게 뜨거나 접혀 연도 자리가 바뀌면 그만큼만 부드럽게 따라간다 */
  var lift = 0, size = '', zero = 0, gain = 0;
  function spot() { return innerWidth < innerHeight ? (64 + ui.yr.getBoundingClientRect().bottom - 76) / 2 + 14 : innerHeight * 0.45; }
  function level(dt) {
    var k = innerWidth + 'x' + innerHeight;
    if (k !== size) {
      var v = list[0].v.clone().set(Math.cos(0.5), Math.sin(0.5), 0).multiplyScalar(1.006), z = W.USHELL.z, S = G.view, was = [S.lo, S.la, S.z];
      var y = function (d) { pose = [0.5 * 180 / Math.PI + d, 0, high()]; raw.render.call(E, list[0].T); return E.pr(v)[1]; };
      W.USHELL.z = 1; S.lo = S.la = 0; S.z = 1; zero = y(0); gain = (y(5) - zero) / 5 || 1; size = k; dt = 0;
      W.USHELL.z = z; S.lo = was[0]; S.la = was[1]; S.z = was[2];
    }
    var to = clamp((spot() - zero) / gain, -14, 14), d = to - lift;
    if (!dt || Math.abs(d) < 0.05) lift = to; else { lift += d * (1 - Math.exp(-dt * 2.5)); dirty = true; }
  }
  function draw(dt) {
    dirty = false; level(dt); var n = now();
    pose = [n.la + lift + 0.5 * Math.sin(drift * 0.27), n.lo + 1.3 * Math.sin(drift * 0.19), n.D + 0.02 * Math.sin(drift * 0.31)]; filmT = n.T; veil = n.veil; W.USHELL.settle = [n.s0 + 1e-6, n.sk];   /* 본편의 영토는 바뀐 뒤 1.3초(필름 시각)에 걸쳐 옮겨 간다. 재생은 해가 멈춰 있어 중간에서 굳으므로(기원전 1000년에 앞 왕조의 땅이 갈색 얼룩으로 남던 것) 도착할 때까지 전환을 마친다 */ ui.names.style.opacity = veil;
    mine = true; try { raw.seek(filmT); } finally { mine = false; }
    words(n.card); marks(n.reach, n.card === n.reach);
    var k = total ? tau / total : 0; if (hop) k = list[hop.j].a / total;
    ui.bar.style.setProperty('--k', (k * 100).toFixed(2) + '%');
  }
  /* 느리면 그리는 크기를 줄인다. 본편 엔진의 것과 같은 기준(본편 재생 중에만 돌아서 여기 따로 둔다) */
  var sum = 0, num = 0, scale = 1;
  function tune(ms) {
    if (!playing || navigator.webdriver || ms > 400) return; sum += ms; if (++num < 45) return; var a = sum / num; sum = num = 0;
    var s = a > 23 ? Math.max(0.62, scale * 0.88) : a < 14 ? Math.min(1, scale * 1.06) : scale; if (s !== scale) E.setScale(scale = s);
  }

  /* ── 카메라 고정 조이스틱 ── */
  var J = { id: null, x: 0, y: 0, keys: {} }, joy = null, was = null;
  function stick() {
    joy = el('div', '', 'usn-joy'); joy.innerHTML = '<button type="button" class="usn-home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v4.5h4.5M5.4 9.5A7.5 7.5 0 1 1 4.6 13"/></svg><span></span></button><div class="usn-pinz"><button type="button">+</button><button type="button">−</button></div><div class="usn-stick" role="group" tabindex="0"><i class="u"></i><i class="r"></i><i class="d"></i><i class="l"></i><b></b></div>';
    $('#hud').appendChild(joy); var st = joy.querySelector('.usn-stick');
    function to(e) { var q = st.getBoundingClientRect(), x = e.clientX - (q.left + q.right) / 2, y = e.clientY - (q.top + q.bottom) / 2, m = Math.hypot(x, y) || 1, k = Math.min(1, m / (q.width * 0.34)); J.x = x / m * k; J.y = y / m * k; }
    st.addEventListener('pointerdown', function (e) { if (J.id !== null || e.button > 0) return; e.preventDefault(); J.id = e.pointerId; try { st.setPointerCapture(J.id); } catch (x) {} to(e); joy.classList.add('on'); });
    st.addEventListener('pointermove', function (e) { if (e.pointerId === J.id) to(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { st.addEventListener(n, function (e) { if (e.pointerId === J.id) J.id = null; }); });
    st.addEventListener('keydown', function (e) { if (/^Arrow/.test(e.key)) { e.preventDefault(); J.keys[e.key] = 1; } }); st.addEventListener('keyup', function (e) { delete J.keys[e.key]; }); st.addEventListener('blur', function () { J.keys = {}; });
    st.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    [].forEach.call(joy.querySelectorAll('.usn-pinz button'), function (b, i) { b.addEventListener('click', function () { var z = D.querySelectorAll('.usn-zoom button'); if (z.length) z[i ? 0 : z.length - 1].click(); dirty = true; }); });
    joy.querySelector('.usn-home').addEventListener('click', function () { var z = D.querySelectorAll('.usn-zoom button'), S = G.view; if (z.length) z[1].click(); S.lo = S.la = 0; S.z = 1; W.USHELL.auto = true; raw.pose.call(W.USHELL, 'e', pose); W.USHELL.auto = false; dirty = true; });   /* 고정은 그대로 두고 붙잡은 구도만 지금 사건으로 바꾼다 */
  }
  function pinned() { return W.USHELL.auto === false; }
  function steer(dt) {
    var p = pinned(); if (p !== was) { was = p; R.classList.toggle('usn-pin', p); if (!p) { J.id = null; J.keys = {}; } } if (!p) return;
    /* 서 있는 자리: 설명 창과 단추 줄 위의 오른쪽 */
    var c = $('#uwb .uwb-chip'), q = c && !c.hidden && c.getClientRects().length ? c.getBoundingClientRect() : null, top = $('#ctl').getBoundingClientRect().top; if (q && q.right > innerWidth - 130 && q.top > innerHeight * 0.4) top = Math.min(top, q.top);
    joy.style.setProperty('--usn-jr', '14px'); joy.style.setProperty('--usn-jb', Math.round(innerHeight - top + 12) + 'px'); joy.classList.toggle('low', innerHeight <= 520);
    var x = J.x, y = J.y, k = J.keys, b = joy.querySelector('.usn-stick b'); if (J.id === null) { x = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0); y = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); joy.classList.toggle('on', !!(x || y)); }
    b.style.transform = x || y ? 'translate(' + (x * 13).toFixed(1) + 'px,' + (y * 13).toFixed(1) + 'px)' : '';
    var m = Math.hypot(x, y), S = G.view; if (m > 0.14 && !R.classList.contains('usn-lock')) { var v = 42 * S.z * (W.USHELL.z || 1) * Math.pow(Math.min(1, (m - 0.14) / 0.86), 1.5) * dt / m; S.lo += x * v; S.la = clamp(S.la - y * v, -120, 120); S.last = performance.now(); dirty = true; }
  }

  /* ── 글 ── */
  function row(i) { return texts[li()][list[i].id]; }
  /* 큰 연도 자리에는 첫 날짜만 적는다. 연도 글이 문장처럼 긴 사건이 있다(전문은 설명 창과 핀 이름표에 있다) */
  function brief(s) { var m = s.length > (li() === 1 ? 26 : 17) && /^(?:(?:기원전|紀元前|西元前|公元前)\s*)?\d{1,4}\s*[년年](?:\s*\d{1,2}\s*[월月])?(?:\s*\d{1,2}\s*[일日])?|^(?:c\. )?(?:[A-Z][a-z]{2,8}\.?(?: \d{1,2},)? )?\d{3,4}(?: BC)?/.exec(s); return m ? m[0].trim() : s; }
  function when(s) { return s.replace(/\s*[(（][^()（）]*[)）]/g, '').trim() || s; }
  /* 연도 글에서 해만 크게. 글꼴은 한 가지, 띄어쓰기는 원문 그대로다.
     세기로 적은 때(기원전 10세기~기원전 4세기경)는 한 숫자만 키우지 않고 줄 전체를 같은 크기로 적는다 */
  function age(s) { return /세기|世紀|世纪|centur/i.test(s); }
  function big(s) {
    var first = true, box = D.createDocumentFragment(), all = age(s);
    s.split(/(\d[\d,]*)/).forEach(function (x) { var n = !all && /^\d/.test(x) && (first || x.length > 2); if (!x) return; if (n) { first = false; var e = el('b'); e.textContent = x; box.appendChild(e); } else box.appendChild(D.createTextNode(x)); });
    return box;
  }
  function words(i) {
    var l = li(), key = l + '|' + i; if (key === drawn || !texts[l]) { film(i); return; } drawn = key; shown = i;
    var r = row(i), e = data.ev[list[i].id], y = when(r[1]);
    ui.era.textContent = data.eras[e[2]][l]; ui.era.style.setProperty('--g', data.genres[e[1]]);
    ui.y.textContent = ''; var z = brief(y); ui.y.appendChild(big(z)); ui.yr.setAttribute('data-n', age(z) ? 'c' : z.length > (l === 1 ? 20 : 13) ? 'l' : 's');
    ui.n.textContent = (i + 1) + ' / ' + list.length;
    ui.bar.setAttribute('aria-valuenow', i + 1); ui.bar.setAttribute('aria-valuetext', (i + 1) + ' / ' + list.length + ' ' + y + ' ' + r[0]);
    ends(i); film(i);
  }
  function ends(i) { $('#prev').classList.toggle('is-end', i === 0); $('#next').classList.toggle('is-end', i === list.length - 1); }
  /* 자막 띠(usannote-hud.js)와 서명(usn-shell.js)은 본편의 #ch · #cap 을 읽는다 */
  function film(i) { if (!texts[li()]) return; var r = row(i), a = $('#ch'), b = $('#cap'), c = r[2] || r[0]; if (a.textContent !== r[0]) a.textContent = r[0]; if (b.textContent !== c) b.textContent = c; }

  /* ── 핀 ── 도착한 사건만 세운다. 지난 핀은 가까운 것 40개까지 작은 점으로 남긴다 */
  function marks(reach, named) {
    var w = E.cur.w, h = E.cur.h, from = Math.max(0, reach - 40), k = 0, i, p, o, v;
    for (i = from; i <= reach; i++, k++) {
      p = pins[k] || (pins[k] = ui.pins.appendChild(el('i', '', 'gt-pin'))); o = list[i]; v = E.pr(o.v);
      var a = clamp((v[2] - 0.1) / 0.2, 0, 1), here = i === reach;
      if (p._i !== i) { p._i = i; p.style.setProperty('--g', data.genres[data.ev[o.id][1]]); }
      if (p._h !== here) { p._h = here; p.classList.toggle('is-now', here); }
      p.style.transform = 'translate(' + v[0].toFixed(1) + 'px,' + v[1].toFixed(1) + 'px)'; p.style.opacity = (here ? a : a * 0.72).toFixed(2); p.style.visibility = a > 0.02 ? 'visible' : 'hidden';
      if (here) label(i, v, named ? a : 0, w, h);
    }
    for (; k < pins.length; k++) pins[k].style.visibility = 'hidden';
    if (reach < 0) { ui.lab.style.visibility = 'hidden'; E.xl = null; }
  }
  /* 이름표가 비켜야 하는 것들의 자리. 0.3초에 한 번만 잰다 */
  var wall = [], wallT = 0;
  function walls() {
    var c = $('#uwb .uwb-chip'); if (c && !c._gt && W.ResizeObserver) { c._gt = new ResizeObserver(function () { wallT = 0; dirty = true; }); c._gt.observe(c); }   /* 설명 창이 늦게 커지면 이름표를 다시 앉힌다 */
    var n = performance.now(); if (n - wallT < 300) return wall; wallT = n;
    return wall = ['#brand', '#gtYr', '#ctl', '#bar', '#uwb .uwb-chip', '#uwb .uwb-pocket', '#view', '.usn-find-b', '.usn-gear-b', '.usn-wm'].map($).filter(function (e) { return e && e.getClientRects().length; }).map(function (e) { var r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }).filter(function (r) { return r[2] - r[0] > 1; });
  }
  function label(i, v, a, w, h) {
    var L = ui.lab, key = li() + '|' + i;
    if (lab !== key && texts[li()]) { lab = key; var r = row(i); L.firstChild.textContent = when(r[1]); L.lastChild.textContent = r[0]; L._w = L.offsetWidth; L._h = L.offsetHeight; L.classList.remove('is-in'); void L.offsetWidth; L.classList.add('is-in'); }
    /* 이름표 자리: 핀 위 → 아래 → 오른쪽 → 왼쪽. 머리글 · 연도 · 설명 창 · 조작 줄과 겹치지 않는 첫 자리에 앉고, 모두 막히면 잠시 감춘다(연도와 제목은 설명 창에도 있다) */
    var X = function (q) { return clamp(q, 8, Math.max(8, w - L._w - 8)); }, top = h <= 480 ? 50 : 64, q = [[X(v[0] - L._w / 2), v[1] - L._h - 18], [X(v[0] - L._w / 2), v[1] + 18], [v[0] + 20, v[1] - L._h / 2], [v[0] - L._w - 20, v[1] - L._h / 2]].filter(function (c) {
      return c[0] >= 7 && c[0] + L._w <= w - 7 && c[1] >= top && c[1] + L._h <= h - 8 && !walls().some(function (r) { return c[0] < r[2] + 4 && c[0] + L._w > r[0] - 4 && c[1] < r[3] + 4 && c[1] + L._h > r[1] - 4; });
    })[0], x = q ? q[0] : -999, y = q ? q[1] : -999; if (!q) a = 0;
    L.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; L.style.opacity = a.toFixed(2); if (v[0] < 0 || v[0] > w || v[1] < 0 || v[1] > h) a = 0; L.style.visibility = a > 0.02 ? 'visible' : 'hidden';
    /* 경로선이 이 이름표도 비켜 가게 자리를 엔진에 알린다(규격 S41). 자리가 바뀌면 한 장 더 그린다 */
    var z = E.xl, n = a > 0.02 ? [x, y, x + L._w, y + L._h] : null; if (G.layers.route && (!z !== !n || n && n.some(function (k, j) { return Math.abs(k - z[j]) > 0.5; }))) dirty = true; E.xl = n;
    /* 나라 이름이 핀 이름과 겹치면 나라 이름을 잠시 감춘다. 엔진이 다음 장에 자리를 새로 잡는다 */
    if (a > 0.02) [].forEach.call(D.querySelectorAll('#labels button'), function (b) {
      if (b.style.visibility !== 'visible') return; var q = b.getBoundingClientRect();
      if (q.left < x + L._w + 4 && q.right > x - 4 && q.top < Math.max(y + L._h, v[1] + 10) + 2 && q.bottom > Math.min(y, v[1] - 10) - 2) { b.style.visibility = 'hidden'; b.style.opacity = 0; }
    });
  }

  /* ── 단추 ── */
  function make() {
    if (ui) return;
    css();
    ui = { pins: el('div', 'gtPins'), lab: el('div', 'gtLab'), yr: el('div', 'gtYr'), era: el('p', 'gtEra'), y: el('p', 'gtY'), bar: el('div', 'gtBar'), n: el('span', 'gtN'), s: el('button', 'gtS', 'ib'), info: el('p', 'gtInfo'), play: $('#play'), prev: $('#prev'), next: $('#next'), names: $('#labels') };
    ui.lab.appendChild(el('small')); ui.lab.appendChild(el('b')); ui.pins.appendChild(ui.lab); ui.pins.setAttribute('aria-hidden', 'true');
    $('#hud').insertBefore(ui.pins, $('#labels').nextSibling);
    ui.yr.appendChild(ui.era); ui.yr.appendChild(ui.y); $('#year').appendChild(ui.yr);
    ui.bar.tabIndex = 0; ui.bar.setAttribute('role', 'slider'); ui.bar.setAttribute('aria-valuemin', 1); ui.bar.innerHTML = '<u></u><u class="gt-go"></u><em></em><s></s>'; $('#bar').appendChild(ui.bar);
    ui.s.type = 'button'; ui.s.addEventListener('click', function () { speed = SPEED[(SPEED.indexOf(speed) + 1) % SPEED.length]; say(); });
    ui.info.id = 'gtInfo'; $('#brand').appendChild(ui.info);
    /* 본편은 #menu 안의 <span> 을 모두 제 글로 바꾸므로 <b> 를 쓴다 */
    var l = el('label'), q = el('input'); q.type = 'checkbox'; q.checked = true; q.id = 'gtSw'; l.appendChild(q); l.appendChild(ui.sw = el('b')); ui.sw.style.fontWeight = 400; $('#menu').appendChild(l); ui.q = q;
    q.addEventListener('change', function () { if (q.checked) enter(); else leave(); });
    stick();
    if (W.UsannoteTimelapse) {
      var o = { get: function () { return tau; }, set: function (x) { hop = null; tau = clamp(x, 0, total); dirty = true; }, min: 0, max: function () { return total; }, ready: function () { return on; }, wheelTo: '#gl' };
      fl = [['year', { el: '#gtYr', up: 8 }], ['track', { el: '#gtBar', css: 'left:0;top:-4px;width:100%;height:calc(100% + 12px)' }]].map(function (x) { var c = {}; for (var k in o) c[k] = o[k]; c[x[0]] = x[1]; return W.UsannoteTimelapse.attach(c); }).filter(Boolean);
    }
  }
  /* 언어가 바뀌어도 같은 사건에 머문다 */
  function say() {
    if (!ui || !on) return; var x = name || t('mine');
    $('#t1').textContent = x; D.title = x + ' | usannote.com'; ui.info.textContent = count(list.length, asked);
    [['prev', ui.prev], ['next', ui.next]].forEach(function (k) { k[1].setAttribute('aria-label', t(k[0])); k[1].setAttribute('data-t', t(k[0])); });
    ui.s.textContent = speed.toFixed(1) + '×'; ui.s.setAttribute('aria-label', t('speed') + ' ' + ui.s.textContent); ui.s.title = t('speed');
    ui.bar.setAttribute('aria-label', t('bar')); ui.bar.setAttribute('aria-valuemax', list.length); ui.sw.textContent = t('sw');
    joy.querySelector('.usn-stick').setAttribute('aria-label', t('joy')); joy.querySelector('.usn-home span').textContent = t('home'); joy.querySelector('.usn-home').setAttribute('aria-label', t('home'));
    [].forEach.call(joy.querySelectorAll('.usn-pinz button'), function (b, i) { b.setAttribute('aria-label', t(i ? 'zout' : 'zin')); });
    paint(); dirty = true;
  }
  function paint() { if (ui && on) { ui.play.setAttribute('data-on', playing ? 1 : 0); ui.play.setAttribute('aria-label', t(playing ? 'pause' : 'play')); } }
  function ticks() { ui.bar.querySelector('em').innerHTML = list.length > 60 ? '' : list.map(function (o) { return '<i style="left:' + (o.a / total * 100).toFixed(2) + '%"></i>'; }).join(''); }
  function keys(e) {
    if (!on || e.ctrlKey || e.metaKey || e.altKey || !e.target.closest) return; var c = e.code, f = e.target;
    if (f.closest('input,textarea,select,usn-select,dialog,[role="dialog"],[role="radiogroup"],[role="menu"],[role="tablist"],#uwb,.usn-stick') || R.classList.contains('usn-lock')) return;
    if (c === 'Space') { if (f.closest('button,a')) return; if (!e.repeat) playing ? pause() : play(); } else if (c === 'ArrowRight' || c === 'ArrowLeft') go(c === 'ArrowRight' ? 1 : -1); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  W.addEventListener('keydown', keys, true);

  var lent = [];
  function lend(u, f) { var own = u.value; Object.defineProperty(u, 'value', { configurable: true, enumerable: true, get: function () { return f(own); }, set: function (v) { own = v; } }); lent.push(function () { Object.defineProperty(u, 'value', { configurable: true, enumerable: true, writable: true, value: own }); }); }

  /* ── 들어가기 · 나가기 ── 본편의 것을 빌려 쓰고, 나갈 때 모두 돌려놓는다 */
  function enter() {
    if (on || !list.length) return; on = true; make(); R.classList.add('gt-on'); ui.q.checked = true;
    raw = { state: G.state, play: G.play, pause: G.pause, seek: G.seek, render: E.render, pose: W.USHELL.pose }; raw.pause();
    G.state = function () { var s = raw.state(); s.playing = playing; return s; }; G.play = play; G.pause = pause;
    E.render = function (q) { if (mine) raw.render.call(E, q); else dirty = true; };   /* 엔진이 스스로 그리려 하면 다음 장에 한 번만 그린다 */
    W.USHELL.pose = function (k, v) { return raw.pose.call(W.USHELL, k, on ? pose : v); };
    /* 영토의 진하기에는 veil 을 곱하고, 장면마다 다른 노출 보정은 1 로 둔다(여러 장면의 해를 빠르게 지나면 밝기가 출렁인다) */
    lend(E.U.uTerr, function (v) { return v * veil; }); lend(E.post.u.uGrade, function () { return 1; });
    was = null; var fixed = W.USHELL.auto === false; W.USHELL.auto = true;   /* 본편에서 카메라를 고정해 두었어도 투어는 날아가며 시작한다. 나갈 때 되돌린다 */
    keep = { fixed: fixed, ev: G.layers.ev, route: G.layers.route, cloud: G.layers.cloud, click: [ui.play.onclick, ui.prev.onclick, ui.next.onclick] };
    ['ev', 'route', 'cloud'].forEach(function (k) { G.layers[k] = 0; var q = $('#menu input[name="' + k + '"]'); if (q) q.checked = false; });   /* 담은 사건만 보이게 본편의 사건 핀과 항로는 끈다. 구름은 수천 년을 몇 초에 건너면 화면이 깜빡이듯 돌아 함께 끈다. ⚙ 에서 다시 켤 수 있다 */
    $('#pop').hidden = true; ui.play.onclick = function () { playing ? pause() : play(); }; ui.prev.onclick = function () { go(-1); }; ui.next.onclick = function () { go(1); };
    var c = $('#ctl'); [ui.play, ui.prev, ui.n, ui.next, ui.s].forEach(function (b) { c.appendChild(b); });
    scale = 1; size = ''; last = 0; drawn = ''; lab = -1; shown = -1; ticks(); say(); raf = requestAnimationFrame(frame); W.dispatchEvent(new Event('resize'));
  }
  function leave() {
    if (!on) return; on = false; playing = false; cancelAnimationFrame(raf); fl.forEach(function (f) { f.stop(); });
    W.USHELL.settle = null; E.xl = null; G.state = raw.state; G.play = raw.play; G.pause = raw.pause; E.render = raw.render; W.USHELL.pose = raw.pose; E.setScale(1);
    lent.forEach(function (f) { f(); }); lent = []; if (keep.fixed) W.USHELL.auto = false; R.classList.remove('usn-pin'); veil = 1; ui.names.style.opacity = '';
    ['ev', 'route', 'cloud'].forEach(function (k) { G.layers[k] = keep[k]; var q = $('#menu input[name="' + k + '"]'); if (q) q.checked = !!keep[k]; });
    ui.play.onclick = keep.click[0]; ui.prev.onclick = keep.click[1]; ui.next.onclick = keep.click[2];
    var c = $('#ctl'); [ui.prev, ui.play, ui.next].forEach(function (b) { b.classList.remove('is-end'); b.removeAttribute('data-t'); c.appendChild(b); }); ui.n.remove(); ui.s.remove();
    R.classList.remove('gt-on'); ui.info.textContent = ''; ui.q.checked = false; G.pause(); G.setLang(G.state().lang); G.seek(filmT); W.dispatchEvent(new Event('resize'));
  }
  function note(s) { var p = el('p', 'gtMsg'); p.setAttribute('role', 'status'); css(); p.textContent = s; D.body.appendChild(p); setTimeout(function () { p.remove(); }, 7000); }
  function engine() { return new Promise(function (ok, no) { (function look() { if (W.GTM && W.GTM.ready && W.GTM._w) ok(); else if (D.body.classList.contains('failed')) no(); else setTimeout(look, 40); })(); }); }
  var seq = 0;
  function start() {
    var q = parse(), id = ++seq; if (on) leave(); if (!q) return;
    R.classList.add('gt-wait');
    var A = engine().then(function () { G = W.GTM; E = G._w; if (id === seq) G.pause(); });
    Promise.all([A, A.then(need, need)]).then(function () {
      if (id !== seq) return; still = matchMedia('(prefers-reduced-motion:reduce)').matches; build(q);
      R.classList.remove('gt-wait'); if (!list.length) { note(t('bad')); G.play(); return; }
      tau = still ? list[0].a : 0; hop = null; drift = 0; enter(); if (still) draw(); else play();
    }).catch(function () { R.classList.remove('gt-wait'); if (id === seq && G) { note(t('fail')); if (!on) G.play(); } });
  }
  new MutationObserver(function () {
    if (!on) return; var c = hop ? hop.j : at(tau).card, r = (tau - list[c].s) / (list[c].e - list[c].s), l = li();
    text(l).then(function () { if (!on || l !== li()) return; time(); tau = clamp(list[c].s + r * (list[c].e - list[c].s), 0, total); ticks(); drawn = ''; lab = -1; say(); }, function () {});
  }).observe(R, { attributes: true, attributeFilter: ['lang'] });
  W.addEventListener('hashchange', start);
  /* 단어장에 담으면 다섯 언어가 함께 저장되므로 그때 나머지 언어의 글을 받는다 */
  D.addEventListener('pointerdown', function (e) { if (on && e.target.closest && e.target.closest('[data-u="book"]')) LANGS.forEach(function (_, l) { text(l).catch(function () {}); }); }, { capture: true, passive: true });

  W.USN_TOUR = {
    /* assets/usannote-wordbook.js 의 설명 창이 읽는다 */
    cur: function () { return on && shown >= 0 && texts[li()] ? { id: 'mytl-' + list[shown].id, y: when(row(shown)[1]) } : null; },
    item: function (id) {
      id = id.slice(5); if (!data || !has(data.ev, id)) return null;
      var e = data.ev[id], k = id.charAt(0) === 'k' ? 'h' : id.charAt(0), w = data.works.filter(function (x) { return x.k === k; })[0];
      return { id: 'mytl-' + id, l: LANGS.map(function (_, n) { var l = texts[n] ? n : li(), r = (texts[l] || {})[id] || ['', '', '']; return { t: r[0], y: when(r[1]), d: [[data.eras[e[2]][l]], [w.t[l]]].concat(e[6] === 1 ? [[T.near[l]]] : [], r[2] ? [r[2]] : []), s: r[2] || r[0] }; }) };
    },
    state: function () { return { on: on, playing: playing, tau: tau, total: total, n: list.length, of: asked, i: shown, hop: !!hop, speed: speed, ids: list.map(function (o) { return o.id; }) }; },
    seek: function (x) { hop = null; tau = clamp(+x || 0, 0, total); if (on) draw(); }, arrive: function (i) { return list[i].a; },
    play: play, pause: pause, go: go, leave: leave
  };

  var CSS = [
    'html.gt-wait :is(#cover,#hud){visibility:hidden!important}',
    'html:not(.gt-on) :is(#gtPins,#gtYr,#gtBar,#gtInfo,#gtN,#gtS,.usn-joy){display:none!important}',
    'html.gt-on :is(#world,#basis,#t2,#pop,#cover,#strip,#seek,#era,#yl,#bar>.utf-pad){display:none!important}html.gt-on #bar::after{content:none}',
    '#gtPins,#gtPins *,#gtYr,#gtYr *,#gtInfo,#gtN,#gtS,#gtMsg{font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Hiragino Sans","PingFang TC","PingFang SC","Noto Sans CJK KR",sans-serif;letter-spacing:0}',
    '#gtPins{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.gt-pin{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:var(--g);border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45);visibility:hidden}',
    '.gt-pin.is-now{left:-8px;top:-8px;width:16px;height:16px;border-width:2.5px;z-index:1}',
    '.gt-pin.is-now::after{content:"";position:absolute;inset:-9px;border-radius:50%;border:2px solid #fff;opacity:0;animation:gt-ring 2.2s ease-out infinite}@keyframes gt-ring{0%{transform:scale(.45);opacity:.9}100%{transform:scale(1.35);opacity:0}}',
    '#gtLab{position:absolute;left:0;top:0;z-index:2;width:max-content;max-width:min(250px,calc(100vw - 32px));padding:6px 11px 7px;border-radius:10px;background:rgba(8,16,30,.86);color:#F7F3EA;text-align:center;visibility:hidden}',
    '#gtLab small{display:block;font-size:12px;line-height:1.35;color:var(--usn-accent,#F4C95D);font-weight:600;font-variant-numeric:tabular-nums}#gtLab b{display:block;font-size:15px;line-height:1.35;font-weight:700;text-wrap:balance}#gtLab.is-in>*{animation:gt-in .35s ease-out}@keyframes gt-in{from{opacity:0}}',
    '#gtYr{position:relative}#gtEra{display:flex;align-items:center;gap:7px;font-size:14.5px;line-height:20px;font-weight:600;color:#E6EAF0}#gtEra::before{content:"";flex:none;width:9px;height:9px;border-radius:50%;background:var(--g)}',
    'html.gt-on #year{white-space:normal;max-width:min(560px,calc(100vw - 40px))}#gtY{color:#F3F1EA;font-size:22px;line-height:1.12;font-weight:600;letter-spacing:-.01em;word-break:keep-all;text-wrap:balance;text-shadow:0 1px 6px rgba(1,4,12,.7)}#gtY b{font-size:2.5em;line-height:1;font-weight:650;letter-spacing:-.025em;font-variant-numeric:lining-nums}#gtYr[data-n=l] #gtY b{font-size:1.9em}#gtYr[data-n=c] #gtY{margin-top:3px;font-size:30px;line-height:1.25}',
    '@media(max-width:759px) and (max-aspect-ratio:1/1){#gtY{font-size:18px}#gtYr[data-n=l] #gtY{font-size:16px}#gtYr[data-n=c] #gtY{font-size:22px}#gtEra{font-size:13.5px;line-height:18px}}',
    
    'html.gt-on #brand{max-width:calc(100vw - 152px)}html.gt-on #t1{font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif;font-weight:700;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}#gtInfo{margin-top:2px;font-size:12.5px;line-height:17px;color:#C3CCD8;text-shadow:0 1px 4px #000}',
    /* 낮은 가로 화면: 머리글과 설명 창 사이가 좁아 시대는 설명 창에만 적고 제목은 한 줄 */
    '@media(max-height:480px) and (min-aspect-ratio:1/1){#gtEra{display:none}#gtY{font-size:14px}#gtY b{font-size:2.1em}#gtYr[data-n=l] #gtY{font-size:12.5px;line-height:1.1}#gtYr[data-n=l] #gtY b{font-size:1.55em}#gtYr[data-n=c] #gtY{font-size:15px;line-height:1.2}html.gt-on #year{max-width:46vw}html.gt-on #t1{-webkit-line-clamp:1}#gtInfo{margin-top:0;font-size:12px;line-height:15px}}',
    'html.gt-on.usn-pin #view{display:none!important}',
    '@media(max-height:480px) and (min-aspect-ratio:1/1){#gtLab{max-width:min(360px,46vw)}}',
    /* 막대: 본편 막대(#bar)의 자리를 그대로 쓴다 */
    '#gtBar{position:absolute;inset:0;cursor:pointer;outline-offset:6px}#gtBar u{position:absolute;left:0;right:0;bottom:2px;height:3px;border-radius:2px;background:rgba(255,255,255,.22)}#gtBar .gt-go{right:auto;width:var(--k,0%);background:var(--usn-accent,#F4C95D)}#gtBar em i{position:absolute;bottom:2px;width:2px;height:10px;margin-left:-1px;border-radius:1px;background:rgba(255,255,255,.62)}#gtBar s{position:absolute;left:var(--k,0%);bottom:-3px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 3.5px var(--usn-accent,#F4C95D)}#gtBar>*{pointer-events:none}#gtBar>.utf-pad{pointer-events:auto}#gtBar>.utf-pad.off{pointer-events:none}',
    /* 단추 줄: [▶] [◀ 이전 | n / N | 다음 ▶] [1.0×] */
    'html.gt-on #ctl{gap:0}html.gt-on #play{margin-right:10px;flex:none}#gtN{height:48px;display:grid;place-items:center;min-width:72px;padding:0 4px;background:rgba(8,14,26,.62);color:#fff;font-size:14.5px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;border:solid rgba(255,255,255,.2);border-width:0 1px;background-clip:padding-box}',
    'html.gt-on :is(#prev,#next){display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:none;width:auto;min-width:48px;padding:0 13px;border-radius:24px 0 0 24px}html.gt-on #next{border-radius:0 24px 24px 0;flex-direction:row-reverse}html.gt-on :is(#prev,#next) svg{width:18px;height:18px;flex:none}html.gt-on :is(#prev,#next)::after{content:attr(data-t);font:600 13.5px/1.2 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif;white-space:nowrap}html.gt-on :is(#prev,#next).is-end{color:rgba(255,255,255,.5)}',
    'html.unh-idle :is(#gtS,#gtBar .utf-pad){pointer-events:none!important}#gtS{margin-left:10px;flex:none;font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums;color:#fff}',
    '@media(min-aspect-ratio:1/1){html.gt-on #bar{right:max(430px,calc(env(safe-area-inset-right) + 430px))}}',
    '@media(max-height:480px) and (min-aspect-ratio:1/1){html.gt-on #bar{right:calc(max(14px,env(safe-area-inset-right)) + 282px)}html.gt-on :is(#prev,#next){width:44px;min-width:44px;padding:0;height:44px}html.gt-on :is(#prev,#next)::after{content:none}#gtN{height:44px;min-width:66px;font-size:13.5px}html.gt-on #play{margin-right:8px}#gtS{margin-left:8px}}',
    '@media(max-width:379px){html.gt-on :is(#prev,#next){padding:0 9px}#gtN{min-width:62px}#gtS{margin-left:7px}html.gt-on #play{margin-right:7px}}',
    '#gtMsg{position:fixed;z-index:60;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 52px));transform:translateX(-50%);width:max-content;max-width:min(420px,calc(100vw - 32px));margin:0;padding:11px 16px;border-radius:12px;background:#0B182C;color:#F6EFDD;border:1px solid var(--usn-edge,rgba(244,201,93,.5));font-size:13.5px;line-height:1.5;font-weight:600;pointer-events:none}',
    '@media(prefers-reduced-motion:reduce){.gt-pin.is-now::after{animation:none;opacity:.7;transform:none}#gtLab.is-in>*{animation:none}}'
  ].join('\n');
  function css() { if ($('#gt-css')) return; var s = el('style', 'gt-css'); s.textContent = CSS; D.head.appendChild(s); }
  if (parse()) { css(); start(); }
})();
