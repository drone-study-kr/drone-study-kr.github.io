/* 우산노트 · film-ship.js v1.0 (2027-01-02) — 3D 영상 지도에서 움직이는 배의 뱃머리를 항로에 맞춘다
   · 옆에서 본 그림 한 장만 쓰면 배가 위아래로 갈 때 뱃머리와 항적이 따로 논다(자바 해역). 길을 따라 움직이는 배는 3D 모형을 32방향으로 구운 판(assets/cine/art/turn/*.webp)에서 그 방향의 그림을 고르고 나머지 각도만 돌린다
   · 항적(wake)은 뱃머리에서 갈라져 나온다. 좌우를 정해 둔 배(닻을 내린 함대, 해전 대형)는 예전 그림 그대로다
   · 그림을 못 읽으면 예전 그림으로 돌아간다
   쓰는 법: USN_SHIP.patch(SH) 셰이더를 컴파일하기 전, USAN_STEADY.film.patch 다음에 · S = USN_SHIP.make(gl, 그림들) · S.bind(프로그램) 부대를 그리기 직전에 · 항적 자료의 네 번째 값을 ±2 로 */
(function (w) {
'use strict';
/* 아이콘 번호 → 판의 줄 */
var KIND = { 1: 'carrier', 2: 'battleship', 3: 'lcvp', 8: 'transport' }, ORDER = [1, 2, 3, 8], S = 128;
function rep(s, a, b) { var r = s.replace(a, function () { return b; }); if (r === s) throw new Error('film-ship: ' + String(a).slice(0, 50)); return r; }
function patch(SH) {
  var v = SH.unit[0], f = SH.unit[1];
  v = rep(v, 'out vec4 vC;', 'out vec4 vC;out vec2 vT;flat out float vTn;uniform float uTn;');
  v = rep(v, 'gl_Position=proj(P*(fly', 'vTn=0.;vT=vec2(0.);if(uTn>.5&&f.w==0.&&((k.w>.5&&k.w<3.5)||abs(k.w-8.)<.5)){float A=atan(-d.y,d.x)/6.2831853*32.,ci=floor(A+.5),r=(A-ci)/32.*6.2831853,cr=cos(r),sr=sin(r);ci=mod(ci,32.);vec2 c0=u*2.-1.;c0.y+=.010*sin(uT*1.38+c.w*6.283);' +
    'p=vec2(c0.x*cr+c0.y*sr,c0.y*cr-c0.x*sr)*z*(abs(k.w-3.)<.5?.66:1.);float kd=k.w>7.?3.:floor(k.w-.5);vT=(vec2(mod(ci,8.),kd*4.+floor(ci/8.))+clamp(vec2(u.x,1.-u.y),.01,.99))/vec2(8.,16.);vTn=1.;vW=9.;}gl_Position=proj(P*(fly');
  f = rep(f, 'in vec4 vC;', 'in vec4 vC;in vec2 vT;flat in float vTn;uniform sampler2D uZ;');
  f = rep(f, 'void main(){', 'void main(){if(vTn>.5){vec4 t=texture(uZ,vT,-.6);/* 진영 색은 옅게만, 그림자는 오른쪽 아래로 */float s=texture(uZ,vT-vec2(.045/8.,.07/16.),.6).a*.42;vec3 q=t.rgb*mix(vec3(.84),vC.rgb*1.15,.30);o=vec4(min(q,vec3(t.a))+vec3(.010,.013,.018)*s*(1.-t.a),t.a+s*(1.-t.a))*vC.a;return;}');
  SH.unit = [v, f]; SH.unit.walk = 1;
  /* 항적: ±2 이면 방향을 맞춘 배. 갈라지는 점을 뱃머리로 옮긴다 */
  v = SH.wake[0]; v = rep(v, 'float z=s-d*L/len;', 'float tn=step(1.5,abs(k.w)),sg=sign(k.w);float z=s-(d*L-tn*k.z*.60)/len;');
  v = rep(v, 'k.w*(k.z*.06+d*L*.15)', 'sg*(k.z*mix(.06,.012,tn)+d*L*mix(.15,.19,tn))'); /* 그림이 이미 항로를 바라보므로 film-walk.js 가 항적을 선체 쪽으로 돌리는 것은 좌우 그림에만 남긴다 */ if (v.indexOf('float de=atan(') >= 0) v = rep(v, 'float de=atan(', 'float de=step(abs(k.w),1.5)*atan('); SH.wake = [v, SH.wake[1]];
}
function load(base) { return Promise.all(ORDER.map(function (k) { return new Promise(function (ok) { var i = new Image(), t = setTimeout(function () { ok(null); }, 8000); i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = (base || 'assets/cine/art/turn/') + KIND[k] + '.webp?v=1.0'; }); })).then(function (L) { return L.every(Boolean) ? L : null; }); }
function make(gl, L) {
  var t = gl.createTexture(), P = null, U = null; gl.bindTexture(gl.TEXTURE_2D, t);
  if (L) { var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = S * 8; c.height = S * 16; g.imageSmoothingQuality = 'high'; L.forEach(function (im, i) { g.drawImage(im, 0, i * S * 4, S * 8, S * 4); }); var up = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, up); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); }
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [[gl.TEXTURE_MIN_FILTER, L ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
  return { on: !!L, turns: function (o) { return !!L && !o.face && !!KIND[o.icon]; }, bind: function (p) { if (P !== p) { P = p; U = [gl.getUniformLocation(p, 'uZ'), gl.getUniformLocation(p, 'uTn')]; } gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[0], 3); gl.uniform1f(U[1], L ? 1 : 0); gl.activeTexture(gl.TEXTURE0); } };
}
w.USN_SHIP = { version: '1.0', patch: patch, load: load, make: make };
})(window);
