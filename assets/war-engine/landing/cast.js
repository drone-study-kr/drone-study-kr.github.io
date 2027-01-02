/* Adapt the character generator to the war engine. One skeleton per man,
   one face atlas and one PBR shader for the entire squad. */
import * as T from 'three/webgpu';
import {
  positionGeometry,
  attribute,
  texture,
  uv,
  vec3,
  vec4,
  output,
  mix,
  smoothstep,
  clamp as sat,
  int,
  abs,
  step,
  float,
  max,
} from 'three/tsl';
import { makeDNA } from '../../characters-aaa/src/dna.js';
import { build, QUALITY } from '../../characters-aaa/src/build.js';
import { BONES, B } from '../../characters-aaa/src/rig.js';
import { Agent } from '../../characters-aaa/src/behavior.js';
import { M, V } from '../../characters-aaa/src/math.js';
import { solve, P, spine, hold, frame, onChest } from '../../characters-aaa/src/pose.js';
import { paintFace } from '../../characters-aaa/src/face-paint.js';
import { makeTileTexture, toGeometry, makePoseSkeleton, paintDecals } from '../../characters-aaa/src/kit.js';
import { ss, hash, lerp, clamp } from '../src/util.js';
import { shock as blastShock } from './effects.js';

/* 군화와 두 손을 코앞에서 보는 한 사람만 손을 더 곱게 */
const HERO = { ...QUALITY.near, hand: 0.0043 };
function atlas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = T.SRGBColorSpace;
  return { tex, ctx: c.getContext('2d') };
}
function uniformMaterial(C, faces, patches, tiles) {
  const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
  const spec = attribute('aMat', 'vec4'),
    wx = attribute('aWx', 'vec4'),
    man = attribute('aMan', 'vec4'),
    mudK = man.x,
    wetK = man.y,
    seed = man.z;
  /* 낡음은 선 자세(positionGeometry)의 높이로 정한다: 앉거나 엎드려도 자국이 옷에 붙어 있다.
     wx = 진흙 · 그을음 · 젖음 · 닳음. 사람마다 값이 달라 젖은 금의 높이와 진흙의 양이 모두 다르다 */
  const rest = positionGeometry,
    h = man.w,
    q = rest.xy.add(rest.zx.mul(0.53));
  const face = step(spec.w, 0.5),
    patch = step(4.5, spec.w),
    skin = step(2.5, spec.w).mul(step(spec.w, 3.5)).add(face).min(1),
    steel = smoothstep(0.35, 0.7, spec.z).add(smoothstep(1.64, 1.66, h)).min(1);
  const fabric = texture(tiles, q.mul(6)).depth(int(spec.x.add(0.5)));
  const grime = texture(tiles, q.mul(1.35).add(seed.mul(1.7))).depth(int(16)).toVar(),
    fine = texture(tiles, rest.zy.add(rest.xz.mul(0.61)).mul(4.3).add(seed)).depth(int(16)).toVar();
  const blotch = grime.r.sub(0.5).mul(0.8).add(grime.a.sub(0.5).mul(0.35)).toVar();
  /* 물에 잠겼던 높이(허벅지~가슴) 아래는 짙게 젖고, 위로는 튄 물이 얼룩진다 */
  const line = mix(0.46, 1.22, wetK),
    soak = smoothstep(line.add(0.07), line.sub(0.12), h.add(blotch.mul(0.34))),
    drip = smoothstep(0.52, 0.86, fine.a.mul(0.6).add(grime.a.mul(0.5)).add(wetK.mul(0.22))).mul(0.6);
  const wet = sat(max(soak, drip), 0, 1).mul(mix(1, 0.55, skin)).toVar();
  /* 진흙: 발목에서 짙고 무릎 위로는 가늘게 튄 자국. 점무늬가 아니라 결을 따라 옅어진다 */
  const coat = smoothstep(
      mix(0.2, 0.62, mudK),
      mix(0.02, 0.24, mudK),
      h.add(blotch.mul(0.42)).add(fine.r.sub(0.5).mul(0.16)),
    ).mul(grime.r.mul(0.3).add(0.62)),
    spray = smoothstep(0.66, 0.84, fine.g.add(smoothstep(1.3, 0.3, h).mul(0.2)).add(mudK.mul(0.08)))
      .mul(smoothstep(1.45, 0.6, h))
      .mul(0.5);
  const mud = sat(max(coat, max(spray, sat(wx.x, 0, 1).mul(smoothstep(0.35, 0.8, grime.r)).mul(0.5))), 0, 0.92)
    .mul(mix(1, 0.35, skin))
    .mul(smoothstep(0.3, 0.75, spec.z).mul(-0.85).add(1))
    .toVar();
  const soot = smoothstep(0.34, 0.95, grime.r.add(wx.y.mul(0.55))).mul(wx.y).mul(mix(0.85, 0.5, skin));
  const wear = abs(wx.w).mul(smoothstep(0.58, 0.94, grime.b)).mul(0.34);
  const insignia = texture(patches, uv());
  let color = attribute('color', 'vec3').mul(mix(vec3(1), texture(faces, uv()).rgb, face));
  color = mix(color.mul(fabric.b.mul(1.27)), insignia.rgb, patch);
  color = color.mul(mix(1, grime.r.mul(0.34).add(0.8), skin.oneMinus()));
  color = mix(color, vec3(0.27, 0.25, 0.21), wear);
  color = mix(color, vec3(0.018, 0.014, 0.012), soot);
  color = mix(color, color.mul(vec3(0.63, 0.62, 0.61)), wet.mul(steel.oneMinus()));
  color = mix(color, vec3(0.19, 0.142, 0.09).mul(grime.r.mul(0.5).add(0.62)).mul(mix(1, 0.66, wet)), mud);
  m.colorNode = color;
  m.opacityNode = mix(1, insignia.a, patch);
  m.alphaTest = 0.42;
  /* 젖은 천은 거울이 아니라 넓고 낮은 윤기, 젖은 쇠와 살갗만 또렷하게 번들거린다 */
  const dry = spec.y.add(fabric.a.sub(0.5)),
    bead = smoothstep(0.55, 0.72, fine.a);
  const gloss = mix(mix(float(0.52), 0.36, skin), mix(0.34, 0.16, bead), steel);
  m.roughnessNode = sat(mix(mix(dry, gloss, wet), 0.6, mud.mul(0.8)), 0.15, 1);
  m.metalnessNode = spec.z.mul(mud.oneMinus());
  /* 얇은 옷깃 끝에서 한 화소만 눈부시게 튀는 것을 막는다 */
  const peak = max(max(output.r, output.g), output.b);
  m.outputNode = vec4(output.rgb.div(max(peak.div(0.44), 1)), C.U.a0 ? C.U.oa : output.a);
  return m;
}
/* 같은 부대라도 모직 셔츠의 카키, 새로 받은 짙은 올리브, 오래 빨아 바랜 천이 섞여 있다. 살갗 · 나무 · 쇠는 그대로 둔다 */
const DYE = [
  [1.16, 0.97, 0.86, 0.95],
  [0.92, 0.88, 0.86, 0.72],
  [1.22, 1.06, 1.04, 1.12],
  [1.02, 0.92, 0.74, 0.84],
  [1.1, 1.02, 1.1, 0.9],
];
function dye(a, i) {
  const d = DYE[(i * 3 + 1) % DYE.length],
    k = d[3] * (1.35 + 0.3 * hash(i, 77));
  for (let v = 0; v < a.color.length / 3; v++) {
    const mode = a.aMat[4 * v + 3],
      o = 3 * v,
      c = a.color;
    if (mode === 0 || mode === 3 || mode === 5) continue;
    if (!(c[o + 1] > 0.78 * c[o] && c[o + 2] < 0.82 * c[o + 1])) continue;
    const l = 0.33 * c[o] + 0.5 * c[o + 1] + 0.17 * c[o + 2];
    for (let j = 0; j < 3; j++) c[o + j] = lerp(c[o + j], l * [1.12, 0.98, 0.74][j], 0.55) * d[j] * k;
  }
}
/* 1인칭 카메라가 눈 자리에 들어가면 자기 투구 안쪽이 화면을 가린다: 머리와 목의 삼각형만 뺀 두 번째 망 */
function headless(geo, a) {
  const keep = [],
    top = (v) => {
      let w = 0;
      for (let j = 0; j < 4; j++) {
        const b = a.skinIndex[4 * v + j];
        if (b === B.head || b === B.neck) w += a.skinWeight[4 * v + j];
      }
      return w > 0.2;
    };
  for (let k = 0; k < a.index.length; k += 3)
    if (!top(a.index[k]) && !top(a.index[k + 1]) && !top(a.index[k + 2]))
      keep.push(a.index[k], a.index[k + 1], a.index[k + 2]);
  const g = new T.BufferGeometry();
  for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]);
  g.setIndex(new T.BufferAttribute(new Uint32Array(keep), 1));
  return g;
}
export function makeCast(C, L) {
  const size = C.lite ? 128 : 256,
    faces = atlas(4 * size),
    patches = atlas(512);
  paintDecals(patches.ctx, 0, 0, 512);
  const tiles = makeTileTexture(T, 128),
    mat = uniformMaterial(C, faces.tex, patches.tex, tiles);
  const cast = L.map((o, i) => {
    const d = makeDNA('channel/606/' + i, {
      role: 'modern-soldier',
      era: 'ww2',
      prop: 'rifle',
      rank: i === 2 ? 'sergeant' : 'private',
      expr: ['focus', 'weary', 'shout', 'focus'][i % 4],
    });
    d.weather.wet = 0.18 + 0.8 * hash(i + 1, 14);
    d.weather.mud = 0.15 + 0.85 * hash(i + 3, 23);
    const { a, H, actor } = build(d, C.lite ? 'mid' : i < 1 ? HERO : i < 4 ? 'near' : 'mid');
    paintFace(faces.ctx, (i % 4) * size, (i >> 2) * size, size, d, H);
    for (let k = 0; k < a.uv.length / 2; k++)
      if (a.aMat[4 * k + 3] === 0) {
        a.uv[2 * k] = ((i % 4) + a.uv[2 * k]) / 4;
        a.uv[2 * k + 1] = ((i >> 2) + a.uv[2 * k + 1]) / 4;
      }
    dye(a, i);
    const geo = toGeometry(T, a),
      n = a.position.length / 3,
      pack = new Float32Array(n * 8);
    /* WebGPU 는 정점 버퍼를 8개까지만 받는다: 낡음(aWx)과 사람(aMan)을 한 버퍼에 엮는다 */
    for (let k = 0; k < n; k++) {
      const b = a.skinIndex[4 * k],
        held = b === B.prop || b === B.load;
      pack.set(a.aWx.subarray(4 * k, 4 * k + 4), 8 * k);
      pack.set([d.weather.mud, d.weather.wet, hash(i, 91) * 9, held ? 1.05 : a.position[3 * k + 1]], 8 * k + 4);
    }
    const both = new T.InterleavedBuffer(pack, 8);
    geo.deleteAttribute('aHs');
    geo.setAttribute('aWx', new T.InterleavedBufferAttribute(both, 4, 0));
    geo.setAttribute('aMan', new T.InterleavedBufferAttribute(both, 4, 4));
    const mesh = new T.SkinnedMesh(geo, mat),
      sk = makePoseSkeleton(T, BONES);
    sk.computeBoneTexture();
    mesh.bindMode = T.DetachedBindMode;
    mesh.bind(sk, new T.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    /* 물막에 비치는 것은 카메라 앞을 지나는 아홉 명까지 */
    mesh.userData.mirror = i < 9;
    mesh.layers.enable(C.SHIP);
    // Local bound includes the rifle, carried load and outstretched limbs.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.87, 0), 1.97);
    mesh.name = 'Landing ' + (i + 1);
    mesh.renderOrder = -3;
    C.scene.add(mesh);
    let bare = null;
    if (!i) {
      bare = new T.SkinnedMesh(headless(geo, a), mat);
      bare.bindMode = T.DetachedBindMode;
      bare.bind(sk, new T.Matrix4());
      bare.castShadow = bare.receiveShadow = bare.userData.mirror = true;
      bare.layers.enable(C.SHIP);
      bare.boundingSphere = mesh.boundingSphere;
      bare.visible = false;
      bare.renderOrder = -3;
      C.scene.add(bare);
    }
    return { d, mesh, bare, actor, agent: new Agent(actor), info: {}, C };
  });
  cast.dispose = () => {
    cast.forEach((a) => a.mesh.skeleton.dispose());
    [faces.tex, patches.tex, tiles].forEach((t) => t.dispose());
  };
  return cast;
}

// The planted ankle comes from the beach plan. The upper body can turn,
// brace and aim without advancing the stride or moving a planted boot.
function ankle(track, j, t, ground, run) {
  let k = 0;
  while (track[k + 1]?.a0 <= t) k++;
  const a = track[k],
    b = track[k + 1];
  const u = b ? ss(a.a1, b.a0, t) : 0;
  const E = u ? { x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), a: lerp(a.a, b.a, u) } : a;
  const lift = Math.sin(u * Math.PI) * (0.145 + 0.075 * run);
  const dx = 0.09 * Math.cos(E.a),
    dz = -0.09 * Math.sin(E.a);
  const pitch = Math.atan2(ground(E.x - dx, E.z - dz) - ground(E.x + dx, E.z + dz), 0.18);
  return { E, lift, g: !u, pitch: pitch + 0.42 * Math.sin(Math.PI * u), y: ground(E.x, E.z) + lift };
}

