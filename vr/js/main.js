/* One Earth VR v1.2 (2027-01-02) — 독립 실험 페이지. vr/ 밖의 파일은 읽기만 한다
   세 가지 보기   flat  PC · 휴대폰 화면(끌기 · 자이로 360도)   → view2d.js 의 flatCam
                  box   휴대폰을 눈에 대고 보는 좌우 스테레오    → view2d.js 의 boxCam + StereoCamera
                  xr    WebXR 헤드셋                            → comfort.js 의 vrCam(헤드셋만 움직인다)
   주소   ?scene=1~3  ?lang=ko|en|ja|zh-TW|zh-CN  ?clean=1(조작 요소 없는 촬영 화면)  ?q=low|high(그래픽) */
import * as THREE from 'three';
import { clamp, dispose } from './kit.js';
import { EYE, COMFORT, Rig, Veil, Aim, floorAt, trace } from './comfort.js';
import { View2D } from './view2d.js';
import { Panel, Pad, Gaze, INK, wrap } from './panel.js';
import { Narration } from './narration.js';
import { Ambience, SLEEP } from './ambience.js';
import { LANGS, T, lang, setLang, guess } from './i18n.js';
import { build as colosseum } from './scenes/colosseum.js';
import { build as normandy } from './scenes/normandy.js';
import { build as stardust } from './scenes/stardust.js';

const $ = id => document.getElementById(id), QS = new URLSearchParams(location.search), BUILD = { colosseum, normandy, stardust }, IDS = Object.keys(BUILD), HOME = new URL('../', import.meta.url).href;
const headset = /OculusBrowser|Quest|PicoBrowser|Wolvic/i.test(navigator.userAgent), low = QS.get('q') ? QS.get('q') === 'low' : headset || View2D.coarse() || (navigator.deviceMemory || 8) < 4;
if (QS.get('clean') === '1') document.documentElement.classList.add('clean');
setLang(guess());

/* ── 그리는 틀 ── */
const canvas = $('gl'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.documentElement.classList.add('nogl'); $('load').className = 'bad'; $('load').querySelector('span').textContent = T('noGL'); await new Promise(() => {}); /* 3D 를 그릴 수 없으면 안내만 남기고 여기서 멈춘다 */ }
let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.xr.enabled = true; renderer.xr.setFoveation(1);
const scene = new THREE.Scene(), rig = new Rig(scene), view = new View2D(scene, canvas), veil = new Veil(), aim = new Aim(scene), gaze = new Gaze();
const ui = new THREE.Group(); scene.add(ui);
let W = 1, H = 1, mode = 'flat', cur = null, id = null, pads = [], busy = false, clock = 0, token = 0, hover = null;
const narr = new Narration(HOME, HOME + 'data/narration.json?v=1.0'), amb = new Ambience();

function size() { if (renderer.xr.isPresenting) return; W = window.innerWidth; H = window.innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
window.addEventListener('resize', size); size();

/* 안개 색은 화면에 나가는 색이므로 하늘 아래쪽 색에 같은 색조 곡선(ACES)을 미리 적용한다 */
function aces(c, exp) { const k = exp / .6, r = c.r * k, g = c.g * k, b = c.b * k, f = v => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081), x = f(.59719 * r + .35458 * g + .04823 * b), y = f(.07600 * r + .90834 * g + .01566 * b), z = f(.02840 * r + .13383 * g + .83777 * b); return c.setRGB(clamp(1.60475 * x - .53108 * y - .07367 * z, 0, 1), clamp(-.10208 * x + 1.10813 * y - .00605 * z, 0, 1), clamp(-.00327 * x - .07276 * y + 1.07602 * z, 0, 1)); }

