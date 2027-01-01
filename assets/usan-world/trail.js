/* 우산노트 · USAN_TRAIL v1.0 (2027-01-01) — 전편이 함께 쓰는 먼지·매연·증기·항적·불티와 접지 그림자
   · 입자마다 저장하는 값이 없다. 시각과 번호만으로 태어난 때와 자리를 셈하므로 되감거나 프레임이 빠져도 같은 그림이다
   · 움직이는 병기 뒤의 입자는 그 병기가 그때 있던 자리에서 태어난다(steady.js 의 길). 멈추면 더 생기지 않고 남은 것만 걷힌다
   · 한 번에 그린다: 네모 한 장을 (병기 × 입자)만큼 인스턴싱. 몸에서 생길 때와 사라질 때 서서히 옅어지고, 한 겹의 짙기는 .34 를 넘지 않는다(떡짐 방지)
   · 땅: 사막은 모래, 겨울은 눈가루, 그 밖은 흙먼지. 경도·위도와 달로 정하고, 편의 자료에 적힌 값이 있으면 그 값을 쓴다
   쓰는 법(3D 영상)  TR = USAN_TRAIL.film · SH.trail = TR.shader(HEAD, CAMU, PATHU) · SH.trailGround = TR.ground(HEAD, CAMU, PATHU)
                     data = TR.data(병기 목록, {preset, ground}) → TR.draw(gl, 프로그램 위치, 묶음)
   쓰는 법(2D 지도)  USAN_TRAIL.map.exhaust / dust / smoke / contact */
