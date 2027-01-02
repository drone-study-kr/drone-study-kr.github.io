/* 『모비 딕』 인터랙티브 시범편. 쓰는 법과 주소 값은 README.md
   3D 모형은 assets/literary-assets(백경 · 피쿼드호 · 포경 보트), 환경음은 assets/audio-engine 을 그대로 부른다. 두 폴더는 고치지 않는다 */
import { Literary, T, U, PRESETS } from '../assets/literary-assets/index.js';
import { particles, glows } from '../assets/literary-assets/lib/fx.js';
import { wave } from '../assets/literary-assets/lib/world.js';
import { LANGS, LANG_NAMES, UI, BADGE, LEGS } from './words.js';
import { FogMap, along } from './fogmap.js';
import { Breach, TIME } from './breach.js';
import { Sound } from './sound.js';

const d = document, root = d.documentElement, $ = i => d.getElementById(i), IN = !!window.MOBY_INLINE, QS = new URLSearchParams(location.search), HASH = location.hash.slice(1), N = LEGS.length, LAST = N - 1;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, CLEAN = QS.get('clean') === '1', T0 = performance.now();
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
const norm = l => { l = String(l || '').toLowerCase(); if (/^zh/.test(l)) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN'; return LANGS.find(x => x === l.slice(0, 2)) || ''; };
let lang = norm(QS.get('lang')) || norm(store('usan_lang')) || norm(navigator.language) || 'en', li = LANGS.indexOf(lang); root.lang = lang; if (CLEAN) root.classList.add('clean');
const t = (k, o) => { let s = UI[k][li]; for (const q in o) s = s.replace('{' + q + '}', o[q]); return s; };

/* ───── 상태 ───── open 연 구간 중 가장 먼 것 · cur 지금 구간 · at 배의 자리(0~7) · fog 안개가 걷힌 데 */
const S = { open: 0, cur: 0, at: 0, fog: 0, line: 0, lineT: 0, playing: false, started: false, night: false, guard: true, bright: 32, mins: 30, asleep: false, idle: false, gfx: ({ high: 'high', std: 'std', eco: 'eco' })[QS.get('gfx')] || 'auto', perf: QS.get('perf') === '1' || HASH === 'perf' };
const snd = new Sound();

/* ───── 장면마다 하늘, 파도, 카메라 ───── a 둘레각, e 높이각(도), d 거리(m) */
const C = (r, g, b) => new T.Vector3(r, g, b);
Object.assign(PRESETS, {
  day: { el: 31, zen: C(.045, .165, .42), hor: C(.40, .58, .74), glow: C(.42, .40, .34), sun: C(1, .95, .86), I: 3.9, hemi: [0xa9c8ec, 0x2f5560, .7], env: .66, water: C(.004, .040, .072), sss: C(.02, .15, .17), amb: C(.84, .93, 1.0), cloud: .47, fog: .0017, night: 0, exp: .76, win: .3 },
  winter: { el: 9, zen: C(.085, .15, .245), hor: C(.47, .44, .46), glow: C(.70, .38, .24), sun: C(1, .76, .58), I: 2.9, hemi: [0xa9bcd6, 0x3b4450, .8], env: .72, water: C(.010, .034, .048), sss: C(.03, .10, .11), amb: C(.66, .70, .78), cloud: .66, fog: .0052, night: .12, exp: .9, win: 1.3 },
  gale: { el: 22, zen: C(.040, .060, .075), hor: C(.175, .215, .225), glow: C(.20, .19, .15), sun: C(.86, .92, .92), I: 1.5, hemi: [0x8ea2aa, 0x28323a, .9], env: .8, water: C(.010, .034, .040), sss: C(.03, .10, .10), amb: C(.44, .52, .54), cloud: .80, fog: .0072, night: .3, exp: 1.02, win: 1.3 },
  tempest: { el: 34, zen: C(.008, .014, .026), hor: C(.045, .068, .092), glow: C(.08, .11, .15), sun: C(.55, .70, .90), I: 1.35, hemi: [0x3e5878, 0x0e141b, .7], env: .9, water: C(.003, .012, .020), sss: C(.008, .036, .045), amb: C(.16, .21, .28), cloud: .74, fog: .0050, night: 1, exp: 1.3, win: 1.5 }
});
const SHIP = [-17, 0, -46];
const SCENE = {
  nantucket: { p: 'winter', az: 196, amp: .7, a: 62, e: 3.5, d: 52, t: [-17, 9.5, -46], snd: { waves: .8, wind: .55 } },
  azores: { p: 'golden', az: 205, amp: .8, a: 78, e: 7, d: 54, t: [-17, 9.5, -46], snd: { waves: 1, wind: .35 } },
  carrol: { p: 'night', az: 16, amp: .45, a: 200, e: 4, d: 62, t: [-17, 9.5, -46], snd: { waves: .9, wind: .2 }, spout: [[91.7, 23.5, 1.9]] },
  cape: { p: 'gale', az: 214, amp: 2.0, a: 70, e: 4.5, d: 54, t: [-17, 9, -46], roll: 1, snd: { waves: 1, wind: 1 } },
  crozet: { p: 'mist', az: 226, amp: 1.05, a: 54, e: 5, d: 52, t: [-17, 9.5, -46], snd: { waves: .8, wind: .8 } },
  sunda: { p: 'golden', az: -27, amp: .5, a: 166, e: 5, d: 66, t: [-17, 9.5, -46], snd: { waves: .9, wind: .2 }, spout: [[126.2, -169.8, 1.3], [150.3, -153.0, 1.1], [151.0, -135.8, 1.5], [172.7, -122.4, 1.2], [178.7, -64.2, 1.4], [168.4, -47.5, 1.2], [181.0, -30.0, 1.5], [172.6, -3.4, 1.2]] },
  japan: { p: 'tempest', az: 215, amp: 2.3, a: 66, e: 5, d: 52, t: [-17, 11, -46], roll: 1.3, elmo: 1, snd: { waves: 1, wind: 1 } },
  line: { p: 'day', az: 172, amp: .8, a: 70, e: 2.6, d: 35, t: [4, 6.5, -11], ship: [-27, 0, -84], boat: [2.5, 0, 1.5], whale: 1, snd: { waves: 1, wind: .3 }, spout: [[-30.9, -141.5, 1.3]], after: 1 }
};

/* ───── 3D ───── */
let R, lit, scene, cam, B, W, P, Bo, wp = [], spouts = [], elmo, raw, sc = SCENE.nantucket, ready3d = false, tm = QS.has('t') ? +QS.get('t') : 8.6, dpr = 1, W0 = 1, H0 = 1, tier = 1, shift = 0, autoLow = 0;
const touchy = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820;
const pickTier = () => S.gfx === 'high' ? 0 : S.gfx === 'std' ? 1 : S.gfx === 'eco' ? 2 : touchy && small ? ((navigator.hardwareConcurrency || 8) <= 4 ? 2 : 1) : 0;
const maxDpr = () => S.gfx === 'eco' || tier === 2 ? 1 : Math.min(devicePixelRatio || 1, 1.5);
async function build() {
  try { R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { R = null; }
  if (!R) { root.classList.add('nogl'); $('fail').hidden = false; $('fail').firstElementChild.textContent = t('nogl'); return; }
  tier = pickTier(); dpr = maxDpr(); scene = new T.Scene(); cam = new T.PerspectiveCamera(42, 1, .3, 6000); lit = new Literary({ renderer: R, scene, camera: cam, tier });
  await lit.open('moby-dick'); lit.def.presets = ['golden', 'night', 'mist', 'day', 'winter', 'gale', 'tempest']; [W, P, Bo] = lit.assets;
  /* 모형이 스스로 붙인 숨기둥·꼬리 물방울·머리 물결: 고래가 나오는 구간에서만 켠다(스포일러 차단) */
  wp = lit.root.children.filter(o => o !== W && o !== P && o !== Bo && (o.isPoints || o.isGroup));
  B = new Breach({ whale: W, root: lit.root, tier }); B.on = onBreach;
  for (let i = 0; i < 8; i++) { const q = particles({ n: lit.ctx.n(220), kind: 'smoke', vel: [1.6, 7.6, -.5], vspread: [1.6, 2.6, 1.6], grav: [-.6, -4.2, 0], life: 2.5, s0: .5, s1: 3.1, a: .42, c0: [1.15, 1.2, 1.28], c1: [1, 1.05, 1.12], turb: .5, pulse: [7.5 + i * .83, 2.5, 0], seed: 20 + i }); q.visible = false; lit.root.add(q); spouts.push(q); }
  /* 세인트엘모의 불: 돛대 꼭대기와 활대 끝 */
  const E = []; [[10.2, 1.55, .07, [[10.35, 6.6], [16.65, 5], [20.8, 3.5]], 'm0'], [-1.2, 1.15, .03, [[10.55, 6.6], [17.2, 5], [21.7, 3.5]], 'm1'], [-11, 1.58, .07, [[9, 4.8], [14.3, 4], [17.6, 2.8]], 'm2']].forEach(([x, y0, rk, ys, m]) => { const o = P.out[m]; if (o) E.push([o[0], o[1] + .2, 0, 1.7, .60, .80, 1, .2]); for (const [y, h] of ys) for (const q of [-1, 1]) E.push([x + .5 - (y - y0) * rk + q * Math.sin(.22) * h * 1.12, y, q * Math.cos(.22) * h * 1.12, 1.15, .55, .77, 1, .35]); }); elmo = glows(E, 1.5); elmo.visible = false; P.add(elmo);
  raw = lit.inst.update; lit.inst.update = tick3; R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); ready3d = false; }); R.domElement.addEventListener('webglcontextrestored', () => location.reload());
  size(); ready3d = true; dress(S.cur, true);
  /* 첫 화면에 셰이더를 미리 굽는다: 솟구침이 시작될 때 끊기지 않게 */
  const keep = [W.visible, B.g.visible]; W.visible = B.g.visible = true; [B.c1.o, B.c2.o, B.fo.o, B.fo2.o].forEach(o => { o.visible = true; }); elmo.visible = spouts[0].visible = true; R.compile(scene, cam); [B.c1.o, B.c2.o, B.fo.o, B.fo2.o].forEach(o => { o.visible = false; }); [W.visible, B.g.visible] = keep; dress(S.cur, true);
}
/* 모형의 자리. 에셋이 정한 자리를 구간에 맞게 덮어쓴다 */
function tick3(now) {
  raw(now); const w = lit.world, whale = sc.whale && !B.active && S.night;
  if (B.active) { w.hull(0, B.cx || 0, B.cz || 0, B.yaw, 2.4, 2.4, 0); if (B.tail > 0 || B.nose < 0) w.hull(0, 0, 0, 0, 0, 0, 0); if (B.t > TIME.slam && B.t < TIME.slam + 3) w.hull(0, W.position.x, W.position.z, B.yaw, 11, 2.2, 0); w.hull(3, 0, 0, 0, 0, 0, 0); }
  else { W.visible = !!whale; if (!whale) { w.hull(0, 0, 0, 0, 0, 0, 0); w.hull(3, 0, 0, 0, 0, 0, 0); } }
  for (const o of wp) o.visible = !!whale; if (!Bo.visible) w.hull(2, 0, 0, 0, 0, 0, 0);
  for (const m of P.cur ? P.cur.children : []) if (m.material && m.material.name === 'sail') m.visible = !sc.elmo;   /* 119장: 태풍에 돛을 잃고 맨 돛대만 남는다 */
  if (sc.roll) { P.rotation.x += Math.sin(now * .62) * .055 * sc.roll; P.rotation.z += Math.sin(now * .47 + 1) * .035 * sc.roll; }
}
/* 구간의 옷을 입힌다 */
function dress(i, force) {
  if (!R) return; const id = S.night ? 'night' : LEGS[i].id, far = S.night && i === LAST; sc = S.night ? { p: 'night', az: far ? 118 : 236, amp: .42, a: 58, e: 6, d: far ? 50 : 60, t: far ? [-2, 5, -18] : [-18, 8.5, -47], whale: far ? 1 : 0, ship: far ? [-32, 0, -92] : null, snd: { waves: 1, wind: .35 } } : SCENE[id];
  const sh = sc.ship || SHIP; P.userData.home = new T.Vector3(...sh); P.position.set(...sh); Bo.visible = !!sc.boat; if (sc.boat) { Bo.userData.home = new T.Vector3(...sc.boat); Bo.position.set(...sc.boat); }
  W.userData.home.set(0, .55, far ? -14 : 0); W.position.set(0, .55, far ? -14 : 0); W.userData.yaw = far ? -.42 : 0; W.visible = !!sc.whale && S.night; W.quaternion.identity();
  const f = sc.whale && !S.night ? [4, 3, -10] : sh; lit.def.world[sc.p] = { az: sc.az, amp: sc.amp, focus: [f[0], f[1] + 4, f[2]], R: sc.whale ? 34 : 27, wet: 1.1 + sc.amp * .4, op: sc.p === 'day' ? .86 : .96 }; lit.preset(sc.p);
  spouts.forEach((q, k) => { const s = sc.spout && sc.spout[k]; q.visible = !!s && !sc.after; if (s) { q.userData.u.uO.value.set(s[0], .2, s[1]); const g = s[2]; q.userData.u.uV.value.set(1.6, 7.6 * g, -.5); q.userData.u.uS.value.set(.7 * g, 4.2 * g); q.userData.u.uL.value = 2.5; } }); elmo.visible = !!sc.elmo;
  Object.assign(O, { a: 0, e: 0, z: 1, va: 0, ve: 0, t0: clock }); camT.set(...sc.t); if (force) place(0); snd.levels(sc.snd);
}

