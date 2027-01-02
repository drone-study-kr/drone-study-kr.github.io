/* 아홉 세계 대지도 · 수면 모드 v1.0
   단추와 글이 물러나고 카메라가 닫힌 길(atlas.json 의 tour)을 아주 천천히 돈다. 소리는 없다. 자리 19곳 × 38초 = 한 바퀴 약 12분
   15 · 30 · 60분 · 계속. 처음 1분에 밝기가 78%까지 내려가고, 끝나기 40초 전부터 완전히 어두워진 뒤 그리기를 멈춘다
   worldmap.html 의 수면 모드를 옮겨 온 것이며, 그 파일과 코드를 나누어 쓰지 않는다 */
const LAP = 38, TX = {
  sleep: ['수면 모드', 'Sleep mode', 'おやすみモード', '睡眠模式', '睡眠模式'],
  about: ['단추와 글이 사라지고 카메라가 아홉 세계를 천천히 돕니다. 소리는 나지 않습니다. 정한 시간이 되면 화면이 서서히 어두워지며 멈춥니다.', 'Buttons and text fade away while the camera drifts slowly across the nine worlds. There is no sound. When the time is up, the screen slowly darkens and stops.', 'ボタンと文字が消え、カメラが九つの世界をゆっくり巡ります。音は出ません。決めた時間になると、画面が少しずつ暗くなって止まります。', '按鈕與文字會隱去，鏡頭緩緩巡遊九個世界，沒有聲音。時間一到，畫面會慢慢變暗並停止。', '按钮与文字会隐去，镜头缓缓巡游九个世界，没有声音。时间一到，画面会慢慢变暗并停止。'],
  min: ['{n}분', '{n} min', '{n}分', '{n}分鐘', '{n}分钟'], on: ['계속', 'No limit', '続ける', '不限時', '不限时'], go: ['시작', 'Start', '始める', '開始', '开始'], end: ['끝내기', 'Exit', '終わる', '結束', '结束'],
  left: ['{n}분 남음', '{n} min left', '残り{n}分', '剩餘{n}分鐘', '剩余{n}分钟'], timer: ['시간 고르기', 'Choose a time', '時間を選ぶ', '選擇時間', '选择时间']
};
const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* c: 화면(atlas.js)이 건네는 것 — nx 지도 확장, by 이름, before/after 들고 날 때 할 일 */
export function nap(c) {
  const { nx, $, el, calm } = c, RT = document.documentElement, K = c.tour, t = (k, n) => TX[k][c.lang()].replace('{n}', n);
  let s = null, mins = 30, lock = null, hide = 0;
  const since = () => (performance.now() - s.t0) / 1000, rest = () => s.min ? s.min * 60 - since() : Infinity;
  /* 닫힌 길 위의 자리. 네 점을 잇는 곡선이라 자리를 지날 때 멈추거나 꺾이지 않는다 */
  function at(sec) { const n = K.length, u = sec / LAP, i = Math.floor(u), f = u - i, P = [-1, 0, 1, 2].map(j => K[((i + j) % n + n) % n]), o = [0, 1, 2, 3].map(j => { const [p, q, r, z] = P.map(k => j === 2 ? Math.log(k[j]) : k[j]), y = .5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - z) * f * f + (3 * q - p - 3 * r + z) * f * f * f); return j === 2 ? Math.exp(y) : y; }); return { lo: o[0], la: o[1], hw: o[2] * (innerWidth < innerHeight ? .74 : 1), w: o[3], name: f > .10 && f < .42 ? P[1][4] : '' }; }
  function left() { const l = rest(); $('zleft').textContent = l === Infinity ? '' : t('left', Math.max(0, Math.ceil(l / 60))); }
  function awake() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { if (s && !s.off) lock = l; else l.release(); }).catch(() => {}); }
  function free() { if (lock) { lock.release().catch(() => {}); lock = null; } }
  function peek() { if (!s || c.clean) return; if (s.off) return stop(); $('zz').classList.add('show'); left(); clearTimeout(hide); hide = setTimeout(() => $('zz').classList.remove('show'), 3500); }
  function start(m) {
    if ($('zd').open) $('zd').close();
    c.before(); s = { t0: performance.now(), min: m, name: '', off: false, lit: 1, at: null }; Object.assign(nx.pad, { l: 0, t: 0, r: 0, b: 0 });
    nx.drift(() => { const e = since(); s.at = calm.matches ? { lo: K[0][0], la: K[0][1], hw: K[0][2], w: 0, name: '' } : at(e); return { ...s.at, k: calm.matches ? 1 : ease(0, 9, e) }; });
    RT.classList.add('zz'); $('zz').hidden = false; $('zend').textContent = t('end'); c.url(); awake(); peek();
  }
  function stop() { if (!s) return; s = null; free(); clearTimeout(hide); RT.classList.remove('zz', 'zz-off'); $('zz').hidden = true; $('zz').classList.remove('show'); $('znm').classList.remove('on'); $('zdim').style.opacity = 0; c.after(); nx.drift(null); c.url(); if (!c.clean) $('sleep').focus({ preventScroll: true }); }
  /* 밝기. 눈 덮인 니플헤임 위에서는 눈이 부시지 않게 더 낮춘다 */
  function tick() {
    const e = since(), l = rest(), nm = s.at ? s.at.name : '', ice = calm.matches ? 0 : 1 - ease(7, 17, Math.hypot((nx.now.lo + 1) * .7, (nx.now.la - 19.5) * 1.3));
    if (nm !== s.name) { s.name = nm; if (nm) $('znm').textContent = c.name(nm); $('znm').classList.toggle('on', !!nm); }
    s.lit = l <= 0 ? 0 : (1 - .22 * ease(0, 60, e)) * (1 - .32 * ice) * (l === Infinity ? 1 : ease(0, 40, l)); $('zdim').style.opacity = (1 - s.lit).toFixed(4);
    if ($('zz').classList.contains('show')) left();
    if (l <= 0) { s.off = true; RT.classList.add('zz-off'); $('znm').classList.remove('on'); free(); }
  }
  function words() {
    $('sleep').innerHTML = c.moon; $('sleep').append(el('span', '', t('sleep'))); $('sleep').setAttribute('aria-label', t('sleep')); $('sleep').title = t('sleep');
    $('zt').textContent = t('sleep'); $('zp').textContent = t('about'); $('zgo').textContent = t('go'); $('zx').setAttribute('aria-label', c.close()); $('mins').setAttribute('aria-label', t('timer'));
    $('mins').replaceChildren(...[15, 30, 60, 0].map(n => { const b = el('button', '', n ? t('min', n) : t('on')); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', n === mins); b.onclick = () => { mins = n; $('mins').childNodes.forEach(x => x.setAttribute('aria-checked', x === b)); }; return b; }));
  }
  $('sleep').onclick = () => { c.halt(); $('zd').showModal(); }; $('zx').onclick = () => $('zd').close(); $('zd').addEventListener('click', e => { if (e.target === $('zd')) $('zd').close(); });
  $('zgo').onclick = () => start(mins); $('zend').onclick = stop; $('zz').addEventListener('pointerdown', e => { if (!e.target.closest('#zend')) peek(); });
  return {
    get on() { return !!s; }, get min() { return s ? s.min : mins; }, get state() { return s && { lit: s.lit, off: s.off, name: s.name, left: rest() }; }, lap: LAP * K.length, at, start, stop, tick, words,
    skip: gap => s.off || gap < (calm.matches ? 480 : 30),   // 1초에 30장까지. 끝나면 그리지 않는다
    key(e) { if (e.key === 'Escape') stop(); else if (!e.target.closest('#zend')) peek(); }, back() { if (s && !s.off) awake(); }, ahead(sec) { if (s) s.t0 -= sec * 1000; }
  };
}
