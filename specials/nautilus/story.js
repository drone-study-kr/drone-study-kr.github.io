/* 해저 2만 리 · Story FPV 와 밤의 서재의 작품 쪽 자료 (2027-01-02). 공통 코드는 assets/usan-world/stages/story.js, 길은 story-path.json
   여기서 더하는 물건은 둘이다: 항해도를 담은 펼친 책, 그리고 잠수할 때 지나는 수면. 둘 다 FPV 나 15초 루프에서만 만들고 그린다 */
(function (w) {
'use strict';
var S = w.USAN_STORY, C = w.USAN_CAMERA, me = document.currentScript; if (!S || !S.work) return;
var book = null, sea = null;
function quad(k, list, shader) { /* list: [x0, z0, x1, z1, 가로 칸, 세로 칸] */
  var P = [], U = [], I = [], g = new k.Geometry(); list.forEach(function (r) { var b = P.length / 3, nx = r[4] || 1, nz = r[5] || 1, i, j; for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { P.push(r[0] + (r[2] - r[0]) * i / nx, 0, r[1] + (r[3] - r[1]) * j / nz); U.push(i / nx, j / nz); }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var a = b + j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } });
  g.setAttribute('position', new k.Attribute(P, 3)); g.setAttribute('uv', new k.Attribute(U, 2)); g.setIndex(I); var m = new k.Mesh(g, shader); m.frustumCulled = false; return m;
}
/* 펼친 책: 지도(가로 -96~256, 세로 -82~82)가 두 쪽에 걸쳐 그려져 있고, 둘레에 종이 여백, 책배, 가죽 표지, 책상이 있다 */
function makeBook(k) {
  return quad(k, [[-900, -700, 1060, 700, 1, 1]], k.shader({ side: k.DOUBLE, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vP;' + k.vary + 'void main(){vec4 q=modelMatrix*vec4(position,1.);vP=q.xz;vec4 m=viewMatrix*q;vZ=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: k.noise + 'uniform float uA;varying vec2 vP;float bx(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}' +
    'void main(){vec2 p=vP-vec2(80.,0.);float aa=fwidth(p.y)+.02,ax=abs(p.x);float sag=5.5*exp(-ax*.055)-3.*smoothstep(120.,190.,ax);vec2 b=vec2(p.x,p.y+sag*sign(p.y));' +
    'float map=bx(b,vec2(174.,80.),1.5),page=bx(b,vec2(188.,94.),2.),edge=bx(b,vec2(193.,97.),3.),cover=bx(p,vec2(203.,106.),6.);' +
    /* 책상 */ 'float gr=vn(vec2(p.x*.012,p.y*.16))*.6+vn(vec2(p.x*.05,p.y*.9))*.4;float lamp=exp(-dot(p-vec2(150.,-150.),p-vec2(150.,-150.))/52000.);vec3 desk=mix(vec3(.030,.020,.016),vec3(.088,.050,.028),gr)*(.35+1.5*lamp);' +
    'desk*=1.-.75*exp(-max(cover,0.)*.045);vec3 c=desk;' +
    /* 가죽 표지와 금박 줄 */ 'vec3 hide=vec3(.085,.034,.026)*(.7+.6*vn(p*.9))*(.45+1.1*lamp);float gold=1.-smoothstep(.35,.35+aa,abs(cover+3.2));hide=mix(hide,vec3(.52,.37,.17)*(.5+.7*lamp),gold*.8);c=mix(c,hide,1.-smoothstep(0.,aa,cover));' +
    /* 책배: 겹친 종이 */ 'vec3 lay=vec3(.33,.27,.19)*(.45+.55*smoothstep(.2,.8,fract(edge*.9)))*(.4+.8*lamp);c=mix(c,lay,1.-smoothstep(0.,aa,edge));' +
    /* 종이 여백 */ 'vec3 pap=vec3(.43,.355,.25)*(.86+.2*vn(p*.16)+.08*vn(p*1.3))*(.42+.75*lamp);pap*=1.-.45*smoothstep(-12.,0.,page);c=mix(c,pap,1.-smoothstep(0.,aa,page));' +
    /* 도곽: 굵은 줄, 가는 줄, 눈금 */ 'vec3 ink=vec3(.10,.065,.04);float l1=1.-smoothstep(.5,.5+aa,abs(map-1.)),l2=1.-smoothstep(.16,.16+aa,abs(map-5.2));float side=step(80.,abs(b.y))*step(ax,174.);' +
    'float bar=step(map,5.)*step(1.8,map)*step(.5,fract((side>.5?b.x:b.y)/30.));c=mix(c,ink,clamp(l1+l2*.8+bar*.55,0.,1.)*(1.-smoothstep(0.,aa,page)));' +
    /* 가운데 접힌 곳의 그늘. 지도 위에는 그늘만 얹는다 */ 'float fold=.80*exp(-ax*.16)+.30*exp(-ax*.035)*smoothstep(-.2,1.,-sign(p.x)*.5+.5);float hole=1.-smoothstep(-aa,0.,map);c*=1.-fold*(1.-smoothstep(0.,2.,page));' +
    'float a=mix(1.,clamp(fold+.20*smoothstep(-26.,0.,map),0.,.92),hole);gl_FragColor=vec4(mix(c,vec3(.010,.010,.014),hole)+dith(gl_FragCoord.xy),a*uA);}' }, { uA: { value: 0 } }));
}
/* 수면: 배가 물 밑 50미터에 있으므로 배 길이(70m)에 맞춰 그만큼 위에 둔다. 위에서는 달빛, 아래에서는 머리 위의 둥근 하늘 */
function makeSea(k) {
  return quad(k, [[-46, -46, 46, 46, 150, 150]], k.shader({ side: k.DOUBLE, transparent: true, depthWrite: false,
    vertexShader: k.noise + 'uniform float uT;varying vec3 vW;' + k.vary + 'float hh(vec2 p){return (vn(p*.9+uT*.16)+vn(p*1.9-uT*.2)*.45-.72)*.20;}void main(){vec4 q=modelMatrix*vec4(position,1.);q.y+=hh(q.xz);vW=q.xyz;vec4 m=viewMatrix*q;vZ=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: k.noise + k.fog + 'uniform vec3 uTop,uC;uniform float uT,uA;varying vec3 vW;float w(vec2 p){return vn(p*.9+uT*.16)*.62+vn(p*1.9-uT*.2)*.30+vn(p*5.3+uT*.42)*.075+vn(p*13.-uT*.6)*.020;}' +
    'void main(){vec2 p=vW.xz;vec3 v=cameraPosition-vW;float dz=length(v);vec3 e=v/dz;float h=w(p),s=.055,lod=1./(1.+dz*.10);vec3 n=normalize(vec3((h-w(p+vec2(s,0.)))*lod*1.5,s*1.9,(h-w(p+vec2(0.,s)))*lod*1.5));vec3 c;float a;' +
    'if(e.y>0.){float f=.03+.97*pow(1.-max(dot(n,e),0.),5.);vec3 sky=mix(vec3(.035,.085,.145),vec3(.10,.19,.27),pow(max(1.-e.y,0.),3.));c=mix(vec3(.004,.022,.044),sky,clamp(f*1.5,0.,1.));vec3 m=normalize(vec3(-.34,.42,-.84));vec3 r=reflect(-e,n);float g=max(dot(r,m),0.);c+=vec3(.62,.72,.74)*(pow(g,90.)*.42+pow(g,12.)*.10);a=.985;}' +
    'else{float t=-e.y;float ring=smoothstep(.56,.80,t+(h-.5)*.42);c=mix(uFog*1.15+uTop*.10,uTop*1.15+vec3(.07,.13,.15),ring);c+=vec3(.20,.32,.33)*pow(max(1.-abs(h*2.-1.02),0.),9.)*(.25+.75*ring)*.55;a=mix(.55,.92,ring);}' +
    'float far=length(p-uC.xz);a*=1.-smoothstep(26.,45.,far);c=mix(c,uFog,fogF()*(e.y>0.?.35:.85));gl_FragColor=vec4(c+dith(gl_FragCoord.xy),a*uA);}' }, { uA: { value: 0 }, uC: { value: { x: 0, y: 0, z: 0 } } }));
}
var LEVEL = 3.8;
function scene(z, out) {
  var N = w.NAUTILUS, k = N && N.kit; if (!z) { if (book) book.visible = sea.visible = false; return; } if (!k) return;
  if (!book) { if (!(z.book > .002 || z.sea > .002)) return; book = makeBook(k); book.renderOrder = 8; k.scene.add(book); sea = makeSea(k); sea.position.set(141.5, LEVEL, -31); sea.renderOrder = 1; sea.material.uniforms.uC.value = { x: 141.5, y: LEVEL, z: -31 }; k.scene.add(sea); }
  var b = z.book || 0, s = z.sea || 0; book.visible = b > .002; book.material.uniforms.uA.value = b; sea.visible = s > .002; sea.material.uniforms.uA.value = s;
  if (s > .002) out.wet = 1 - s * C.ss(LEVEL - .4, LEVEL + .8, C.eye(z)[1]);   /* 물 위에서는 해파리를 그리지 않는다 */
  if (z.chart != null) out.full = z.chart * (z.on == null ? 1 : z.on) || undefined;
}
/* 길이 끝난 뒤(첫 장을 떠난 뒤): 머무는 동안은 원래 구도보다 가까이, 배가 다닐 때는 배의 뒤를 따라간다 */
/* 배의 뒤쪽 방향. 한 바퀴를 넘어도 갑자기 반대로 돌지 않게 그 구간 전체를 펼쳐서 이어 둔다 */
var turns = {};
function behind(E, L, t, yaw) {
  var K = turns[L.start], i, n = Math.ceil(L.end - L.start) + 1, sum = 0;
  if (!K) { K = []; for (i = 0; i < n; i++) { var x = 0, y = 0, j; for (j = -6; j <= 6; j++) { var a = E.subject(L.start + i + j * 3.5).yaw, g = Math.exp(-j * j / 16); x += Math.cos(a) * g; y += Math.sin(a) * g; } a = Math.atan2(y, x) - Math.PI / 2; K.push(i ? C.near(a, K[i - 1]) : a); } for (i = 0; i < n; i++) sum += K[i] / n; sum = C.near(sum, yaw) - sum; K = turns[L.start] = K.map(function (v) { return v + sum; }); }
  var u = C.cl(t - L.start, 0, n - 1.001), k = Math.floor(u), f = u - k; return C.mix(K[k], K[k + 1], f);
}
function after(t, a, E) {
  var L = E.leg(t), o = Object.assign({}, a), w0 = 0, u = (t - L.start) / (L.end - L.start); o.lens = 1.15; o.roll = 0; o.D = a.D * .8;
  if (L.kind === 'sail') w0 = C.ss(.06, .30, u) * (1 - C.ss(.66, .94, u)); if (L.kind === 'outro') { var k = C.ss(0, 20, t - L.start); o.D = C.mix(o.D, a.D, k); o.lens = C.mix(1.15, 1, k); }
  if (!w0) return o; var s = E.subject(t), b = { x: s.x, y: a.y, z: s.z, D: C.cl(a.D * .5, 9, 46), p: 32 * C.RAD, yaw: behind(E, L, t, a.yaw) * .42 + a.yaw * .58, m: a.m, lens: 1.2, roll: 0 };
  return C.blend(o, b, w0);
}
S.work({
  preset: 'literature', path: new URL('story-path.json', me.src).href + '?v=1.0', scene: scene, after: after,
  fit: function (h) { return C.cl(1.35 / h, 1, 1.75); },
  engine: function () { var N = w.NAUTILUS; if (!N) return null; return { get ready() { return !!N.kit && document.body.classList.contains('ready'); }, get time() { return N.time; }, get playing() { return N.playing; }, get aspect() { return N.aspect; }, play: N.play, pause: N.pause,
    redraw: function (now) { if (now) N.seek(N.time); else w.USHELL.dirty(); }, camera: N.cameraAt, subject: N.subAt, flow: N.flowAt, leg: function (t) { var L = N.legs; for (var i = 0; i < L.length; i++) if (t < L[i].end) return L[i]; return L[L.length - 1]; },
    sounding: function () { return N.ambience.on; }, sound: function () { document.getElementById('sound').click(); } }; }
});
})(window);
