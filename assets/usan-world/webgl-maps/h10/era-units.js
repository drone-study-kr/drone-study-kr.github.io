/* 우산노트 · 다음 지도 묶음 1의 이동체와 유적 v1.1 (2027-01-02)
   시대 키트(assets/era-kit)의 지도용 모형을 공용 코어의 이동체로 바꿔 끼운다. 공용 코어(webgl-map-core.js)는 고치지 않는다.
   · 이동체: 키트의 점 묶음을 코어가 쓰는 꼴(자리·방향·색·움직임)로 옮겨 units.js 의 KIND · EXTRA 에 더한다.
     배는 물 위에만, 사람은 땅 위에만 그리는 일과 그림자·물살은 코어가 그대로 맡는다
   · 병사 대열(M07): 간격은 공용 모듈 ../../troops.js 의 USAN_TROOPS.SPACE 를 쓴다. 코어가 놓은 병사를 그리기 바로 앞에 ranks 가 다듬는다
   · 유적: 코어의 훅 map.plug 로 세운다. 실제 자리에서 화면 12px 안, 크기 84px 이하, 1.6초 안에 다 짓는다(M03·M04)
   · 재질판 그림은 부르지 않는다(지도 크기에서는 보이지 않는다). 재질마다의 평균 빛깔만 점 색에 곱해 메모리를 아낀다
   고증: 해의 범위는 scripts/build_history10_maps.py 의 ERA 가 자료를 만들 때 막고, 여기 GUARD 가 그릴 때 한 번 더 막는다 */
const HERE = new URL('.', import.meta.url), VER = new URL(import.meta.url).search, { KIND, EXTRA } = await import(new URL('../units.js' + VER, HERE).href);
const KIT = new URL('../../../era-kit/', HERE).href, RAD = Math.PI / 180, R = 100, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* 해를 벗어나면 그리지 않는다: [첫 해, 마지막 해]. 기원전은 음수 */
export const GUARD = { parthenon: [-447, 1687], bicorne: [1792, 1807], minarets: [1574, 9999], theodosian: [413, 1453], hagia: [537, 1573], 'jupiter-temple': [-509, -84], brandenburg: [1791, 9999], 'giza-pyramids': [-2500, 9999], 'baghdad-zumurrud': [1202, 9999] };
export const inEra = (id, years) => !!GUARD[id] && GUARD[id][0] <= years[0] && years[1] <= GUARD[id][1];

/* ── 이동체의 규격 ── 이름 끝의 _w 는 가운데 줄(코끼리·대포)을 비우고 양옆에 서는 줄, _r 은 강을 다니는 배(코어의 땅 칸 위, 지도에 그린 강줄기 위에만 쓴다) */
const foot = (px, o) => Object.assign({ px, cols: 3, rows: 4, gap: .74, lat: .62, at: 'land', r: .30, step: .62 }, o), ship = (px, o) => Object.assign({ px, cols: 1, rows: 3, gap: 1.12, lat: 0, at: 'sea', r: .50, step: .5 }, o), wide = { cols: 2, rows: 5, lat: 1.75 };
const NEW = {
  elephant: foot(46, { cols: 1, rows: 3, gap: 1.25, lat: 0, r: .36, step: .9 }), inf_w: foot(26, wide), cannon12: foot(44, { cols: 1, rows: 2, gap: 1.35, lat: 0, r: .36, step: 1 }),
  musk_b: foot(29), musk_s: foot(29), musk_w_b: foot(29, wide), musk_w_s: foot(29, wide), janissary_s: foot(33), janissary_m: foot(30), janissary_sw: foot(33, wide), bombard: foot(60, { cols: 1, rows: 1, lat: 0, r: .36, step: 1 }),
  foot: foot(27), horse: foot(33, { cols: 2, rows: 5, r: .36, step: 1.3 }), longship: ship(58, { r: .40 }), longship_r: ship(46, { at: 'river', rows: 3 }), trireme: ship(60, { rows: 4, r: .36 }), trireme_b: ship(60, { rows: 4, r: .36 }), ship3: ship(62, { rows: 3, r: .40 }), ship1: ship(62, { rows: 1, r: .40 }), galley_1: ship(56, { rows: 3, r: .36 }), runner: foot(34, { cols: 1, rows: 1, lat: 0 })
};

