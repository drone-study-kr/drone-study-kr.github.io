/* 해전 데모의 진행: 함대 항해, 포격 순서, 명중 · 물기둥, 카메라, 재기(window.NC).
   주소 값: ?view=all|front|side|wave  ?wave=0~100  ?wind=0~24  ?dir=-180~180(함대 기준 바람이 불어 가는 쪽)  ?preset=gale|golden|night  ?tier=0|1|2  ?lang=  ?clean=1  ?auto=0  ?seed= */
import * as T from '../literary-assets/vendor/three-r188/three.js';
import { World, U as SKYU, PRESETS } from '../literary-assets/lib/world.js';
import { materials } from '../literary-assets/lib/materials.js';
import { freeFields } from '../literary-assets/lib/textures.js';
import { Chips, Shots, Fleet, clamp, wrap, D2R } from './naval-physics.js';
import { buildFleet } from './vessels.js';
import { Sea } from './sea.js';
import { Puffs, sprayMesh, chipMesh } from './effects.js';
import { pickLang, TXT } from './text.js';

const P = window.UsanPhysics, $ = i => document.getElementById(i), q = new URLSearchParams(location.search), num = (k, d, a, b) => q.has(k) && isFinite(+q.get(k)) ? clamp(+q.get(k), a, b) : d, now = () => performance.now(), C3 = (r, g, b) => new T.Vector3(r, g, b);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clean = q.get('clean') === '1'; if (clean) document.documentElement.classList.add('clean');
const lang = pickLang(q.get('lang')), tx = TXT[lang]; document.documentElement.lang = lang;
/* 바람 부는 날의 바다: 구름 사이로 낮은 해가 비친다 */
PRESETS.gale = { el: 19, zen: C3(.082, .112, .140), hor: C3(.50, .470, .395), glow: C3(.86, .58, .32), sun: C3(1, .86, .68), I: 3.9, hemi: [0xb9cad8, 0x3c464c, 1.0], env: .8, water: C3(.0055, .030, .042), sss: C3(.020, .100, .104), amb: C3(.66, .72, .77), cloud: .68, fog: .0029, night: 0, exp: .96, win: 1.1 };

const touch = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820, tier = num('tier', touch && small ? ((navigator.hardwareConcurrency || 8) <= 4 ? 2 : 1) : 0, 0, 2) | 0;
let R; try { R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch { $('load').textContent = tx.nogl; throw new Error('WebGL2'); }
R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.info.autoReset = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .3, 9000), world = new World(R, scene, { tier, tex: tier ? 512 : 1024 }), sun = world.sun;
const wind = new P.Wind({ dir: .5, speed: 12, gust: .5 }), waves = new P.Waves({ level: .7, dir: .3 }), spray = new P.Spray(tier ? 1500 : 3000, tier ? 900 : 1500), chips = new Chips(tier ? 220 : 460), shots = new Shots(60);
let dpr = Math.min(devicePixelRatio || 1, tier === 2 ? 1 : 1.5), W = 1, H = 1, ships = [], fleet, sea, puffs, drawSpray, drawChips, seed = num('seed', 17, 1, 1e6), auto = q.get('auto') !== '0', clock = 0, ready = false;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a), A = C3(0, 0, 0), B = C3(0, 0, 0), D = C3(0, 0, 0), N = C3(0, 0, 0), Q = new T.Quaternion(), Q2 = new T.Quaternion(), S1 = C3(1, 1, 1);
const S = window.NC = { errors: [], frames: 0, t0: 0, simTime: 0, hits: 0, splashes: 0, volleys: 0, maxRoll: [0, 0, 0], maxPitch: [0, 0, 0], ms: { physics: [], cloth: [], effects: [], draw: [], total: [], frame: [] } };
addEventListener('error', e => S.errors.push(String(e.message))); addEventListener('unhandledrejection', e => S.errors.push(String(e.reason)));
const flash = new T.PointLight(0xffa050, 0, 60, 1.6); scene.add(flash); const bang = { I: 0, p: C3(0, 0, 0) };
const ballG = new T.SphereGeometry(1, 12, 9), balls = new T.InstancedMesh(ballG, new T.MeshStandardMaterial({ color: 0x17181a, roughness: .5, metalness: .4 }), 60); balls.frustumCulled = false; balls.castShadow = true; scene.add(balls);

