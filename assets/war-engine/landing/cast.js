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
} from 'three/tsl';
import { makeDNA } from '../../characters-aaa/src/dna.js';
import { build } from '../../characters-aaa/src/build.js';
import { BONES } from '../../characters-aaa/src/rig.js';
import { Agent } from '../../characters-aaa/src/behavior.js';
import { M, V } from '../../characters-aaa/src/math.js';
import { solve, P, spine, hold, frame, onChest } from '../../characters-aaa/src/pose.js';
import { paintFace } from '../../characters-aaa/src/face-paint.js';
import { makeTileTexture, toGeometry, makePoseSkeleton, paintDecals } from '../../characters-aaa/src/kit.js';
import { ss, hash, lerp, clamp } from '../src/util.js';
import { reaction } from './effects.js';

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
    wx = attribute('aWx', 'vec4');
  const rest = positionGeometry,
    seed = wx.x.mul(0.12);
  const face = step(spec.w, 0.5),
    patch = step(4.5, spec.w);
  const fabric = texture(tiles, rest.xy.add(rest.zx.mul(0.53)).mul(6)).depth(int(spec.x.add(0.5)));
  const grime = texture(tiles, rest.xy.add(rest.zx.mul(0.74)).mul(2.1).add(seed)).depth(int(16));
  const mud = smoothstep(0.83, 1.19, grime.g.add(wx.x.mul(0.8))).mul(sat(wx.x.mul(3), 0, 1));
  const soot = smoothstep(0.66, 1.16, grime.r.add(wx.y.mul(0.72))).mul(wx.y);
  const wet = sat(wx.z.mul(grime.a.add(0.7)), 0, 1);
  const wear = abs(wx.w)
    .mul(smoothstep(0.58, 0.94, grime.b))
    .mul(0.42);
  const insignia = texture(patches, uv());
  let color = attribute('color', 'vec3').mul(mix(vec3(1), texture(faces, uv()).rgb, face));
  color = mix(color.mul(fabric.b.mul(1.27)), insignia.rgb, patch);
  color = mix(color, vec3(0.31, 0.29, 0.25), wear);
  color = mix(color, vec3(0.018, 0.014, 0.012), soot);
  color = mix(color, vec3(0.113, 0.075, 0.044).mul(grime.r.add(0.48)), mud);
  m.colorNode = color.mul(wet.mul(-0.43).add(1));
  m.opacityNode = mix(1, insignia.a, patch);
  m.alphaTest = 0.42;
  m.roughnessNode = sat(mix(spec.y.add(fabric.a.sub(0.5)).add(mud.mul(0.19)), 0.24, wet), 0.15, 1);
  m.metalnessNode = spec.z.mul(mud.oneMinus());
  if (C.U.a0) m.outputNode = vec4(output.rgb, C.U.oa);
  return m;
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
    d.weather.wet = 0.32 + 0.65 * hash(i + 1, 14);
    const { a, H, actor } = build(d, !C.lite && i < 3 ? 'near' : 'mid');
    paintFace(faces.ctx, (i % 4) * size, (i >> 2) * size, size, d, H);
    for (let k = 0; k < a.uv.length / 2; k++)
      if (a.aMat[4 * k + 3] === 0) {
        a.uv[2 * k] = ((i % 4) + a.uv[2 * k]) / 4;
        a.uv[2 * k + 1] = ((i >> 2) + a.uv[2 * k + 1]) / 4;
      }
    const geo = toGeometry(T, a);
    const mesh = new T.SkinnedMesh(geo, mat),
      sk = makePoseSkeleton(T, BONES);
    sk.computeBoneTexture();
    mesh.bindMode = T.DetachedBindMode;
    mesh.bind(sk, new T.Matrix4());
    mesh.castShadow = mesh.receiveShadow = mesh.userData.mirror = true;
    mesh.layers.enable(C.SHIP);
    // Local bound includes the rifle, carried load and outstretched limbs.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.87, 0), 1.97);
    mesh.name = 'Landing ' + (i + 1);
    C.scene.add(mesh);
    return { d, mesh, actor, agent: new Agent(actor), info: {}, C };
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
  const shock = reaction(t, x, z, i);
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
  A[P.SPR] += 0.23 * shock;
  A[P.CHR] += 0.19 * shock;
  A[P.CHR + 1] += 0.12 * Math.sin(i + t * 2.3) + 0.21 * shock * Math.sign(x || 1);
  A[P.HDR] += 0.31 * shock;
  A[P.HDR + 1] += 0.23 * Math.sin(t * 2.4 + i * 0.82);
  A[1] -= 0.105 * shock * (1 - k);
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
  mesh.visible = true;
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
