// Run in the paused demo with await import("./landing/check.js").then(m => m.check())
export const check = () => {
  const { engine: e, stageTime } = landing,
    { C } = e.stage,
    { cast } = C.men;
  const bodies = new Set(),
    states = new Set(),
    faces = new Set(),
    wet = new Set(),
    width = new Set(),
    r = { maxMm: 0, shock: 0 };
  const at = (f) => e.stage.place(stageTime(f), f);
  let count = 0;
  for (let n = 0; n <= 720; n++) {
    const f = 18 + n / 60;
    at(f);
    for (const a of cast) {
      const { agent, info, d, actor } = a;
      bodies.add([d.shoulder, d.build, d.height].join());
      states.add(a.state);
      faces.add([d.face, d.tone, d.eye, d.nose, d.brow, d.beard].join());
      wet.add(d.weather.wet);
      width.add(d.shoulder);
      r.shock = Math.max(r.shock, a.shock);
      const point = (p, v) => v.map((_, i) => p.p[i] + p.x[i] * v[0] + p.y[i] * v[1] + p.z[i] * v[2]);
      const gap = (k, v, target) => {
        const p = point(info.hand[k], v),
          q = point(info.prop, target),
          dist = Math.hypot(...p.map((x, i) => x - q[i])) * d.height * 1000;
        if (!Number.isFinite(dist)) throw Error('Invalid pose');
        if (dist > r.maxMm) {
          r.maxMm = dist;
          r.at = [f, k, a.state, a.mesh.name, agent.A[60]];
        }
        count++;
      };
      if (agent.A[61] < 0.5) {
        gap('R', actor.grips.ce, [0, 0, 0]);
        if (agent.A[60] > 0.999) gap('L', actor.grips.ce2, actor.grips.prop.g2.p);
      }
    }
  }
  const snap = () => cast.map((a) => Array.from(a.mesh.skeleton.boneMatrices));
  at(23.5);
  const pose = snap();
  at(29);
  at(23.5);
  const rewind = JSON.stringify(pose) === JSON.stringify(snap());
  landing.draw(landing.time);
  if (
    !rewind ||
    states.size !== 7 ||
    faces.size !== 16 ||
    wet.size !== 16 ||
    bodies.size !== 16 ||
    r.maxMm > 0.05 ||
    r.shock < 0.5
  )
    throw Error('Landing regression ' + JSON.stringify(r));
  return {
    ...r,
    bodies: bodies.size,
    states: [...states],
    count,
    faces: faces.size,
    wet: wet.size,
    width: width.size,
    rewind,
  };
};