(function (root) {
'use strict';
/* ═ 낱겹 ═ life 초 · r0→r1 반지름(몸집의 몫) · up 1초에 떠오르는 높이(몸집) · back 뒤로 물러난 자리 · high 처음 높이 · wide 옆으로 퍼짐 · wind 바람에 밀림 · c 색 · a 짙기 · kind 0 연기(섞기) 1 빛(더하기) 2 물거품 · still 1 이면 멈춰 있어도 나온다 */
var LAYER = {
  dust:     { life: 1.5, r0: .07, r1: .30, up: .07, back: .40, high: .02, wide: .22, wind: .05, c: [.64, .58, .48], a: .30, kind: 0, soil: 1 },
  dustWide: { life: 2.4, r0: .11, r1: .42, up: .09, back: .46, high: .03, wide: .24, wind: .07, c: [.66, .60, .50], a: .42, kind: 0, soil: 1 },
  step:     { life: .8,  r0: .03, r1: .13, up: .05, back: .06, high: .00, wide: .10, wind: .03, c: [.64, .58, .48], a: .22, kind: 0, soil: 1 },
  sand:     { life: 2.0, r0: .06, r1: .34, up: .07, back: .28, high: .02, wide: .24, wind: .10, c: [.82, .68, .46], a: .26, kind: 0, soil: 1 },
  exhaust:  { life: 1.7, r0: .035, r1: .17, up: .20, back: .40, high: .24, wide: .03, wind: .12, c: [.20, .19, .18], a: .34, kind: 0 },
  foam:     { life: 1.9, r0: .09, r1: .17, up: .00, back: .34, high: -.02, wide: .07, wind: .00, c: [.80, .88, .93], a: .34, kind: 2 },
  bow:      { life: .9,  r0: .04, r1: .13, up: .05, back: -.40, high: .02, wide: .12, wind: .00, c: [.90, .95, .97], a: .26, kind: 2 },
  funnel:   { life: 3.0, r0: .035, r1: .20, up: .10, back: .04, high: .26, wide: .02, wind: .16, c: [.30, .30, .31], a: .24, kind: 0, still: 1 },
  contrail: { life: 2.0, r0: .030, r1: .075, up: .00, back: .42, high: .00, wide: .00, wind: .00, c: [.92, .95, .98], a: .24, kind: 0, twin: .30 },
  steam:    { life: 2.4, r0: .06, r1: .36, up: .26, back: -.34, high: .42, wide: .02, wind: .08, c: [.94, .95, .96], a: .34, kind: 0 },
  wheel:    { life: .9,  r0: .04, r1: .17, up: .03, back: -.10, high: .04, wide: .26, wind: .02, c: [.92, .94, .95], a: .26, kind: 0 },
  chimney:  { life: 6.5, r0: .07, r1: .62, up: .20, back: .00, high: 1.0, wide: .02, wind: .20, c: [.25, .24, .24], a: .30, kind: 0, still: 1 },
  ember:    { life: 1.3, r0: .012, r1: .004, up: .62, back: .00, high: .30, wide: .16, wind: .10, c: [1.0, .55, .16], a: .95, kind: 1, still: 1 },
  flame:    { life: .55, r0: .13, r1: .03, up: .55, back: .00, high: .10, wide: .07, wind: .03, c: [1.0, .50, .13], a: .60, kind: 1, still: 1 },
  campSmoke:{ life: 3.6, r0: .07, r1: .36, up: .36, back: .00, high: .46, wide: .05, wind: .16, c: [.42, .40, .38], a: .18, kind: 0, still: 1 },
  flash:    { life: .16, r0: .22, r1: .34, up: .00, back: -.52, high: .12, wide: .02, wind: .00, c: [1.0, .78, .36], a: 1.0, kind: 1, burst: 1 },
  gunSmoke: { life: 2.2, r0: .10, r1: .58, up: .12, back: -.56, high: .12, wide: .14, wind: .14, c: [.72, .72, .74], a: .32, kind: 0, burst: 1 },
  gust:     { life: 1.4, r0: .02, r1: .10, up: .02, back: -.10, high: .55, wide: .30, wind: .30, c: [.90, .94, .96], a: .12, kind: 0 }
};
/* ═ 병기·기계별 프리셋 ═ 겹 둘까지. 입자는 둘에 고르게 나눈다 */
var PRESET = {
  tank: ['dustWide', 'exhaust'], vehicle: ['dust', 'exhaust'], foot: ['step'], horse: ['dustWide'], camel: ['sand'], gun: ['flash', 'gunSmoke'],
  ship: ['foam', 'funnel'], boat: ['foam', 'bow'], steamship: ['foam', 'funnel'], sail: ['bow', 'gust'], plane: ['contrail'],
  cart: ['dust'], elephant: ['dustWide'], tankSide: ['dustWide', 'exhaust'], gunSide: [], sub: ['foam'],   /* 바퀴 · 코끼리 · 옆에서 본 전차 그림 · 잠수함 */
  loco: ['steam', 'wheel'], factory: ['chimney'], fire: ['flame', 'campSmoke'], torch: ['ember', 'flame'], camp: ['ember', 'campSmoke']
};
var NAMES = Object.keys(LAYER), SOIL = { earth: [.62, .55, .45], grass: [.58, .55, .46], sand: [.82, .68, .46], snow: [.93, .95, .98], mud: [.42, .36, .30] };
/* ═ 땅 ═ 사막 상자와 겨울 눈 */
var DRY = [[-17, 15, 35, 31], [35, 12, 60, 33], [46, 24, 76, 40], [75, 37, 108, 46], [-117, 24, -102, 37], [12, -28, 24, -18], [115, -32, 142, -18], [-71, -28, -66, -18]];
function soil(lon, lat, month) { var i; for (i = 0; i < DRY.length; i++) if (lon > DRY[i][0] && lon < DRY[i][2] && lat > DRY[i][1] && lat < DRY[i][3]) return 'sand'; var winter = lat > 0 ? month === 12 || month <= 2 : month >= 6 && month <= 8, a = Math.abs(lat); if (a > 66 || month && winter && (a > 49 || a > 43 && lon > 20 && lon < 140)) return 'snow'; return a < 24 ? 'grass' : 'earth'; }
/* ═ 화질 ═ 병기 하나의 입자 수 */
function tier() { var g = (root.USHELL || {}).gfx; if (!g) try { g = localStorage.getItem('usannote_gfx_v1'); } catch (e) {} var small = false; try { small = Math.min(screen.width, screen.height) < 620 || matchMedia('(pointer:coarse)').matches; } catch (e) {} try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'off'; } catch (e) {} return g === 'eco' ? 'off' : g === 'ultra' && !small ? 'ultra' : 'std'; }
var COUNT = { off: 0, std: 10, ultra: 26 };

/* ═ 셰이더 ═ */
function f(x) { var s = (+x).toFixed(4); return s; }
function table(name, get) { return 'const vec4 ' + name + '[' + NAMES.length + ']=vec4[' + NAMES.length + '](' + NAMES.map(function (n) { return 'vec4(' + get(LAYER[n]).map(f).join(',') + ')'; }).join(',') + ');\n'; }
function b01(x) { return x ? 1 : 0; }
var TABLE = table('TA', function (l) { return [l.life, l.r0, l.r1, l.up]; }) + table('TB', function (l) { return [l.back, l.high, l.wide, l.wind]; }) + table('TC', function (l) { return l.c.concat(l.a); }) + table('TD', function (l) { return [l.kind, b01(l.still) + b01(l.burst) * 2, b01(l.soil), l.twin || 0]; });
/* 조각: 안쪽이 고르지 않은 뭉게. 늙을수록 가장자리부터 헤어진다 */
var FRAG = 'in vec2 vP;in vec4 vC;in vec2 vN;flat in float vK;out vec4 o;\n' +
  'float th(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y);}\n' +
  'void main(){float r=dot(vP,vP);if(r>1.)discard;float g;if(vK>.5&&vK<1.5)g=exp(-r*4.5)*(1.-r);else if(vK>1.5)g=exp(-r*2.6)*(1.-r);else{float n=tn(vP*1.9+vN.x*37.)*.62+tn(vP*4.3+vN.x*91.)*.38;g=exp(-r*2.1)*(1.-r)*1.35*smoothstep(vN.y*.62-.05,vN.y*.62+.42,n+.34*(1.-r));}float a=vC.a*g;if(a<.003)discard;o=vec4(vC.rgb*a*(vK>1.5?1.06:1.),vK>.5&&vK<1.5?0.:a);}';
/* m: t0 t1 s0 s1 · k: 줄 옆 몸집 씨앗 · w: 나타남 · c: 겹A 겹B 흙색번호 밝기 */
function shader(HEAD, CAMU, PATHU) {
  var S = Object.keys(SOIL).map(function (k) { return 'vec3(' + SOIL[k].map(f).join(',') + ')'; });
  return [HEAD + CAMU + PATHU + TABLE + 'const vec3 TS[' + S.length + ']=vec3[' + S.length + '](' + S.join(',') + ');\n' +
    'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;uniform float uN;out vec2 vP;out vec4 vC;out vec2 vN;flat out float vK;\n' +
    'float hh(float x){return fract(sin(x*78.233)*43758.5453);}\n' +
    'void main(){int n=int(uN+.5),j=gl_InstanceID%n;bool two=c.y>=0.&&(j&1)==1;int L=int((two?c.y:c.x)+.5);float cnt=c.y>=0.?floor(uN*.5):uN,jj=c.y>=0.?float(j>>1):float(j);vec4 A=TA[L],B=TB[L],D=TD[L];vec4 C=TC[L];' +
    'vec2 v2=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=v2;vK=D.x;float sd=k.w*17.+float(j)*1.37;' +
    'float ln=texelFetch(uPath,ivec2(0,int(k.x)),0).w,sp=abs(m.w-m.z)*ln/max(m.y-m.x,.01)/k.z;if(D.y<.5)A.x=min(A.x,(D.w>0.?2.4:D.x>1.5?1.5:1.7)/max(sp,.001));float cyc=uT/A.x+jj/cnt+k.w,u=fract(cyc),id=floor(cyc),te=uT-u*A.x;bool burst=D.y>1.5;if(burst){float g=max(m.y-m.x,.01);u=(uT-m.x-hh(sd)*.05*A.x)/A.x;te=m.x;id=0.;}' +
    'float q=clamp((te-m.x)/(m.y-m.x),0.,1.),on=burst?step(0.,u)*step(u,1.):D.y>.5?1.:smoothstep(0.,.05,q)*(1.-smoothstep(.93,1.,q));' +
    'float r1=hh(sd+id*3.1),r2=hh(sd+id*5.7+2.),r3=hh(sd+id*9.1+5.);float s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T),N=cross(P,T);' +
    'float side=D.w>0.?((j&2)==2?D.w:-D.w):(r1-.5)*2.*B.z;P=normalize(P+(N*(k.y/k.z+side)-T*(B.x+(r2-.5)*.10))*k.z);' +
    'float age=u*A.x,rad=mix(A.y,A.z,sqrt(u))*(.75+.5*r3)*k.z,sz=max(rad,1.2/(540./uTan.y/dot(P-uE,uF)));' +
    'vec3 Q=P*1.0005+uU*(B.y+A.w*age*(.7+.6*r2))*k.z+uR*(B.w*age*(.6+.8*r1))*k.z;' +
    'float al=C.a*on*c.w*smoothstep(0.,.10,u)*pow(1.-u,1.35)*smoothstep(w.x,w.y,uT)*(1.-smoothstep(w.z,w.w,uT))*(s<0.||s>1.?0.:1.)*smoothstep(0.,vz(.08),dot(P,uE)-1.);' +
    'vC=vec4(D.z>.5?TS[int(c.z+.5)]:C.rgb,al);vC.rgb*=.86+.24*r3;vN=vec2(r2,u);float an=r1*6.28+u*(r2-.5)*1.4;vec2 e=vec2(cos(an),sin(an));vec2 p=vec2(v2.x*e.x-v2.y*e.y,v2.x*e.y+v2.y*e.x);gl_Position=al>.004?proj(Q+(uR*p.x+uU*p.y)*sz):vec4(2,2,0,1);}', HEAD + FRAG];
}
/* 접지 그림자: 바닥에 눌러 붙인 타원. 가운데(궤도·발 바로 아래)는 짙고 가장자리는 부드럽다. c: 폭 · 납작함 · 짙기 · 뒤쪽 꼬리 */
function ground(HEAD, CAMU, PATHU) {
  return [HEAD + CAMU + PATHU + 'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;out vec2 vP;out float vA;\n' +
    'void main(){float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q));vec3 T,P=at(k.x,s,T);P=normalize(P+cross(P,T)*k.y);vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;' +
    'vA=c.z*smoothstep(w.x,w.y,uT)*(1.-smoothstep(w.z,w.w,uT))*(s<0.||s>1.?0.:1.)*smoothstep(0.,vz(.08),dot(P,uE)-1.);/* 비스듬히 내려다본 그림이라 앞쪽 궤도가 더 낮다: 그림자도 그만큼 기운다 */ float fc=dot(T,uR)<0.?-1.:1.,sl=c.x>.52?-.27*fc:0.;gl_Position=vA>.004?proj(P*1.0002+(uR*vP.x*c.x+uU*(vP.y*c.y+c.w+vP.x*c.x*sl))*k.z):vec4(2,2,0,1);}',
    HEAD + 'in vec2 vP;in float vA;out vec4 o;void main(){float r=dot(vP,vP);if(r>1.)discard;float a=vA*(.62*smoothstep(1.,.0,r)+.38*smoothstep(.42,.0,r));o=vec4(vec3(.012,.012,.016)*a,a);}'];
}
/* 궤도 자국(울트라): 지나온 길 위의 두 줄. wake 처럼 길을 거슬러 펴고 뒤로 갈수록 옅다 */
function track(HEAD, CAMU, PATHU) {
  return [HEAD + CAMU + PATHU + 'layout(location=0)in vec4 m;layout(location=1)in vec4 k;layout(location=2)in vec4 w;layout(location=3)in vec4 c;out float vX,vJ,vD;out float vA;\n' +
    'void main(){float sd=(gl_InstanceID&1)==1?1.:-1.;float q=clamp((uT-m.x)/(m.y-m.x),0.,1.),s=mix(m.z,m.w,ez(q)),j=float(gl_VertexID>>1)/20.,len=texelFetch(uPath,ivec2(0,int(k.x)),0).w,z=s-j*c.x*k.z/len,z0=max(min(m.z,m.w),0.);vec3 T,P=at(k.x,max(z,z0),T);float e=float(gl_VertexID&1)*2.-1.;vec3 N=cross(P,T);P=normalize(P+N*(k.y+(sd*c.y+e*c.z)*k.z));' +
    'vX=e;vJ=j;vD=max(z,z0)*len/k.z;vA=c.w*step(z0,z)*smoothstep(w.x,w.y,uT)*(1.-smoothstep(w.z,w.w,uT))*smoothstep(0.,vz(.08),dot(P,uE)-1.);gl_Position=proj(P*1.0001);}',
    HEAD + 'in float vX,vJ,vD,vA;out vec4 o;void main(){float t=.80+.20*sin(vD*60.);float a=vA*(1.-abs(vX)*.55)*t*pow(1.-vJ,1.4)*smoothstep(.0,.06,vJ);if(a<.004)discard;o=vec4(vec3(.05,.045,.04)*a,a);}'];
}
/* 병기 목록 → 인스턴스 자료. E: {preset(아이콘)→이름, soil(병기)→이름, glow} */
function data(list, E) {
  var D = [], G = [], K = [], SN = Object.keys(SOIL); list.forEach(function (o) { var nm = E.preset(o), P = PRESET[nm]; if (!P) return; var mv = Math.abs(o.s1 - o.s0) > .004 && o.t1 - o.t0 > .05, L = P.filter(function (l) { return mv && !LAYER[l].burst || LAYER[l].still; }); var seed = o.seed2 == null ? (o.seed2 = (Math.sin((o.row + 1) * 12.9898 + (o.lat || 0) * 9e4 + o.s0 * 311.7) * 43758.5453 % 1 + 1) % 1) : o.seed2;
    if (L.length) D.push(o.t0, o.t1, o.s0, o.s1, o.row, o.lat || 0, o.size, seed, o.w[0], o.w[1], o.w[2], o.w[3], NAMES.indexOf(L[0]), L[1] ? NAMES.indexOf(L[1]) : -1, Math.max(0, SN.indexOf(E.soil(o))), 1);
    var c = CONTACT[nm]; if (c) G.push(o.t0, o.t1, o.s0, o.s1, o.row, o.lat || 0, o.size, 0, o.w[0], o.w[1], o.w[2], o.w[3], c[0], c[1], c[2], c[3]);
    if (mv && TRACK[nm]) for (var i = 0; i < 2; i++) { var t = TRACK[nm]; K.push(o.t0, o.t1, o.s0, o.s1, o.row, o.lat || 0, o.size, 0, o.w[0], o.w[1], o.w[2], o.w[3], t[0], t[1], t[2], t[3]); } });
  return { part: new Float32Array(D), contact: new Float32Array(G), track: new Float32Array(K) };
}
/* 접지 그림자 [반폭, 반높이, 짙기, 위로 옮김](몸집의 몫) · 궤도 자국 [길이, 좌우 간격, 줄 폭, 짙기] */
var CONTACT = { tank: [.58, .17, .74, .11], vehicle: [.54, .15, .66, .09], gun: [.54, .15, .60, .08], foot: [.24, .075, .60, .01], horse: [.50, .11, .55, .02], camel: [.50, .10, .5, .02], cart: [.44, .10, .5, .02], elephant: [.50, .12, .58, .02], tankSide: [.50, .12, .62, .03], gunSide: [.46, .11, .52, .02], loco: [.52, .09, .5, .02] };
var TRACK = { tank: [2.6, .17, .040, .42], vehicle: [2.0, .13, .028, .34] };

/* ═ 2D 지도(위에서 본 그림판) ═ c 는 2D 컨텍스트 */
var PUFF = {};
function puff(rgb) { var k = rgb.join(); if (PUFF[k]) return PUFF[k]; var v = document.createElement('canvas'), g = v.getContext('2d'), q; v.width = v.height = 64; function dot(x, y, r, a) { q = g.createRadialGradient(x, y, 0, x, y, r); var z = 'rgba(' + rgb.map(function (n) { return Math.round(n * 255); }).join() + ','; q.addColorStop(0, z + a + ')'); q.addColorStop(.5, z + a * .45 + ')'); q.addColorStop(1, z + '0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } dot(32, 32, 30, .55); dot(24, 27, 17, .30); dot(41, 36, 16, .28); dot(33, 43, 14, .24); return PUFF[k] = v; }
function hash(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
var map = {
  puff: puff, hash: hash,
  /* 지나온 길을 따라 남는 겹: at(뒤로 물러난 px) → {x,y}. d 지금까지 간 px, 입자는 길 위의 정해진 자리에서 태어난다 */
  trail: function (c, name, at, d, L, al, seed, rgb, k) { var l = LAYER[name], n = Math.round((k || 1) * 9), st = L * l.life * .30 / n * 3, j = Math.floor(d / st), i, P = puff(rgb || l.c); for (i = 0; i < n; i++, j--) { var b = d - j * st, u = b / (st * n); if (j < 0 || u >= 1) continue; var q = at(b + L * Math.max(0, l.back)); if (!q) continue; var R = L * (l.r0 + (l.r1 - l.r0) * Math.sqrt(u)) * (1.1 + .7 * hash(j, seed)), w = (hash(j, seed + 1) - .5) * 2 * l.wide * L; c.globalAlpha = al * l.a * 2.1 * Math.min(1, u * 9) * Math.pow(1 - u, 1.3); c.drawImage(P, q.x + w * .7 + l.wind * L * u * 1.5 - R, q.y + w * .5 - (l.up * u * 1.6) * L - R, R * 2, R * 2); } },
  /* 한 자리에서 피어오르는 겹: x,y 는 나오는 곳, t 초 */
  rise: function (c, name, x, y, L, t, al, seed, k) { var l = LAYER[name], n = Math.round((k || 1) * 8), i, P = puff(l.c); if (l.kind === 1) { c.save(); c.globalCompositeOperation = 'lighter'; } for (i = 0; i < n; i++) { var z = t / l.life + i / n + seed, u = z - Math.floor(z), id = Math.floor(z), R = L * (l.r0 + (l.r1 - l.r0) * Math.sqrt(u)), h = hash(id + i * 13, seed); c.globalAlpha = al * l.a * Math.min(1, u * 8) * Math.pow(1 - u, 1.35); c.drawImage(P, x + (h - .5) * L * l.wide * 2 + l.wind * u * l.life * L * .5 - R, y - l.up * u * l.life * L * (.7 + .6 * h) - R, R * 2, R * 2); } if (l.kind === 1) c.restore(); },
  contact: function (c, x, y, an, L, a, kx, ky) { c.save(); c.translate(x, y); c.rotate(an); c.scale(1, (ky || .30) / (kx || .5)); var r = L * (kx || .5), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(4,5,8,' + a + ')'); g.addColorStop(.55, 'rgba(4,5,8,' + a * .62 + ')'); g.addColorStop(1, 'rgba(4,5,8,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); },
  track: function (c, at, d, L, al) { c.lineCap = 'butt'; for (var s = -1; s < 2; s += 2) { var p = null; for (var i = 0; i < 13; i++) { var q = at(L * .30 + i * L * .17), e = at(L * .30 + i * L * .17 + 3); if (!q || !e || d < i * L * .17) break; var a = Math.atan2(q.y - e.y, q.x - e.x), X = q.x - Math.sin(a) * s * L * .14, Y = q.y + Math.cos(a) * s * L * .14; if (p) { c.globalAlpha = al * .34 * (1 - i / 13); c.strokeStyle = '#0c0a08'; c.lineWidth = L * .055; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(X, Y); c.stroke(); } p = [X, Y]; } } }
};
root.USAN_TRAIL = { version: '1.0', LAYER: LAYER, PRESET: PRESET, NAMES: NAMES, SOIL: SOIL, soil: soil, tier: tier, COUNT: COUNT, film: { shader: shader, ground: ground, track: track, data: data, frag: FRAG, table: TABLE }, map: map };
if (typeof module !== 'undefined' && module.exports) module.exports = root.USAN_TRAIL;
})(typeof window !== 'undefined' ? window : this);
