/* 우산노트 · 극지방 탐험 시리즈 시험 화면 v1.0 (2027-01-02) — 공용 코어(../webgl-map-core.js)를 극지방 7편의 자료로 돌린다. 공개 화면이 아니다(noindex)
   주소 값  ?map=gjoa franklin fram peary race endurance korea · ?scene=1부터 · ?lang=ko|en|ja|zh-TW|zh-CN · ?t=장면의 몇 %에서 멈춘 그림 · ?clean=1 · ?dpr=1.5 · ?mobile=1
   녹음이 아직 없어 장면의 길이로 잰다. 자막은 그 시각에 나타난 핀의 글이다 */
import { createMap, VERSION } from '../webgl-map-core.js?v=2';
const $ = i => document.getElementById(i), q = new URLSearchParams(location.search), LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], NAME = ['한국어', 'English', '日本語', '繁體中文', '简体中文'];
const TX = { ice: ['바다 얼음의 범위(모식)', 'Extent of sea ice (schematic)', '海氷の範囲（模式）', '海冰範圍（示意）', '海冰范围（示意）'], note: ['장면을 이해하기 위한 모식 재현', 'Schematic reconstruction', '場面を理解するための模式再現', '為理解場面所做的示意重現', '为理解场面所做的示意重现'], play: ['재생', 'Play', '再生', '播放', '播放'], pause: ['일시정지', 'Pause', '一時停止', '暫停', '暂停'], prev: ['이전 장면', 'Previous scene', '前の場面', '上一個場景', '上一个场景'], next: ['다음 장면', 'Next scene', '次の場面', '下一個場景', '下一个场景'], more: ['더보기', 'More', 'その他', '更多', '更多'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'], seek: ['장면 안의 위치', 'Position in scene', '場面内の位置', '場景內的位置', '场景内的位置'], source: ['출처', 'Sources', '出典', '出處', '出处'], fail: ['지도를 열지 못했습니다. 새로 고쳐 주세요.', 'The map could not be opened. Please reload.', '地図を開けませんでした。再読み込みしてください。', '無法開啟地圖，請重新整理。', '无法打开地图，请刷新页面。'] };
const SURE = { exact: '#d6b674', approx: '#d6b674', inferred: '#8fb3e0', disputed: '#e58d8d' };
const fixed = q.has('t') ? +q.get('t') : null, clean = q.get('clean') === '1'; let lang = LG.includes(q.get('lang')) ? q.get('lang') : 'ko', series, key, map, playing = false, pct = fixed || 0, last = 0; const n = () => LG.indexOf(lang), t = k => TX[k][n()];
if (clean) document.documentElement.classList.add('clean');
const el = (tag, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; return e; };
function words() {
  document.documentElement.lang = lang; const s = map.text.scene(map.scene), E = map.episode; $('work').textContent = E.title[lang]; $('year').textContent = s.tagYear; $('ttl').textContent = s.title; $('note').textContent = t('note');
  for (const b of ['prev', 'next', 'more']) $(b).setAttribute('aria-label', t(b)); $('play').setAttribute('aria-label', t(playing ? 'pause' : 'play')); $('line').setAttribute('aria-label', t('seek')); document.querySelector('#pin .x').setAttribute('aria-label', t('close')); $('series').textContent = series.title[n()];
  $('works').replaceChildren(...series.works.map(w => { const b = el('button', w.title[n()]); b.type = 'button'; b.append(el('small', w.years)); b.setAttribute('aria-current', w.key === key); b.onclick = () => location.replace('?map=' + w.key + '&lang=' + lang); return b; }));
  const used = new Set(map.pack.scenes.flatMap(s => s.routes.map(r => r.c))); $('key').replaceChildren(...Object.keys(E.factions).filter(k => used.has(k)).map(k => { const d = el('div'), i = el('i'); i.style.setProperty('--k', E.factions[k].color); d.append(i, E.i18n[lang].fa[k]); return d; })); if (map.pack.scenes.some(s => s.ice)) { const d = el('div'), i = el('i'); i.className = 'ice'; d.append(i, t('ice')); $('key').append(d); }
  $('langs').replaceChildren(...LG.map((l, j) => { const b = el('button', NAME[j]); b.type = 'button'; b.setAttribute('aria-current', l === lang); b.onclick = () => { lang = l; map.setLang(l); words(); caption(true); $('menu').close(); }; return b; })); keep();
}
/* ── 자막 ── 때와 그 핀의 글 */
let shown = null; function caption(force) { let s = ''; for (const x of map.episode.reveal.scenes[map.scene].steps) if (pct >= x[0]) s = x[2][n()]; if (force || s !== shown) { shown = s; $('cap').textContent = s; keep(); } }
function keep() { if (!map) return; const z = []; for (const id of ['top', 'right', 'cap', 'bar', 'wm']) { const e = $(id); (id === 'top' ? [...e.children] : [e]).map(x => x.getBoundingClientRect()).filter(r => r.width && r.height).forEach(r => { if (id === 'cap' && !$('cap').textContent) return; z.push([r.left - 4, r.top - (id === 'bar' ? -26 : 2), r.right + 4, r.bottom + 2]); }); } map.reserve(z); }
/* ── 재생 ── */
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M7.5 4.5v15L20 12z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };
function play(v) { if (v === playing) return; if (v && pct >= 99.9) { if (map.scene + 1 < map.scenes) go(map.scene + 1); else go(0); } playing = v; $('play').innerHTML = ICON[v ? 'pause' : 'play']; $('play').setAttribute('aria-label', t(v ? 'pause' : 'play')); }
function go(i) { pct = 0; map.show(i); shown = null; words(); caption(true); bar(); }
function seek(p) { pct = Math.max(0, Math.min(100, p)); caption(); bar(); map.update(pct, { force: true }); }
function bar() { $('line').lastElementChild.style.width = pct + '%'; $('line').setAttribute('aria-valuenow', Math.round(pct)); }
function frame(now) { requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(.1, (now - last) / 1000); last = now; if (playing) { pct += dt / map.pack.scenes[map.scene].dur * 100; if (pct >= 100) { if (map.scene + 1 < map.scenes) go(map.scene + 1); else { pct = 100; play(false); } } caption(); bar(); } map.update(pct, { dt, playing }); }
/* ── 핀 ── 글, 얼마나 확실한 자리인지, 출처 */
function open(e) {
  const p = map.text.pin(e.scene, e.pin.index), E = map.episode, d = $('pin'), s = d.querySelector('.sure'), u = d.querySelector('.ref'); d.querySelector('small').textContent = p.yearTxt + ' · ' + p.place; d.querySelector('h2').textContent = p.name; d.querySelector('p').textContent = p.exam; s.textContent = E.certainty[p.certainty][lang]; s.style.setProperty('--k', SURE[p.certainty]);
  u.replaceChildren(el('li', t('source')), ...p.ref.map(r => { const a = el('a', E.refs[r][0]), i = el('li'); a.href = E.refs[r][1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; i.append(a); return i; })); if (!d.open) d.showModal();
}
try {
  series = await (await fetch('series.json?v=2')).json(); key = series.works.some(w => w.key === q.get('map')) ? q.get('map') : series.works[0].key;
  document.documentElement.classList.toggle('south', series.works.find(w => w.key === key).pole < 0); const wm = document.querySelector('#wm .usn-umb'); map = await createMap($('map'), { key, data: 'polar/', lang, scene: null, dpr: q.has('dpr') ? +q.get('dpr') : 0, mobile: q.has('mobile') ? q.get('mobile') === '1' : undefined, keep: q.get('keep') === '1', still: fixed != null });
  document.documentElement.style.setProperty('--cat', map.pack.color); wm.style.setProperty('--cat', map.pack.color); if (window.UsanLogoLive) try { window.UsanLogoLive.mount(wm, { intro: fixed == null }); } catch (e) { console.warn(e); }
  window.__map = map; if (document.fonts && document.fonts.ready) await document.fonts.ready; go(Math.max(0, (+q.get('scene') || 1) - 1)); if (fixed != null) seek(fixed); map.on('onPinClick', open);
  $('play').onclick = () => play(!playing); $('prev').onclick = () => go(map.scene - 1); $('next').onclick = () => go((map.scene + 1) % map.scenes); $('more').onclick = () => $('menu').showModal(); document.querySelector('#pin .x').onclick = () => $('pin').close(); for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
  const line = $('line'), at = e => { const r = line.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * 100); }; line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); at(e); }); line.addEventListener('pointermove', e => { if (line.hasPointerCapture(e.pointerId)) at(e); }); line.addEventListener('keydown', e => { const k = { ArrowLeft: -2, ArrowRight: 2, PageDown: -10, PageUp: 10 }[e.key]; if (k) { e.preventDefault(); seek(pct + k); } });
  addEventListener('resize', () => requestAnimationFrame(keep)); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) play(false); }); window.__seek = seek; window.__go = go; window.__play = play; window.__pct = () => pct; requestAnimationFrame(x => { last = x; frame(x); }); window.__READY = VERSION;
} catch (e) { console.error(e); $('fail').textContent = t('fail'); $('fail').hidden = false; }
