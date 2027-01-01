/* 우산노트 War Engine v1.2 — 공용 무대. WebGPU 를 먼저 켜고, 없으면 three.js 가 같은 셰이더로 WebGL2 를 쓴다 */
import {
  WebGPURenderer,
  Scene,
  PerspectiveCamera,
  DirectionalLight,
  PointLight,
  PCFShadowMap,
  NeutralToneMapping,
  NoToneMapping,
  RenderPipeline,
  Vector2,
  Vector3,
  Vector4,
  Matrix4,
  Color,
  Group,
  Mesh,
  InstancedMesh,
} from 'three/webgpu';
import {
  uniform,
  pass,
  vec2,
  vec3,
  vec4,
  float,
  Fn,
  screenUV,
  smoothstep,
  length,
  mix,
  dot,
  max,
  min,
  positionWorld,
  texture,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { model, layers, picture, BASE } from '../src/assets.js';
import { uber } from './mats.js';
import { makeSky } from '../src/sky.js';
import { makeSea } from './sea.js';
import { particles, streaks, flakes, beam } from './fx.js';
import { makeAAA } from './aaa.js';
import { clamp, lerp, ss } from '../src/util.js';
import normandy from './beach.js';
/* three 의 기본 그림자는 화소마다 표본을 돌려 물막처럼 매끈한 면의 그림자 끝에 점무늬를 남긴다.
   자리를 고정한 다섯 표본(가운데와 네 귀, 표본마다 하드웨어 2×2)으로 바꿔 끝이 고르게 풀린다 */
const softShadow = Fn(({ depthTexture, shadowCoord, shadow }) => {
  const px = 1.05 / shadow.mapSize.x,
    tap = (x, y) => texture(depthTexture, shadowCoord.xy.add(vec2(x * px, y * px))).compare(shadowCoord.z);
  return tap(0, 0)
    .mul(0.28)
    .add(
      tap(-1, -0.6)
        .add(tap(0.6, -1))
        .add(tap(1, 0.6))
        .add(tap(-0.6, 1))
        .mul(0.18),
    );
});
const SCENES = { normandy };
const SHIP = 1,
  v3 = (x, y, z) => uniform(new Vector3(x, y, z)),
  v2 = (x, y) => uniform(new Vector2(x, y)),
  v4 = (x, y, z, w) => uniform(new Vector4(x, y, z, w)),
  f1 = (x) => uniform(x);
export async function create(canvas, opt = {}) {
  const R = new WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL: !!opt.webgl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  await R.init();
  const gpu = !!R.backend.isWebGPUBackend,
    lite = !!opt.lite;
  R.shadowMap.enabled = true;
  R.shadowMap.type = PCFShadowMap;
  R.toneMapping = NeutralToneMapping;
  let lost = false;
  const die = () => {
    if (lost) return;
    lost = true;
    if (opt.onlost) opt.onlost();
  };
  if (R.onDeviceLost !== undefined) {
    const f = R.onDeviceLost;
    R.onDeviceLost = (i) => {
      try {
        f.call(R, i);
      } catch (e) {}
      die();
    };
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    die();
  });
  const OC = '../usan-world/packs/ocean/',
    TX = {};
  let base = null,
    W = opt.w || 1280,
    H = opt.h || 720,
    S = null,
    busy = null;
  const common = () =>
    base ||
    (base = Promise.all([
      layers('c', lite ? 512 : 1024),
      layers('n', lite ? 512 : 1024),
      picture(OC + 'ripple.webp', true, lite ? 2 : 8),
      picture(OC + 'foam.webp', true, lite ? 2 : 8),
    ])
      .then(([c, n, ripple, foam]) => {
        Object.assign(TX, { c, n, ripple, foam });
      })
      .catch((e) => {
        base = null;
        throw e;
      }));
  const size = (w, h) => {
    W = w;
    H = h;
    R.setPixelRatio(1);
    R.setSize(w, h, false);
    if (S) S.size();
  };
  async function stage(kind) {
    const D = SCENES[kind],
      X = D.look,
      T = { c: TX.c, n: TX.n, ripple: TX.ripple, foam: TX.foam, sky: await picture(X.sky, false) };
    const U = {
      t: f1(0),
      key: v3(0, 1, 0),
      keyC: v3(1, 1, 1),
      sunC: v3(0, 0, 0),
      fl: f1(0),
      fd: v3(0, 1, 0),
      fdC: v3(1, 0.6, 0.3),
      off: v2(0, 0),
      wd: v2(1, 0),
      chop: f1(1),
      foam: f1(1),
      crest: f1(1),
      fogD: f1(6e-4),
      hazeH: f1(0.012),
      hazeT: v3(1, 1, 1),
      sss: v3(0, 0, 0),
      deep: v3(0, 0, 0),
      shal: v3(0, 0, 0),
      glit: f1(0.1),
      mirror: f1(1),
      fwd: v2(0, -1),
      foot: v2(0, 0),
      near: f1(2.2),
      spread: f1(1.02),
      skyK: f1(1),
      skyT: v3(1, 1, 1),
      cloudV: f1(1),
      ground: v3(0, 0, 0),
      groundK: f1(0.2),
      wet: f1(0),
      snow: f1(0),
      mud: v4(0, 0, 0, 0),
      mudH: f1(1),
      mvp: uniform(new Matrix4()),
      drift: f1(0),
      px: f1(6e-4),
      fire: v4(0, 0, 0, 0),
      fireC: v3(1, 0.45, 0.14),
      fireK: f1(5),
      fall: f1(1),
      fallC: v3(1, 1, 1),
      beach: v4(0, 0, 0, 0),
      beachL: f1(60),
      shoal: f1(0.22),
      surf: f1(1),
      exp: f1(1),
      sat: f1(1.04),
      contrast: f1(1),
      warm: v3(1, 1, 1),
      vig: f1(0.6),
      oa: f1(0),
      smokeFog: f1(0.5),
    };
    const set = (k, v) => {
      const u = U[k];
      if (!u) throw new Error('look.' + k);
      Array.isArray(v) ? u.value.set(...v) : (u.value = v);
    };
    Object.entries(X.u || {}).forEach(([k, v]) => set(k, v));
    if (X.wind != null) set('wd', [Math.cos(X.wind), Math.sin(X.wind)]);
    U.a0 = !!X.aaa && !lite;
    const off = opt.off || [],
      sky = makeSky(U, T),
      scene = new Scene(),
      cam = new PerspectiveCamera(40, W / H, X.near || 0.25, X.far || 26000),
      mir = new PerspectiveCamera(40, W / H, X.near || 0.5, X.far || 26000);
    scene.fogNode = sky.fogNode;
    scene.add(sky.mesh);
    mir.layers.set(SHIP);
    if (U.a0) {
      /* 가려지는 하늘은 그리지 않는다: 반투명 줄에 넣어 바다보다 늦게 그린다 */
      sky.mesh.renderOrder = 0.8;
      sky.mesh.material.transparent = true;
    }
    const sun = new DirectionalLight(0xffffff, 1);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
    sun.shadow.bias = -5e-4;
    sun.shadow.normalBias = X.nb || 0.03;
    sun.shadow.filterNode = softShadow;
    const sb = X.shadow || 30;
    Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: sb * 8 });
    sun.layers.enable(SHIP);
    scene.add(sun, sun.target);
    const fl = new PointLight(0xffa050, 0, 0, 1.7),
      fire = new PointLight(0xff7a30, 0, 0, 1.7);
    [fl, fire].forEach((l) => {
      l.layers.enable(SHIP);
      scene.add(l);
    });
    const sea = X.waves ? makeSea(U, T, sky, { lite }) : null;
    if (sea) {
      sea.setup(X.waves);
      scene.add(sea.mesh);
      if (U.a0) sea.mesh.renderOrder = 0.6;
    }
    const P = particles(U, T, sky, lite ? 900 : 2200),
      K = streaks(U, lite ? 300 : 800);
    scene.add(P.mesh, K.mesh);
    const AA = { sky, U, T, cam },
      PL = pass(scene, cam),
      tex = PL.getTextureNode('output'),
      aaa = U.a0 ? makeAAA(AA, PL, tex, X, off) : null,
      bl = bloom(min(tex, float(7)), X.bloom || 0.32, 0.55, 1);
    bl.smoothWidth.value = 0.6;
    const post = new RenderPipeline(R);
    post.outputNode = Fn(() => {
      const d = screenUV.sub(0.5).mul(vec2(1.55, 1.25)),
        v = smoothstep(1.08, 0.26, length(d)),
        c = (aaa ? aaa.apply(tex).rgb : tex.rgb)
          .add(bl.rgb)
          .mul(U.exp)
          .mul(U.warm)
          .mul(mix(float(1).sub(U.vig.mul(0.6)), 1, v))
          .toVar(),
        l = dot(c, vec3(0.3, 0.55, 0.15));
      return vec4(max(mix(vec3(l), c, U.sat), 0), 1);
    })();
    const C = {
      THREE: { Matrix4, Vector3, Group, Mesh },
      D,
      U,
      T,
      sky,
      scene,
      cam,
      sun,
      fl,
      fire,
      sea,
      P,
      K,
      lite,
      gpu,
      set,
      SHIP,
      off,
      model,
      mats: {},
      mat(k, o) {
        return C.mats[k] || (C.mats[k] = uber(U, T, o));
      },
      /* 모형 하나를 무대에. o: {mat, ship(물에 비침), shadow, parts} */
      async add(name, o = {}) {
        const M = await model(name),
          g = new Group();
        g.userData.model = M;
        Object.entries(M.parts).forEach(([n, q]) => {
          if (n === 'link' || (o.skip && o.skip.includes(n))) return;
          const m = new Mesh(q, o.mat || C.mat('std', {}));
          m.castShadow = o.shadow !== false;
          m.receiveShadow = true;
          m.frustumCulled = o.cull !== false;
          m.position.set(...q.userData.pivot);
          m.name = n;
          if (o.ship) m.layers.enable(SHIP);
          g.add(m);
          g[n] = m;
        });
        /* 포는 포탑에 매달린다 */ if (g.gun && g.turret) {
          const a = g.gun.position.clone().sub(g.turret.position);
          g.turret.add(g.gun);
          g.gun.position.copy(a);
        }
        (o.to || scene).add(g);
        return g;
      },
      async inst(name, part, list, o = {}) {
        const M = await model(name),
          m = new InstancedMesh(M.parts[part], o.mat || C.mat('std', {}), list.length);
        list.forEach((x, i) => m.setMatrixAt(i, x));
        m.castShadow = o.shadow !== false;
        m.receiveShadow = true;
        m.frustumCulled = false;
        if (o.ship) m.layers.enable(SHIP);
        (o.to || scene).add(m);
        return m;
      },
      flakes: (o) => {
        const m = flakes(U, T, lite ? o.n >> 1 : o.n, o);
        scene.add(m);
        return m;
      },
      beam: (o) => {
        const m = beam(U, T, o);
        scene.add(m);
        return m;
      },
    };
    C.setSun = (dir, col, I, at = [0, 0, 0], sc = 1, z = 1) => {
      /* z: 그림자 지도가 덮는 넓이의 몫 */ const q = sb * z,
        sc_ = sun.shadow.camera;
      if (sc_.right !== q) {
        sc_.left = sc_.bottom = -q;
        sc_.right = sc_.top = q;
        sc_.updateProjectionMatrix();
      }
      const l = Math.hypot(...dir),
        d = dir.map((v) => v / l);
      U.key.value.set(...d);
      U.keyC.value.set(...col).multiplyScalar(I);
      sun.color.setRGB(...col);
      sun.intensity = I * sc * Math.PI;
      sun.position.set(at[0] + d[0] * sb * 4, at[1] + d[1] * sb * 4, at[2] + d[2] * sb * 4);
      sun.target.position.set(...at);
      sun.target.updateMatrixWorld();
    };
    const act = await D.build(C);
    const env = sky.env(R);
    scene.environment = env.texture;
    scene.environmentIntensity = X.env || 1;
    const PV = new Matrix4(),
      fw = new Vector3(),
      noR = [],
      st = {
        kind,
        C,
        scene,
        cam,
        camera: act.camera,
        size() {
          cam.aspect = mir.aspect = W / H;
          if (sea)
            sea.rt.setSize(Math.max(16, (W / (lite ? 3 : 2)) | 0), Math.max(9, (H / (lite ? 3 : 2)) | 0));
        },
        place(t, u) {
          U.t.value = t + 20;
          const v = opt.view?.(C, t, u) || act.camera(t, u);
          cam.near = mir.near = v.near || X.near;
          cam.position.set(...v.p);
          cam.fov = v.fov;
          cam.up.set(v.roll || 0, 1, 0);
          cam.lookAt(...v.at);
          cam.updateProjectionMatrix();
          cam.updateMatrixWorld(true);
          cam.getWorldDirection(fw);
          const h = Math.hypot(fw.x, fw.z) || 1e-3;
          U.fwd.value.set(fw.x / h, fw.z / h);
          U.foot.value.set(cam.position.x, cam.position.z);
          {
            const dn = fw.y < -0.45;
            U.near.value = dn ? 0.5 : clamp(cam.position.y * 0.9, 1.5, 400);
            U.spread.value = dn ? Math.PI : 1.02 + Math.max(0, -fw.y);
          }
          U.px.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / H;
          sky.mesh.position.copy(cam.position);
          if (sea) {
            sea.tick(t + 40);
            sea.clear();
          }
          P.begin(cam.position.toArray(), fw.toArray());
          K.begin();
          U.fl.value = 0;
          U.fire.value.w = 0;
          fl.intensity = 0;
          fire.intensity = 0;
          act.update(t, u, cam.position.toArray());
          P.end();
          K.end();
          if (sea) {
            mir.fov = cam.fov;
            mir.aspect = cam.aspect;
            mir.position.set(cam.position.x, -cam.position.y, cam.position.z);
            mir.up.set(-cam.up.x, 1, 0);
            mir.lookAt(
              cam.position.x + fw.x * 100,
              -(cam.position.y + fw.y * 100),
              cam.position.z + fw.z * 100,
            );
            mir.updateProjectionMatrix();
            mir.updateMatrixWorld(true);
            U.mvp.value.copy(PV.multiplyMatrices(mir.projectionMatrix, mir.matrixWorldInverse));
          }
        },
        render(t, u) {
          st.place(t, u);
          if (sea && !(act.noMirror && act.noMirror(t))) {
            const nf = R._nodes && R._nodes.nodeFrame;
            if (nf && nf.update) nf.update();
            const tm = R.toneMapping,
              V = scene.children.map((c) => c.visible),
              sh = sun.castShadow;
            R.toneMapping = NoToneMapping;
            U.oa.value = 1;
            scene.children.forEach((c) => {
              if (!c.isLight && !c.userData.mirror) c.visible = false;
            });
            R.setRenderTarget(sea.rt);
            R.setClearColor(0x000000, 0);
            R.clear();
            R.render(scene, mir);
            scene.children.forEach((c, i) => {
              c.visible = V[i];
            });
            R.setRenderTarget(null);
            R.toneMapping = tm;
            U.mirror.value = 1;
            U.oa.value = 0;
          } else U.mirror.value = 0;
          if (aaa) aaa.sync(W, H, U.key.value);
          post.render();
        },
        dispose() {
          try {
            C.men.dispose();
            env.dispose();
            if (sea) sea.dispose();
            T.sky.dispose();
            scene.traverse((o) => {
              if (o.isMesh && !o.geometry.userData.pivot) o.geometry.dispose();
              if (o.material && o.material.dispose) o.material.dispose();
              if (o.isInstancedMesh) o.dispose();
            });
            post.dispose && post.dispose();
            bl.dispose && bl.dispose();
            PL.dispose && PL.dispose();
            aaa && aaa.dispose();
          } catch (e) {}
        },
      };
    st.size();
    return st;
  }
  size(W, H);
  return {
    name: gpu ? 'WebGPU' : 'WebGL2',
    canvas,
    renderer: R,
    size,
    get lost() {
      return lost;
    },
    get stage() {
      return S;
    },
    get kind() {
      return S ? S.kind : '';
    },
    /* 장면을 세운다. 앞 장면은 치운다 */
    prepare(kind) {
      if (S && S.kind === kind) return Promise.resolve();
      if (busy && busy.kind === kind) return busy;
      const p = common()
        .then(() => stage(kind))
        .then(async (s) => {
          const old = S;
          S = s;
          if (old) old.dispose();
          s.render(0.5, 0.1);
          if (gpu && R.backend.device && R.backend.device.queue.onSubmittedWorkDone)
            await R.backend.device.queue.onSubmittedWorkDone();
        })
        .finally(() => {
          if (busy === p) busy = null;
        });
      p.kind = kind;
      busy = p;
      return p;
    },
    render(kind, t, u) {
      if (lost || !S || S.kind !== kind) return false;
      S.render(t, u);
      return !lost;
    },
    dispose() {
      lost = true;
      try {
        if (S) S.dispose();
        Object.values(TX).forEach((t) => t.dispose());
        R.dispose();
      } catch (e) {}
      S = null;
    },
  };
}
