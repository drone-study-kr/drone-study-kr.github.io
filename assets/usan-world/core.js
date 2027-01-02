/* 우산노트 · USAN_WORLD 공통 코어 v1.0.0 (2027-01-01) — 설계는 docs/USAN_WORLD_SPEC.md
   · 코어 1개 + 갈아 끼우는 팩. 페이지는 이 파일과 무대 파일(stages/map.js 또는 stages/film.js)만 부르고, 팩과 three.js 는 그 장면이 필요할 때 처음 한 번 내려받는다
   · three.js 는 vendor/three-r188/ 한 벌뿐이다. three('webgl') 과 three('webgpu') 는 같은 three-core.js 를 나눠 쓴다
   · 그래픽: WebGPU 를 먼저 살피고 안 되면 WebGL2, 그것도 안 되면 약속이 깨지고(reject) 부른 쪽이 원래 화면을 그대로 쓴다.
     WebGPU 는 팩이 webgpu:true 로 '두 쪽 그림을 모두 확인했다'고 적은 때만 쓴다. 적지 않은 팩은 WebGL2 로 그린다
   · 언제 어느 팩을 부르는지는 fx_bindings.json 에만 적는다. 코어와 팩에는 편 이름·장면 번호를 적지 않는다
   · 이 파일을 부르는 주소의 ?v= 값이 팩·무대 자료·fx_bindings.json 에도 그대로 붙는다. 무엇을 고치든 부르는 쪽의 ?v= 를 올린다

   새 팩 꽂기: packs/<id>.js 를 만들고(packs/_template.js 를 베낀다) register() 한 번, fx_bindings.json 에 한 줄
     USAN_WORLD.register({ id, version, kinds:[…], webgpu:false, surface:'root'|'own', create(ctx, spec, host) → 팩 하나(또는 Promise) })
       ctx   { THREE(root 일 때), base, ver, calm, three(종류), part(이름), gpu(조건), texture(주소, 색 여부) }
       spec  { kind, ll:[경도, 위도], seed, dur, params }
       root  코어가 캔버스·렌더러·카메라·해와 하늘빛을 맡는다 → { root, update(frame), camera(frame), query, state(), dispose() }
       own   팩이 캔버스까지 맡는다(ocean) → { name, canvas, update(frame), size(w, h, dpr), dispose(), state(), query }
       frame { t 초, dt 흐른 초, u 0~1, year, env, cam 'normal'|'fpv', quality, calm }
   쓰기: USAN_WORLD.open(연결 한 줄, { fresh, w, h, dpr, force }) → Promise<무대>. cancel() 로 준비 중에도 그만둘 수 있다 */
(function () {
'use strict';
var D = document, W = window, ME = D.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0], REV = '188';
var MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), CALM = matchMedia('(prefers-reduced-motion: reduce)');
var packs = {}, parts = {}, wait = {}, threes = {}, views = [], table = null;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function late(p, ms) { var h; return Promise.race([p, new Promise(function (_, no) { h = setTimeout(function () { no(new Error('late')); }, ms); })]).finally(function () { clearTimeout(h); }); }

/* ═ 1. 내려받기 ═ 실패하면 지워 두어 다음에 다시 받을 수 있다 */
function script(path) {
  return wait[path] || (wait[path] = new Promise(function (ok, no) { var s = D.createElement('script'); s.src = BASE + path + VER; s.onload = ok; s.onerror = function () { s.remove(); delete wait[path]; no(new Error(path)); }; D.head.appendChild(s); }));
}
function register(p) { if (!p || !/^[a-z][a-z0-9-]*$/.test(p.id || '') || typeof p.create !== 'function') throw new Error('USAN_WORLD.register: id 와 create 가 있어야 합니다'); if (packs[p.id]) throw new Error('USAN_WORLD.register: 같은 이름의 팩이 이미 있습니다 - ' + p.id); packs[p.id] = p; }
function pack(id) { return packs[id] ? Promise.resolve(packs[id]) : script('packs/' + id + '.js').then(function () { if (!packs[id]) throw new Error('pack ' + id); return packs[id]; }); }
/* 팩의 큰 조각: part('ocean/map', 만드는 함수) 로 내놓고, ctx.part('ocean/map') 으로 받는다. 전역 이름을 쓰지 않으므로 서로 부딪치지 않는다 */
function part(name, make) { if (make) { parts[name] = make; return; } return parts[name] ? Promise.resolve(parts[name]) : script('packs/' + name + '.js').then(function () { if (!parts[name]) throw new Error('part ' + name); return parts[name]; }); }
function three(kind) {
  kind = kind === 'webgpu' ? 'webgpu' : 'webgl';
  return threes[kind] || (threes[kind] = import(BASE + 'vendor/three-r188/' + (kind === 'webgpu' ? 'three-webgpu.js' : 'three.js')).then(function (T) { if (T.REVISION !== REV) throw new Error('three r' + T.REVISION); return T; }).catch(function (e) { delete threes[kind]; throw e; }));
}

