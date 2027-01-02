// 두 화면(쇼케이스, 호로관)이 함께 쓰는 언어, 조작 단추 숨김. 렌더러와 화질 자동 조절은 ../../usan-world/cavalry/tier.js
import { T, studio } from './index.js';
import { glRenderer, Pace, isMobile } from '../../usan-world/cavalry/tier.js';
export const LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], LNAME = { ko: '한국어', en: 'English', ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
export const query = new URLSearchParams(location.search), CLEAN = query.get('clean') === '1', CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const MOBILE = isMobile();
let lang = (() => { const q = query.get('lang'); if (LANGS.includes(q)) return q; try { const s = localStorage.getItem('usannote_lang'); if (LANGS.includes(s)) return s; } catch (e) { } const n = (navigator.languages || [navigator.language || 'ko'])[0].toLowerCase(); return n.startsWith('ko') ? 'ko' : n.startsWith('ja') ? 'ja' : /^zh-(tw|hk|mo|hant)/.test(n) ? 'zh-TW' : n.startsWith('zh') ? 'zh-CN' : 'en'; })();
const subs = []; export const getLang = () => lang, onLang = f => { subs.push(f); f(lang); }, setLang = l => { lang = l; document.documentElement.lang = l; subs.forEach(f => f(l)); }, tr = o => o ? (o[lang] || o.ko) : '';
document.documentElement.lang = lang;
export const makeRenderer = canvas => glRenderer(canvas, { keep: query.has('shot') });
export class Quality extends Pace { constructor(r, o) { super(r, { fixed: query.get('q') || '', ...o }); } }
export function idleHide(el, sec = 3) { let h; const show = () => { el.classList.remove('away'); clearTimeout(h); h = setTimeout(() => { if (!el.querySelector(':focus-visible')) el.classList.add('away'); }, sec * 1000); }; ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(e => addEventListener(e, show, { passive: true })); show(); return show; }
export function langBar(el) { LANGS.forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.textContent = { ko: 'KO', en: 'EN', ja: 'JA', 'zh-TW': '繁', 'zh-CN': '简' }[l]; b.setAttribute('aria-label', LNAME[l]); b.lang = l; b.onclick = () => setLang(l); onLang(c => b.setAttribute('aria-pressed', c === l)); el.append(b); }); }
export function sign() { const w = document.getElementById('wm'); if (!w) return; if (CLEAN) return; try { if (window.UsanLogoLive) UsanLogoLive.mount(w.querySelector('span')); } catch (e) { } }
export const env = r => studio(r);
export { T };
// ?perf=1 을 붙였을 때만 나오는 측정 글. 보통 화면에는 어떤 수치도 띄우지 않는다
if (query.get('perf') === '1' || location.hash === '#perf') { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:20;left:8px;bottom:8px;font:600 12px/1.45 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.6);padding:6px 8px;white-space:pre;pointer-events:none'; document.body.append(d); setInterval(() => { const p = window.__perf; if (p) d.textContent = `${(1000 / p.median).toFixed(0)} fps (${p.median} ms)\n1% ${(1000 / p.low1).toFixed(0)} fps\nDPR ${p.dpr} LOD+${p.bias}\n${p.calls} calls ${p.triangles.toLocaleString('en')} tri`; }, 1000); }