/* ───── 포격 ───── */
const queue = [], RELOAD = [0, 0, 0, 0];
/* 어느 배가 어느 쪽으로 누구를: 피쿼드호(0) 우현 → 갤리온, 갤리온(1) 좌현 → 피쿼드호 · 우현 → 3단 노선, 3단 노선(2)의 노포 → 갤리온 */
const BATTERY = [[0, 1, 1], [1, -1, 0], [1, 1, 2], [2, -1, 1]], EVERY = [10.5, 13, 14.5, 6.5];
function volley(i, force) {
  if (RELOAD[i] > 0 && !(force && RELOAD[i] < EVERY[i] - 2.5)) return false; const [a, side, b] = BATTERY[i], v = ships[a]; RELOAD[i] = EVERY[i] * rr(.9, 1.15); S.volleys++;
  if (v.id === 'trireme') { queue.push({ t: 0, v, to: ships[b], from: v.eng, side, stone: true }); return true; }
  const g = [...v.guns].sort((x, y) => y.x - x.x), step = v.id === 'galleon' ? .11 : .24; g.forEach((n, k) => queue.push({ t: k * step + rr(0, .07), v, to: ships[b], from: [n.x, n.y, side * (n.z + 1.15 * n.s)], side, s: n.s })); return true;
}
function fireOne(o) {
  const v = o.v, t = o.to, ph = t.phys, p = v.at(...o.from, A).clone(), miss = rnd() < .36, u = rr(.16, .86), ty = miss ? rr(-1, .5) : rr(.2, t.top(u) + .7), T1 = B.set(t.ux(u), ty, 0).applyMatrix4(t.root.matrix); if (miss) { const k = rr(8, 24); D.set(p.x - T1.x, 0, p.z - T1.z).normalize(); T1.addScaledVector(D, rnd() < .7 ? k : -k * 1.2); T1.y = 0; }
  const dist = Math.hypot(T1.x - p.x, T1.z - p.z), time = clamp(dist / (o.stone ? 36 : 74), .45, 2.6), vt = [Math.sin(ph.heading) * ph.speed, 0, Math.cos(ph.heading) * ph.speed]; shots.fire(v.id, [p.x, p.y, p.z], [T1.x, T1.y, T1.z], vt, time, o.stone ? .19 : .13);
  if (o.stone) { for (let i = 0; i < 3; i++) puffs.add(2, p.x, p.y, p.z, rr(-1, 1), rr(.2, 1), rr(-1, 1), .25, 1, 1, .25); v.phys.kick(1, .006); return; }
  const n = v.dir(0, .05, o.side, N), vx = Math.sin(v.phys.heading) * v.phys.speed, vz = Math.cos(v.phys.heading) * v.phys.speed, k = o.s || 1; puffs.add(3, p.x + n.x, p.y + n.y, p.z + n.z, n.x * 9 + vx, 0, n.z * 9 + vz, 1.5 * k, 3.1 * k, .13, 1.1); puffs.add(3, p.x + n.x * 2.4, p.y + n.y * 2, p.z + n.z * 2.4, n.x * 12 + vx, 0, n.z * 12 + vz, .8 * k, 2 * k, .1, .9);
  const c = tier ? 7 : 13; for (let i = 0; i < c; i++) { const f = i / c, sp = 4 + 17 * f; puffs.add(0, p.x + n.x * f * 1.4, p.y, p.z + n.z * f * 1.4, n.x * sp + vx * .6 + rr(-1.6, 1.6), rr(-.3, 1.3), n.z * sp + vz * .6 + rr(-1.6, 1.6), rr(.45, .9), rr(2.8, 6.2) * k, rr(3.4, 9), rr(.46, .8)); }
  v.phys.kick(-o.side, v.id === 'galleon' ? .0045 : .008); bang.I = Math.max(bang.I, 1); bang.p.copy(p).addScaledVector(n, 1.6);
}
function onHit(t, h, s) {
  S.hits++; const sd = h.side, sp = t.phys, vx = Math.sin(sp.heading) * sp.speed, vz = Math.cos(sp.heading) * sp.speed, top = t.top(h.u), p = t.at(h.x, h.y, sd * h.w, A).clone(), n = t.dir(0, .22, sd, N).clone(), f = t.dir(1, 0, 0, D).clone(), big = s.size > .16 ? 1.25 : 1;
  const g = t.armor.g, near = h.u > g.u0 - .03 && h.u < g.u1 + .03 && h.y > g.sheer(h.u) - 1.7; if (near) t.armor.hit(h.x, g.sheer(h.u) + .4, sd * g.half(h.u), 1.35 * big, 1.25, [0, .1, -sd]); if (h.y < top - .15) t.puncture(h, rr(.34, .52) * big);
  const c = Math.round((tier ? 16 : 30) * big); for (let i = 0; i < c; i++) { const o = rr(2, 11), up = rr(1.5, 9), al = rr(-5.5, 5.5), l = rnd(); chips.add(p.x + f.x * rr(-.5, .5), p.y + rr(-.3, .4), p.z + f.z * rr(-.5, .5), n.x * o + f.x * al + vx, up, n.z * o + f.z * al + vz, .1 + .55 * l * l, .02 + .055 * rnd(), .018 + .035 * rnd(), 15, null, rr(.6, 1.35)); }
  for (let i = 0; i < (tier ? 5 : 9); i++) puffs.add(2, p.x, p.y, p.z, n.x * rr(1, 7) + f.x * rr(-3, 3) + vx, rr(.4, 3.6), n.z * rr(1, 7) + f.z * rr(-3, 3) + vz, rr(.35, .7), rr(1.5, 3.2), rr(.9, 2.2), rr(.4, .7)); sp.kick(-sd, .012 * big);
}
function onWater(x, y, z, s) {
  S.splashes++; const k = s.size > .16 ? 1.2 : rr(.85, 1.15), n = tier ? 46 : 96; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, e = i / n, r = .15 + .5 * rnd(), out = e < .6 ? rr(.1, 1.3) : rr(1.6, 4.6), up = e < .6 ? rr(7, 17.5) : rr(3, 7.5); spray.emit(x + Math.cos(a) * r, y + .2, z + Math.sin(a) * r, Math.cos(a) * out, up * k, Math.sin(a) * out, rr(.28, .8) * k, rr(1.5, 2.7)); }
  for (let i = 0; i < (tier ? 8 : 15); i++) { const a = rnd() * 6.283, e = i / 15; puffs.add(1, x + Math.cos(a) * .3, y + .3, z + Math.sin(a) * .3, Math.cos(a) * rr(0, .8), (4 + 11.5 * e) * k, Math.sin(a) * rr(0, .8), rr(.5, .9) * k, rr(1.5, 2.7) * k, rr(1.1, 1.9), rr(.5, .8)); }
  for (let i = 0; i < 10; i++) { const a = i * .628; spray.mark(x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3, 1, Math.cos(a) * 1.1, Math.sin(a) * 1.1); } spray.mark(x, z, 2.1, 0, 0);
}
chips.onSplash = (x, y, z, e) => { if (e < .25) return; for (let i = 0; i < 4; i++) spray.emit(x, y + .1, z, rr(-1, 1), rr(1.4, 3.4), rr(-1, 1), rr(.2, .4), rr(.5, .9)); spray.mark(x, z, .7, 0, 0); };
/* 배를 떠나는 널: 배 기준 좌표와 속도를 세상 좌표로 바꾼다 */
const leave = v => (d, i) => { const a = i * 3, b = i * 4, s = v.phys; v.at(d.p[a], d.p[a + 1], d.p[a + 2], A); B.set(d.v[a], d.v[a + 1], d.v[a + 2]); const l = B.length(); if (l) B.transformDirection(v.root.matrix).multiplyScalar(l); Q.setFromRotationMatrix(v.root.matrix).multiply(Q2.fromArray(d.q, b)); chips.add(A.x, A.y, A.z, B.x + Math.sin(s.heading) * s.speed, B.y, B.z + Math.cos(s.heading) * s.speed, d.e[a], d.e[a + 1], d.e[a + 2], 5, [Q.x, Q.y, Q.z, Q.w], d.tint[i] * .95); };
const hosts = (x, y, z) => { for (const v of ships) { const h = v.onDeck(x, y, z); if (h) return h; } return null; };

