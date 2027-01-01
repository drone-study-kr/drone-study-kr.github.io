/* 대항해시대 바다 · 갤리온 굽기
   node assets/usan-world/packs/ocean/tools/bake-galleon.js   (저장소 맨 위에서)
   12대 해전 v4(museum/naval-battles-12-3d.html)의 갤리온 모형 코드를 그대로 불러 두 벌을 굽는다.
     galleon-fair.bin   돛을 모두 편 순항 모습
     galleon-storm.bin  앞돛과 주돛대 가운데돛만 줄여 편 폭풍 모습
   특정 나라로 보이지 않도록 돛의 십자가를 빼고 깃발은 한 가지 바랜 색으로 둔다.
   한 점 16바이트 = 자리 i16×3(÷32000) · 펄럭임 i16 / 법선 i8×3 · 재질×4 i8 / 색 u8×3 · 그늘 u8. 머리 16바이트 = 'USHP' · 점 수 · 번호 수 · 0 */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../../../../..');
const src = fs.readFileSync(path.join(ROOT, 'museum/naval-battles-12-3d.html'), 'utf8');
const c0 = src.indexOf('uc=class{constructor(t){this.hi=t'), i0 = src.lastIndexOf('I={WOOD:0', c0), a = src.lastIndexOf('var ', i0), b = src.indexOf('var gd=Object.keys(md);', c0);
if (c0 < 0 || i0 < 0 || b < 0) throw new Error('모형 코드를 찾지 못했습니다');
const body = src.slice(a, b);
/* three.js 대신 자료만 담는 빈 그릇. 이름은 압축된 원본의 것 */
class Geo { constructor() { this.a = {}; this.userData = {}; } setAttribute(k, v) { this.a[k] = v; return this; } }
class Att { constructor(array, n) { this.array = array; this.itemSize = n; } }
const un = /let p=new (\w+);p\.setAttribute\("position",new (\w+)\(/.exec(body);
const pre = src.slice(Math.max(0, a - 400000), a), missing = {};
const make = new Function(un[1], un[2], 'X', body + ';return {uc:uc,ed:ed,I:I,ci:ci,jt:jt,bn:bn};');
const N = make(Geo, Att, missing), I = N.I;

function build(storm) {
  const n = new N.uc(true), sq = n.sq, lat = n.lat, flag = n.flag;
  n.sq = function (t, e, i, s, r, w, o, l, p) {
    p = Object.assign({}, p, { cross: 0 }); const y = p.yard, fore = e < -.2;
    if (!storm) return sq.call(this, t, e, i, s, r, w, o, l, p);
    if (y === .007 && fore) return sq.call(this, t, e, i + (s - i) * .36, s, r * .97, w, o * .62, l, p);   /* 앞돛: 아래를 접어 올림 */
    if (y === .0056 && !fore) return sq.call(this, t, e, i, i + (s - i) * .60, r, w * 1.16, o * .55, l, p); /* 주돛대 가운데돛: 활대를 내림 */
    this.furl(t, e, s, w, y === .007 ? .0115 : y === .0056 ? .0085 : .0058, l, p.yaw);
    const x = w / 2, q = (k, h) => [k * x, h, e]; return { L: q(-1, s), R: q(1, s), l: q(-1, s - .012), r: q(1, s - .012) };
  };
  if (storm) n.lat = function (t, e, i, s, r) { /* 삼각돛은 활대에 말아 둔다 */
    const c = [.014, e - .02, t - i * .46], h = [.014, e + s, t + i * .54];
    this.as('rig', () => this.tube(N.bn(c, h, -.03), N.bn(c, h, 1.03), .0056, .003, [.36, .26, .17], 0, 6, I.SPAR));
    this.as('sail', () => this.pipe(u => { const q = N.bn(c, h, u); return [q[0], q[1] - .008, q[2]]; }, u => .0075 * (.4 + .6 * Math.sin(Math.PI * Math.min(.95, Math.max(.05, u)))) * (1 - .2 * Math.sin(u * 28) ** 2), 20, 6, r, .02, I.SAIL));
  };
  n.flag = function (t, e, i, s, r, q, o, l) { return flag.call(this, t, e, i, s, r, [.74, .66, .5], o, l); };
  N.ed(n, 1); const g = n.done().a, P = g.position.array, NN = g.normal.array, C = g.col.array, Q = g.q.array, W = g.aw.array, cnt = P.length / 3;
  const map = new Map(), V = [], X = [], tmp = Buffer.alloc(16);
  const cl = (v, m) => Math.max(-m, Math.min(m, Math.round(v)));
  const vert = k => {
    const m = Q[k * 4 + 1]; for (let d = 0; d < 3; d++) tmp.writeInt16LE(cl(P[k * 3 + d] * 32000, 32767), d * 2);
    tmp.writeInt16LE(m === I.SAIL || m === I.FLAG ? cl(W[k] * 32767, 32767) : 0, 6);
    for (let d = 0; d < 3; d++) tmp.writeInt8(cl(NN[k * 4 + d], 127), 8 + d); tmp.writeInt8(m * 4, 11);
    for (let d = 0; d < 3; d++) tmp[12 + d] = C[k * 4 + d]; tmp[15] = C[k * 4 + 3] & 0xf8;
    const key = tmp.toString('latin1'); let id = map.get(key); if (id === undefined) { id = V.length; map.set(key, id); V.push(Buffer.from(tmp)); } return id;
  };
  for (let k = 0; k < cnt; k += 3) { const p = vert(k), q = vert(k + 1), r = vert(k + 2); if (p !== q && q !== r && p !== r) X.push(p, q, r); }
  if (V.length > 65535) throw new Error('점이 65535 개를 넘습니다: ' + V.length);
  const hd = Buffer.alloc(16); hd.write('USHP', 0, 'latin1'); hd.writeUInt32LE(V.length, 4); hd.writeUInt32LE(X.length, 8);
  const ix = Buffer.alloc(X.length * 2); X.forEach((v, k) => ix.writeUInt16LE(v, k * 2));
  const out = path.join(ROOT, 'assets/usan-world/packs/ocean/galleon-' + (storm ? 'storm' : 'fair') + '.bin'); fs.writeFileSync(out, Buffer.concat([hd, ...V, ix]));
  let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < P.length; k++) { lo[k % 3] = Math.min(lo[k % 3], P[k]); hi[k % 3] = Math.max(hi[k % 3], P[k]); }
  console.log(path.basename(out), '점', V.length, '삼각형', X.length / 3, 'KB', Math.round(fs.statSync(out).size / 1024), lo.map(v => v.toFixed(3)).join(), hi.map(v => v.toFixed(3)).join());
}
build(false); build(true);
