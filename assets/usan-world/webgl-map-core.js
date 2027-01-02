/* 우산노트 · WebGL 지도 마스터 엔진 v2.0 (2027-01-02) — 설명은 docs/USAN_MAP_MASTER.md, 처음 설계는 docs/WEBGL_MAPS_PROGRESS.md
   · 빛, 지형 빛깔, 공기, 이름표 비키기, 길과 대열, 글 자리는 모두 이 파일 한 곳에서 정한다. 편마다 따로 고치지 않는다
   · 지구 위의 지형 메쉬·바다·해안선·국경·경로선·이동체는 WebGL(three.js r188, 저장소의 한 벌), 지명·핀·연표·자막은 그 위의 선명한 2D 글자
   · 글·사실·좌표의 원본은 episodes/<편>/episode.json 하나다. webgl-maps/<편>.json 은 거기서 만든 시각표일 뿐이다(scripts/build_webgl_maps.py)
   · 같은 시각이면 언제나 같은 그림이다. 이동체와 카메라는 앞 장을 기억하지 않는다(이름표의 자리만 기억한다)

   쓰기  import { createMap } from '/assets/usan-world/webgl-map-core.js?v=5';
         const map = await createMap(상자, { key: 'alexander', lang: 'ko' });
         map.show(0);  map.update(37.5, { dt, playing: true });     // 장면 번호, 장면의 몇 %

   나중에 꽂는 자리(훅) — 그래픽·물리, 소리, FPV, GLB 인물 엔진은 이 세 가지만 보고 붙인다. 이 파일은 그 엔진들을 부르지 않는다
     const off = map.on('onSceneChange', e => …)   e = { type, t 초, scene 0부터, no, key, year, title, from, dur }
     map.on('onPinClick', e => …)                  e = { type, t, scene, id, pin: { id, n, year, name, ll }, pan -1~1, distance }
     map.on('*', f) 는 모두. 돌려받은 함수를 부르면 끊긴다. 한 쪽이 던진 오류는 지도를 멈추지 않는다
     map.anchorRegistry                            지도 위의 자리 목록. 핀·지명·이동체가 이미 들어 있고 누구나 더할 수 있다
        .register({ id, ll: [경도, 위도], h: 땅에서 띄우는 높이, kind, data, update(frame) }) → { id, world(Vector3), x, y, visible, pan, distance, move(ll, h), remove() }
        .get(id) · .list(kind) · .matrixAt(ll, 방향(도, 북 0 · 동 90), 크기, h) → Matrix4(땅에 세우는 행렬)
     map.plug({ id, attach(ctx) → { update(frame), dispose() } })   ctx = { THREE, scene, camera, renderer, map }, frame = { t, dt, u, year, calm, quality }
   빛(v2.0 신규)  map.light('dusk') 로 바꾸고 map.light(null) 이면 장면에 맞춰 스스로 고른다. 이름은 LIGHTS 의 아홉 가지
   글 자리(v2.0)  map.safe(위 px, 아래 px): 제목과 자막이 쓰는 높이. 카메라가 그 사이의 가운데에 장면을 담고, 해안선과 길은 글 뒤에서 물러난다
   단위: 지구 반지름 R = 100. 산 높이는 EX 배로 과장한다 */
const HERE = new URL('.', import.meta.url), VER = new URL(import.meta.url).search, DATA = new URL('webgl-maps/', HERE).href;
import { createGlobeAir, GLOBE_GLSL } from './living/adapters/globe.js?v=1';
export const VERSION = '2.0.0', R = 100, EX = 9, LIMIT = { tris: 3e6, active: 4, mask: 9, labelStep: 25, labelTurn: 20, dpr: 1.5, clear: 6 /* 이름표와 병사·배 사이의 여백 px */ };

/* ═ 시간대 프리셋 9종 [신규 2027-01-02] ═ 같은 꼴의 것이 저장소에 없어 새로 만들었다. 시간대는 연출이며 사실을 나타내지 않는다
   sun [방위(도, 북 0 · 동 90), 높이(도)] · key 햇빛 · amb 하늘빛 · gnd 땅에서 되비친 빛 · haze 공기 · sea 바다에 곱하는 빛 · rim 윤곽에 걸리는 빛 · air 공기 세기 · cloud 구름 그림자
   기복 그림이 북서쪽 빛으로 구워져 있으므로 해의 방위는 언제나 서쪽과 북쪽 사이에 둔다(산과 골이 뒤집혀 보이지 않게) */
export const LIGHTS = {
  dawn:      { sun: [-22, 26], key: [.60, .62, .80], amb: [.44, .50, .68], gnd: [.13, .13, .17], haze: [.100, .130, .205], sea: [.90, 1.00, 1.22], rim: [.50, .64, 1.00], air: 1.15, cloud: .5 },
  sunrise:   { sun: [-30, 28], key: [1.14, .82, .58], amb: [.42, .42, .52], gnd: [.17, .13, .10], haze: [.240, .160, .120], sea: [1.10, 1.02, 1.05], rim: [1.05, .66, .40], air: 1.10, cloud: .6 },
  morning:   { sun: [-42, 40], key: [1.06, .98, .82], amb: [.42, .47, .56], gnd: [.16, .14, .11], haze: [.170, .195, .225], sea: [1.05, 1.15, 1.18], rim: [.92, .84, .66], air: 1.00, cloud: 1 },
  noon:      { sun: [-48, 60], key: [1.08, 1.04, .96], amb: [.48, .52, .58], gnd: [.18, .16, .13], haze: [.180, .215, .250], sea: [1.10, 1.25, 1.25], rim: [.80, .82, .84], air: .75, cloud: 1 },
  afternoon: { sun: [-56, 46], key: [1.12, 1.00, .82], amb: [.43, .47, .53], gnd: [.17, .15, .11], haze: [.190, .190, .195], sea: [1.08, 1.16, 1.15], rim: [.95, .84, .62], air: .90, cloud: 1 },
  golden:    { sun: [-66, 32], key: [1.26, .92, .58], amb: [.42, .42, .48], gnd: [.18, .13, .09], haze: [.235, .165, .105], sea: [1.10, 1.06, 1.00], rim: [1.15, .74, .36], air: 1.05, cloud: .8 },
  sunset:    { sun: [-76, 27], key: [1.22, .72, .50], amb: [.41, .38, .52], gnd: [.17, .11, .10], haze: [.225, .120, .110], sea: [1.10, .92, 1.02], rim: [1.20, .56, .34], air: 1.15, cloud: .7 },
  dusk:      { sun: [-82, 28], key: [.66, .56, .76], amb: [.44, .46, .68], gnd: [.13, .12, .16], haze: [.110, .110, .200], sea: [.92, .94, 1.20], rim: [.66, .54, .96], air: 1.15, cloud: .5 },
  night:     { sun: [-40, 42], key: [.44, .56, .82], amb: [.40, .48, .68], gnd: [.10, .12, .16], haze: [.055, .085, .150], sea: [.80, .92, 1.20], rim: [.48, .66, 1.00], air: .90, cloud: .4 }
};
/* 장면의 제목에 때를 가리키는 말이 있으면 그 빛, 없으면 낮의 네 빛을 장면 차례로. 편의 이름은 보지 않는다 */
const WHEN = [[/새벽/, 'dawn'], [/해돋이|일출/, 'sunrise'], [/아침/, 'morning'], [/한낮|정오/, 'noon'], [/노을|석양/, 'sunset'], [/황혼|저녁|해 질/, 'dusk'], [/한밤|밤의|밤에|그날 밤/, 'night']], DAY = ['morning', 'noon', 'afternoon', 'golden'];
export const lightFor = (title, i) => { for (const [re, k] of WHEN) if (re.test(title || '')) return k; return DAY[i % DAY.length]; };

/* ═ 주인공 보조광 · 환경광 · 그림자 · 윤곽빛 [신규 2027-01-02] ═ Astra P0 의 값: 주인공 +25~35%, 환경광 +10~15%, 그림자 +15~20%(그늘을 그만큼 밝힌다)
   앞의 셋은 '없을 때의 몇 배로 밝게'이고 rim 은 세기다. 실제 화소로 잰 값은 scripts/map_master_qa.py 가 확인한다 */
