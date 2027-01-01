import { Vector3, Spherical } from 'three/webgpu';
import { create } from './engine.js';
import { globe } from './globe.js';
import { animate } from './cast.js';
import { clamp, lerp, ss } from '../src/util.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'),
  overlay = $('overlay'),
  g = overlay.getContext('2d');
const params = new URLSearchParams(location.search);
const stamp = UsanWatermark('#A3625A');
const labels = {
  en: [
    'Normandy',
    'France',
    'Play',
    'Pause',
    'Loading',
    'Drag to rotate',
    'Time',
    'Unable to load the scene',
  ],
  ko: [
    '노르망디',
    '프랑스',
    '재생',
    '일시정지',
    '불러오는 중',
    '드래그로 회전',
    '시간',
    '장면을 불러올 수 없습니다',
  ],
  ja: [
    'ノルマンディー',
    'フランス',
    '再生',
    '一時停止',
    '読み込み中',
    'ドラッグで回転',
    '時間',
    '読み込みに失敗しました',
  ],
  'zh-TW': ['諾曼第', '法國', '播放', '暫停', '載入中', '拖曳旋轉', '時間', '無法載入場景'],
  'zh-CN': ['诺曼底', '法国', '播放', '暂停', '加载中', '拖动旋转', '时间', '无法加载场景'],
};
const want = params.get('lang') || navigator.language,
  lang =
    { 'zh-hant': 'zh-TW', 'zh-hk': 'zh-TW', zh: 'zh-CN' }[want.toLowerCase()] ||
    [want, want.split('-')[0]].find((k) => labels[k]) ||
    'en';
const L = labels[lang];
document.title = L[0] + ' · usannote.com';
document.documentElement.lang = lang;
$('status').textContent = L[4] + '…';
const note = window.USN_NOTE && USN_NOTE($('frame'));
$('time').ariaLabel = L[6];
const CUTS = [6, 9, 12];
const orbit = { x: 0, y: 0, zoom: 1 };
const reset = () => Object.assign(orbit, { x: 0, y: 0, zoom: 1 });
let engine,
  earth,
  W,
  H,
  time = 0,
  playing = false,
  drag,
  pinch,
  epoch,
  dirty = true,
  ready = false;
const manual = params.has('t') || params.has('bench') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const sphere = new Spherical();
const at = (p, q, fov, near = 0.12) => ({ p, at: q, fov, near });

