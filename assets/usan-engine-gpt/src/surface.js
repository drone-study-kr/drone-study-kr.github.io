/* A·D. 재질: 물리 기반(거칠기 · 금속) 재질 하나에 낡음 · 먼지 · 젖음 · 눈을 함께 얹는다. 땅 · 건물 · 병기 · 배가 같은 식을 쓴다
   이어받은 것: 여덟 겹 무늬(war-engine/tex), 세 방향 투영, 젖은 모래톱의 물막 · 이랑 · 거울상(노르망디 v2 ground.js), 벗겨짐 · 역광 테두리(mats.js)
   새로 만든 것: 비에 젖는 정도와 고인 물(U.rain), 위를 보는 면의 먼지와 눈, 시간에 따라 쌓이는 건축(rise), 아무 해안에나 맞는 물가 */
import { Mesh, BufferGeometry, BufferAttribute, MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, DoubleSide, FrontSide, DataTexture, RGBAFormat, HalfFloatType, LinearFilter, ClampToEdgeWrapping, DataUtils } from './three.js';
import { Fn, attribute, texture, uv, vec2, vec3, vec4, float, int, mix, clamp, smoothstep, pow, abs, max, min, step, sin, cos, exp, length, normalize, dot, mod, floor, fract, positionWorld, positionLocal, positionGeometry, normalWorldGeometry, normalWorld, cameraPosition, varying, output, transformNormalToView, normalMap, instanceIndex, hash, select } from './tsl.js';

/* 땅 높이 그림: 물의 깊이, 연기가 땅에 닿는 자리, 접지 검사가 함께 쓴다 */
export function bakeBed(f, cx, cz, half, N = 256) { const a = new Uint16Array(N * N * 4); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = f(cx + ((i + .5) / N - .5) * 2 * half, cz + ((j + .5) / N - .5) * 2 * half); a[k++] = DataUtils.toHalfFloat(Math.max(-6e4, Math.min(6e4, h))); a[k++] = 0; a[k++] = 0; a[k++] = 15360; } const t = new DataTexture(a, N, N, RGBAFormat, HalfFloatType); t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.needsUpdate = true; return t; }
export const floorAt = (U, T, p) => T.bed ? texture(T.bed, p.sub(U.bed.xy).div(U.bed.z.mul(2)).add(.5)).level(0).r : float(-1e4);