/* ── 장면 ── */
async function go(next, first) {
  if (next === id && cur) return; const my = ++token; narr.stop(); mark(next); busy = true; aim.hide(); $('tip').hidden = true;
  await veil.to(1, first ? 0 : .22); if (my !== token) return; $('load').className = 'on'; $('load').querySelector('span').textContent = T('loading'); await new Promise(ok => setTimeout(ok, 30));
  let s; try { s = await BUILD[next]({ low }); } catch (e) { if (my !== token) return; busy = false; $('load').className = 'bad'; $('load').querySelector('span').textContent = T('fail'); mark(id = null); console.warn('One Earth VR:', e && e.message); return; }
  if (my !== token) { dispose(s.group); return; }
  if (cur) { scene.remove(cur.group); dispose(cur.group); } pads.forEach(p => p.dispose());
  cur = s; id = next; scene.add(s.group); scene.fog = s.fog; renderer.toneMappingExposure = s.exposure; if (s.fog) aces(s.fog.color, s.exposure); s.sky = s.group.children.find(o => o.userData.sky);
  pads = s.pads.map(p => new Pad(scene, p)); names(); const p = s.pads[0]; stand(p.p, p.yaw, p.pitch); s.update && s.update(clock);
  try { await renderer.compileAsync(scene, view.flatCam); } catch (e) {} if (my !== token) return;
  renderer.shadowMap.needsUpdate = true; narr.set(id, lang()); amb.to(id); label(); link(); $('load').className = ''; busy = false; slow = 0; frames = -20; amb.bake(); if (panelsOn()) { seat(menu); } veil.to(guide.on ? .62 : 0, .6); if (first && mode === 'flat') setTimeout(() => { if (mode === 'flat' && !narr.on && !amb.on) tip(T('hint'), 5200); }, 700);
}
const P0 = new THREE.Vector3();
function stand(p, yaw, pitch) { P0.fromArray(p); if (mode === 'xr') rig.place(P0, yaw); else view.place(P0, yaw, pitch); }
/* 텔레포트: 어두워진 사이에만 옮긴다. 미끄러지듯 움직이는 이동은 어디에도 없다 */
async function jump(to) { if (busy || !to) return; busy = true; aim.hide(); await veil.to(1, .12); if (to.pad) stand(to.pad.p, to.pad.yaw, to.pad.pitch); else { P0.copy(to.p); mode === 'xr' ? rig.place(P0) : view.place(P0); } veil.kick(1); if (panelsOn()) { ui.position.copy(mode === 'box' ? view.pos : ui.position); seat(menu); } await veil.to(0, .2); busy = false; }

/* ── 겨누기 ── */
function padOn(ray, lim) { let b = null, m = lim; for (const p of pads) { const a = p.angle(ray); if (a < m) { m = a; b = p; } } return b; }
view.onTap = (x, y) => { if (mode === 'box') { boxEnd(); return; } if (mode !== 'flat' || busy || !cur) return; const r = view.ray(x, y), p = padOn(r, 8); if (p) { jump(p); return; } const q = trace(cur.areas, r.origin, r.direction, { speed: 0, max: 70 }); if (q) jump({ p: q }); };
view.onHover = (x, y) => { hover = [x, y]; }; canvas.addEventListener('pointerleave', () => { hover = null; aim.hide(); });

