/* 전후 비교 쪽. 사진은 shots/, 잰 값은 perf/ 에서 읽는다. 값을 이 파일에 적지 않는다 */
import { SCENES, T, LANGS, startLang } from './text.js?v=1';
const $ = s => document.querySelector(s), V = '?v=1', el = (n, o = {}, ...c) => { const e = document.createElement(n); for (const k in o) k in e && k !== 'role' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...c); return e; };
let lang = startLang(); const tr = o => o[lang], cut = { rome: 0, sail: 0, hansan: 0 }, at = { rome: 50, sail: 50, hansan: 50 };
$('.usn-umb svg').innerHTML = window.UsanLogoLive.shape(1, 0).map(d => `<path d="${d}"/>`).join(''); window.UsanLogoLive.mount($('.usn-umb'), { bare: true });
const get = p => fetch(p + V).then(r => r.ok ? r.json() : null).catch(() => null), perf = Promise.all([get('perf/device.json'), get('perf/server.json')]);

function wipe(s, dev, i) {
  const src = m => `shots/${s}-${i + 1}-${dev}-${m}.webp${V}`, alt = m => `${tr(SCENES[s].name)} · ${tr(SCENES[s].sub)} · ${tr(T[m])}`, r = el('input', { type: 'range', min: 0, max: 100, value: at[s], 'aria-label': tr(T.divider) });
  const w = el('div', { className: 'wipe' }, el('img', { src: src('before'), alt: alt('before'), loading: 'lazy' }), el('img', { src: src('after'), alt: alt('after'), className: 'a', loading: 'lazy' }), el('i'), el('em', { className: 'l' }, tr(T.before)), el('em', { className: 'r' }, tr(T.after)), r); w.style.setProperty('--x', at[s] + '%');
  const set = v => { at[s] = Math.max(0, Math.min(100, v)); document.querySelectorAll(`#${s} .wipe`).forEach(q => { q.style.setProperty('--x', at[s] + '%'); q.querySelector('input').value = at[s]; }); }, move = e => { const b = w.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100); };
  r.oninput = () => set(+r.value); w.onpointerdown = e => { w.setPointerCapture(e.pointerId); move(e); }; w.onpointermove = e => { if (w.hasPointerCapture(e.pointerId)) move(e); }; return w;
}
function work(s) {
  const S = SCENES[s], names = s === 'hansan' ? T.cutsHansan : T.cuts, tabs = el('div', { className: 'tools', role: 'group' }), box = el('div', { className: 'pair' });
  const show = () => { box.replaceChildren(el('figure', { className: 'pc' }, wipe(s, 'pc', cut[s]), el('figcaption', {}, `${tr(T.pc)} · ${tr(T.high)}`)), el('figure', { className: 'ph' }, wipe(s, 'mobile', cut[s]), el('figcaption', {}, `${tr(T.phone)} · ${tr(T.medium)}`))); tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === cut[s])); };
  names.forEach((n, i) => tabs.append(el('button', { type: 'button', onclick() { cut[s] = i; show(); } }, tr(n)))); tabs.append(el('a', { href: `live.html?s=${s}&lang=${lang}` }, tr(T.live))); show();
  const sec = el('section', { id: s }, el('h2', {}, tr(S.name) + ' ', el('span', {}, `${tr(S.sub)} · ${tr(S.when)}`)), el('p', {}, tr(S.about)), tabs, box, el('details', {}, el('summary', {}, tr(T.clip)), el('video', { src: `clips/${s}.mp4${V}`, poster: `shots/${s}-2-pc-after.webp${V}`, controls: true, muted: true, playsInline: true, preload: 'none', 'aria-label': `${tr(S.name)} · ${tr(T.clip)}` })), el('details', {}, el('summary', {}, tr(T.now)), el('img', { src: `shots/${s}-now.webp${V}`, alt: `${tr(S.name)} · ${tr(T.now)}`, loading: 'lazy' }))); sec.style.setProperty('--c', S.color); return sec;
}
/* 표: 한 줄 = 장면, 칸 = 휴대폰 · PC 의 전과 후 */
function table(title, cell, cols) { const head = el('tr', {}, el('th', {}, tr(T.scene)), ...cols.flatMap(c => ['before', 'after'].map(m => el('th', {}, `${c.name} · ${tr(T[m])}`)))), body = Object.keys(SCENES).map(s => el('tr', {}, el('th', { scope: 'row' }, tr(SCENES[s].name)), ...cols.flatMap(c => ['before', 'after'].map(m => { const r = cell(c.key, s, m); return r ? el('td', {}, el('b', {}, r.main), ' ', el('small', {}, r.sub)) : el('td', {}, '–'); })))); return el('div', { className: 'scroll' }, el('table', {}, el('caption', {}, title), el('thead', {}, head), el('tbody', {}, ...body))); }
async function speed() {
  const [dev, srv] = await perf, out = [el('h2', {}, tr(T.speed))], fps = ms => 1000 / ms >= 10 ? Math.round(1000 / ms) : (1000 / ms).toFixed(1);
  if (dev && dev.rows.length) out.push(table(`${tr(T.gpu)}: ${dev.name}`, (k, s, m) => { const r = dev.rows.find(r => r.set === k && r.scene === s && r.mode === m); return r && { main: fps(r.avg) + ' fps', sub: r.avg.toFixed(1) + ' ms' }; }, [{ key: 'mobile', name: '390×844 ' + tr(T.medium) }, { key: 'pc', name: '1920×1080 ' + tr(T.high) }]));
  if (srv) out.push(table(tr(T.server), (k, s, m) => { const r = srv.result[`${k}/${s}/${m}`], b = srv.result[`${k}/${s}/before`]; return r && { main: r.avg.toLocaleString('en-US') + ' ms', sub: '×' + (r.avg / b.avg).toFixed(2) }; }, [{ key: 'mobile', name: '390×844 ' + tr(T.medium) }, { key: 'pc', name: '1440×900 ' + tr(T.high) }]), el('p', {}, tr(T.serverNote)));
  out.push(el('p', {}, tr(T.phoneNote)), el('p', {}, tr(T.note))); $('#speed').replaceChildren(...out);
}
function draw() { document.documentElement.lang = lang; $('h1').textContent = tr(T.title); $('header p').textContent = tr(T.lead); $('#lang').setAttribute('aria-label', tr(T.lang)); $('#lang').replaceChildren(...Object.keys(LANGS).map(l => el('button', { type: 'button', 'aria-pressed': l === lang, onclick() { lang = l; const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(history.state, '', u); draw(); } }, LANGS[l]))); $('#works').replaceChildren(...Object.keys(SCENES).map(work)); return speed(); }
draw().then(() => { document.documentElement.dataset.ready = 1; });