/* 세 방향 투영 */
const tri = (t, L, p, w, k) => { const s = q => texture(t, q.mul(k)).depth(int(L)).rgb; return s(p.zy).mul(w.x).add(s(p.xz).mul(w.y)).add(s(p.xy).mul(w.z)); };
const lin = c => pow(c.mul(2), vec3(1.7));
/* 되풀이 무늬 없애기: 같은 무늬를 돌리고 크기를 바꿔 한 번 더 읽고, 큰 잡음으로 자리마다 다르게 섞는다 */
const turn = q => vec2(q.x.mul(.819).sub(q.y.mul(.574)), q.x.mul(.574).add(q.y.mul(.819))), turn2 = q => vec2(q.x.mul(.342).add(q.y.mul(.940)), q.y.mul(.342).sub(q.x.mul(.940)));
const blotch = (T, q) => texture(T.ripple, q).b.mul(.55).add(texture(T.ripple, turn(q).mul(2.37).add(.31)).b.mul(.45));
const untile = (t, L, q, k) => mix(texture(t, q).depth(int(L)).rgb, texture(t, turn(q).mul(.67).add(.37)).depth(int(L)).rgb, k);
/* 비와 눈과 먼지: 모든 재질의 마지막에 얹는다. up 은 위를 보는 정도 */
function weather(U, T, o, col, rough, metal, up, p, far, mid) {
  const R = U.rain.mul(o.rain == null ? 1 : o.rain), D = U.dust.w.mul(o.dust == null ? 1 : o.dust), S = U.snow.mul(o.snow == null ? 1 : o.snow);
  const d = clamp(smoothstep(.45, .95, up.add(far.sub(.5).mul(.5))).mul(D).mul(mid.mul(.6).add(.55)), 0, .92); col = mix(col, U.dust.rgb.mul(mid.mul(.5).add(.7)), d); rough = mix(rough, .96, d); metal = metal.mul(d.oneMinus());
  const pud = smoothstep(.50, .60, far.add(mid.sub(.5).mul(.16))).mul(smoothstep(.93, .99, up)).mul(smoothstep(.35, .9, R)).mul(o.puddle || 0), w = clamp(R.mul(up.mul(.35).add(.65)), 0, 1); col = col.mul(mix(1, .50, w)); rough = mix(rough, rough.mul(.46), w); rough = mix(rough, .07, pud); col = mix(col, col.mul(.55), pud);
  const sn = S.mul(smoothstep(.42, .74, up.add(far.sub(.5).mul(.9)).add(mid.sub(.5).mul(.3)))); col = mix(col, vec3(.74, .78, .84).mul(mid.mul(.2).add(.82)), sn); rough = mix(rough, .84, sn); metal = metal.mul(sn.oneMinus());
  return { col, rough, metal, flat: max(pud, sn.mul(.6)) };
}
const rimLight = (U, o, n, col, ao) => { const V = cameraPosition.sub(positionWorld).normalize(), f = pow(float(1).sub(clamp(dot(n, V), 0, 1)), 3.2), bk = smoothstep(.35, -.75, dot(V, U.key)).mul(.8).add(.2); return U.keyC.mul(f).mul(bk).mul(smoothstep(-.45, .5, dot(n, U.key))).mul(ao).mul(U.rim).mul(o.rim == null ? 1 : o.rim).mul(vec3(.55).add(col.mul(2))); };
/* 불투명한 면은 알파를 U.oa 로 적는다: 연기가 쌓인 만큼만 알파가 남아 접지 음영이 연기 위로 비치지 않는다 */
const finish = (U, o) => { const c = output.rgb, pk = max(max(c.r, c.g), c.b), cap = o.cap || 6; return vec4(c.div(max(pk.div(cap), 1)), U.oa); };

/* 건물 · 돌 · 나무: 모형의 무늬 좌표 없이 세 방향으로 입힌다.
   o: {layer 0~7, tile m, tint [r,g,b], nlayer · ntile 요철만 다른 겹, rough, metal, bump, grime 때, streak 흘러내린 자국, edge 꼭짓점 색 이름('color'|'aTint'), vary 낱개마다 다른 색, local 모형 좌표로 입힘, rise 쌓이는 높이 uniform, rim} */
