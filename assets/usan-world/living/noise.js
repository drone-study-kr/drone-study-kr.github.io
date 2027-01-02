// 함께 쓰는 무늬 그림 한 장. 이어 붙여도 이음매가 없다. R 큰 얼룩 · G 다른 얼룩 · B 갈라진 골(0 이 골) · A 잔 알갱이
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export function noiseData(S) {
  const d = new Uint8Array(S * S * 4), lat = (seed, P) => { const R = rnd(seed), a = new Float32Array(P * P); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
  const add = (out, seed, P, amp, ridge) => { const a = lat(seed, P), q = P / S; for (let y = 0; y < S; y++) { const v = y * q, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f), j0 = (j % P) * P, j1 = ((j + 1) % P) * P; for (let x = 0; x < S; x++) { const u = x * q, i = Math.floor(u), g = u - i, fx = g * g * (3 - 2 * g), i0 = i % P, i1 = (i + 1) % P, n = (a[j0 + i0] * (1 - fx) + a[j0 + i1] * fx) * (1 - fy) + (a[j1 + i0] * (1 - fx) + a[j1 + i1] * fx) * fy; out[y * S + x] += amp * (ridge ? Math.min(1, Math.abs(n * 2 - 1) * 1.9) : n); } } };
  [[11, 4, 0], [47, 5, 0], [83, 6, 1], [131, 32, 0]].forEach(([seed, P, ridge], c) => {
    const o = new Float32Array(S * S); let A = 0; for (let k = 0, amp = 1, p = P; k < 5 && p <= S / 2; k++, p *= 2, amp *= .52) { add(o, seed + k * 7, p, amp, ridge); A += amp; }
    let lo = 9, hi = -9; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < o.length; i++) d[i * 4 + c] = Math.round((o[i] - lo) / (hi - lo) * 255);
  });
  return d;
}
export function noiseTexture(T, S) {
  const t = new T.DataTexture(noiseData(S), S, S, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// 땅 높이 그림: 알갱이가 땅에 묻히거나 뜨지 않게 정점 셰이더가 읽는다. 한 변 2·half(m)
export function groundTexture(T, height, { x = 0, z = 0, half = 90 }, S) {
  const a = new Uint16Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const h = height(x + ((i + .5) / S * 2 - 1) * half, z + ((j + .5) / S * 2 - 1) * half), k = (j * S + i) * 4; a[k] = T.DataUtils.toHalfFloat(Number.isFinite(h) ? h : 0); a[k + 3] = T.DataUtils.toHalfFloat(1); }
  const t = new T.DataTexture(a, S, S, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