/* ── 헤드셋 안의 판 ── */
const menu = new Panel(1100, 400, 1.0), guide = new Panel(1100, 860, 1.25, 9600), sub = new Panel(1200, 190, 1.5, 9400); ui.add(menu.m, guide.m, sub.m);
const panelsOn = () => mode !== 'flat', V = new THREE.Vector3(), VV = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const headPos = o => mode === 'xr' ? rig.head(o) : o.set(view.pos.x, view.pos.y + EYE, view.pos.z), headYaw = () => mode === 'xr' ? rig.headYaw() : view.heading();
/* 판을 지금 보는 쪽 앞에 세운다. 그 뒤로는 머리를 따라다니지 않는다 */
function seat(p) { const [d, dy, tilt] = p === menu ? [1.02, -.62, -.72] : p === guide ? [1.75, -.02, 0] : [1.95, -.50, -.20], y = headYaw(); headPos(V); ui.updateMatrixWorld(true); p.m.position.set(V.x - Math.sin(y) * d, V.y + dy, V.z - Math.cos(y) * d); ui.worldToLocal(p.m.position); ui.getWorldQuaternion(Q).invert(); p.m.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromEuler(E.set(tilt, y, 0, 'YXZ'))); p.yaw = y; p.away = 0; }
menu.draw = function (x, w, h) {
  this.card(w, h); const g = 16, m = 30; let bw = (w - m * 2 - g * 2) / 3; IDS.forEach((s, i) => this.button('scene:' + s, T(s + '_s'), m + i * (bw + g), 28, bw, 130, { on: s === id, px: 40 }));
  const B = [['say', narr.on ? T('stop') : narr.has(id, lang()) ? T('listen') : T('read')]]; if (amb.ok) B.push(['amb', T('amb'), amb.on ? ambName(true) : T('v0')]); if (mode === 'xr') B.push(['turn', COMFORT.turn === 'smooth' ? T('smooth') : T('deg' + COMFORT.deg), T('turn')], ['vig', T('v' + COMFORT.vignette), T('vig')], ['eye', COMFORT.seated ? T('sitS') : T('standS'), T('eye')]); B.push(['exit', T('exit')]);
  bw = (w - m * 2 - g * (B.length - 1)) / B.length; B.forEach(([k, s, q], i) => this.button(k, s, m + i * (bw + g), 176, bw, 130, { on: k === 'say' && narr.on || k === 'amb' && amb.on, px: 32, sub: q })); this.font(25, 500); x.fillStyle = INK.dim; x.textAlign = 'center'; const s = T(mode === 'xr' && tracked() ? 'how' : 'gazeHow'); let f = 25; while (x.measureText(s).width > w - 60 && --f > 15) this.font(f, 500); x.fillText(s, w / 2, 352);
};
guide.draw = function (x, w, h) {
  this.card(w, h); x.textAlign = 'left'; x.fillStyle = INK.text; this.font(50, 700); x.fillText(T('vrTitle'), 64, 84); let y = 168; for (const k of ['g1', 'g2', 'g3', 'g4']) { x.fillStyle = '#FFD68C'; x.beginPath(); x.arc(74, y + 2, 7, 0, 7); x.fill(); this.font(33, 500); x.fillStyle = INK.text; const L = wrap(x, T(k), w - 180); L.forEach((s, i) => x.fillText(s, 100, y + i * 46)); y += L.length * 46 + 24; }
  this.font(31, 650); x.fillStyle = '#FFD68C'; x.fillText(T(rig.lifted ? 'eyeFix' : 'eyeNow', { a: (rig.eye || EYE).toFixed(2) }), 64, h - 172); this.button('begin', T('begin'), 64, h - 128, w - 128, 92, { on: true, px: 40 });
};
sub.draw = function (x, w, h) { x.fillStyle = 'rgba(7,13,22,.84)'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 28); x.fill(); x.fillStyle = INK.text; x.textAlign = 'center'; let f = 46, L; do { this.font(f, 600); L = wrap(x, narr.line, w - 90); } while (L.length > 2 && --f > 26); L.slice(0, 3).forEach((s, i) => x.fillText(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * f * 1.3)); };
function press(k) {
  if (!k) return; const [a, b] = k.split(':');
  if (a === 'scene') go(b); else if (a === 'say') speak(); else if (a === 'amb') sound(); else if (a === 'exit') mode === 'xr' ? renderer.xr.getSession().end() : boxEnd();
  else if (a === 'begin') { guide.m.visible = false; menu.m.visible = true; seat(menu); veil.to(0, .5); }
  else if (a === 'turn') { if (COMFORT.turn === 'smooth') { COMFORT.turn = 'snap'; COMFORT.deg = 30; } else if (COMFORT.deg === 30) COMFORT.deg = 45; else COMFORT.turn = 'smooth'; }
  else if (a === 'vig') { COMFORT.vignette = (COMFORT.vignette + 1) % 3; veil.kick(1); }
  else if (a === 'eye') { COMFORT.seated = !COMFORT.seated; veil.to(1, .12).then(() => { level(); seat(menu); veil.to(0, .2); }); }
}

/* ── WebXR ── */
const hands = [0, 1].map(i => { const c = renderer.xr.getController(i), st = { c, src: null, latch: false, how: null }; rig.g.add(c);
  const ray = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .003, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .88, .66), transparent: true, opacity: .55, toneMapped: false, fog: false, depthTest: false })), body = new THREE.Mesh(new THREE.CapsuleGeometry(.017, .085, 4, 12).rotateX(Math.PI / 2).translate(0, 0, .045), new THREE.MeshStandardMaterial({ color: 0x27384c, roughness: .5 })); ray.renderOrder = 9700; ray.scale.z = 1.2; c.add(ray, body); ray.visible = body.visible = false; st.ray = ray;
  c.addEventListener('connected', e => { st.src = e.data; ray.visible = tr(st); body.visible = tr(st) && !e.data.hand; menu.key = ''; }); c.addEventListener('disconnected', () => { st.src = null; st.how = null; ray.visible = body.visible = false; menu.key = ''; });
  c.addEventListener('selectstart', () => { const h = pick(rayOf(st)); if (h && h.id) { buzz(st); press(h.id); return; } if (guide.on || (h && !padOn(rayOf(st), .05))) return; if (tr(st)) st.how = 'trigger'; else aimed(rayOf(st), st, true); });
  c.addEventListener('selectend', () => { if (st.how === 'trigger') commit(st); }); c.addEventListener('squeezestart', () => { if (!guide.on) { menu.m.visible = !menu.on; if (menu.on) { menu.key = ''; seat(menu); } } }); return st; });
