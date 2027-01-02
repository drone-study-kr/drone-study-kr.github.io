// 지형 자동 디테일: 모형의 비탈과 높이를 읽어 절벽 암석층·모래·이끼의 경계를 스스로 정한다. 그림 파일을 쓰지 않는다
import { mix, ss, cl } from './util.js';

/* 모형을 재어 경계를 정한다(넓이로 무게를 준 분위수). 돌려주는 값은 그대로 덮어쓸 수 있다 */
export function survey(mesh) {
  const g = mesh.geometry, P = g.attributes.position, ix = g.index, n = (ix ? ix.count : P.count) / 3, e = mesh.matrixWorld.elements, V = [], at = k => { const i = ix ? ix.getX(k) : k, x = P.getX(i), y = P.getY(i), z = P.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
  for (let t = 0; t < n; t++) { const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N); if (l > 1e-9) V.push([1 - Math.abs(N[1]) / l, (a[1] + b[1] + c[1]) / 3, l]); }
  const q = (list, k, f) => { if (!list.length) return 0; const s = [...list].sort((a, b) => a[k] - b[k]), W = s.reduce((x, r) => x + r[2], 0); let c = 0; for (const r of s) { c += r[2]; if (c >= W * f) return r[k]; } return s[s.length - 1][k]; };
  const steep = V.filter(r => r[0] > .03), low = q(V, 1, .05), high = q(V, 1, .98), range = Math.max(.5, high - low), a = steep.length ? cl(q(steep, 0, .40), .07, .34) : .3, b = steep.length ? cl(q(steep, 0, .78), a + .08, .62) : .6;
  return { low, high, range, cliff: [a, b], steepShare: V.length ? steep.reduce((x, r) => x + r[2], 0) / V.reduce((x, r) => x + r[2], 0) : 0 };
}

/* 비탈을 층층이 깎는다: 매끈한 언덕이 단이 진 절벽이 된다. 평지(비탈 cliff[0] 미만)는 1mm 도 움직이지 않으므로 사람과 말의 발이 뜨지 않는다.
   keep(x, z) 가 참인 자리도 그대로 둔다. 되돌리는 함수를 준다 */