/* ───── 한 걸음 ───── */
const SET = { wave: num('wave', 88, 0, 100), wind: num('wind', 13, 0, 24), dir: num('dir', 42, -180, 180) }; let windGoal = 0, seaDir = 0;
function weather(dt) { wind.speed += (SET.wind - wind.speed) * Math.min(1, dt * 1.2); wind.dir = wrap(wind.dir + wrap(windGoal - wind.dir) * Math.min(1, dt * .6)); waves.level += (SET.wave / 100 - waves.level) * Math.min(1, dt * 1.5); if (Math.abs(wrap(windGoal + .12 - seaDir)) > .15) { seaDir = windGoal + .12; waves.dir = seaDir; } }
const ema = (k, v) => { const a = S.ms[k]; if (a.length < 40000) a.push(v); else a[(Math.random() * 40000) | 0] = v; };
function simulate(dt, far) {
  const t0 = now(); clock += dt; S.simTime += dt; weather(dt); wind.step(dt); waves.step(dt); fleet.step(dt, wind, waves, spray); for (const v of ships) v.pose();
  for (let i = 0; i < 4; i++) { RELOAD[i] -= dt; if (auto && RELOAD[i] <= 0) volley(i); } for (let i = queue.length - 1; i >= 0; i--) if ((queue[i].t -= dt) <= 0) { const o = queue[i]; queue.splice(i, 1); fireOne(o); }
  shots.step(dt, waves, ships, onHit, onWater); const t1 = now();
  for (const v of ships) v.step(dt, wind, far ? far(v) : false, v.leave ||= leave(v), clock); const t2 = now();
  chips.step(dt, waves, wind, hosts); spray.step(dt, wind); for (const v of ships) for (const m of v.smolder) if (m.t > 0) { m.t -= dt; if (rnd() < dt * 5) { v.at(m.x, m.y, m.z * 1.04, A); puffs.add(4, A.x, A.y, A.z, v.phys.speed * Math.sin(v.phys.heading) * .5, rr(.8, 1.8), v.phys.speed * Math.cos(v.phys.heading) * .5, .35, rr(1.6, 3), rr(2.5, 4.5), .34 * Math.min(1, m.t / 3)); } } puffs.step(dt, wind); bang.I *= Math.exp(-dt * 14); const t3 = now();
  ships.forEach((v, i) => { const s = v.phys; S.maxRoll[i] = Math.max(S.maxRoll[i], Math.abs(s.roll) / D2R); S.maxPitch[i] = Math.max(S.maxPitch[i], Math.abs(s.pitch) / D2R); if (!isFinite(s.x + s.y + s.roll + v.cloths[0].c.pos[0])) throw new Error('수치가 깨짐: ' + v.id); }); ema('physics', t1 - t0); ema('cloth', t2 - t1); ema('effects', t3 - t2); return t3 - t0;
}