export function stageTime(s) {
  if (s < 9) return 0.25 + (s - 6) * 0.9;
  if (s < 18) return 0.13 + (s - 12) * 0.6;
  if (s < 22) return 1.18 + s - 18;
  if (s < 26) return 5.18 + (s - 22) * 0.31;
  return 6.42 + (s - 26);
}
function view(C, t, s) {
  if (s === undefined || s < 6) return;
  C.landing = s >= 18;
  C.orbit = !!(orbit.x || orbit.y || orbit.zoom !== 1);
  C.convoy = s >= 6 && s < 9;
  /* 군화 컷: 역광에 묻히는 가죽과 각반에 하늘빛을 보탠다 */
  C.fill.intensity = s >= 22 && s < 26 ? 1.25 : 0.56;
  /* 검사용: landing.shot 에 카메라를 넣으면 그 자리에서 본다 */
  const shot = window.landing?.shot;
  C.pov = s >= 26 && !C.orbit && !shot;
  if (shot) return shot;
  let v;
  if (C.convoy) {
    const u = (s - 6) / 3;
    /* 뭍 쪽에서 다가오는 대형을 마주 본다: 앞은 상륙정, 가운데는 구축함, 수평선까지 함대 */
    v = at([-15 + 11 * u, 17 - 4.5 * u, -58 + 7 * u], [7 + 2 * u, 5.5 + 1.5 * u, 46], 46 - 4 * u, 0.5);
  } else if (s < 15) {
    const u = ss(12, 15, s);
    v = at([-18 + 10 * u, 72 - 54 * u, 24 - 21 * u], [1, 0, -11 - 16 * u], 47);
  } else if (s < 18) {
    const u = ss(15, 18, s);
    v = at([-8 + 6 * u, 18 - 15.4 * u, 3 - 15 * u], [1 + 4 * u, u, -27 - 8 * u], 47 + 4 * u);
  } else if (s < 22) {
    const u = ss(18, 22, s);
    v = at(
      [1.48 - 4.0 * u, 1.69 - 1.0 * u, -92.9 - 8.05 * u],
      [1.86, 1.49 - 0.48 * u, -89.2 - 2.7 * u],
      46 - 8 * u,
    );
  } else {
    const hero = C.men.cast[0],
      o = C.men.list[0];
    hero.C = C;
    const r = animate(hero, o, 0, t, C.groundAt);
    if (s < 26) {
      const u = ss(22, 26, s),
        z = r.z,
        x = r.x;
      v = at(
        /* 앞쪽 낮은 자리에서 마주 본다. 해가 옆에서 들어 가죽 · 각반 · 끈의 결이 서고, 뒤로 바다와 상륙정이 걸린다 */
        [x - 0.86 + 0.3 * u, C.groundAt(x - 0.8, z - 0.8) + 0.2 + 0.05 * u, z - 0.98 + u * 0.34],
        [x + 0.06, C.groundAt(x, z) + 0.17, z + 0.05],
        44,
        0.04,
      );
    } else {
      /* 눈은 머리를 따라가되 움찔하는 고갯짓은 반만 받는다. 시선은 두 손과 총, 그 너머의 절벽이 함께 들어오게 조금 낮춘다 */
      const [x, y, z] = hero.eye,
        k = hero.shock,
        aim = ss(6.9, 7.7, t);
      const p = [x, y + 0.05 + 0.05 * k, z + 0.03 + 0.05 * aim];
      const goal = [
        x + hero.axis[0] * (2.2 + 1.2 * aim) + 0.25 * Math.sin(t * 0.9),
        y - 2.05 + 1.0 * aim + 0.5 * k,
        z - 6,
      ];
      v = at(p, goal, 72, 0.03);
      v.roll = 0.012 * Math.sin(t * 5.2) * (1 - aim) + 0.05 * k;
      if (C.orbit) v.at = [r.x, r.y + 0.84, r.z];
    }
  }
  if (C.orbit) {
    const target = new Vector3(...v.at),
      delta = new Vector3(...v.p).sub(target);
    sphere.setFromVector3(delta);
    sphere.radius = Math.max(s >= 26 ? 1.6 : 0.62, sphere.radius) * orbit.zoom;
    sphere.theta += (orbit.x * Math.PI) / 180;
    sphere.phi = clamp(sphere.phi + (orbit.y * Math.PI) / 180, 0.055, Math.PI - 0.05);
    const pos = delta.setFromSpherical(sphere).add(target);
    pos.y = Math.max(s >= 18 ? Math.max(0.09, C.groundAt(pos.x, pos.z) + 0.12) : 1.4, pos.y);
    v.p = pos.toArray();
    v.roll = 0;
  }
  return v;
}
function resize() {
  const bench = params.has('bench');
  const ratio = Math.min(devicePixelRatio, 1.5, Math.max(1920 / innerWidth, 1080 / innerHeight));
  W = overlay.width = bench ? 1920 : Math.round(innerWidth * ratio);
  H = overlay.height = bench ? 1080 : Math.round(innerHeight * ratio);
  engine?.size(W, H);
  dirty = true;
}
function draw(s) {
  time = clamp(s, 0, 30);
  g.clearRect(0, 0, W, H);
  if (time < 6 || (time >= 9 && time < 12)) {
    const mark = earth(time, orbit, W, H);
    if (mark) {
      const [x, y] = mark,
        fs = Math.max(15, Math.min(W * 0.042, H * 0.038)),
        r = fs * 0.38;
      g.save();
      g.translate(x, y);
      g.strokeStyle = '#ffdc8a';
      g.fillStyle = '#ffdc8a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, r * 0.5, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(0, 0, r * (1.1 + 0.3 * Math.sin(time * 4)), 0, 7);
      g.stroke();
      g.beginPath();
      g.moveTo(r, -r);
      g.lineTo(r * 3, -r * 3);
      g.lineTo(r * 10, -r * 3);
      g.stroke();
      g.shadowColor = '#08121e';
      g.shadowBlur = 6;
      g.font = '600 ' + fs + 'px system-ui';
      g.fillText(L[0], r * 3, -r * 3.7);
      g.font = '500 ' + fs * 0.68 + 'px system-ui';
      g.fillStyle = '#e6edf4';
      g.fillText(L[1], r * 3, -r * 0.68);
      g.restore();
    }
  } else engine.render('normandy', stageTime(time), time);
  /* 큰 자리 옮김(지구 → 함대 → 지도 → 바다)은 구름빛으로 0.3초 덮었다 걷는다. 멈춘 화면에서는 덮지 않는다 */
  const veil = playing ? CUTS.reduce((m, c) => Math.max(m, 1 - Math.abs(time - c) / 0.3), 0) : 0;
  if (veil > 0.003) {
    g.fillStyle = `rgba(66,80,94,${(veil * veil * (3 - 2 * veil)).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  stamp(g, time, W - 14, H - 13, clamp(H * 0.019, 11, 20));
  $('time').value = time;
  $('clock').textContent = '00:' + String(Math.floor(time)).padStart(2, '0') + ' / 00:30';
  note?.place(true);
  dirty = false;
}
let idle;
function wake() {
  clearTimeout(idle);
  document.body.classList.remove('quiet');
  if (playing) idle = setTimeout(() => document.body.classList.add('quiet'), 5000);
}
addEventListener('pointermove', wake);
addEventListener('pointerdown', wake);
addEventListener('keydown', wake);
function play(on) {
  if (!ready) return;
  if (on && time >= 30) time = 0;
  if (on) reset();
  playing = on;
  epoch = performance.now() - time * 1000;
  $('play').textContent = on ? 'Ⅱ' : '▶';
  $('play').ariaLabel = on ? L[3] : L[2];
  $('hint').textContent = on ? '' : L[5];
  document.body.classList.toggle('playing', on);
  wake();
  dirty = true;
}
function loop(now) {
  if (playing) {
    draw((now - epoch) / 1000);
    if (time >= 30) play(false);
  } else if (dirty) draw(time);
  requestAnimationFrame(loop);
}
$('play').onclick = () => play(!playing);
$('time').oninput = (e) => {
  play(false);
  reset();
  time = Number(e.target.value);
  dirty = true;
};
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target !== $('play')) {
    e.preventDefault();
    play(!playing);
  }
  if (e.key === 'Escape') {
    reset();
    dirty = true;
  }
});
/* 멈춘 화면: 한 손가락·마우스로 돌리고, 두 손가락·휠로 당긴다 */
const touch = new Map();
const spread = () => {
  const [a, b] = [...touch.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
};
const grab = () => {
  const [p] = touch.values();
  drag = p && touch.size === 1 ? [p[0], p[1], orbit.x, orbit.y] : null;
  pinch = touch.size === 2 ? [spread(), orbit.zoom] : null;
};
canvas.onpointerdown = (e) => {
  if (!ready || playing) return;
  touch.set(e.pointerId, [e.clientX, e.clientY]);
  canvas.setPointerCapture(e.pointerId);
  grab();
};
canvas.onpointermove = (e) => {
  if (playing || !touch.has(e.pointerId)) return;
  touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch) orbit.zoom = clamp((pinch[1] * pinch[0]) / spread(), 0.45, 2.5);
  else if (drag) {
    orbit.x = drag[2] - ((e.clientX - drag[0]) * 240) / innerWidth;
    orbit.y = clamp(drag[3] + ((e.clientY - drag[1]) * 145) / innerHeight, -120, 120);
  }
  dirty = true;
};
canvas.onlostpointercapture = (e) => {
  touch.delete(e.pointerId);
  grab();
};
canvas.onwheel = (e) => {
  if (playing) return;
  e.preventDefault();
  orbit.zoom = clamp(orbit.zoom * Math.exp(e.deltaY * 0.001), 0.45, 2.5);
  dirty = true;
};
canvas.ondblclick = () => {
  reset();
  dirty = true;
};
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) play(false);
});
async function bench() {
  const device = engine.renderer.backend.device;
  if (!device) throw Error('WebGPU required');
  const out = {
    adapter: device.adapterInfo?.description || device.adapterInfo?.architecture,
    backend: engine.name,
    width: W,
    height: H,
    samples: 60,
  };
  /* 구간마다 8장 예열 뒤 60장. 한 장 = 그리기 요청 직전부터 GPU 가 끝낼 때까지 */
  for (const [name, start, end] of [
    ['earth 0-3', 0, 3],
    ['europe 3-6', 3, 6],
    ['fleet 6-9', 6, 9],
    ['coast 9-12', 9, 12],
    ['approach 12-15', 12, 15],
    ['descent 15-18', 15, 18],
    ['ramp 18-22', 18, 22],
    ['boots 22-26', 22, 26],
    ['pov 26-30', 26, 30],
  ]) {
    const samples = [];
    for (let i = -8; i < 60; i++) {
      const tic = performance.now();
      draw(lerp(start, end, Math.max(0, i) / 60.01));
      await device.queue.onSubmittedWorkDone();
      if (i >= 0) samples.push(performance.now() - tic);
    }
    const sum = samples.reduce((m, v) => m + v, 0);
    samples.sort((m, v) => m - v);
    out[name] = {
      meanMs: +(sum / 60).toFixed(2),
      medianMs: +samples[30].toFixed(2),
      p95Ms: +samples[56].toFixed(2),
      maxMs: +samples[59].toFixed(2),
    };
    $('status').textContent = JSON.stringify(out, null, 2);
    await new Promise((r) => setTimeout(r));
  }
  out.done = true;
  $('status').textContent = JSON.stringify(out, null, 2);
  return out;
}
async function init() {
  resize();
  engine = await create(canvas, {
    w: W,
    h: H,
    view,
    webgl: params.has('webgl'),
    onlost: () => {
      playing = false;
      $('status').hidden = false;
      $('status').textContent = L[7];
    },
  });
  [earth] = await Promise.all([globe(engine.renderer), engine.prepare('normandy')]);
  // Warm the skinned material and the two render pipelines before the clock starts.
  if (!manual) {
    engine.render('normandy', stageTime(20), 20);
    earth(0, orbit, W, H);
    await engine.renderer.backend.device?.queue.onSubmittedWorkDone();
  }
  time = clamp(Number(params.get('t')) || 0, 0, 30);
  draw(time);
  ready = true;
  window.landing = {
    engine,
    draw,
    stageTime,
    orbit,
    play,
    get time() {
      return time;
    },
  };
  if (params.has('bench')) {
    window.landing.bench = await bench();
    return;
  }
  $('status').hidden = true;
  $('controls').hidden = false;
  play(!manual);
  requestAnimationFrame(loop);
}
init().catch((e) => {
  console.error(e);
  $('status').hidden = false;
  $('status').textContent = L[7];
});