const tr = s => !!s.src && (s.src.targetRayMode === 'tracked-pointer' || s.src.targetRayMode === 'transient-pointer'), tracked = () => hands.some(tr), R = new THREE.Ray();
function headRay() { const c = mode === 'xr' ? rig.vrCam : view.boxCam; c.updateWorldMatrix(true, false); R.origin.setFromMatrixPosition(c.matrixWorld); R.direction.set(0, 0, -1).transformDirection(c.matrixWorld); return R; }
function rayOf(s) { if (!tr(s)) return headRay(); s.c.updateWorldMatrix(true, false); R.origin.setFromMatrixPosition(s.c.matrixWorld); R.direction.set(0, 0, -1).transformDirection(s.c.matrixWorld); return R; }
const pick = r => guide.hit(r) || (guide.on ? null : menu.hit(r));
const buzz = s => { try { const h = s.src.gamepad.hapticActuators; if (h && h[0]) h[0].pulse(.35, 25); } catch (e) {} };
/* 겨눈 곳: 지점 이름표 → 바닥(포물선). now 면 바로 옮긴다 */
function aimed(r, s, now) { const p = padOn(r, .09); if (p) { V.fromArray(p.pad.p); aim.path.length = 0; aim.show(V, false); s.to = p; } else { const q = trace(cur.areas, r.origin, r.direction, { speed: id === 'normandy' ? 12 : 9.5, path: aim.path }); aim.show(q, true); s.to = q ? { p: q } : null; } if (now) { aim.hide(); jump(s.to); } return s.to; }
function commit(s) { s.how = null; aim.hide(); if (s.to) { buzz(s); jump(s.to); } s.to = null; }
function spin(deg) { veil.kick(1); rig.turn(deg * Math.PI / 180); }

