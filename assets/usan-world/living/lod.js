// 기기별 자동 LOD. 처음 단계는 기기를 보고 고르고, 달리는 동안에는 프레임 시간을 보고 세기만 바꾼다.
// 셰이더를 다시 만들지 않는다: 단계(tier)는 시작할 때 한 번, 세기(level)는 uniform 과 그리는 개수로만 바꾼다.
//   detail 0 색만 · 1 색 + 무늬 한 겹 더 · 2 요철까지   air 2 먼 공기 둘 · 3 세 층   drift 떠다니는 해무 무늬   motes 알갱이 수   noise 무늬 그림 한 변   rocks 바위 수
export const TIERS = {
  lite:   { detail: 0, air: 2, drift: 0, motes: 70,   noise: 128, map: 64,  rocks: 0,   ms: 33.4 },
  mobile: { detail: 1, air: 3, drift: 0, motes: 190,  noise: 128, map: 64,  rocks: 70,  ms: 33.4 },
  high:   { detail: 2, air: 3, drift: 1, motes: 900,  noise: 256, map: 128, rocks: 260, ms: 16.7 },
  ultra:  { detail: 2, air: 3, drift: 1, motes: 1600, noise: 256, map: 160, rocks: 420, ms: 16.7 },
};
// 달리는 중의 세기. motes 는 그리는 몫, near 는 잔무늬를 그리는 거리의 배수
export const LEVELS = [{ motes: 1, near: 1, drift: 1 }, { motes: .55, near: .6, drift: 1 }, { motes: .28, near: .35, drift: 0 }, { motes: .12, near: 0, drift: 0 }];

// 기기 정보 읽기. 시험에서는 값을 직접 준다
export function readDevice(w = globalThis) {
  const n = w.navigator || {}, s = w.screen || {}, side = Math.min(s.width || 9999, s.height || 9999);
  return { mobile: side < 620 || /Android|iPhone|iPad|Mobile/i.test(n.userAgent || '') || (/Mac/.test(n.platform || '') && n.maxTouchPoints > 1), cores: n.hardwareConcurrency || 0, memory: n.deviceMemory || 0, saveData: !!(n.connection && n.connection.saveData), calm: !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) };
}
// gpuName 은 WEBGL_debug_renderer_info 의 이름(없으면 빈 글), webgpu 는 지금 WebGPU 로 그리는지
export function pickTier(d, { gpuName = '', webgpu = false } = {}) {
  const weak = (d.memory && d.memory <= 3) || (d.cores && d.cores <= 4) || d.saveData || /Adreno \(TM\) [3-5]\d\d|Mali-(4|T|G3|G5[0-2])|PowerVR (Rogue )?G[EX]?[68]|Apple A(9|1[01])\b/i.test(gpuName);
  if (d.mobile) return weak ? 'lite' : 'mobile';
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpuName) || (d.cores && d.cores <= 2)) return 'mobile';
  return webgpu ? 'ultra' : 'high';
}
export function gpuName(renderer) { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } }

/* 프레임 시간의 중앙값(40장)이 목표의 1.25배를 두 번 넘으면 한 단계 내리고, 0.8배 아래로 12초를 버티면 한 단계 올린다.
   올렸다가 다시 느려지면 그 위로는 다시 올리지 않는다(오르내리며 깜빡이지 않게) */
export class Governor {
  constructor(target, { onChange = null, fixed = null } = {}) { this.target = target; this.level = fixed == null ? 0 : fixed; this.fixed = fixed != null; this.onChange = onChange; this.buf = []; this.slow = 0; this.good = 0; this.floor = 0; this.median = 0; }
  push(ms) {
    if (this.fixed || !(ms > 0) || ms > 400) return false;      // 화면을 벗어났다 돌아온 긴 틈은 세지 않는다
    this.buf.push(ms); if (this.buf.length < 40) return false;
    const s = this.buf.sort((a, b) => a - b), m = this.median = s[20], sum = s.reduce((a, b) => a + b, 0); this.buf = [];
    if (m > this.target * 1.25) { this.good = 0; if (++this.slow >= 2 && this.level < LEVELS.length - 1) { this.slow = 0; if (this.rose) this.floor = this.level + 1; this.rose = false; return this.to(this.level + 1); } }
    else { this.slow = 0; this.good = m < this.target * 1.05 ? this.good + sum : 0; if (this.good > 12000 && this.level > this.floor) { this.good = 0; this.rose = true; return this.to(this.level - 1); } }
    return false;
  }
  to(n) { this.level = n; if (this.onChange) this.onChange(n, LEVELS[n]); return true; }
}
