/* 우산노트 · 공용 고래 모듈 v1.0 (2027-01-02) — 먼바다를 지나가는 향유고래 한 마리
   · 모형은 새로 만들지 않았다. 『모비 딕』 흰 고래(assets/literary-assets/models/moby-dick.js)의 몸만 tools/bake_whale.py 로 구운 것이다. 작살·밧줄은 뺐다
   · 자산은 셋으로 나뉜다: whale.bin(모양) · whale-skin.webp(무늬) · whale-plan.json(어느 작품의 언제 어디). 이 파일에는 작품 이름과 장면 번호를 적지 않는다
   · 그리는 법: 고래 둘레의 작은 조각 그림(타일) 한 장에 몸·물보라·항적을 그린 뒤 그 조각만 화면에 얹는다. 지구본의 셰이더·깊이·카메라에 기대지 않는다
   · 같은 초를 주면 같은 그림이다(되감기, 한 장씩 뽑기). 자기 시계도 난수도 쓰지 않는다
   · 준비되지 않았거나 고장 나면 아무것도 그리지 않는다. 원래 화면은 그대로다

   쓰기
     var W = USAN_WHALE.create(gl)            WebGL2. W.ready 는 Promise
     W.paint({ x, y, len, dx, dy, t, a, w, h, k, tone })
        x, y 고래 가운데(왼쪽 위가 0, w×h 화면 기준) · len 몸길이 · dx, dy 나아가는 쪽(아래가 +) · t 0~DUR 초 · a 진하기 · k 실제 픽셀 배율 · tone 0 자연색 ~ 1 백경
        to: null, view: [x, y, 폭, 높이] 를 주면 지금 묶인 프레임버퍼와 뷰포트를 묻지 않아 조금 더 빠르다
        지금 묶인 프레임버퍼에 얹고, 섞기(BLEND)를 켠 채로 돌려준다
     USAN_WHALE.film(gl, '<작품 이름>', 연결)  3D 영상에 얹기. 지도는 usn-whale-map.js
   동작(초)  0 떠오름 → 0.8 · 3.2 물 뿜기 → 4.5 꼬리 들기 → 5.8 수면을 탁 → 6.6 잠수 → 8.4 끝
   주소  ?whale=0 끄기(전후 비교용) */