/* ═ 2. WebGPU 살피기 ═ 쓸 만하면 어댑터를 주고, 아니면 깨진다. 소프트웨어 어댑터, 메모리 4GB 이하 휴대폰(memory), 코어가 적은 기기(cores), 한도가 작은 칩은 쓰지 않는다 */
function gpu(o) {
  o = o || {}; if (!navigator.gpu) return Promise.reject(new Error('none'));
  return late(navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), 4000).then(function (a) {
    if (!a) throw new Error('adapter'); var i = a.info || {}, soft = a.isFallbackAdapter || i.isFallbackAdapter || /swiftshader|llvmpipe|warp|basic render/i.test(i.architecture + ' ' + i.description);
    if (!o.force && (soft || a.limits.maxTextureDimension2D < 8192 || o.memory && MOBILE && navigator.deviceMemory && navigator.deviceMemory <= o.memory || o.cores && (navigator.hardwareConcurrency || 8) < o.cores)) throw new Error('low');
    return a;
  });
}
/* 빈 그림 거르기: 그린 화면을 작게 읽어 밝기와 변화를 본다. 그린 바로 그 순간에 부른다 */
function alive(cv, spread) {
  var c = D.createElement('canvas'), x, d, m = 0, v = 0, n, i; c.width = 32; c.height = 18; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, 32, 18); d = x.getImageData(0, 0, 32, 18).data; n = d.length / 4;
  for (i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; m /= n * 3; for (i = 0; i < d.length; i += 4) v += Math.abs((d[i] + d[i + 1] + d[i + 2]) / 3 - m);
  return m > 6 && m < 246 && v / n > (spread == null ? 2 : spread);
}

/* ═ 3. 음성 시계 ═ 해설이 나오는 동안에는 음성이 기준이다. 음성 시각은 기기에 따라 띄엄띄엄 바뀌므로 사이를 이어 주고, 벌어지면 바로 맞춘다 */
function audioClock() {
  var last = null; return { stop: function () { last = null; }, read: function (a, ms) { var c = a.currentTime, t = last == null ? c : last + ms / 1000 * (a.playbackRate || 1); return last = Math.abs(t - c) > .25 * Math.max(1, (a.playbackRate || 1) / 2) || a.readyState < 3 || a.seeking ? c : t + (c - t) * .12; } };
}

/* ═ 4. 공용 무대 ═ surface:'root' 팩이 쓴다. 캔버스·깊이·렌더러 한 벌, 배율 1.5 이하, 느리면 배율부터 낮춘다 */
var STEP = [1.5, 1.25, 1, .75];
function light(T, scene) {
  var sun = new T.DirectionalLight(0xffffff, 2.6), sky = new T.HemisphereLight(0xbfd4ea, 0x4a4338, 1); scene.add(sun, sun.target, sky);
  return function (e) { e = e || {}; var s = e.sun || [-.5, .7, .5]; sun.position.set(s[0] * 100, s[1] * 100, s[2] * 100); sun.color.set(e.sunColor || 0xfff1dc); sun.intensity = e.sunPower == null ? 2.6 : e.sunPower; sky.color.set(e.sky || 0xbfd4ea); sky.groundColor.set(e.ground || 0x4a4338); sky.intensity = e.skyPower == null ? 1 : e.skyPower; };
}
function stage(p, ctx, spec, host, closed) {
  var kinds = host.force ? [host.force] : p.webgpu ? ['webgpu', 'webgl'] : ['webgl'];
  function boot(kind) {
    var me = { name: '', onlost: null, pack: p.id }, T, R, scene, cam, lamp, X, dead = false, cw = 2, ch = 2, ratio = 1, level = 0, slow = 0, n = 0;
    function lost() { if (!dead && me.onlost) me.onlost(me.name); }
    function fit() { var r = Math.min(ratio, STEP[level]); R.setPixelRatio(r); R.setSize(cw, ch, false); cam.aspect = cw / ch; cam.updateProjectionMatrix(); }
    function look(f) { var c = X.camera && X.camera(f); if (!c) return; cam.fov = c.fov || 40; cam.position.set(c.pos[0], c.pos[1], c.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(c.look[0], c.look[1], c.look[2]); if (c.roll && !f.calm) cam.rotateZ(c.roll); cam.updateProjectionMatrix(); }
    me.size = function (w, h, dpr) { w = Math.max(2, w); h = Math.max(2, h); dpr = Math.min(dpr || 1, 1.5); if (w === cw && h === ch && dpr === ratio) return false; cw = w; ch = h; ratio = dpr; fit(); return true; };
    me.update = function (f) { if (dead) return; f = Object.assign({ t: 0, dt: 0, u: 0, cam: 'normal', quality: level, calm: CALM.matches }, f); lamp(f.env); X.update(f); look(f); R.render(scene, cam); };
    me.pace = function (ms) { n++; slow += ((ms > 42 ? 1 : 0) - slow) * .06; if (n > 30 && slow > .7) { n = 0; slow = 0; if (level < 3) { level++; fit(); } else if (ms > 180) return false; } return true; };
    me.state = function () { return Object.assign({ name: me.name, level: level, w: me.canvas.width, h: me.canvas.height }, X && X.state ? X.state() : {}); };
    me.dispose = function () { if (dead) return; dead = true; if (X && X.dispose) X.dispose(); if (scene) scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(function (m) { m.dispose(); }); }); if (R) { R.dispose(); if (R.forceContextLoss) R.forceContextLoss(); } };
    return (kind === 'webgpu' ? gpu({ force: host.force === 'webgpu', memory: 4, cores: 4 }) : Promise.resolve()).then(function () { return three(kind); }).then(function (t) {
      if (closed()) throw new Error('closed'); T = t; me.canvas = host.fresh(); var o = { canvas: me.canvas, antialias: true, alpha: !!host.alpha, powerPreference: 'high-performance' };
      R = kind === 'webgpu' ? new T.WebGPURenderer(o) : new T.WebGLRenderer(o); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping;
      me.canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost(); }); if (kind === 'webgpu') { var was = R.onDeviceLost; R.onDeviceLost = function (i) { try { was.call(R, i); } catch (e) {} lost(); }; }
      return kind === 'webgpu' ? late(R.init(), 15000) : null;
    }).then(function () {
      if (kind === 'webgpu' && !R.backend.isWebGPUBackend) throw new Error('backend'); scene = new T.Scene(); cam = new T.PerspectiveCamera(40, 1, .1, 20000); lamp = light(T, scene); return p.create(Object.assign({}, ctx, { THREE: T, renderer: R, scene: scene }), spec, host);
    }).then(function (x) {
      X = x; if (closed()) throw new Error('closed'); scene.add(X.root); me.query = X.query || {}; me.name = kind === 'webgpu' ? 'WebGPU' : 'WebGL2'; if (!me.size(host.w, host.h, host.dpr)) fit();
      me.update({ u: .5, t: (spec.dur || 2) / 2 }); if (!alive(me.canvas, .5)) throw new Error('blank'); return me;
    }).catch(function (e) { me.dispose(); throw e; });
  }
  return kinds.reduce(function (was, k) { return was.catch(function (e) { if (e && e.message === 'closed') throw e; return boot(k); }); }, Promise.reject(new Error('start')));
}