export function terrace(mesh, S, { step = 0, amount = .8, keep = null, seed = 3 } = {}) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, old = P.array.slice(), oldN = N.array.slice(), d = step || cl(S.range * .13, 1.2, 7), h2 = (x, y) => { const s = Math.sin(x * 41.3 + y * 289.1 + seed) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, u = f * f * (3 - 2 * f), v = k * k * (3 - 2 * k); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  let moved = 0; for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = 1 - Math.abs(N.getY(i)), k = ss(S.cliff[0] * .55, S.cliff[0] * 1.15, s) * ss(S.low + S.range * .04, S.low + S.range * .16, y) * amount; if (k < .001 || (keep && keep(x, z))) continue;
    const w = (vn(x * .043, z * .043) - .5) * d * 1.9, q = (y + w) / d, f = q - Math.floor(q), y1 = (Math.floor(q) + ss(.34, .86, f)) * d - w;      // 단의 윗면은 눕고 앞면은 선다
    const gully = (1 - Math.abs(vn(x * .11 + 7, z * .11) * 2 - 1)) ** 3 * d * .62, crag = (vn(x * .21, z * .21 + 3) - .5) * d * .42; P.setY(i, mix(y, y1 - gully + crag, k)); moved++;
  }
  P.needsUpdate = true; g.computeVertexNormals(); g.attributes.normal.needsUpdate = true; g.boundingSphere = null;
  return { moved, step: d, restore() { P.array.set(old); g.attributes.normal.array.set(oldN); P.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}

/* 절벽 밑과 단 위에 바위를 세운다. 그리기 한 번 */
export function rocks(T, mesh, S, n, { size = 1, keep = null, seed = 91 } = {}) {
  const P = mesh.geometry.attributes.position, N = mesh.geometry.attributes.normal; let s = seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, spots = [];
  for (let k = 0; k < n * 60 && spots.length < n; k++) { const i = Math.floor(R() * P.count), sl = 1 - Math.abs(N.getY(i)), y = P.getY(i), x = P.getX(i), z = P.getZ(i); if (sl < S.cliff[0] * .35 || sl > S.cliff[1] * .8 || y > S.low + S.range * .9 || (keep && keep(x, z))) continue; spots.push([x, y, z, R(), R(), R()]); }
  if (!spots.length) return null;
  const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 9.1 + y * 5.3 + z * 7.7), m = Math.max(Math.abs(x), Math.abs(y) * 1.15, Math.abs(z)), k = mix(1, .74 / m, .62) * (1 + h * .11); p.setXYZ(i, x * k, y * k * .8, z * k); } g.computeVertexNormals(); const q0 = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = new T.Vector3().fromBufferAttribute(p, i).normalize().multiplyScalar(.6).add(new T.Vector3().fromBufferAttribute(q0, i)).normalize(); q0.setXYZ(i, a.x, a.y, a.z); }      // 모서리를 조금 눅인다
  const o = new T.InstancedMesh(g, null, spots.length), M = new T.Matrix4(), q = new T.Quaternion(), E = new T.Euler(); spots.forEach(([x, y, z, a, b, c], i) => { const r = size * (.22 + .95 * b ** 3) * (.7 + .6 * c); M.compose(new T.Vector3(x, y - r * .12, z), q.setFromEuler(E.set((a - .5) * .5, a * 40, (c - .5) * .5)), new T.Vector3(r * (1 + a * .6), r * (.7 + .5 * c), r)); o.setMatrixAt(i, M); }); o.receiveShadow = true; o.frustumCulled = false; o.name = 'living_rocks'; return o;
}