/* ───── 카메라 ───── yaw 0 = 함대의 앞에서 뒤를 본다. 함대의 침로를 따라 함께 돈다. at: [배 번호 또는 -1, 앞, 우현, 높이] */
const VIEWS = {
  all:   { yaw: .92, pitch: .14, d: 170, at: [-1, 0, 0, 10], sh: 100, tall: { yaw: 1.72, pitch: .27, d: 250, at: [-1, -5, 0, 6] } },
  front: { yaw: .0, pitch: .075, d: 178, at: [-1, 0, -10, 10], sh: 100, tall: { yaw: -.46, pitch: .16, d: 268, at: [-1, 0, -1, 9] } },
  side:  { yaw: 1.30, pitch: .055, d: 168, at: [-1, 0, 0, 10], sh: 100, tall: { yaw: 1.66, pitch: .10, d: 256, at: [-1, -3, 0, 9] } },
  wave:  { yaw: .66, pitch: .03, d: 36, at: [1, 13, 2, 3.4], sh: 46, tall: { yaw: .52, pitch: .05, d: 42, at: [1, 11, 1, 5] } },
}; let view = VIEWS[q.get('view')] ? q.get('view') : 'all'; const G = { yaw: 0, pitch: .1, d: 100, x: 0, y: 8, z: 0 }, C = { ...G, zoom: 1, dy: 0, dp: 0 }; let held = -99;
const spec = () => { const v = VIEWS[view]; return W < H * .8 ? { ...v, ...v.tall } : v; };
function setView(v, cut) { view = v; C.zoom = 1; C.dy = C.dp = 0; if (cut) camera(0, true); for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === v); }
function camera(dt, cut) {
  const v = spec(), a = v.at, h = fleet.h, fx = Math.sin(h), fz = Math.cos(h), ox = fx * a[1] - fz * a[2], oz = fz * a[1] + fx * a[2], s = a[0] < 0 ? null : ships[a[0]].phys, tx0 = (s ? s.x - fleet.x : 0) + ox, tz0 = (s ? s.z - fleet.z : 0) + oz, k = cut ? 1 : 1 - Math.exp(-dt * 2.6);
  if (!calm && !clean && clock - held > 6 && view === 'all') C.dy += dt * .012; G.x += (tx0 - G.x) * k; G.z += (tz0 - G.z) * k; G.y += (a[3] - G.y) * k; G.yaw += wrap(v.yaw + C.dy - G.yaw) * k; G.pitch += (clamp(v.pitch + C.dp, .01, 1.2) - G.pitch) * k; G.d += (v.d * C.zoom - G.d) * k;
  const X = fleet.x + G.x, Z = fleet.z + G.z, w = h + G.yaw * -1, cp = Math.cos(G.pitch); cam.position.set(X + Math.sin(w) * cp * G.d, G.y + Math.sin(G.pitch) * G.d, Z + Math.cos(w) * cp * G.d); const low = waves.height(cam.position.x, cam.position.z) + (view === 'wave' ? 1.5 : 2.6); C.fl = cut || C.fl == null ? low : C.fl + (low - C.fl) * Math.min(1, dt * 3); if (cam.position.y < Math.max(C.fl, low - .6)) cam.position.y = Math.max(C.fl, low - .6);
  const dock = clean ? 0 : $('dock').offsetHeight + 46; if (W > 900 || H < 520) cam.setViewOffset(W, H, clean ? 0 : -Math.min(90, W * .06), clean ? 0 : Math.min(46, dock * .18), W, H); else cam.setViewOffset(W, H, 0, clean ? 0 : dock * .42, W, H); cam.lookAt(X, G.y, Z);
  shadowAt.c.set(Math.round(X / 4) * 4, 6, Math.round(Z / 4) * 4); shadowAt.R = v.sh;
}
const shadowAt = { c: C3(0, 0, 0), R: 90 };
function size() { W = innerWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H * .8 ? 46 : 38; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { size(); if (ready) camera(0, true); });

