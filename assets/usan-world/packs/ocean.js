/* 우산노트 · USAN_WORLD 바다 팩 v1.0 (2027-01-01)
   예전의 assets/ocean/(지도)과 assets/ocean-engine/(영상)을 합친 팩. 이름이 같던 window.USN_OCEAN 두 개는 없어졌다
   · 두 화면의 그림을 1픽셀도 바꾸지 않으려고 그리는 방법 두 가지를 팩 안에 그대로 둔다. 부르는 법은 하나다
       host.view 'map'   ocean/map.js  three 없이 직접 그리는 가벼운 바다. 종류 8가지, 배 1~4척
       host.view 'film'  ocean/film.js three r188(코어의 것)으로 그리는 바다. storm · sunset 두 장면을 한 캔버스에서 바꿔 가며 그리고, storm 에는 FPV 6초가 있다
   · params: ships 배의 수, sky 하늘만 바꾸기('dawn'|'noon'|'sunset'|'night'), gulls 갈매기 수, fpv FPV 를 쓸 수 있는 장면
   · query.waterAt(x, z[, 초]) 물 높이(m) · 번개는 1초 3회 이하 · 배는 바다에만(M01) */
USAN_WORLD.register({
  id: 'ocean', version: '1.0', surface: 'own', webgpu: true, kinds: ['storm', 'daystorm', 'sunset', 'dawn', 'calm', 'night', 'harbor'],
  /* 다음 장면이 시작하자마자 바다가 나오는 곳을 위해 지도용 파일만 미리 받아 둔다 */
  ready: function (core) { return core.part('ocean/map-shaders').then(function () { return core.part('ocean/map'); }); },
  ahead: function (core, b) { var v = core.ver; return this.ready(core).then(function () { return fetch(core.base + 'packs/ocean/galleon-' + (/storm/.test(b.kind) ? 'storm' : 'fair') + '.bin' + v); }); },
  create: function (ctx, spec, host) {
    var P = spec.params, self = this;
    if (host.view === 'film') {
      var NAME = { storm: 'storm', sunset: 'dusk' }, list = (host.kinds || [spec.kind]).map(function (k) { if (!NAME[k]) throw new Error('ocean/film/' + k); return NAME[k]; });
      return Promise.all([ctx.part('ocean/film'), ctx.three('webgpu')]).then(function (r) {
        self.film = self.film || r[0](ctx, r[1]);
        return self.film.create(host.canvas, { webgl: host.webgl, w: host.w, h: host.h, lite: host.lite, onlost: host.onlost, kinds: list });
      }).then(function (e) { var draw = e.render, warm = e.warm; e.warm = function (k) { return warm(NAME[k]); }; e.update = function (f) { return draw(NAME[f.kind || spec.kind], f.t, f.u, f.cam === 'fpv'); }; e.query = { waterAt: e.heightAt, fpv: e.fpv }; return e; });
    }
    var MOOD = { calm: 'noon' }, job = null, off = false; ctx.onclose(function () { off = true; if (job) job.cancel(); });
    return ctx.part('ocean/map-shaders').then(function (s) { return ctx.part('ocean/map').then(function (m) { self.map = self.map || m(ctx, s()); }); }).then(function () {
      if (off) throw new Error('closed');
      job = self.map.open({ mood: MOOD[spec.kind] || spec.kind, sky: P.sky, gulls: P.gulls || 0, fx: true, ships: P.ships, seed: spec.seed, force: host.force, w: host.w, h: host.h, dpr: host.dpr, fresh: host.fresh });
      return job;
    });
  }
});