/* ───── 카메라 ───── 자동 카메라에 사용자가 끈 만큼(a, e)과 배율(z)을 더한다 */
const O = { a: 0, e: 0, z: 1, va: 0, ve: 0, t0: 0, sh: 0 }, camT = new T.Vector3(), V = new T.Vector3(); let clock = 0;
function place(dt) {
  const s = clock - O.t0, asp = W0 / H0, tall = asp < 1; cam.fov = tall ? 50 : asp > 1.9 ? 30 : 36; let a = sc.a, e = sc.e, D = sc.d * (tall ? sc.whale ? 1.16 : 1.3 : 1), ty = sc.t[1], tx = sc.t[0], tz = sc.t[2];
  if (S.night) { a += calm ? 0 : s * .42; D *= 1 + .05 * Math.sin(s * .05); e += 1.6 * Math.sin(s * .037); }
  else if (!calm) { a += 7 * Math.sin(s * .07) ; D *= 1 + .05 * Math.sin(s * .09) + .10 * Math.exp(-s * .5); }
  if (sc.whale && !S.night) { const b = B.active ? B.t : -9, follow = b > -1 && b < 11 ? sm(-1, 2.2, b) * sm(11, 6.4, b) : 0; ty = mix(tall ? 5.2 : 4.6, clamp(W.position.y * .7 + 2.6, 3.4, tall ? 9 : 8), follow); tx = mix(tx, W.position.x + 1.5 * sm(3, 5, b), follow); tz = mix(tz, W.position.z, follow); D *= 1 + .12 * sm(3.2, 5.6, b) * follow; if (!tall) D *= asp > 1.9 ? 1.18 : 1.05; }
  a += O.a; e = clamp(e + O.e, .6, 62); D *= O.z; const k = dt && !calm ? 1 - Math.exp(-dt * 2.6) : 1; camT.lerp(V.set(tx, ty, tz), k); const A = a * Math.PI / 180, E = e * Math.PI / 180, c = Math.cos(E); cam.position.set(camT.x + Math.cos(A) * c * D, camT.y + Math.sin(E) * D, camT.z + Math.sin(A) * c * D);
  const sea = wave(cam.position.x, cam.position.z, tm)[0]; cam.position.y = Math.max(cam.position.y, sea + 1.25); if (sc.amp > 1.5 && !calm) cam.position.y += sea * .25; cam.lookAt(camT); if (sc.roll && !calm) cam.rotateZ(Math.sin(tm * .5) * .018 * sc.roll); if (O.sh > .001 && !calm) { cam.position.x += Math.sin(clock * 41) * O.sh; cam.position.y += Math.sin(clock * 53) * O.sh; }
}
function size() { if (!R) return; W0 = innerWidth; H0 = innerHeight; R.setPixelRatio(dpr); R.setSize(W0, H0, false); cam.aspect = W0 / H0; cam.updateProjectionMatrix(); }
/* 지도 상자에 가리지 않게 그림의 가운데를 옮긴다 */
function seatView(k) { const dock = $('dock').getBoundingClientRect(), wide = dock.width < innerWidth * .65, up = S.idle || CLEAN || S.night && innerWidth >= 700 ? 0 : 1, y = wide ? 0 : up * (H0 - dock.top) * .46, x = wide && !S.night ? -up * (dock.right) * .42 : 0; shift = [mix(shift[0] || 0, x, k), mix(shift[1] || 0, y, k)]; const q = shift; cam.setViewOffset(W0, H0, Math.round(q[0]), Math.round(q[1]), W0, H0); cam.updateProjectionMatrix(); }