export const ASTRA = { hero: 1.30, amb: 1.12, shadow: 1.18, rim: 1 };
/* 이동체와 유적이 함께 쓰는 빛. c 물체색 · n 법선 · P 세계 자리. uAst = (주인공, 환경광, 그림자, 윤곽빛) */
export const LIT = `uniform vec3 uSunW,uEye,uKey,uAmb,uGnd,uRim;uniform vec4 uAst;
vec3 lit(vec3 c,vec3 n,vec3 P){vec3 v=normalize(uEye-P),u=normalize(P);float s=dot(n,uSunW),d=max(s,0.),h=dot(n,u)*.5+.5,r=pow(1.-max(dot(n,v),0.),2.6);
return c*(uKey*1.16*d+mix(uGnd,uAmb,h)*.86)*(1.+(uAst.x-1.)*.77)+uRim*r*mix(.10,.34,smoothstep(.25,-.45,s))*(.35+.65*h)*uAst.w;}
`;
const LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], RAD = Math.PI / 180, TAU = Math.PI * 2, FOV = 28;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, soft5 = x => { x = cl(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const rgb = h => { h = String(h || '#888').replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const interp = (k, t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mix(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / ((k[i][0] - k[i - 1][0]) || 1)); return k[k.length - 1][1]; };

/* ═ 좌표 풀기 ═ assets/core-v3.js 의 decodeGeom 과 같은 zig-zag varint base64 */
const A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', D64 = new Int8Array(128).fill(-1); for (let i = 0; i < 64; i++) D64[A64.charCodeAt(i)] = i;
function decode(str, sc) {
  const polys = []; let rings = [], ring = [], v = 0, sh = 0, i = 0, lo = 0, la = 0; const end = () => { if (ring.length >= 6) rings.push(ring); ring = []; v = sh = i = 0; };
  for (let n = 0; n <= str.length; n++) {
    const ch = n < str.length ? str.charCodeAt(n) : 124; if (ch === 59) { end(); continue; } if (ch === 124) { end(); if (rings.length) polys.push(rings); rings = []; continue; }
    const d = D64[ch]; if (d < 0) continue; v |= (d & 31) << sh; sh += 5;
    if (!(d & 32)) { const z = (v >>> 1) ^ -(v & 1); v = sh = 0; if (i === 0) lo = z; else if (i === 1) { la = z; ring.push(lo * sc, la * sc); } else if (!(i & 1)) lo += z; else { la += z; ring.push(lo * sc, la * sc); } i++; }
  }
  return polys;
}
/* ═ 다각형 → 칸 그림 ═ 짝홀 규칙의 가로줄 채우기. sub 줄로 나눠 가장자리를 고르게 한다(땅) 또는 번호를 적는다(영토) */
function spans(rings, box, W, H, sub, put) {
  const n = H * sub, rows = new Array(n), kx = W / (box[2] - box[0]), ky = n / (box[3] - box[1]);
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    let x0 = (r[j] - box[0]) * kx, y0 = (box[3] - r[j + 1]) * ky - .5, x1 = (r[i] - box[0]) * kx, y1 = (box[3] - r[i + 1]) * ky - .5; if (y0 === y1) continue; if (y0 > y1) { let q = y0; y0 = y1; y1 = q; q = x0; x0 = x1; x1 = q; }
    const a = Math.max(0, Math.ceil(y0)), b = Math.min(n - 1, Math.ceil(y1) - 1), k = (x1 - x0) / (y1 - y0); for (let y = a; y <= b; y++) (rows[y] || (rows[y] = [])).push(x0 + (y - y0) * k);
  }
  for (let y = 0; y < n; y++) { const q = rows[y]; if (!q) continue; q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) { const a = Math.max(0, q[i]), b = Math.min(W, q[i + 1]); if (b > a) put((y / sub) | 0, a, b); } }
}
function coverage(rings, box, W, H) {
  const A = new Uint8Array(W * H), S = 4, full = 63.75; let acc = new Float32Array(W), row = -1; const flush = () => { if (row >= 0) { const o = row * W; for (let x = 0; x < W; x++) A[o + x] = Math.min(255, acc[x] + .5); } acc.fill(0); };
  spans(rings, box, W, H, S, (y, a, b) => { if (y !== row) { flush(); row = y; } const i = a | 0, j = Math.min(W - 1, b | 0); if (i === j) { acc[i] += (b - a) * full; return; } acc[i] += (i + 1 - a) * full; for (let x = i + 1; x < j; x++) acc[x] += full; acc[j] += (b - j) * full; }); flush(); return A;
}

/* ═ 이름표 자리 ═ 자리(anchor)와 글(label)을 나눈다. 자리는 땅을 그대로 따르고, 글은 정한 방향에 머문다
   방향은 자리가 20px 넘게 움직인 뒤에도 겹칠 때만 바꾸고, 글은 한 장에 25px 넘게 움직이지 않으며, 0.35px 아래의 떨림은 그리지 않는다
   지도가 초당 600px 넘게 흐르는 동안에는 끌려다니지 않고 물러난다. 반대편으로 옮길 때는 핀 위를 가로지르지 않고, 살짝 사라졌다가 새 자리에서 나타난다 */
const DIRS = [[1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]];
class Labels {
  constructor(root) { this.root = root; this.items = []; this.log = { step: 0, jitter: 0, turns: 0, hits: 0 }; this.rects = []; }
  clear() { this.items.forEach(i => i.el.remove()); this.items = []; this.rects = []; }
  add(o) {
    const el = document.createElement(o.button ? 'button' : 'span'), tx = document.createElement('span'); el.className = 'wm-l wm-' + o.kind; if (o.button) el.type = 'button'; tx.textContent = o.text; if (o.html) el.append(...o.html); el.append(tx); el.style.opacity = 0; this.root.append(el);
    const it = Object.assign({ el, dir: -1, ox: 0, oy: 0, x: null, y: null, rx: 0, ry: 0, on: false, seen: false, bad: 0, gap: 9 }, o); it.w = el.offsetWidth; it.h = el.offsetHeight; this.items.push(it); return it;
  }
  measure() { this.items.forEach(i => { i.w = i.el.offsetWidth; i.h = i.el.offsetHeight; }); }
  /* L: 지금 보일 것 [{it, x, y, show}] 중요한 것부터 · keep: 비워 둘 화면 자리 · dt 초 */
  layout(L, keep, W, H, dt, soft) {
    const body = soft || [], near = (r, m) => { for (const u of body) if (r[0] < u[2] + m && r[2] > u[0] - m && r[1] < u[3] + m && r[3] > u[1] - m) return true; return false; };
    const used = keep.slice(), hit = (r, m, c) => { if (near(r, c)) return true; for (const u of used) if (r[0] < u[2] + m && r[2] > u[0] - m && r[1] < u[3] + m && r[3] > u[1] - m) return true; return r[0] < 6 || r[1] < 6 || r[2] > W - 6 || r[3] > H - 6; };
    const off = (it, d, g = it.far || 1) => it.mid ? [-it.w / 2, -it.h / 2] : [DIRS[d][0] * (DIRS[d][1] ? it.gap * .7 : it.gap) * g + (DIRS[d][0] > 0 ? 0 : DIRS[d][0] < 0 ? -it.w : -it.w / 2), DIRS[d][1] * (DIRS[d][0] ? it.gap * .7 : it.gap + 2) * g + (DIRS[d][1] > 0 ? 0 : DIRS[d][1] < 0 ? -it.h : -it.h / 2)], rect = (it, x, y, o) => [x + o[0], y + o[1], x + o[0] + it.w, y + o[1] + it.h], now = new Set();
    const pins = L.filter(l => l.it.dot && l.show); for (const l of pins) used.push([l.x - 10, l.y - 10, l.x + 10, l.y + 10, l.it]);
    for (const l of L) {
      const it = l.it; if (!l.show) { it.px = null; continue; } if (it.px != null && dt > 0 && Math.hypot(l.x - it.px, l.y - it.py) / dt > 600) it.cool = .3; it.px = l.x; it.py = l.y; const own = it.dot ? used.findIndex(u => u[4] === it) : -1, dot = own >= 0 ? used.splice(own, 1)[0] : null; let o, r, ok;
      const first = it.dir < 0, moved = Math.hypot(l.x - it.rx, l.y - it.ry) > LIMIT.labelTurn; if (!first) { o = off(it, it.dir); r = rect(it, l.x, l.y, o); ok = !hit(r, it.on ? 1 : 7, it.on ? LIMIT.clear * .5 : LIMIT.clear + 4); it.bad = ok ? 0 : it.bad + dt; }
      /* [v2.0] 병사 · 배 · 유적이 선 자리는 글자를 얹지 않는 벽이다. 가까운 여덟 방향 → 조금 먼 여덟 방향 → 더 먼 여덟 방향에서 찾고, 그래도 없으면 지나갈 때까지 글자가 물러난다 */
      if (first || (!ok && (moved || it.bad > (near(r, 0) ? .3 : .7)))) {
        for (let m = 0, n = it.mid ? 1 : 8, far = it.mid ? [1] : [1, 2.1, 3.4, 5]; m < n * far.length; m++) { const d = m % n, g = far[m / n | 0], q = off(it, d, g), z = rect(it, l.x, l.y, q); if (!hit(z, 4, LIMIT.clear + 4)) { if (!first && (d !== it.dir || g !== it.far)) { this.log.turns++; if (it.on || it.was) it.cool = .36; } it.dir = d; it.far = g; o = q; r = z; ok = true; break; } }
        it.rx = l.x; it.ry = l.y; it.bad = 0; if (it.dir < 0) { it.dir = 0; o = off(it, 0); r = rect(it, l.x, l.y, o); ok = false; }
      }
      if (dot) used.push(dot); it.ok = ok; if (ok) { used.push(r); if (it.cool > 0) it.cool -= dt; else now.add(it); } it.tx = o[0]; it.ty = o[1]; it.ax = l.x; it.ay = l.y;
    }
    this.rects = [];
    for (const it of this.items) {
      const on = now.has(it); if (on !== it.on) { it.on = on; it.el.style.opacity = on ? 1 : 0; it.el.style.visibility = ''; if (it.button) it.el.tabIndex = on ? 0 : -1; if (on && !it.was) it.x = null; } if (on) it.was = 1; else if ((it.was = Math.max(0, (it.was || 0) - dt * 3)) === 0) continue;
      if (it.ax == null) continue; const k = 1 - Math.exp(-dt * 9); if (it.x == null) { it.ox = it.tx; it.oy = it.ty; } else { it.ox += (it.tx - it.ox) * k; it.oy += (it.ty - it.oy) * k; }
      let x = it.ax + it.ox, y = it.ay + it.oy; if (it.x != null) { const dx = x - it.x, dy = y - it.y, d = Math.hypot(dx, dy); if (d < .35) { x = it.x; y = it.y; } else if (d > LIMIT.labelStep) { x = it.x + dx / d * LIMIT.labelStep; y = it.y + dy / d * LIMIT.labelStep; } this.log.step = Math.max(this.log.step, Math.hypot(x - it.x, y - it.y)); }
      if (x !== it.x || y !== it.y) { it.x = x; it.y = y; it.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; }
      if (on) this.rects.push([x, y, x + it.w, y + it.h]);
    }
    for (let i = 0; i < this.rects.length; i++) for (let j = 0; j < i; j++) { const a = this.rects[i], b = this.rects[j]; if (a[0] < b[2] - 3 && a[2] > b[0] + 3 && a[1] < b[3] - 3 && a[3] > b[1] + 3) { this.log.hits++; i = 1e9; break; } }
    for (const l of pins) this.rects.push([l.x - 10, l.y - 10, l.x + 10, l.y + 10]);
  }
}

/* ═ 셰이더 ═ */
const COMMON = `precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uHgt;uniform vec2 uHs;uniform vec3 uEye;
const float R=${R.toFixed(1)},EX=${EX.toFixed(1)};
vec3 sph(vec2 d){d*=.017453292519943;float c=cos(d.y);return vec3(c*sin(d.x),sin(d.y),c*cos(d.x));}
float hgt(vec2 L){vec2 q=vec2(L.x/360.+.5,.5-L.y/180.)*uHs-.5,i=floor(q),f=q-i;vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.,s0=a+b,s1=c+d;vec2 p0=(i-.5+b/s0)/uHs,p1=(i+1.5+d/s1)/uHs;
 float e=(texture(uHgt,p0).r*s0.x+texture(uHgt,vec2(p1.x,p0.y)).r*s1.x)*s0.y+(texture(uHgt,vec2(p0.x,p1.y)).r*s0.x+texture(uHgt,p1).r*s1.x)*s1.y;return e*e*7000.;}
float lift(vec2 L){return hgt(L)*EX*R/6371000.;}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float n21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(n21(i),n21(i+vec2(1,0)),f.x),mix(n21(i+vec2(0,1)),n21(i+1.),f.x),f.y);}
`;
const LAND_V = COMMON + `in vec2 aLL;out vec2 vL;out vec3 vW;void main(){vL=aLL;vec3 n=sph(aLL);vW=n*(R+lift(aLL));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const LAND_F = COMMON + `in vec2 vL;in vec3 vW;out vec4 o;
uniform sampler2D uLandL,uLandW,uRelL,uRelW,uDep,uPal;uniform highp usampler2D uIdL,uIdW;uniform vec4 uBox,uRLB,uRWB;uniform vec2 uIs;uniform vec3 uSun,uLook,uKey,uAmb,uSeaK;uniform vec4 uAst;uniform float uT,uVeil,uWide;
${GLOBE_GLSL}
float edge(vec2 q,float m){vec2 e=smoothstep(vec2(0),vec2(m),q)*smoothstep(vec2(0),vec2(m),1.-q);return e.x*e.y;}
vec2 inb(vec4 b){return vec2((vL.x-b.x)/(b.z-b.x),(b.w-vL.y)/(b.w-b.y));}
vec4 one(int id){if(id==0)return vec4(0);vec4 a=texelFetch(uPal,ivec2(id,0),0),b=texelFetch(uPal,ivec2(id,1),0),w=texelFetch(uPal,ivec2(id,2),0);float k=w.w;if(w.z>0.&&k>0.&&k<1.){float d=length((vL-w.xy)*vec2(cos(vL.y*.01745),1.)),r=k*w.z*1.12;k=1.-smoothstep(r-w.z*.12,r,d);}vec4 c=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),k);return c;}
vec4 reg(highp usampler2D s,vec2 q){vec2 z=vec2(textureSize(s,0)),p=q*z-.5,i=floor(p),f=smoothstep(0.,1.,p-i);ivec2 a=ivec2(i),m=ivec2(z)-1;
 return mix(mix(one(int(texelFetch(s,clamp(a,ivec2(0),m),0).r)),one(int(texelFetch(s,clamp(a+ivec2(1,0),ivec2(0),m),0).r)),f.x),mix(one(int(texelFetch(s,clamp(a+ivec2(0,1),ivec2(0),m),0).r)),one(int(texelFetch(s,clamp(a+ivec2(1,1),ivec2(0),m),0).r)),f.x),f.y);}
