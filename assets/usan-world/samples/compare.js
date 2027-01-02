/* 전후 비교 쪽. 사진은 shots/, 잰 값은 perf/ 에서 읽는다. 값을 이 파일에 적지 않는다 */
import { SCENES, T, LANGS, startLang } from './text.js?v=2';
const $ = s => document.querySelector(s), V = '?v=2', el = (n, o = {}, ...c) => { const e = document.createElement(n); for (const k in o) k in e && k !== 'role' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...c); return e; };
let lang = startLang(); const tr = o => o[lang], cut = { rome: 0, sail: 0, hansan: 0 }, at = { rome: 50, sail: 50, hansan: 50 };
$('.usn-umb svg').innerHTML = window.UsanLogoLive.shape(1, 0).map(d => `<path d="${d}"/>`).join(''); window.UsanLogoLive.mount($('.usn-umb'), { bare: true });
const get = p => fetch(p + V).then(r => r.ok ? r.json() : null).catch(() => null), perf = Promise.all([get('perf/device.json'), get('perf/server.json')]);

const SKIES = { rome: ['GOLDEN_DAWN', 'CLEAR_DAY'], sail: ['CLEAR_DAY', 'GOLDEN_HOUR'], hansan: ['CLEAR_DAY', 'MISTY_MORNING'] }, sky = { rome: 0, sail: 0, hansan: 0 }; let ATMOS = {};
function wipe(s, dev, i, [a, la], [b, lb]) {
  const src = m => `shots/${s}-${i + 1}-${dev}-${m}.webp${V}`, alt = l => `${tr(SCENES[s].name)} · ${tr(SCENES[s].sub)} · ${l}`, r = el('input', { type: 'range', min: 0, max: 100, value: at[s], 'aria-label': tr(T.divider) });
  const w = el('div', { className: 'wipe' }, el('img', { src: src(a), alt: alt(la), loading: 'lazy' }), el('img', { src: src(b), alt: alt(lb), className: 'a', loading: 'lazy' }), el('i'), el('em', { className: 'l' }, la), el('em', { className: 'r' }, lb), r); w.style.setProperty('--x', at[s] + '%');
  const set = v => { at[s] = Math.max(0, Math.min(100, v)); document.querySelectorAll(`#${s} .wipe`).forEach(q => { q.style.setProperty('--x', at[s] + '%'); q.querySelector('input').value = at[s]; }); }, move = e => { const b = w.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100); };
  r.oninput = () => set(+r.value); w.onpointerdown = e => { w.setPointerCapture(e.pointerId); move(e); }; w.onpointermove = e => { if (w.hasPointerCapture(e.pointerId)) move(e); }; return w;
}
const skyName = k => ATMOS[k] ? tr(ATMOS[k].name) : k, two = (s, i, a, b) => [el('figure', { className: 'pc' }, wipe(s, 'pc', i, a, b), el('figcaption', {}, `${tr(T.pc)} · ${tr(T.high)}`)), el('figure', { className: 'ph' }, wipe(s, 'mobile', i, a, b), el('figcaption', {}, `${tr(T.phone)} · ${tr(T.medium)}`))], more = (h, ...c) => el('details', {}, el('summary', {}, h), ...c);
function work(s) {
  const S = SCENES[s], names = s === 'hansan' ? T.cutsHansan : T.cuts, tabs = el('div', { className: 'tools', role: 'group' }), tone = el('div', { className: 'tools tone', role: 'group' }), box = el('div', { className: 'pair' }), full = `${tr(S.name)} · ${tr(S.sub)}`;
  const show = () => { const k = SKIES[s][sky[s]]; box.replaceChildren(...two(s, cut[s], ['v1', tr(T.v1)], [k, tr(T.v2)])); tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === cut[s])); tone.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === sky[s])); live.href = `live.html?s=${s}&sky=${k}&lang=${lang}`; };
  const live = el('a', {}, tr(T.live)); names.forEach((n, i) => tabs.append(el('button', { type: 'button', onclick() { cut[s] = i; show(); } }, tr(n)))); tabs.append(live); SKIES[s].forEach((k, i) => tone.append(el('button', { type: 'button', onclick() { sky[s] = i; show(); } }, skyName(k)))); show();
  const sec = el('section', { id: s }, el('h2', {}, tr(S.name) + ' ', el('span', {}, `${tr(S.sub)} · ${tr(S.when)}`)), el('p', {}, tr(S.about)), tabs, tone, box,
    more(`${tr(T.light)} · ${skyName('CLEAR_DAY')}`, el('div', { className: 'pair' }, ...two(s, 1, ['plain', tr(T.plain)], ['CLEAR_DAY', tr(T.lit)]))),
    more(tr(T.skies), el('p', {}, tr(T.skiesNote)), el('div', { className: 'grid' }, ...Object.keys(ATMOS).map(k => el('figure', {}, el('a', { href: `live.html?s=${s}&sky=${k}&lang=${lang}` }, el('img', { src: `shots/sky/${s}-${k}.webp${V}`, alt: `${full} · ${skyName(k)}`, width: 640, height: 360, loading: 'lazy' })), el('figcaption', {}, skyName(k)))))),
    more(tr(T.shorts), el('p', {}, tr(T.shortsNote)), el('div', { className: 'grid tall' }, ...[1, 2, 3].map(i => el('img', { src: `shots/shorts-${s}-${i}.webp${V}`, alt: `${full} · ${tr(T.shorts)} ${i}`, width: 1080, height: 1920, loading: 'lazy' })))),
    more(tr(T.clip), el('video', { src: `clips/${s}.mp4${V}`, poster: `shots/${s}-2-pc-${SKIES[s][0]}.webp${V}`, controls: true, muted: true, playsInline: true, preload: 'none', 'aria-label': `${tr(S.name)} · ${tr(T.clip)}` })),
    more(tr(T.now), el('img', { src: `shots/${s}-now.webp${V}`, alt: `${tr(S.name)} · ${tr(T.now)}`, loading: 'lazy' }))); sec.style.setProperty('--c', S.color); return sec;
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
fetch('../../usan-engine-gpt/atmos.json?v=1').then(r => r.json()).then(d => { ATMOS = Object.fromEntries(Object.entries(d).filter(([k]) => /^[A-Z]/.test(k))); }).then(draw).then(() => { document.documentElement.dataset.ready = 1; });