(function (w) {
'use strict';
var ME = document.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0], OFF = /[?&]whale=0(?:&|$)/.test(location.search);
var DUR = 8.4, SPEED = 6, BODY = 24, BLOW = [.8, 3.2], SLAP = 6.0, PITCH = 24 * Math.PI / 180, BACK = 40, FRONT = 22, UP = 15, DOWN = 11, WIDE = BACK + FRONT, TALL = UP + DOWN, files = null, plans = null;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function sm(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* 자세: 잠긴 깊이(m), 꼬리를 든 정도, 머리를 든 정도, 헤엄치는 폭 */
function pose(t) {
  var up = sm(4.4, 5.75, t) * (1 - sm(5.75, SLAP, t)), hit = sm(5.85, SLAP, t) * (1 - sm(SLAP, 6.7, t));
  return { y: -1.15 - 4.4 * (1 - sm(0, 1.3, t)) - 5.2 * sm(6.5, 8.3, t), tail: up * 1.08 - hit * .16, head: .55 * (sm(.5, .9, t) * (1 - sm(1.6, 2.6, t)) + sm(2.9, 3.3, t) * (1 - sm(4, 4.8, t))) - .5 * up - 1.1 * sm(6.5, 8.3, t), swim: 1 - .8 * sm(4.3, 4.9, t) * (1 - sm(6.2, 7, t)) };
}
/* 등뼈. 셰이더(SPINE)와 같은 식이다 */
function spine(x, t, p) { var h = Math.max(x - 1, 0), b = Math.min(x + 3, 0); return p.y + .030 * h * h * p.head + .050 * b * b * p.tail + Math.sin(t * 2.1 + x * .2) * .85 * p.swim * Math.pow(sm(3, -13, x), 1.5); }

var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n',
VIEW = 'uniform vec4 uV;/* 나아가는 쪽 cos, sin · 내려다보는 각 cos, sin */uniform vec4 uB;/* 타일의 왼쪽, 아래, 폭, 높이(m) */\n' +
  'vec3 turn(vec3 p){return vec3(p.x*uV.x+p.z*uV.y,p.y,p.z*uV.x-p.x*uV.y);}\n' +
  'vec4 place(vec3 q){vec2 s=vec2(q.x,q.y*uV.z-q.z*uV.w);return vec4((s-uB.xy)/uB.zw*2.-1.,-(q.z*uV.z+q.y*uV.w)/60.,1.);}\n',
SPINE = 'uniform vec4 uP;/* y, tail, head, swim */uniform float uT;\n' +
  'float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n' +
  /* 높이와 기울기를 한 번에 구한다 */
  'vec2 sY(float x){float h=max(x-1.,0.),b=min(x+3.,0.),k=clamp((3.-x)/16.,0.,1.),e=k*k*(3.-2.*k),A=.85*uP.w*e*sqrt(e),f=uT*2.1+x*.2;return vec2(uP.x+.030*h*h*uP.z+.058*b*b*uP.y+sin(f)*A,.060*h*uP.z+.116*b*uP.y+cos(f)*.2*A-sin(f)*.85*uP.w*1.5*sqrt(e)*6.*k*(1.-k)/16.);}\n',
/* 타일 가장자리는 부드럽게 사라진다 */
EDGE = 'float edge(vec2 u){vec2 e=min(u,1.-u);return smoothstep(0.,.10,e.x)*smoothstep(0.,.10,e.y);}\n';

var SH = {
body: [HEAD + VIEW + SPINE + 'layout(location=0)in vec4 a;layout(location=1)in vec4 n;layout(location=2)in vec2 u;out vec3 vN;out vec2 vU;out vec3 vK;\n' +
  'void main(){vec3 p=a.xyz/1800.,m=n.xyz/127.;' +
  /* 꼬리를 들 때 살짝 비틀어 꼬리지느러미의 넓은 면이 보이게 한다 */
  'float tw=-sign(uV.x)*uP.y*.75*ss(-7.,-13.,p.x),tc=cos(tw),ts=sin(tw);p.yz=vec2(p.y*tc-p.z*ts,p.y*ts+p.z*tc);m.yz=vec2(m.y*tc-m.z*ts,m.y*ts+m.z*tc);vec2 Y=sY(p.x);float c=inversesqrt(1.+Y.y*Y.y),s=Y.y*c;vec3 q=vec3(p.x-p.y*s,Y.x+p.y*c,p.z+sin(uT*1.1+p.x*.16)*.5*ss(4.,-13.,p.x));' +
  'vN=turn(vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z));vU=u;vK=vec3(q.y,n.w/127.*.5+.5,a.w);gl_Position=place(turn(q));}',
 HEAD + 'in vec3 vN;in vec2 vU;in vec3 vK;uniform sampler2D uX;uniform vec4 uV;uniform float uTone;out vec4 o;\n' +
  'void main(){vec3 N=normalize(vN),L=vec3(-.52,.74,.43),E=vec3(0.,uV.w,uV.z);if(dot(N,E)<0.)N=-N;vec4 sk=texture(uX,vU);float l=dot(sk.rgb,vec3(.34,.5,.16));' +
  /* 무늬 그림의 밝기 차이를 키워 주름과 흉터가 작은 그림에서도 보이게 한다 */
  'float g=clamp((l-.80)*2.1+.80,.25,1.15);vec3 al=mix(vec3(.37,.42,.47),vec3(.90,.90,.87),uTone)*g*mix(.80,1.06,clamp(vK.y*1.2,0.,1.));if(vK.z>.5)al=vec3(.03);' +
  'float df=max(dot(N,L),0.),sky=.66+.34*N.y,sp=pow(max(dot(N,normalize(L+E)),0.),38.),rim=pow(1.-max(dot(N,E),0.),3.);' +
  'vec3 k=al*(vec3(1.18,1.10,.98)*df+vec3(.30,.40,.52)*sky)+vec3(.95,.97,1.)*sp*.42+vec3(.34,.48,.62)*rim*sky*.55;' +
  /* 물 아래로 갈수록 바다색에 잠긴다 */
  'float y=vK.x,w=smoothstep(.15,-.35,y),f=exp(min(y,0.)*.62);k=mix(k,k*vec3(.34,.52,.66)+vec3(.012,.035,.06),w);float fo=exp(-pow((y-.02)/.20,2.));k=mix(k,vec3(.80,.88,.93),fo*.55);float a=mix(1.,f*.72,w)*smoothstep(0.,.34,dot(N,E));o=vec4(k*a,a);}'],
sea: [HEAD + 'uniform vec4 uB;out vec2 vS,vT;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vT=c;vS=uB.xy+c*uB.zw;gl_Position=vec4(c*2.-1.,.9,1.);}',
 HEAD + EDGE + 'in vec2 vS,vT;uniform sampler2D uX;uniform vec4 uV;uniform vec4 uW;/* 초, 헤엄 속도, 몸이 수면에 있는 정도, 꼬리가 친 뒤 흐른 초 */out vec4 o;\n' +
  'uniform float uL;float nz(vec2 p){return textureLod(uX,p,uL).r;}\n' +
  'void main(){vec2 g=vec2(vS.x,-vS.y/uV.w);vec2 p=vec2(g.x*uV.x-g.y*uV.y,g.x*uV.y+g.y*uV.x);' + /* 고래 기준 앞뒤, 좌우 */
  'float d=9.5-p.x,z=abs(p.y);o=vec4(0.);float far=uW.w>0.?length(vec2(p.x+14.+uW.y*uW.w,p.y))-(4.+8.*sqrt(uW.w)):1.;if(z>3.4+max(d,0.)*.34&&far>0.||d<-4.)return;vec2 m=vec2(p.x+uW.x*uW.y,p.y);float n=nz(m*.031),n2=nz(m*.083+.37),br=smoothstep(.34,.72,n*.55+n2*.55);' +
  'float on=uW.z,age=exp(-max(d,0.)*.040)*step(0.,d),born=smoothstep(0.,2.4,uW.x);' +
  /* 갈라지는 물결 두 갈래, 그 안쪽의 잔물결, 꼬리가 지나간 매끈한 자국 */
  'float arm=1.5+d*.27,A=exp(-pow((z-arm)/(.32+d*.022),2.))*age*(.35+.65*br)*.80;float B=exp(-pow((z-arm*.62)/(.28+d*.02),2.))*age*br*.30;' +
  'float tr=smoothstep(2.3+d*.02,.5,z)*smoothstep(-9.,-15.,p.x)*exp(-max(-13.-p.x,0.)*.055)*(.25+.75*br)*.62;' +
  'float hx=(p.x-2.6)/8.6,hw=1.9*sqrt(max(0.,1.-hx*hx)),C=exp(-pow((z-hw-.2)/.45,2.))*smoothstep(1.,.8,abs(hx))*(.3+.7*br)*.78;' +
  'float f=(A+B+tr+C)*on*born;' +
  /* 꼬리가 친 자리는 물에 남고 고래만 앞으로 간다 */
  'if(uW.w>0.){vec2 q=vec2(p.x+14.+uW.y*uW.w,p.y);float r=length(q),R=1.6+6.2*sqrt(uW.w),e=exp(-uW.w*1.05);f+=(exp(-pow((r-R)/(.45+uW.w*.45),2.))*(.45+.55*br)+exp(-pow((r-R*.55)/(.4+uW.w*.3),2.))*.45*br+smoothstep(R*.8,0.,r)*br*.9*exp(-uW.w*1.5))*e;}' +
  /* 몸 둘레의 물은 조금 밝다: 어두운 바다에서 윤곽이 묻히지 않는다 */
  'float h=exp(-dot(p*vec2(.085,.24),p*vec2(.085,.24)))*on*.30;f=clamp(f,0.,.92);vec3 k=mix(vec3(.10,.22,.33)*h,vec3(.74,.84,.91),f);float a=max(f,h);o=vec4(k*mix(1.,a,f),a)*edge(vT);}'],
/* 물보라: 물방울마다 태어난 때와 난수 넷만 갖고, 지금 자리는 식으로 바로 구한다 */
mist: [HEAD + VIEW + 'layout(location=0)in vec4 a;/* 난수 셋, 태어난 초 */layout(location=1)in vec4 b;/* 종류 0 물안개 1 물방울 2 꼬리 물방울 3 꼬리 물안개, 난수 둘 */uniform vec4 uO[2];uniform vec2 uW;/* 초, 헤엄 속도 */out vec2 vP;out float vA,vD;\n' +
  'void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float t=uW.x-a.w,kd=b.x;vA=0.;gl_Position=vec4(2.,2.,0.,1.);if(t<=0.)return;vec3 o,v;float life,z,dr,gv;' +
  'if(kd<1.5){o=uO[int(b.w)].xyz;v=vec3(uW.y*.95+5.2+3.4*(a.x-.5),16.5*(.28+.74*a.y),-3.6+2.6*(a.z-.5));dr=kd<.5?1.7:.9;gv=kd<.5?-.5:-9.;life=kd<.5?1.6+1.1*b.y:1.15+.5*b.y;z=kd<.5?.42+2.1*sqrt(t/life)*(.6+.6*b.z):.13+.09*b.z;if(kd>.5)v*=vec3(1.,1.05,1.4);}' +
  'else{float an=a.x*6.2832,sp=2.6+6.*a.y;o=vec3(-14.+.9*cos(an),.1,2.9*sin(an)*(.4+.6*b.y));v=vec3(cos(an)*sp*.7,(kd<2.5?8.5+7.*a.z:4.2+3.*a.z),sin(an)*sp);dr=kd<2.5?.35:2.;gv=kd<2.5?-10.5:-1.2;life=kd<2.5?1.55:1.3+.6*b.y;z=kd<2.5?.15+.13*b.z:.8+2.6*sqrt(t/life);}' +
  'if(t>life)return;float e=(1.-exp(-dr*t))/dr;vec3 p=o+v*e+vec3(-uW.y*t,gv*t*t*.5,0.);if(p.y<-.1)return;float u=t/life;vD=kd;vA=(kd<.5||kd>2.5)?smoothstep(0.,.10,u)*pow(1.-u,1.4)*.42:smoothstep(0.,.05,u)*(1.-u*u)*.80;' +
  'gl_Position=place(turn(p));gl_Position.xy+=vP*z/uB.zw*2.;}',
 HEAD + 'in vec2 vP;in float vA,vD;uniform float uM;out vec4 o;void main(){float r=dot(vP,vP);if(r>1.)discard;float a=vA*((vD<.5||vD>2.5)?exp(-r*2.6)*(1.-r):(1.-r*r))*uM;o=vec4(vec3(.86,.92,.96)*a,a);}'],
tile: [HEAD + 'uniform vec4 uQ;uniform vec2 uS;out vec2 vT;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vT=c*uS;gl_Position=vec4((uQ.xy+c*uQ.zw)*2.-1.,0.,1.);}',
 HEAD + 'in vec2 vT;uniform sampler2D uX;uniform float uA;out vec4 o;void main(){o=texture(uX,vT)*uA;}']
};

/* 자산은 처음 쓸 때 한 번만 받는다 */
function load() {
  return files || (files = Promise.all([
    fetch(BASE + 'whale.bin' + VER).then(function (r) { if (!r.ok) throw new Error('whale.bin'); return r.arrayBuffer(); }),
    new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('whale-skin')); }; i.src = BASE + 'whale-skin.webp' + VER; })
  ]).catch(function (e) { files = null; throw e; }));
}
function plan(work) { plans = plans || fetch(BASE + 'whale-plan.json' + VER).then(function (r) { if (!r.ok) throw new Error('whale-plan'); return r.json(); }).catch(function (e) { plans = null; throw e; }); return plans.then(function (p) { return (p.works || {})[work] || []; }); }
function rng(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 이음매 없는 물결 무늬 128² */
function noise() {
  var N = 128, o = new Uint8Array(N * N), r = rng(1851), F = new Float32Array(N * N), am = .5, x, y;
  [8, 16, 32, 64].forEach(function (g) { var L = new Float32Array(g * g), i; for (i = 0; i < g * g; i++) L[i] = r(); for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var X = x / N * g, Y = y / N * g, a = X | 0, b = Y | 0, u = X - a, v = Y - b, c = (a + 1) % g, d = (b + 1) % g; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); F[y * N + x] += am * ((L[b * g + a] * (1 - u) + L[b * g + c] * u) * (1 - v) + (L[d * g + a] * (1 - u) + L[d * g + c] * u) * v); } am *= .55; });
  for (x = 0; x < N * N; x++) o[x] = clamp(F[x] / 1.03 * 255, 0, 255); return o;
}