/* ───── 그리기 ───── */
let odd = 0, half = false; const M = new T.Matrix4();
function draw() {
  const t = now(); R.info.reset(); world.update(clock, cam, H * dpr); SKYU.uWet.value = 1.7; if (!half || odd++ % 2 === 0) { world.focus(shadowAt.c, shadowAt.R); sun.shadow.needsUpdate = true; }
  flash.position.copy(bang.p); flash.intensity = bang.I > .02 ? bang.I * 900 : 0; sea.uni.uBang.value.set(bang.p.x, bang.p.y, bang.p.z, bang.I > .02 ? bang.I * 1.4 : 0); sea.update(R, fleet.x, fleet.z, ships, wind); drawSpray(); drawChips(ships.map(v => v.root.matrix));
  balls.count = shots.list.length; shots.list.forEach((s, i) => balls.setMatrixAt(i, M.compose(A.set(s.x, s.y, s.z), Q.identity(), S1.setScalar(s.size * 1.25)))); balls.instanceMatrix.needsUpdate = true; world.sky.position.copy(cam.position);
  R.info.render.frame++; R.render(scene, cam); const d = now() - t; ema('draw', d); return d;
}
/* 멀리 있는 배의 천은 한 프레임 걸러 푼다 */
const farOf = v => { const s = v.phys; return Math.hypot(cam.position.x - s.x, cam.position.z - s.z) > (tier ? 70 : 150); };
let last = 0, slow = 0, paused = false;
function frame(t) {
  requestAnimationFrame(frame); const raw = t - last; last = t; if (!ready || document.hidden || paused || raw > 1e6) return; const dt = clamp(raw / 1000, .001, .05); let c = simulate(dt, farOf); camera(dt); c += draw(); S.frames++; ema('total', c); ema('frame', raw); arrow();
  /* 느린 기기: 화면 배율 → 그림자 격프레임 순서로 낮춘다 */
  if (raw < 400) { slow = raw > 20 ? slow + dt : Math.max(0, slow - dt * 1.5); if (slow > 2.5) { slow = 0; if (dpr > 1) { dpr = Math.max(1, dpr - .25); size(); } else half = true; } }
}
document.addEventListener('visibilitychange', () => { last = now(); });