/* ── 키트의 점 묶음 → 코어의 도형 ── */
/* 재질판 16장의 평균 빛깔(선형). pbr-a.webp 를 재어 적었다. 32를 더한 번호는 녹 없는 청동 */
const AVG = [[.366, .366, .366], [.34, .331, .318], [.328, .314, .281], [.337, .285, .286], [.387, .378, .35], [.369, .317, .239], [.417, .414, .429], [.387, .264, .156], [.438, .375, .337], [.338, .316, .293], [.48, .294, .17], [.38, .34, .268], [.251, .264, .275], [.11, .211, .245], [.679, .645, .562], [.458, .304, .16]], FELT = 4, WOOD = 7;
/* 떨어진 덩이마다 번호를 매긴다(노 한 자루, 포탄 한 알). 같은 자리의 점은 하나로 본다 */
function pieces(P, I) {
  const n = P.length / 3, up = new Int32Array(n), at = new Map(), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < n; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; if (at.has(k)) up[i] = at.get(k); else { at.set(k, i); up[i] = i; } }
  for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); up[find(I[i + 1])] = a; up[find(I[i + 2])] = a; } const M = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let c = M.get(r); if (!c) M.set(r, c = { n: 0, x: 0, y: 0, z: 0, x0: 1e9, x1: -1e9, root: null }); c.n++; c.x += P[i * 3]; c.y += P[i * 3 + 1]; c.z += P[i * 3 + 2]; c.x0 = Math.min(c.x0, P[i * 3]); c.x1 = Math.max(c.x1, P[i * 3]); }
  for (const c of M.values()) { c.x /= c.n; c.y /= c.n; c.z /= c.n; } return i => M.get(find(i));
}
/* o: size 실물 몇 m 를 1로 볼지 · opt 켠 부품(1=A, 2=B) · keep(덩이, 재질, 차례) · coat 파란 옷을 편 색으로 · leg [걸음 축 높이, 세기] · tint 나무를 편 색으로 물들이는 몫 · site 는 정면 +z 그대로 · y 내리기(m) */
function shapeOf(T, m, o) {
  const D = new DataView(m.v), n = m.v.byteLength / 16, S = m.d.size / 32000, P = new Float32Array(n * 3), F = EraKitSpec(m.d.id), on = new Uint8Array(n); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = D.getInt16(i * 16 + k * 2, true) * S;
  const piece = o.keep || o.oar ? pieces(P, m.i) : null, A = !!((o.opt || 0) & 1), B = !!((o.opt || 0) & 2);
  for (let i = 0; i < n; i++) { const t = D.getUint8(i * 16 + 7); on[i] = !(((t === 20 || t === 24) && !A) || (t === 21 && A) || ((t === 22 || t === 16) && !B) || (t === 23 && B)) && (!o.keep || o.keep(piece(i), D.getUint8(i * 16 + 6), t)) ? 1 : 0; }
  const J = []; for (let i = 0; i < m.i.length; i += 3) if (on[m.i[i]] && on[m.i[i + 1]] && on[m.i[i + 2]]) J.push(m.i[i], m.i[i + 1], m.i[i + 2]);
  /* 유적은 점을 나누지 않고 색인으로 그린다(메모리 1/4). 이동체는 코어의 무리가 색인을 쓰지 않는다 */ let idx = null; if (o.site) { const to = new Map(), K = []; idx = new Uint32Array(J.length); J.forEach((v, q) => { let w = to.get(v); if (w == null) { to.set(v, w = K.length); K.push(v); } idx[q] = w; }); J.length = 0; for (const v of K) J.push(v); }
  const N = J.length, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), col = new Uint16Array(N * 4), ext = o.site ? null : new Float32Array(N * 4), k = 1 / o.size;
  for (let j = 0; j < N; j++) {
    const i = J[j], b = i * 16, mt = D.getUint8(b + 6), t = D.getUint8(b + 7), a = AVG[mt & 15], x = P[i * 3] * k, y = (P[i * 3 + 1] - (o.y || 0)) * k, z = P[i * 3 + 2] * k, nx = D.getInt8(b + 8), ny = D.getInt8(b + 9), nz = D.getInt8(b + 10), ao = .42 + .58 * (D.getUint8(b + 15) / 255), c = [0, 1, 2].map(q => { const v = D.getUint8(b + 12 + q) / 255; return v * v * 2 * ((mt & 32) ? [.62, .50, .30][q] : a[q]) * ao * 1.25; });
    let team = (mt & 16) ? .9 : 0; if (o.tint && !team && (mt & 15) === WOOD) team = o.tint; if (o.coat && (mt & 15) === FELT && c[2] > c[0] * 1.9 && c[2] > c[1] * 1.5) { team = .92; c[0] = c[1] = c[2] = .50 * ao; }
    if (o.site) { /* 어두운 지도에서 튀지 않게 빛깔을 가라앉힌다 */ const g = c[0] * .3 + c[1] * .55 + c[2] * .15; for (let q = 0; q < 3; q++) c[q] = (c[q] * .58 + g * .42) * .74; pos.set([x, y, z], j * 3); nor.set([nx, ny, nz, 0], j * 4); } else { /* 앞 +x → 코어의 앞 +z */ pos.set([-z, y, x], j * 3); nor.set([-nz, ny, nx, 0], j * 4); }
    for (let q = 0; q < 3; q++) col[j * 4 + q] = Math.min(65535, c[q] * 65535); col[j * 4 + 3] = 65535; if (o.site) continue;
    let sw = 0, py = 0, pz = 0; const L = F.leg && t >= 10 && t <= 13 && F.leg[t - 10]; if (L) { sw = (L[2] === .5 || L[2] === .75 ? -1 : 1) * (D.getUint8(b + 11) / 255) * (o.stride || .7); py = (L[1] - (o.y || 0)) * k; pz = L[0] * k; } else if (t === 16 && o.oar) { const c0 = piece(i); sw = P[i * 3 + 2] < 0 ? 2 : -2; pz = c0.x * k; }
    ext.set([team, sw, py, pz], j * 4);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('aCol', new T.BufferAttribute(col, 4, true)); if (ext) g.setAttribute('aExt', new T.BufferAttribute(ext, 4)); if (idx) g.setIndex(new T.BufferAttribute(idx, 1)); g.userData.tris = (idx ? idx.length : N) / 3; return g;
}
const EraKitSpec = id => (window.EraKit && window.EraKit.spec[id]) || {};
/* 키트 도형에 코드로 빚은 부분(총, 몰이 막대)을 더한다 */
function join(T, a, b) { const g = new T.BufferGeometry(), n = a.attributes.position.count, m = b.attributes.position.count, put = (name, size) => { const A = new Float32Array((n + m) * size), x = a.attributes[name], y = b.attributes[name]; for (let i = 0; i < n + m; i++) for (let q = 0; q < size; q++) { const s = i < n ? x : y, j = i < n ? i : i - n; A[i * size + q] = s.getComponent(j, q); } g.setAttribute(name, new T.BufferAttribute(A, size)); }; put('position', 3); put('normal', 3); put('aCol', 3); put('aExt', 4); g.userData.tris = (n + m) / 3; a.dispose(); b.dispose(); return g; }

