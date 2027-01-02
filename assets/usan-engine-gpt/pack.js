/* 우산 엔진 GPT판을 USAN_WORLD 팩으로 꽂는 연결부. 코어(usan-world/core.js) 다음에 이 파일을 부르면 open({pack:'cinema-gpt', …}) 로 열린다. 작품 이름은 적지 않는다
   spec.params: { scene 장면 모듈 주소(assets/ 기준), tier 'low'|'medium'|'high', film 촬영(cinematic 단계를 쓸 수 있다), off:[끌 겹], atmos 시간대·날씨 이름(atmos.json), format 'shorts', preset 다른 프리셋으로 바꿔 보기 }
   돌려주는 무대의 engine.on(훅 이름, f) 로 소리 · 단추 모듈을 잇는다(src/hooks.js). 이 엔진은 소리를 내지 않는다
   WebGPU 를 먼저 쓰고 안 되면 같은 셰이더를 WebGL2 로 그린다. 둘 다 안 되면 약속이 깨지고 부른 쪽이 원래 화면을 그대로 쓴다 */
(function () {
  var ME = new URL('.', document.currentScript.src).href;
  USAN_WORLD.register({
    id: 'cinema-gpt', version: '1.0', kinds: ['scene'], webgpu: true, surface: 'own',
    create: function (ctx, spec, host) {
      var base = new URL('../', ME).href, ver = ctx.ver, P = spec.params, me = { name: '', onlost: null, query: {} }, E = null, dead = false, off = false; ctx.onclose(function () { off = true; });
      function boot(gl) {
        return import(ME + 'usan-engine-gpt.js' + ver).then(function (m) { if (off) throw new Error('closed'); me.canvas = host.fresh(); return m.create(me.canvas, { base: base, ver: ver, tier: P.tier, film: P.film, webgl: gl, off: P.off, atmos: P.atmos, format: P.format, calm: ctx.calm, w: host.w, h: host.h, worker: ME + 'deps/characters-aaa/src/worker.js', onlost: function () { if (!dead && me.onlost) me.onlost(me.name); } }); })
          .then(function (e) { E = e; if (host.hooks) Object.keys(host.hooks).forEach(function (k) { e.on(k, host.hooks[k]); }); return import(new URL(P.scene, base).href + ver); })
          .then(function (s) { if (off) throw new Error('closed'); var D = Object.assign({}, s.default); if (P.preset) D.preset = P.preset; if (P.look) D.look = Object.assign({}, D.look, P.look); return E.open(D); })
          .then(function () { me.name = E.name; me.engine = E; me.on = E.on; return me; }).catch(function (e) { if (E) E.dispose(); E = null; throw e; });
      }
      var want = host.force === 'webgl' ? Promise.reject(new Error('webgl')) : ctx.gpu({ force: host.force === 'webgpu', memory: 4, cores: 4 });
      me.size = function (w, h) { if (E) E.size(w, h); }; me.update = function (f) { if (E) E.render(f.t, f.dt); }; me.pace = function (ms) { if (E) E.pace(ms); return true; }; me.state = function () { return E ? { name: me.name, tier: E.tier, scale: E.scale } : {}; }; me.dispose = function () { dead = true; if (E) E.dispose(); E = null; };
      return want.then(function () { return boot(false); }, function () { return boot(true); }).catch(function (e) { if (e.message === 'closed' || host.force) throw e; return boot(true); });
    }
  });
})();