/* 화면에서 나아가는 쪽 → 모형을 돌리는 각. 너무 뒤나 앞을 보면 고래로 읽히지 않으므로 옆모습에서 42도까지만 돌린다 */
function face(dx, dy) { var l = Math.hypot(dx, dy) || 1, y = Math.atan2(-dy / l / Math.sin(PITCH), dx / l); return Math.abs(y) > Math.PI / 2 ? Math.PI + clamp(y > 0 ? y - Math.PI : y + Math.PI, -.73, .73) : clamp(y, -.73, .73); }
/* 고래 기준 자리(앞 x, 위 y, 오른쪽 z, m) → 고래 가운데에서 잰 화면 자리(m, 아래가 +). 셰이더의 turn · place 와 같은 식이다 */
function spot(x, y, z, yaw) { var c = Math.cos(yaw), s = Math.sin(yaw); return [x * c + z * s, -(y * Math.cos(PITCH) - (z * c - x * s) * Math.sin(PITCH))]; }
/* 눈에 보이는 것이 차지하는 자리: 물결(뒤로 37m까지)과 몸, 물줄기, 든 꼬리 */
var HULL = (function () { var o = [], x, z; for (x = -37; x <= 11.5; x += 3.7) for (z = -1; z <= 1; z += .5) o.push([x, 0, z * (x > 9.5 ? 1 : 2.1 + (9.5 - x) * .29)]); [[-14, 6], [-10, 3], [10, 6], [6, 13], [11, 12]].forEach(function (p) { o.push([p[0], p[1], 0]); }); return o; })();
function hull(dx, dy, len) { var y = face(dx, dy), m = len / BODY; return HULL.map(function (p) { var q = spot(p[0], p[1], p[2], y); return [q[0] * m, q[1] * m]; }); }