const C2 = { hull: [.055, .045, .035], ochre: [.46, .32, .12], sail: [.66, .61, .50], wood: [.26, .17, .09], steel: [.40, .42, .44] };
const share = new WeakMap();
function recipes(M) {
  const musk = bic => (T, h) => { /* 포병 모형에서 화승대를 빼고 머스킷을 어깨에 멘 보병. 이각모(A)는 1807년까지, 1808년부터는 샤코 */
    const g = shapeOf(T, M.gunner_match, { size: 1.96, opt: bic ? 1 : 0, coat: true, keep: (c, mt, t) => !(c.x > .36 && c.z > .15 && ((mt & 15) === WOOD || c.y > 1.55)) }), s = h.shape(); s.box(.026, .62, .036, [-.115, .78, -.02], C2.wood, { r: [-.16, 0, 0] }).cyl(.008, .008, .34, [-.115, 1.20, -.088], C2.steel, { n: 5, r: [-.16, 0, 0] }); return join(T, g, s.done()); };
  const jan = gun => T => shapeOf(T, M.janissary, { size: gun ? 2.25 : 2.45, opt: gun ? 1 : 0 });
  const twin = (k, make) => (T, h) => { /* 줄만 다른 이동체는 점 자료를 함께 쓴다 */ let M1 = share.get(T); if (!M1) share.set(T, M1 = {}); const a = M1[k] && M1[k].live ? M1[k].g : null, g = a || make(T, h); if (!a) { M1[k] = { g, live: true }; g.addEventListener('dispose', () => { M1[k].live = false; }); return g; } const b = new T.BufferGeometry(); for (const n in g.attributes) b.setAttribute(n, n === 'position' ? g.attributes[n].clone() : g.attributes[n]); b.userData.tris = g.userData.tris; return b; };
  const long = opt => T => shapeOf(T, M.longship, { size: 25.6, opt, oar: true });
  const tri = opt => T => shapeOf(T, M.trireme, { size: 36.5, opt, oar: true, tint: .55 });
  const recipes = {
    elephant: T => shapeOf(T, M.elephant, { size: 3.3, opt: 0, stride: .55 }), inf_w: (T, h) => soldier(h), foot: (T, h) => soldier(h), horse: (T, h) => h.make('cav'), cannon12: T => shapeOf(T, M.cannon12, { size: 3.6, keep: c => !(Math.abs(c.z) > 1.02 && c.y < .45 && c.n < 260) }),
    musk_b: twin('mb', musk(true)), musk_s: twin('ms', musk(false)), musk_w_b: twin('mb', musk(true)), musk_w_s: twin('ms', musk(false)), janissary_s: twin('js', jan(false)), janissary_m: jan(true), janissary_sw: twin('js', jan(false)),
    /* 옮기는 중인 거포: 포신과 통나무 썰매만. 흙바구니, 버팀목, 포탄, 뒤를 막는 들보는 뺀다 */
    bombard: T => shapeOf(T, M.bombard, { size: 6.2, keep: c => Math.abs(c.z) < .95 && c.x0 > -3.3 && c.x1 < 3.4 && c.x > -2.9 }),
    longship: long(1), longship_r: long(2), trireme: tri(3), trireme_b: tri(2),
    ship3(T, h) { /* 1800년 무렵의 전열함: 세 돛대의 가로돛, 포문 줄무늬 */
      const s = h.shape(); s.hull([[-.47, .055, .09, .25], [-.38, .080, .02, .225], [-.10, .088, 0, .175], [.20, .084, 0, .175], [.38, .056, .02, .20], [.47, .010, .09, .225]], C2.hull); for (const y of [.085, .125]) s.box(.176, .016, .64, [0, y, -.06], C2.ochre); s.box(.13, .012, .74, [0, .178, -.02], C2.wood); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) s.box(.006, .014, .018, [k * .090, .105, -.34 + i * .07], [.02, .02, .02]);
      [[-.28, .56, .24], [-.01, .72, .32], [.25, .64, .28]].forEach(([z, H, w]) => { s.cyl(.006, .012, H, [0, .17 + H / 2, z], C2.wood, { n: 5 }); [[.26, 1, .36], [.56, .80, .28], [.80, .58, .20]].forEach(([f, q, b]) => { s.sail(w * q, H * b * .84, [0, .17 + H * f, z + .022], C2.sail, { t: .10 }).box(w * q * 1.06, .008, .008, [0, .17 + H * (f + b * .42), z + .01], C2.wood); }); });
      s.cyl(.005, .009, .26, [0, .27, .56], C2.wood, { n: 4, r: [1.2, 0, 0] }).box(.004, .07, .10, [0, .33, -.50], C2.sail, { t: 1 }); return s.done(); },
    galley_1: (T, h) => h.make('galley'), ship1: (T, h) => recipes.ship3(T, h),
    runner(T, h) { const s = h.shape(); h.man(s, .42, { t: .8, leg: h.C.skin }); s.box(.045, .22, .05, [-.14, .62, .05], h.C.skin, { r: [-.9, 0, 0] }).box(.045, .22, .05, [.14, .62, -.05], h.C.skin, { r: [.9, 0, 0] }).ball(.072, [0, .865, -.018], h.C.dark); return s.done(); }
  }; return recipes;
  function soldier(h) { const s = h.shape(), C = h.C; h.man(s, .42); s.cyl(.075, .085, .06, [0, .88, 0], C.iron).cyl(.03, .07, .05, [0, .93, 0], C.iron).cyl(.011, .011, 1.02, [.15, .62, .05], C.pale, { n: 4 }).cyl(0, .03, .09, [.15, 1.17, .05], C.iron, { n: 4 }).cyl(.14, .14, .03, [-.13, .56, .09], C.pale, { n: 8, r: [h.PI / 2, 0, 0], t: .9 }); return s.done(); }
}