export function animate(a, o, i, t, ground) {
  const { agent, actor, mesh, info, d } = a,
    { S, grips } = actor,
    p = o.plan;
  const [x, z] = p.pos(t),
    y = ground(x, z),
    sc = d.height,
    yaw = p.yaw(t);
  const prone = o.pose === 'prone',
    k = ss(p.t1 - 0.44, p.t1 + (prone ? 0.74 : 0.32), t);
  const run = ss(1.55, 3, p.speed(t)),
    end = prone ? 'crawl' : 'cover';
  const walk = i === 5 ? 'carry' : i === 9 ? 'retreat' : i === 2 && t < p.t0 ? 'command' : 'patrol';
  const start = run > 0.5 && i !== 5 && i !== 9 ? 'sprint' : walk;
  const hit = blastShock(t, x, z, i),
    shock = hit.k;
  Object.assign(agent, {
    t,
    ph: p.phase(t) + (prone ? k * (t - p.t1) * 0.54 : 0),
    bt: t * 3.5 + i,
    look: 0.34 * Math.sin(1.85 * t + i),
    fear: shock,
    peek: 1 - shock,
    effort: 0.55 + 0.4 * run,
  });
  const A = agent.A,
    F = agent.F;
  agent.pose(A, start);
  if (walk === 'patrol' && run > 0 && run < 1) {
    agent.pose(A, 'patrol');
    agent.pose(F, 'sprint');
    for (let j = 0; j < P.STOW; j++) A[j] = lerp(A[j], F[j], run);
  }
  if (k > 0) {
    agent.pose(F, end);
    for (let j = 0; j < A.length; j++) A[j] = j >= P.STOW ? (k > 0.5 ? F[j] : A[j]) : lerp(A[j], F[j], k);
  }
  const state = k > 0.5 ? end : start;
  // The support hand releases the stock before crawling. Avoid partial
  // two-handed constraints between incompatible poses.
  if (prone && k > 0) A[P.TWO] = k > 0.5 ? 0 : 1;
  a.state = state;
  a.shock = shock;
  const feet = p.feet.map((track, j) => ankle(track, j, t, ground, run));
  const sn = Math.sin(yaw),
    c = Math.cos(yaw);
  feet.forEach(({ E, y: fy, pitch }, j) => {
    const b = j ? P.FR : P.FL,
      dx = (E.x - x) / sc,
      dz = (E.z - z) / sc;
    const weight = prone ? k : 0;
    A[b] = lerp(-dx * sn - dz * c, A[b], weight);
    A[b + 1] = lerp((fy - y) / sc + 0.082, A[b + 1], weight);
    A[b + 2] = lerp(dx * c - dz * sn, A[b + 2], weight);
    A[b + 3] = lerp(pitch, A[b + 3], weight);
    A[b + 4] = lerp(E.a - yaw, A[b + 4], weight);
  });
  /* 상체는 걸음과 따로 움직인다: 조준, 고개 돌리기, 그리고 폭발에서 멀어지는 쪽으로 몸을 접고 비튼다.
     두 손은 이 뒤에 총의 쥐는 자리에서 거꾸로 풀리므로 총에서 떨어지지 않는다 */
  const side = hit.x * Math.sin(yaw) + hit.z * Math.cos(yaw),
    ahead = hit.x * Math.cos(yaw) - hit.z * Math.sin(yaw),
    low = prone ? 1 - 0.75 * k : 1;
  A[P.SPR] += (0.2 + 0.12 * ahead) * shock * low;
  A[P.SPR + 2] += 0.16 * side * shock * low;
  A[P.CHR] += 0.24 * shock * low;
  A[P.CHR + 1] += (0.1 * Math.sin(i + t * 2.3) + 0.34 * shock * side) * low;
  A[P.HDR] += 0.34 * shock * low;
  A[P.HDR + 1] += 0.23 * Math.sin(t * 2.4 + i * 0.82) * (1 - shock) + 0.3 * shock * side;
  A[1] -= 0.15 * shock * (1 - k);
  const hips = spine(S, A).hips;
  for (const [j, s] of [
    [P.FL, 1],
    [P.FR, -1],
  ]) {
    const h = M.pt(hips, [s * S.hip[0], -0.03, 0.002]);
    const gap = (A[j] - h[0]) ** 2 + (A[j + 2] - h[2]) ** 2;
    const top = A[j + 1] + Math.sqrt(Math.max(0.001, ((S.lt + S.ls) * 0.997) ** 2 - gap));
    A[1] = Math.min(A[1], top - h[1] + hips.p[1] - 0.935);
  }
  const aiming = !!o.hit && k > 0.86 && state !== 'carry';
  if (aiming) {
    const kick = o.hit.reduce((v, h) => (t >= h ? Math.max(v, Math.exp(-15 * (t - h))) : v), 0);
    const chest = onChest(S, spine(S, A));
    const rear = chest([-0.12, 1.32, 0.07]);
    const gun = frame(
      V.add(rear, [0, 0.012, 0.145 - 0.03 * kick]),
      [0.035 * Math.sin(t + i), o.up + 0.052 * kick - 0.19 * shock, 1],
      [0, 1, 0],
    );
    hold(A, grips, gun);
    A[P.TWO] = 1;
    A[P.ALTL] = A[P.ALTR] = 0;
    A.set([0.7, -0.8, -0.3], P.HL + 9);
  }
  const out = mesh.skeleton.boneMatrices;
  solve(S, grips, A, out, info);
  // If the support wrist is beyond reach, move the whole rifle towards
  // the shoulder and solve both wrists again. Never stretch a finger.
  for (let n = 0; n < 5 && A[P.TWO] > 0.999 && info.missL > 0.00001; n++) {
    const hand = M.mul(info.prop, grips.g2);
    const shoulder = onChest(S, info.K)(S.sh);
    const pull = V.norm(V.sub(shoulder, hand.p));
    for (let j = 0; j < 3; j++) A[P.HR + j] += pull[j] * (info.missL + 0.002);
    solve(S, grips, A, out, info);
  }
  const pov = !!a.bare && !!a.C.pov;
  mesh.visible = !pov;
  if (a.bare) {
    a.bare.visible = pov;
    a.bare.position.set(x, y, z);
    a.bare.rotation.y = yaw + Math.PI / 2;
    a.bare.scale.setScalar(sc);
  }
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw + Math.PI / 2;
  mesh.scale.setScalar(sc);
  mesh.updateMatrixWorld(true);
  const world = (q) => new T.Vector3(...q).applyMatrix4(mesh.matrixWorld).toArray();
  const axis = new T.Vector3(...info.prop.y).transformDirection(mesh.matrixWorld).toArray();
  const tip = world(M.pt(info.prop, [0, 0.88, 0.03]));
  a.eye = world(M.pt(info.K.head, [0, 0.087, 0.115]));
  a.axis = axis;
  a.tip = tip;
  return { feet, x, y, z, yaw, sc, k2: k, pel: { y: 0.935 + A[1] }, axis, tip, aiming };
}