function create(gl) {
  var P = {}, mesh = null, count = 0, skin = null, foam = null, mv = null, mn = 0, none = null, T = null, me = { ok: false, dead: false, ms: 0 };
  function prog(k) {
    function c(ty, s) { var x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; } var p = gl.createProgram(), a = c(gl.VERTEX_SHADER, SH[k][0]), b = c(gl.FRAGMENT_SHADER, SH[k][1]); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('whale/' + k + ' ' + (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p)); gl.deleteShader(a); gl.deleteShader(b);
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i; for (i = 0; i < n; i++) { var q = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[q] = gl.getUniformLocation(p, q); } P[k] = { p: p, u: u };
  }
  function tex(wrap, mip) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; }
  function build(f) {
    var h = new DataView(f[0]), nv = h.getUint32(4, true), ni = h.getUint32(8, true), b, d = [], r = rng(24), i; if (h.getUint32(0, true) !== 0x314C4857) throw new Error('whale.bin');
    Object.keys(SH).forEach(prog); none = gl.createVertexArray(); gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    mesh = gl.createVertexArray(); gl.bindVertexArray(mesh); b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(f[0], 16, nv * 16), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, false, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12);
    b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(f[0], 16 + nv * 16, ni * 2), gl.STATIC_DRAW); count = ni; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    function add(n, kind, t0, span, j) { for (i = 0; i < n; i++) d.push(r(), r(), r(), t0 + span * i / n, kind, r(), r(), j || 0); }
    BLOW.forEach(function (t, j) { add(40, 0, t, .9, j); add(34, 1, t, .7, j); }); add(84, 2, SLAP - .02, .10); add(18, 3, SLAP, .14); mn = d.length / 8;
    mv = gl.createVertexArray(); gl.bindVertexArray(mv); b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); for (i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    skin = tex(gl.CLAMP_TO_EDGE, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f[1]); gl.generateMipmap(gl.TEXTURE_2D);
    foam = tex(gl.REPEAT, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, null);
  }
  /* 타일은 커질 때만 다시 만든다 */
  function target(W, H) {
    if (T && T.w >= W && T.h >= H) return; if (T) free(); W = Math.ceil(W / 64) * 64; H = Math.ceil(H / 64) * 64; T = { w: W, h: H, f: gl.createFramebuffer(), d: gl.createRenderbuffer(), t: tex(gl.CLAMP_TO_EDGE) };
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.d); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('whale/target');
  }
  function free() { if (!T) return; gl.deleteFramebuffer(T.f); gl.deleteRenderbuffer(T.d); gl.deleteTexture(T.t); T = null; }

  function paint(o) {
    if (!me.ok || me.dead || o.a < .004 || o.t <= 0 || o.t >= DUR || o.len < 6 || gl.isContextLost()) return false;
    var t = o.t, k = o.k || 1, m = o.len / BODY, yaw = face(o.dx, o.dy), left = Math.cos(yaw) < 0;
    var X0 = left ? -FRONT : -BACK, S = Math.min(m * k, 1400 / WIDE), W = Math.max(8, Math.round(WIDE * S)), H = Math.max(8, Math.round(TALL * S)), x = (o.x + X0 * m) / o.w, y = 1 - (o.y + DOWN * m) / o.h, qw = WIDE * m / o.w, qh = TALL * m / o.h; if (x > 1 || y > 1 || x + qw < 0 || y + qh < 0) return false;
    var fb = o.to === null ? null : gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), vp = o.view || gl.getParameter(gl.VIEWPORT), p = pose(t), V = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)], B = [X0, -DOWN, WIDE, TALL], u;
    try { gl.activeTexture(gl.TEXTURE0); target(W, H); } catch (e) { me.dead = true; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); return false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, W, H); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* 1 바다의 항적 */
    gl.disable(gl.DEPTH_TEST); u = P.sea.u; gl.useProgram(P.sea.p); gl.bindVertexArray(none); gl.bindTexture(gl.TEXTURE_2D, foam); gl.uniform1i(u.uX, 0); gl.uniform4fv(u.uV, V); gl.uniform4fv(u.uB, B); gl.uniform4f(u.uW, t, SPEED, sm(-4.2, -1.3, p.y), t - SLAP); gl.uniform1f(u.uL, Math.max(0, Math.log2(.07 * 128 / S))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* 2 몸 */
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); u = P.body.u; gl.useProgram(P.body.p); gl.bindVertexArray(mesh); gl.bindTexture(gl.TEXTURE_2D, skin); gl.uniform1i(u.uX, 0); gl.uniform4fv(u.uV, V); gl.uniform4fv(u.uB, B); gl.uniform4f(u.uP, p.y, p.tail, p.head, p.swim); gl.uniform1f(u.uT, t); gl.uniform1f(u.uTone, o.tone == null ? .32 : o.tone); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    /* 3 물보라 */
    gl.disable(gl.DEPTH_TEST); if (t > BLOW[0]) { u = P.mist.u; gl.useProgram(P.mist.p); gl.bindVertexArray(mv); gl.uniform4fv(u.uV, V); gl.uniform4fv(u.uB, B); gl.uniform2f(u.uW, t, SPEED); gl.uniform1f(u.uM, 1); gl.uniform4fv(u.uO, BLOW.reduce(function (q, b) { var s = pose(b + .4); return q.concat([9.9, spine(9.9, b + .4, s) + 2.25, -.5, 0]); }, [])); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mn); }
    gl.disable(gl.SCISSOR_TEST);
    /* 4 화면에 얹기 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(vp[0], vp[1], vp[2], vp[3]); u = P.tile.u; gl.useProgram(P.tile.p); gl.bindVertexArray(none); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1i(u.uX, 0); gl.uniform4f(u.uQ, x, y, qw, qh); gl.uniform2f(u.uS, W / T.w, H / T.h); gl.uniform1f(u.uA, clamp(o.a, 0, 1)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null);
    return true;
  }
  me.paint = paint; me.dispose = function () { if (me.dead) return; me.dead = true; free(); Object.keys(P).forEach(function (k) { gl.deleteProgram(P[k].p); }); [mesh, mv, none].forEach(function (v) { if (v) gl.deleteVertexArray(v); }); [skin, foam].forEach(function (v) { if (v) gl.deleteTexture(v); }); };
  me.ready = load().then(function (f) { if (me.dead || gl.isContextLost()) return me; try { build(f); } catch (e) { me.dead = true; throw e; } me.ok = true; return me; });
  return me;
}

/* ═ 구면 위의 길 ═ 시작점에서 방위(북 0, 동 90)로 곧게 나아간다 */
var RAD = Math.PI / 180;
function along(ll, hd, d) { var a = ll[1] * RAD, h = hd * RAD, b = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(h)), o = ll[0] * RAD + Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(b)); return [o / RAD, b / RAD]; }
/* size: 몸길이(라디안). t 초 뒤의 자리. 가운데 시각(DUR/2)에 ll 을 지난다 */
function seat(q, size, t) { return along(q.ll, q.hd, (t - DUR / 2) * SPEED / BODY * size); }