/* ── 부르기 ── 지도를 만들기 전에 한 번. 키트의 코드와 모형은 쓰는 편에서만 받는다 */
let got = null; const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('era-units: ' + u)); document.head.append(s); });
const MEN = /^(foot|horse|inf_w|musk|janissary|runner|walk)/, NEED = /elephant|cannon12|musk|janissary|bombard|longship|trireme/, SITE = { hagia: { kit: 'hagia', opt: 0, w: 76 }, theodosian: { kit: 'theodosian', opt: 0, w: 80 }, parthenon: { kit: 'parthenon', opt: 0, w: 70 }, 'jupiter-temple': { w: 58, yaw: .4 }, 'giza-pyramids': { w: 66 }, brandenburg: { w: 58, yaw: .5 }, 'baghdad-zumurrud': { w: 42 } };
export function prepareEra() {
  return got || (got = (async () => { if (!window.EraKit) await script(KIT + 'era-kit.js?v=1.0.0'); if (!window.USAN_TROOPS) await script(new URL('../../troops.js?v=1.0', HERE).href); const S = window.USAN_TROOPS.SPACE; for (const k in NEW) { const q = NEW[k]; if (!MEN.test(k)) continue; const s = k === 'horse' ? S.horse : S.foot; q.gap = s.back + .06; if (q.lat && q.cols > 2 || k === 'horse') q.lat = s.side + .03; } const M = await window.EraKit.map(), L = recipes(M); for (const k in NEW) { KIND[k] = NEW[k]; EXTRA[k] = L[k]; } return M; })().catch(e => { got = null; throw e; }));
}
export const needsKit = pack => pack.scenes.some(s => s.sites.length || s.routes.some(r => r.u.some(k => NEED.test(k))));