let warm = 0, sum = 0, known = true;
function level() { const r = rig.calibrate(rig.vrCam.position.y, known); rig.eye = r.eye; rig.lifted = r.lifted; }
async function enterXR() {
  let s; try { s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking', 'layers'] }); } catch (e) { tip(T('vrFail'), 5000); return; }
  known = true; try { await s.requestReferenceSpace('local-floor'); } catch (e) { known = false; } renderer.xr.setReferenceSpaceType(known ? 'local-floor' : 'local');
  veil.u.fade.value = 1; veil.goal = 1;
  try { await renderer.xr.setSession(s); } catch (e) { try { s.end(); } catch (_) {} veil.to(0, .3); tip(T('vrFail'), 5000); return; }
  s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') { narr.stop(); amb.leave(); } });
}
renderer.xr.addEventListener('sessionstart', () => { if (view.gyro) gyro(false); mode = 'xr'; warm = sum = 0; rig.off = 0; rig.g.rotation.y = 0; aim.hide(); veil.attach(rig.vrCam); gaze.attach(rig.vrCam); rig.g.add(ui); ui.position.set(0, 0, 0); ui.rotation.set(0, 0, 0); document.documentElement.classList.add('in-xr'); });
renderer.xr.addEventListener('sessionend', () => { narr.stop(); const y = rig.headYaw(), p = rig.head(new THREE.Vector3()); p.y = rig.floor; mode = 'flat'; menu.m.visible = guide.m.visible = sub.m.visible = false; gaze.g.visible = false; aim.hide(); hands.forEach(h => { h.how = null; }); veil.attach(view.flatCam); scene.add(ui); view.place(p, y, 0); veil.u.fade.value = 1; veil.to(0, .5); document.documentElement.classList.remove('in-xr'); size(); });
function xrStep(dt) {
  /* 처음 20장면은 어두운 채로 머리 높이를 잰다 → 눈높이를 맞추고 → 안전 안내를 연다 */
  if (warm < 20) { if (rig.vrCam.position.lengthSq() > 0 || !known || warm > 0 || ++sum > 90) { if (++warm === 20) { level(); rig.place(view.pos, view.heading()); guide.m.visible = true; guide.key = ''; seat(guide); veil.to(.62, .6); } } return; }
  veil.hold = 0; let hot = null, pad = null;
  for (const s of hands) {
    if (!s.src) continue; const g = s.src.gamepad, a = g && g.axes, two = a && a.length >= 4, x = a ? a[two ? 2 : 0] || 0 : 0, y = a ? a[two ? 3 : 1] || 0 : 0;
    if (!guide.on && !busy) {
      if (s.how !== 'stick') { if (COMFORT.turn === 'smooth') { if (Math.abs(x) > .3) { veil.hold = 1; rig.turn(-x * COMFORT.smooth * dt * Math.PI / 180); } } else if (!s.latch && Math.abs(x) > .7 && Math.abs(x) > Math.abs(y)) { s.latch = true; buzz(s); spin(-Math.sign(x) * COMFORT.deg); } else if (Math.abs(x) < .4) s.latch = false; }
      if (!s.how && y < -.7 && Math.abs(y) > Math.abs(x)) s.how = 'stick'; else if (s.how === 'stick' && y > -.3) commit(s);
    }
    if (!tr(s)) continue; const r = rayOf(s); if (s.how) { aimed(r, s); s.ray.visible = false; if (s.to && s.to.pad) pad = s.to; } else { const h = pick(r); s.ray.visible = true; s.ray.scale.z = h ? h.d : 1.2; if (h && h.id) hot = h; else if (!h && !guide.on) pad = pad || padOn(r, .06); }
  }
  gaze.g.visible = !tracked(); if (!tracked()) hot = look(dt, r => (pad = r)) || hot;
  glow(hot, pad); follow(menu, dt);
}
/* 조종기가 없을 때: 단추나 이름표를 1.5초 바라보면 눌린다 */
function look(dt, set) { const r = headRay(), h = pick(r); if (h) { if (gaze.feed(h.id, dt)) press(h.id); return h.id ? h : null; } const p = guide.on || busy ? null : padOn(r, .07); if (p) set(p); if (gaze.feed(p ? 'pad:' + p.pad.id : null, dt)) jump(p); return null; }
function glow(h, pad) { for (const p of [menu, guide]) p.hot = h && h.panel === p ? h.id : null; pads.forEach(p => { p.hot = p === pad; }); }
/* 오래 다른 쪽을 보고 있으면 판을 그쪽으로 옮겨 세운다 */
function follow(p, dt) { if (!p.on) return; let d = headYaw() - p.yaw; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); p.away = d > 1.25 ? (p.away || 0) + dt : 0; if (p.away > 1.1) seat(p); }

/* ── 좌우 스테레오(휴대폰) ── */
async function boxStart() {
  const e = document.documentElement, full = e.requestFullscreen || e.webkitRequestFullscreen; narr.prime(); amb.prime(); const g = view.gyro ? Promise.resolve('ok') : View2D.hasGyro() ? view.startGyro() : Promise.resolve('none');
  try { if (full) { await full.call(e); boxStart.full = true; } } catch (_) {} try { await screen.orientation.lock('landscape'); } catch (_) {}
  mode = 'box'; e.classList.add('box'); size(); scene.add(ui); ui.position.set(0, 0, 0); ui.rotation.set(0, 0, 0); veil.attach(view.boxCam); gaze.attach(view.boxCam); gaze.g.visible = true; aim.hide(); menu.m.visible = true; menu.key = ''; seat(menu); tip(T(innerHeight > innerWidth ? 'rotate' : 'boxOut'), 4200); g.then(r => { if (mode === 'box') { if (r === 'denied') tip(T('gyroNo'), 4200); else if (r === 'ok') seat(menu); } });
}
function boxEnd() { if (mode !== 'box') return; narr.stop(); mode = 'flat'; document.documentElement.classList.remove('box'); menu.m.visible = sub.m.visible = gaze.g.visible = false; veil.attach(view.flatCam); if (boxStart.full && document.fullscreenElement) document.exitFullscreen().catch(() => {}); boxStart.full = false; try { screen.orientation.unlock(); } catch (_) {} gyroMark(); size(); }
document.addEventListener('fullscreenchange', () => { if (mode === 'box' && boxStart.full && !document.fullscreenElement) boxEnd(); });
window.addEventListener('keydown', e => { if (mode === 'box' && e.key === 'Escape') boxEnd(); });
function boxDraw() { view.stereo.update(view.boxCam); renderer.setScissorTest(true); const w = Math.floor(W / 2); [[view.stereo.cameraL, 0], [view.stereo.cameraR, w]].forEach(([c, x]) => { renderer.setViewport(x, 0, w, H); renderer.setScissor(x, 0, w, H); renderer.render(scene, c); }); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); }