/* ───── 솟구침 ───── */
function onBreach(k) { snd.hit(k); if (k === 'burst') { line(1, true); O.sh = .05; } if (k === 'slam') { O.sh = .16; setTimeout(() => { if (S.cur === LAST && !S.night && B.t > TIME.slam) line(2, true); }, 900); } if (k === 'end') { spouts[0].visible = true; line(3, true); wake(); $('again').hidden = false; if (S.playing) setTimeout(() => { if (S.cur === LAST) setPlay(false); }, 3000); } }
let bT = 0;
function breach(wait) { clearTimeout(bT); if (!R || S.cur !== LAST || S.night) return; $('again').hidden = true; line(0, true);
  if (calm) { B.play(); for (let i = 0; i < 200 && B.t < 2.9; i++) { B.step(1 / 30, tm); } line(1, true); $('again').hidden = true; return; }
  bT = setTimeout(() => { if (S.cur !== LAST || S.night) return; rest(true); spouts[0].visible = false; B.play(); }, wait); }

/* ───── 구간 ───── */
const secs = s => Math.max(4.2, /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(s) ? 2.1 + s.length * .135 : 2.1 + s.length * .058);
function line(i, now) { const c = LEGS[S.cur].c; S.line = clamp(i, 0, c.length - 1); S.lineT = 0; const e = $('capT'), s = S.started || CLEAN ? c[S.line][li] : ''; if (now || calm) { e.textContent = s; e.classList.remove('out'); return; } e.classList.add('out'); setTimeout(() => { e.textContent = LEGS[S.cur].c[S.line][li]; e.classList.remove('out'); }, 260); }
let veilT = 0;
function enter(i, o = {}) {
  i = clamp(i, 0, LAST); if (i > S.open) S.open = i; const ch = i !== S.cur || o.force; S.cur = i; S.goal = i; if (o.jump) { S.at = i; S.fog = S.open; chart(true); } info(); slide(); if (!ch) { return; } clearTimeout(bT); clearTimeout(veilT); B && B.stop(); snd.duck(false); $('again').hidden = true; line(0, o.jump); wake();
  const go = () => { dress(i); if (i === LAST && !S.night) breach(o.wait ?? 1900); $('veil').classList.remove('on'); }; if (o.jump || calm || !R) go(); else { $('veil').classList.add('on'); veilT = setTimeout(go, 430); }
}
function advance() { const c = LEGS[S.cur].c; if (S.cur === LAST) return; if (S.line < c.length - 1) line(S.line + 1); else enter(S.cur + 1); }
function setPlay(v) { S.playing = v; const b = $('play'); b.dataset.on = v ? '1' : '0'; b.setAttribute('aria-label', t(v ? 'pause' : 'play')); b.title = t(v ? 'pause' : 'play'); if (v) { if (S.cur === LAST && !B?.active && S.line >= 3) breach(600); } wake(); }
/* 소리 문지기가 화면을 벗어날 때 부른다 */
window.USANNOTE_WORK = { playing: () => S.playing, pause: () => setPlay(false) };