/* ── 병사 대열(M07) 그리고 마지막 거름(M01·M02) ──
   ① 같은 핀에서 맞붙는 두 군대(자료의 foe)는 핀을 전선으로 삼아 저마다 온 쪽으로 물러서 마주 선다 ② 해안선으로 거른다 ③ 그래도 몸이 겹치는 병사는
   USAN_TROOPS.crowd 가 겹치는 만큼 작아지게 한다(뒤에 온 부대가 먼저 선다) ④ 선 자리를 USAN_TROOPS.log 로 적어 검사기가 읽게 한다. 자리는 시각만으로 셈한다
   거름: 코어는 땅 칸(한 칸 0.6~2km)으로 살핀다. 여기서는 그리기 바로 앞에 이동체의 자리를 해안선의 꼭짓점에 직접 대어
   땅에 걸린 배와 물에 걸린 병사를 그림자·물살과 함께 지운다. 배는 모두 한 줄로 항로 위에만 서므로 여기서 지워지는 일은 드물다 */
const RING = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7], [.35, 0], [0, .35], [-.35, 0], [0, -.35]]; /* 둘레 여덟 곳과 안쪽 네 곳 */ const RING8 = RING.slice(0, 8);
const A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', BAND = 20;
function coastTest(str, sc, box) {
  const rows = new Map(), D = new Int8Array(128).fill(-1); for (let i = 0; i < 64; i++) D[A64.charCodeAt(i)] = i; let ring = [], v = 0, sh = 0, i = 0, x = 0, y = 0;
  const end = () => { const n = ring.length / 2; if (n > 2) for (let k = 0; k < n; k++) { const a = k * 2, b = ((k + 1) % n) * 2, y0 = Math.min(ring[a + 1], ring[b + 1]), y1 = Math.max(ring[a + 1], ring[b + 1]); if (y1 < box[1] || y0 > box[3] || y0 === y1) continue; for (let q = Math.floor(Math.max(y0, box[1]) * BAND); q <= Math.floor(Math.min(y1, box[3]) * BAND); q++) { let L = rows.get(q); if (!L) rows.set(q, L = []); L.push(ring[a], ring[a + 1], ring[b], ring[b + 1]); } } ring = []; v = sh = i = 0; };
  for (let n = 0; n <= str.length; n++) { const ch = n < str.length ? str.charCodeAt(n) : 124; if (ch === 59 || ch === 124) { end(); continue; } const d = D[ch]; v |= (d & 31) << sh; sh += 5; if (d & 32) continue; const z = (v >>> 1) ^ -(v & 1); v = sh = 0; if (i === 0) x = z; else if (i === 1) { y = z; ring.push(x * sc, y * sc); } else if (!(i & 1)) x += z; else { y += z; ring.push(x * sc, y * sc); } i++; }
  return (lo, la) => { const L = rows.get(Math.floor(la * BAND)); let c = false; if (L) for (let k = 0; k < L.length; k += 4) { const y0 = L[k + 1], y1 = L[k + 3]; if ((y0 > la) !== (y1 > la) && lo < L[k] + (la - y0) * (L[k + 2] - L[k]) / (y1 - y0)) c = !c; } return c; };
}
export function ranks(map) {
  return { id: 'h10-ranks', attach({ THREE: T, scene, camera }) {
    const E = map.episode.geo, test = coastTest(E.land, E.scale, [-180, -60, 180, 80]), log = { ship: 0, man: 0, veil: 0 }, eps = .004, /* 해안선을 성기게 한 폭(0.0012°)보다 넓게 본다 */ TR = window.USAN_TROOPS, V = new T.Vector3();
    const wet = (lo, la, want) => { const w = eps / Math.max(.3, Math.cos(la * RAD)); return !(test(lo, la) === want && RING.every(q => test(lo + q[0] * w, la + q[1] * eps) === want)); };
    /* 맞붙는 길: 끝점, 온 쪽(가로 도, 세로 도의 단위 방향), 길의 길이, 편 색 */
    const clash = map.pack.scenes.map(s => s.routes.filter(r => r.foe).map(r => { const L = r.ll, e = L[L.length - 1], c = Math.cos(e[1] * RAD); let i = L.length - 1, d = 0, len = 0; while (i > 0 && d < .5) { i--; d = Math.hypot((L[i][0] - e[0]) * c, L[i][1] - e[1]); } for (let k = 1; k < L.length; k++) len += Math.hypot((L[k][0] - L[k - 1][0]) * c, L[k][1] - L[k - 1][1]); return { e, c, v: [(L[i][0] - e[0]) * c / (d || 1), (L[i][1] - e[1]) / (d || 1)], len, k: r.k }; }));
    const prog = (k, t) => { if (t <= k[0][0]) return 0; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return 1; };
    /* 코어가 놓은 병사가 어느 길의 몇째 줄 몇째 칸인지: 코어의 걸음 값(걸은 거리 + 줄 × 1.9 + 칸 × 2.7 + 길 번호)을 거꾸로 푼다. 병사마다 늘 같은 번호를 준다 */
    const legs = map.pack.scenes.map(s => s.routes.map(r => { let len = 0; const ac = [0]; for (let j = 1; j < r.ll.length; j++) { const a = r.ll[j - 1], b = r.ll[j]; len += Math.hypot((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * RAD), b[1] - a[1]); ac.push(len); } return { r, ac, len: len || 1e-6, sh: r.foe ? clash[map.pack.scenes.indexOf(s)].find(j => j.e === r.ll[r.ll.length - 1]) : null }; }));
    /* 길이 급히 꺾이는 자리(머리핀)에서는 옆줄이 홱 돌게 되므로 도는 동안만 옅어진다 */
    const bend = (g, q, t, sd) => { const gap = Math.min(q.K.gap * sd / g.len, .9 / q.K.rows), s0 = (prog(g.r.k, t) - (q.id[1] + .25) * gap) * g.len, P = s => { s = cl(s, 0, g.len); let a = 0, b = g.ac.length - 1; while (b - a > 1) { const m = a + b >> 1; if (g.ac[m] <= s) a = m; else b = m; } const f = (s - g.ac[a]) / ((g.ac[b] - g.ac[a]) || 1), A = g.r.ll[a], B = g.r.ll[b], c = Math.cos(A[1] * RAD); return [(A[0] + (B[0] - A[0]) * f) * c, A[1] + (B[1] - A[1]) * f]; }, w = sd * 1.3, p = P(s0 - w), m = P(s0), n = P(s0 + w), u = [m[0] - p[0], m[1] - p[1]], v = [n[0] - m[0], n[1] - m[1]], l = Math.hypot(...u) * Math.hypot(...v); return l < 1e-10 ? 1 : ss(.15, .60, (u[0] * v[0] + u[1] * v[1]) / l); };
    const who = (q, t, wpp, small) => { const sd = q.K.px * small * wpp / (R * RAD); let best = 1e-2, id = null; legs[map.scene].forEach(({ r, len }, n) => { if (!r.u.includes(q.kind) || t < r.k[0][0]) return; const w = prog(r.k, t) * len / (sd * q.K.step) * Math.PI * 2 + n; for (let a = 0; a < q.K.rows; a++) for (let b = 0; b < q.K.cols; b++) { const e = Math.abs(q.ph - w - a * 1.9 - b * 2.7); if (e < best) { best = e; id = [n, a, b]; } } }); return id; };
    return { log, update(f) {
      let dec = null; const L = []; scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes.instanceMatrix || !o.visible) return; const kind = g.attributes.aCol && g.attributes.position.name; if (!kind) { if (g.attributes.iAn) dec = g; return; } const K = KIND[kind]; if (!K || K.at === 'air') return;
        const M = g.attributes.instanceMatrix.array, C = g.attributes.iCol.array, A = g.attributes.iAn.array; let top = 0; const from = L.length; for (let i = 0; i < g.instanceCount; i++) { const e = i * 16, z = Math.hypot(M[e + 4], M[e + 5], M[e + 6]); top = Math.max(top, z); L.push({ M, e, i, kind, K, z, x: M[e + 12], y: M[e + 13], w: M[e + 14], ph: A[i * 4], c: [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]], sc: 1, dec: [] }); } for (let i = from; i < L.length; i++) L[i].top = top; });
      if (!L.length) return; const H = map.root.clientHeight, W = map.root.clientWidth, per = 2 * Math.tan(camera.fov * RAD / 2) / H, wpp = (camera.far - R * 9 - 900) * per, small = W < 640 ? .86 : 1, now = f.u * 100; for (const q of L) if (MEN.test(q.kind)) { q.id = who(q, now, wpp, small); q.top = q.K.px * small * wpp; }
      if (dec) { const D = dec.attributes.instanceMatrix.array, A = dec.attributes.iAn.array; for (let i = 0; i < dec.instanceCount; i++) if (A[i * 4] < .5) { const e = i * 16, q = L.find(q => !q.dec.length && Math.hypot(q.x - D[e + 12], q.y - D[e + 13], q.w - D[e + 14]) < q.top * .12); if (q) { q.dec.push(e); if (i + 1 < dec.instanceCount && A[i * 4 + 4] > .5) q.dec.push(e + 16); } } }
      const D = dec && dec.attributes.instanceMatrix.array;
      for (const q of L) {
        const sea = q.K.at === 'sea', r = Math.hypot(q.x, q.y, q.w); let lo = Math.atan2(q.x, q.w) / RAD, la = Math.asin(q.y / r) / RAD; if (q.K.at === 'river') continue;
        const leg = q.id && legs[map.scene][q.id[0]], j = leg && leg.sh; if (j) { const left = (1 - prog(j.k, now)) * j.len, S = window.USAN_TROOPS.SPACE[q.kind === 'horse' ? 'horse' : 'foot'], sd = q.top / (R * RAD), back = (S.reach + S.deep * .5) * sd, k = back * (1 - ss(0, back * 4, left)); if (k > 0) {
          lo += j.v[0] * k / j.c; la += j.v[1] * k; const e = map.anchorRegistry.matrixAt([lo, la], 0, 1).elements, sh = [e[12] - q.x, e[13] - q.y, e[14] - q.w]; q.x = e[12]; q.y = e[13]; q.w = e[14]; for (let n = 0; n < 3; n++) { q.M[q.e + 12 + n] += sh[n]; for (const d of q.dec) D[d + 12 + n] += sh[n]; } } }
        /* 잔주름진 땅을 빠르게 지날 때 위아래로 떨지 않게, 발밑 높이를 몸집만큼 둘러본 평균으로 고른다(M07) */
        if (q.id) { const sd = q.top / (R * RAD) * .9, cs = Math.max(.3, Math.cos(la * RAD)); let h = 0; for (const [a, b] of RING8) { const e = map.anchorRegistry.matrixAt([lo + a * sd / cs, la + b * sd], 0, 1).elements; h += Math.hypot(e[12], e[13], e[14]) / 8; } const g0 = Math.hypot(q.x, q.y, q.w), k = (h + q.top * .03) / g0 - 1, mv = [q.x * k, q.y * k, q.w * k]; q.x += mv[0]; q.y += mv[1]; q.w += mv[2]; for (let n = 0; n < 3; n++) { q.M[q.e + 12 + n] += mv[n]; for (const d of q.dec) D[d + 12 + n] += mv[n]; } }
        if (wet(lo, la, !sea)) { q.sc = 0; log[sea ? 'ship' : 'man']++; }
      }
      const men = L.filter(q => q.sc && q.id), C = TR.crowd(); for (let n = men.length - 1; n >= 0; n--) { const q = men[n]; V.set(q.x, q.y, q.w); const d = V.distanceTo(camera.position); V.project(camera); const px = q.top / (d * per), turn = bend(legs[map.scene][q.id[0]], q, now, q.top / (R * RAD)), x = (V.x + 1) * W / 2, y = (1 - V.y) * H / 2, v = turn * C(x, y, px, ss(.05, .35, q.z / q.top) * turn); if (v < 1) { q.sc = v < .12 ? 0 : v; log.veil++; } q.at = [x, y, px]; if (q.sc && window.__TROOPS) if (q.id) TR.log([q.kind + ':' + q.id[0], q.id[1] * 10 + q.id[2], x, y, q.z * q.sc / (d * per), q.sc, 0, q.kind === 'horse' ? 1 : 0, 0, q.c.map(v => v.toFixed(3)).join()]); }
      for (const q of L) { if (q.sc === 1) continue; const put = (A, e) => { for (let n = 0; n < 12; n++) A[e + n] *= q.sc; if (!q.sc) A[e + 12] = A[e + 13] = A[e + 14] = 0; }; put(q.M, q.e); for (const d of q.dec) put(D, d); }
    }, dispose() {} };
  } };
}