/* ── 화면마다 ── */
/* 제목 글이 차지하는 자리. 글이나 화면 크기가 바뀔 때만 다시 잰다 */
let head = null; function measure() { const g = document.createRange(); let r = 0, b = 0; for (const e of $('head').children) { g.selectNodeContents(e); const q = g.getBoundingClientRect(); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } head = { l: 0, t: 0, r: r + 8, b: b + 4 }; }
window.addEventListener('resize', measure);
const FW = new THREE.Vector3(); let last = 0, frames = -20, slow = 0;
renderer.setAnimationLoop(now => {
  const dt = clamp((now - last) / 1000, 0, .1); last = now; clock += dt; const still = view.still; if (!cur) { veil.update(dt); if (mode !== 'xr') { view.update(dt, W, H, mode === 'box'); renderer.render(scene, view.flatCam); } else renderer.render(scene, rig.vrCam); return; }
  if (cur.update && !still) cur.update(clock); narr.update(dt); amb.talk(narr.on && !!narr.voice); veil.update(dt); let eye, k;
  if (mode === 'xr') { xrStep(dt); eye = rig.head(VV); k = .078; }
  else { const c = view.update(dt, W, H, mode === 'box'); eye = VV.copy(c.position); k = mode === 'box' ? .09 : 52 / H * 2 * Math.tan(c.fov * Math.PI / 360); if (mode === 'box') { let pad = null; const h = look(dt, p => (pad = p)); glow(h, pad); follow(menu, dt); } else if (hover && !view.down && !busy && !document.querySelector('.dlg:not([hidden])')) { const r = view.ray(...hover), p = padOn(r, 8); glow(null, p); const q = p ? null : trace(cur.areas, r.origin, r.direction, { speed: 0, max: 60 }); q ? aim.show(q, false) : aim.hide(); canvas.style.cursor = p || q ? 'pointer' : ''; } else if (!hover) glow(null, null); }
  if (cur.sky) cur.sky.position.copy(eye); if (cur.px) cur.px.value = mode === 'xr' ? 1.35 : ratio; const fw = mode === 'flat' ? view.flatCam.getWorldDirection(FW) : null; const done = []; pads.forEach(p => { p.update(eye, k, p.hot, fw); p.clear(view.flatCam, W, H, fw && head, done); }); if (document.documentElement.classList.contains('clean')) { pads.forEach(p => { p.g.visible = false; }); aim.hide(); }
  if (panelsOn()) { if (narr.line) { if (!sub.on) { sub.m.visible = true; seat(sub); } else follow(sub, dt); sub.render(narr.line); } else sub.m.visible = false; if (menu.on) menu.render([id, lang(), mode, narr.on, amb.on, amb.id, COMFORT.turn, COMFORT.deg, COMFORT.vignette, COMFORT.seated, tracked()].join()); if (guide.on) guide.render(lang() + rig.eye); }
  if (mode === 'box') boxDraw(); else renderer.render(scene, mode === 'xr' ? rig.vrCam : view.flatCam);
  /* 느린 기기는 배율을 1.0 으로 낮춘다 */
  if (mode === 'flat' && ++frames > 0 && ratio > 1) { slow += dt; if (frames === 90) { if (slow / 90 > .031) { ratio = 1; size(); } frames = 0; slow = 0; } }
});
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); narr.stop(); amb.stop(); $('load').className = 'bad'; $('load').querySelector('span').textContent = T('fail'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { narr.stop(); amb.leave(); } }); window.addEventListener('pagehide', () => { narr.stop(); amb.leave(); });