/* ───── 저절로 숨기 ───── 시간은 assets/hud-config.json */
let fade = 5000, idleT = 0; if (!IN) fetch('../assets/hud-config.json').then(r => r.json()).then(c => { if (c.fadeOutMs >= 1000) fade = c.fadeOutMs; }).catch(() => {});
const panelOpen = () => !!d.querySelector('.usn-gear.is-open') || !$('basis').hidden;
function rest(force) { clearTimeout(idleT); if (CLEAN || !S.started) return; if (!force && (!(S.playing || S.night) || drag || panelOpen() || $('dock').contains(d.activeElement) && d.activeElement.matches(':focus-visible'))) { idleT = setTimeout(rest, 1500); return; } S.idle = true; root.classList.add('unh-idle'); }
function wake() { S.idle = false; root.classList.remove('unh-idle'); clearTimeout(idleT); idleT = setTimeout(rest, fade); }

/* ───── 슬라이더 ───── 한 번 끌 때 한 구간만 더 열린다 */
let drag = null; const pos = v => v / LAST * 100;
function slide() { const s = $('sl'), v = drag ? drag.v : S.at; $('fi').style.width = pos(v) + '%'; $('kn').style.left = pos(v) + '%'; s.setAttribute('aria-valuenow', Math.round(v) + 1); const k = clamp(Math.round(v), 0, LAST); s.setAttribute('aria-valuetext', `${t('ofN', { n: k + 1, m: N })}, ${k <= S.open ? LEGS[k].n[li] : t('fogged')}`); [...$('tk').children].forEach((e, i) => { e.className = (i <= S.open ? LEGS[i].badge + ' on' : ''); e.style.setProperty('--c', ''); if (i <= S.open) e.style.setProperty('--c', `var(--${LEGS[i].badge})`); }); }
const reach = () => Math.min(LAST, S.open + 1);
function tip(k) { $('tip').textContent = k ? t(k) : `${t('ofN', { n: S.cur + 1, m: N })}` + (S.open < LAST && S.cur === S.open ? ` · ${t('hintDrag')}` : ''); }
function sliderInput() {
  const s = $('sl'), at = e => { const r = s.getBoundingClientRect(); return (e.clientX - r.left) / r.width * LAST; };
  s.addEventListener('pointerdown', e => { if (e.button > 0) return; try { s.setPointerCapture(e.pointerId); } catch (x) {} drag = { id: e.pointerId, top: reach(), v: S.at }; move(e); wake(); e.preventDefault(); s.focus({ preventScroll: true }); });
  function move(e) { if (!drag || e.pointerId !== drag.id) return; const v = at(e); drag.v = clamp(v, 0, drag.top); tip(v > drag.top + .25 && drag.top < LAST ? 'hintLock' : ''); S.goal = null; S.at = drag.v; S.fog = Math.max(S.fog, drag.v); slide(); }
  s.addEventListener('pointermove', move);
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const v = drag.v; drag = null; let k = Math.round(v); if (v > S.cur && v < S.cur + 1 && v > S.cur + .3) k = S.cur + 1; if (v > S.open && k > S.open && v - S.open < .3) k = S.open; enter(k); S.fog = Math.min(S.fog, Math.max(S.open, k)); tip(); wake(); };
  s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  s.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { const n = S.cur + k; if (n > reach()) tip('hintLock'); else enter(n); } else if (e.key === 'Home') enter(0); else if (e.key === 'End') enter(S.open); else return; e.preventDefault(); wake(); });
}

