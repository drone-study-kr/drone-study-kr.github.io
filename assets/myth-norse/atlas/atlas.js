/* 아홉 세계 대지도 · 화면 v1.1 — 공용 지도 엔진 + 꽂는 확장(fx.js) + 글(atlas.json, ../norse.json). 사실 문장은 JSON 두 곳에만 있다 */
import { createMap } from '../../usan-world/webgl-map-core-1.1.js?v=1.1';
import { norse } from './fx.js?v=1.1';
import { nap } from './sleep.js?v=1.0';
const $ = i => document.getElementById(i), RT = document.documentElement, Q = new URLSearchParams(location.search), HERE = new URL('.', import.meta.url).href, VER = '?v=1.1', IC = '../myth-icons/myth-icons.svg?v=0.1#';
const LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], NAMES = ['한국어', 'English', '日本語', '繁體中文', '简体中文'], calm = matchMedia('(prefers-reduced-motion:reduce)');
const TX = {
  about: ['출처', 'Sources', '出典', '出處', '出处'], lang: ['언어', 'Language', '言語', '語言', '语言'], all: ['전체 지도', 'Whole map', '全体図', '完整地圖', '完整地图'], prev: ['이전 장면', 'Previous scene', '前の場面', '上一幕', '上一幕'], next: ['다음 장면', 'Next scene', '次の場面', '下一幕', '下一幕'], play: ['장면 재생', 'Play scenes', '場面を再生', '播放場景', '播放场景'], stop: ['멈춤', 'Pause', '一時停止', '暫停', '暂停'], zin: ['확대', 'Zoom in', '拡大', '放大', '放大'], zout: ['축소', 'Zoom out', '縮小', '縮小', '缩小'],
  scene: ['장면 {n}', 'Scene {n}', '場面{n}', '第{n}幕', '第{n}幕'], scenes: ['장면 고르기', 'Choose a scene', '場面を選ぶ', '選擇場景', '选择场景'], more: ['자세히', 'More', '詳しく', '詳細', '详细'], less: ['간단히', 'Less', '簡単に', '簡要', '简要'], map: ['지도', 'Map', '地図', '地圖', '地图'],
  intro: ['끌어서 옮기고 휠이나 두 손가락으로 확대해 보세요. 가까이 갈수록 전당과 샘, 대장간의 이름이 나타납니다.', 'Drag to move, and use the wheel or two fingers to zoom. Halls, wells and forges appear as you get closer.', 'ドラッグで移動し、ホイールか二本指で拡大できます。近づくと館や泉、鍛冶場の名が現れます。', '拖曳可移動，滾輪或雙指可縮放。靠近後會出現殿堂、泉水與鍛造場的名稱。', '拖动可移动，滚轮或双指可缩放。靠近后会出现殿堂、泉水和锻造场的名称。'],
  introS: ['아홉 세계, 여덟 장면', 'Nine worlds, eight scenes', '九つの世界、八つの場面', '九個世界，八個場景', '九个世界，八个场景'], disp: ['이설 있음', 'Disputed', '異説あり', '有異說', '有异说'], src: ['대조한 책', 'Books consulted', '照合した本', '核對用書', '核对用书'], rights: ['저작권', 'Copyright', '著作権', '著作權', '著作权'], moot: ['확실하지 않은 점', 'What is uncertain', '確かでない点', '尚無定論之處', '尚无定论之处'], tr: ['옮긴이', 'Translator', '訳者', '譯者', '译者'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  wait: ['아홉 세계를 펼치는 중입니다.', 'Unfolding the nine worlds.', '九つの世界を広げています。', '正在展開九個世界。', '正在展开九个世界。'], err: ['지도를 열지 못했습니다. 새로 고쳐 주세요. 계속 열리지 않으면 이 기기가 3D 그래픽(WebGL 2)을 지원하지 않는 것입니다.', 'The map could not be opened. Please refresh. If it still fails, this device does not support 3D graphics (WebGL 2).', '地図を開けませんでした。再読み込みしてください。それでも開かない場合、この端末は3Dグラフィックス（WebGL 2）に対応していません。', '無法開啟地圖，請重新整理。若仍無法開啟，表示此裝置不支援3D圖形（WebGL 2）。', '无法打开地图，请刷新页面。如果仍无法打开，说明此设备不支持3D图形（WebGL 2）。']
};
const I = (d, f) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '" ' + (f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"') + '/></svg>';
const SVG = { all: I('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'), prev: I('M15 5l-7 7 7 7'), next: I('M9 5l7 7-7 7'), zin: I('M12 5v14M5 12h14'), zout: I('M5 12h14'), play: I('M7 4.5v15L20 12z', 1), stop: I('M7 5h4v14H7zM13 5h4v14h-4z', 1), moon: I('M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6Z') };
const clean = /[?&]clean\b/.test(location.search), still = Q.has('t') ? Math.max(0, Math.min(100, +Q.get('t') || 0)) : null, mobile = Q.has('mobile') ? Q.get('mobile') === '1' : matchMedia('(pointer:coarse)').matches; if (clean) RT.classList.add('clean');
let li = (() => { let q = (Q.get('lang') || '').toLowerCase(); if (!q) try { q = (localStorage.getItem('usan_lang') || '').toLowerCase(); } catch (e) {} return Math.max(0, LG.findIndex(l => l.toLowerCase() === q)); })();
let Z = null, N, A, map, nx, by = {}, pick = null, pct = still || 0, playing = false, last = 0, more = false, said = null; const t = k => TX[k][li], v = o => o[LG[li]], fill = (s, n) => s.replace('{n}', n);
const el = (n, c, s) => { const e = document.createElement(n); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
RT.lang = LG[li]; $('msg').textContent = t('wait'); 

/* ── 출처 한 줄 ── */
function ref(a, native) { const p = el('p', 'ref'), L = a.map(r => { const w = N.works[r.w], u = v(N.units[w.unit]).split('|'); return v(w.name) + (r.at ? ' ' + fill(/[-,]/.test(r.at) && u[1] || u[0], r.at.replace(/-/g, '–')) : ''); }); if (native) { const s = el('span'), i = el('i', '', native); i.lang = 'non'; s.append(i, ' ·\u00a0'); p.append(s); } L.forEach((x, i) => p.append(el('span', '', x + (i < L.length - 1 ? (li < 3 ? ' ·\u00a0' : '；') : '')))); return p; }

/* ── 설명 판 ── 고른 곳이 있으면 그곳, 아니면 지금 장면 */
const step = () => { const L = A.steps[map.scene - 1]; let s = L[0]; for (const x of L) if (pct >= x[0]) s = x; return v(s[1]); };
function panel() {
  const box = $('txt'); let ic = 'yggdrasil'; said = null; const para = (s, c) => el('p', c, s);
  if (pick) { const w = by[pick]; ic = w.icon || 'rune'; $('ttl').textContent = v(w.name); $('sub').textContent = w.role ? v(w.role) : t('map'); box.replaceChildren(para(v(w.text)), ...(w.note ? [para(v(w.note), 'note')] : []), ref(w.refs, w.native)); }
  else if (map.scene) { const s = N.scenes[map.scene - 1]; ic = s.icon; said = step(); $('ttl').textContent = v(s.title); $('sub').textContent = fill(t('scene'), map.scene); box.replaceChildren(para(said), ...(more ? [para(v(s.text)), ...(s.note ? [para(v(s.note), 'note')] : [])] : []), ref(s.refs)); box.firstChild.id = 'say'; }
  else { $('ttl').textContent = v(A.title); $('sub').textContent = t('introS'); box.replaceChildren(para(t('intro')), para(v(A.note), 'note'), ref(A.noteRefs)); }
  box.scrollTop = 0; $('ico').setAttribute('href', IC + ic + '-line'); $('more').textContent = t(more ? 'less' : 'more'); $('more').setAttribute('aria-expanded', more); $('cap').hidden = !clean || !map.scene; $('cap').textContent = said || ''; for (const g of nx.tags) if (g.id) g.el.setAttribute('aria-pressed', g.id === pick);
}
function caption() { if (pick || !map.scene) return; const s = step(); if (s !== said) { said = s; const e = $('say'); if (e) e.textContent = s; $('cap').textContent = s; } }
function bars() { $('line').childNodes.forEach((b, i) => { const on = map.scene === i + 1; b.setAttribute('aria-current', on); b.querySelector('b').style.transform = 'scaleX(' + (on ? (pct / 100).toFixed(4) : map.scene > i + 1 ? 1 : 0) + ')'; }); $('all').setAttribute('aria-pressed', map.scene === 0 && !nx.manual); }
function btn() { $('play').innerHTML = SVG[playing ? 'stop' : 'play']; $('play').setAttribute('aria-label', t(playing ? 'stop' : 'play')); $('play').title = t(playing ? 'stop' : 'play'); }

/* ── 이름표 ── min·max 는 지도 1도가 화면에서 차지하는 px */
const WHO = [];
function tags() {
  nx.clear(); WHO.length = 0;
  for (const w of N.worlds) { const top = w.kind === 'world', b = el('button', 'tg ' + (top ? 'world' : 'place'), ''), n = el('span', '', v(w.name)); b.type = 'button'; b.append(n); if (w.disputed) { b.append(el('small')); b.lastChild.append(el('span', 'dsp', t('disp'))); } b.onclick = () => choose(w.id); nx.tag({ id: w.id, el: b, ll: A.seats[w.id], h: w.id === 'yggdrasil' ? 7.2 : w.id === 'valhalla' ? 1.3 : .5, mid: top, up: !top, min: w.id === 'valhalla' ? 24 : w.id === 'yggdrasil' ? 7 : 0, max: top ? 190 : 1e9, pr: top ? 2 : w.id === 'valhalla' ? 3 : 2.5 }); }
  for (const p of A.places) { const b = el('button', 'tg place'); b.type = 'button'; b.append(el('span', '', v(p.name))); b.onclick = () => choose(p.id); nx.tag({ id: p.id, el: b, ll: p.ll, h: p.h, up: true, min: [0, 11, 21, 46][p.level], pr: 3 + p.level }); }
  for (let i = 0; i < 7; i++) { const e = el('span', 'tg who'); WHO.push(nx.tag({ el: e, up: true, hop: true, show: false, pr: 1 })); } reserve();
}
function who() { const H = nx.heads(); WHO.forEach((w, i) => { const h = H[i]; w.show = !!h && h.on && !!A.moverNames[h.id]; if (!w.show) return; const s = v(A.moverNames[h.id]); if (w.el.textContent !== s) { w.el.textContent = s; w.w = 0; } w.at.copy(nx.pos(h.p, h.h)); }); }
function reserve() { const r = e => { const b = e.getBoundingClientRect(); return b.width ? [b.left - 4, b.top - 4, b.right + 4, b.bottom + 4] : null; }; nx.reserve([$('panel'), $('h1'), $('sleep'), $('about'), $('lang'), document.querySelector('.usn-wm'), $('cap')].map(r).filter(Boolean)); }
/* 지도의 한가운데를 설명 판이 가리지 않는 자리로 옮긴다 */
function seat() { const W = innerWidth, H = innerHeight, b = $('panel').getBoundingClientRect(), p = nx.pad; p.t = 52; p.l = p.r = p.b = 0; if (!clean && b.width) { if (b.width > W * .8) p.b = Math.min(H - b.top, 300); else p.l = b.right * (H < 521 ? 1 : W < 1700 ? .84 : .5); } nx.measure(); reserve(); }

/* ── 고르기와 넘기기 ── */
const FOCUS = { asgard: [.4, 8.6, 5.2], midgard: [0, -4.8, 9], vanaheim: [-24.6, 2.2, 8], alfheim: [19.2, 17.2, 9], jotunheim: [23.8, -.6, 10], svartalfheim: [-21.6, -13, 8.5], niflheim: [-2, 19.2, 11], muspelheim: [4, -20.4, 12], hel: [-21, 15.6, 7.5], yggdrasil: [-2.8, 4.2, 5], valhalla: [-.4, 8.5, 2.1], serpent: [-10.8, -7.2, 4.2], bifrost: [3.3, 3.4, 4.4], forge: [-20.9, -12.7, 2.2], eljudnir: [-20.6, 16.8, 2.8], gjallarbru: [-20.4, 14.7, 1.8], utgard: [27.6, -3.3, 2.6], ironwood: [19.8, -6.6, 3.2] };
function choose(id) { halt(); pick = id; panel(); const w = by[id], f = FOCUS[id] || [w.ll[0], w.ll[1], 1.9]; nx.goto(f[0], f[1], f[2], f[2] * .72); url(); }
function show(i, p) { pick = null; pct = p || 0; map.show(i); nx.sync(); panel(); bars(); url(); }
function go(i) { halt(); show(i); }
function halt() { if (playing) { playing = false; btn(); } }
function play() { if (playing) return halt(); playing = true; pick = null; if (!map.scene || (map.scene === N.scenes.length && pct >= 99.9)) show(1); else { if (nx.manual) nx.home(); panel(); } btn(); }
function jump(d) { const n = map.scene + d; go(n < 0 ? N.scenes.length : n > N.scenes.length ? 0 : n); }
function url() { const p = new URLSearchParams(); p.set('lang', LG[li].toLowerCase()); if (map.scene) p.set('scene', map.scene); if (pick) p.set('place', pick); if (Z && Z.on) { p.set('sleep', 1); p.set('min', Z.min); } for (const k of ['t', 'clean', 'mobile', 'dpr']) if (Q.has(k)) p.set(k, Q.get(k)); history.replaceState(history.state, '', '?' + p); }

function words() {
  RT.lang = LG[li]; document.title = v(A.title) + ' | usannote.com'; $('h1').textContent = v(A.title); $('about').textContent = t('about'); if (Z) Z.words();
  for (const [id, k] of [['all', 'all'], ['prev', 'prev'], ['next', 'next'], ['in', 'zin'], ['out', 'zout']]) { $(id).innerHTML = SVG[k]; $(id).setAttribute('aria-label', t(k)); $(id).title = t(k); } btn(); $('map').setAttribute('aria-label', v(A.title));
  $('line').setAttribute('aria-label', t('scenes')); $('line').replaceChildren(...N.scenes.map((s, i) => { const b = el('button', '', i + 1), k = el('i'); k.append(el('b')); b.type = 'button'; b.append(k); b.setAttribute('aria-label', fill(t('scene'), i + 1) + ': ' + v(s.title)); b.onclick = () => { if (playing) { show(i + 1); return; } go(i + 1); play(); }; return b; }));
  const s = document.createElement('usn-select'); s.setAttribute('aria-label', t('lang')); LG.forEach((l, i) => { const o = new Option(NAMES[i], l); o.lang = l; if (i === li) { o.selected = true; o.setAttribute('selected', ''); } s.append(o); }); s.addEventListener('change', () => { li = LG.indexOf(s.value); try { localStorage.setItem('usan_lang', LG[li]); } catch (e) {} words(); tags(); panel(); bars(); seat(); url(); }); $('lang').replaceChildren(s);
  $('dt').textContent = t('about'); $('dx').setAttribute('aria-label', t('close')); const ul = el('ul'), mo = el('ul'); Object.values(N.sources).forEach(s => { const l = el('li', '', v(s.work)), a = el('a', '', 'Project Gutenberg'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; l.append(el('small', '', t('tr') + ': ' + s.translator + ' (†' + s.died + '), ' + s.publisher + ', ' + s.published), a); ul.append(l); });
  for (const x of [v(A.note), v(by.hel.note), v(by.svartalfheim.note), ...N.scenes.filter(s => s.note).map(s => v(s.title) + (li < 3 ? ': ' : '：') + v(s.note))]) mo.append(el('li', '', x)); $('db').replaceChildren(el('h3', '', t('src')), ul, el('h3', '', t('rights')), el('p', '', v(N.rights)), el('h3', '', t('moot')), mo);
}

let skip = 0; function frame(ts) {
  requestAnimationFrame(frame); if (document.hidden) { last = ts; return; } const dt = Math.min(.1, (ts - last) / 1000); if (Z.on ? Z.skip(ts - last) : !playing && !nx.manual && (skip ^= 1)) return; last = ts;
  if (playing) { pct += dt / map.pack.scenes[map.scene].dur * 100; if (pct >= 100) { if (map.scene < N.scenes.length) show(map.scene + 1); else { pct = 100; halt(); } } caption(); bars(); }
  who(); if (Z.on) Z.tick(); map.update(pct, { dt, playing: still == null, force: true });
}

try {
  const j = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); let plug;
  [N, A, plug] = await Promise.all([j(HERE + '../norse.json?v=0.1'), j(HERE + 'atlas.json' + VER), norse({ base: HERE, ver: VER, mobile })]); [...N.worlds, ...A.places].forEach(w => by[w.id] = w);
  map = await createMap($('map'), { key: 'norse', data: HERE, scene: 0, mobile, still: still != null, keep: Q.get('keep') === '1', dpr: Q.has('dpr') ? +Q.get('dpr') : 0 }); map.plug(plug); nx = map.norse; map.canvas().setAttribute('aria-label', v(A.title));
  document.querySelector('.usn-wm').style.setProperty('--usn-cat', '#84709A'); window.UsanLogoLive.mount($('umb'), { bare: true });
  words(); tags(); const n = Math.floor(+Q.get('scene') || 0), w = Q.get('place'); if (n >= 1 && n <= N.scenes.length) map.show(n); nx.sync(); panel(); bars(); seat(); if (by[w]) { choose(w); } if (Q.has('at')) { const a = Q.get('at').split(',').map(Number); nx.goto(a[0], a[1], a[2], a[2] * .7, 1); pick = null; }
  Z = nap({ nx, by, $, el, clean, calm, lang: () => li, tour: A.tour, moon: SVG.moon, name: id => v(by[id].name) + (by[id].disputed ? ' · ' + t('disp') : ''), close: () => t('close'), halt, before() { halt(); show(0); }, after() { last = performance.now(); seat(); panel(); bars(); }, url });
  Z.words(); nx.onManual(() => bars()); bars(); $('all').onclick = () => { halt(); if (map.scene === 0) { pick = null; panel(); nx.home(); bars(); url(); } else go(0); }; $('prev').onclick = () => jump(-1); $('next').onclick = () => jump(1); $('play').onclick = play; $('in').onclick = () => nx.zoom(.66); $('out').onclick = () => nx.zoom(1.5);
  $('more').onclick = () => { more = !more; $('panel').classList.toggle('more', more); panel(); seat(); }; $('about').onclick = () => { halt(); $('dlg').showModal(); }; $('dx').onclick = () => $('dlg').close(); $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
  document.addEventListener('keydown', e => { if (Z.on) return Z.key(e); if (document.querySelector('dialog[open]') || e.target.closest('usn-select,.txt') || e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowLeft: () => nx.pan(-.12, 0), ArrowRight: () => nx.pan(.12, 0), ArrowUp: () => nx.pan(0, .09), ArrowDown: () => nx.pan(0, -.09), '+': () => nx.zoom(.8), '=': () => nx.zoom(.8), '-': () => nx.zoom(1.25), '0': () => $('all').click() }[e.key]; if (k) { e.preventDefault(); k(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else Z.back(); }); addEventListener('resize', () => requestAnimationFrame(() => { if (!Z.on) seat(); }));
  (window.__FONTS || []).forEach(f => new FontFace(f.family, 'url(' + f.src + ')', { weight: f.weight, display: 'swap' }).load().then(x => { document.fonts.add(x); nx.measure(); reserve(); }).catch(() => {}));
  Object.assign(window, { __map: map, __seek: p => { pct = p; caption(); bars(); who(); map.update(pct, { force: true }); }, __go: i => show(i), __nap: Z });
  if (Q.get('sleep') === '1') Z.start(Q.has('min') ? Math.max(0, +Q.get('min') || 0) : 30); $('msg').classList.add('off'); requestAnimationFrame(ts => { last = ts; frame(ts); RT.dataset.ready = '1'; });
} catch (e) { console.error(e); $('msg').textContent = t('err'); }