/* ═ 5. 열기 ═ */
function open(bind, host) {
  var off = false, ends = [], got = null, job;
  function closed() { return off; }
  job = pack(bind.pack).then(function (p) {
    if (off) throw new Error('closed'); if (p.kinds.indexOf(bind.kind) < 0) throw new Error(bind.pack + '/' + bind.kind);
    var spec = { kind: bind.kind, ll: bind.ll, seed: bind.seed || 1, dur: bind.dur, params: bind.params || {} };
    var ctx = { base: BASE + 'packs/' + p.id + '/', ver: VER, calm: CALM.matches, mobile: MOBILE, three: three, part: part, gpu: gpu, onclose: function (f) { ends.push(f); },
      texture: function (T, path, color) { return new T.TextureLoader().loadAsync(new URL(path, BASE + 'packs/' + p.id + '/').href + VER).then(function (x) { if (color) x.colorSpace = T.SRGBColorSpace; return x; }); } };
    return p.surface === 'own' ? p.create(ctx, spec, host) : stage(p, ctx, spec, host, closed);
  }).then(function (v) {
    if (off) { v.dispose(); throw new Error('closed'); } got = v; views.push(v); var end = v.dispose; v.pack = bind.pack; v.kind = bind.kind; v.event = bind.event; v.dispose = function () { var i = views.indexOf(v); if (i >= 0) views.splice(i, 1); return end.apply(v, arguments); }; return v;
  });
  job.cancel = function () { if (off) return; off = true; ends.forEach(function (f) { f(); }); if (got) got.dispose(); };
  return job;
}

/* ═ 6. 사건 ↔ 연출 표 ═ 작품 이름 → 연결 목록. 없는 작품이면 빈 목록, 표를 못 받으면 깨진다 */
function bindings(work) { table = table || fetch(BASE + 'fx_bindings.json' + VER).then(function (r) { if (!r.ok) throw new Error('fx_bindings'); return r.json(); }).catch(function (e) { table = null; throw e; }); return table.then(function (t) { return ((t.works || {})[work] || {}).bindings || []; }); }

W.USAN_WORLD = { version: '1.0.0', three_revision: REV, base: BASE, ver: VER, register: register, pack: pack, part: part, three: three, gpu: gpu, alive: alive, late: late, audioClock: audioClock, open: open, bindings: bindings,
  /* 검사용: 지금 떠 있는 무대, 내려받은 three, 등록된 팩 */
  qa: function () { return { version: '1.0.0', three: Object.keys(threes), packs: Object.keys(packs), views: views.map(function (v) { return Object.assign({ pack: v.pack, kind: v.kind, event: v.event, renderer: v.name }, v.state ? v.state() : {}); }) }; } };
})();
