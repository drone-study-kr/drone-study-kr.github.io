/* 새 팩의 본보기. packs/<id>.js 로 베껴 id·kinds·create 를 바꾸고 fx_bindings.json 에 한 줄을 더하면 끝난다. 코어와 다른 팩은 고치지 않는다
   지킬 것: 같은 spec·frame 이면 같은 그림(자기 시계, Math.random 금지) · 자기 캔버스와 three 사본 금지 · WebGPU 에서도 그림을 확인한 뒤에만 webgpu:true */
USAN_WORLD.register({
  id: 'template', version: '0.1', kinds: ['cube'], webgpu: false, surface: 'root',
  create: function (ctx, spec) {
    var T = ctx.THREE, root = new T.Group(), n = spec.params.count || 3, box = new T.BoxGeometry(1, 1, 1), list = [], i, m;
    for (i = 0; i < n; i++) { m = new T.Mesh(box, new T.MeshStandardMaterial({ color: spec.params.color || 0xb98a4a, roughness: .7 })); m.position.x = (i - (n - 1) / 2) * 1.6; root.add(m); list.push(m); }
    return {
      root: root,
      update: function (f) { list.forEach(function (m, i) { m.rotation.y = f.t * .6 + i + spec.seed; m.position.y = Math.sin(f.u * Math.PI) * .6; }); },
      camera: function (f) { return f.cam === 'fpv' ? { pos: [0, .8, 4 - 2 * f.u], look: [0, 0, 0], roll: f.u * Math.PI * 2, fov: 70 } : { pos: [0, 2.4, 7], look: [0, .3, 0], fov: 36 }; },
      query: {}, state: function () { return { count: n }; }, dispose: function () {}
    };
  }
});