/* ───── 지도 ───── */
const fog = new FogMap($('map'), calm); fog.label = i => LEGS[i].n[li]; let chartT = 0;
function chart(snap) { fog.font = getComputedStyle(d.body).fontFamily; fog.draw(clock || tm, S.at, S.fog, S.cur, snap); }

/* ───── 글 ───── */
const ICON = { real: '<svg class="bi" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4.500" fill="currentColor" stroke="none"/></svg>', est: '<svg class="bi" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke-width="1.900" stroke-dasharray="2.600 2.600"/></svg>', imag: '<svg class="bi" viewBox="0 0 14 14" aria-hidden="true"><path fill="currentColor" stroke="none" d="M7 0l1.800 5.200L14 7 8.800 8.800 7 14 5.200 8.800 0 7l5.200-1.800z"/></svg>' };
const el = (tag, cls, s) => { const e = d.createElement(tag); if (cls) e.className = cls; if (s != null) e.textContent = s; return e; };
function info() { const L = LEGS[S.cur], b = $('badge'); b.className = L.badge; b.innerHTML = ICON[L.badge]; b.append(BADGE[L.badge].n[li]); b.setAttribute('aria-label', `${BADGE[L.badge].n[li]}. ${t('basis')}`); $('leg').firstElementChild.textContent = L.n[li]; $('leg').lastElementChild.textContent = `${L.t[li]} · ${t('chap', { n: L.ch })}`; $('map').setAttribute('aria-label', `${t('map')}: ${LEGS.slice(0, S.open + 1).map(x => `${x.n[li]} (${BADGE[x.badge].n[li]})`).join(', ')}`); tip(); }
function basis() { const L = LEGS[S.cur], B0 = $('bB'); $('bT').textContent = t('basis'); B0.replaceChildren(el('p', '', L.b[li])); const dl = el('dl'); for (const k of ['real', 'est', 'imag']) { const q = el('dt', k); q.innerHTML = ICON[k]; q.append(BADGE[k].n[li]); dl.append(q, el('dd', '', BADGE[k].d[li])); } B0.append(dl); $('basis').hidden = false; $('bX').focus({ preventScroll: true }); }
function words() {
  d.title = `${t('title')} — ${li ? 'Usan Note' : '우산노트'}`; $('h1').textContent = li === 0 ? '『모비 딕』' : li === 1 ? t('title') : li === 2 ? '『白鯨』' : li === 3 ? '《白鯨記》' : '《白鲸》'; $('sub').textContent = t('by'); $('home').setAttribute('aria-label', t('home')); $('home').title = t('home'); if (IN) { $('home').href = 'https://usannote.com/'; $('home').target = '_blank'; $('home').rel = 'noopener noreferrer'; }
  $('gl').setAttribute('aria-label', t('scene')); $('sl').setAttribute('aria-label', t('slider')); $('lead').textContent = t('lead'); $('go').textContent = t('start'); $('goN').textContent = t('night'); $('again').lastElementChild.textContent = t('again'); $('again').setAttribute('aria-label', t('again')); $('bX').setAttribute('aria-label', t('close')); $('ambSw').setAttribute('aria-label', t('sound')); $('ambSw').title = t('sound'); $('wake').textContent = t('slept');
  $('nT').textContent = t('night'); $('brL').textContent = t('bright'); $('tmL').textContent = t('timer'); $('nX').textContent = t('exitN'); if (!$('fail').hidden) $('fail').firstElementChild.textContent = t('nogl');
  $('play').setAttribute('aria-label', t(S.playing ? 'pause' : 'play')); $('play').title = t(S.playing ? 'pause' : 'play'); info(); slide(); nightUI(); if (S.started || CLEAN) line(S.line, true); if (!$('basis').hidden) basis();
}
function setLang(l) { lang = l; li = LANGS.indexOf(l); root.lang = l; store('usan_lang', l); if (!IN) { const q = new URLSearchParams(location.search); q.set('lang', l); try { history.replaceState(history.state, '', `${location.pathname}?${q}${location.hash}`); } catch (e) {} } words(); panel(); chart(true); }

/* ───── 소리 단추 ───── */
function soundUI() { $('ambSw').setAttribute('aria-checked', String(snd.on)); } snd.listen(k => { soundUI(); if (k === 'sleepend') asleep(); });
$('ambSw').onclick = () => { if (snd.on) snd.stop(); else { if (S.night) snd.night = true; snd.start().then(ok => { if (!ok && snd.fail) $('tip').textContent = t('soundNo'); soundUI(); }); } soundUI(); };