/* ───── 조작 ───── */
function arrow() { const r = Math.round((-(wind.dir - (fleet.h - G.yaw)) + Math.PI) / D2R); $('arrow').style.transform = `rotate(${r}deg)`; }
function label() { for (const k of ['wave', 'wind', 'dir']) { const e = $(k); SET[k] = +e.value; $(k + 'O').textContent = k === 'wave' ? SET.wave + '%' : k === 'wind' ? SET.wind.toFixed(0) + ' m/s' : SET.dir + '°'; } }
function ui() {
  document.title = tx.title; $('ttl').textContent = tx.title; $('sub').textContent = tx.note; $('gl').setAttribute('aria-label', tx.aria); $('dock').setAttribute('aria-label', tx.ctl); for (const k of ['wave', 'wind', 'dir']) { $(k + 'L').textContent = tx[k]; $(k).value = SET[k]; $(k).oninput = () => { label(); if (k === 'dir') windGoal = wrap(fleet.h - SET.dir * D2R); }; }
  for (const b of document.querySelectorAll('[data-view]')) { b.textContent = tx.views[b.dataset.view]; b.onclick = () => setView(b.dataset.view); } $('fire').textContent = tx.fire; $('fire').onclick = salvo; label();
}
function salvo() { let n = 0; for (let i = 0; i < 4; i++) if (volley(i, true)) n++; return n; }
const cv = $('gl'), ptr = new Map(); let pin = 0; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; held = clock; });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; held = clock; if (ptr.size === 1) { C.dy += dx * .005; G.yaw += dx * .005; C.dp = clamp(C.dp + dy * .0035, -.2, 1); } else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) C.zoom = clamp(C.zoom * pin / d, .45, 2.5); pin = d; } });
const up = e => { ptr.delete(e.pointerId); pin = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); C.zoom = clamp(C.zoom * Math.exp(e.deltaY * .001), .45, 2.5); held = clock; }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest?.('input,button')) return; const k = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (k) { C.dy += k[0]; C.dp = clamp(C.dp + k[1], -.2, 1); } else if (e.key === ' ') salvo(); else return; held = clock; e.preventDefault(); });