void main(){
 vec2 qw=vec2(vL.x/360.+.5,.5-vL.y/180.),ql=inb(uBox);bool in0=ql.x>0.&&ql.x<1.&&ql.y>0.&&ql.y<1.;float mL=in0?edge(ql,.012):0.;
 float cw=texture(uLandW,qw).r,c0=texture(uLandL,ql).r,cov=mix(cw,c0,mL),g=clamp(fwidth(cov)*.8,.02,.5),land=smoothstep(.5-g,.5+g,cov);
 vec3 N=normalize(vW),V=normalize(uEye-vW),E=normalize(vec3(N.z,0.,-N.x)),No=cross(N,E);
 float st=.11,h=hgt(vL),hx=(hgt(vL+vec2(st,0.))-hgt(vL-vec2(st,0.)))/max(cos(vL.y*.01745),.15),hy=hgt(vL+vec2(0.,st))-hgt(vL-vec2(0.,st));vec3 n=normalize(N-(E*hx+No*hy)*(EX*1.15/(2.*st*111320.)));
 vec3 sun=normalize(E*uSun.x+No*uSun.y+N*uSun.z);float dif=min(max(dot(n,sun),0.)/uSun.z,2.1);
 vec2 rw=inb(uRWB),rl=inb(uRLB);float eL=edge(rl,.05),rel=mix((texture(uRelW,rw).r-.502)*edge(rw,.01),texture(uRelL,rl).r-.502,eL),rl2=clamp(1.+rel*2.1,.30,2.1),sh=rl2*mix(1.,dif,.72);
 /* 땅의 빛깔 [v2.0 신규]: 낮은 땅의 풀빛 · 마른 땅의 황토 · 산의 바위 · 만년설. 위도와 높이, 얼룩 무늬로 고른 모식이다. 밝기는 글자(크림색)가 또렷한 만큼만 */
  float lt=abs(vL.y),m1=texture(livNoise,vL*.041).r,m2=texture(livNoise,vL*.173+.31).g,dry=clamp(smoothstep(47.,32.,lt)*smoothstep(8.,17.,lt)*.80+(m1-.5)*1.10+smoothstep(500.,2000.,h)*.25,0.,1.),cold=smoothstep(54.,68.,lt);
  vec3 alb=mix(vec3(.046,.066,.034),vec3(.112,.088,.052),dry);alb=mix(alb,vec3(.064,.072,.060),cold);alb*=.84+.32*m2;alb=mix(alb,vec3(.105,.092,.078),smoothstep(700.,2600.,h)*.80);float sn=smoothstep(0.,900.,h+(m2-.5)*1100.+rel*2600.-(5050.-max(lt-25.,0.)*112.));alb=mix(alb,vec3(.30,.33,.37),sn*.78);
  vec4 f=in0?reg(uIdL,ql):reg(uIdW,qw);float fa=f.a*.70;vec3 fc=f.rgb/max(f.a,1e-4);alb=mix(alb,fc*(.72+.45*smoothstep(200.,3600.,h)),fa);
  float cs=livShade(vL,uWide),gl=sh*cs,dk=1.-smoothstep(.30,.95,gl);vec3 k=alb*(uKey*gl+uAmb*mix(1.,rl2,.45)*uAst.y)*(1.+(uAst.z-1.)*.96*dk);
/* 바다: 얕은 대륙붕에서 해구까지 */
 float d=texture(uDep,qw).r,near=max(textureLod(uLandW,qw,3.5).r,in0?textureLod(uLandL,ql,4.5).r*mL:0.);vec3 s=mix(vec3(.0046,.0098,.0192),vec3(.0082,.0200,.0345),smoothstep(.18,.62,d));s=mix(s,vec3(.0120,.0290,.0455),near*.75);s*=uSeaK*1.55*mix(1.,cs,.6);
 vec2 wv=vL*vec2(cos(vL.y*.01745),1.)*(54./uWide);float w1=vn(wv*1.6+vec2(uT*.10,uT*.06))*.6+vn(wv*4.1-vec2(uT*.13,-uT*.05))*.4-.5;s*=1.+w1*.34*(1.-near*.6);s+=uKey*vec3(.012,.013,.013)*pow(max(dot(reflect(-sun,normalize(N+(E*w1+No*w1)*.25)),V),0.),9.);
 vec3 c=mix(s,k,land);c=mix(c,livAir(c,vL,h*land,length(vW-uEye),uWide),mix(.55,1.,land));
 float nv=max(dot(N,V),0.),far=1.-nv;c*=mix(.34,1.,smoothstep(.02,.42,nv));c+=vec3(.010,.024,.050)*pow(far,4.)*1.5;
 float fo=dot(N,uLook);c*=mix(.66,1.,smoothstep(cos(min(uWide*.0290,1.50)),cos(min(uWide*.0105,.80)),fo));
 c=srgb(c*uVeil)+(n21(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;
/* 선: 네 점(앞 · 시작 · 끝 · 뒤)으로 이음매 없이 잇는 화면 두께의 띠. 산에 묻히지 않게 깊이를 보지 않고, 지구 뒤쪽만 지운다 */
const LINE_V = COMMON + `in vec2 position;in vec4 p0,p1,p2,p3;uniform vec2 uRes;uniform float uW,uRise;out float vS,vD;out vec4 vC;flat out vec4 vP;
#ifdef ROUTE
uniform vec4 uRc[40],uRp[40];
#endif
#ifdef BORDER
uniform highp sampler2D uPal;uniform float uBa;vec4 pal(int i){vec4 a=texelFetch(uPal,ivec2(i,0),0),b=texelFetch(uPal,ivec2(i,1),0);return mix(a,b,texelFetch(uPal,ivec2(i,2),0).w);}vec4 ln(int i){vec4 a=texelFetch(uPal,ivec2(i,3),0),b=texelFetch(uPal,ivec2(i,4),0);return mix(a,b,texelFetch(uPal,ivec2(i,2),0).w);}
#endif
#ifdef PLAIN
uniform vec4 uC;
#endif
vec3 at(vec2 L){return sph(L)*(R+lift(L)+uRise);}vec2 px(vec4 c){return c.xy/c.w*uRes*.5;}
void main(){gl_Position=vec4(2.,2.,2.,1.);if(p1.w!=p2.w||p1.w<=0.)return;vec3 A=at(p1.xy),B=at(p2.xy),e=uEye/dot(uEye,uEye)*R*R;if(dot(A-e,uEye)<0.||dot(B-e,uEye)<0.)return;mat4 M=projectionMatrix*viewMatrix;vec4 a=M*vec4(A,1.),b=M*vec4(B,1.);if(a.w<.05||b.w<.05)return;
 bool s=position.x<.5;vec4 c=s?a:b,z=M*vec4(at(s?p0.xy:p3.xy),1.);vec2 q=px(c),d=normalize(px(b)-px(a)+1e-5),t=s?q-px(z):px(z)-q;t=length(t)<.01||z.w<.05?d:normalize(t);vec2 m=normalize(d+t+1e-5);float k=1./max(dot(m,d),.45),w=uW;vC=vec4(1);vP=vec4(0,9e9,0,0);
#ifdef ROUTE
 int i=int(p1.w)-1;vC=uRc[i];vP=uRp[i];w=vP.z;if(vC.a<.004)return;
#endif
#ifdef BORDER
 int ia=int(p1.z)/256,ib=int(p1.z)-ia*256;vec4 x=pal(ia),y=ib>0?pal(ib):vec4(0);if(distance(x.rgb*x.a,y.rgb*y.a)<.004)return;vec4 l=ln(ia);if(ib>0){vec4 l2=ln(ib);l=l.a>=l2.a?l:l2;}vC=vec4(l.rgb,l.a*uBa);if(vC.a<.01)return;
#endif
#ifdef PLAIN
 vC=uC;
#endif
 float hw=w*.5+.8;vD=position.y*hw;vP.w=w*.5;vS=s?p1.z:p2.z;q+=vec2(-m.y,m.x)*position.y*hw*k;gl_Position=vec4(q/(uRes*.5)*c.w,c.z,c.w);}`;
const LINE_F = `precision highp float;in float vS,vD;in vec4 vC;flat in vec4 vP;uniform vec4 uMask[40],uZone[8],uGa[20];uniform vec2 uGb[20];uniform int uMn,uZn,uGn;uniform float uVeil,uDpr;out vec4 o;
void main(){float a=vC.a*(1.-smoothstep(vP.w-.5,vP.w+.5,abs(vD)));
#ifdef ROUTE
 if(vS>vP.y||vS<vP.x)discard;
  /* 대열을 꿰뚫지 않는다 [v2.0]: 병사와 배가 선 자리(선두에서 꼬리까지의 알약 꼴) 안에는 길을 그리지 않는다. 제 길도 남의 길도 같다 */
  for(int i=0;i<uGn;i++){vec2 p=gl_FragCoord.xy-uGa[i].xy,b=uGa[i].zw-uGa[i].xy;float d=length(p-b*clamp(dot(p,b)/max(dot(b,b),1.),0.,1.));a*=1.-uGb[i].y*(1.-smoothstep(uGb[i].x,uGb[i].x+9.*uDpr,d));}
#endif
 for(int i=0;i<uMn;i++){vec4 m=uMask[i];vec2 d=max(m.xy-gl_FragCoord.xy,gl_FragCoord.xy-m.zw);a*=smoothstep(0.,1.5,max(d.x,d.y));}
 /* 제목 · 자막 · 막대의 뒤에서는 해안선과 길이 글자를 가로지르지 않게 물러난다 [v2.0]. 조금 남기면 촘촘한 해안선이 겹쳐 진해지므로 모두 지운다 */
  for(int i=0;i<uZn;i++){vec4 m=uZone[i];vec2 d=max(m.xy-gl_FragCoord.xy,gl_FragCoord.xy-m.zw);a*=smoothstep(0.,16.*uDpr,length(max(d,0.)));}
  if(a<.004)discard;o=vec4(vC.rgb,a*uVeil);}`;
const TIP_V = COMMON + `in vec2 position;in vec4 iA,iB,iC;uniform vec2 uRes;uniform float uPx;out vec4 vC;void main(){gl_Position=vec4(2.,2.,2.,1.);vC=iC;if(iC.a<.01)return;vec3 A=sph(iA.xy)*(R+lift(iA.xy)+.02),B=sph(iB.xy)*(R+lift(iB.xy)+.02),e=uEye/dot(uEye,uEye)*R*R;if(dot(A-e,uEye)<0.)return;vec4 a=projectionMatrix*viewMatrix*vec4(A,1.),b=projectionMatrix*viewMatrix*vec4(B,1.);vec2 p=a.xy/a.w*uRes*.5,d=normalize(p-b.xy/b.w*uRes*.5+1e-5);p+=(d*position.y+vec2(d.y,-d.x)*position.x)*uPx;gl_Position=vec4(p/(uRes*.5)*a.w,a.z,a.w);}`;
const UNIT_V = COMMON + `in vec3 position,normal,aCol;in vec4 aExt;in mat4 instanceMatrix;in vec4 iCol,iAn;out vec3 vN,vC,vP;
void main(){vec3 p=position,n=normal;float sw=aExt.y;if(sw!=0.){float a=abs(sw)>1.5?sin(iAn.x*.8+aExt.w*1.5)*.34*iAn.y*sign(sw):sin(iAn.x)*.62*iAn.y*sw;if(abs(sw)>1.5){float c=cos(a),s=sin(a);vec2 q=p.xz-vec2(0.,aExt.w);p.xz=mat2(c,s,-s,c)*q+vec2(0.,aExt.w);}else{float c=cos(a),s=sin(a);vec2 q=p.yz-aExt.zw;p.yz=mat2(c,s,-s,c)*q+aExt.zw;}}
 float cr=cos(iAn.z),sr=sin(iAn.z);p.xy=mat2(cr,sr,-sr,cr)*p.xy;n.xy=mat2(cr,sr,-sr,cr)*n.xy;p.y+=iAn.w;
 vec4 w=instanceMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(instanceMatrix)*n;vC=mix(aCol,iCol.rgb*(.45+.75*dot(aCol,vec3(.33))),aExt.x)*iCol.a;gl_Position=projectionMatrix*viewMatrix*w;}`;
const UNIT_F = `precision highp float;in vec3 vN,vC,vP;${LIT}uniform float uVeil;out vec4 o;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=lit(vC,n,vP)*uVeil;o=vec4(mix(c*12.92,1.055*pow(max(c,1e-4),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`;
/* 바닥: 닿는 그림자(0) · 배가 지나간 물살(1) · 행군하는 발밑의 흙먼지(2, v2.0 신규) */
const DECAL_V = COMMON + `in vec2 position;in mat4 instanceMatrix;in vec4 iAn;out vec2 vU;flat out vec4 vA;void main(){vU=position;vA=iAn;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);}`;
const DECAL_F = `precision highp float;in vec2 vU;flat in vec4 vA;uniform float uVeil,uT;uniform vec3 uKey;uniform vec4 uAst;out vec4 o;void main(){if(vA.x<.5){float a=(1.-smoothstep(.15,1.,length(vU)))*.62*vA.y;a=max(0.,1.-(1.-a)*mix(1.,uAst.z,smoothstep(0.,.25,a)));o=vec4(0.,0.,0.,a*uVeil);return;}
 if(vA.x>1.5){float d=length(vU-vec2(0.,.15)),a=(1.-smoothstep(.10,1.,d))*(.75+.25*sin(vU.x*7.+vA.z*3.+vU.y*5.));o=vec4(uKey*vec3(.46,.38,.27),a*a*.34*vA.y*uVeil);return;}
 float y=(1.-vU.y)*.5,w=.16+y*.84,x=abs(vU.x)/w,e=smoothstep(.55,.90,x)*(1.-smoothstep(.90,1.,x)),m=(1.-smoothstep(0.,.55,x))*.45*(1.-smoothstep(.0,.55,y)),a=(e*.8+m)*pow(1.-y,1.5)*smoothstep(0.,.08,y)*(.82+.18*sin(y*34.-uT*3.))*vA.y;o=vec4(.72,.82,.88,a*.50*uVeil);}`;
const SKY_V = `out vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const SKY_F = `precision highp float;in vec3 vW;uniform vec3 uEye;uniform float uVeil;out vec4 o;void main(){vec3 d=normalize(vW-uEye);float b=dot(uEye,d),m=sqrt(max(dot(uEye,uEye)-b*b,0.)),h=(m-${R.toFixed(1)})/${(R * .032).toFixed(2)};float a=exp(-max(h,0.)*3.4)*(1.-smoothstep(.6,1.,h));o=vec4(vec3(.26,.46,.78),a*.34*uVeil);}`;
const STAR_V = `in vec3 aS;out float vA;uniform float uDpr;void main(){vA=aS.y;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=aS.x*uDpr;}`;
const STAR_F = `precision mediump float;in float vA;uniform float uVeil;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(.80,.86,1.,vA*(1.-smoothstep(.25,1.,d))*uVeil);}`;

const css = `.wm-root{position:absolute;inset:0;overflow:hidden;background:#03060c;touch-action:none;user-select:none;-webkit-user-select:none}.wm-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.wm-lay{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans JP","Noto Sans TC","Noto Sans SC",sans-serif}
.wm-scrim{position:absolute;left:0;right:0;pointer-events:none}.wm-scrim.t{top:0;background:linear-gradient(rgba(3,6,12,.74),rgba(3,6,12,.58) 55%,rgba(3,6,12,0))}.wm-scrim.b{bottom:0;background:linear-gradient(rgba(3,6,12,0),rgba(3,6,12,.44) 36%,rgba(3,6,12,.52))}
.wm-l{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform;transition:opacity .28s ease;text-shadow:0 0 2px #03060c,0 1px 3px #03060c,0 0 7px rgba(3,6,12,.85)}.wm-pin{color:#f4efe2;font-size:14px;font-weight:650;letter-spacing:-.01em;line-height:1.25;padding:1px 2px;border:0;background:none;font-family:inherit}.wm-pin.old{color:#aaa698}.wm-land{color:rgba(232,226,210,.66);font-weight:500;letter-spacing:.10em}.wm-sea{color:rgba(150,182,214,.60);font-style:italic;letter-spacing:.14em}.wm-road{font-size:12px;font-weight:600;color:#e9dcc0}
.wm-dot{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border:0;background:none;padding:0;pointer-events:auto;cursor:pointer;transition:opacity .28s ease;will-change:transform;-webkit-tap-highlight-color:transparent}.wm-dot i{position:absolute;left:12px;top:12px;width:20px;height:20px;box-sizing:border-box;border-radius:50%;background:#0b1220;border:1.5px solid var(--c,#d6b674);color:#f4efe2;font:700 11px/17px Pretendard,sans-serif;text-align:center;font-style:normal}.wm-dot:active{opacity:.78}.wm-dot i{transition:transform .28s ease,color .28s ease}.wm-dot.under i{transform:scale(.45);color:transparent}.wm-dot:focus-visible i{outline:2px solid #fff;outline-offset:2px}
@media (max-width:640px){.wm-pin{font-size:13px}.wm-road{font-size:11px}}@media (prefers-reduced-motion:reduce){.wm-l,.wm-dot,.wm-dot i{transition:none}}`;

let THREE_ = null; const three = () => THREE_ || (THREE_ = import(new URL('vendor/three-r188/three.js', HERE).href).then(T => T, e => { THREE_ = null; throw e; }));
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
async function gray(url, max) { /* 그림 한 장을 밝기 한 겹(R8)으로. 그림판은 바로 비운다 */
  const im = new Image(); im.src = url; try { await im.decode(); } catch (e) { throw new Error('그림을 읽지 못했습니다: ' + url); } const k = Math.min(1, max / im.naturalWidth), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), c = document.createElement('canvas'), A = new Uint8Array(w * h), S = 256; c.width = w; c.height = Math.min(S, h);
  const x = c.getContext('2d', { willReadFrequently: true }); for (let y = 0; y < h; y += S) { const n = Math.min(S, h - y); x.clearRect(0, 0, w, S); x.drawImage(im, 0, -y, w, h); const d = x.getImageData(0, 0, w, n).data; for (let i = 0, o = y * w; i < w * n; i++) A[o + i] = d[i * 4]; } c.width = c.height = 0; im.src = ''; return { A, w, h };
}

export async function createMap(host, opt) {
  opt = opt || {}; const mobile = opt.mobile != null ? opt.mobile : matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), calm = matchMedia('(prefers-reduced-motion: reduce)'), T = await three(), { buildUnits, KIND } = await import(new URL('webgl-maps/units.js' + VER, HERE).href);
  const pack = await json(DATA + opt.key + '.json' + VER), ep = await json(new URL(pack.episode, DATA).href), sc0 = ep.geo.scale || .01, rel = u => new URL(u, DATA).href;
  let lang = LANG.includes(opt.lang) ? opt.lang : 'ko'; const TX = () => ep.i18n && ep.i18n[lang] || {}, LI = () => LANG.indexOf(lang);

  /* ── 자료 ── */
  const Q = mobile ? { h: 2048, rel: 2048, relW: 2048, L: 2560, W: 2048, nx: 360, ny: 260, ox: 2.0 } : { h: 4096, rel: 4096, relW: 4096, L: 4096, W: 4096, nx: 560, ny: 380, ox: 1.2 };
  const [hi, dep, rW, rL] = await Promise.all([gray(DATA + 'world.height.webp' + VER, Q.h), gray(DATA + 'world.depth.webp' + VER, mobile ? 1024 : 2048), gray(rel(pack.world[0]), Q.relW), gray(rel(pack.relief[0]), Q.rel)]);
  const box = pack.box, rings = [].concat(...decode(ep.geo.land, sc0)), bw = box[2] - box[0], bh = box[3] - box[1], LW = Q.L, LH = Math.round(Math.min(LW * 1.2, LW * bh / bw / Math.max(.5, Math.cos((box[1] + box[3]) / 2 * RAD)) * 1)), WB = [-180, -90, 180, 90];
  const landL = coverage(rings, box, LW, LH), landW = coverage(rings, WB, Q.W, Q.W / 2), regs = {}; for (const src of [ep.geo.regions, ep.geo.extra || {}]) for (const n in src) regs[n] = [].concat(...(typeof src[n] === 'string' ? decode(src[n], sc0) : src[n].map(p => p.map(r => Array.isArray(r[0]) ? [].concat(...r) : r))));
  const wrap = lo => ((lo + 180) % 360 + 360) % 360 - 180, landAt = (lo, la) => { lo = wrap(lo); if (lo > box[0] && lo < box[2] && la > box[1] && la < box[3]) return landL[Math.min(LH - 1, ((box[3] - la) / bh * LH) | 0) * LW + Math.min(LW - 1, ((lo - box[0]) / bw * LW) | 0)] > 127; const W = Q.W; return landW[Math.min(W / 2 - 1, cl((90 - la) / 180 * W / 2, 0, 1e9) | 0) * W + Math.min(W - 1, ((lo + 180) / 360 * W) | 0)] > 127; };
  /* 높이: 셰이더와 같은 셈(3차 B-스플라인) */
  function height(lo, la) { const W = hi.w, H = hi.h, qx = (wrap(lo) / 360 + .5) * W - .5, qy = (.5 - la / 180) * H - .5, ix = Math.floor(qx), iy = Math.floor(qy), f = qx - ix, g = qy - iy, B = f => [(1 - f) ** 3 / 6, (4 - 6 * f * f + 3 * f ** 3) / 6, (1 + 3 * f + 3 * f * f - 3 * f ** 3) / 6, f ** 3 / 6], a = B(f), b = B(g); let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += a[i] * b[j] * hi.A[cl(iy + j - 1, 0, H - 1) * W + (((ix + i - 1) % W) + W) % W]; s /= 255; return s * s * 7000; }
  const sph = (lo, la, r, o) => { const c = Math.cos(la * RAD); return (o || new T.Vector3()).set(c * Math.sin(lo * RAD) * r, Math.sin(la * RAD) * r, c * Math.cos(lo * RAD) * r); }, ground = (lo, la, h, o) => sph(lo, la, R + height(lo, la) * EX * R / 6371000 + (h || 0), o);

  /* ── 화면 ── */
  if (!document.getElementById('wm-css')) { const s = document.createElement('style'); s.id = 'wm-css'; s.textContent = css; document.head.append(s); }
  const root = document.createElement('div'), lay = document.createElement('div'); root.className = 'wm-root'; lay.className = 'wm-lay'; const veilT = document.createElement('div'), veilB = document.createElement('div'); veilT.className = 'wm-scrim t'; veilB.className = 'wm-scrim b'; lay.append(veilT, veilB); root.append(lay); host.append(root);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .1, 2000), labels = new Labels(lay); let renderer, canvas, W = 2, H = 2, dpr = 1, level = 0, dead = false, lost = false, recovered = 0, rebuilt = 0;
  const tex = (A, w, h, o) => { o = o || {}; const t = new T.DataTexture(A, w, h, o.format || T.RedFormat, o.type || T.UnsignedByteType); t.unpackAlignment = 1; t.colorSpace = T.NoColorSpace; t.wrapS = o.repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = o.near ? T.NearestFilter : T.LinearFilter; t.minFilter = o.near ? T.NearestFilter : o.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = !!o.mip; t.anisotropy = o.aniso || 1; if (o.internal) t.internalFormat = o.internal; t.needsUpdate = true; return t; };
  const an = mobile ? 4 : 8, pal = new Float32Array(256 * 5 * 4), idL = new Uint8Array(LW * LH), idW = new Uint8Array(Q.W * Q.W / 2), ID = { format: T.RedIntegerFormat, near: true, internal: 'R8UI' };
  const X = { hgt: tex(hi.A, hi.w, hi.h, { repeat: true }), dep: tex(dep.A, dep.w, dep.h, { repeat: true, mip: true }), landL: tex(landL, LW, LH, { mip: true, aniso: an }), landW: tex(landW, Q.W, Q.W / 2, { mip: true, repeat: true, aniso: an }), relL: tex(rL.A, rL.w, rL.h, { mip: true, aniso: an }), relW: tex(rW.A, rW.w, rW.h, { mip: true, aniso: an }), idL: tex(idL, LW, LH, ID), idW: tex(idW, Q.W, Q.W / 2, ID), pal: tex(pal, 256, 5, { format: T.RGBAFormat, type: T.FloatType, near: true }) };
  const MASK = Array.from({ length: 40 }, () => new T.Vector4()), v4 = n => Array.from({ length: n }, () => new T.Vector4()), U = {
    uHgt: { value: X.hgt }, uHs: { value: new T.Vector2(hi.w, hi.h) }, uEye: { value: new T.Vector3() }, uRes: { value: new T.Vector2(2, 2) }, uT: { value: 0 }, uVeil: { value: 1 }, uPal: { value: X.pal }, uMask: { value: MASK }, uMn: { value: 0 }, uDpr: { value: 1 },
    uLandL: { value: X.landL }, uLandW: { value: X.landW }, uRelL: { value: X.relL }, uRelW: { value: X.relW }, uDep: { value: X.dep }, uIdL: { value: X.idL }, uIdW: { value: X.idW }, uBox: { value: new T.Vector4(...box) }, uRLB: { value: new T.Vector4(...pack.relief[1]) }, uRWB: { value: new T.Vector4(...pack.world[1]) }, uIs: { value: new T.Vector2(LW, LH) }, uSun: { value: new T.Vector3(-.52, .46, .72).normalize() }, uSunW: { value: new T.Vector3() }, uKey: { value: new T.Vector3(1, 1, 1) }, uAmb: { value: new T.Vector3(.4, .4, .4) }, uGnd: { value: new T.Vector3() }, uRim: { value: new T.Vector3() }, uSeaK: { value: new T.Vector3(1, 1, 1) }, uAst: { value: new T.Vector4(ASTRA.hero, ASTRA.amb, ASTRA.shadow, ASTRA.rim) }, uZone: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uZn: { value: 0 }, uGa: { value: Array.from({ length: 20 }, () => new T.Vector4()) }, uGb: { value: Array.from({ length: 20 }, () => new T.Vector2()) }, uGn: { value: 0 }, uLook: { value: new T.Vector3(0, 0, 1) }, uWide: { value: 30 } }, air = createGlobeAir(T, { mobile }); Object.assign(U, air.uniforms);
  const sm = (v, f, o) => new T.ShaderMaterial(Object.assign({ glslVersion: T.GLSL3, vertexShader: v.replace(/^precision.*\n?/, ''), fragmentShader: f, uniforms: U }, o)), raw = (v, f, u, o) => new T.RawShaderMaterial(Object.assign({ glslVersion: T.GLSL3, vertexShader: v.replace('precision highp float;', 'precision highp float;uniform mat4 projectionMatrix,viewMatrix;'), fragmentShader: f, uniforms: Object.assign({}, U, u) }, o)), flat = { transparent: true, depthTest: false, depthWrite: false };

  /* ── 지형 메쉬 ── 자세히 볼 범위는 촘촘하게, 그 밖의 지구는 성기게. 한 장이라 이음매가 없다 */
  const axis = (lo, hi, a, b, n, step) => { const o = []; for (let x = lo; x < a - 1e-6; x += (a - lo) / Math.max(1, Math.round((a - lo) / step))) o.push(x); for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); const m = Math.max(1, Math.round((hi - b) / step)); if (hi > b + 1e-6) for (let i = 1; i <= m; i++) o.push(b + (hi - b) * i / m); return o; };
  const gx = axis(-180, 180, Math.max(-180, box[0]), Math.min(180, box[2]), Q.nx, Q.ox), gy = axis(-90, 90, box[1], box[3], Q.ny, Q.ox), ll = new Float32Array(gx.length * gy.length * 2), ix = new Uint32Array((gx.length - 1) * (gy.length - 1) * 6); let n = 0;
  for (const y of gy) for (const x of gx) { ll[n++] = x; ll[n++] = y; } n = 0; for (let j = 0; j < gy.length - 1; j++) for (let i = 0; i < gx.length - 1; i++) { const a = j * gx.length + i, b = a + gx.length; ix[n++] = a; ix[n++] = a + 1; ix[n++] = b; ix[n++] = b; ix[n++] = a + 1; ix[n++] = b + 1; }
  const landG = new T.BufferGeometry(); landG.setAttribute('aLL', new T.BufferAttribute(ll, 2)); landG.setIndex(new T.BufferAttribute(ix, 1)); const add = (g, m, order) => { g.boundingSphere = new T.Sphere(new T.Vector3(), R * 2); const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };
  const ground3 = add(landG, raw(LAND_V, LAND_F), 1);
  const sky = add(new T.SphereGeometry(R * 1.034, 96, 64), sm(SKY_V, SKY_F, { side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 0);
  { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, m = mobile ? 700 : 1300, p = new Float32Array(m * 3), a = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const z = r() * 2 - 1, t = r() * TAU, q = Math.sqrt(1 - z * z); p.set([q * Math.cos(t) * 900, z * 900, q * Math.sin(t) * 900], i * 3); const b = Math.pow(r(), 5); a.set([1 + b * 1.5, .16 + b * .62, 0], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(a, 3)); const o = new T.Points(g, sm(STAR_V, STAR_F, { transparent: true, depthWrite: false })); o.frustumCulled = false; o.renderOrder = -1; scene.add(o); }

  /* ── 선 ── */
  const quad = new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]);
  function strip(cap) { const g = new T.InstancedBufferGeometry(), A = new Float32Array(cap * 4), b = new T.InstancedInterleavedBuffer(A, 4, 1); g.setAttribute('position', new T.BufferAttribute(quad, 2)); g.setIndex([0, 1, 2, 2, 1, 3]); for (let i = 0; i < 4; i++) g.setAttribute('p' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.instanceCount = 0; let k = 0; return { g, A, b, reset() { k = 0; }, line(P, id, s, closed) { const n = P.length / 2, at = (i, p, z) => { A[k++] = P[i * 2]; A[k++] = P[i * 2 + 1]; A[k++] = z; A[k++] = p; }; at(closed ? n - 1 : 0, -id, 0); for (let i = 0; i < n; i++) at(i, id, s ? s(i) : 0); if (closed) { at(0, id, 0); at(1, -id, 0); } else at(n - 1, -id, 0); }, end() { g.instanceCount = Math.max(0, k / 4 - 3); b.clearUpdateRanges(); b.addUpdateRange(0, k); b.needsUpdate = true; } }; }
  const cut = r => { /* 지도 끝(±180°)의 세로선은 해안이 아니다 */ const o = []; let c = []; const m = r.length / 2; for (let i = 0; i <= m; i++) { const a = (i % m) * 2, b = ((i + 1) % m) * 2, edge = Math.abs(r[a]) > 179.9 && Math.abs(r[b]) > 179.9 || r[a + 1] < -88; if (i < m) c.push(r[a], r[a + 1]); else if (c.length) c.push(r[0], r[1]); if (edge) { if (c.length > 2) o.push(c); c = []; } } if (c.length > 2) o.push(c); return o; };
  const coastN = rings.reduce((a, r) => a + r.length / 2 + 6, 0), coast = strip(coastN + 64); let cid = 0; for (const r of rings) { cid++; let wall = false; for (let i = 0; i < r.length; i += 2) if (Math.abs(r[i]) > 179.9 || r[i + 1] < -88) { wall = true; break; } if (wall) cut(r).forEach(c => coast.line(c, ++cid)); else coast.line(r, cid, null, true); } coast.end();
  const coastM = raw(LINE_V, LINE_F, { uW: { value: 1 }, uRise: { value: .004 }, uC: { value: new T.Vector4(.64, .66, .66, .50) } }, Object.assign({ defines: { PLAIN: 1 } }, flat)); add(coast.g, coastM, 4);
  const rivers = [].concat(Object.values(ep.geo.riverLines || {}).map(r => [].concat(...r)), (ep.geo.rivers || []).flatMap(r => typeof r[1] === 'string' ? decodeLine(r[1], sc0) : Array.isArray(r[0]) ? [[].concat(...r)] : [])), river = strip(rivers.reduce((a, r) => a + r.length / 2 + 4, 8)); rivers.forEach((r, i) => river.line(r, i + 1)); river.end(); add(river.g, raw(LINE_V, LINE_F, { uW: { value: 1.1 }, uRise: { value: .004 }, uC: { value: new T.Vector4(.27, .46, .62, .58) } }, Object.assign({ defines: { PLAIN: 1 } }, flat)), 3);
  function decodeLine(s, sc) { return s.split(/[|;]/).filter(Boolean).flatMap(q => decode(q, sc).flat()); }
  const border = strip(Object.values(regs).reduce((a, g) => a + g.reduce((b, r) => b + r.length / 2 + 4, 0), 16)); add(border.g, raw(LINE_V, LINE_F, { uW: { value: 1 }, uRise: { value: .004 }, uBa: { value: .72 } }, Object.assign({ defines: { BORDER: 1 } }, flat)), 3);
  const road = strip(40 * 128), RC = v4(40), RP = v4(40); add(road.g, raw(LINE_V, LINE_F, { uW: { value: 1.3 }, uRise: { value: .02 }, uRc: { value: RC }, uRp: { value: RP } }, Object.assign({ defines: { ROUTE: 1 } }, flat)), 5);
  const tipG = new T.InstancedBufferGeometry(), tA = new Float32Array(40 * 4), tB = new Float32Array(40 * 4), tC = new Float32Array(40 * 4), inst = (A, n) => { const b = new T.InstancedBufferAttribute(A, n); b.setUsage(T.DynamicDrawUsage); return b; }; tipG.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, -.52, -1.25, 0, -.88, .52, -1.25]), 2)); tipG.setIndex([0, 1, 2, 0, 2, 3]); tipG.setAttribute('iA', inst(tA, 4)); tipG.setAttribute('iB', inst(tB, 4)); tipG.setAttribute('iC', inst(tC, 4)); tipG.instanceCount = 0;
  add(tipG, raw(TIP_V, `precision highp float;in vec4 vC;uniform float uVeil;out vec4 o;void main(){o=vec4(vC.rgb,vC.a*uVeil);}`, { uPx: { value: 9 } }, Object.assign({ side: T.DoubleSide }, flat)), 6);

  /* ── 이동체 ── */
  const kit = buildUnits(T), pools = {}, CAP = 128, unitM = raw(UNIT_V, UNIT_F, null, { side: T.DoubleSide });
  function pool(kind) { if (pools[kind]) return pools[kind]; const s = kit.get(kind), g = new T.InstancedBufferGeometry(); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); const M = new Float32Array(CAP * 16), C = new Float32Array(CAP * 4), A = new Float32Array(CAP * 4); g.setAttribute('instanceMatrix', inst(M, 16)); g.setAttribute('iCol', inst(C, 4)); g.setAttribute('iAn', inst(A, 4)); g.instanceCount = 0; return pools[kind] = { g, M, C, A, n: 0, tris: s.userData.tris, mesh: add(g, unitM, 8) }; }
  const DC = 256, dM = new Float32Array(DC * 16), dA = new Float32Array(DC * 4), decG = new T.InstancedBufferGeometry(); decG.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)); decG.setIndex([0, 1, 2, 2, 1, 3]); decG.setAttribute('instanceMatrix', inst(dM, 16)); decG.setAttribute('iAn', inst(dA, 4)); decG.instanceCount = 0; add(decG, raw(DECAL_V, DECAL_F, null, Object.assign({ side: T.DoubleSide }, flat)), 7);

  /* ── 훅과 자리 ── */
  const ears = {}; const on = (k, f) => { (ears[k] = ears[k] || []).push(f); return () => { const i = ears[k].indexOf(f); if (i >= 0) ears[k].splice(i, 1); }; }, emit = (type, e) => { e = Object.assign({ type }, e); for (const f of [...(ears[type] || []), ...(ears['*'] || [])]) try { f(e); } catch (x) { console.warn('[webgl-map] ' + type, x); } };
  const anchors = new Map(), tmp = new T.Vector3(), plugs = new Map();
  function look(a) { ground(a.ll[0], a.ll[1], a.h, a.world); const e2 = U.uEye.value, front = a.world.dot(e2) > R * R * .9995; tmp.copy(a.world).project(camera); a.x = (tmp.x + 1) * W / 2; a.y = (1 - tmp.y) * H / 2; a.visible = front && tmp.z < 1 && a.x > -40 && a.x < W + 40 && a.y > -40 && a.y < H + 40; a.pan = cl(tmp.x, -1, 1); a.distance = a.world.distanceTo(e2); return a; }
  const B = new T.Matrix4(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3();
  function matrixAt(p, deg, size, h, out) { const lo = p[0] * RAD, la = p[1] * RAD; by.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); bx.set(Math.cos(lo), 0, -Math.sin(lo)); bz.crossVectors(by, bx); const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), fx = bz.x * c + bx.x * s, fy = bz.y * c + bx.y * s, fz = bz.z * c + bx.z * s, rx = by.y * fz - by.z * fy, ry = by.z * fx - by.x * fz, rz = by.x * fy - by.y * fx, k = size == null ? 1 : size, q = ground(p[0], p[1], h || 0, tmp); return (out || new T.Matrix4()).set(rx * k, by.x * k, fx * k, q.x, ry * k, by.y * k, fy * k, q.y, rz * k, by.z * k, fz * k, q.z, 0, 0, 0, 1); }
  const anchorRegistry = {
    register(o) { if (!o || !o.id || !Array.isArray(o.ll)) throw new Error('anchorRegistry.register: id 와 ll 이 있어야 합니다'); const a = { id: o.id, ll: o.ll.slice(), h: o.h || 0, kind: o.kind || 'custom', data: o.data, update: o.update, world: new T.Vector3(), x: 0, y: 0, visible: false, pan: 0, distance: 0, move(ll, h) { a.ll[0] = ll[0]; a.ll[1] = ll[1]; if (h != null) a.h = h; }, remove() { if (anchors.get(a.id) === a) anchors.delete(a.id); } }; anchors.set(a.id, a); if (renderer) look(a); dirty = true; return a; },
    get: id => anchors.get(id) || null, list: kind => [...anchors.values()].filter(a => !kind || a.kind === kind), matrixAt: (p, deg, size, h) => matrixAt(p, deg || 0, size, h)
  };
  function plug(p) { if (!p || !p.id || typeof p.attach !== 'function') throw new Error('plug: id 와 attach 가 있어야 합니다'); if (plugs.has(p.id)) throw new Error('plug: 같은 이름이 이미 있습니다 - ' + p.id); const x = p.attach({ THREE: T, scene, camera, get renderer() { return renderer; }, map: api, /* 마스터의 빛을 함께 쓰는 자리: lit(색, 법선, 자리) */ shade: { glsl: LIT, uniforms: U } }) || {}; plugs.set(p.id, x); dirty = true; return () => { if (plugs.delete(p.id) && x.dispose) x.dispose(); dirty = true; }; }

  /* ── 장면 ── */
  let crowd = [], cur = -1, S = null, routes = [], ids = {}, pct = 0, dirty = true, clock = 0, zone = [], regKey = '', pinItems = [], roadItems = [], landItems = [], lastShown = -9, sceneAt = 0; const fac = ep.factions || {}, user = { lo: 0, la: 0, z: 1 }, stat = { maxActive: 0, badShip: 0, badMan: 0, camStep: 0 };
  const tone = c => { const l = c[0] * .30 + c[1] * .55 + c[2] * .15; return c.map(v => mix(l, v, .86) * .78); }, facRGB = k => { const f = fac[k]; if (!f) return [rgb(k && k[0] === '#' ? k : '#8a94a0'), .4, [.6, .65, .7, .5]]; const g = f.globe, c = rgb(f.color); return g ? [tone(g.c0.map((v, i) => mix(v, g.c1[i], .34))), g.alpha, g.line.slice(0, 3).map((v, i) => mix(v, .9, .10)).concat(g.line[3])] : [tone(c.map(v => v * .16)), .55, [...c.map(v => Math.pow(v, .45)), .6]]; };
  const routeRGB = k => { const c = rgb((fac[k] || {}).color || '#d6b674').map(v => Math.pow(v, 1 / 2.2)); return c.map(v => mix(v, .94, .22)); };
  const text = { scene: i => Object.assign({}, ep.scenes[i], (TX().scenes || [])[i]), pin: (i, j) => { const p = ep.scenes[i].pins[j], t = (((TX().scenes || [])[i] || {}).pins || [])[j] || (p.i18n || {})[lang] || {}; return Object.assign({}, p, t); }, label(l) { if (l[0] === 'F') return ((lang !== 'ko' && TX().fa || {})[l[1]]) || fac[l[1]].name; const q = TX().labels || {}; return q[l[1]] || q[l[1].split('@')[0]] || ep.labels[l[1]][0]; }, road: s => lang === 'ko' ? s : (TX().arrowLabels || {})[s] || '', sea: i => (lang !== 'ko' && (TX().sealabs || [])[i]) || ep.seas[i].name || ep.seas[i].text };

  function regions(i) { /* 이 장면에 나오는 영토만 칸에 번호로 적는다. 같은 묶음이면 다시 그리지 않는다 */
    const t = pack.scenes[i].terr, names = [...new Set([...Object.keys(t.base), ...t.ev.map(e => e[0])])].filter(n => regs[n]), key = names.join('|'); ids = {}; names.forEach((n, j) => { ids[n] = j + 1; }); if (key === regKey) return; regKey = key; idL.fill(0); idW.fill(0);
    for (const n of names) { const k = ids[n]; spans(regs[n], box, LW, LH, 1, (y, a, b) => { const x0 = Math.ceil(a - .5), x1 = Math.ceil(b - .5); if (x1 > x0) idL.fill(k, y * LW + x0, y * LW + x1); }); spans(regs[n], WB, Q.W, Q.W / 2, 1, (y, a, b) => { const x0 = Math.ceil(a - .5), x1 = Math.ceil(b - .5); if (x1 > x0) idW.fill(k, y * Q.W + x0, y * Q.W + x1); }); }
    X.idL.needsUpdate = X.idW.needsUpdate = true;
    const at = (lo, la) => { if (lo > box[0] && lo < box[2] && la > box[1] && la < box[3]) return [idL[Math.min(LH - 1, ((box[3] - la) / bh * LH) | 0) * LW + Math.min(LW - 1, ((lo - box[0]) / bw * LW) | 0)], landAt(lo, la)]; const w = Q.W; return [idW[Math.min(w / 2 - 1, ((90 - la) / 180 * w / 2) | 0) * w + Math.min(w - 1, ((wrap(lo) + 180) / 360 * w) | 0)], landAt(lo, la)]; };
    border.reset(); let id = 0; const E = bw / LW * 2.2; /* 국경: 옆 영토의 번호까지 적어, 색이 같은 사이와 바다 쪽(해안선이 이미 있다)에는 긋지 않는다 */
    for (const n of names) for (const r of regs[n]) { const k = ids[n], m = r.length / 2, z = new Int32Array(m); for (let j = 0; j < m; j++) { const a = j * 2, b = ((j + 1) % m) * 2, x = (r[a] + r[b]) / 2, y = (r[a + 1] + r[b + 1]) / 2, dx = r[b] - r[a], dy = r[b + 1] - r[a + 1], l = Math.hypot(dx, dy) || 1, p = at(x - dy / l * E, y + dx / l * E), q = at(x + dy / l * E, y - dx / l * E), o = p[0] === k ? q : q[0] === k ? p : p[1] ? p : q; z[j] = !p[1] || !q[1] || o[0] && o[0] < k ? 0 : k * 256 + o[0]; } border.line(r, ++id, j => z[j] || 0, true); } border.end();
  }
  /* 경로의 밝은 동안: 지금 쓰이는 길만, 동시에 넷까지. 끝난 길은 옅은 자취로 남았다가 사라진다(S41) */
  function plan(i) { const L = pack.scenes[i].routes.map(r => { const c = [0]; for (let j = 1; j < r.ll.length; j++) { const a = r.ll[j - 1], b = r.ll[j]; c.push(c[j - 1] + Math.hypot((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * RAD), b[1] - a[1])); } const T0 = c[c.length - 1] || 1e-6; return { r, c: c.map(v => v / T0), len: T0, s: r.k[0][0], e: r.k[r.k.length - 1][0], rgb: routeRGB(r.c), tint: rgb((fac[r.c] || {}).color || '#caa35c') }; }), by = [...L].sort((a, b) => a.s - b.s), dur = pack.scenes[i].dur, hold = 600 / dur, out = 150 / dur;
    by.forEach((a, n) => { const next = by.slice(n + 1), four = next[LIMIT.active - 1], after = next.find(b => b.s >= a.e - .01); a.off = Math.min(four ? four.s : 1e9, Math.max(a.e + hold, after ? after.s : 1e9)); a.out = out; a.end = a.off + 700 / dur; }); return L; }
  const strength = (a, t) => t < a.s ? 0 : ss(a.s, a.s + 1, t) * mix(.82, .11, ss(a.off - a.out, a.off, t)) * (1 - ss(a.off + a.out, a.end, t));
  function along(a, s, o) { const c = a.c, L = a.r.ll; s = cl(s, 0, 1); let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (c[m] <= s) lo = m; else hi = m; } const f = (s - c[lo]) / ((c[hi] - c[lo]) || 1); o[0] = L[lo][0] + (L[hi][0] - L[lo][0]) * f; o[1] = L[lo][1] + (L[hi][1] - L[lo][1]) * f; return o; }

  /* ── 빛 ── */
  let lightSet = null, lightNow = '', LT = LIGHTS.noon; function relight() { const k = lightSet || (S && S.light) || opt.light || lightFor(cur < 0 ? '' : ep.scenes[cur].title, Math.max(0, cur)); lightNow = LIGHTS[k] ? k : 'noon'; LT = LIGHTS[lightNow]; const a = LT.sun[0] * RAD, e = LT.sun[1] * RAD; U.uSun.value.set(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)); U.uKey.value.set(...LT.key); U.uAmb.value.set(...LT.amb); U.uGnd.value.set(...LT.gnd); U.uRim.value.set(...LT.rim); U.uSeaK.value.set(...LT.sea); dirty = true; }

  function show(i, o) {
    i = cl(i | 0, 0, pack.scenes.length - 1); const from = cur; cur = i; S = pack.scenes[i]; relight(); routes = plan(i); regions(i); user.lo = user.la = 0; user.z = 1; sceneAt = performance.now(); road.reset(); routes.forEach((a, n) => road.line([].concat(...a.r.ll), n + 1, j => a.c[j])); road.end(); for (const a of [...anchors.values()]) if (a.kind !== 'custom') a.remove(); texts(); pct = 0; dirty = true;
    const t = text.scene(i); emit('onSceneChange', { t: 0, scene: i, no: ep.scenes[i].no || i + 1, key: pack.key, year: ep.scenes[i].endYear != null ? ep.scenes[i].endYear : ep.scenes[i].year, title: t.title, from, dur: S.dur }); return api;
  }
  /* 길 이름의 자리: 원본에 적힌 자리가 제 길에서 길 길이의 12% 안(또는 2.5도 안)이면 그대로, 멀면(옛 평면 지도용 자리) 길의 한가운데 */
  function seat(a, q) { const mid = along(a, .5, []); if (!(q.lx || q.ly)) return mid; let d = 1e9; for (const p of a.r.ll) { const w = Math.round((p[0] - q.lx) / 360) * 360; d = Math.min(d, Math.hypot((p[0] - w - q.lx) * Math.cos(q.ly * RAD), p[1] - q.ly)); } return d < Math.max(Math.min(2.5, a.len * .5), a.len * .12) ? [q.lx, q.ly] : mid; }
  function texts() {
    labels.clear(); lay.querySelectorAll('.wm-dot').forEach(e => e.remove()); const s = ep.scenes[cur];
    pinItems = S.pins.map(([j, at], k) => { const p = text.pin(cur, j), b = document.createElement('button'), q = document.createElement('i'), c = (fac[p.color] || {}).color || '#d6b674', a = anchorRegistry.register({ id: 'pin:' + (p.id || cur + '-' + j), ll: p.ll, kind: 'pin', data: { n: p.n || j + 1, scene: cur } }); b.className = 'wm-dot'; b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-label', (p.n || j + 1) + ' ' + p.name); q.textContent = p.n || j + 1; b.append(q); b.style.opacity = 0; b.addEventListener('click', () => emit('onPinClick', { t: pct / 100 * S.dur, scene: cur, id: p.id, pin: { id: p.id, n: p.n || j + 1, year: p.year || p.yearTxt, name: p.name, ll: p.ll, index: j }, pan: a.pan, distance: a.distance })); lay.append(b); return { k, at, a, b, it: labels.add({ kind: 'pin', text: p.short || p.name, dot: true, gap: 13 }) }; });
    roadItems = routes.map((a, n) => { const q = (s.arrows || [])[a.r.i] || {}, t = q.label && text.road(q.label); return t ? { a, an: anchorRegistry.register({ id: 'road:' + n, ll: seat(a, q), kind: 'label' }), it: labels.add({ kind: 'road', text: t, gap: 5 }) } : null; }).filter(Boolean);
    const size = v => cl(v * (W < 640 ? .82 : 1), 10, 19); landItems = S.lab.map((l, n) => { const it = labels.add({ kind: 'land', text: text.label(l), mid: true }); it.el.style.fontSize = size(l[4] || 12) + 'px'; it.size = l[4] || 12; it.reg = l[5]; return { an: anchorRegistry.register({ id: 'land:' + n, ll: [l[2], l[3]], kind: 'label' }), it }; }).concat((ep.seas || []).map((l, n) => { const it = labels.add({ kind: 'sea', text: text.sea(n), mid: true }); it.el.style.fontSize = size(l.size || 11) + 'px'; it.size = 1; return { an: anchorRegistry.register({ id: 'sea:' + n, ll: l.ll, kind: 'label' }), it }; })).sort((a, b) => b.it.size - a.it.size); labels.measure();
  }

  const P0 = [0, 0], P1 = [0, 0], P2 = [0, 0];
  /* ── 카메라 ── 대목마다 정해 둔 창을 부드럽게 잇는다. 시각만으로 셈하므로 되감아도 같은 구도다 */
  const camQ = { p: new T.Vector3(), h: 0, d: 0 }, cA = new T.Vector3(), cB = new T.Vector3();
  let safeT = 0, safeB = 0; /* 제목과 자막이 쓰는 높이(px). 장면은 그 사이에 담는다 */
  function dist(k) { const c = Math.max(.25, Math.cos(k[2] * RAD)), pad = opt.pad || { x: .84, y: Math.min(.60, (H - safeT - safeB) / H * (H < 520 ? .55 : .72)) }, tv = Math.tan(FOV * RAD / 2), th = tv * W / H, full = R / Math.sin(Math.atan(Math.min(tv * Math.min(.92, (H - safeT - safeB) / H * 1.34), th * .96))) - R, a = s => Math.sin(Math.min(s, 80) * RAD) * R; return Math.min(full, Math.max(a(k[3] * c) / (th * pad.x), a(k[4]) * .74 / (tv * pad.y), 2.2) + R * (1 - Math.cos(Math.min(70, Math.max(k[3] * c, k[4])) * RAD)) * .55); }
  function camera0(t) { const K = S.cam, D = S.dur; let d = dist(K[0]); sph(K[0][1], K[0][2], 1, cA); for (let i = 1; i < K.length; i++) { const k = K[i]; if (t <= k[0]) break; sph(k[1], k[2], 1, cB); const dd = dist(k), far = cA.angleTo(cB), dm = Math.max(d, dd) * (1 + Math.min(1.1, far * R / Math.max(d, dd) * .55) * .5), px = far * R * H / (2 * dm * Math.tan(FOV * RAD / 2)) + Math.abs(Math.log(dd / d)) * Math.max(W, H) * .35, /* 화면에서 초당 500px 안팎을 넘지 않게. 길면 다음 이동과 겹쳐 잇는다 */ span = (calm.matches ? .01 : cl(px * 1.875 / 500, 2.4, 9)) / D * 100, u = soft5((t - k[0]) / span), hop = Math.sin(Math.PI * u) * Math.min(1.1, far * R / Math.max(d, dd) * .55); if (far > 1e-5) { const q = Math.sin(far), a = Math.sin((1 - u) * far) / q, b = Math.sin(u * far) / q; cA.multiplyScalar(a).addScaledVector(cB, b).normalize(); } d = Math.exp(mix(Math.log(d), Math.log(dd), u)) * (1 + hop * .5); } camQ.p.copy(cA); camQ.d = d; return camQ; }
  /* 선두가 화면 밖으로 나가려 할 때(세로 화면의 긴 항로, 지구본을 크게 볼 때)만 지금 나아가는 무리의 선두 쪽으로 옮긴다. 들어오면 그대로 둔다 */
  const cC = new T.Vector3(), cD = new T.Vector3(); function lead(t, c) { const tall = 1 - ss(.75, 1.05, W / H), u1 = 100 / S.dur; const half = Math.atan(Math.tan(FOV * RAD / 2) * Math.min(W / H, 1.05)) * c.d / R / RAD; let sum = 0, need = 0; cC.set(0, 0, 0); for (const a of routes) { const w = soft5((t - a.s + u1) / (6 * u1)) * (1 - soft5((t - a.e - u1) / (6 * u1))); if (w <= 0) continue; along(a, interp(a.r.k, t), P0); sph(P0[0], P0[1], 1, cD); need = Math.max(need, cD.angleTo(c.p) / RAD * w); cC.addScaledVector(cD, w); sum += w; } if (!sum || cC.lengthSq() < 1e-6) return; const same = ss(.45, .9, cC.length() / sum); cC.normalize(); const ang = cC.angleTo(c.p), k = same * (1 - ss(55, 95, ang / RAD)) * ss(mix(.85, .55, tall), mix(1.7, 1.35, tall), need / Math.max(1, Math.min(half, mix(48, 70, tall)))) * Math.min(1, sum) * .75 * Math.max(tall, ss(80, 200, c.d)); if (k > 0 && ang > 1e-4) { const q = Math.sin(ang), x = Math.sin((1 - k) * ang) / q, y = Math.sin(k * ang) / q; c.p.multiplyScalar(x).addScaledVector(cC, y).normalize(); } }
  function aim(t) {
    const c = camera0(t); lead(t, c); let la = Math.asin(c.p.y) / RAD, lo = Math.atan2(c.p.x, c.p.z) / RAD; la = cl(la + user.la, -78, 80); lo += user.lo; const d = cl(c.d * user.z, 1.6, R * 5), full = ss(24, 200, d), tilt = mix(47, 0, full) * RAD * (opt.flat ? 0 : 1), y0 = opt.shift != null ? opt.shift : safeT || safeB ? (safeB - safeT) / 2 / H : .05; matrixAt([lo, la], 0, 1, 0, B); const e = B.elements, tg = tmp.set(e[12], e[13], e[14]), U3 = by.set(e[4], e[5], e[6]), N3 = bz.set(e[8], e[9], e[10]);
    /* 산꼭대기를 따라 오르내리지 않게 보는 점은 언제나 해수면에 둔다 */ tg.copy(U3).multiplyScalar(R); camera.position.copy(tg).addScaledVector(U3, d * Math.cos(tilt)).addScaledVector(N3, -d * Math.sin(tilt)); camera.up.copy(N3); camera.lookAt(tg); camera.near = Math.max(.05, d * .05); camera.far = d + R * 9 + 900; camera.aspect = W / H; camera.setViewOffset(W, H, 0, H * y0, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    U.uEye.value.copy(camera.position); U.uLook.value.copy(U3); const E3 = bx.set(e[0], e[1], e[2]), s = U.uSun.value; U.uSunW.value.set(0, 0, 0).addScaledVector(E3, s.x).addScaledVector(N3, s.y).addScaledVector(U3, s.z).normalize(); U.uWide.value = 2 * d * Math.tan(FOV * RAD / 2) * Math.max(1, Math.min(1.9, W / H)) / (R * RAD); return d;
  }

  /* ── 영토 색 ── */
  function paint(t) { pal.fill(0); const T0 = S.terr, put = (row, i, c) => { const o = (row * 256 + i) * 4; pal[o] = c[0]; pal[o + 1] = c[1]; pal[o + 2] = c[2]; pal[o + 3] = c[3]; }, fade = ss(0, .9, Math.max(t / 100 * S.dur, calm.matches ? 9 : 0)), now = {}; for (const n in T0.base) now[n] = T0.base[n]; const act = {}; for (const e of T0.ev) { if (t >= e[4]) now[e[0]] = e[2]; else if (t > e[3]) act[e[0]] = e; } for (const n in ids) { const i = ids[n], e = act[n], a = now[n] ? facRGB(now[n]) : null, b = e ? facRGB(e[2]) : a, no = [0, 0, 0, 0]; put(0, i, a ? [...a[0], a[1] * fade] : b ? [...b[0], 0] : no); put(1, i, b ? [...b[0], b[1] * fade] : no); put(3, i, a ? a[2] : no); put(4, i, b ? b[2] : no); if (e) { let far = 0; if (e[5]) for (const r of regs[n]) for (let j = 0; j < r.length; j += 8) far = Math.max(far, Math.hypot((r[j] - e[5][0]) * Math.cos(r[j + 1] * RAD), r[j + 1] - e[5][1])); put(2, i, [e[5] ? e[5][0] : 0, e[5] ? e[5][1] : 0, far, cl((t - e[3]) / (e[4] - e[3]), 0, 1)]); } else put(2, i, [0, 0, 0, a ? 1 : 0]); } X.pal.needsUpdate = true; }

  /* 지구본을 통째로 볼 때는 화면 아래쪽(남반구)의 모형이 거꾸로 매달려 보인다. 멀어질수록 모형의 위를 화면의 위쪽으로 기울인다. 나아가는 방향은 그대로다 */
  const lU = new T.Vector3(), lF = new T.Vector3(), lR = new T.Vector3(), lC = new T.Vector3(); function upright(M, d) { const k = ss(60, 200, d); if (!k) return; const e = M.elements, z = Math.hypot(e[4], e[5], e[6]); lU.set(e[4], e[5], e[6]).divideScalar(z); lF.set(e[8], e[9], e[10]).divideScalar(z); lC.setFromMatrixColumn(camera.matrixWorld, 1); lU.addScaledVector(lC, 1.5 * k).normalize(); lF.addScaledVector(lU, -lF.dot(lU)); if (lF.lengthSq() < .02) return; lF.normalize(); lR.crossVectors(lU, lF); for (let i = 0; i < 3; i++) { e[i] = lR.getComponent(i) * z; e[4 + i] = lU.getComponent(i) * z; e[8 + i] = lF.getComponent(i) * z; } }

  /* ── 이동체 놓기 ── 배는 물 위에만, 사람·말·수레·전차는 땅 위에만(M01·M02). 둘레까지 살펴 걸치면 줄어들어 사라진다 */
  const room = (p, r, sea) => { let bad = 0; const c = Math.max(.2, Math.cos(p[1] * RAD)); if (landAt(p[0], p[1]) === sea) return 0; for (let i = 0; i < 8; i++) if (landAt(p[0] + Math.cos(i * .785) * r / c, p[1] + Math.sin(i * .785) * r) === sea) bad++; return cl(1 - bad / 2.5, 0, 1); };
  let marks = []; /* 이번 장에 놓은 이동체 [길 번호, 무리, 차례, 규격] */
  function movers(t, d) {
    marks = []; for (const k in pools) pools[k].n = 0; let dn = 0, tip = 0, lit = 0; const wpp = d * 2 * Math.tan(FOV * RAD / 2) / H, small = W < 640 ? .86 : 1, dur = S.dur; RC.forEach(v => v.set(0, 0, 0, 0));
    routes.forEach((a, n) => {
      const s = strength(a, t), head = interp(a.r.k, t); if (s > .121) lit++; RC[n].set(a.rgb[0], a.rgb[1], a.rgb[2], s); RP[n].set(0, t >= a.s ? head : -1, (s > .2 ? W < 640 ? 1.5 : 1.3 : 1.1) * dpr, 0); if (s < .004 || t < a.s) { anchors.delete('unit:' + n); return; }
      const live = ss(a.s, a.s + 1.2, t) * (1 - ss(a.off - a.out, a.off, t)), v = (interp(a.r.k, t + .2) - interp(a.r.k, t - .2)) / .4 * 100 / dur, run = ss(0, .004, Math.abs(v)); let shown = 0;
      for (const kind of a.r.u) { if (!kind || live < .01) continue; const K = KIND[kind], sea = K.at === 'sea', air = K.at === 'air', size = K.px * small * wpp, sd = size / (R * RAD), gap = Math.min(K.gap * sd / a.len, .9 / K.rows), pl = pool(kind), walk = head * a.len / (sd * K.step) * Math.PI * 2;
        for (let r = 0; r < K.rows; r++) for (let c = 0; c < K.cols; c++) {
          if (pl.n >= CAP) break; const wing = kind === 'plane' ? Math.abs(c - (K.cols - 1) / 2) * .6 : 0, q = head - (r + wing) * gap - (K.at === 'land' ? .25 * gap : 0); if (q < 0 && r) continue; along(a, q, P0); const w = Math.max(.006, Math.min(.06, sd * .7 / a.len)); along(a, q - w, P1); along(a, q + w, P2); const cs = Math.max(.2, Math.cos(P0[1] * RAD)), dx = (P2[0] - P1[0]) * cs, dy = P2[1] - P1[1], l = Math.hypot(dx, dy) || 1, jit = K.at === 'land' && K.cols > 1 ? Math.sin((r * 7.1 + c * 3.7 + n) * 12.9) * .10 : 0, side = (c - (K.cols - 1) / 2 + jit) * K.lat * sd; P0[0] += dy / l * side / cs; P0[1] -= dx / l * side;
          const fit = air ? 1 : room(P0, K.r * sd, sea), z = size * live * fit * ss(-.5 * gap, .4 * gap, q); if (z < size * .38) continue; /* 사라지는 부대가 점으로 남지 않게 */ shown = Math.max(shown, fit); if (sea && landAt(P0[0], P0[1])) stat.badShip++; if (K.at === 'land' && !landAt(P0[0], P0[1])) stat.badMan++;
          const i = pl.n++; marks.push([n, pl, i, K, live]); const deg = Math.atan2(dx, dy) / RAD, ph = r * 1.9 + c * 2.7 + n, still = calm.matches ? 0 : 1; matrixAt(P0, deg, z, air ? size * .9 : 0, B); upright(B, d); pl.M.set(B.elements, i * 16); pl.C.set([a.tint[0], a.tint[1], a.tint[2], 1], i * 4); pl.A.set([walk + ph, run * still, sea ? Math.sin(clock * .2 * TAU + ph) * .03 * still : air ? Math.sin(clock * .5 + ph) * .05 * still : 0, sea ? Math.sin(clock * .17 * TAU + ph) * .012 * still - .02 : K.at === 'land' && K.cols ? Math.abs(Math.sin(walk + ph)) * .018 * run * still : 0], i * 4);
          if (dn < DC - 2) { const g = sea ? .30 : .34; matrixAt(P0, deg, 1, size * .02, B); const e = B.elements, sx = z * (kind === 'plane' ? .46 : g), sz = z * (sea || kind === 'tank' || kind === 'wagon' || kind === 'plane' ? .56 : K.cols === 1 || kind === 'cav' ? .46 : .30); for (let k = 0; k < 3; k++) { e[k] *= sx; e[8 + k] *= sz; } dM.set(e, dn * 16); dA.set([0, air ? .5 : 1, 0, 0], dn * 4); dn++; if (sea && run > .05) { const m = z * .95; for (let k = 0; k < 3; k++) { e[k] *= z * .42 / sx; e[8 + k] *= m / sz; e[12 + k] -= e[8 + k] * .78; } dM.set(e, dn * 16); dA.set([1, run * fit * live, 0, 0], dn * 4); dn++; }
            else if (K.at === 'land' && run > .05 && still) { const m = z * .42; for (let k = 0; k < 3; k++) { e[k] *= m / sx; e[8 + k] *= m * 1.25 / sz; e[12 + k] -= e[8 + k] * .55; } dM.set(e, dn * 16); dA.set([2, run * fit * live, ph, 0], dn * 4); dn++; } }
        } }
      along(a, head, P0); let u = anchors.get('unit:' + n); if (!u) u = anchorRegistry.register({ id: 'unit:' + n, ll: P0, kind: 'unit', data: { route: a.r.i, units: a.r.u } }); u.move(P0); { const K = KIND[a.r.u.find(k => k) || ''], q = live > .2 && K ? K.px * small : 0; if (q) { along(a, head - K.rows * K.gap * q * wpp / (R * RAD) / a.len, P1); tmp.copy(ground(P1[0], P1[1], 0, bx)).project(camera); const x = (tmp.x + 1) * W / 2, y = (1 - tmp.y) * H / 2, z = look(u), h = q * .8; u.data.box = [Math.min(0, x - z.x) - h, Math.min(0, y - z.y) - h, Math.max(0, x - z.x) + h, Math.max(0, y - z.y) + h]; } else u.data.box = null; }
      if (head > .01) { along(a, head - Math.min(.03, head * .5), P1); tA.set([P0[0], P0[1], 0, 0], tip * 4); tB.set([P1[0], P1[1], 0, 0], tip * 4); tC.set([a.rgb[0], a.rgb[1], a.rgb[2], s * (1 - shown * live)], tip * 4); tip++; }
    });
    tipG.instanceCount = tip; for (const k of ['iA', 'iB', 'iC']) tipG.attributes[k].needsUpdate = true; for (const k in pools) { const p = pools[k]; p.g.instanceCount = p.n; p.mesh.visible = p.n > 0; if (p.n) for (const q of ['instanceMatrix', 'iCol', 'iAn']) { const b = p.g.attributes[q]; b.clearUpdateRanges(); b.addUpdateRange(0, p.n * b.itemSize); b.needsUpdate = true; } } decG.instanceCount = dn; decG.attributes.instanceMatrix.needsUpdate = decG.attributes.iAn.needsUpdate = true; stat.maxActive = Math.max(stat.maxActive, lit); stat.active = lit;
  }

  /* ── 이동체가 화면에서 차지한 자리 [v2.0 신규] ── 훅(대열 다듬기)까지 끝난 행렬을 읽어 하나하나의 상자를 재고(이름표가 비켜 설 벽),
     길마다 선두에서 꼬리까지를 알약 꼴로 묶는다(경로선이 물러날 자리). 어림한 상자를 쓰지 않으므로 글자가 병사나 배 위에 얹히지 않는다 */
  const bP = new T.Vector3(), BOX = [[0, 0, 0], [0, .96, 0], [.26, .42, 0], [-.26, .42, 0], [0, .12, .50], [0, .12, -.50]], BOAT = [[0, .5, 0], [.20, .1, 0], [-.20, .1, 0], [0, .08, .54], [0, .08, -.54]], BEAST = [[0, 0, 0], [0, .92, 0], [.24, .45, 0], [-.24, .45, 0], [0, .3, .52], [0, .3, -.52]];
  function bodies() {
    crowd = []; const G = new Map(); let g = 0; const px = 2 * Math.tan(FOV * RAD / 2) / H;
    for (const [n, pl, i, K, live] of marks) { const M = pl.M, e = i * 16, z = Math.hypot(M[e + 4], M[e + 5], M[e + 6]); if (!(z > 0)) continue; bP.set(M[e + 12], M[e + 13], M[e + 14]); if (bP.dot(U.uEye.value) < R * R * .9995 || z / (bP.distanceTo(U.uEye.value) * px) < 3) continue;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, mx = 0, my = 0; for (const [a, b, c] of K.at === 'land' ? K.px > 31 && K.cols < 3 ? BEAST : BOX : BOAT) { bP.set(M[e + 12] + M[e] * a + M[e + 4] * b + M[e + 8] * c, M[e + 13] + M[e + 1] * a + M[e + 5] * b + M[e + 9] * c, M[e + 14] + M[e + 2] * a + M[e + 6] * b + M[e + 10] * c).project(camera); const x = (bP.x + 1) * W / 2, y = (1 - bP.y) * H / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < -60 || x0 > W + 60 || y1 < -60 || y0 > H + 60) continue; crowd.push([x0, y0, x1, y1]); mx = (x0 + x1) / 2; my = (y0 + y1) / 2; let q = G.get(n); if (!q) G.set(n, q = { P: [], live }); q.P.push([mx, my, (x1 - x0 + y1 - y0) / 4]); }
    for (const { P, live } of G.values()) { if (g >= 20) break; /* 가장 먼 두 점이 대열의 축이다 */ let a = P[0], b = P[0], far = 0; for (const p of P) { const d = Math.hypot(p[0] - P[0][0], p[1] - P[0][1]); if (d > far) { far = d; a = p; } } far = 0; for (const p of P) { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; b = p; } } const ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy || 1; let r = 0; for (const p of P) { const k = cl(((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l, 0, 1); r = Math.max(r, Math.hypot(p[0] - a[0] - ux * k, p[1] - a[1] - uy * k) + p[2]); }
      U.uGa.value[g].set(a[0] * dpr, (H - a[1]) * dpr, b[0] * dpr, (H - b[1]) * dpr); U.uGb.value[g].set((r + 8) * dpr, ss(.05, .5, live)); g++; }
    U.uGn.value = g;
  }
  function overlay(t, dt) {
    bodies(); for (const a of anchors.values()) if (a.kind === 'unit' && a.data.box && a.data.site) { look(a); if (a.visible) { const q = a.data.box, g = U.uGn.value; crowd.push([a.x + q[0], a.y + q[1], a.x + q[2], a.y + q[3]]); if (g < 20) { /* 유적 위로도 길을 긋지 않는다 */ const r = (q[2] - q[0]) / 2, x = a.x + (q[0] + q[2]) / 2, y = (q[1] + q[3]) / 2, h = Math.max(0, (q[3] - q[1]) / 2 - r * .6); U.uGa.value[g].set(x * dpr, (H - a.y - y + h) * dpr, x * dpr, (H - a.y - y - h) * dpr); U.uGb.value[g].set((r + 4) * dpr, 1); U.uGn.value = g + 1; } } }
    const L = [], done = pinItems.filter(p => t >= p.at), last = done.length - 1;
    done.forEach((p, i) => { look(p.a); const sh = p.a.visible && p.a.x > 8 && p.a.x < W - 8 && p.a.y > 8 && p.a.y < H - 8 && !zone.some(z => p.a.x > z[0] - 8 && p.a.x < z[2] + 8 && p.a.y > z[1] - 8 && p.a.y < z[3] + 8); p.b.style.opacity = sh ? 1 : 0; p.b.style.pointerEvents = sh ? '' : 'none'; /* 병사나 더 새 핀이 겹쳐 선 동안에는 번호를 접고 작은 점으로 물러난다 [v2.0] */ { const over = sh && (crowd.some(u => p.a.x > u[0] - 5 && p.a.x < u[2] + 5 && p.a.y > u[1] - 5 && p.a.y < u[3] + 5) || done.some((q, j) => j > i && Math.hypot((look(q.a), q.a.x) - p.a.x, q.a.y - p.a.y) < 19)); p.cv = cl((p.cv || 0) + (over ? dt : -dt), 0, .24); const u = p.un ? p.cv > .04 : p.cv > .2; if (u !== !!p.un) { p.un = u; p.b.classList.toggle('under', u); } } p.b.style.transform = `translate3d(${p.a.x.toFixed(2)}px,${p.a.y.toFixed(2)}px,0)`; const old = i < last; if (p.old !== old) { p.old = old; p.it.el.classList.toggle('old', old); /* 색만 바꾼다. 굵기나 크기를 바꾸면 폭이 달라져 글이 밀린다 */ } L.push({ it: p.it, x: p.a.x, y: p.a.y, show: sh && i > last - 4, pr: i === last ? 0 : 2 + (last - i) * .1 }); });
    pinItems.forEach(p => { if (t < p.at) { look(p.a); /* 아직 안 보이는 핀도 자리는 늘 새로 적는다(훅으로 읽는 쪽을 위해) */ p.b.style.opacity = 0; p.b.style.pointerEvents = 'none'; } });
    roadItems.forEach(r => { look(r.an); L.push({ it: r.it, x: r.an.x, y: r.an.y, show: r.an.visible && strength(r.a, t) > .2, pr: 1.5 }); });
    landItems.forEach((l, i) => { look(l.an); L.push({ it: l.it, x: l.an.x, y: l.an.y, show: l.an.visible && (l.it.reg == null || !ids[l.it.reg] || pal[ids[l.it.reg] * 4 + 3] > .05), pr: 5 + i * .01 }); }); L.sort((a, b) => a.pr - b.pr); labels.layout(L, zone, W, H, dt, crowd);
    const M = LIMIT.mask; let n = 0; for (const r of labels.rects) { if (n >= 40) break; MASK[n++].set((r[0] - M) * dpr, (H - r[3] - M) * dpr, (r[2] + M) * dpr, (H - r[1] + M) * dpr); } U.uMn.value = n; let z = 0; for (const q of zone) { if (z >= 8) break; U.uZone.value[z++].set(q[0] * dpr, (H - q[3]) * dpr, q[2] * dpr, (H - q[1]) * dpr); } U.uZn.value = z;
  }

  /* ── 그래픽 장치 ── 끊기면 되살리고, 멈춰 있어도 한 장은 다시 그린다. 4초 안에 돌아오지 않으면 그림판을 새로 만든다 */
  let wait = 0; function boot() {
    canvas = document.createElement('canvas'); canvas.setAttribute('role', 'img'); root.prepend(canvas); renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); renderer.setClearColor(0x03060c, 1); renderer.info.autoReset = true; lost = false;
    const mine = canvas; mine.addEventListener('webglcontextlost', e => { e.preventDefault(); if (mine !== canvas || dead) return; lost = true; clearTimeout(wait); wait = setTimeout(() => { if (!lost || dead) return; rebuilt++; try { renderer.dispose(); } catch (x) {} mine.remove(); boot(); fit(true); draw(); }, 4000); }); mine.addEventListener('webglcontextrestored', () => { if (mine !== canvas || dead) return; clearTimeout(wait); lost = false; recovered++; dirty = true; requestAnimationFrame(() => { if (!dead) { fit(true); draw(); } }); });
  }
  const STEP = [1.5, 1.25, 1, .75]; function fit(force) { const w = Math.max(2, root.clientWidth), h = Math.max(2, root.clientHeight), r = opt.dpr || Math.min(window.devicePixelRatio || 1, LIMIT.dpr, STEP[level]); if (!force && w === W && h === H && r === dpr) return false; const re = w !== W; W = w; H = h; dpr = r; renderer.setPixelRatio(r); renderer.setSize(W, H, false); U.uRes.value.set(renderer.domElement.width, renderer.domElement.height); U.uDpr.value = r; coastM.uniforms.uW.value = r; scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uPx) u.uPx.value = 9 * r; if (u && u.uBa) u.uW.value = r; if (u && u.uC && u !== coastM.uniforms) u.uW.value = 1.1 * r; }); if (re && S) texts(); dirty = true; return true; }
  function draw(dt, dry) { if (dead || lost || !S) return; dt = dt == null ? .016 : dt; const d = aim(pct); U.uT.value = calm.matches ? 0 : clock; U.uVeil.value = calm.matches ? 1 : ss(0, 420, performance.now() - sceneAt) * .92 + .08; if (opt.still) U.uVeil.value = 1; paint(pct); movers(pct, d); air.tick(calm.matches ? 0 : clock, camera.position.length() > R ? Math.max(.5, tmp.copy(U.uLook.value).multiplyScalar(R).distanceTo(camera.position)) : 1, LT.haze, [LT.air, LT.cloud]); const f = { t: pct / 100 * S.dur, dt, u: pct / 100, year: ep.scenes[cur].endYear != null ? ep.scenes[cur].endYear : ep.scenes[cur].year, calm: calm.matches, quality: level }; for (const a of anchors.values()) { if (a.kind === 'custom' || a.kind === 'unit') { look(a); if (a.update) a.update(f); } } for (const p of plugs.values()) if (p.update) try { p.update(f); } catch (x) { console.warn('[webgl-map] plug', x); } /* 훅이 대열을 다듬은 뒤에 이름표를 놓는다 [v2.0] */ overlay(pct, dt); if (dry) return; renderer.render(scene, camera); dirty = U.uVeil.value < .999; stat.tris = renderer.info.render.triangles; stat.calls = renderer.info.render.calls; stat.maxTris = Math.max(stat.maxTris || 0, stat.tris); }

  /* ── 손 ── 끌면 돌고, 두 손가락이나 휠로 다가간다. 장면이 바뀌거나 home() 이면 처음 구도로 */
  const fingers = new Map(); let pinch = 0; const grab = e => { if (e.target.closest && e.target.closest('button')) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; try { root.setPointerCapture(e.pointerId); } catch (x) {} }, drag = e => { const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (fingers.size === 1) { const k = U.uWide.value / H / Math.max(1, Math.min(1.9, W / H)); user.lo -= dx * k; user.la += dy * k; } else { const [a, b] = [...fingers.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) user.z = cl(user.z * pinch / q, .3, 3); pinch = q; } dirty = true; }, drop = e => { fingers.delete(e.pointerId); pinch = 0; }, wheel = e => { e.preventDefault(); user.z = cl(user.z * Math.exp(e.deltaY * .0012), .3, 3); dirty = true; };
  root.addEventListener('pointerdown', grab); root.addEventListener('pointermove', drag); root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop); root.addEventListener('wheel', wheel, { passive: false });

  let slow = 0, frames = 0; const bytes = () => Object.values(X).reduce((a, t) => { const i = t.image, b = t.type === T.FloatType ? 16 : 1; return a + i.width * i.height * b * (t.generateMipmaps ? 4 / 3 : 1); }, 0) + landG.index.array.byteLength + ll.byteLength + [coast, river, border, road].reduce((a, s) => a + s.A.byteLength, 0) + Object.values(pools).reduce((a, p) => a + p.M.byteLength * 1.5, 0) + dM.byteLength + air.bytes;
  const api = {
    version: VERSION, key: pack.key, pack, episode: ep, text, limits: LIMIT, root, canvas: () => canvas, on, off: (k, f) => { const i = (ears[k] || []).indexOf(f); if (i >= 0) ears[k].splice(i, 1); }, anchorRegistry, plug, show, scenes: pack.scenes.length,
    get scene() { return cur; }, get pct() { return pct; }, get lang() { return lang; },
    setLang(l) { if (!LANG.includes(l)) return; lang = l; if (S) texts(); dirty = true; }, home() { user.lo = user.la = 0; user.z = 1; dirty = true; }, get moved() { return !!(user.lo || user.la || user.z !== 1); },
    /* 글을 놓지 않을 화면 자리 [[왼, 위, 오른, 아래]…](px). 제목·막대·자막·서명 */ reserve(z) { zone = z || []; dirty = true; },
    /* 제목과 자막이 쓰는 높이(px). 카메라와 위아래 어둠막이 따른다. 장면 · 언어 · 화면 크기가 바뀔 때만 부른다(자막마다 부르면 구도가 흔들린다) */ safe(a, b) { a = Math.max(0, Math.round(a || 0)); b = Math.max(0, Math.round(b || 0)); if (a === safeT && b === safeB) return; safeT = a; safeB = b; veilT.style.height = a ? a + 26 + 'px' : 0; veilB.style.height = b ? b + 30 + 'px' : 0; dirty = true; }, get insets() { return [safeT, safeB]; },
    /* 시간대 프리셋. 이름을 주면 그 빛으로 머물고, null 이면 장면에 맞춰 스스로 고른다 */ light(k) { if (k === undefined) return lightNow; lightSet = k && LIGHTS[k] ? k : null; relight(); return lightNow; }, lights: Object.keys(LIGHTS), /* 검사용: 이동체가 차지한 상자 · 셰이더 값 */ bodies: () => crowd, _u: U,
    update(p, f) { f = f || {}; if (dead) return; fit(); p = cl(p, 0, 100); const dt = f.dt == null ? .016 : Math.min(.1, f.dt); if (p !== pct) { pct = p; dirty = true; } if (f.playing) { clock += dt; dirty = true; } if (dirty || f.force) draw(dt, f.dry); if (f.playing && !opt.dpr && dt > 0) { frames++; slow += ((dt > .042 ? 1 : 0) - slow) * .06; if (frames > 40 && slow > .7 && level < 3) { level++; frames = slow = 0; fit(); } } },
    stats() { const m = renderer.info; return Object.assign({ key: pack.key, scene: cur, pct, w: W, h: H, dpr, level, tris: stat.tris, maxTris: stat.maxTris, calls: stat.calls, active: stat.active, maxActive: stat.maxActive, badShip: stat.badShip, badMan: stat.badMan, geometries: m.memory.geometries, textures: m.memory.textures, programs: m.programs.length, mb: +(bytes() / 1048576).toFixed(1), recovered, rebuilt, lost, light: lightNow, living: air.tier.noise, anchors: anchors.size, units: Object.values(pools).reduce((a, p) => a + p.n, 0) }, { label: Object.assign({}, labels.log) }); },
    labels, _strength: (i, t) => plan(i).filter(a => strength(a, t) > .121).length, _camera: () => ({ p: camera.position.toArray(), d: U.uWide.value }),
    dispose() { if (dead) return; dead = true; clearTimeout(wait); for (const p of plugs.values()) if (p.dispose) p.dispose(); plugs.clear(); anchors.clear(); for (const k in ears) delete ears[k]; labels.clear(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); kit.dispose(); air.dispose(); Object.values(X).forEach(t => t.dispose()); renderer.dispose(); renderer.forceContextLoss(); root.remove(); }
  };
  boot(); fit(true); if (opt.scene !== null) show(opt.scene || 0); return api;
}