/* 셰이더. livGround 는 색(c), 거칠기(r), 높이(h, m)를 바꾼다. W 세계 좌표, N 세계 법선, near 잔무늬 세기(0~1) */
export const TERRAIN_GLSL = detail => `uniform vec4 livCliff,livSand,livMoss;uniform vec3 livCa,livCb,livCs,livCm;uniform float livOn,livNear;float livH,livK;vec2 livG;
float livHash(float n){return fract(sin(n*12.9898)*43758.5453);}
void livGround(inout vec3 c,vec3 W,vec3 N,float dist){
 vec3 dx=dFdx(W),dy=dFdy(W);float sl=1.-clamp(N.y,0.,1.);vec3 a=texture2D(livNoise,W.xz*.0173+.13).rgb,b=texture2D(livNoise,W.xz*.117+vec2(.4,.7)+W.y*.031).rga;
 float near=livNear>0.?smoothstep(livNear,livNear*.35,dist):0.,cliff=smoothstep(livCliff.x,livCliff.y,sl+(b.g-.5)*.16)*livCliff.w,face=0.,thin=0.,crack=0.;vec3 rock=c;livH=0.;livG=vec2(0.);
 if(cliff>.003){                                                     /* 평지에서는 암석층을 셈하지 않는다 */
  float y=W.y+(a.r-.5)*livCliff.z*1.15+dot(W.xz,vec2(.045,-.028)),q=y/livCliff.z,id=floor(q),f=fract(q),e=livHash(id),sub=q*4.3+e*5.,si=floor(sub);
  face=smoothstep(.0,.16,f)*(1.-smoothstep(.70,1.,f));thin=mix(livHash(si+.5),livHash(si+1.5),smoothstep(.70,1.,sub-si));
  vec2 tg=normalize(vec2(-N.z,N.x)+1e-4);crack=1.-smoothstep(.02,.30,textureGrad(livNoise,vec2(dot(W.xz,tg)*.061,W.y*.017+e),vec2(dot(dx.xz,tg)*.061,dx.y*.017),vec2(dot(dy.xz,tg)*.061,dy.y*.017)).b);
  rock=mix(livCb,livCa,clamp(e*.55+b.r*.55,0.,1.))*(.56+.52*face)*mix(.72,1.18,thin*.62+b.b*.38)*(1.-.52*crack);}
 float low=1.-smoothstep(livSand.x,livSand.y,W.y+(a.g-.5)*(livSand.y-livSand.x)*.9),lee=dot(N.xz,livWind.xy)*1.6;
 float sand=low*smoothstep(.20,.05,sl)*smoothstep(.46,.68,a.g*.72+b.g*.28+lee)*livSand.z;
 float shade=.5-.5*dot(N.xz,livSun.xz)/max(length(N.xz)*length(livSun.xz),.05)*smoothstep(.02,.12,sl);
 float moss=smoothstep(.56,.76,a.b*.20+b.r*.34+shade*.34+(1.-face)*cliff*.16+b.g*.10)*smoothstep(livMoss.x,livMoss.x+(livMoss.y-livMoss.x)*.25,W.y)*(1.-smoothstep(livMoss.y*.8+livMoss.x*.2,livMoss.y,W.y))*smoothstep(.02,.10,sl)*livMoss.z;
 float rip=near>0.?sin(dot(W.xz,livWind.xy)*9.+(a.r-.5)*26.+b.r*5.):0.;
 c=mix(c,livCs*(.84+.30*b.r)*(1.+(.085*rip+(b.b-.5)*.34)*near),sand*livOn);c=mix(c,rock,cliff*livOn);c=mix(c,livCm*(.55+.9*b.r),moss*livOn);
 livK=max(cliff,moss)*livOn;
 ${detail > 1 ? `float gk=near*near*(1.-cliff)*livSand.w*livOn;if(gk>.01){vec2 u=W.xz*.31+a.rg*.3,ux=dx.xz*.31,uy=dy.xz*.31;const float e=.011;float t=textureGrad(livNoise,u,ux,uy).a;livG=vec2(textureGrad(livNoise,u+vec2(e,0.),ux,uy).a-t,textureGrad(livNoise,u+vec2(0.,e),ux,uy).a-t)*gk*1.5;c*=1.+gk*((t*.55+b.b*.45-.5)*.85);}
 livH=(cliff*(face*livCliff.z*.085+thin*.030-crack*.16+b.b*.05)+sand*(rip*.011+b.b*.030)+moss*b.b*.05)*livOn*near;` : ''}
}`;
// 자갈의 기울기(livG)는 세계 좌표에서 바로 구한다. 화면 미분으로 구하면 2화소 격자 계단이 생긴다(W03 모자이크)
const BUMP = `if(livNear>0.){vec3 lx=dFdx(-vViewPosition),ly=dFdy(-vViewPosition),la=cross(ly,normal),lb=cross(normal,lx);float ld=dot(lx,la),hx=clamp(dFdx(livH),-.12,.12),hy=clamp(dFdy(livH),-.12,.12);vec3 lg=sign(ld)*(hx*la+hy*lb),ln=abs(ld)*normal-lg;float ll=dot(ln,ln);if(ll>1e-20)normal=ln*inversesqrt(ll);normal=normalize(normal-(viewMatrix*vec4(livG.x,0.,livG.y,0.)).xyz);}`;
// 어떤 재질이든 three 의 표준 재질이면 뒤에 덧붙인다
export const terrainPatch = detail => ({ key: 'ground' + detail, pars: TERRAIN_GLSL(detail),
  color: `{vec3 lN=inverseTransformDirection(normalize(vNormal),viewMatrix);livGround(diffuseColor.rgb,livW,lN.y<0.?-lN:lN,length(livW-cameraPosition));}`,
  surface: `roughnessFactor=mix(roughnessFactor,.93,livK);metalnessFactor*=1.-livK;${detail > 1 ? BUMP : ''}` });
