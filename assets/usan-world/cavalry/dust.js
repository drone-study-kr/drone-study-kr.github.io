// 발굽 먼지와 흙덩이. 발 디딤과 차고 나갈 때를 구분한다. 입자는 시각으로 직접 복원하며 한 버퍼를 재사용한다(되감아도 같은 먼지).
import { rnd, ss } from './math.js';
// hits: hoofTracks 가 찾은 디딤 목록, cap: 한 번에 그리는 수, burst: 디딤 하나가 일으키는 수
export function makeDust({ hits, sun, ground, cap = 760, burst = 18, life = 2.5, shade }) {
  const buf = shade.dust({ cap, sun }), { pos, data, lift } = buf, R = rnd(31);
  for (const step of hits) {
    step.seeds = Array.from({length: burst}, () => [R(), R(), R(), R()]);
    step.y = ground(step.x, step.z);
  }
  const o = buf.object;
  o.frustumCulled = false;
  o.renderOrder = 4;
  o.userData.tick = (t, px) => {
    buf.px.value = px;
    let count = 0;
    for (let j = hits.length - 1; j >= 0 && count < cap; j--) {
      const hit = hits[j];
      if (hit.start > t) continue;
      if (t - hit.start > life + .7) break;
      const power = ss(1.0, 7.5, hit.v) * .66 + .34;
      const c = Math.cos(hit.h), s = Math.sin(hit.h);
      for (let i = 0; i < burst && count < cap; ++i) {
        const [a,b,d,e] = hit.seeds[i], grit = i >= burst * .55;
        // 디딜 때는 낮게 사방으로, 차고 나갈 때는 뒤로 길게.
        const kick = i % 3 > 0, age = t - (kick ? hit.end : hit.start);
        const u = age / ((grit ? .9 : life) * (.50 + .50 * a));
        if (age < 0 || u >= 1) continue;
        const spread = (b - .5) * (.16 + (1 - Math.exp(-age * 5)) * (kick ? .55 : .95) + age * .42);
        const back = power * ((kick ? .10 : -.12) + d * (kick ? 1 : .35)) * (grit ? 3.1 * age : 1.25 * (1 - Math.exp(-age * 3.2)));
        const x = hit.x + c * spread - s * back - (grit ? 0 : age * .46);
        const z = hit.z - s * spread - c * back + (grit ? 0 : age * .24);
        const height = grit ? .02 + (.9 + 2.5 * e) * age * power - 4.9 * age * age
          : .05 + (1 - Math.exp(-age * 1.7)) * (.10 + e * e * 1.05) * power;
        if (height < 0) continue;
        const size = grit ? .016 + d * d * .046 : (.34 + (1 - (1 - u) ** 2) * 1.95) * (.66 + .62 * e) * (.62 + .46 * power);
        const alpha = grit ? .96 : .80 * power * ss(0,.05,age) * (1 - u) ** 1.55;
        pos.setXYZ(count, x, hit.y + height, z);
        lift.setX(count, height);
        data.setXYZW(count++, size, alpha, d, grit ? 1 : 0);
      }
    }
    buf.flush(count);
  };
  return o;
}