export function surface(U, T, o = {}) {
  const m = new MeshStandardNodeMaterial({ side: o.double ? DoubleSide : FrontSide }), p = o.local ? positionLocal : positionWorld, n = normalWorldGeometry, nl = o.local ? normalize(attribute('normal', 'vec3')) : n, w0 = pow(abs(nl), vec3(5)), w = w0.div(w0.x.add(w0.y).add(w0.z)), L = o.layer == null ? 3 : o.layer, k = 1 / (o.tile || 3);
  const c = tri(T.c, L, p, w, k), nt = tri(T.n, o.nlayer == null ? L : o.nlayer, p, w, o.ntile ? 1 / o.ntile : k), far = texture(T.c, p.xz.add(p.y.mul(.7)).mul(.043)).depth(int(7)).r.toVar(), mid = tri(T.c, 6, p, w, .19).r.toVar(), run = texture(T.c, vec2(p.x.add(p.z).mul(.31), p.y.mul(.045))).depth(int(7)).r, up = n.y.toVar();
  const vc = o.edge ? attribute(o.edge, o.edge === 'color' ? 'vec3' : 'vec4') : null, ao = vc && o.edge !== 'color' ? vc.w : float(1);
  let col = vec3(...(o.tint || [.5, .47, .42])).mul(lin(c)); if (vc) col = col.mul(vc.rgb.mul(o.edgeK || 1)); if (o.vary) col = col.mul(hash(instanceIndex).sub(.5).mul(o.vary).add(1));
  const age = U.age.mul(o.age == null ? 1 : o.age); col = col.mul(mix(float(1), far.mul(.9).add(.5), age.mul(.7))); col = mix(col, col.mul(vec3(.52, .46, .39)), smoothstep(.5, .72, run).mul(float(1).sub(abs(up))).mul(o.streak == null ? .6 : o.streak).mul(age)); col = mix(col, col.mul(vec3(.44, .38, .32)), smoothstep(.85, .2, ao).mul(.6).mul(age));
  let rough = clamp(float(o.rough == null ? .82 : o.rough).add(nt.z.sub(.5).mul(.5)), .12, 1), metal = float(o.metal || 0); const q = weather(U, T, o, col, rough, metal, up, p, far, mid); col = q.col;
  /* 쌓이는 건축: rise 보다 높은 곳은 아직 없다. 갓 쌓은 단은 조금 밝다 */
  if (o.rise) { col = mix(col.mul(1.16), col, smoothstep(0, 2.5, o.rise.sub(p.y))); m.opacityNode = step(p.y, o.rise); m.alphaTest = .5; }
  m.colorNode = col.mul(mix(.55, 1, ao)); m.roughnessNode = q.rough; m.metalnessNode = q.metal; m.aoNode = ao; m.emissiveNode = (o.rim === 0 ? vec3(0) : rimLight(U, o, normalWorld, col, ao)).add(o.glow ? vec3(...o.glow) : vec3(0));
  const d = nt.xy.sub(.5).mul(o.bump == null ? 1.1 : o.bump).mul(q.flat.oneMinus()); if (!o.local) m.normalNode = transformNormalToView(normalize(n.add(vec3(d.x, 0, d.y.negate()).mul(w.y)).add(vec3(0, d.y, d.x.negate()).mul(w.x)).add(vec3(d.x, d.y, 0).mul(w.z))));
  if (o.position) m.positionNode = o.position; m.outputNode = finish(U, o); return m;
}

/* war-engine 형식 모형(.bin): 겹 · 거칠기 · 금속 · 벗겨짐을 꼭짓점이 들고 있다 */
export function model(U, T, o = {}) {
  const m = new MeshStandardNodeMaterial({ side: o.double ? DoubleSide : FrontSide }), tint = attribute('tint', 'vec4'), surf = attribute('surf', 'vec4'), code = surf.x.mul(255).add(.5).floor(), ly = varying(mod(code, 8)).add(.5).floor().toInt(), ed = varying(step(127.5, code)), gl = varying(step(63.5, mod(code, 128))), q = uv(), p = positionWorld, up = normalWorldGeometry.y;
  const cT = texture(T.c, q).depth(ly).rgb, nT = texture(T.n, q).depth(ly).rgb, far = texture(T.c, q.mul(.137).add(vec2(.31, .17))).depth(int(7)).r.toVar(), spot = texture(T.c, q.mul(.61).add(.4)).depth(int(1)).r, mid = texture(T.c, p.xz.mul(.23)).depth(int(6)).r, ao = tint.w, age = U.age.mul(o.age == null ? 1 : o.age);
  const chip = ed.mul(smoothstep(.40, .60, spot.add(far.sub(.5).mul(.8)))).mul(surf.w).mul(.85).mul(age.mul(.8).add(.2)).toVar(); let col = tint.rgb.mul(tint.rgb).mul(vec3(...(o.tint || [1, 1, 1]))).mul(lin(cT)).mul(mix(.74, 1.16, smoothstep(.36, .62, far))); if (o.vary) col = col.mul(hash(instanceIndex).mul(.5).add(.72));
  const cav = smoothstep(.75, .25, ao), mud = U.mud.w.mul(smoothstep(U.mudH, 0, positionLocal.y.add(far.sub(.5).mul(.9)))).mul(o.mud == null ? .85 : o.mud); col = mix(col, col.mul(vec3(.42, .36, .30)), cav.mul(.55)); col = mix(col, U.mud.rgb.mul(cT.r.mul(.6).add(.6)), clamp(mud, 0, 1)); col = mix(col, vec3(.30, .29, .275), chip);
  let rough = clamp(surf.y.add(nT.z.sub(.5).mul(.62)).add(mud.mul(.25)).sub(chip.mul(.22)), .17, 1), metal = clamp(surf.z.add(chip.mul(.7)).sub(mud.mul(.5)), 0, 1);
  /* 물에서 나온 배와 병기: 물금 아래로 갈수록 젖어 있다 */ if (o.soak) { const wl = U.bed.w, wet = clamp(smoothstep(1.6, -.1, p.y.sub(wl).add(far.sub(.5).mul(1.6))).mul(.85).add(.15), 0, 1).mul(o.soak); col = col.mul(mix(1, .56, wet)); rough = mix(rough, rough.mul(.42), wet); }
  const k = weather(U, T, o, col, rough, metal, up, p, far, mid); col = k.col; m.colorNode = col.mul(mix(.50, 1, ao)); m.roughnessNode = k.rough; m.metalnessNode = k.metal; m.aoNode = ao.mul(ao).mul(.35).add(ao.mul(.65)); m.normalNode = normalMap(vec3(nT.xy, 1), vec2(o.bump || .55));
  m.emissiveNode = tint.rgb.mul(tint.rgb).mul(gl).mul(o.glow || 3).add(rimLight(U, o, normalWorld, col, ao)); if (o.position) m.positionNode = o.position; m.outputNode = finish(U, o); return m;
}