/* ── 화면의 단추와 글 ── */
function mark(s) { [...$('scenes').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s)); }
function speak() { const had = narr.on; narr.toggle(); if (!had && !narr.voice && narr.on) tip(T('soon'), 3600); }
/* 환경음: 누른 그 순간에 켠다. 처음에는 늘 꺼져 있다 */
function ambName(short) { const n = Ambience.names()[amb.id]; return (n ? n[lang()] : '') + (!short && amb.far && !amb.minutes ? T('thunder') : ''); }
function heard(p) { p.then(ok => { if (ok === true && amb.on) tip(T('ambOn', { a: ambName() }), 2600); else if (ok === false) tip(T('blocked'), 4200); }); }
function sound() { heard(amb.toggle()); }
amb.onChange = () => { $('amb').setAttribute('aria-pressed', amb.on); menu.key = ''; if (!$('dlgSet').hidden) options(); };
narr.onChange = () => { label(); amb.talk(narr.on && !!narr.voice); }; narr.onLine = s => { const c = $('cap'); c.textContent = s; c.hidden = !s || mode !== 'flat'; }; narr.onError = k => tip(T(k === 'blocked' ? 'blocked' : 'lost'), 4200);
let tipT = 0; function tip(s, ms) { const e = $('tip'); e.textContent = s; e.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { e.hidden = true; }, ms); }
function label() { const b = $('say'), v = narr.has(id, lang()); b.setAttribute('aria-pressed', narr.on); b.querySelector('span').textContent = T(narr.on ? 'stop' : v ? 'listen' : 'read'); }
function names() { pads.forEach(p => p.name(T(p.pad.id))); if (id) { $('ttl').textContent = T(id); $('sub').textContent = T(id + '_y'); document.title = T(id) + ' — One Earth VR'; canvas.setAttribute('aria-label', T(id)); } measure(); }
function link() { const q = new URLSearchParams(location.search); q.set('scene', IDS.indexOf(id) + 1); q.set('lang', lang()); history.replaceState(history.state, '', '?' + q); }
async function gyro(on) { if (!on) view.stopGyro(); else { const r = await view.startGyro(); tip(T(r === 'ok' ? 'gyroOn' : r === 'denied' ? 'gyroNo' : 'gyroNone'), 3600); } gyroMark(); }
function gyroMark() { $('gyro').setAttribute('aria-pressed', view.gyro); }
function seg(k, list, now, set) { return { k, list, now, set }; }
function options() {
  const box = $('opts'); box.textContent = ''; const rows = [seg('lang', LANGS, lang(), v => { setLang(v); narr.set(id, v); text(); link(); }), seg('turn', [['30', T('deg30')], ['45', T('deg45')], ['s', T('smooth')]], COMFORT.turn === 'smooth' ? 's' : String(COMFORT.deg), v => { if (v === 's') COMFORT.turn = 'smooth'; else { COMFORT.turn = 'snap'; COMFORT.deg = +v; } }), seg('vig', [[0, T('v0')], [1, T('v1')], [2, T('v2')]], COMFORT.vignette, v => { COMFORT.vignette = v; }), seg('posture', [[false, T('stand')], [true, T('sit')]], COMFORT.seated, v => { COMFORT.seated = v; })];
  if (amb.ok) rows.splice(1, 0, seg('amb', [['off', T('v0')], ['auto', T('ambAuto')], ...Ambience.list().map(k => [k, Ambience.names()[k][lang()]])], amb.on ? amb.pick : 'off', v => { if (v === 'off') amb.stop(); else heard(amb.choose(v)); }), seg('sleep', [[0, T('v0')], ...SLEEP.map(m => [m, T('min', { a: m })])], amb.minutes, v => { const p = amb.sleep(v); if (v) heard(p); }));
  for (const r of rows) { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('div'); d.className = 'row'; b.textContent = T(r.k); s.className = 'seg'; s.dataset.k = r.k; s.setAttribute('role', 'group'); s.setAttribute('aria-label', T(r.k)); for (const [v, n] of r.list) { const q = document.createElement('button'); q.type = 'button'; q.textContent = n; q.dataset.v = v; if (r.k === 'lang') q.lang = v; q.setAttribute('aria-pressed', v === r.now); q.onclick = () => { r.set(v); options(); const f = box.querySelector(`[data-k="${r.k}"] [data-v="${v}"]`); f && f.focus({ preventScroll: true }); }; s.append(q); } d.append(b, s); const why = r.k === 'turn' && COMFORT.turn === 'smooth' ? 'smooth_n' : r.k === 'sleep' ? 'sleep_n' : ''; if (why) { const m = document.createElement('small'); m.textContent = T(why); d.append(m); } box.append(d); }
}
function text() {
  document.documentElement.lang = lang(); $('note').textContent = T('note'); $('gear').setAttribute('aria-label', T('set')); $('scenes').setAttribute('aria-label', T('scenes')); [...$('scenes').children].forEach(b => { b.querySelector('span').textContent = T(b.dataset.s + '_s'); }); $('gyro').querySelector('span').textContent = T('gyro'); $('amb').querySelector('span').textContent = T('amb'); $('vr').querySelector('span').textContent = T('vr'); $('setT').textContent = T('set'); $('vrT').textContent = T('vrTitle'); document.querySelectorAll('.x').forEach(b => b.setAttribute('aria-label', T('close')));
  $('rules').textContent = ''; for (const k of ['g1', 'g2', 'g3', 'g4']) { const li = document.createElement('li'); li.textContent = T(k); $('rules').append(li); } $('goVR').textContent = T('goVR'); $('goBox').textContent = T('goBox'); names(); label(); menu.key = guide.key = ''; if ($('load').className === 'on') $('load').querySelector('span').textContent = T('loading');
}
/* 창: 뒤로 가기는 공용 usn-back.js 가 맡는다. 여기서는 열고 닫기만 한다 */
let back = null; const open = (d, from) => { back = from; d.hidden = false; (d.querySelector('button.main:not([hidden])') || d.querySelector('button')).focus({ preventScroll: true }); }, shut = d => { if (d.hidden) return; d.hidden = true; if (back) back.focus({ preventScroll: true }); };
document.querySelectorAll('.dlg').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) shut(d); }); d.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const L = [...d.querySelectorAll('button:not([hidden])')].filter(b => b.getClientRects().length), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }); });
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { document.querySelectorAll('.dlg:not([hidden])').forEach(shut); return; } if (mode !== 'flat' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.dlg:not([hidden])')) return; const s = 5 * Math.PI / 180, k = e.key.toLowerCase();
  if (k === 'arrowleft') view.spin(s); else if (k === 'arrowright') view.spin(-s); else if (k === 'arrowup') view.pitch = clamp(view.pitch + s, -1.45, 1.45); else if (k === 'arrowdown') view.pitch = clamp(view.pitch - s, -1.45, 1.45); else if (k === 'q' || k === 'e') { veil.kick(1); view.spin((k === 'q' ? 1 : -1) * COMFORT.deg * Math.PI / 180); } else if (k === 't') { const i = pads.findIndex(p => !p.g.visible); if (pads.length) jump(pads[(i + 1) % pads.length]); } else if (/^[1-3]$/.test(k)) go(IDS[k - 1]); else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) speak(); else if (k === 'm' && amb.ok) sound(); else return; e.preventDefault();
});
IDS.forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = s; b.append(document.createElement('span')); b.onclick = () => go(s); $('scenes').append(b); });
$('say').onclick = speak; $('amb').onclick = sound; $('amb').hidden = !amb.ok; $('gear').onclick = () => { options(); open($('dlgSet'), $('gear')); }; $('gyro').hidden = !View2D.hasGyro(); $('gyro').onclick = () => gyro(!view.gyro);
let xr = false; $('vr').onclick = async () => { const d = $('dlgVR'), phone = View2D.coarse() && !headset; if (navigator.xr) { try { xr = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { xr = false; } } $('goVR').hidden = !xr; $('goVR').className = xr ? 'main' : ''; $('goBox').className = xr ? '' : 'main'; $('goBox').hidden = headset; $('noVR').hidden = xr && !phone; $('noVR').textContent = [xr ? '' : T('noVR'), phone ? T('boxNote') : ''].filter(Boolean).join('. '); open(d, $('vr')); };
$('goVR').onclick = () => { narr.prime(); enterXR(); shut($('dlgVR')); amb.prime(); }; $('goBox').onclick = () => { boxStart(); shut($('dlgVR')); };
text(); veil.attach(view.flatCam);
narr.ready.then(label).catch(e => console.warn('One Earth VR:', e.message));
const n = parseInt(QS.get('scene'), 10); narr.ready.catch(() => {}).then(() => go(IDS[n >= 1 && n <= 3 ? n - 1 : 0], true));

/* 점검용(README 의 '자동 점검') */
window.__OEVR = { version: '1.2', get mode() { return mode; }, get scene() { return id; }, get ready() { return !!cur && !busy; }, rig, view, veil, narr, amb, hands, menu, guide, sub, pads: () => pads, COMFORT, renderer, world: scene, floorAt: (x, z, y) => floorAt(cur.areas, x, z, y), jump: k => jump(pads.find(p => p.pad.id === k)), low };