/* ───── 밤의 서재 ───── 밝기 25~40%, 15~60분 */
let endAt = 0;
function setNight(v, press) {
  if (S.night === v) return; S.night = v; root.classList.toggle('night', v); $('nbox').hidden = !v; clearTimeout(bT); B && B.stop(); if (v) { S.started = true; root.classList.remove('pre'); setPlay(false); }
  if (v) { if (press && !snd.on) { snd.make(); if (snd.m) snd.m._setMode('night'); snd.night = true; snd.start(); } snd.setNight(true, S.mins); endAt = performance.now() + S.mins * 60e3; } else { snd.setNight(false); endAt = 0; }
  dimmer(); $('veil').classList.add('on'); setTimeout(() => { dress(S.cur); $('veil').classList.remove('on'); if (!v) { if (S.cur === LAST) breach(1600); line(S.line, true); } }, calm ? 0 : 430); nightUI(); panel(); wake(); soundUI(); lock(v); setTimeout(chart, 30, true);
}
function dimmer() { const left = endAt ? (endAt - performance.now()) / (S.mins * 60e3) : 1, k = S.night ? S.bright / 100 * clamp(left * 3, .06, 1) : 1; $('dim').style.opacity = (1 - k).toFixed(3); }
function nightUI() { $('br').value = S.bright; $('brV').textContent = S.bright + '%'; $('br').setAttribute('aria-valuetext', S.bright + '%'); $('tm').replaceChildren(...[15, 30, 45, 60].map(m => { const b = el('button', '', t('min', { n: m })); b.type = 'button'; b.setAttribute('aria-pressed', String(m === S.mins)); b.onclick = () => { S.mins = m; endAt = performance.now() + m * 60e3; snd.sleep(m); nightUI(); dimmer(); wake(); }; return b; })); leftUI(); }
function leftUI() { if (!endAt) return; const s = Math.max(0, Math.ceil((endAt - performance.now()) / 1000)); $('nL').textContent = t('left', { t: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }); }
function asleep() { if (!S.night || S.asleep) return; S.asleep = true; snd.stop(); endAt = 0; $('wake').hidden = false; lock(false); }
$('wake').onclick = () => { S.asleep = false; $('wake').hidden = true; endAt = performance.now() + S.mins * 60e3; snd.night = true; snd.start(); snd.setNight(true, S.mins); dimmer(); nightUI(); wake(); last = performance.now(); lock(true); };
$('br').oninput = e => { S.bright = clamp(+e.target.value, 25, 40); $('brV').textContent = S.bright + '%'; $('br').setAttribute('aria-valuetext', S.bright + '%'); dimmer(); wake(); }; $('nX').onclick = () => setNight(false);
let lk = null; async function lock(v) { try { if (v && navigator.wakeLock) lk = await navigator.wakeLock.request('screen'); else if (!v && lk) { lk.release(); lk = null; } } catch (e) {} }