/* 높이 함수로 만든 격자. 먼 땅은 성기게(pow), 가까운 땅은 촘촘하게 */
export function field(x0, x1, z0, z1, nx, nz, f, mat, warp) {
  const P = new Float32Array((nx + 1) * (nz + 1) * 3), I = new Uint32Array(nx * nz * 6); let k = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let u = i / nx, v = j / nz; if (warp) [u, v] = warp(u, v); const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; P[k++] = x; P[k++] = f(x, z); P[k++] = z; }
  k = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = i + j * (nx + 1), b = a + nx + 1; I[k++] = a; I[k++] = b; I[k++] = a + 1; I[k++] = a + 1; I[k++] = b; I[k++] = b + 1; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setIndex(new BufferAttribute(I, 1)); g.computeVertexNormals(); const m = new Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}
/* 땅. o: a·b = {layer, c, tile} · mask(far, mid, n, p) 0~1 · wet(far, mid, n, p) · road(p) 0~1 밟힌 길 · shore = {dist(p) 물가에서 뭍 쪽으로 m, run, amp, mirror} · tintAt(p) 자리마다 곱할 색 · flat 위에서만 투영 · bump */
export function terrain(C, o) {
  const { U, T, sky } = C, m = new MeshStandardNodeMaterial(), p = positionWorld, n = normalWorldGeometry, w0 = pow(abs(n), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z)), A = o.a, B = o.b || o.a, bk = smoothstep(.38, .62, blotch(T, p.xz.mul(.061))).toVar(), pick = (t, l, k) => o.flat ? untile(t, l, p.xz.mul(k), bk) : untile(t, l, p.zy.mul(k), bk).mul(w.x).add(untile(t, l, p.xz.mul(k), bk).mul(w.y)).add(untile(t, l, p.xy.mul(k), bk).mul(w.z));
  const far = blotch(T, p.xz.mul(.0083).add(.3)).toVar(), mid = texture(T.c, turn(p.xz).mul(.067).add(.1)).depth(int(6)).r.mul(.5).add(texture(T.c, turn2(p.xz).mul(.113)).depth(int(6)).r.mul(.5)).toVar(), ca = lin(pick(T.c, A.layer, 1 / A.tile)).mul(vec3(...A.c)), na = pick(T.n, A.layer, 1 / A.tile), cb = o.b ? lin(pick(T.c, B.layer, 1 / B.tile)).mul(vec3(...B.c)) : ca, nb = o.b ? pick(T.n, B.layer, 1 / B.tile) : na, k = o.b ? clamp(o.mask(far, mid, n, p), 0, 1) : float(0), nn = mix(na, nb, k).toVar();
  /* 멀리서 무늬가 되풀이되어 보이지 않게 큰 얼룩을 곱한다 */ let col = mix(ca, cb, k).mul(mix(.72, 1.22, smoothstep(.38, .62, far))).mul(blotch(T, turn2(p.xz).mul(.0021)).mul(.6).add(.7)), r = nn.z.mul(.5).add(.5), wet = o.wet ? clamp(o.wet(far, mid, n, p), 0, 1).toVar() : float(0); if (o.road) { const q = clamp(o.road(p), 0, 1); col = mix(col, col.mul(vec3(1.22, 1.12, .98)), q); r = mix(r, .95, q); }
  if (o.tintAt) col = col.mul(o.tintAt(p)); col = col.mul(mix(1, .42, wet)); r = mix(r, .16, wet.mul(.9)); let calm = float(0), slope = null, hide = float(1), emis = vec3(0), aoN = float(1);
  if (o.shore) {
    /* 젖은 모래톱: 물러간 파도가 남긴 물막, 고인 물, 모래 이랑, 거품 줄. 물막에는 바다와 같은 거울상이 비친다(노르망디 v2) */
    const S = o.shore, x = p.x, d = S.dist(p).toVar(), t = U.t, a1 = texture(T.ripple, p.xz.mul(.021).add(.13)).b.sub(.5).toVar(), a2 = texture(T.ripple, p.xz.mul(.083).add(.57)).b.sub(.5).toVar(), run = sin(t.mul(.62).add(a1.mul(5)).add(x.mul(.09))).toVar(), front = float(S.run).add(run.mul(S.amp)).add(a1.mul(5)).add(a2.mul(2.2)).toVar();
    const film = smoothstep(1.6, -1.2, d.sub(front)).toVar(), old = smoothstep(4.5, -1, d.sub(float(S.run + S.amp)).sub(a1.mul(6))).toVar(), pool = smoothstep(.06, .17, a1.add(a2.mul(.55)).add(float(.05).sub(d.mul(.0035)))).mul(smoothstep(26, 15, d)).toVar(), ww = clamp(max(film, pool), 0, 1).toVar();
    col = col.mul(mix(1, .8, old)).mul(mix(1, .62, ww)); r = mix(mix(r, .42, old.mul(.7)), mix(.3, .22, pool), ww);
    const f1 = texture(T.foam, p.xz.mul(.31).add(vec2(t.mul(.012), t.mul(.03)))).r, f2 = texture(T.foam, p.xz.mul(.93)).r, e = d.sub(front), line = exp(e.mul(e).mul(-5)).mul(.9), lace = smoothstep(.6, -2, e).mul(smoothstep(-9, -1, e)).mul(.42), fo = smoothstep(.62, .98, f1.mul(.55).add(f2.mul(.45)).add(line.add(lace).mul(.62))).mul(clamp(line.add(lace).mul(2), 0, 1)).toVar(); col = mix(col, vec3(.56, .58, .6), fo.mul(.85)); r = mix(r, .6, fo); calm = ww.mul(fo.oneMinus());
    const eye = cameraPosition.sub(p), L = length(eye).toVar(), look = normalize(eye).toVar(), w1 = texture(T.ripple, p.xz.mul(.39).add(vec2(t.mul(.041), t.mul(-.064)))).rg.sub(.5), w2 = texture(T.ripple, p.xz.mul(1.83).add(vec2(t.mul(-.07), t.mul(.11)))).rg.sub(.5), near2 = smoothstep(11, 2, L).toVar(), rp = d.mul(47).add(a2.mul(46)).add(a1.mul(70)).add(mid.mul(9)).add(sin(x.mul(2.1).add(a2.mul(14))).mul(1.5)).toVar(), bed = smoothstep(7.5, 1.6, L).mul(smoothstep(.3, .62, texture(T.ripple, p.xz.mul(.11).add(.31)).b.add(far.sub(.5).mul(.3)))).mul(fo.oneMinus()).toVar(), ridge = cos(rp).mul(bed).toVar(); col = col.mul(sin(rp).mul(bed).mul(.13).add(1));
    slope = w1.mul(film.mul(.3).add(pool.mul(.14)).add(.03)).add(w2.mul(near2).mul(film.mul(.15).add(pool.mul(.07)))).add(vec2(ridge.mul(.05).add(a2.mul(.05)), ridge.mul(mix(.14, .09, ww)))).toVar();
    if (S.mirror) { const vx = normalize(vec2(look.x, look.z).add(1e-4)).toVar(), tilt = slope.add(n.xz.mul(.5)).add(nn.xy.sub(.5).mul(.07)).toVar(), bend = vec2(tilt.x.mul(vx.y).sub(tilt.y.mul(vx.x)).mul(.07), tilt.x.mul(vx.x).add(tilt.y.mul(vx.y)).mul(.15)).toVar(), sc = clamp(length(tilt).mul(4.6).add(fo.mul(.4)), 0, 1).toVar(), c4 = U.mvp.mul(vec4(p, 1)), q = vec2(c4.x.div(c4.w).mul(.5).add(.5), c4.y.div(c4.w).mul(-.5).add(.5)).add(bend), nv = clamp(look.y, .02, 1), F = pow(nv.oneMinus(), 5).mul(.95).add(.03), lv = mix(4.4, 1.7, ww).add(sc.mul(.9)).toVar(), tap = o_ => S.mirror.sample(clamp(q.add(vec2(0, o_)), .001, .999)).level(lv), mr = tap(.006).add(tap(-.011)).mul(.5).toVar(), mk = clamp(mr.a, 0, 1).mul(U.mirror).mul(ww.mul(.92).add(old.mul(.12)).mul(sc.mul(.45).oneMinus())).mul(fo.oneMinus()).toVar();
      hide = mk.mul(.68).oneMinus().toVar(); emis = mix(mr.rgb.div(max(mr.a, .001)), sky.horizon(normalize(vec3(p.x.sub(cameraPosition.x), .05, p.z.sub(cameraPosition.z)))), .26).mul(F).mul(mk).div(hide); aoN = mk.mul(.9).oneMinus(); r = clamp(r.add(sc.mul(.1)), .16, 1); }
  }
  /* 발밑의 잔결: 가까이에서만 잔돌과 굵은 모래가 보인다 */
  const nr = smoothstep(9, 1.5, length(cameraPosition.sub(p))).toVar(), fc = untile(T.c, 6, turn(p.xz).mul(1.35), bk), fn = untile(T.n, 6, turn2(p.xz).mul(1.35), bk); col = col.mul(mix(vec3(1), lin(fc), nr.mul(.75)));
  const q = weather(U, T, Object.assign({ puddle: 1, dust: 0 }, o), col, clamp(r, .12, 1), float(0), n.y, p, far, mid);
  m.colorNode = q.col; m.roughnessNode = q.rough; m.metalnessNode = float(0); m.emissiveNode = emis; m.aoNode = aoN;
  /* 낮은 해가 물막에서 한 덩어리로 하얗게 타지 않게 밝은 끝만 누른다 */ m.outputNode = vec4(o.shore ? output.rgb.mul(hide).div(max(max(output.r, output.g), output.b).sub(.62).max(0).mul(.85).add(1)) : output.rgb, U.oa);
  const d2 = nn.xy.sub(.5).add(fn.xy.sub(.5).mul(nr).mul(.9)).mul(o.bump || 1.2).mul(calm.mul(.62).oneMinus()).mul(wet.mul(.6).oneMinus()).mul(q.flat.oneMinus()); m.normalNode = transformNormalToView(normalize(n.add(vec3(d2.x, 0, d2.y.negate()).mul(w.y)).add(vec3(0, d2.y, d2.x.negate()).mul(w.x)).add(vec3(d2.x, d2.y, 0).mul(w.z)).add(slope ? vec3(slope.x, 0, slope.y) : vec3(0)))); return m;
}