/* ── 유적 ── 코어의 훅에 꽂는다: map.plug(landmarks(map, models)) */
export async function loadSites(pack, M) {
  const ids = [...new Set(pack.scenes.flatMap(s => s.sites.filter(q => inEra(q.id, q.years)).map(q => q.id)))], out = {};
  for (const id of ids) { const q = SITE[id]; if (q.kit) out[id] = M[q.kit]; else { if (!window.EraReuse) await script(KIT + 'era-reuse.js?v=1.0.0'); out[id] = await window.EraReuse.get(id); } }
  return out;
}
const VS = `precision highp float;in vec3 position;in vec3 normal,aCol;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec3 vN,vC,vP;out float vY;void main(){vY=position.y;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vC=aCol;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `precision highp float;in vec3 vN,vC,vP;in float vY;uniform vec3 uSunW,uEye;uniform float uTop;out vec4 o;void main(){if(vY>uTop)discard;vec3 n=normalize(vN),v=normalize(uEye-vP),u=normalize(vP);if(!gl_FrontFacing)n=-n;float d=max(dot(n,uSunW),0.),h=dot(n,u)*.5+.5;vec3 c=vC*(vec3(1.25,1.14,.96)*d+mix(vec3(.10,.09,.08),vec3(.30,.35,.44),h))+vec3(1.,.62,.24)*exp(-max(uTop-vY,0.)*60.)*step(uTop,9.)*.5;o=vec4(mix(c*12.92,1.055*pow(max(c,1e-4),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`;
export function landmarks(map, models) {
  return { id: 'h10-sites', attach({ THREE: T, scene, camera }) {
    const mesh = {}, lU = new T.Vector3(), lF = new T.Vector3(), lR = new T.Vector3(), lC = new T.Vector3(), M = new T.Matrix4(); let live = []; const log = { shown: 0, blocked: [], maxPx: 0, off: 0 };
    const geo = id => { if (mesh[id]) return mesh[id]; const q = SITE[id], m = models[id], wide = Math.max(m.d.x[1] - m.d.x[0], (m.d.z[1] - m.d.z[0]) * .8, m.d.H), g = shapeOf(T, m, { site: true, size: wide, opt: q.opt || 0, y: Math.max(0, m.d.y0) }); let top = 0; const P = g.attributes.position.array; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]); const U = { uSunW: { value: new T.Vector3() }, uEye: { value: camera.position }, uTop: { value: 0 } }, o = new T.Mesh(g, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: U, side: T.DoubleSide })); o.name = 'site:' + id; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 8; o.visible = false; scene.add(o); return mesh[id] = { o, U, top }; };
    const enter = i => { for (const k in mesh) mesh[k].o.visible = false; live = []; map.pack.scenes[i].sites.forEach((q, n) => { if (!inEra(q.id, q.years)) { log.blocked.push(q.id + '@' + q.years.join('~')); console.warn('[h10] 시대가 맞지 않아 세우지 않습니다: ' + q.id); return; } geo(q.id); live.push({ q, a: map.anchorRegistry.register({ id: 'site:' + n, ll: q.ll, kind: 'unit', data: { site: q.id, box: null } }) }); }); };
    const off = map.on('onSceneChange', e => enter(e.scene)); if (map.scene >= 0) enter(map.scene);
    return { log, update(f) {
      const H = map.root.clientHeight, W = map.root.clientWidth, per = 2 * Math.tan(camera.fov * RAD / 2) / H;
      for (const { q, a } of live) {
        const s = SITE[q.id], g = geo(q.id), p = f.calm ? (f.u * 100 >= q.t ? 1 : 0) : cl((f.t - q.t / 100 * map.pack.scenes[map.scene].dur) / 1.6, 0, 1); g.o.visible = p > 0 && a.visible; if (!g.o.visible) { a.data.box = null; continue; }
        const wpp = a.distance * per, px = s.w * (W < 640 ? .82 : 1), up = 11; /* 핀의 점에 밑동이 가리지 않게 북쪽으로 11px. M03 의 12px 안 */ M.copy(map.anchorRegistry.matrixAt([q.ll[0], q.ll[1] + up * wpp / (R * RAD)], 180 - (s.yaw || .35) / RAD, px * wpp)); g.U.uSunW.value.set(0, 0, 0); { const e = map.anchorRegistry.matrixAt(q.ll, 0, 1).elements; for (let i = 0; i < 3; i++) g.U.uSunW.value.setComponent(i, -.52 * e[i] + .72 * e[4 + i] + .46 * e[8 + i]); g.U.uSunW.value.normalize(); }
        const k = ss(60, 200, a.distance); if (k) { const e = M.elements, z = Math.hypot(e[4], e[5], e[6]); lU.set(e[4], e[5], e[6]).divideScalar(z); lF.set(e[8], e[9], e[10]).divideScalar(z); lC.setFromMatrixColumn(camera.matrixWorld, 1); lU.addScaledVector(lC, 1.5 * k).normalize(); lF.addScaledVector(lU, -lF.dot(lU)).normalize(); lR.crossVectors(lU, lF); for (let i = 0; i < 3; i++) { e[i] = lR.getComponent(i) * z; e[4 + i] = lU.getComponent(i) * z; e[8 + i] = lF.getComponent(i) * z; } }
        g.o.matrix.copy(M); g.o.matrixWorldNeedsUpdate = true; g.U.uTop.value = p < 1 ? g.top * p : 99; a.data.box = [-px * .5, -px * .62 - up, px * .5, 4]; log.shown++; log.maxPx = Math.max(log.maxPx, px); log.off = Math.max(log.off, up);
      }
    }, dispose() { off(); for (const k in mesh) { scene.remove(mesh[k].o); mesh[k].o.geometry.dispose(); mesh[k].o.material.dispose(); } live.forEach(l => l.a.remove()); } };
  } };
}
