// 시범 장면이 함께 쓰는 것: 저장소에 이미 있는 모형을 읽고, 천·풀·소나무처럼 가벼운 것은 셈으로 만든다. 새 그림 파일은 없다
const A = new URL('../../../', import.meta.url).href;      // assets/
export const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
// 여러 물체가 나눠 쓰는 재질에 덮개를 한 번만 붙이려고 재질만 담는 빈 묶음
export const hold = (T, ...ms) => { const g = new T.Group(); ms.forEach(m => g.add(new T.Mesh(new T.BufferGeometry(), m))); return g; };
const bin = async u => { const r = await fetch(A + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); };
// korea-3d-hub.html 의 재질표 그대로: 그림, 거칠기, 금속, 색, 요철
const HUB = { masonry: ['masonry', .9, 0, '#fff6e6', 1], r_pale: ['r_pale', .86, 0, '#fbf6ea', .8], r_block: ['r_granite', .9, 0, '#d9d2c4', 1], earth: ['earth', 1, 0, '#d8cdbb', 1], grass: ['grass', 1, 0, '#d8d2b4', 1], r_plank: ['r_plank', .75, 0, '#ffffff', 1], r_fence: ['r_fence', .75, 0, '#ffffff', 1], giwa: ['giwa', .62, 0, '#dfe3ea', 1], wall: ['wall', .75, 0, '#ffffff', 1], paint: [0, .55, 0, '#8c3524'], dark: [0, 1, 0, '#0b0908'] };