/* ───── ⚙ 패널(공용 USN_GEAR) ───── */
let pan, hud;
function gear() { if (CLEAN || !window.USN_GEAR || pan) return; pan = el('div', 'md-pan'); panel(); hud = window.USN_GEAR({ host: d.body, panel: pan, outside: true, find: !IN }); hud.show(); }
function panel() {
  if (!pan) return; pan.textContent = ''; const row = c => { const r = el('div', 'md-row' + (c ? ' ' + c : '')); pan.append(r); return r; }, bold = (s, q) => { const x = el('div'); x.append(el('b', '', s)); if (q) x.append(el('small', '', q)); return x; };
  const sw = (id, s, q, on, f) => { const r = row(), b = el('button', 'md-sw'); b.type = 'button'; b.id = id; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-label', s); b.onclick = f; r.append(bold(s, q), b); };
  const seg = (s, L, on, f) => { const r = row('md-col'), q = el('div', 'md-seg'); r.append(bold(s), q); L.forEach(([k, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(k === on)); if (LANGS.includes(k)) b.lang = k; b.onclick = () => f(k); q.append(b); }); };
  if (R !== null) sw('nightSw', t('night'), t('nightS'), S.night, () => { setNight(!S.night, true); hud && hud.fold(); });
  sw('guardSw', t('guard'), t('guardS'), S.guard, () => { S.guard = !S.guard; S.open = S.guard ? S.cur : LAST; S.fog = S.open; info(); slide(); panel(); chart(true); });
  const r = row(); r.append(bold(t('voice')), el('em', '', t('voiceS')));
  const go = el('button', 'md-go', t('basis')); go.type = 'button'; go.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'); go.onclick = () => { hud && hud.fold(); basis(); }; pan.append(go);
  const cs = row(), st = el('div', 'md-step'), kk = () => capK, step = v => { if (window.USN_CAP) window.USN_CAP.all(clamp(Math.round((kk() + v) * 10) / 10, .7, 2)); else setCap(clamp(Math.round((kk() + v) * 10) / 10, .7, 2)); panel(); }; [['−', -.1], [Math.round(capK * 100) + '%', 0], ['+', .1]].forEach(([s, v]) => { if (!v) { st.append(el('span', '', s)); return; } const b = el('button', '', s); b.type = 'button'; b.setAttribute('aria-label', `${t('capS')} ${s}`); b.onclick = () => step(v); st.append(b); }); cs.append(bold(t('capS')), st);
  if (R) seg(t('gfx'), [['auto', t('auto')], ['high', t('high')], ['std', t('std')], ['eco', t('eco')]], S.gfx, g => { S.gfx = g; autoLow = 0; const k = pickTier(); lit.bias = k; dpr = S.gfx === 'high' || S.gfx === 'auto' ? Math.min(devicePixelRatio || 1, 1.5) : S.gfx === 'std' ? Math.min(devicePixelRatio || 1, 1.25) : 1; size(); lit.level(); panel(); });
  if (IN || S.perf) sw('perfSw', t('perf'), '', S.perf, () => { S.perf = !S.perf; perf(); panel(); });
  seg(t('lang'), LANGS.map((l, i) => [l, LANG_NAMES[i]]), lang, setLang);
}

/* ───── 자막 상자를 공용 자막 도구(usn-caption.js, 규격 S33)에 잇는다 ───── */
let capK = 1; function setCap(k) { capK = k; root.style.setProperty('--ck', k); }
if (!CLEAN && !window.MuseumHud) { window.MuseumHud = { strip: { el: $('cap'), on: () => !!$('capT').textContent && !S.night, free: v => $('cap').classList.toggle('free', !!v), size: k => { if (k !== capK) { setCap(k); panel(); } } } }; if (!window.USN_CAP && !IN) { const s = d.createElement('script'); s.src = '../assets/shell/usn-caption.js?v=1.0'; d.head.append(s); } else if (IN && window.MOBY_CAPTION) window.MOBY_CAPTION(); }

/* ───── 입력 ───── */
function input() {
  const c = $('gl'), p = new Map(); let pin = 0, moved = false;
  c.addEventListener('pointerdown', e => { if (e.button > 0) return; p.set(e.pointerId, [e.clientX, e.clientY]); moved = false; try { c.setPointerCapture(e.pointerId); } catch (x) {} c.classList.add('drag'); });
  c.addEventListener('pointermove', e => { const q = p.get(e.pointerId); if (!q) return; const x = e.clientX - q[0], y = e.clientY - q[1]; if (!moved && Math.hypot(x, y) < 5) return; moved = true; p.set(e.pointerId, [e.clientX, e.clientY]); if (p.size === 1) { const k = 150 / Math.max(320, Math.min(W0, H0)); O.va = x * k; O.ve = y * k * .6; O.a += O.va; O.e += O.ve; } else { const [a, b] = [...p.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) O.z = clamp(O.z * pin / l, .45, 2.5); pin = l; } });
  const up = e => { if (!p.delete(e.pointerId)) return; pin = 0; if (!p.size) c.classList.remove('drag'); if (e.type === 'pointerup' && !moved && !p.size) { if (S.idle) wake(); else if (S.night || S.playing) rest(true); } else if (moved && !S.idle) wake(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); O.z = clamp(O.z * Math.exp(e.deltaY * .0011), .45, 2.5); }, { passive: false }); c.addEventListener('dblclick', () => { O.a = O.e = 0; O.z = 1; });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (k) { O.a += k[0]; O.e += k[1]; } else if (e.key === '+' || e.key === '=') O.z = clamp(O.z * .9, .45, 2.5); else if (e.key === '-') O.z = clamp(O.z * 1.1, .45, 2.5); else return; e.preventDefault(); });
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.code === 'KeyL') setNight(!S.night, true); else if (e.code === 'Space' && !/^(BUTTON|A)$/.test(e.target.tagName) && S.started && !S.night) { setPlay(!S.playing); e.preventDefault(); } else if (e.key === 'Escape' && !$('basis').hidden) $('basis').hidden = true; else if (e.key === 'Tab') wake(); });
  $('play').onclick = () => setPlay(!S.playing); $('badge').onclick = basis; $('bX').onclick = () => { $('basis').hidden = true; }; $('basis').addEventListener('click', e => { if (e.target === $('basis')) { const r = $('basis').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('basis').hidden = true; } });
  addEventListener('pointerdown', e => { if (!$('basis').hidden && !$('basis').contains(e.target)) { $('basis').hidden = true; } });
  $('again').onclick = () => breach(300); $('cap').onclick = () => { if (!(window.USN_CAP && window.USN_CAP.busy())) advance(); }; $('dock').addEventListener('pointerdown', () => wake());
  $('go').onclick = () => { snd.start().then(soundUI); begin(); setPlay(true); }; $('goN').onclick = () => setNight(true, true); sliderInput();
  for (let i = 0; i < N; i++) { const k = el('i'); k.style.left = pos(i) + '%'; $('tk').append(k); }
  addEventListener('resize', () => { size(); chart(true); }); new ResizeObserver(() => root.style.setProperty('--dk', $('dock').offsetHeight + 'px')).observe($('dock'));
}
function begin() { S.started = true; root.classList.remove('pre'); line(0, true); chart(true); wake(); }