/* ───── 재기 ───── */
const stat = a => { if (!a.length) return null; const b = Float64Array.from(a).sort(), f = x => +x.toFixed(2); return { avg: f(b.reduce((x, y) => x + y, 0) / b.length), p50: f(b[b.length * .5 | 0]), p95: f(b[b.length * .95 | 0]), p99: f(b[b.length * .99 | 0]), max: f(b[b.length - 1]), n: b.length }; };
Object.assign(S, { ships: () => ships, fleet: () => fleet, set: o => { Object.assign(SET, o); for (const k in o) $(k).value = o[k]; label(); if ('dir' in o) windGoal = wrap(fleet.h - SET.dir * D2R); }, view: setView, views: VIEWS, airborne() { let n = 0; for (const x of chips.st) if (x === 1) n++; return n; }, salvo, volley, cam: C, renderer: R, waves, wind, spray, chips, puffs: () => puffs, shots, clear() { for (const k in S.ms) S.ms[k].length = 0; },
  pause(v) { paused = v; last = now(); }, advance(sec, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) simulate(dt, farOf); camera(0, true); }, render() { camera(0, true); draw(); },
  report() { const o = { tier, dpr, size: [W, H], frames: S.frames, simTime: +S.simTime.toFixed(1), errors: S.errors, volleys: S.volleys, shots: shots.fired, hits: S.hits, splashes: S.splashes, maxRoll: S.maxRoll.map(x => +x.toFixed(2)), maxPitch: S.maxPitch.map(x => +x.toFixed(2)), stops: ships.map(v => v.phys.stop), repairs: ships.map(v => v.armor.repairs), anchor: Math.max(...ships.flatMap(v => v.cloths.map(c => c.c.anchorError()))), cloths: ships.map(v => v.cloths.length), calls: R.info.render.calls, tris: R.info.render.triangles, geometries: R.info.memory.geometries, textures: R.info.memory.textures, ms: {} }; for (const k in S.ms) o.ms[k] = stat(S.ms[k]); return o; } });

/* ───── 시작 ───── */
(async () => {
  size(); const bar = p => { $('bar').style.transform = `scaleX(${p})`; return new Promise(r => setTimeout(r, 0)); }; await bar(.04); const mats = materials({ size: tier ? 512 : 1024, aniso: tier ? 4 : 8 });
  ships = await buildFleet(scene, mats, tier, bar); const st = [[32, -56], [0, 0], [-32, 52]], ph = ships.map((v, i) => v.launch({ x: -st[i][1], z: st[i][0], heading: 0, speed: 4.6 })); fleet = new Fleet(ph, { stations: st, speed: 4.8 }); windGoal = wind.dir = -SET.dir * D2R; wind.speed = SET.wind; waves.level = SET.wave / 100; seaDir = waves.dir = windGoal + .12; for (let i = 0; i < 500; i++) waves.step(.05); ph.forEach(s => { s.onSlam = (k, x, y, z) => { for (let i = 0; i < 5; i++) puffs.add(1, x + rr(-1.5, 1.5), y + .4, z + rr(-1.5, 1.5), rr(-2, 2), rr(2.5, 4) + k, rr(-2, 2), .8, rr(2, 3.4), rr(.9, 1.5), rr(.3, .5)); }; });
  sea = new Sea(scene, waves, spray, tier); scene.remove(world.ocean); world.ocean.geometry.dispose(); world.ocean.material.dispose(); world.ocean = sea.mesh; puffs = new Puffs(scene, tier ? 560 : 1400); drawSpray = sprayMesh(scene, spray); drawChips = chipMesh(scene, chips, mats.woodPale);
  const pre = ['golden', 'night'].includes(q.get('preset')) ? q.get('preset') : 'gale'; world.clear(); world.apply(pre, { az: 128, R: 96, wet: 1.7 }); mats.setWin(PRESETS[pre].win); freeFields(); await bar(.95);
  RELOAD.splice(0, 4, 2.2, 1, 5.5, 3.6); ui(); const a0 = auto; auto = false; for (let i = 0; i < 420; i++) simulate(1 / 60); auto = a0; setView(view, true); draw(); draw(); S.clear(); S.maxRoll.fill(0); S.maxPitch.fill(0); S.simTime = 0; await bar(1); ready = true; last = now(); S.t0 = last; $('load').classList.add('off'); setTimeout(() => $('load').remove(), 700); document.documentElement.dataset.ready = '1'; requestAnimationFrame(frame);
})().catch(e => { console.error(e); $('load').textContent = tx.fail; });