export function kit(T) {
  const tex = {}, load = new T.TextureLoader(), img = (n, color) => tex[n] ||= load.loadAsync(A + '3d-lite/hub/tex/' + n + '.webp').then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = T.SRGBColorSpace; return t; });
  const K = {
    async stone(name, o = {}) { const [t, r, m, c, ns] = HUB[name], p = { color: c, roughness: r, metalness: m, ...o }; if (t) [p.map, p.normalMap] = await Promise.all([img(t, true), img(t + '_n')]); const x = new T.MeshStandardMaterial(p); if (t) x.normalScale.set(ns, ns); return x; },
    // 성문 누각(3d-lite). 바닥 흙판은 빼고 땅 위에 바로 세운다
    async hub(name, scale, skip = ['earth_g', 'grass_g']) {
      const b = await bin('3d-lite/hub/models/' + name + '.bin'), l = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))); let at = 4 + l; const take = (X, n) => { const a = new X(b, at, n); at += a.byteLength; return a; }, g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(take(Int16Array, H.n * 4), 4, true)); g.setAttribute('normal', new T.BufferAttribute(take(Int8Array, H.n * 4), 4, true)); const q = take(Int16Array, H.n * 2), uv = new Float32Array(q.length); for (let i = 0; i < q.length; i++) uv[i] = q[i] / 32767 * H.us; g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(take(Uint8Array, H.n * 4), 4, true)); g.setIndex(new T.BufferAttribute(take(H.w === 4 ? Uint32Array : Uint16Array, H.i), 1));
      const M = [], G = H.g.filter(x => !skip.includes(x[0])); G.forEach(([, o, c], i) => g.addGroup(o, c, i)); for (const [n] of G) M.push(await K.stone(n, { vertexColors: true, side: T.DoubleSide })); const m = new T.Mesh(g, M); m.scale.setScalar(H.ps * scale); m.castShadow = m.receiveShadow = true; return m;
    },
    // 범선(바다 팩). 깃발과 돛의 펄럭임 무게를 wxW 로 넘긴다
    async galleon(kind, scale) {
      const b = await bin('usan-world/packs/ocean/galleon-' + kind + '.bin'), d = new DataView(b), n = d.getUint32(4, true), k = d.getUint32(8, true), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), W = new Float32Array(n), R = new Float32Array(n), rough = { 0: .72, 1: .92, 3: .5, 5: .9, 8: .35, 9: .95, 10: .7, 11: .5, 12: .6, 14: .3, 18: .75 };
      for (let i = 0; i < n; i++) { const o = 16 + i * 16, ao = .35 + .65 * d.getUint8(o + 15) / 255; for (let j = 0; j < 3; j++) { P[i * 3 + j] = d.getInt16(o + j * 2, true) / 32000; N[i * 3 + j] = d.getInt8(o + 8 + j) / 127; C[i * 3 + j] = Math.pow(d.getUint8(o + 12 + j) / 255, 2.2) * ao; } W[i] = d.getInt16(o + 6, true) / 32767; R[i] = rough[d.getInt8(o + 11) / 4] || .7; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('wxW', new T.BufferAttribute(W, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, 16 + n * 16, k), 1));
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .74, side: T.DoubleSide })); m.scale.setScalar(scale); m.castShadow = m.receiveShadow = true; return m;
    },
    // 사람(assets/cine 의 구운 모형). list = [[x, y, z, 도는 각], …]
    async people(name, list, tint) {
      const b = await (K.fig ||= bin('cine/art/figures-hi.bin')), l = new DataView(b).getUint32(0, true), q = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)))[name], o = 4 + l, p = new Int16Array(b, o + q.p, q.n * 3), r = new Int8Array(b, o + q.r, q.n * 3), c = new Uint8Array(b, o + q.c, q.n * 3), P = new Float32Array(q.n * 3), N = new Float32Array(q.n * 3), C = new Float32Array(q.n * 3);
      for (let i = 0; i < q.n; i++) { const e = [0, 1, 2].map(j => c[i * 3 + j] / 255 * 1.2), cloth = e[2] > e[0] * .68; for (let j = 0; j < 3; j++) { P[i * 3 + j] = p[i * 3 + j] / 11000; N[i * 3 + j] = r[i * 3 + j] / 127; C[i * 3 + j] = cloth ? e[j] * tint[j] : e[j] * [.60, .50, .42][j]; } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o + q.i, q.t), 1)); return K.many(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), list);
    },
    // 같은 것을 여러 자리에. 한 줄이 [x, y, z, 도는 각, 배율]
    many(g, m, list, shadow = true) { const o = new T.InstancedMesh(g, m, list.length), M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0); list.forEach(([x, y, z, a = 0, s = 1], i) => o.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(Y, a), new T.Vector3(s, s, s)))); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; return o; },
    tint(o, colors) { const c = new T.Color(); for (let i = 0; i < o.count; i++) o.setColorAt(i, c.set(colors[i % colors.length])); return o; },
    flag(len, h, nx = 20, ny = 7) { return new T.PlaneGeometry(len, h, nx, ny).translate(len / 2, 0, 0); },
    // 어깨를 두르는 망토. 위 끝 1.49m, 등은 -z
    cloak(len = 1.08, nx = 12, ny = 12) { const g = new T.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const a = (U.getX(i) - .5) * 2.7, d = 1 - U.getY(i), top = ss(0, .13, d), r = .085 + .155 * top + .13 * d ** .8 + .012 * Math.sin(U.getX(i) * 34) * d; P.setXYZ(i, -Math.sin(a) * r * 1.14, 1.495 - .055 * top * top - Math.max(0, d - .09) * len, -Math.cos(a) * r * .95 - .01); } /* 위쪽 한 뼘은 어깨를 덮는 깃 */ g.computeVertexNormals(); return g; },
    // 챙 넓은 모자: 눈이 쌓이는 자리를 보여 준다
    hat() { const p = [[.001, .155], [.030, .150], [.085, .115], [.175, .062], [.275, .012], [.282, .0], [.270, -.004], [.17, .035], [.09, .070]].map(([x, y]) => new T.Vector2(x, y)); return new T.LatheGeometry(p, 22).rotateX(-.06).translate(0, 1.665, .012); },
    // 풀 한 포기: 잎 다섯 장
    tuft(seed = 5) { const R = rnd(seed), p = [], n = [], u = [], ix = []; for (let b = 0; b < 6; b++) { const a = b * 1.05 + R() * .7, x = (R() - .5) * .16, z = (R() - .5) * .16, h = .34 + .34 * R(), w = .013 + .010 * R(), ly = .10 + .16 * R(), k = p.length / 3; for (let i = 0; i <= 3; i++) { const t = i / 3, ww = w * (1 - t * .92), o = ly * t * t; for (const s of [-1, 1]) { p.push(x + Math.cos(a) * ww * s + Math.sin(a) * o, h * t, z - Math.sin(a) * ww * s + Math.cos(a) * o); n.push(Math.sin(a) * .5, .8, Math.cos(a) * .5); u.push(s * .5 + .5, t); } if (i < 3) { const q = k + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; },
    // 소나무: 가지 층마다 끝이 들쭉날쭉한 치마. 색은 정점에
    pine(seed = 3, tiers = 8) {
      const R = rnd(seed), p = [], c = [], ix = [], put = (x, y, z, k) => { p.push(x, y, z); c.push(...k); return p.length / 3 - 1; }, bark = [.13, .085, .055]; for (let i = 0; i < 7; i++) { const a = i / 6 * 6.2832; put(Math.cos(a) * .17, 0, Math.sin(a) * .17, bark); put(Math.cos(a) * .05, 5.4, Math.sin(a) * .05, bark); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
      for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = 1.15 + f * 4.9, r = mix(1.75, .34, f ** .85), n = 15, top = put(0, y + r * .62 + .18, 0, [.035, .07, .035]), ring = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 + t * 1.3, far = i % 2 ? .52 : .86 + .28 * R(), dn = i % 2 ? .10 : -.06 - .22 * R(); ring.push([put(Math.cos(a) * r * far * .55, y + r * .22 + .05 * R(), Math.sin(a) * r * far * .55, [.045, .095, .045]), put(Math.cos(a) * r * far, y + dn * r, Math.sin(a) * r * far, [.075, .15, .065])]); } for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; ix.push(top, b[0], a[0], a[0], b[0], a[1], b[0], b[1], a[1]); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
    },
    // 무늬가 미터에 맞는 상자
    box(w, h, d, per = 9.2) { const g = new T.BoxGeometry(w, h, d), N = g.attributes.normal, P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const a = Math.abs(N.getX(i)) > .5, b = Math.abs(N.getY(i)) > .5; U.setXY(i, (a ? P.getZ(i) : P.getX(i)) / per, (b ? P.getZ(i) : P.getY(i)) / per); } return g; },
    land(size, n, height, paint, per = 5) { const g = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, U = g.attributes.uv, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, height(x, z)); U.setXY(i, x / per, z / per); C.set(paint(x, z), i * 3); } g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g; },
  };
  return K;
}