/* ───── 그리기 ───── 느리면 배율 → 모형 단계 순으로 낮춘다 */
let last = 0, skip = 0, leftT = 0, F = { n: 0, ms: 0, js: 0, g: [], at: 0, warm: -12, txt: {} };
function frame(dt) {
  clock += dt; if (!calm && !QS.has('freeze')) tm += dt; if (!S.playing && !drag) { /* 멈춘 동안에도 바다는 흐른다 */ }
  if (S.playing && S.cur !== LAST && !S.night && !drag) { S.lineT += dt; if (S.lineT > secs(LEGS[S.cur].c[S.line][li]) + (S.line === LEGS[S.cur].c.length - 1 ? 1 : 0)) advance(); }
  if (!drag && S.goal != null && Math.abs(S.at - S.goal) > .0005) { const k = calm ? 1 : 1 - Math.exp(-dt * 2.4); S.at = mix(S.at, S.goal, k); if (Math.abs(S.at - S.goal) < .004) S.at = S.goal; slide(); } const f = Math.max(drag ? S.at : 0, S.open); S.fog = calm ? f : mix(S.fog, f, 1 - Math.exp(-dt * 2));
  if (!O.sh) O.sh = 0; O.sh *= Math.exp(-dt * 2.3); if (!drag) { O.a += O.va * .9; O.e += O.ve * .9; O.va *= .9; O.ve *= .9; O.a = clamp(O.a, -400, 400); O.e = clamp(O.e, -20, 60); }
  if (ready3d) { if (B.active && !calm) B.step(dt, tm); place(dt); seatView(dt ? 1 - Math.exp(-dt * 3.5) : 1); R.info.reset(); lit.update(tm, H0 * dpr); if (B.active) B.place(B.t, W); R.render(scene, cam); }
}
function loop(now) {
  requestAnimationFrame(loop); const rawMs = now - last, dt = Math.min(.05, rawMs / 1000 || 0); if (S.asleep || S.still || d.hidden) { last = now; return; } if (S.night && !skip) { skip = 1; return; } skip = 0; last = now; const a = performance.now(); frame(S.night ? Math.min(.07, rawMs / 1000) : dt); const js = performance.now() - a;
  if (now - chartT > (calm ? 250 : S.idle ? 1e9 : 66) || drag) { chartT = now; if (!S.idle && !S.night && !CLEAN) chart(); } if (S.night && now - leftT > 1000) { leftT = now; leftUI(); dimmer(); if (endAt && now > endAt) asleep(); } if (note) { const on = !S.night && !root.classList.contains('usl'); note.place(on); note.el.style.opacity = on && note.el.offsetTop > $('top').offsetHeight ? '' : 0;   /* 머리글 아래에 다 내려앉은 뒤에 보인다 */ }
  if (++F.warm > 0 && rawMs < 1500) { F.n++; F.ms += rawMs; F.js += js; F.g.push(rawMs); if (F.ms > 1000) { const m = F.ms / F.n, g = F.g.sort((x, y) => x - y); F.txt = { fps: 1000 / m, ms: m, p95: g[Math.floor(g.length * .95)], js: F.js / F.n }; F.n = F.ms = F.js = 0; F.g = []; if (S.gfx === 'auto' && !S.night && ready3d && m > 21 && !QS.has('gfx')) { if (dpr > 1) { dpr = Math.max(1, dpr - .25); size(); autoLow++; } else if (lit.bias < 2) { lit.bias++; lit.level(); autoLow++; } F.warm = -25; } perf(); } }
}
function perf() { const e = $('perf'); e.hidden = !S.perf || CLEAN; if (e.hidden || !R) return; const i = R.info, f = F.txt, m = performance.memory, a = snd.m ? snd.m.state() : null; e.textContent = [`fps    ${f.fps ? f.fps.toFixed(0) : '–'}   ${f.ms ? f.ms.toFixed(1) : '–'} ms (p95 ${f.p95 ? f.p95.toFixed(1) : '–'})`, `script ${f.js ? f.js.toFixed(1) : '–'} ms`, `draw   ${i.render.calls}   tri ${i.render.triangles.toLocaleString('en-US')}`, `geo    ${i.memory.geometries}   tex ${i.memory.textures}`, `size   ${Math.round(W0 * dpr)}×${Math.round(H0 * dpr)} @${dpr.toFixed(2)}`, `tier   ${tier}   lod ${lit.assets.filter(x => x.visible).map(x => x.level).join('/')}   auto ${autoLow}`, `load   ${loadMs} ms` + (m ? `   heap ${Math.round(m.usedJSHeapSize / 1048576)} MB` : ''), `audio  ${a ? `${a.context} duck ${a.duckNowDb.toFixed(1)} dB` : 'off'}`].join('\n'); }

/* ───── 시작 ───── */
let note = null, loadMs = 0; shift = [0, 0];
(async () => {
  const q0 = +(QS.get('scene') || (/^leg-([1-8])$/.exec(HASH) || [])[1] || 0); S.at = S.goal = 0; if (q0 >= 1 && q0 <= N) { S.cur = S.open = S.at = S.goal = S.fog = q0 - 1; S.started = true; } else if (!CLEAN) root.classList.add('pre'); else S.started = true;
  input(); words(); gear(); const u = d.querySelector('.usn-wm .usn-umb'); d.querySelector('.usn-wm').style.fontSize = (innerWidth >= 900 ? 15 : 13) + 'px'; if (window.UsanLogoLive) window.UsanLogoLive.mount(u, { bare: true });
  try { await build(); } catch (e) { console.error(e); root.classList.add('nogl'); $('fail').hidden = false; $('fail').firstElementChild.textContent = t('nogl'); R = null; }
  if (window.USN_NOTE && R && !CLEAN) { note = window.USN_NOTE(d.body); note.el.style.opacity = 0; } panel(); chart(true); loadMs = Math.round(performance.now() - T0); perf();
  if (ready3d) { place(0); seatView(1); frame(0); } root.classList.add('ready'); requestAnimationFrame(loop); if (S.started) { line(0, true); wake(); } if (QS.get('night') === '1') setNight(true); else if (S.started && S.cur === LAST && !QS.has('hold')) breach(1400);
})();

/* 검사와 촬영용 */
window.MOBY = { S, snd, O, enter, setPlay, setNight, setLang, breach, wake, rest, LEGS, reach, along, fog, TIME, get B() { return B; }, get R() { return R; }, get cam() { return cam; }, get lit() { return lit; }, perf: () => F.txt, dpr: () => dpr, clock: () => clock,
  /* 솟구침의 어느 순간으로 간다(초) */
  shot(at) { clearTimeout(bT); B.play(); while (B.active && B.t < at) { B.step(1 / 60, tm); tm += 1 / 60; clock += 1 / 60; place(1 / 60); } }, endIn(s) { endAt = performance.now() + s * 1000; } };