/* ═ 3D 영상 ═ host: { when(act, beat) → {t0, t1, px(1080 화면의 1px 이 구면에서 몇 라디안)}, project(v, 경도, 위도) → [x, y, 보이는 정도, 깊이], scale(라디안 → px), w, h, k, redraw } */
function film(gl, work, host) {
  if (OFF) return null; var L = [], me = create(gl), api = { list: L, host: host, get ready() { return me.ok; }, seat: seat, ms: 0, n: 0 };
  var table = plan(work).then(function (p) { p.forEach(function (q) { var b = host.when(q.act, q.beat), t0, rate; if (!b) return; t0 = b.t0 + q.from; rate = Math.max(1, DUR / Math.max(1, b.t1 - .25 - t0)); if (rate > 1.35) return; L.push({ q: q, a: t0, b: t0 + DUR / rate, rate: rate, size: q.size * b.px }); }); });
  api.done = Promise.all([table, me.ready]).then(function () { host.redraw(); return true; }).catch(function (e) { if (w.console) console.info('[whale]', e && e.message || e); return false; });
  api.draw = function (t, v) {
    if (!me.ok) return; for (var i = 0; i < L.length; i++) { var x = L[i]; if (t <= x.a || t >= x.b) continue; var s0 = performance.now(), s = (t - x.a) * x.rate, c = seat(x.q, x.size, s), n = seat(x.q, x.size, s + .35), A = host.project(v, c[0], c[1]), N = host.project(v, n[0], n[1]);
      me.paint({ x: A[0], y: A[1], len: host.scale(x.size, A[3]), dx: N[0] - A[0], dy: N[1] - A[1], t: s, a: A[2] * sm(0, .5, s) * (1 - sm(DUR - .7, DUR, s)), w: host.w, h: host.h, k: host.k, tone: x.q.tone }); api.ms += performance.now() - s0; api.n++; }
  };
  return api;
}
w.USAN_WHALE = { version: '1.0', DUR: DUR, SPEED: SPEED, BODY: BODY, off: OFF, reach: { back: BACK, front: FRONT, up: UP, down: DOWN }, create: create, film: film, plan: plan, seat: seat, along: along, hull: hull, face: face };
})(window);
