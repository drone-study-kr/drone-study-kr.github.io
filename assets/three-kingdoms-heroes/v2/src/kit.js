// 두 화면(쇼케이스, 호로관)이 함께 쓰는 렌더러, 화질 자동 조절, 언어, 조작 단추 숨김
import { T, studio } from './index.js';
export const LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], LNAME = { ko: '한국어', en: 'English', ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
export const query = new URLSearchParams(location.search), CLEAN = query.get('clean') === '1', CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const MOBILE = Math.min(screen.width, screen.height) < 620 || /Android|iPhone|iPad/i.test(navigator.userAgent);
let lang = (() => { const q = query.get('lang'); if (LANGS.includes(q)) return q; try { const s = localStorage.getItem('usannote_lang'); if (LANGS.includes(s)) return s; } catch (e) { } const n = (navigator.languages || [navigator.language || 'ko'])[0].toLowerCase(); return n.startsWith('ko') ? 'ko' : n.startsWith('ja') ? 'ja' : /^zh-(tw|hk|mo|hant)/.test(n) ? 'zh-TW' : n.startsWith('zh') ? 'zh-CN' : 'en'; })();
const subs = []; export const getLang = () => lang, onLang = f => { subs.push(f); f(lang); }, setLang = l => { lang = l; document.documentElement.lang = l; subs.forEach(f => f(l)); }, tr = o => o ? (o[lang] || o.ko) : '';
document.documentElement.lang = lang;
export function makeRenderer(canvas, { shadow = true } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: query.has('shot') || query.has('grab') }); if (!gl) throw new Error('webgl2'); const r = new T.WebGLRenderer({ canvas, context: gl, antialias: true });      // 털의 가장자리가 바탕 쪽 색과 섞이지 않게 불투명 화면을 쓴다
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = shadow; r.shadowMap.type = T.PCFShadowMap; return r;
}
// 프레임 시간을 보고 화면 배율(1.0~1.5)과 모형 단계를 스스로 낮추고 올린다
export class Quality {
  constructor(r) { this.r = r; this.max = Math.min(devicePixelRatio || 1, 1.5); this.dpr = this.max; this.bias = 0; this.ft = []; this.hold = 0; this.all = []; const f = query.get('q'); if (f) { this.fixed = true; this.bias = f === 'low' ? 1 : 0; this.dpr = f === 'low' ? 1 : this.max; } r.setPixelRatio(this.dpr); }
  tick(ms) { this.all.push(ms); if (this.all.length > 3600) this.all.shift(); if (this.fixed) return false; this.ft.push(ms); if (this.ft.length < 50) return false; const s = [...this.ft].sort((a, b) => a - b), m = s[s.length >> 1]; this.ft.length = 0; if (m > 21 && this.hold < 9) { this.hold++; if (this.dpr > 1.01) { this.dpr = Math.max(1, this.dpr - .25); this.r.setPixelRatio(this.dpr); } else if (this.bias < 2) this.bias++; return true; } return false; }
  stats() { const s = [...this.all].sort((a, b) => a - b), n = s.length || 1; return { frames: s.length, median: +(s[n >> 1] || 0).toFixed(1), low1: +(s[Math.floor(n * .99)] || 0).toFixed(1), dpr: this.dpr, bias: this.bias, calls: this.r.info.render.calls, triangles: this.r.info.render.triangles, textures: this.r.info.memory.textures, geometries: this.r.info.memory.geometries }; }
}
export function idleHide(el, sec = 3) { let h; const show = () => { el.classList.remove('away'); clearTimeout(h); h = setTimeout(() => { if (!el.querySelector(':focus-visible')) el.classList.add('away'); }, sec * 1000); }; ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(e => addEventListener(e, show, { passive: true })); show(); return show; }
export function langBar(el) { LANGS.forEach(l => { const b = document.createElement('button'); b.type = 'button'; b.textContent = { ko: 'KO', en: 'EN', ja: 'JA', 'zh-TW': '繁', 'zh-CN': '简' }[l]; b.setAttribute('aria-label', LNAME[l]); b.lang = l; b.onclick = () => setLang(l); onLang(c => b.setAttribute('aria-pressed', c === l)); el.append(b); }); }
export function sign() { const w = document.getElementById('wm'); if (!w) return; if (CLEAN) return; try { if (window.UsanLogoLive) UsanLogoLive.mount(w.querySelector('span')); } catch (e) { } }
export const env = r => studio(r);
export { T };
// ?perf=1 을 붙였을 때만 나오는 측정 글. 보통 화면에는 어떤 수치도 띄우지 않는다
if (query.get('perf') === '1' || location.hash === '#perf') { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:20;left:8px;bottom:8px;font:600 12px/1.45 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.6);padding:6px 8px;white-space:pre;pointer-events:none'; document.body.append(d); setInterval(() => { const p = window.__perf; if (p) d.textContent = `${(1000 / p.median).toFixed(0)} fps (${p.median} ms)\n1% ${(1000 / p.low1).toFixed(0)} fps\nDPR ${p.dpr} LOD+${p.bias}\n${p.calls} calls ${p.triangles.toLocaleString('en')} tri`; }, 1000); }
